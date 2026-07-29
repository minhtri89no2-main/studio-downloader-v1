'use client';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { useAppContext } from '@/lib/store';

export function ProgressSection() {
  const { tasks } = useAppContext();

  return (
    <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-5">
      <h2 className="text-lg font-semibold text-white mb-4">Tiến trình (Queues)</h2>
      {tasks.length === 0 ? (
        <div className="text-center py-8 text-sm text-zinc-500 bg-[#09090b] rounded-lg border border-dashed border-[#27272a]">
          Chưa có tiến trình nào đang chạy.
        </div>
      ) : (
        <div className="space-y-3">
        {tasks.map((task) => (
          <div key={task.id} className="bg-[#09090b] border border-[#27272a] rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                {task.status === 'processing' && <Loader2 className="w-4 h-4 text-blue-500 animate-spin flex-shrink-0" />}
                {task.status === 'completed' && <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />}
                {task.status === 'failed' && <XCircle className="w-4 h-4 text-red-500 flex-shrink-0" />}
                <span className="text-sm font-medium text-zinc-200 truncate">{task.name}</span>
                <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider bg-[#27272a] text-zinc-400 flex-shrink-0">
                  {task.type}
                </span>
              </div>
              <span className="text-xs text-zinc-500 ml-4 flex-shrink-0">{task.progress}%</span>
            </div>
            
            <div className="w-full bg-[#27272a] rounded-full h-1.5 mb-1.5 overflow-hidden">
              <div 
                className={`h-1.5 rounded-full transition-all duration-500 ${
                  task.status === 'completed' ? 'bg-green-500' :
                  task.status === 'failed' ? 'bg-red-500' :
                  'bg-blue-500'
                }`}
                style={{ width: `${task.progress}%` }}
              ></div>
            </div>
            
            {task.detail && (
              <p className={`text-xs ${task.status === 'failed' ? 'text-red-400' : 'text-zinc-500'}`}>
                {task.detail}
              </p>
            )}
          </div>
        ))}
        </div>
      )}
    </div>
  );
}
