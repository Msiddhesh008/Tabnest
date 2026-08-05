import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { AddBoardPlaceholder } from '@/components/boards/AddBoardPlaceholder'
import { BoardFolderGrid } from '@/components/boards/BoardFolderGrid'
import {
  ExpandedBoardOverlay,
  type ExpandSession,
} from '@/components/boards/ExpandedBoardView'
import { GlassBoard } from '@/components/boards/GlassBoard'
import { useReorderBoardLayoutMutation } from '@/features/bookmarkGroups/bookmarkGroupApi'
import { useGetSettingsQuery } from '@/features/settings/settingsApi'
import type { Bookmark, BookmarkGroup, BoardLayoutMode } from '@/types'
import {
  BOARD_COLUMN_COUNT,
  columnContainerId,
  parseColumnContainerId,
} from '@/utils/boardLayout'
import { cn } from '@/utils/cn'
import { captureBoardRects, getPageTargetCenter } from '@/utils/pageTarget'

export type BoardWithItems = {
  group: BookmarkGroup
  items: Bookmark[]
}

interface BoardCanvasProps {
  pageId: string
  boards: BoardWithItems[]
  boardLayout?: BoardLayoutMode
}

function buildEmptyColumns(): string[][] {
  return Array.from({ length: BOARD_COLUMN_COUNT }, () => [])
}

function boardsToColumns(boards: BoardWithItems[]): string[][] {
  const columns = buildEmptyColumns()
  const sorted = [...boards].sort(
    (a, b) =>
      a.group.columnIndex - b.group.columnIndex || a.group.order - b.group.order,
  )
  for (const { group } of sorted) {
    const col = Math.min(
      Math.max(group.columnIndex ?? 0, 0),
      BOARD_COLUMN_COUNT - 1,
    )
    columns[col].push(group.id)
  }
  return columns
}

function findColumnOfId(
  columns: string[][],
  id: UniqueIdentifier,
): number | null {
  const asString = String(id)
  const fromContainer = parseColumnContainerId(asString)
  if (fromContainer !== null) return fromContainer
  for (let i = 0; i < columns.length; i += 1) {
    if (columns[i].includes(asString)) return i
  }
  return null
}

