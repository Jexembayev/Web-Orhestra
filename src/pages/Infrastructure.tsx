import { Network } from 'lucide-react'

export function InfrastructurePage() {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <div className="w-14 h-14 rounded-2xl bg-surface-2 border border-border flex items-center justify-center">
        <Network className="w-7 h-7 text-gray-600" />
      </div>
      <div className="text-center">
        <h2 className="text-lg font-semibold text-gray-300">Infrastructure</h2>
        <p className="text-sm text-gray-600 mt-1">Coming soon — cluster scaling and topology view</p>
      </div>
    </div>
  )
}
