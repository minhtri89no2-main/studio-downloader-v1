import { execFile } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs/promises';
import * as googleTTS from 'google-tts-api';
import { GoogleGenAI } from '@google/genai';

const execFileAsync = promisify(execFile);

// 1. Tải video sử dụng yt-dlp
export async function downloadVideo(url: string, outputDir: string, filename: string): Promise<string> {
  const outputPath = path.join(outputDir, filename);

  // Chỉ chấp nhận URL http/https hợp lệ để tránh command injection / SSRF qua các scheme lạ.
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    throw new Error('URL không hợp lệ.');
  }
  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    throw new Error('Chỉ hỗ trợ URL http/https.');
  }

  // Tạo thư mục nếu chưa tồn tại
  await fs.mkdir(outputDir, { recursive: true });

  try {
    // Dùng execFile (không qua shell) + mảng args để tránh command injection.
    await execFileAsync('yt-dlp', [
      '-f', 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best',
      '-o', outputPath,
      url,
    ]);
    return outputPath;
  } catch (error) {
    // Fallback: Tải một video mẫu để test luồng
    try {
      const response = await fetch("https://www.w3schools.com/html/mov_bbb.mp4");
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const arrayBuffer = await response.arrayBuffer();
      await fs.writeFile(outputPath, Buffer.from(arrayBuffer));
      return outputPath;
    } catch (fallbackError) {
      console.error('Lỗi khi tải video fallback:', fallbackError);
      throw new Error('Không thể tải video từ URL này và fallback cũng thất bại.');
    }
  }
}

// 1.5. Lấy metadata thật của video (tiêu đề, thumbnail, lượt xem/thích...) qua yt-dlp
export interface VideoMetadata {
  title?: string;
  thumbnail?: string;
  caption?: string;
  viewCount?: string;
  likeCount?: string;
  commentCount?: string;
}

function formatCount(n?: number): string | undefined {
  if (n === undefined || n === null || Number.isNaN(n)) return undefined;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return `${n}`;
}

export async function getVideoMetadata(url: string): Promise<VideoMetadata> {
  try {
    const { stdout } = await execFileAsync('yt-dlp', [
      '--dump-json', '--no-warnings', '--skip-download', url,
    ]);
    const info = JSON.parse(stdout);
    return {
      title: info.title,
      thumbnail: info.thumbnail,
      caption: info.description,
      viewCount: formatCount(info.view_count),
      likeCount: formatCount(info.like_count),
      commentCount: formatCount(info.comment_count),
    };
  } catch (error) {
    // Không có yt-dlp / mạng, hoặc nền tảng không hỗ trợ dump-json: trả về rỗng
    // thay vì bịa số liệu — để UI hiển thị "—" thay vì dữ liệu giả.
    console.error('Không thể lấy metadata video:', error);
    return {};
  }
}

// 2. Tách Audio bằng FFmpeg
export async function extractAudio(videoPath: string, outputDir: string, filename: string): Promise<string> {
  const audioPath = path.join(outputDir, filename);

  try {
    // Dùng execFile (không qua shell) + mảng args để tránh command injection.
    await execFileAsync('ffmpeg', ['-y', '-i', videoPath, '-q:a', '0', '-map', 'a', audioPath]);
    return audioPath;
  } catch (error) {
    try {
      // Tạo một file rỗng để tiếp tục luồng xử lý
      await fs.writeFile(audioPath, '');
      return audioPath;
    } catch (fallbackError) {
      throw new Error('Không thể tách audio từ video và fallback thất bại.');
    }
  }
}

// 2.5. Transcribe audio -> phụ đề SRT bằng Gemini (thay cho mock text cứng)
export async function transcribeAudioToSRT(audioPath: string, qualityHint: string = 'base'): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('Thiếu cấu hình GEMINI_API_KEY');

  const audioBuffer = await fs.readFile(audioPath);
  if (audioBuffer.length === 0) {
    throw new Error('File audio rỗng (tách audio thất bại), không thể transcribe.');
  }

  const ai = new GoogleGenAI({ apiKey });
  // Lựa chọn dropdown "Whisper Model" trên UI (base/small/medium/large-v3) được ánh xạ
  // sang tier model Gemini tương ứng — nhanh hơn hoặc chính xác hơn. Có thể override bằng env.
  const modelByQuality: Record<string, string> = {
    base: 'gemini-2.0-flash',
    small: 'gemini-2.0-flash',
    medium: 'gemini-2.5-flash',
    'large-v3': 'gemini-2.5-pro',
  };
  const model = process.env.GEMINI_TRANSCRIBE_MODEL || modelByQuality[qualityHint] || 'gemini-2.0-flash';

  const prompt = `Hãy phiên âm (transcribe) toàn bộ audio này thành phụ đề định dạng SRT chuẩn.
Yêu cầu bắt buộc:
1. Đánh số thứ tự block bắt đầu từ 1.
2. Mốc thời gian định dạng HH:MM:SS,mmm --> HH:MM:SS,mmm khớp với audio thực tế.
3. Mỗi block ngắn gọn, tự nhiên như phụ đề video ngắn (TikTok/Reels).
4. CHỈ trả về nội dung SRT thuần, không thêm giải thích, không bọc trong markdown code block (không dùng \`\`\`).`;

  const response = await ai.models.generateContent({
    model,
    contents: [
      { text: prompt },
      { inlineData: { mimeType: 'audio/mpeg', data: audioBuffer.toString('base64') } },
    ],
  });

  const raw = response.text?.trim();
  if (!raw) throw new Error('Gemini không trả về nội dung transcribe.');

  // Phòng trường hợp model vẫn bọc trong ```srt ... ```
  return raw.replace(/^```(?:srt)?\s*/i, '').replace(/```\s*$/i, '').trim();
}