/** Multi-column board canvas with cross-column + vertical drag, or folder grid. */
export function BoardCanvas({ pageId, boards, boardLayout: layoutProp }: BoardCanvasProps) {
  const { data: settings } = useGetSettingsQuery()
  const boardLayout = layoutProp ?? settings?.boardLayout ?? 'kanban'

  const [reorderLayout] = useReorderBoardLayoutMutation()
  const [columns, setColumns] = useState(() => boardsToColumns(boards))
  const [activeId, setActiveId] = useState<string | null>(null)
  const [expandSession, setExpandSession] = useState<ExpandSession | null>(null)

  useEffect(() => {
    setColumns(boardsToColumns(boards))
  }, [boards])

  const boardById = useMemo(() => {
    const map = new Map<string, BoardWithItems>()
    for (const board of boards) map.set(board.group.id, board)
    return map
  }, [boards])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  )

  const startExpand = (boardId: string) => {
    if (activeId) return
    const rects = captureBoardRects()
    const target = getPageTargetCenter(pageId)
    setExpandSession({ boardId, rects, target })
  }

  const closeExpand = () => setExpandSession(null)

  const persistColumns = async (next: string[][]) => {
    await reorderLayout({
      pageId,
      columns: next.map((orderedIds, columnIndex) => ({
        columnIndex,
        orderedIds,
      })),
    })
  }

  const onDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id))
  }

  const onDragOver = (event: DragOverEvent) => {
    const { active, over } = event
    if (!over) return

    const activeBoardId = String(active.id)
    const overId = String(over.id)

    const fromCol = findColumnOfId(columns, activeBoardId)
    const toCol = findColumnOfId(columns, overId)
    if (fromCol === null || toCol === null || fromCol === toCol) return

    setColumns((prev) => {
      const next = prev.map((col) => [...col])
      const fromItems = next[fromCol]
      const toItems = next[toCol]
      const activeIndex = fromItems.indexOf(activeBoardId)
      if (activeIndex < 0) return prev
      fromItems.splice(activeIndex, 1)

      const overIsContainer = parseColumnContainerId(overId) !== null
      let insertIndex = toItems.length
      if (!overIsContainer) {
        const overIndex = toItems.indexOf(overId)
        insertIndex = overIndex >= 0 ? overIndex : toItems.length
      }
      toItems.splice(insertIndex, 0, activeBoardId)
      return next
    })
  }

  const onDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    setActiveId(null)
    if (!over) {
      setColumns(boardsToColumns(boards))
      return
    }

    const activeBoardId = String(active.id)
    const overId = String(over.id)
    const fromCol = findColumnOfId(columns, activeBoardId)
    const toCol = findColumnOfId(columns, overId)
    if (fromCol === null || toCol === null) {
      setColumns(boardsToColumns(boards))
      return
    }

    let next = columns.map((col) => [...col])

    if (fromCol === toCol) {
      const items = next[fromCol]
      const oldIndex = items.indexOf(activeBoardId)
      const overIsContainer = parseColumnContainerId(overId) !== null
      const newIndex = overIsContainer
        ? items.length - 1
        : items.indexOf(overId)
      if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) {
        await persistColumns(next)
        return
      }
      next[fromCol] = arrayMove(items, oldIndex, newIndex)
    }

    setColumns(next)
    await persistColumns(next)
  }

  const onDragCancel = () => {
    setActiveId(null)
    setColumns(boardsToColumns(boards))
  }

  const activeBoard = activeId ? boardById.get(activeId) : null
  const expandedId = expandSession?.boardId ?? null

  return (
    <>
      {boardLayout === 'folder' ? (
        <BoardFolderGrid
          pageId={pageId}
          boards={boards}
          expandedBoardId={expandedId}
          onExpand={startExpand}
        />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={onDragStart}
          onDragOver={onDragOver}
          onDragEnd={(event) => void onDragEnd(event)}
          onDragCancel={onDragCancel}
        >
          <div className="mx-auto flex w-full max-w-7xl items-start justify-center gap-5 px-2">
            {columns.map((columnIds, columnIndex) => (
              <BoardColumn
                key={columnContainerId(columnIndex)}
                columnIndex={columnIndex}
                boardIds={columnIds}
                boardById={boardById}
                pageId={pageId}
                expandedBoardId={expandedId}
                onExpand={startExpand}
              />
            ))}
          </div>
          <DragOverlay dropAnimation={null}>
            {activeBoard ? (
              <div className="w-[min(100%,300px)] opacity-95 shadow-2xl">
                <GlassBoard board={activeBoard.group} items={activeBoard.items} />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      <ExpandedBoardOverlay
        pageId={pageId}
        boards={boards}
        session={expandSession}
        onClose={closeExpand}
      />
    </>
  )
}

interface BoardColumnProps {
  columnIndex: number
  boardIds: string[]
  boardById: Map<string, BoardWithItems>
  pageId: string
  expandedBoardId: string | null
  onExpand: (boardId: string) => void
}

function BoardColumn({
  columnIndex,
  boardIds,
  boardById,
  pageId,
  expandedBoardId,
  onExpand,
}: BoardColumnProps) {
  const containerId = columnContainerId(columnIndex)
  const { setNodeRef, isOver } = useDroppable({ id: containerId })
  const isEmpty = boardIds.length === 0

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'group/column flex min-h-[120px] w-full min-w-[280px] max-w-[340px] flex-1 flex-col gap-4 rounded-2xl p-1 transition',
        isOver && isEmpty && 'bg-white/5 ring-1 ring-white/15',
      )}
    >
      <SortableContext items={boardIds} strategy={verticalListSortingStrategy}>
        <AnimatePresence initial={false}>
          {boardIds.map((id, index) => {
            const board = boardById.get(id)
            if (!board) return null
            return (
              <SortableGlassBoard
                key={id}
                board={board.group}
                items={board.items}
                index={index}
                expandedBoardId={expandedBoardId}
                onExpand={() => onExpand(id)}
              />
            )
          })}
        </AnimatePresence>
      </SortableContext>
      <AddBoardPlaceholder
        pageId={pageId}
        columnIndex={columnIndex}
        visibility="hover"
      />
    </div>
  )
}

interface SortableGlassBoardProps {
  board: BookmarkGroup
  items: Bookmark[]
  index: number
  expandedBoardId: string | null
  onExpand: () => void
}

function SortableGlassBoard({
  board,
  items,
  index,
  expandedBoardId,
  onExpand,
}: SortableGlassBoardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: board.id })

  const hiding = expandedBoardId !== null && expandedBoardId !== board.id
  const isExpanded = expandedBoardId === board.id

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <motion.div
      ref={setNodeRef}
      data-board-shell={board.id}
      style={style}
      className={cn('w-full', isDragging && 'opacity-30')}
      initial={{ opacity: 0, y: 10 }}
      animate={{
        opacity: hiding || isExpanded ? 0 : 1,
        scale: hiding || isExpanded ? 0.92 : 1,
        y: 0,
      }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{
        type: 'spring',
        stiffness: 280,
        damping: 28,
        delay: index * 0.02,
      }}
    >
      <GlassBoard
        board={board}
        items={items}
        dragHandleProps={{ ...attributes, ...listeners }}
        onExpand={onExpand}
      />
    </motion.div>
  )
}
