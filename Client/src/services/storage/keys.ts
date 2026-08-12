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
  driveBackupFileId: 'tabnest:driveBackupFileId',
  driveBackupAt: 'tabnest:driveBackupAt',
} as const

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS]
