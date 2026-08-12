import { useCallback, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Calendar,
  CheckSquare,
  ExternalLink,
  Folder,
  StickyNote,
} from 'lucide-react'
import { useGetBookmarksQuery } from '@/features/bookmarks/bookmarkApi'
import { useGetBookmarkGroupsQuery } from '@/features/bookmarkGroups/bookmarkGroupApi'
import { useGetCalendarEventsQuery } from '@/features/calendar/calendarApi'
import { useGetNotesQuery } from '@/features/notes/notesApi'
import { useGetPagesQuery } from '@/features/pages/pageApi'
import { useGetTodosQuery } from '@/features/todos/todoApi'
import { setActivePageId } from '@/features/pages/slice'
import { setGlobalSearch } from '@/features/ui/slice'
import { useUpdateSettingsMutation } from '@/features/settings/settingsApi'
import { useAppDispatch } from '@/store/hooks'
import { cn } from '@/utils/cn'
import { stripHtml } from '@/utils/stripHtml'

const PER_SECTION = 8

type ResultKind = 'link' | 'board' | 'todo' | 'note' | 'event'

interface SearchHit {
  id: string
  kind: ResultKind
  title: string
  meta?: string
  faviconUrl?: string
  url?: string
  pageId?: string
}

interface SearchResultsProps {
  query: string
  onClose: () => void
  className?: string
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

/** Glass dropdown of searchable links, boards, todos, and notes. */
export function SearchResults({ query, onClose, className }: SearchResultsProps) {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const [updateSettings] = useUpdateSettingsMutation()

  const { data: bookmarks = [] } = useGetBookmarksQuery()
  const { data: groups = [] } = useGetBookmarkGroupsQuery()
  const { data: todos = [] } = useGetTodosQuery()
  const { data: notes = [] } = useGetNotesQuery()
  const { data: events = [] } = useGetCalendarEventsQuery()
  const { data: pages = [] } = useGetPagesQuery()

  const q = query.trim().toLowerCase()

  const { links, boards, todoHits, noteHits, eventHits } = useMemo(() => {
    if (!q) {
      return {
        links: [] as SearchHit[],
        boards: [] as SearchHit[],
        todoHits: [] as SearchHit[],
        noteHits: [] as SearchHit[],
        eventHits: [] as SearchHit[],
      }
    }

    const groupById = new Map(groups.map((g) => [g.id, g]))
    const pageById = new Map(pages.map((p) => [p.id, p]))

    const links: SearchHit[] = bookmarks
      .filter((b) => b.kind === 'link')
      .filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.url?.toLowerCase().includes(q) ||
          b.description?.toLowerCase().includes(q),
      )
      .slice(0, PER_SECTION)
      .map((b) => {
        const group = b.groupId ? groupById.get(b.groupId) : undefined
        return {
          id: b.id,
          kind: 'link' as const,
          title: b.title,
          meta: [group?.name, b.url ? hostOf(b.url) : null].filter(Boolean).join(' · '),
          faviconUrl: b.faviconUrl,
          url: b.url,
          pageId: group?.pageId,
        }
      })

    const boards: SearchHit[] = groups
      .filter(
        (g) =>
          g.name.toLowerCase().includes(q) ||
          bookmarks.some(
            (b) =>
              b.groupId === g.id &&
              (b.title.toLowerCase().includes(q) ||
                b.url?.toLowerCase().includes(q) ||
                b.listItems?.some((row) => row.text.toLowerCase().includes(q))),
          ),
      )
      .slice(0, PER_SECTION)
      .map((g) => ({
        id: g.id,
        kind: 'board' as const,
        title: g.name,
        meta: pageById.get(g.pageId)?.name ?? 'Board',
        pageId: g.pageId,
      }))

    const todoHits: SearchHit[] = todos
      .filter((t) => t.title.toLowerCase().includes(q))
      .slice(0, PER_SECTION)
      .map((t) => ({
        id: t.id,
        kind: 'todo' as const,
        title: t.title,
        meta: t.completed ? 'Done' : t.priority,
      }))

    const noteHits: SearchHit[] = notes
      .filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          stripHtml(n.content).toLowerCase().includes(q),
      )
      .slice(0, PER_SECTION)
      .map((n) => {
        const plain = stripHtml(n.content)
        return {
          id: n.id,
          kind: 'note' as const,
          title: n.title || 'Untitled note',
          meta: plain.slice(0, 48) || undefined,
        }
      })

    const eventHits: SearchHit[] = events
      .filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          (e.notes ?? '').toLowerCase().includes(q),
      )
      .slice(0, PER_SECTION)
      .map((e) => ({
        id: e.id,
        kind: 'event' as const,
        title: e.title,
        meta: e.date,
      }))

