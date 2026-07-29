export function Sidebar() {
  const platforms = [
    { name: 'TikTok', icon: '🎵', active: true },
    { name: 'Douyin', icon: '🎵', active: false },
    { name: 'Rednote', icon: '📕', active: false },
    { name: 'Instagram', icon: '📸', active: false },
    { name: 'Facebook', icon: '📘', active: false },
  ];

  return (
    <aside className="w-64 bg-[#18181b] border-r border-[#27272a] flex flex-col">
      <div className="h-16 flex items-center px-6 border-b border-[#27272a]">
        <h1 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
          <span className="bg-blue-600 text-white p-1 rounded text-xs">SD</span>
          Studio Downloader v1
        </h1>
      </div>
      <div className="flex-1 py-4">
        <div className="px-4 mb-2 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
          Nền tảng
        </div>
        <nav className="space-y-1 px-2">
          {platforms.map((p) => (
            <button
              key={p.name}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
                p.active
                  ? 'bg-blue-600/10 text-blue-500'
                  : 'text-zinc-400 hover:bg-[#27272a] hover:text-white'
              }`}
            >
              <span>{p.icon}</span>
              <span className="font-medium text-sm">{p.name}</span>
            </button>
          ))}
        </nav>
      </div>
      <div className="p-4 border-t border-[#27272a]">
        <div className="flex items-center gap-3 text-sm text-zinc-400 hover:text-white cursor-pointer transition-colors">
          <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center">
            ⚙️
          </div>
          <span>Cài đặt hệ thống</span>
        </div>
      </div>
    </aside>
  );
}
