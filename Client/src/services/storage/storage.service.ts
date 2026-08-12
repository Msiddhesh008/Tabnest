import type {
  AppSettings,
  Bookmark,
  BookmarkGroup,
  CalendarEvent,
  Note,
  Page,
  Todo,
} from '@/types'
import { STORAGE_KEYS } from './keys'

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  accentColor: '#FFFFFF',
  accentMode: 'auto',
  hasBackgroundImage: false,
  activePageId: null,
  tabView: 'default',
  dockSize: 'medium',
  boardLayout: 'kanban',
  dashboardLayout: 'grid',
  uiStyle: 'glass',
  todoView: 'list',
  showClock: true,
  clockFormat: '12h',
  showPet: false,
  petType: 'cat',
  petSize: 'medium',
  showBookmarksWidget: true,
  showTodosWidget: true,
  showNotesWidget: true,
  showGreeting: true,
}

export interface TabnestBackup {
  version: 1
  exportedAt: string
  pages: Page[]
  bookmarkGroups: BookmarkGroup[]
  bookmarks: Bookmark[]
  todos: Todo[]
  notes: Note[]
  calendarEvents?: CalendarEvent[]
  settings: AppSettings
  seeded: boolean
  backgroundImage: string | null
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value))
}

function hasChromeStorage(): boolean {
  return typeof chrome !== 'undefined' && Boolean(chrome.storage?.local)
}

function normalizeBookmark(raw: Bookmark): Bookmark {
  return {
    ...raw,
    kind: raw.kind ?? 'link',
    url: raw.url ?? '',
    listItems: raw.listItems ?? (raw.kind === 'list' ? [] : undefined),
    description: raw.description ?? '',
  }
}

function normalizeGroup(raw: BookmarkGroup): BookmarkGroup {
  return {
    ...raw,
    columnIndex: raw.columnIndex ?? 0,
    order: raw.order ?? 0,
  }
}

function isTabnestBackup(value: unknown): value is TabnestBackup {
  if (!value || typeof value !== 'object') return false
  const data = value as Partial<TabnestBackup>
  return (
    data.version === 1 &&
    Array.isArray(data.pages) &&
    Array.isArray(data.bookmarkGroups) &&
    Array.isArray(data.bookmarks) &&
    Array.isArray(data.todos) &&
    Array.isArray(data.notes) &&
    typeof data.settings === 'object' &&
    data.settings !== null
  )
}

/** Abstraction over localStorage / chrome.storage for Tabnest data. */
export const StorageService = {
  getBookmarks(): Bookmark[] {
    return readJson<Bookmark[]>(STORAGE_KEYS.bookmarks, []).map(normalizeBookmark)
  },

  saveBookmarks(bookmarks: Bookmark[]): void {
    writeJson(STORAGE_KEYS.bookmarks, bookmarks)
  },

  getBookmarkGroups(): BookmarkGroup[] {
    return readJson<BookmarkGroup[]>(STORAGE_KEYS.bookmarkGroups, []).map(normalizeGroup)
  },

  saveBookmarkGroups(groups: BookmarkGroup[]): void {
    writeJson(STORAGE_KEYS.bookmarkGroups, groups)
  },

  getPages(): Page[] {
    return readJson<Page[]>(STORAGE_KEYS.pages, [])
  },

  savePages(pages: Page[]): void {
    writeJson(STORAGE_KEYS.pages, pages)
  },

  getTodos(): Todo[] {
    return readJson<Todo[]>(STORAGE_KEYS.todos, [])
  },

  saveTodos(todos: Todo[]): void {
    writeJson(STORAGE_KEYS.todos, todos)
  },

  getNotes(): Note[] {
    return readJson<Note[]>(STORAGE_KEYS.notes, [])
  },

  saveNotes(notes: Note[]): void {
    writeJson(STORAGE_KEYS.notes, notes)
  },

  getCalendarEvents(): CalendarEvent[] {
    return readJson<CalendarEvent[]>(STORAGE_KEYS.calendarEvents, [])
  },

  saveCalendarEvents(events: CalendarEvent[]): void {
    writeJson(STORAGE_KEYS.calendarEvents, events)
  },

  getSettings(): AppSettings {
    return { ...DEFAULT_SETTINGS, ...readJson<Partial<AppSettings>>(STORAGE_KEYS.settings, {}) }
  },

  saveSettings(settings: AppSettings): void {
    writeJson(STORAGE_KEYS.settings, settings)
  },

  isSeeded(): boolean {
    return localStorage.getItem(STORAGE_KEYS.seeded) === 'true'
  },

  markSeeded(): void {
    localStorage.setItem(STORAGE_KEYS.seeded, 'true')
  },

  clearSeeded(): void {
    localStorage.removeItem(STORAGE_KEYS.seeded)
  },

  getDefaultSettings(): AppSettings {
    return { ...DEFAULT_SETTINGS }
  },

  async getBackgroundImage(): Promise<string | null> {
    if (hasChromeStorage()) {
      const result = await chrome.storage.local.get(STORAGE_KEYS.backgroundImage)
      const value = result[STORAGE_KEYS.backgroundImage]
      return typeof value === 'string' ? value : null
    }
    return localStorage.getItem(STORAGE_KEYS.backgroundImage)
  },

  async saveBackgroundImage(dataUrl: string | null): Promise<void> {
    if (hasChromeStorage()) {
      if (dataUrl) {
        await chrome.storage.local.set({ [STORAGE_KEYS.backgroundImage]: dataUrl })
      } else {
        await chrome.storage.local.remove(STORAGE_KEYS.backgroundImage)
      }
      return
    }
    if (dataUrl) {
      localStorage.setItem(STORAGE_KEYS.backgroundImage, dataUrl)
    } else {
      localStorage.removeItem(STORAGE_KEYS.backgroundImage)
    }
  },

  /** Snapshot all Tabnest data for migration between devices. */
  async exportAll(): Promise<TabnestBackup> {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      pages: this.getPages(),
      bookmarkGroups: this.getBookmarkGroups(),
      bookmarks: this.getBookmarks(),
      todos: this.getTodos(),
      notes: this.getNotes(),
      calendarEvents: this.getCalendarEvents(),
      settings: this.getSettings(),
      seeded: this.isSeeded(),
      backgroundImage: await this.getBackgroundImage(),
    }
  },

  /** Replace all local data from a backup file. */
  async importAll(raw: unknown): Promise<void> {
    if (!isTabnestBackup(raw)) {
      throw new Error('Invalid Tabnest backup file')
    }

    this.savePages(raw.pages)
    this.saveBookmarkGroups(raw.bookmarkGroups.map(normalizeGroup))
    this.saveBookmarks(raw.bookmarks.map(normalizeBookmark))
    this.saveTodos(raw.todos)
    this.saveNotes(raw.notes)
    this.saveCalendarEvents(
      Array.isArray(raw.calendarEvents) ? raw.calendarEvents : [],
    )
    this.saveSettings({ ...DEFAULT_SETTINGS, ...raw.settings })

    if (raw.seeded) {
      this.markSeeded()
    } else {
      this.clearSeeded()
    }

    await this.saveBackgroundImage(raw.backgroundImage ?? null)
  },
}
