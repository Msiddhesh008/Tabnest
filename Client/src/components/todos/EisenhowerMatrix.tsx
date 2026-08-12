import { useState } from 'react'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { Plus } from 'lucide-react'
import { GlassPanel } from '@/components/boards/GlassPanel'
import { TodoRow } from '@/components/todos/TodoRow'
import { Button } from '@/components/ui/button'
import type { Todo } from '@/types'
import { cn } from '@/utils/cn'

export type MatrixQuadrantKey = 'do' | 'schedule' | 'delegate' | 'eliminate'

interface QuadrantDef {
  key: MatrixQuadrantKey
  title: string
  subtitle: string
  urgent: boolean
  important: boolean
}

const QUADRANTS: QuadrantDef[] = [
  { key: 'do', title: 'Do', subtitle: 'Urgent · Important', urgent: true, important: true },
  {
    key: 'schedule',
    title: 'Schedule',
    subtitle: 'Not urgent · Important',
    urgent: false,
    important: true,
  },
  {
    key: 'delegate',
    title: 'Delegate',
    subtitle: 'Urgent · Not important',
    urgent: true,
    important: false,
  },
  {
    key: 'eliminate',
    title: 'Eliminate',
    subtitle: 'Not urgent · Not important',
    urgent: false,
    important: false,
  },
]

const QUADRANT_BY_KEY = Object.fromEntries(QUADRANTS.map((q) => [q.key, q])) as Record<
  MatrixQuadrantKey,
  QuadrantDef
>

const QUADRANT_IDS = new Set<string>(QUADRANTS.map((q) => q.key))

/** Prefer pointer-within hits; fall back to closest center for empty panels. */
const matrixCollisionDetection: CollisionDetection = (args) => {
  const pointerHits = pointerWithin(args)
  if (pointerHits.length > 0) {
    const quadrantHit = pointerHits.find((hit) => QUADRANT_IDS.has(String(hit.id)))
    if (quadrantHit) return [quadrantHit]
    return pointerHits
  }
  return closestCenter(args)
}

function matchesQuadrant(todo: Todo, q: QuadrantDef): boolean {
  return (todo.urgent ?? false) === q.urgent && (todo.important ?? false) === q.important
}

function quadrantKeyForTodo(todo: Todo): MatrixQuadrantKey {
  const match = QUADRANTS.find((q) => matchesQuadrant(todo, q))
  return match?.key ?? 'eliminate'
}

function isQuadrantKey(id: string | undefined): id is MatrixQuadrantKey {
  return id === 'do' || id === 'schedule' || id === 'delegate' || id === 'eliminate'
}

interface EisenhowerMatrixProps {
  todos: Todo[]
  onToggle: (id: string) => void
  onEdit: (todo: Todo) => void
  onDelete: (todo: Todo) => void
  onAddInQuadrant: (urgent: boolean, important: boolean) => void
  onMoveToQuadrant: (todoId: string, urgent: boolean, important: boolean) => void
}

function DraggableTodoRow({
  todo,
  onToggle,
  onEdit,
  onDelete,
}: {
  todo: Todo
  onToggle: (id: string) => void
  onEdit: (todo: Todo) => void
  onDelete: (todo: Todo) => void
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: todo.id,
    data: { todoId: todo.id, type: 'todo' },
  })

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'rounded-lg transition-opacity',
        isDragging && 'opacity-40',
      )}
    >
      <TodoRow
        todo={todo}
        compact
        isDragging={isDragging}
        dragHandleProps={{ ...attributes, ...listeners }}
        onToggle={onToggle}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    </div>
  )
}

function QuadrantPanel({
  quadrant,
  items,
  onToggle,
  onEdit,
  onDelete,
  onAddInQuadrant,
}: {
  quadrant: QuadrantDef
  items: Todo[]
  onToggle: (id: string) => void
  onEdit: (todo: Todo) => void
  onDelete: (todo: Todo) => void
  onAddInQuadrant: (urgent: boolean, important: boolean) => void
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: quadrant.key,
    data: { type: 'quadrant', key: quadrant.key },
  })

  return (
    <div
      ref={setNodeRef}
      className={cn('rounded-2xl transition-shadow', isOver && 'ring-2 ring-primary/50')}
    >
      <GlassPanel className="flex min-h-[12rem] flex-col p-3">
        <div className="mb-2 flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold">{quadrant.title}</h3>
            <p className="text-xs text-muted-foreground">{quadrant.subtitle}</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="glass-icon-btn h-8 w-8 shrink-0"
            aria-label={`Add todo in ${quadrant.title}`}
            onClick={() => onAddInQuadrant(quadrant.urgent, quadrant.important)}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        {items.length === 0 ? (
          <p className="flex flex-1 items-center justify-center px-2 py-4 text-center text-xs text-muted-foreground">
            {isOver ? 'Drop here' : 'No todos'}
          </p>
        ) : (
          <div className="divide-y divide-border/50">
            {items.map((todo) => (
              <DraggableTodoRow
                key={todo.id}
                todo={todo}
                onToggle={onToggle}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </div>
        )}
      </GlassPanel>
    </div>
  )
}

/** 2×2 Eisenhower matrix with drag-and-drop between quadrants. */
export function EisenhowerMatrix({
  todos,
  onToggle,
  onEdit,
  onDelete,
  onAddInQuadrant,
  onMoveToQuadrant,
}: EisenhowerMatrixProps) {
  const active = todos.filter((t) => !t.completed)
  const [activeTodo, setActiveTodo] = useState<Todo | null>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  )

  const clearActive = () => setActiveTodo(null)

  const onDragStart = (event: DragStartEvent) => {
    const todo = active.find((t) => t.id === String(event.active.id))
    setActiveTodo(todo ?? null)
  }

  const onDragEnd = (event: DragEndEvent) => {
    const { active: dragActive, over } = event
    clearActive()
    if (!over) return

    const todoId = String(dragActive.id)
    const overId = String(over.id)

    let targetKey: MatrixQuadrantKey | null = null
    if (isQuadrantKey(overId)) {
      targetKey = overId
    } else {
      const overTodo = active.find((t) => t.id === overId)
      if (overTodo) targetKey = quadrantKeyForTodo(overTodo)
    }
    if (!targetKey) return

    const todo = active.find((t) => t.id === todoId)
    if (!todo) return
    if (quadrantKeyForTodo(todo) === targetKey) return

    const quadrant = QUADRANT_BY_KEY[targetKey]
    onMoveToQuadrant(todoId, quadrant.urgent, quadrant.important)
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={matrixCollisionDetection}
      onDragStart={onDragStart}
      onDragCancel={clearActive}
      onDragEnd={onDragEnd}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {QUADRANTS.map((quadrant) => (
          <QuadrantPanel
            key={quadrant.key}
            quadrant={quadrant}
            items={active.filter((todo) => matchesQuadrant(todo, quadrant))}
            onToggle={onToggle}
            onEdit={onEdit}
            onDelete={onDelete}
            onAddInQuadrant={onAddInQuadrant}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={null}>
        {activeTodo ? (
          <div className="glass-panel w-[min(100vw-2rem,20rem)] rounded-xl p-1 shadow-xl">
            <TodoRow
              todo={activeTodo}
              compact
              onToggle={() => undefined}
              onEdit={() => undefined}
              onDelete={() => undefined}
            />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}
