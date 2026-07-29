import { Sidebar } from "@/components/sidebar"
import { DownloadSection } from "@/components/download-section"
import { DubSection } from "@/components/dub-section"
import { ProgressSection } from "@/components/progress-section"
import { ResultSection } from "@/components/result-section"

export default function Home() {
  return (
    <div className="flex h-screen bg-[#09090b] text-white overflow-hidden font-sans">
      <Sidebar />
      <main className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
        <div className="max-w-7xl mx-auto w-full flex flex-col gap-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <DownloadSection />
            <DubSection />
          </div>
          <ProgressSection />
          <ResultSection />
        </div>
      </main>
    </div>
  )
}
