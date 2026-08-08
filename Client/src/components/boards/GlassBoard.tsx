import { useEffect, useMemo, useRef, useState, type HTMLAttributes } from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  ExternalLink,
  GripVertical,
  Link2,
  ListPlus,
  MoreHorizontal,
  Pencil,
  Trash2,
} from 'lucide-react'
import { GlassPanel } from '@/components/boards/GlassPanel'
import { InlineLinkForm } from '@/components/boards/InlineLinkForm'
import { InlineListForm } from '@/components/boards/InlineListForm'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  useDeleteBookmarkMutation,
  useReorderBookmarksMutation,
  useUpdateBookmarkMutation,
} from '@/features/bookmarks/bookmarkApi'
import {
  useDeleteBookmarkGroupMutation,
  useUpdateBookmarkGroupMutation,
} from '@/features/bookmarkGroups/bookmarkGroupApi'
import type { Bookmark, BookmarkGroup, ListItem } from '@/types'
import { cn } from '@/utils/cn'

type ComposerMode = 'idle' | 'link' | 'list'

interface GlassBoardProps {
  board: BookmarkGroup
  items: Bookmark[]
  /** Board-level drag handle props from parent sortable (header grip only). */
  dragHandleProps?: HTMLAttributes<HTMLButtonElement>
  /** Double-click board chrome (not interactive children) to expand. */
  onExpand?: () => void
}

