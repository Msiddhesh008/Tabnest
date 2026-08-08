import type { BaseQueryFn } from '@reduxjs/toolkit/query'
import { StorageService } from '@/services/storage/storage.service'
import { DEFAULT_BOARD_COLOR } from '@/utils/boardColors'
import type {
  AppSettings,
  Bookmark,
  BookmarkGroup,
  CalendarEvent,
  CreateBookmarkGroupInput,
  CreateBookmarkInput,
  CreateCalendarEventInput,
  CreateNoteInput,
  CreatePageInput,
  CreateTodoInput,
  Note,
  Page,
  ReorderBoardLayoutInput,
  Todo,
  UpdateBookmarkGroupInput,
  UpdateBookmarkInput,
  UpdateCalendarEventInput,
  UpdateNoteInput,
  UpdatePageInput,
  UpdateSettingsInput,
  UpdateTodoInput,
} from '@/types'

export type ApiMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'

export interface LocalStorageBaseQueryArgs {
  url: string
  method?: ApiMethod
  body?: unknown
}

export interface LocalStorageBaseQueryError {
  status: number
  data: { message: string }
}

function nowIso(): string {
  return new Date().toISOString()
}

function createId(): string {
  return crypto.randomUUID()
}

function notFound(entity: string): LocalStorageBaseQueryError {
  return { status: 404, data: { message: `${entity} not found` } }
}

function badRequest(message: string): LocalStorageBaseQueryError {
  return { status: 400, data: { message } }
}

function faviconForUrl(url: string): string {
  try {
    const host = new URL(url).hostname
    return `https://www.google.com/s2/favicons?domain=${host}&sz=64`
  } catch {
    return ''
  }
}

type HandlerResult = { data: unknown } | { error: LocalStorageBaseQueryError }

function handleBookmarks(
  method: ApiMethod,
  body: unknown,
  id?: string,
  action?: string,
): HandlerResult {
  const bookmarks = StorageService.getBookmarks()

  if (method === 'POST' && (action === 'reorder' || id === 'reorder')) {
    const input = body as { groupId: string; orderedIds: string[] }
    if (!input?.groupId || !Array.isArray(input.orderedIds)) {
      return { error: badRequest('groupId and orderedIds are required') }
    }
    const orderMap = new Map(input.orderedIds.map((itemId, index) => [itemId, index]))
    const next = bookmarks.map((item) => {
      if (item.groupId !== input.groupId || !orderMap.has(item.id)) return item
      return {
        ...item,
        order: orderMap.get(item.id)!,
        updatedAt: nowIso(),
      }
    })
    StorageService.saveBookmarks(next)
    return {
      data: next
        .filter((item) => item.groupId === input.groupId)
        .sort((a, b) => a.order - b.order),
    }
  }

  if (method === 'GET' && !id) {
    return { data: [...bookmarks].sort((a, b) => a.order - b.order) }
  }

  if (method === 'GET' && id) {
    const item = bookmarks.find((b) => b.id === id)
    return item ? { data: item } : { error: notFound('Bookmark') }
  }

  if (method === 'POST') {
    const input = body as CreateBookmarkInput
    const kind = input.kind ?? 'link'
    if (!input?.title?.trim()) {
      return { error: badRequest('Title is required') }
    }
    if (kind === 'link' && !input?.url?.trim()) {
      return { error: badRequest('URL is required for links') }
    }

    const groupItems = bookmarks.filter((b) => b.groupId === (input.groupId ?? null))
    const created: Bookmark = {
      id: createId(),
      title: input.title.trim(),
      kind,
      url: kind === 'link' ? input.url!.trim() : '',
      description: input.description?.trim() ?? '',
      faviconUrl:
        kind === 'link'
          ? input.faviconUrl || faviconForUrl(input.url!)
          : undefined,
      groupId: input.groupId ?? null,
      listItems:
        kind === 'list'
          ? (input.listItems ?? []).map((row) => ({
              id: row.id || createId(),
              text: row.text,
              completed: Boolean(row.completed),
            }))
          : undefined,
      createdAt: nowIso(),
      updatedAt: nowIso(),
      order: input.order ?? groupItems.length,
    }
    StorageService.saveBookmarks([...bookmarks, created])
    return { data: created }
  }

  if ((method === 'PATCH' || method === 'PUT') && id) {
    const input = body as Omit<UpdateBookmarkInput, 'id'>
    const index = bookmarks.findIndex((b) => b.id === id)
    if (index === -1) return { error: notFound('Bookmark') }
    const current = bookmarks[index]
    const nextKind = input.kind ?? current.kind
    const nextUrl = input.url?.trim() ?? current.url
    const updated: Bookmark = {
      ...current,
      ...input,
      id: current.id,
      kind: nextKind,
      title: input.title?.trim() ?? current.title,
      url: nextKind === 'link' ? nextUrl : '',
      description: input.description ?? current.description,
      faviconUrl:
        input.faviconUrl ??
        (input.url ? faviconForUrl(input.url) : current.faviconUrl),
      listItems:
        input.listItems !== undefined
          ? input.listItems.map((row) => ({
              id: row.id || createId(),
              text: row.text,
              completed: Boolean(row.completed),
            }))
          : current.listItems,
      updatedAt: nowIso(),
    }
    const next = [...bookmarks]
    next[index] = updated
    StorageService.saveBookmarks(next)
    return { data: updated }
  }

  if (method === 'DELETE' && id) {
    const exists = bookmarks.some((b) => b.id === id)
    if (!exists) return { error: notFound('Bookmark') }
    StorageService.saveBookmarks(bookmarks.filter((b) => b.id !== id))
    return { data: { id } }
  }

  return { error: badRequest(`Unsupported bookmarks ${method}`) }
}

