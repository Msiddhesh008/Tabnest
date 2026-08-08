import { StorageService, type TabnestBackup } from '@/services/storage/storage.service'
import { setLastSyncMeta } from '@/utils/syncMeta'

const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '')

export interface SyncPushResult {
  ok: boolean
  counts: {
    pages: number
    groups: number
    bookmarks: number
    todos: number
    notes: number
    calendarEvents: number
  }
}

async function authFetch(path: string, token: string, init?: RequestInit) {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(init?.headers ?? {}),
    },
  })
  const data = (await res.json().catch(() => ({}))) as { message?: string } & Record<string, unknown>
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`)
  }
  return data
}

/** Upload local Tabnest data to the signed-in user's cloud DB. */
export async function pushLocalToCloud(token: string): Promise<SyncPushResult> {
  const backup = await StorageService.exportAll()
  const data = await authFetch('/sync/push', token, {
    method: 'POST',
    body: JSON.stringify(backup),
  })
  setLastSyncMeta('push')
  const result = data as unknown as SyncPushResult
  return {
    ok: result.ok ?? true,
    counts: {
      pages: result.counts?.pages ?? backup.pages.length,
      groups: result.counts?.groups ?? backup.bookmarkGroups.length,
      bookmarks: result.counts?.bookmarks ?? backup.bookmarks.length,
      todos: result.counts?.todos ?? backup.todos.length,
      notes: result.counts?.notes ?? backup.notes.length,
      calendarEvents: result.counts?.calendarEvents ?? backup.calendarEvents?.length ?? 0,
    },
  }
}

/** Download cloud data and replace local storage. */
export async function pullCloudToLocal(token: string): Promise<TabnestBackup> {
  const data = await authFetch('/sync/pull', token, { method: 'GET' })
  await StorageService.importAll(data)
  setLastSyncMeta('pull')
  return data as unknown as TabnestBackup
}
