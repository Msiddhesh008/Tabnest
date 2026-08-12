import { useMemo } from 'react'
import { BoardCanvas } from '@/components/boards/BoardCanvas'
import { NewTabClock } from '@/components/NewTabClock'
import { Skeleton } from '@/components/ui/skeleton'
import { useGetBookmarksQuery } from '@/features/bookmarks/bookmarkApi'
import { useGetBookmarkGroupsQuery } from '@/features/bookmarkGroups/bookmarkGroupApi'
import { useGetSettingsQuery } from '@/features/settings/settingsApi'
import { selectAuthUser } from '@/features/auth/selectors'
import { useAppSelector } from '@/store/hooks'
import { selectGlobalSearch } from '@/features/ui/selectors'
import { selectActivePageId } from '@/features/pages/selectors'
import { BOARD_COLUMN_COUNT } from '@/utils/boardLayout'

/** Home canvas: explicit multi-column boards with drag layout. */
export default function DashboardPage() {
  const globalSearch = useAppSelector(selectGlobalSearch)
  const activePageId = useAppSelector(selectActivePageId)
  const authUser = useAppSelector(selectAuthUser)
  const { data: settings } = useGetSettingsQuery()
  const { data: groups = [], isLoading: groupsLoading } = useGetBookmarkGroupsQuery()
  const { data: bookmarks = [], isLoading: bookmarksLoading } = useGetBookmarksQuery()

  const query = globalSearch.trim().toLowerCase()
  const showClock = settings?.showClock !== false
  const displayName =
    authUser.givenName?.trim() ||
    authUser.name.trim().split(/\s+/)[0] ||
    'there'

  const boards = useMemo(() => {
    if (!activePageId) return []
    return [...groups]
      .filter((group) => group.pageId === activePageId)
      .sort(
        (a, b) =>
          a.columnIndex - b.columnIndex || a.order - b.order,
      )
      .map((group) => {
        const items = bookmarks
          .filter((item) => item.groupId === group.id)
          .filter((item) => {
            if (!query) return true
            if (item.title.toLowerCase().includes(query)) return true
            if (item.url?.toLowerCase().includes(query)) return true
            if (item.listItems?.some((row) => row.text.toLowerCase().includes(query))) return true
            return group.name.toLowerCase().includes(query)
          })
        if (query && items.length === 0 && !group.name.toLowerCase().includes(query)) {
          return null
        }
        const visibleItems = query
          ? bookmarks.filter((item) => {
              if (item.groupId !== group.id) return false
              return (
                item.title.toLowerCase().includes(query) ||
                item.url?.toLowerCase().includes(query) ||
                item.listItems?.some((row) => row.text.toLowerCase().includes(query)) ||
                group.name.toLowerCase().includes(query)
              )
            })
          : bookmarks.filter((item) => item.groupId === group.id)
        return { group, items: visibleItems }
      })
      .filter(Boolean) as { group: (typeof groups)[number]; items: typeof bookmarks }[]
  }, [groups, bookmarks, query, activePageId])

  if (groupsLoading || bookmarksLoading || !activePageId) {
    return (
      <div className="mx-auto flex w-full max-w-7xl flex-col">
        {showClock ? (
          <NewTabClock
            hour12={(settings?.clockFormat ?? '12h') === '12h'}
            showGreeting={settings?.showGreeting !== false}
            name={displayName}
          />
        ) : null}
        <div className="flex w-full items-start justify-center gap-5 px-2">
          {Array.from({ length: BOARD_COLUMN_COUNT }).map((_, i) => (
            <div key={i} className="flex w-full min-w-[280px] max-w-[340px] flex-1 flex-col gap-4">
              <Skeleton className="h-40 bg-white/10" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col">
      {showClock ? (
        <NewTabClock
          hour12={(settings?.clockFormat ?? '12h') === '12h'}
          showGreeting={settings?.showGreeting !== false}
          name={displayName}
        />
      ) : null}
      <BoardCanvas
        pageId={activePageId}
        boards={boards}
        boardLayout={settings?.boardLayout ?? 'kanban'}
      />
    </div>
  )
}
