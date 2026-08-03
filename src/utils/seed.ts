import { StorageService } from '@/services/storage/storage.service'
import { STORAGE_KEYS } from '@/services/storage/keys'
import type { Bookmark, BookmarkGroup, Note, Page, Todo } from '@/types'
import { BOARD_COLUMN_COUNT } from '@/utils/boardLayout'

/** Ensure a default Home page exists and all boards have pageId. */
export function migratePagesIfNeeded(): string {
  let pages = StorageService.getPages()
  let homeId = pages.find((p) => p.name === 'Home')?.id ?? pages[0]?.id

  if (!homeId) {
    homeId = crypto.randomUUID()
    const home: Page = {
      id: homeId,
      name: 'Home',
      order: 0,
      createdAt: new Date().toISOString(),
    }
    pages = [home]
    StorageService.savePages(pages)
  }

  const groups = StorageService.getBookmarkGroups()
  if (groups.some((g) => !g.pageId)) {
    StorageService.saveBookmarkGroups(
      groups.map((g) => ({
        ...g,
        pageId: g.pageId || homeId!,
      })),
    )
  }

  // Migrate boards missing columnIndex into a round-robin column layout
  // Read raw storage so normalizeGroup's default 0 does not hide the need to migrate.
  let rawGroups: BookmarkGroup[] = []
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.bookmarkGroups)
    rawGroups = raw ? (JSON.parse(raw) as BookmarkGroup[]) : []
  } catch {
    rawGroups = StorageService.getBookmarkGroups()
  }
  if (rawGroups.some((g) => g.columnIndex === undefined || g.columnIndex === null)) {
    const byPage = new Map<string, BookmarkGroup[]>()
    for (const group of rawGroups) {
      const list = byPage.get(group.pageId) ?? []
      list.push(group)
      byPage.set(group.pageId, list)
    }
    const migrated: BookmarkGroup[] = []
    for (const [, pageGroups] of byPage) {
      pageGroups
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .forEach((group, index) => {
          migrated.push({
            ...group,
            columnIndex: index % BOARD_COLUMN_COUNT,
            order: Math.floor(index / BOARD_COLUMN_COUNT),
          })
        })
    }
    StorageService.saveBookmarkGroups(migrated)
  }

  const settings = StorageService.getSettings()
  if (!settings.activePageId || !pages.some((p) => p.id === settings.activePageId)) {
    StorageService.saveSettings({ ...settings, activePageId: homeId })
  }

  return homeId
}

/** Seeds sample boards/links/lists on first launch. */
export function seedIfNeeded(): void {
  if (StorageService.isSeeded()) {
    const bookmarks = StorageService.getBookmarks()
    if (bookmarks.some((b) => !b.kind)) {
      StorageService.saveBookmarks(
        bookmarks.map((b) => ({
          ...b,
          kind: b.kind ?? 'link',
          description: b.description ?? '',
        })),
      )
    }
    const settings = StorageService.getSettings()
    if (settings.accentMode === undefined || settings.hasBackgroundImage === undefined) {
      StorageService.saveSettings({
        ...settings,
        accentMode: settings.accentMode ?? 'auto',
        hasBackgroundImage: settings.hasBackgroundImage ?? false,
      })
    }
    migratePagesIfNeeded()
    return
  }

  const now = Date.now()
  const iso = (offsetMs: number) => new Date(now - offsetMs).toISOString()
  const homeId = crypto.randomUUID()

  const pages: Page[] = [
    {
      id: homeId,
      name: 'Home',
      order: 0,
      createdAt: iso(90_000_000),
    },
  ]

  const groups: BookmarkGroup[] = [
    {
      id: crypto.randomUUID(),
      name: 'Daily',
      pageId: homeId,
      columnIndex: 0,
      color: '#B91C1C',
      order: 0,
      createdAt: iso(86_400_000),
    },
    {
      id: crypto.randomUUID(),
      name: 'Learning',
      pageId: homeId,
      columnIndex: 1,
      color: '#0369A1',
      order: 0,
      createdAt: iso(86_400_000),
    },
  ]

  const bookmarks: Bookmark[] = [
    {
      id: crypto.randomUUID(),
      title: 'GitHub',
      kind: 'link',
      url: 'https://github.com',
      description: '',
      faviconUrl: 'https://www.google.com/s2/favicons?domain=github.com&sz=64',
      groupId: groups[0].id,
      createdAt: iso(50_000_000),
      updatedAt: iso(50_000_000),
      order: 0,
    },
    {
      id: crypto.randomUUID(),
      title: 'Focus list',
      kind: 'list',
      url: '',
      groupId: groups[0].id,
      listItems: [
        { id: crypto.randomUUID(), text: 'Review Tabnest boards', completed: false },
        { id: crypto.randomUUID(), text: 'Upload a background', completed: false },
        { id: crypto.randomUUID(), text: 'Drag to reorder', completed: true },
      ],
      createdAt: iso(45_000_000),
      updatedAt: iso(45_000_000),
      order: 1,
    },
    {
      id: crypto.randomUUID(),
      title: 'React Docs',
      kind: 'link',
      url: 'https://react.dev',
      description: '',
      faviconUrl: 'https://www.google.com/s2/favicons?domain=react.dev&sz=64',
      groupId: groups[1].id,
      createdAt: iso(30_000_000),
      updatedAt: iso(30_000_000),
      order: 0,
    },
    {
      id: crypto.randomUUID(),
      title: 'MDN Web Docs',
      kind: 'link',
      url: 'https://developer.mozilla.org',
      description: '',
      faviconUrl: 'https://www.google.com/s2/favicons?domain=developer.mozilla.org&sz=64',
      groupId: groups[1].id,
      createdAt: iso(25_000_000),
      updatedAt: iso(25_000_000),
      order: 1,
    },
  ]

  const todos: Todo[] = [
    {
      id: crypto.randomUUID(),
      title: 'Try drag-and-drop lists',
      completed: false,
      dueDate: new Date().toISOString().slice(0, 10),
      priority: 'high',
      createdAt: iso(20_000_000),
      updatedAt: iso(20_000_000),
    },
  ]

  const notes: Note[] = [
    {
      id: crypto.randomUUID(),
      title: 'Welcome to Tabnest',
      content:
        'Boards float over your background. Add links or lists, then drag to reorder.',
      createdAt: iso(8_000_000),
      updatedAt: iso(8_000_000),
    },
  ]

  StorageService.savePages(pages)
  StorageService.saveBookmarkGroups(groups)
  StorageService.saveBookmarks(bookmarks)
  StorageService.saveTodos(todos)
  StorageService.saveNotes(notes)
  StorageService.saveSettings({
    ...StorageService.getDefaultSettings(),
    activePageId: homeId,
  })
  StorageService.markSeeded()
}
