import { createHashRouter, Navigate } from 'react-router-dom'
import { NewTabLayout } from '@/layouts/NewTabLayout'
import DashboardPage from '@/pages/DashboardPage'
import TodosPage from '@/pages/TodosPage'
import NotesPage from '@/pages/NotesPage'
import NoteEditorPage from '@/pages/NoteEditorPage'
import CalendarPage from '@/pages/CalendarPage'
import SettingsPage from '@/pages/SettingsPage'

export const router = createHashRouter([
  {
    path: '/',
    element: <NewTabLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'bookmarks', element: <Navigate to="/" replace /> },
      { path: 'todos', element: <TodosPage /> },
      { path: 'notes', element: <NotesPage /> },
      { path: 'notes/:noteId', element: <NoteEditorPage /> },
      { path: 'calendar', element: <CalendarPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])
