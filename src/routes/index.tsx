import { lazy, Suspense, type ReactNode } from 'react'
import { createHashRouter, Navigate } from 'react-router-dom'
import { NewTabLayout } from '@/layouts/NewTabLayout'
import { Skeleton } from '@/components/ui/skeleton'

const DashboardPage = lazy(() => import('@/pages/DashboardPage'))
const TodosPage = lazy(() => import('@/pages/TodosPage'))
const NotesPage = lazy(() => import('@/pages/NotesPage'))
const SettingsPage = lazy(() => import('@/pages/SettingsPage'))

function PageFallback() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-48 bg-white/10" />
      <Skeleton className="h-40 w-full bg-white/10" />
    </div>
  )
}

function withSuspense(element: ReactNode) {
  return <Suspense fallback={<PageFallback />}>{element}</Suspense>
}

export const router = createHashRouter([
  {
    path: '/',
    element: <NewTabLayout />,
    children: [
      { index: true, element: withSuspense(<DashboardPage />) },
      { path: 'bookmarks', element: <Navigate to="/" replace /> },
      { path: 'todos', element: withSuspense(<TodosPage />) },
      { path: 'notes', element: withSuspense(<NotesPage />) },
      { path: 'settings', element: withSuspense(<SettingsPage />) },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])
