import { createApi } from '@reduxjs/toolkit/query/react'
import { localStorageBaseQuery } from '@/services/localStorageBaseQuery'

/**
 * Shared RTK Query API.
 * To switch to a real backend later:
 *   baseQuery: fetchBaseQuery({ baseUrl: 'https://api.example.com' })
 */
export const api = createApi({
  reducerPath: 'api',
  baseQuery: localStorageBaseQuery,
  tagTypes: [
    'Bookmark',
    'BookmarkGroup',
    'Page',
    'Todo',
    'Note',
    'CalendarEvent',
    'Settings',
    'Wallpaper',
  ],
  endpoints: () => ({}),
})