function handleBookmarkGroups(
  method: ApiMethod,
  body: unknown,
  id?: string,
  action?: string,
): HandlerResult {
  const groups = StorageService.getBookmarkGroups()

  if (method === 'POST' && (action === 'reorder-layout' || id === 'reorder-layout')) {
    const input = body as ReorderBoardLayoutInput
    if (!input?.pageId || !Array.isArray(input.columns)) {
      return { error: badRequest('pageId and columns are required') }
    }
    const next = groups.map((group) => {
      if (group.pageId !== input.pageId) return group
      for (const column of input.columns) {
        const order = column.orderedIds.indexOf(group.id)
        if (order >= 0) {
          return {
            ...group,
            columnIndex: column.columnIndex,
            order,
          }
        }
      }
      return group
    })
    StorageService.saveBookmarkGroups(next)
    return {
      data: next
        .filter((g) => g.pageId === input.pageId)
        .sort((a, b) => a.columnIndex - b.columnIndex || a.order - b.order),
    }
  }

  if (method === 'GET' && !id) {
    return {
      data: [...groups].sort(
        (a, b) => a.columnIndex - b.columnIndex || a.order - b.order,
      ),
    }
  }

  if (method === 'GET' && id) {
    const item = groups.find((g) => g.id === id)
    return item ? { data: item } : { error: notFound('Bookmark group') }
  }

  if (method === 'POST') {
    const input = body as CreateBookmarkGroupInput
    if (!input?.name?.trim()) return { error: badRequest('Name is required') }
    if (!input?.pageId) return { error: badRequest('pageId is required') }
    const columnIndex = input.columnIndex ?? 0
    const columnGroups = groups.filter(
      (g) => g.pageId === input.pageId && g.columnIndex === columnIndex,
    )
    const created: BookmarkGroup = {
      id: createId(),
      name: input.name.trim(),
      pageId: input.pageId,
      columnIndex,
      color: input.color ?? DEFAULT_BOARD_COLOR,
      order: columnGroups.length,
      createdAt: nowIso(),
    }
    StorageService.saveBookmarkGroups([...groups, created])
    return { data: created }
  }

  if ((method === 'PATCH' || method === 'PUT') && id) {
    const input = body as Omit<UpdateBookmarkGroupInput, 'id'>
    const index = groups.findIndex((g) => g.id === id)
    if (index === -1) return { error: notFound('Bookmark group') }
    const current = groups[index]
    const updated: BookmarkGroup = {
      ...current,
      ...input,
      id: current.id,
      pageId: input.pageId ?? current.pageId,
      columnIndex: input.columnIndex ?? current.columnIndex,
      name: input.name?.trim() ?? current.name,
    }
    const next = [...groups]
    next[index] = updated
    StorageService.saveBookmarkGroups(next)
    return { data: updated }
  }

  if (method === 'DELETE' && id) {
    const exists = groups.some((g) => g.id === id)
    if (!exists) return { error: notFound('Bookmark group') }
    StorageService.saveBookmarkGroups(groups.filter((g) => g.id !== id))
    const bookmarks = StorageService.getBookmarks().map((b) =>
      b.groupId === id ? { ...b, groupId: null, updatedAt: nowIso() } : b,
    )
    StorageService.saveBookmarks(bookmarks)
    return { data: { id } }
  }

  return { error: badRequest(`Unsupported bookmark groups ${method}`) }
}