/** Floating glass board with DnD links/lists and in-card composers. */
export function GlassBoard({ board, items, dragHandleProps, onExpand }: GlassBoardProps) {
  const [composer, setComposer] = useState<ComposerMode>('idle')
  const [editing, setEditing] = useState<Bookmark | null>(null)
  const [confirmDeleteBoard, setConfirmDeleteBoard] = useState(false)
  const [deleteItem, setDeleteItem] = useState<Bookmark | null>(null)
  const [renaming, setRenaming] = useState(false)
  const [draftName, setDraftName] = useState(board.name)
  const renameInputRef = useRef<HTMLInputElement>(null)

  const [updateBookmark] = useUpdateBookmarkMutation()
  const [reorderBookmarks] = useReorderBookmarksMutation()
  const [deleteBookmark, deleteItemState] = useDeleteBookmarkMutation()
  const [deleteGroup, deleteGroupState] = useDeleteBookmarkGroupMutation()
  const [updateGroup] = useUpdateBookmarkGroupMutation()

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const orderedItems = useMemo(
    () => [...items].sort((a, b) => a.order - b.order),
    [items],
  )

  useEffect(() => {
    if (!renaming) return
    const input = renameInputRef.current
    if (!input) return
    input.focus()
    input.select()
  }, [renaming])

  const closeComposer = () => {
    setComposer('idle')
    setEditing(null)
  }

  const openComposer = (mode: 'link' | 'list', item: Bookmark | null = null) => {
    if (composer === mode && !item && !editing) {
      closeComposer()
      return
    }
    setEditing(item)
    setComposer(mode)
  }

  const onBoardDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = orderedItems.findIndex((item) => item.id === active.id)
    const newIndex = orderedItems.findIndex((item) => item.id === over.id)
    if (oldIndex < 0 || newIndex < 0) return
    const next = arrayMove(orderedItems, oldIndex, newIndex)
    await reorderBookmarks({
      groupId: board.id,
      orderedIds: next.map((item) => item.id),
    })
  }

  const startRename = () => {
    setDraftName(board.name)
    setRenaming(true)
  }

  const cancelRename = () => {
    setDraftName(board.name)
    setRenaming(false)
  }

  const commitRename = async () => {
    const next = draftName.trim()
    setRenaming(false)
    if (!next || next === board.name) {
      setDraftName(board.name)
      return
    }
    await updateGroup({ id: board.id, name: next })
  }

  return (
    <>
      <GlassPanel
        className="w-full text-white"
        onDoubleClick={(e) => {
          if (!onExpand) return
          const target = e.target as HTMLElement
          if (
            target.closest(
              'a, button, input, textarea, [role="menuitem"], [data-radix-collection-item]',
            )
          ) {
            return
          }
          e.preventDefault()
          e.stopPropagation()
          onExpand()
        }}
      >
        <div className="flex items-start justify-between gap-2 px-4 pb-2 pt-4">
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            {dragHandleProps ? (
              <button
                type="button"
                className="glass-icon-btn mt-0.5 h-8 w-8 cursor-grab touch-none text-white/45 hover:bg-white/10 hover:text-white/80 active:cursor-grabbing"
                title="Drag board"
                aria-label="Drag board"
                {...dragHandleProps}
              >
                <GripVertical className="h-4 w-4" />
              </button>
            ) : null}
            {renaming ? (
              <input
                ref={renameInputRef}
                value={draftName}
                aria-label="Board name"
                className="min-w-0 flex-1 border-0 border-b border-white/35 bg-transparent py-0.5 text-base font-semibold tracking-tight text-white outline-none ring-0 placeholder:text-white/40"
                onChange={(e) => setDraftName(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    void commitRename()
                  } else if (e.key === 'Escape') {
                    e.preventDefault()
                    cancelRename()
                  }
                }}
                onBlur={() => void commitRename()}
              />
            ) : (
              <h2
                className="min-w-0 flex-1 cursor-text truncate rounded-sm text-base font-semibold tracking-tight"
                title="Click to rename"
                tabIndex={0}
                onClick={startRename}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    startRename()
                  }
                }}
              >
                {board.name}
              </h2>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1.5 opacity-90">
            <Button
              size="icon"
              variant="ghost"
              className={cn(
                'glass-icon-btn h-8 w-8 text-white/80 hover:bg-white/10 hover:text-white',
                composer === 'list' && 'bg-white/15 text-white',
              )}
              data-active={composer === 'list' ? 'true' : undefined}
              title="Add list"
              onClick={() => openComposer('list')}
            >
              <ListPlus className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className={cn(
                'glass-icon-btn h-8 w-8 text-white/80 hover:bg-white/10 hover:text-white',
                composer === 'link' && 'bg-white/15 text-white',
              )}
              data-active={composer === 'link' ? 'true' : undefined}
              title="Add new link"
              onClick={() => openComposer('link')}
            >
              <Link2 className="h-4 w-4" />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="icon"
                  variant="ghost"
                  className="glass-icon-btn h-8 w-8 text-white/80 hover:bg-white/10 hover:text-white"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="glass-panel border-white/15 text-white">
                <DropdownMenuItem onClick={startRename}>
                  <Pencil className="h-4 w-4" />
                  Rename
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-red-300"
                  onClick={() => setConfirmDeleteBoard(true)}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete board
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        <div className="mx-4 border-t border-white/15" />

        {composer === 'link' ? (
          <InlineLinkForm
            boardId={board.id}
            bookmark={editing?.kind === 'link' ? editing : null}
            onCancel={closeComposer}
            onSaved={closeComposer}
          />
        ) : null}

        {composer === 'list' ? (
          <InlineListForm
            boardId={board.id}
            bookmark={editing?.kind === 'list' ? editing : null}
            onCancel={closeComposer}
            onSaved={closeComposer}
          />
        ) : null}

        <div className="px-2 py-2">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onBoardDragEnd}>
            <SortableContext
              items={orderedItems.map((item) => item.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-1">
                {orderedItems.map((item) =>
                  item.kind === 'list' ? (
                    <SortableListBlock
                      key={item.id}
                      item={item}
                      onEdit={() => openComposer('list', item)}
                      onDelete={() => setDeleteItem(item)}
                      onUpdateListItems={(listItems) =>
                        void updateBookmark({ id: item.id, listItems })
                      }
                    />
                  ) : (
                    <SortableLinkItem
                      key={item.id}
                      item={item}
                      onEdit={() => openComposer('link', item)}
                      onDelete={() => setDeleteItem(item)}
                    />
                  ),
                )}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      </GlassPanel>

      <ConfirmDialog
        open={confirmDeleteBoard}
        title="Delete board?"
        description={`Delete “${board.name}” and its items?`}
        loading={deleteGroupState.isLoading}
        onOpenChange={setConfirmDeleteBoard}
        onConfirm={async () => {
          await deleteGroup(board.id)
          setConfirmDeleteBoard(false)
        }}
      />
      <ConfirmDialog
        open={Boolean(deleteItem)}
        title={deleteItem?.kind === 'list' ? 'Delete list?' : 'Delete link?'}
        description={`Delete “${deleteItem?.title}”?`}
        loading={deleteItemState.isLoading}
        onOpenChange={(open) => {
          if (!open) setDeleteItem(null)
        }}
        onConfirm={async () => {
          if (!deleteItem) return
          await deleteBookmark(deleteItem.id)
          setDeleteItem(null)
        }}
      />
    </>
  )
}

