import type {
  AppSettings,
  Bookmark,
  BookmarkGroup,
  Note,
  Page,
  Todo,
} from '@/types'
import { STORAGE_KEYS } from './keys'

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  accentColor: '#B91C1C',
  accentMode: 'auto',
  hasBackgroundImage: false,
  activePageId: null,
  dashboardLayout: 'grid',
  showBookmarksWidget: true,
  showTodosWidget: true,
  showNotesWidget: true,
  showGreeting: true,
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
}
