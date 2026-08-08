export const STORAGE_KEYS = {
  bookmarks: 'tabnest:bookmarks',
  bookmarkGroups: 'tabnest:bookmarkGroups',
  pages: 'tabnest:pages',
  todos: 'tabnest:todos',
  notes: 'tabnest:notes',
  calendarEvents: 'tabnest:calendarEvents',
  settings: 'tabnest:settings',
  seeded: 'tabnest:seeded',
  backgroundImage: 'tabnest:backgroundImage',
  auth: 'tabnest:auth',
  lastSyncMeta: 'tabnest:lastSyncMeta',
} as const

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS]
