import { Plus } from 'lucide-react'
import { GlassPanel } from '@/components/boards/GlassPanel'
import { TodoRow } from '@/components/todos/TodoRow'
import { Button } from '@/components/ui/button'
import type { Todo } from '@/types'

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

function matchesQuadrant(todo: Todo, q: QuadrantDef): boolean {
  return (todo.urgent ?? false) === q.urgent && (todo.important ?? false) === q.important
}

interface EisenhowerMatrixProps {
  todos: Todo[]
  onToggle: (id: string) => void
  onEdit: (todo: Todo) => void
  onDelete: (todo: Todo) => void
  onAddInQuadrant: (urgent: boolean, important: boolean) => void
}

/** 2×2 Eisenhower matrix of incomplete todos by urgent/important. */
export function EisenhowerMatrix({
  todos,
  onToggle,
  onEdit,
  onDelete,
  onAddInQuadrant,
}: EisenhowerMatrixProps) {
  const active = todos.filter((t) => !t.completed)

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {QUADRANTS.map((quadrant) => {
        const items = active.filter((todo) => matchesQuadrant(todo, quadrant))
        return (
          <GlassPanel key={quadrant.key} className="flex min-h-[12rem] flex-col p-3">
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
              <p className="px-2 py-4 text-center text-xs text-muted-foreground">No todos</p>
            ) : (
              <div className="divide-y divide-border/50">
                {items.map((todo) => (
                  <TodoRow
                    key={todo.id}
                    todo={todo}
                    compact
                    onToggle={onToggle}
                    onEdit={onEdit}
                    onDelete={onDelete}
                  />
                ))}
              </div>
            )}
          </GlassPanel>
        )
      })}
    </div>
  )
}
