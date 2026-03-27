import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { Layout } from '@/components/layout/Layout'
import { OverviewPage } from '@/pages/Overview'
import { SpotsPage } from '@/pages/Spots'
import { JobsPage } from '@/pages/jobs/JobsPage'
import { CreateJobPage } from '@/pages/jobs/CreateJob'
import { JobDetailsPage } from '@/pages/jobs/JobDetails'
import { ResultsPage } from '@/pages/Results'
import { ParametersPage } from '@/pages/Parameters'
import { AdminPage } from '@/pages/admin/AdminPage'
import { InfrastructurePage } from '@/pages/Infrastructure'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10_000,
      gcTime: 300_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<OverviewPage />} />
            <Route path="spots" element={<SpotsPage />} />
            <Route path="jobs" element={<JobsPage />} />
            <Route path="jobs/create" element={<CreateJobPage />} />
            <Route path="jobs/:jobId" element={<JobDetailsPage />} />
            <Route path="results" element={<ResultsPage />} />
            <Route path="results/:jobId" element={<ResultsPage />} />
            <Route path="parameters" element={<ParametersPage />} />
            <Route path="admin" element={<AdminPage />} />
            <Route path="infrastructure" element={<InfrastructurePage />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  )
}
