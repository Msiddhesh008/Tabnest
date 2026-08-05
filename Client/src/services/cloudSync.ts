import { StorageService, type TabnestBackup } from '@/services/storage/storage.service'

const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ||
  'http://localhost:3001'

export interface SyncPushResult {
  ok: boolean
  counts: {
    pages: number
    groups: number
    bookmarks: number
    todos: number
    notes: number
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
  return data as unknown as SyncPushResult
}

/** Download cloud data and replace local storage. */
export async function pullCloudToLocal(token: string): Promise<TabnestBackup> {
  const data = await authFetch('/sync/pull', token, { method: 'GET' })
  await StorageService.importAll(data)
  return data as unknown as TabnestBackup
}
