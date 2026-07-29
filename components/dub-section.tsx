'use client';
import { useState } from 'react';
import { Mic, Globe, Settings2, PlayCircle, Languages, Loader2 } from 'lucide-react';
import { useAppContext } from '@/lib/store';

export function DubSection() {
  const [videoUrl, setVideoUrl] = useState('');
  const [volume, setVolume] = useState(10);
  const [targetLanguage, setTargetLanguage] = useState('vi');
  const [whisperModel, setWhisperModel] = useState('base');
  const [hardsub, setHardsub] = useState(true);
  
  const [isLoadingDub, setIsLoadingDub] = useState(false);
  const [isLoadingTranscribe, setIsLoadingTranscribe] = useState(false);
  const { addTask, updateTask, addResult } = useAppContext();

  const handleDub = async () => {
    if (!videoUrl) {
      alert("Vui lòng nhập đường dẫn video (Nguồn video)");
      return;
    }
    
    setIsLoadingDub(true);
    const taskId = Date.now().toString() + "_dub";
    addTask({
      id: taskId,
      name: `Dub & Translate: ${videoUrl}`,
      type: 'Dubbing',
      progress: 10,
      status: 'processing',
      detail: 'Đang gửi video vào luồng FFmpeg & AI...',
    });

    try {
      const res = await fetch('/api/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoUrl, targetLanguage, whisperModel, hardsub, originalVolume: volume, action: 'dub' })
      });
      const data = await res.json();
      
      if (data.success) {
        updateTask(taskId, { progress: 100, status: 'completed', detail: 'Render thành công!' });
        
        addResult({
          id: Date.now().toString(),
          title: `Video Lồng Tiếng (${targetLanguage.toUpperCase()})`,
          thumbnail: 'https://picsum.photos/seed/dubbed/400/600',
          views: 'Mới',
          likes: '0',
          comments: '0',
          shares: '0',
          originalCaption: 'Video đã được xử lý qua AI Pipeline.',
          dubbedUrl: data.outputPath || '#',
          audioUrl: data.audioUrl,
        });
      } else {
        updateTask(taskId, { progress: 0, status: 'failed', detail: `Lỗi Server: ${data.error}` });
      }
    } catch (e: any) {
      updateTask(taskId, { progress: 0, status: 'failed', detail: `Lỗi kết nối: ${e.message}` });
    } finally {
      setIsLoadingDub(false);
    }
  };

  const handleTranscribe = async () => {
    if (!videoUrl) {
      alert("Vui lòng nhập đường dẫn video");
      return;
    }
    
    setIsLoadingTranscribe(true);
    const taskId = Date.now().toString() + "_trans";
    addTask({
      id: taskId,
      name: `Chỉ Transcribe: ${videoUrl}`,
      type: 'Transcribe',
      progress: 10,
      status: 'processing',
      detail: 'Đang gọi Whisper API...',
    });

    try {
      const res = await fetch('/api/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoUrl, whisperModel, action: 'transcribe' })
      });
      const data = await res.json();

      if (data.success) {
        updateTask(taskId, { progress: 100, status: 'completed', detail: `SRT đã lưu tại: ${data.srtPath}` });
      } else {
        updateTask(taskId, { progress: 0, status: 'failed', detail: `Lỗi: ${data.error}` });
      }
    } catch (e: any) {
      updateTask(taskId, { progress: 0, status: 'failed', detail: `Lỗi kết nối: ${e.message}` });
    } finally {
      setIsLoadingTranscribe(false);
    }
  };
  
  return (
    <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white flex items-center gap-2">
          <Mic className="w-5 h-5 text-purple-500" />
          Transcribe & Auto-Dub
        </h2>
      </div>

      <div className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-zinc-300">Nguồn Video (URL / Local Path)</label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <PlayCircle className="h-4 w-4 text-zinc-500" />
            </div>
            <input
              type="text"
              className="w-full bg-[#09090b] border border-[#27272a] rounded-lg pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-purple-500 transition-colors"
              placeholder="Chọn video đã tải hoặc dán link..."
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-zinc-300 flex items-center gap-1.5">
              <Globe className="w-4 h-4" />
              Ngôn ngữ đích
            </label>
            <select 
              value={targetLanguage}
              onChange={(e) => setTargetLanguage(e.target.value)}
              className="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-purple-500 transition-colors appearance-none"
            >
              <option value="vi">Tiếng Việt (Vietnamese)</option>
              <option value="en">Tiếng Anh (English)</option>
              <option value="es">Tiếng Tây Ban Nha</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-zinc-300 flex items-center gap-1.5">
              <Settings2 className="w-4 h-4" />
              Whisper Model
            </label>
            <select 
              value={whisperModel}
              onChange={(e) => setWhisperModel(e.target.value)}
              className="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-purple-500 transition-colors appearance-none"
            >
              <option value="base">Base (Nhanh)</option>
              <option value="small">Small</option>
              <option value="medium">Medium (Cân bằng)</option>
              <option value="large-v3">Large V3 (Chính xác nhất)</option>
            </select>
          </div>
        </div>

        <div className="space-y-3">
          <label className="text-sm font-medium text-zinc-300 flex justify-between">
            <span>Âm lượng video gốc (Background Music)</span>
            <span className="text-purple-400">{volume}%</span>
          </label>
          <input
            type="range"
            min="0"
            max="100"
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="w-full accent-purple-500 h-1.5 bg-[#27272a] rounded-lg appearance-none cursor-pointer"
          />
        </div>

        <div className="flex gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input 
              type="checkbox" 
              checked={hardsub}
              onChange={(e) => setHardsub(e.target.checked)}
              className="w-4 h-4 rounded border-[#27272a] bg-[#09090b] text-purple-500 focus:ring-purple-500" 
            />
            <span className="text-sm text-zinc-300">Đè caption cứng (Hardsub) lên video</span>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button 
            onClick={handleTranscribe}
            disabled={isLoadingTranscribe || isLoadingDub}
            className="w-full bg-[#27272a] hover:bg-[#3f3f46] disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg py-2.5 text-sm font-medium transition-colors flex justify-center items-center gap-2"
          >
            {isLoadingTranscribe ? <Loader2 className="w-4 h-4 animate-spin" /> : <Languages className="w-4 h-4" />}
            {isLoadingTranscribe ? 'Đang xử lý...' : 'Chỉ Transcribe'}
          </button>
          <button 
            onClick={handleDub}
            disabled={isLoadingDub || isLoadingTranscribe}
            className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg py-2.5 text-sm font-medium transition-colors flex justify-center items-center gap-2"
          >
            {isLoadingDub ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mic className="w-4 h-4" />}
            {isLoadingDub ? 'Đang Dub...' : 'Tạo Video Dub'}
          </button>
        </div>
      </div>
    </div>
  );
}