function handlePages(method: ApiMethod, body: unknown, id?: string): HandlerResult {
  const pages = StorageService.getPages()

  if (method === 'GET' && !id) {
    return { data: [...pages].sort((a, b) => a.order - b.order) }
  }

  if (method === 'GET' && id) {
    const item = pages.find((p) => p.id === id)
    return item ? { data: item } : { error: notFound('Page') }
  }

  if (method === 'POST') {
    const input = body as CreatePageInput
    if (!input?.name?.trim()) return { error: badRequest('Name is required') }
    const created: Page = {
      id: createId(),
      name: input.name.trim(),
      order: pages.length,
      createdAt: nowIso(),
    }
    StorageService.savePages([...pages, created])
    return { data: created }
  }

  if ((method === 'PATCH' || method === 'PUT') && id) {
    const input = body as Omit<UpdatePageInput, 'id'>
    const index = pages.findIndex((p) => p.id === id)
    if (index === -1) return { error: notFound('Page') }
    const current = pages[index]
    const updated: Page = {
      ...current,
      ...input,
      id: current.id,
      name: input.name?.trim() ?? current.name,
    }
    const next = [...pages]
    next[index] = updated
    StorageService.savePages(next)
    return { data: updated }
  }

  if (method === 'DELETE' && id) {
    if (pages.length <= 1) {
      return { error: badRequest('Cannot delete the last page') }
    }
    const exists = pages.some((p) => p.id === id)
    if (!exists) return { error: notFound('Page') }

    const remaining = pages.filter((p) => p.id !== id)
    StorageService.savePages(remaining)

    const groups = StorageService.getBookmarkGroups()
    const removedGroupIds = new Set(groups.filter((g) => g.pageId === id).map((g) => g.id))
    StorageService.saveBookmarkGroups(groups.filter((g) => g.pageId !== id))
    StorageService.saveBookmarks(
      StorageService.getBookmarks().filter((b) => !b.groupId || !removedGroupIds.has(b.groupId)),
    )

    const settings = StorageService.getSettings()
    if (settings.activePageId === id) {
      StorageService.saveSettings({
        ...settings,
        activePageId: remaining[0]?.id ?? null,
      })
    }

    return { data: { id } }
  }

  return { error: badRequest(`Unsupported pages ${method}`) }
}

function handleTodos(method: ApiMethod, body: unknown, id?: string, action?: string): HandlerResult {
  const todos = StorageService.getTodos()

  if (method === 'GET' && !id) {
    return {
      data: [...todos].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      ),
    }
  }

  if (method === 'GET' && id) {
    const item = todos.find((t) => t.id === id)
    return item ? { data: item } : { error: notFound('Todo') }
  }

  if (method === 'POST' && action === 'toggle' && id) {
    const index = todos.findIndex((t) => t.id === id)
    if (index === -1) return { error: notFound('Todo') }
    const current = todos[index]
    const updated: Todo = {
      ...current,
      completed: !current.completed,
      updatedAt: nowIso(),
    }
    const next = [...todos]
    next[index] = updated
    StorageService.saveTodos(next)
    return { data: updated }
  }

  if (method === 'POST') {
    const input = body as CreateTodoInput
    if (!input?.title?.trim()) return { error: badRequest('Title is required') }
    const created: Todo = {
      id: createId(),
      title: input.title.trim(),
      completed: false,
      dueDate: input.dueDate ?? null,
      priority: input.priority ?? 'medium',
      urgent: input.urgent ?? false,
      important: input.important ?? false,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    }
    StorageService.saveTodos([created, ...todos])
    return { data: created }
  }

  if ((method === 'PATCH' || method === 'PUT') && id) {
    const input = body as Omit<UpdateTodoInput, 'id'>
    const index = todos.findIndex((t) => t.id === id)
    if (index === -1) return { error: notFound('Todo') }
    const current = todos[index]
    const updated: Todo = {
      ...current,
      ...input,
      id: current.id,
      title: input.title?.trim() ?? current.title,
      updatedAt: nowIso(),
    }
    const next = [...todos]
    next[index] = updated
    StorageService.saveTodos(next)
    return { data: updated }
  }

  if (method === 'DELETE' && id) {
    const exists = todos.some((t) => t.id === id)
    if (!exists) return { error: notFound('Todo') }
    StorageService.saveTodos(todos.filter((t) => t.id !== id))
    return { data: { id } }
  }

  return { error: badRequest(`Unsupported todos ${method}`) }
}

