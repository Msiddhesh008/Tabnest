import { useMemo, useState } from 'react'
import {
  Bookmark as BookmarkIcon,
  ExternalLink,
  FolderPlus,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { SearchInput } from '@/components/SearchInput'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { BookmarkFormDialog } from '@/components/forms/BookmarkFormDialog'
import { BookmarkGroupFormDialog } from '@/components/forms/BookmarkGroupFormDialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  useDeleteBookmarkMutation,
  useGetBookmarksQuery,
} from '@/features/bookmarks/bookmarkApi'
import {
  useDeleteBookmarkGroupMutation,
  useGetBookmarkGroupsQuery,
} from '@/features/bookmarkGroups/bookmarkGroupApi'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import {
  selectBookmarkSearch,
  selectSelectedGroupId,
} from '@/features/bookmarks/selectors'
import { setBookmarkSearch, setSelectedGroupId } from '@/features/bookmarks/slice'
import { selectGlobalSearch } from '@/features/ui/selectors'
import type { Bookmark, BookmarkGroup } from '@/types'

export default function BookmarksPage() {
  const dispatch = useAppDispatch()
  const search = useAppSelector(selectBookmarkSearch)
  const selectedGroupId = useAppSelector(selectSelectedGroupId)
  const globalSearch = useAppSelector(selectGlobalSearch)
  const { data: bookmarks = [], isLoading } = useGetBookmarksQuery()
  const { data: groups = [] } = useGetBookmarkGroupsQuery()
  const [deleteBookmark, deleteBookmarkState] = useDeleteBookmarkMutation()
  const [deleteGroup, deleteGroupState] = useDeleteBookmarkGroupMutation()

  const [bookmarkDialogOpen, setBookmarkDialogOpen] = useState(false)
  const [groupDialogOpen, setGroupDialogOpen] = useState(false)
  const [editingBookmark, setEditingBookmark] = useState<Bookmark | null>(null)
  const [editingGroup, setEditingGroup] = useState<BookmarkGroup | null>(null)
  const [confirm, setConfirm] = useState<{
    type: 'bookmark' | 'group'
    id: string
    title: string
  } | null>(null)

  const query = (search || globalSearch).trim().toLowerCase()

  const filtered = useMemo(() => {
    return bookmarks.filter((bookmark) => {
      const matchesQuery =
        !query ||
        bookmark.title.toLowerCase().includes(query) ||
        bookmark.url.toLowerCase().includes(query)
      const matchesGroup =
        selectedGroupId === 'all'
          ? true
          : selectedGroupId === 'ungrouped'
            ? !bookmark.groupId
            : bookmark.groupId === selectedGroupId
      return matchesQuery && matchesGroup
    })
  }, [bookmarks, query, selectedGroupId])

  const groupedView = useMemo(() => {
    const map = new Map<string, { group: BookmarkGroup | null; items: Bookmark[] }>()
    map.set('ungrouped', { group: null, items: [] })
    for (const group of groups) {
      map.set(group.id, { group, items: [] })
    }
    for (const bookmark of filtered) {
      const key = bookmark.groupId && map.has(bookmark.groupId) ? bookmark.groupId : 'ungrouped'
      map.get(key)?.items.push(bookmark)
    }
    return [...map.values()].filter((entry) => entry.items.length > 0)
  }, [filtered, groups])

  return (
    <div>
      <PageHeader
        title="Bookmarks"
        description="Organize links into groups for faster navigation."
        actions={
          <>
            <Button variant="outline" onClick={() => { setEditingGroup(null); setGroupDialogOpen(true) }}>
              <FolderPlus className="h-4 w-4" />
              New group
            </Button>
            <Button
              onClick={() => {
                setEditingBookmark(null)
                setBookmarkDialogOpen(true)
              }}
            >
              <Plus className="h-4 w-4" />
              Add bookmark
            </Button>
          </>
        }
      />

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <SearchInput
          containerClassName="lg:max-w-sm"
          placeholder="Filter bookmarks…"
          value={search}
          onChange={(e) => dispatch(setBookmarkSearch(e.target.value))}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={selectedGroupId === 'all' ? 'default' : 'outline'}
            onClick={() => dispatch(setSelectedGroupId('all'))}
          >
            All
          </Button>
          <Button
            size="sm"
            variant={selectedGroupId === 'ungrouped' ? 'default' : 'outline'}
            onClick={() => dispatch(setSelectedGroupId('ungrouped'))}
          >
            Ungrouped
          </Button>
          {groups.map((group) => (
            <Button
              key={group.id}
              size="sm"
              variant={selectedGroupId === group.id ? 'default' : 'outline'}
              onClick={() => dispatch(setSelectedGroupId(group.id))}
              className="gap-2"
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: group.color }} />
              {group.name}
            </Button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={BookmarkIcon}
          title="No bookmarks found"
          description="Add your first bookmark or adjust filters."
          actionLabel="Add bookmark"
          onAction={() => {
            setEditingBookmark(null)
            setBookmarkDialogOpen(true)
          }}
        />
      ) : (
        <div className="space-y-6">
          {groupedView.map(({ group, items }) => (
            <Card key={group?.id ?? 'ungrouped'}>
              <CardHeader className="flex-row items-center justify-between space-y-0">
                <CardTitle className="flex items-center gap-2 text-base">
                  {group ? (
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: group.color }} />
                  ) : null}
                  {group?.name ?? 'Ungrouped'}
                  <Badge variant="secondary">{items.length}</Badge>
                </CardTitle>
                {group ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={() => {
                          setEditingGroup(group)
                          setGroupDialogOpen(true)
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                        Edit group
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-destructive"
                        onClick={() =>
                          setConfirm({ type: 'group', id: group.id, title: group.name })
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete group
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : null}
              </CardHeader>
              <CardContent className="grid gap-2 sm:grid-cols-2">
                {items.map((bookmark) => (
                  <div
                    key={bookmark.id}
                    className="group flex items-center gap-3 rounded-xl border border-border/60 bg-background/40 p-3"
                  >
                    {bookmark.faviconUrl ? (
                      <img src={bookmark.faviconUrl} alt="" className="h-8 w-8 rounded-lg" />
                    ) : (
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary">
                        <BookmarkIcon className="h-4 w-4" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <a
                        href={bookmark.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 truncate text-sm font-medium hover:underline"
                      >
                        {bookmark.title}
                        <ExternalLink className="h-3 w-3 opacity-0 transition group-hover:opacity-100" />
                      </a>
                      <p className="truncate text-xs text-muted-foreground">{bookmark.url}</p>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="shrink-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => {
                            setEditingBookmark(bookmark)
                            setBookmarkDialogOpen(true)
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() =>
                            setConfirm({
                              type: 'bookmark',
                              id: bookmark.id,
                              title: bookmark.title,
                            })
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <BookmarkFormDialog
        open={bookmarkDialogOpen}
        bookmark={editingBookmark}
        onOpenChange={setBookmarkDialogOpen}
      />
      <BookmarkGroupFormDialog
        open={groupDialogOpen}
        group={editingGroup}
        onOpenChange={setGroupDialogOpen}
      />
      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.type === 'group' ? 'Delete group?' : 'Delete bookmark?'}
        description={
          confirm?.type === 'group'
            ? `Delete “${confirm.title}”? Bookmarks in this group will become ungrouped.`
            : `Delete “${confirm?.title}”? This cannot be undone.`
        }
        loading={deleteBookmarkState.isLoading || deleteGroupState.isLoading}
        onOpenChange={(open) => {
          if (!open) setConfirm(null)
        }}
        onConfirm={async () => {
          if (!confirm) return
          if (confirm.type === 'bookmark') {
            await deleteBookmark(confirm.id)
          } else {
            await deleteGroup(confirm.id)
          }
          setConfirm(null)
        }}
      />
    </div>
  )
}
