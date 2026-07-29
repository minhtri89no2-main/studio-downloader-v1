'use client';
import { useState } from 'react';
import { Download, Link as LinkIcon, Upload, Settings, Loader2 } from 'lucide-react';
import { useAppContext } from '@/lib/store';

export function DownloadSection() {
  const [url, setUrl] = useState('');
  const { addTask, updateTask, addResult } = useAppContext();
  const [isLoading, setIsLoading] = useState(false);

  const handleDownload = async () => {
    if (!url) {
      alert("Vui lòng nhập URL TikTok");
      return;
    }

    setIsLoading(true);
    const taskId = Date.now().toString();
    addTask({
      id: taskId,
      name: `Tải video: ${url}`,
      type: 'Download',
      progress: 10,
      status: 'processing',
      detail: 'Đang gọi tiến trình tải yt-dlp trên server...',
    });

    try {
      const res = await fetch('/api/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });
      const data = await res.json();

      if (data.success) {
        updateTask(taskId, { progress: 100, status: 'completed', detail: `Tải thành công! Đã lưu tại: ${data.videoPath}` });
        
        addResult({
          id: Date.now().toString(),
          title: data.videoData?.title || `Video tải từ TikTok (${new Date().toLocaleTimeString()})`,
          thumbnail: data.videoData?.thumbnail || 'https://picsum.photos/seed/tiktoknew/400/600',
          // Không còn số liệu giả — nếu yt-dlp không lấy được thì hiển thị "—" thay vì bịa số.
          views: data.videoData?.views || '—',
          likes: data.videoData?.likes || '—',
          comments: data.videoData?.comments || '—',
          shares: '—',
          originalCaption: data.videoData?.caption || 'Video TikTok',
          dubbedUrl: data.videoPath,
        });
      } else {
        updateTask(taskId, { progress: 0, status: 'failed', detail: `Lỗi yt-dlp: ${data.error}` });
      }
    } catch (error: any) {
      updateTask(taskId, { progress: 0, status: 'failed', detail: `Lỗi kết nối: ${error.message}` });
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white flex items-center gap-2">
          <Download className="w-5 h-5 text-blue-500" />
          Tải hoặc crawl video
        </h2>
      </div>

      <div className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-zinc-300">URL / Link video</label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <LinkIcon className="h-4 w-4 text-zinc-500" />
              </div>
              <input
                type="text"
                className="w-full bg-[#09090b] border border-[#27272a] rounded-lg pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-blue-500 transition-colors"
                placeholder="Nhập link TikTok, Douyin..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>
            <button 
              onClick={() => setUrl("https://www.tiktok.com/@mrbeast/video/7279140683058861343")}
              className="px-4 py-2 bg-[#27272a] hover:bg-[#3f3f46] text-white rounded-lg text-sm font-medium transition-colors"
            >
              Test Link
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-zinc-300">Chế độ</label>
            <select className="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500 transition-colors appearance-none">
              <option>Trend / Phổ biến</option>
              <option>Search / Tìm kiếm</option>
              <option>User / Kênh</option>
              <option>Single / File đơn</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-zinc-300">Giới hạn số lượng</label>
            <input
              type="number"
              className="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500 transition-colors"
              placeholder="Ví dụ: 10"
              defaultValue={1}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-zinc-300">Cookie File (Tùy chọn)</label>
          <div className="flex gap-2 items-center border border-dashed border-[#27272a] rounded-lg p-3 bg-[#09090b]">
            <Upload className="w-4 h-4 text-zinc-500" />
            <span className="text-sm text-zinc-500 flex-1">cookies.txt</span>
            <button className="px-3 py-1 bg-[#27272a] hover:bg-[#3f3f46] text-xs text-white rounded-md transition-colors">
              Upload
            </button>
          </div>
        </div>

        <div className="flex gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" className="w-4 h-4 rounded border-[#27272a] bg-[#09090b] text-blue-500 focus:ring-blue-500" defaultChecked />
            <span className="text-sm text-zinc-300">Tải file video gốc</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" className="w-4 h-4 rounded border-[#27272a] bg-[#09090b] text-blue-500 focus:ring-blue-500" />
            <span className="text-sm text-zinc-300">Dùng cookie khi cần</span>
          </label>
        </div>

        <button 
          onClick={handleDownload}
          disabled={isLoading}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg py-2.5 text-sm font-medium transition-colors flex justify-center items-center gap-2">
          {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          {isLoading ? 'Đang tải...' : 'Bắt đầu tải'}
        </button>
      </div>
    </div>
  );
}