function handleNotes(method: ApiMethod, body: unknown, id?: string): HandlerResult {
  const notes = StorageService.getNotes()

  if (method === 'GET' && !id) {
    return {
      data: [...notes].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      ),
    }
  }

  if (method === 'GET' && id) {
    const item = notes.find((n) => n.id === id)
    return item ? { data: item } : { error: notFound('Note') }
  }

  if (method === 'POST') {
    const input = body as CreateNoteInput
    if (!input?.title?.trim()) return { error: badRequest('Title is required') }
    const created: Note = {
      id: createId(),
      title: input.title.trim(),
      content: input.content?.trim() ?? '',
      createdAt: nowIso(),
      updatedAt: nowIso(),
    }
    StorageService.saveNotes([created, ...notes])
    return { data: created }
  }

  if ((method === 'PATCH' || method === 'PUT') && id) {
    const input = body as Omit<UpdateNoteInput, 'id'>
    const index = notes.findIndex((n) => n.id === id)
    if (index === -1) return { error: notFound('Note') }
    const current = notes[index]
    const updated: Note = {
      ...current,
      ...input,
      id: current.id,
      title: input.title?.trim() ?? current.title,
      content: input.content ?? current.content,
      updatedAt: nowIso(),
    }
    const next = [...notes]
    next[index] = updated
    StorageService.saveNotes(next)
    return { data: updated }
  }

  if (method === 'DELETE' && id) {
    const exists = notes.some((n) => n.id === id)
    if (!exists) return { error: notFound('Note') }
    StorageService.saveNotes(notes.filter((n) => n.id !== id))
    return { data: { id } }
  }

  return { error: badRequest(`Unsupported notes ${method}`) }
}

function handleCalendarEvents(
  method: ApiMethod,
  body: unknown,
  id?: string,
): HandlerResult {
  const events = StorageService.getCalendarEvents()

  if (method === 'GET' && !id) {
    return {
      data: [...events].sort((a, b) =>
        a.date === b.date
          ? new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
          : a.date.localeCompare(b.date),
      ),
    }
  }

  if (method === 'GET' && id) {
    const item = events.find((e) => e.id === id)
    return item ? { data: item } : { error: notFound('CalendarEvent') }
  }

  if (method === 'POST') {
    const input = body as CreateCalendarEventInput
    if (!input?.title?.trim()) return { error: badRequest('Title is required') }
    if (!input?.date?.trim()) return { error: badRequest('Date is required') }
    const created: CalendarEvent = {
      id: createId(),
      title: input.title.trim(),
      date: input.date.trim(),
      notes: input.notes?.trim() ?? null,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    }
    StorageService.saveCalendarEvents([created, ...events])
    return { data: created }
  }

  if ((method === 'PATCH' || method === 'PUT') && id) {
    const input = body as Omit<UpdateCalendarEventInput, 'id'>
    const index = events.findIndex((e) => e.id === id)
    if (index === -1) return { error: notFound('CalendarEvent') }
    const current = events[index]
    const updated: CalendarEvent = {
      ...current,
      ...input,
      id: current.id,
      title: input.title?.trim() ?? current.title,
      date: input.date?.trim() ?? current.date,
      notes: input.notes !== undefined ? input.notes?.trim() ?? null : current.notes,
      updatedAt: nowIso(),
    }
    const next = [...events]
    next[index] = updated
    StorageService.saveCalendarEvents(next)
    return { data: updated }
  }

  if (method === 'DELETE' && id) {
    const exists = events.some((e) => e.id === id)
    if (!exists) return { error: notFound('CalendarEvent') }
    StorageService.saveCalendarEvents(events.filter((e) => e.id !== id))
    return { data: { id } }
  }

  return { error: badRequest(`Unsupported calendar-events ${method}`) }
}

function handleSettings(method: ApiMethod, body: unknown): HandlerResult {
  if (method === 'GET') {
    return { data: StorageService.getSettings() }
  }

  if (method === 'PATCH' || method === 'PUT') {
    const input = (body ?? {}) as UpdateSettingsInput
    const updated: AppSettings = {
      ...StorageService.getSettings(),
      ...input,
    }
    StorageService.saveSettings(updated)
    return { data: updated }
  }

  return { error: badRequest(`Unsupported settings ${method}`) }
}

/**
 * RTK Query base query that mimics REST over Local Storage.
 * Swap with fetchBaseQuery({ baseUrl }) later without changing components.
 */
export const localStorageBaseQuery: BaseQueryFn<
  LocalStorageBaseQueryArgs,
  unknown,
  LocalStorageBaseQueryError
> = async ({ url, method = 'GET', body }) => {
  await new Promise((resolve) => setTimeout(resolve, 80))

  const normalized = url.replace(/^\//, '')
  const [resource, id, action] = normalized.split('/')

  let result: HandlerResult

  switch (resource) {
    case 'bookmarks':
      result = handleBookmarks(method, body, id, action)
      break
    case 'bookmark-groups':
      result = handleBookmarkGroups(method, body, id, action)
      break
    case 'pages':
      result = handlePages(method, body, id)
      break
    case 'todos':
      result = handleTodos(method, body, id, action)
      break
    case 'notes':
      result = handleNotes(method, body, id)
      break
    case 'calendar-events':
      result = handleCalendarEvents(method, body, id)
      break
    case 'settings':
      result = handleSettings(method, body)
      break
    default:
      result = { error: { status: 404, data: { message: `Unknown resource: ${resource}` } } }
  }

  return result
}
