import { STORAGE_KEYS } from '@/services/storage/keys'

export type SyncKind = 'push' | 'pull'

export interface LastSyncMeta {
  at: string
  kind: SyncKind
}

export function getLastSyncMeta(): LastSyncMeta | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.lastSyncMeta)
    if (!raw) return null
    const parsed = JSON.parse(raw) as LastSyncMeta
    if (!parsed?.at || (parsed.kind !== 'push' && parsed.kind !== 'pull')) return null
    return parsed
  } catch {
    return null
  }
}

export function setLastSyncMeta(kind: SyncKind): LastSyncMeta {
  const meta: LastSyncMeta = { at: new Date().toISOString(), kind }
  localStorage.setItem(STORAGE_KEYS.lastSyncMeta, JSON.stringify(meta))
  return meta
}

/** Locale datetime for Settings (full). */
export function formatSyncTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

/** Short time for New Tab chrome. */
export function formatSyncTimeShort(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    day: 'numeric',
    month: 'short',
  })
}

export function syncKindLabel(kind: SyncKind): string {
  return kind === 'push' ? 'uploaded' : 'restored'
}