function SortableLinkItem({
  item,
  onEdit,
  onDelete,
}: {
  item: Bookmark
  onEdit: () => void
  onDelete: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  })

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'group flex items-center gap-2 rounded-xl px-2 py-2 hover:bg-white/8',
        isDragging && 'z-10 bg-black/50 shadow-lg',
      )}
    >
      <button
        type="button"
        className="glass-icon-btn h-7 w-7 cursor-grab text-white/35 active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <a
        href={item.url}
        target="_blank"
        rel="noreferrer"
        className="flex min-w-0 flex-1 items-center gap-2"
      >
        {item.faviconUrl ? (
          <img src={item.faviconUrl} alt="" className="h-4 w-4 rounded-sm" />
        ) : (
          <ExternalLink className="h-4 w-4 text-white/50" />
        )}
        <span className="truncate text-sm">{item.title}</span>
      </a>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            size="icon"
            variant="ghost"
            className="glass-icon-btn h-7 w-7 opacity-0 group-hover:opacity-100"
          >
            <MoreHorizontal className="h-3.5 w-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="glass-panel border-white/15 text-white">
          <DropdownMenuItem onClick={onEdit}>
            <Pencil className="h-4 w-4" />
            Edit
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-red-300" onClick={onDelete}>
            <Trash2 className="h-4 w-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

function SortableListBlock({
  item,
  onEdit,
  onDelete,
  onUpdateListItems,
}: {
  item: Bookmark
  onEdit: () => void
  onDelete: () => void
  onUpdateListItems: (listItems: ListItem[]) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  })

  const rows = item.listItems ?? []
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const onRowDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = rows.findIndex((row) => row.id === active.id)
    const newIndex = rows.findIndex((row) => row.id === over.id)
    if (oldIndex < 0 || newIndex < 0) return
    onUpdateListItems(arrayMove(rows, oldIndex, newIndex))
  }

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'rounded-xl border border-white/10 bg-black/25 p-2',
        isDragging && 'z-10 shadow-lg',
      )}
    >
      <div className="mb-1 flex items-center gap-1.5 px-1">
        <button
          type="button"
          className="glass-icon-btn h-7 w-7 cursor-grab text-white/35 active:cursor-grabbing"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <p className="min-w-0 flex-1 truncate text-sm font-medium">{item.title}</p>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon" variant="ghost" className="glass-icon-btn h-7 w-7">
              <MoreHorizontal className="h-3.5 w-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="glass-panel border-white/15 text-white">
            <DropdownMenuItem onClick={onEdit}>
              <Pencil className="h-4 w-4" />
              Edit list
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-red-300" onClick={onDelete}>
              <Trash2 className="h-4 w-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onRowDragEnd}>
        <SortableContext items={rows.map((row) => row.id)} strategy={verticalListSortingStrategy}>
          <div className="space-y-0.5">
            {rows.map((row) => (
              <SortableListRow
                key={row.id}
                row={row}
                onToggle={() =>
                  onUpdateListItems(
                    rows.map((entry) =>
                      entry.id === row.id
                        ? { ...entry, completed: !entry.completed }
                        : entry,
                    ),
                  )
                }
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  )
}

function SortableListRow({
  row,
  onToggle,
}: {
  row: ListItem
  onToggle: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: row.id,
  })

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'flex items-center gap-2 rounded-lg px-1 py-1.5 hover:bg-white/8',
        isDragging && 'bg-black/50',
      )}
    >
      <button
        type="button"
        className="glass-icon-btn h-6 w-6 cursor-grab text-white/30 active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>
      <Checkbox checked={row.completed} onCheckedChange={() => onToggle()} />
      <span className={cn('truncate text-sm', row.completed && 'text-white/45 line-through')}>
        {row.text}
      </span>
    </div>
  )
}
