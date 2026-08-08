import { configureStore } from '@reduxjs/toolkit'
import { setupListeners } from '@reduxjs/toolkit/query'
import { api } from '@/services/api'
import authReducer from '@/features/auth/slice'
import bookmarksReducer from '@/features/bookmarks/slice'
import bookmarkGroupsReducer from '@/features/bookmarkGroups/slice'
import todosReducer from '@/features/todos/slice'
import notesReducer from '@/features/notes/slice'
import calendarReducer from '@/features/calendar/slice'
import settingsReducer from '@/features/settings/slice'
import dashboardReducer from '@/features/dashboard/slice'
import uiReducer from '@/features/ui/slice'
import pagesReducer from '@/features/pages/slice'

import '@/features/bookmarks/bookmarkApi'
import '@/features/bookmarkGroups/bookmarkGroupApi'
import '@/features/pages/pageApi'
import '@/features/todos/todoApi'
import '@/features/notes/notesApi'
import '@/features/calendar/calendarApi'
import '@/features/settings/settingsApi'
import '@/features/wallpapers/wallpaperApi'

export const store = configureStore({
  reducer: {
    [api.reducerPath]: api.reducer,
    auth: authReducer,
    bookmarks: bookmarksReducer,
    bookmarkGroups: bookmarkGroupsReducer,
    pages: pagesReducer,
    todos: todosReducer,
    notes: notesReducer,
    calendar: calendarReducer,
    settings: settingsReducer,
    dashboard: dashboardReducer,
    ui: uiReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(api.middleware),
})


setupListeners(store.dispatch)

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
