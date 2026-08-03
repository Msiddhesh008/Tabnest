import { useEffect, useMemo, useState } from 'react'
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
import { motion } from 'framer-motion'
import { AddBoardPlaceholder } from '@/components/boards/AddBoardPlaceholder'
import { GlassBoard } from '@/components/boards/GlassBoard'
import { useReorderBoardLayoutMutation } from '@/features/bookmarkGroups/bookmarkGroupApi'
import type { Bookmark, BookmarkGroup } from '@/types'
import {
  BOARD_COLUMN_COUNT,
  columnContainerId,
  parseColumnContainerId,
} from '@/utils/boardLayout'
import { cn } from '@/utils/cn'

export type BoardWithItems = {
  group: BookmarkGroup
  items: Bookmark[]
}

interface BoardCanvasProps {
  pageId: string
  boards: BoardWithItems[]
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

/** Multi-column board canvas with cross-column + vertical drag. */
export function BoardCanvas({ pageId, boards }: BoardCanvasProps) {
  const [reorderLayout] = useReorderBoardLayoutMutation()
  const [columns, setColumns] = useState(() => boardsToColumns(boards))
  const [activeId, setActiveId] = useState<string | null>(null)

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

  return (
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
  )
}

interface BoardColumnProps {
  columnIndex: number
  boardIds: string[]
  boardById: Map<string, BoardWithItems>
  pageId: string
}

function BoardColumn({
  columnIndex,
  boardIds,
  boardById,
  pageId,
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
        {boardIds.map((id, index) => {
          const board = boardById.get(id)
          if (!board) return null
          return (
            <SortableGlassBoard
              key={id}
              board={board.group}
              items={board.items}
              index={index}
            />
          )
        })}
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
}

function SortableGlassBoard({ board, items, index }: SortableGlassBoardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: board.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn('w-full', isDragging && 'opacity-30')}
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.04 }}
      >
        <GlassBoard
          board={board}
          items={items}
          dragHandleProps={{ ...attributes, ...listeners }}
        />
      </motion.div>
    </div>
  )
}
