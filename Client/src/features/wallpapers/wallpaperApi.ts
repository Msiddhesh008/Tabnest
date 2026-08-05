import { api } from '@/services/api'
import type { ThemePreset } from '@/data/themes'
import type { LocalStorageBaseQueryError } from '@/services/localStorageBaseQuery'

const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ||
  'http://localhost:3001'

export type WallpaperPreset = ThemePreset & { slug?: string; order?: number }

export interface CreateWallpaperInput {
  name: string
  fullDataUrl: string
  thumbDataUrl?: string
  token: string
}

export interface DeleteWallpaperInput {
  slug: string
  token: string
}

function fetchError(message: string, status = 500): LocalStorageBaseQueryError {
  return { status, data: { message } }
}

export const wallpaperApi = api.injectEndpoints({
  endpoints: (build) => ({
    getWallpapers: build.query<WallpaperPreset[], void>({
      async queryFn() {
        try {
          const res = await fetch(`${API_URL}/wallpapers`)
          if (!res.ok) {
            return { error: fetchError(`Wallpapers request failed (${res.status})`, res.status) }
          }
          const data = (await res.json()) as WallpaperPreset[]
          return { data }
        } catch (error) {
          return {
            error: fetchError(
              error instanceof Error ? error.message : 'Failed to load wallpapers',
            ),
          }
        }
      },
      providesTags: ['Wallpaper'],
    }),
    createWallpaper: build.mutation<WallpaperPreset, CreateWallpaperInput>({
      async queryFn({ name, fullDataUrl, thumbDataUrl, token }) {
        try {
          const res = await fetch(`${API_URL}/wallpapers`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ name, fullDataUrl, thumbDataUrl }),
          })
          const data = (await res.json()) as WallpaperPreset & { message?: string }
          if (!res.ok) {
            return { error: fetchError(data.message || 'Failed to add wallpaper', res.status) }
          }
          return { data }
        } catch (error) {
          return {
            error: fetchError(
              error instanceof Error ? error.message : 'Failed to add wallpaper',
            ),
          }
        }
      },
      invalidatesTags: ['Wallpaper'],
    }),
    deleteWallpaper: build.mutation<{ ok: boolean; slug: string }, DeleteWallpaperInput>({
      async queryFn({ slug, token }) {
        try {
          const res = await fetch(`${API_URL}/wallpapers/${encodeURIComponent(slug)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          })
          const data = (await res.json()) as { ok?: boolean; slug?: string; message?: string }
          if (!res.ok) {
            return { error: fetchError(data.message || 'Failed to delete wallpaper', res.status) }
          }
          return { data: { ok: true, slug: data.slug || slug } }
        } catch (error) {
          return {
            error: fetchError(
              error instanceof Error ? error.message : 'Failed to delete wallpaper',
            ),
          }
        }
      },
      invalidatesTags: ['Wallpaper'],
    }),
  }),
})

export const {
  useGetWallpapersQuery,
  useCreateWallpaperMutation,
  useDeleteWallpaperMutation,
} = wallpaperApi
