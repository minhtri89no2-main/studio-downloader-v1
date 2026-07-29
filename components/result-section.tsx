'use client';
import { Eye, Heart, MessageCircle, Share2, Play } from 'lucide-react';
import { useAppContext } from '@/lib/store';

function downloadFile(serverPath: string | undefined, label: string) {
  if (!serverPath || serverPath === '#') {
    alert(`Chưa có file ${label} để tải.`);
    return;
  }
  // Mở endpoint /api/file để trình duyệt tải file thật từ server (thay cho alert() demo).
  window.open(`/api/file?path=${encodeURIComponent(serverPath)}`, '_blank');
}

export function ResultSection() {
  const { results } = useAppContext();

  return (
    <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-5">
      <h2 className="text-lg font-semibold text-white mb-4">Kết quả (Thư viện)</h2>
      {results.length === 0 ? (
        <div className="text-center py-12 text-sm text-zinc-500 bg-[#09090b] rounded-lg border border-dashed border-[#27272a]">
          Chưa có kết quả nào. Hãy bắt đầu tải hoặc dub video.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {results.map((result) => (
          <div key={result.id} className="group bg-[#09090b] border border-[#27272a] rounded-lg overflow-hidden hover:border-zinc-700 transition-colors cursor-pointer">
            <div className="relative aspect-[9/16] w-full bg-zinc-900">
              {/* Thumbnail đến từ CDN thật của nền tảng gốc (domain bất kỳ), nên dùng img thường
                  thay vì next/image để không phải khai báo trước từng domain trong next.config. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={result.thumbnail}
                alt={result.title}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
              />
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40">
                <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center border border-white/30">
                  <Play className="w-6 h-6 text-white ml-1" />
                </div>
              </div>
              <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/90 to-transparent">
                <div className="grid grid-cols-2 gap-1 text-white/90 text-xs">
                  <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> {result.views}</span>
                  <span className="flex items-center gap-1"><Heart className="w-3 h-3" /> {result.likes}</span>
                  <span className="flex items-center gap-1"><MessageCircle className="w-3 h-3" /> {result.comments}</span>
                  <span className="flex items-center gap-1"><Share2 className="w-3 h-3" /> {result.shares}</span>
                </div>
              </div>
            </div>
            <div className="p-3">
              <p className="text-sm font-medium text-white line-clamp-2 mb-2 leading-tight">
                {result.title}
              </p>
              <p className="text-xs text-zinc-500 line-clamp-2 mb-3">
                {result.originalCaption}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => downloadFile(result.audioUrl, 'audio')}
                  disabled={!result.audioUrl}
                  className="flex-1 bg-[#27272a] hover:bg-[#3f3f46] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs py-1.5 rounded transition-colors"
                >
                  Tải Audio
                </button>
                <button
                  onClick={() => downloadFile(result.dubbedUrl, 'video')}
                  className="flex-1 bg-purple-600 hover:bg-purple-700 text-white text-xs py-1.5 rounded transition-colors"
                >
                  Tải Video
                </button>
              </div>
            </div>
          </div>
        ))}
        </div>
      )}
    </div>
  );
}