    return { links, boards, todoHits, noteHits, eventHits }
  }, [q, bookmarks, groups, todos, notes, events, pages])

  const clearAndClose = useCallback(() => {
    dispatch(setGlobalSearch(''))
    onClose()
  }, [dispatch, onClose])

  const openHit = useCallback(
    (hit: SearchHit) => {
      if (hit.kind === 'link' && hit.url) {
        window.open(hit.url, '_blank', 'noopener,noreferrer')
        clearAndClose()
        return
      }
      if (hit.kind === 'board' && hit.pageId) {
        dispatch(setActivePageId(hit.pageId))
        void updateSettings({ activePageId: hit.pageId })
        navigate('/')
        clearAndClose()
        return
      }
      if (hit.kind === 'todo') {
        navigate('/todos')
        clearAndClose()
        return
      }
      if (hit.kind === 'note') {
        navigate(`/notes/${hit.id}`)
        clearAndClose()
        return
      }
      if (hit.kind === 'event') {
        navigate('/calendar')
        clearAndClose()
      }
    },
    [clearAndClose, dispatch, navigate, updateSettings],
  )

  const firstActionable = links[0] ?? boards[0] ?? todoHits[0] ?? noteHits[0] ?? eventHits[0]

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || !firstActionable) return
      e.preventDefault()
      openHit(firstActionable)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [firstActionable, openHit])

  const sections: { label: string; items: SearchHit[] }[] = [
    { label: 'Links', items: links },
    { label: 'Boards', items: boards },
    { label: 'Todos', items: todoHits },
    { label: 'Events', items: eventHits },
    { label: 'Notes', items: noteHits },
  ].filter((s) => s.items.length > 0)

  return (
    <div
      className={cn(
        'glass-panel absolute left-0 right-0 top-[calc(100%+0.5rem)] z-50 max-h-80 overflow-y-auto rounded-2xl border border-white/15 p-2 shadow-2xl',
        className,
      )}
      onMouseDown={(e) => e.preventDefault()}
    >
      {sections.length === 0 ? (
        <p className="px-3 py-6 text-center text-sm text-white/50">No matches</p>
      ) : (
        sections.map((section) => (
          <div key={section.label} className="mb-1 last:mb-0">
            <p className="px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-white/45">
              {section.label}
            </p>
            <ul className="space-y-0.5">
              {section.items.map((hit) => (
                <li key={`${hit.kind}-${hit.id}`}>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-white/10 focus:bg-white/10 focus:outline-none"
                    onClick={() => openHit(hit)}
                  >
                    <ResultIcon hit={hit} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-white">
                        {hit.title}
                      </span>
                      {hit.meta ? (
                        <span className="block truncate text-xs text-white/45">{hit.meta}</span>
                      ) : null}
                    </span>
                    {hit.kind === 'link' ? (
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-white/35" />
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
    </div>
  )
}

function ResultIcon({ hit }: { hit: SearchHit }) {
  if (hit.kind === 'link' && hit.faviconUrl) {
    return (
      <img
        src={hit.faviconUrl}
        alt=""
        className="h-5 w-5 shrink-0 rounded-md bg-white/10 object-contain"
      />
    )
  }
  const Icon =
    hit.kind === 'link'
      ? ExternalLink
      : hit.kind === 'board'
        ? Folder
        : hit.kind === 'todo'
          ? CheckSquare
          : hit.kind === 'event'
            ? Calendar
            : StickyNote
  return (
    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-white/10 text-white/70">
      <Icon className="h-3.5 w-3.5" />
    </span>
  )
}
