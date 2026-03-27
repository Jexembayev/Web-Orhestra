import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface JobHistoryEntry {
  jobId: string
  createdAt: string
  label?: string
}

interface JobHistoryState {
  jobs: JobHistoryEntry[]
  addJob: (jobId: string, label?: string) => void
  removeJob: (jobId: string) => void
  clear: () => void
}

const MAX_HISTORY = 50

export const useJobHistoryStore = create<JobHistoryState>()(
  persist(
    (set) => ({
      jobs: [],
      addJob: (jobId, label) =>
        set((state) => {
          const filtered = state.jobs.filter((j) => j.jobId !== jobId)
          const entry: JobHistoryEntry = {
            jobId,
            createdAt: new Date().toISOString(),
            label,
          }
          return { jobs: [entry, ...filtered].slice(0, MAX_HISTORY) }
        }),
      removeJob: (jobId) =>
        set((state) => ({ jobs: state.jobs.filter((j) => j.jobId !== jobId) })),
      clear: () => set({ jobs: [] }),
    }),
    {
      name: 'orhestra_job_history',
    }
  )
)
