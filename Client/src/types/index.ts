export type ThemeMode = 'light' | 'dark' | 'system'

export type TodoPriority = 'low' | 'medium' | 'high'

export type BoardItemKind = 'link' | 'list'

export type AccentMode = 'auto' | 'manual'

export type TabViewMode = 'default' | 'dock'

export type DockSize = 'small' | 'medium' | 'large'

export type BoardLayoutMode = 'kanban' | 'folder'

/** Surface style: current glass look, or soft neumorphism. */
export type UiStyle = 'glass' | 'neumorph'

/** Todos page layout: simple list or Eisenhower matrix. */
export type TodoViewMode = 'list' | 'matrix'

export interface ListItem {
  id: string
  text: string
  completed: boolean
}

export interface Page {
  id: string
  name: string
  order: number
  createdAt: string
}

export interface Bookmark {
  id: string
  title: string
  kind: BoardItemKind
  url: string
  description?: string
  faviconUrl?: string
  groupId?: string | null
  listItems?: ListItem[]
  createdAt: string
  updatedAt: string
  order: number
}

export interface BookmarkGroup {
  id: string
  name: string
  pageId: string
  columnIndex: number
  color?: string
  order: number
  createdAt: string
}

export interface Todo {
  id: string
  title: string
  completed: boolean
  dueDate?: string | null
  priority: TodoPriority
  /** Eisenhower: needs attention soon. Defaults false when missing. */
  urgent?: boolean
  /** Eisenhower: high-value work. Defaults false when missing. */
  important?: boolean
  createdAt: string
  updatedAt: string
}

export interface Note {
  id: string
  title: string
  content: string
  createdAt: string
  updatedAt: string
}

export interface CalendarEvent {
  id: string
  title: string
  date: string
  notes?: string | null
  createdAt: string
  updatedAt: string
}

export interface AppSettings {
  theme: ThemeMode
  accentColor: string
  accentMode: AccentMode
  hasBackgroundImage: boolean
  activePageId: string | null
  tabView: TabViewMode
  dockSize: DockSize
  boardLayout: BoardLayoutMode
  dashboardLayout: 'grid' | 'compact'
  uiStyle: UiStyle
  todoView: TodoViewMode
  showBookmarksWidget: boolean
  showTodosWidget: boolean
  showNotesWidget: boolean
  showGreeting: boolean
}

export interface CreateBookmarkInput {
  title: string
  kind?: BoardItemKind
  url?: string
  description?: string
  faviconUrl?: string
  groupId?: string | null
  listItems?: ListItem[]
  order?: number
}

export interface UpdateBookmarkInput {
  id: string
  title?: string
  kind?: BoardItemKind
  url?: string
  description?: string
  faviconUrl?: string
  groupId?: string | null
  listItems?: ListItem[]
  order?: number
}

export interface ReorderBookmarksInput {
  groupId: string
  orderedIds: string[]
}

export interface CreateBookmarkGroupInput {
  name: string
  pageId: string
  color?: string
  columnIndex?: number
}

export interface UpdateBookmarkGroupInput {
  id: string
  name?: string
  pageId?: string
  color?: string
  order?: number
  columnIndex?: number
}

export interface ReorderBoardLayoutColumn {
  columnIndex: number
  orderedIds: string[]
}

export interface ReorderBoardLayoutInput {
  pageId: string
  columns: ReorderBoardLayoutColumn[]
}

export interface CreatePageInput {
  name: string
}

export interface UpdatePageInput {
  id: string
  name?: string
  order?: number
}

export interface CreateTodoInput {
  title: string
  dueDate?: string | null
  priority?: TodoPriority
  urgent?: boolean
  important?: boolean
}

export interface UpdateTodoInput {
  id: string
  title?: string
  completed?: boolean
  dueDate?: string | null
  priority?: TodoPriority
  urgent?: boolean
  important?: boolean
}

export interface CreateNoteInput {
  title: string
  content?: string
}

export interface UpdateNoteInput {
  id: string
  title?: string
  content?: string
}

export interface CreateCalendarEventInput {
  title: string
  date: string
  notes?: string | null
}

export interface UpdateCalendarEventInput {
  id: string
  title?: string
  date?: string
  notes?: string | null
}

export type UpdateSettingsInput = Partial<AppSettings>
