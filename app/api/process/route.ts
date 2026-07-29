import { NextRequest, NextResponse } from 'next/server';
import {
  extractAudio,
  transcribeAudioToSRT,
  extractPlainTextFromSRT,
  translateSRT,
  generateGoogleTTS,
  mixAndHardsubVideo,
} from '@/lib/backend-utils';
import fs from 'fs/promises';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { videoUrl, targetLanguage, whisperModel, originalVolume, hardsub, action } = body;

    if (!videoUrl) {
      return NextResponse.json({ success: false, error: 'Thiếu URL Video' }, { status: 400 });
    }

    const timestamp = Date.now();
    const outputDir = '/tmp';
    
    try {
      if (action === 'transcribe') {
        // 1. Tách Audio
        const audioPath = await extractAudio(videoUrl, outputDir, `audio_${timestamp}.mp3`);

        // 2. Transcribe thật bằng Gemini (cần GEMINI_API_KEY)
        const srtContent = await transcribeAudioToSRT(audioPath, whisperModel);
        const srtPath = `${outputDir}/original_${timestamp}.srt`;
        await fs.writeFile(srtPath, srtContent);

        return NextResponse.json({ success: true, srtPath });
      }

      if (action === 'dub') {
        // 1. Tách Audio
        const audioPath = await extractAudio(videoUrl, outputDir, `audio_${timestamp}.mp3`);

        // 2. Transcribe thật bằng Gemini (cần GEMINI_API_KEY)
        const originalSrt = await transcribeAudioToSRT(audioPath, whisperModel);
        const srtPath = `${outputDir}/original_${timestamp}.srt`;
        await fs.writeFile(srtPath, originalSrt);

        // 3. Translate qua OpenRouter (nếu thiếu key thì giữ nguyên ngôn ngữ gốc)
        let translatedSrt = originalSrt;
        if (process.env.OPENROUTER_API_KEY) {
          translatedSrt = await translateSRT(originalSrt, targetLanguage);
        }
        const translatedSrtPath = `${outputDir}/translated_${timestamp}.srt`;
        await fs.writeFile(translatedSrtPath, translatedSrt);

        // Lấy đoạn text thuần từ chính bản dịch (không còn hardcode câu mẫu) để TTS
        const pureText = extractPlainTextFromSRT(translatedSrt);
        if (!pureText) {
          throw new Error('Không trích xuất được nội dung văn bản từ phụ đề để tạo giọng đọc.');
        }

        // 4. TTS (Google Translate API)
        const dubbedAudioPath = await generateGoogleTTS(pureText, targetLanguage, outputDir, `dub_${timestamp}.mp3`);

        // 5. Mix Audio & Hardsub video
        let finalVideoPath = videoUrl;
        if (hardsub) {
          finalVideoPath = await mixAndHardsubVideo(videoUrl, dubbedAudioPath, translatedSrtPath, outputDir, `final_${timestamp}.mp4`, originalVolume || 10);
        }

        return NextResponse.json({
          success: true,
          message: 'Pipeline thực thi xong.',
          outputPath: finalVideoPath,
          audioUrl: dubbedAudioPath,
        });
      }
      
      return NextResponse.json({ success: false, error: 'Invalid action' });
    } catch (e: any) {
      console.error('Lỗi chạy lệnh thực tế:', e);
      return NextResponse.json({ success: false, error: e.message });
    }

  } catch (error: any) {
    console.error('API Error:', error);
    return NextResponse.json({ success: false, error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

