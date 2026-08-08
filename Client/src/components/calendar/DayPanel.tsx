import { CheckSquare, CalendarDays, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { CalendarEvent, Todo } from '@/types'
import { cn } from '@/utils/cn'

interface DayPanelProps {
  dateKey: string
  events: CalendarEvent[]
  todos: Todo[]
  onAddEvent: () => void
  onAddTodo: () => void
  onEditEvent: (event: CalendarEvent) => void
  onDeleteEvent: (event: CalendarEvent) => void
  onEditTodo: (todo: Todo) => void
  onDeleteTodo: (todo: Todo) => void
  onToggleTodo: (todo: Todo) => void
}

function formatDayLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

/** Selected-day list of events and todos with add/edit actions. */
export function DayPanel({
  dateKey,
  events,
  todos,
  onAddEvent,
  onAddTodo,
  onEditEvent,
  onDeleteEvent,
  onEditTodo,
  onDeleteTodo,
  onToggleTodo,
}: DayPanelProps) {
  const empty = events.length === 0 && todos.length === 0

  return (
    <div className="glass-panel flex h-full flex-col rounded-2xl p-4 text-white">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-white/50">Day</p>
          <h3 className="text-base font-semibold tracking-tight">{formatDayLabel(dateKey)}</h3>
        </div>
        <div className="flex gap-1.5">
          <Button size="sm" variant="secondary" className="gap-1" onClick={onAddEvent}>
            <Plus className="h-3.5 w-3.5" />
            Event
          </Button>
          <Button size="sm" className="gap-1" onClick={onAddTodo}>
            <Plus className="h-3.5 w-3.5" />
            Todo
          </Button>
        </div>
      </div>

      {empty ? (
        <p className="py-8 text-center text-sm text-white/50">
          No events or todos. Add one for this day.
        </p>
      ) : (
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto">
          {events.length > 0 ? (
            <section>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white/50">
                <CalendarDays className="h-3.5 w-3.5" />
                Events
              </p>
              <ul className="space-y-1.5">
                {events.map((event) => (
                  <li
                    key={event.id}
                    className="flex items-start gap-2 rounded-xl px-2 py-2 hover:bg-white/8"
                  >
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-sky-300" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{event.title}</p>
                      {event.notes ? (
                        <p className="mt-0.5 line-clamp-2 text-xs text-white/55">{event.notes}</p>
                      ) : null}
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="glass-icon-btn h-7 w-7">
                          <MoreHorizontal className="h-3.5 w-3.5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => onEditEvent(event)}>
                          <Pencil className="h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() => onDeleteEvent(event)}
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {todos.length > 0 ? (
            <section>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white/50">
                <CheckSquare className="h-3.5 w-3.5" />
                Todos
              </p>
              <ul className="space-y-1.5">
                {todos.map((todo) => (
                  <li
                    key={todo.id}
                    className="flex items-center gap-2 rounded-xl px-2 py-2 hover:bg-white/8"
                  >
                    <button
                      type="button"
                      className={cn(
                        'glass-icon-btn neu-check flex h-7 w-7 shrink-0 items-center justify-center text-xs',
                        todo.completed && 'neu-check--checked',
                      )}
                      aria-label={todo.completed ? 'Mark incomplete' : 'Mark complete'}
                      onClick={() => onToggleTodo(todo)}
                    >
                      {todo.completed ? '✓' : null}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p
                        className={cn(
                          'truncate text-sm font-medium',
                          todo.completed && 'text-white/45 line-through',
                        )}
                      >
                        {todo.title}
                      </p>
                      <p className="text-[10px] uppercase tracking-wide text-white/45">
                        {todo.priority}
                      </p>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="glass-icon-btn h-7 w-7">
                          <MoreHorizontal className="h-3.5 w-3.5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => onEditTodo(todo)}>
                          <Pencil className="h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() => onDeleteTodo(todo)}
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      )}
    </div>
  )
}