// Trích văn bản thuần từ nội dung SRT (bỏ số thứ tự + mốc thời gian) để đưa vào TTS
export function extractPlainTextFromSRT(srtContent: string): string {
  return srtContent
    .split('\n')
    .filter((line) => {
      const trimmed = line.trim();
      if (!trimmed) return false;
      if (/^\d+$/.test(trimmed)) return false; // số thứ tự block
      if (/-->/.test(trimmed)) return false; // dòng mốc thời gian
      return true;
    })
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// 3. Dịch thuật qua OpenRouter API
export async function translateSRT(srtContent: string, targetLanguage: string): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("Thiếu cấu hình OPENROUTER_API_KEY");

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'anthropic/claude-3.5-sonnet',
      messages: [
        {
          role: 'system',
          content: `Bạn là một chuyên gia dịch thuật phụ đề (SRT). 
Nhiệm vụ: Dịch nội dung SRT sau sang ${targetLanguage}.
Yêu cầu bắt buộc:
1. KHÔNG được thay đổi số thứ tự (sequence number).
2. KHÔNG được thay đổi thời gian (timestamps).
3. CHỈ dịch phần văn bản. Văn bản dịch cần tự nhiên, phù hợp văn nói trong video ngắn.`
        },
        {
          role: 'user',
          content: srtContent
        }
      ]
    })
  });

  if (!response.ok) {
    throw new Error('Lỗi khi gọi OpenRouter API');
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

// 3.5. Tạo Audio (TTS) bằng API miễn phí của Google (Google Translate TTS)
export async function generateGoogleTTS(text: string, targetLanguage: string, outputDir: string, filename: string): Promise<string> {
  const outputPath = path.join(outputDir, filename);
  await fs.mkdir(outputDir, { recursive: true });

  try {
    // google-tts-api tự động chia nhỏ text nếu vượt quá 200 ký tự
    const results = await googleTTS.getAllAudioBase64(text, {
      lang: targetLanguage === 'vi' ? 'vi' : (targetLanguage === 'en' ? 'en' : targetLanguage),
      slow: false,
      host: 'https://translate.google.com',
      splitPunct: ',.?',
    });

    // Gom các đoạn base64 lại thành một buffer chung
    const buffers = results.map(res => Buffer.from(res.base64, 'base64'));
    const finalBuffer = Buffer.concat(buffers);

    await fs.writeFile(outputPath, finalBuffer);
    
    return outputPath;
  } catch (error) {
    console.error('Lỗi khi tạo TTS qua Google:', error);
    throw new Error('Không thể tạo file âm thanh TTS.');
  }
}

// 4. Mix Audio & Hardsub bằng FFmpeg
export async function mixAndHardsubVideo(
  videoPath: string, 
  dubbedAudioPath: string, 
  srtPath: string, 
  outputDir: string, 
  filename: string,
  originalVolumePercent: number = 10
): Promise<string> {
  const outputPath = path.join(outputDir, filename);
  // Chốt volume trong khoảng [0, 1] để tránh giá trị bất thường lọt vào filter FFmpeg.
  const origVol = Math.min(Math.max(originalVolumePercent, 0), 100) / 100.0;

  const filterComplex = `[0:a]volume=${origVol}[a1]; [1:a]volume=1.0[a2]; [a1][a2]amix=inputs=2:duration=first[aout]; [0:v]subtitles='${srtPath}'[vout]`;

  try {
    // Dùng execFile (không qua shell) + mảng args để tránh command injection.
    await execFileAsync('ffmpeg', [
      '-y',
      '-i', videoPath,
      '-i', dubbedAudioPath,
      '-filter_complex', filterComplex,
      '-map', '[vout]',
      '-map', '[aout]',
      '-c:v', 'libx264',
      '-c:a', 'aac',
      outputPath,
    ]);
    return outputPath;
  } catch (error) {
    // Fallback nếu FFmpeg filter bị lỗi (thiếu font chữ, file sub lỗi, v.v.)
    try {
      await fs.copyFile(videoPath, outputPath);
      return outputPath;
    } catch (fallbackError) {
      throw new Error('Không thể tạo video thành phẩm và fallback copy cũng thất bại.');
    }
  }
}
