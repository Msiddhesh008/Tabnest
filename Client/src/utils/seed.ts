import { StorageService } from '@/services/storage/storage.service'
import { STORAGE_KEYS } from '@/services/storage/keys'
import type { BookmarkGroup, Page } from '@/types'
import { BOARD_COLUMN_COUNT } from '@/utils/boardLayout'

/** Ensure a default Home page exists and all boards have pageId / columnIndex. */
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

/**
 * Bootstrap a brand-new install: Home page only, no demo boards/links/todos/notes.
 * Also runs light migrations for existing installs.
 */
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
    if (
      settings.accentMode === undefined ||
      settings.hasBackgroundImage === undefined ||
      settings.tabView === undefined ||
      settings.dockSize === undefined ||
      settings.boardLayout === undefined
    ) {
      StorageService.saveSettings({
        ...settings,
        accentMode: settings.accentMode ?? 'auto',
        hasBackgroundImage: settings.hasBackgroundImage ?? false,
        tabView: settings.tabView ?? 'default',
        dockSize: settings.dockSize ?? 'medium',
        boardLayout: settings.boardLayout ?? 'kanban',
      })
    }
    migratePagesIfNeeded()
    return
  }

  const homeId = migratePagesIfNeeded()
  StorageService.saveSettings({
    ...StorageService.getDefaultSettings(),
    activePageId: homeId,
  })
  StorageService.markSeeded()
}
