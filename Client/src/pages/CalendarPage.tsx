import { useMemo, useState } from 'react'
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { DayPanel } from '@/components/calendar/DayPanel'
import { MonthGrid, type MonthDayCell } from '@/components/calendar/MonthGrid'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { EventFormDialog } from '@/components/forms/EventFormDialog'
import { TodoFormDialog } from '@/components/forms/TodoFormDialog'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  useDeleteCalendarEventMutation,
  useGetCalendarEventsQuery,
} from '@/features/calendar/calendarApi'
import {
  selectCalendarMonthCursor,
  selectCalendarSelectedDate,
} from '@/features/calendar/selectors'
import { setMonthCursor, setSelectedDate, shiftMonth } from '@/features/calendar/slice'
import {
  useDeleteTodoMutation,
  useGetTodosQuery,
  useUpdateTodoMutation,
} from '@/features/todos/todoApi'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import type { CalendarEvent, Todo } from '@/types'

function toDateKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function buildMonthDays(
  monthCursor: string,
  events: CalendarEvent[],
  todos: Todo[],
): MonthDayCell[] {
  const [y, m] = monthCursor.split('-').map(Number)
  const first = new Date(y, m - 1, 1)
  const startPad = first.getDay()
  const daysInMonth = new Date(y, m, 0).getDate()
  const prevDays = new Date(y, m - 1, 0).getDate()

  const eventCountByDate = new Map<string, number>()
  for (const event of events) {
    eventCountByDate.set(event.date, (eventCountByDate.get(event.date) ?? 0) + 1)
  }
  const todoCountByDate = new Map<string, number>()
  for (const todo of todos) {
    if (!todo.dueDate) continue
    todoCountByDate.set(todo.dueDate, (todoCountByDate.get(todo.dueDate) ?? 0) + 1)
  }

  const cells: MonthDayCell[] = []
  for (let i = 0; i < startPad; i++) {
    const day = prevDays - startPad + i + 1
    const date = new Date(y, m - 2, day)
    const dateKey = toDateKey(date)
    cells.push({
      dateKey,
      day,
      inMonth: false,
      eventCount: eventCountByDate.get(dateKey) ?? 0,
      todoCount: todoCountByDate.get(dateKey) ?? 0,
    })
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const dateKey = `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    cells.push({
      dateKey,
      day,
      inMonth: true,
      eventCount: eventCountByDate.get(dateKey) ?? 0,
      todoCount: todoCountByDate.get(dateKey) ?? 0,
    })
  }
  while (cells.length % 7 !== 0 || cells.length < 42) {
    const day = cells.length - startPad - daysInMonth + 1
    const date = new Date(y, m, day)
    const dateKey = toDateKey(date)
    cells.push({
      dateKey,
      day: date.getDate(),
      inMonth: false,
      eventCount: eventCountByDate.get(dateKey) ?? 0,
      todoCount: todoCountByDate.get(dateKey) ?? 0,
    })
    if (cells.length >= 42) break
  }
  return cells
}

export default function CalendarPage() {
  const dispatch = useAppDispatch()
  const selectedDate = useAppSelector(selectCalendarSelectedDate)
  const monthCursor = useAppSelector(selectCalendarMonthCursor)
  const { data: events = [], isLoading: eventsLoading } = useGetCalendarEventsQuery()
  const { data: todos = [], isLoading: todosLoading } = useGetTodosQuery()
  const [deleteEvent, deleteEventState] = useDeleteCalendarEventMutation()
  const [deleteTodo, deleteTodoState] = useDeleteTodoMutation()
  const [updateTodo] = useUpdateTodoMutation()

  const [eventDialogOpen, setEventDialogOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null)
  const [todoDialogOpen, setTodoDialogOpen] = useState(false)
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null)
  const [deleteEventTarget, setDeleteEventTarget] = useState<CalendarEvent | null>(null)
  const [deleteTodoTarget, setDeleteTodoTarget] = useState<Todo | null>(null)

  const todayKey = useMemo(() => toDateKey(new Date()), [])
  const days = useMemo(
    () => buildMonthDays(monthCursor, events, todos),
    [monthCursor, events, todos],
  )
  const dayEvents = useMemo(
    () => events.filter((e) => e.date === selectedDate),
    [events, selectedDate],
  )
  const dayTodos = useMemo(
    () => todos.filter((t) => t.dueDate === selectedDate),
    [todos, selectedDate],
  )

  const loading = eventsLoading || todosLoading

  return (
    <div className="neu-page mx-auto max-w-5xl">
      <PageHeader
        title="Calendar"
        description="Plan days with events and todos."
        actions={
          <div className="flex items-center gap-1">
            <Button
              size="icon"
              variant="outline"
              className="glass-icon-btn h-9 w-9"
              title="Previous month"
              onClick={() => dispatch(shiftMonth(-1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                dispatch(setSelectedDate(todayKey))
                const [y, m] = todayKey.split('-')
                dispatch(setMonthCursor(`${y}-${m}-01`))
              }}
            >
              Today
            </Button>
            <Button
              size="icon"
              variant="outline"
              className="glass-icon-btn h-9 w-9"
              title="Next month"
              onClick={() => dispatch(shiftMonth(1))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        }
      />

      {loading ? (
        <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
          <MonthGrid
            monthCursor={monthCursor}
            selectedDate={selectedDate}
            todayKey={todayKey}
            days={days}
            onSelectDate={(dateKey) => dispatch(setSelectedDate(dateKey))}
          />
          <DayPanel
            dateKey={selectedDate}
            events={dayEvents}
            todos={dayTodos}
            onAddEvent={() => {
              setEditingEvent(null)
              setEventDialogOpen(true)
            }}
            onAddTodo={() => {
              setEditingTodo(null)
              setTodoDialogOpen(true)
            }}
            onEditEvent={(event) => {
              setEditingEvent(event)
              setEventDialogOpen(true)
            }}
            onDeleteEvent={setDeleteEventTarget}
            onEditTodo={(todo) => {
              setEditingTodo(todo)
              setTodoDialogOpen(true)
            }}
            onDeleteTodo={setDeleteTodoTarget}
            onToggleTodo={(todo) => {
              void updateTodo({ id: todo.id, completed: !todo.completed })
            }}
          />
        </div>
      )}

      {!loading && events.length === 0 && todos.every((t) => !t.dueDate) ? (
        <p className="mt-4 flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <CalendarIcon className="h-4 w-4" />
          Pick a date to add your first event or todo.
        </p>
      ) : null}

      <EventFormDialog
        open={eventDialogOpen}
        event={editingEvent}
        defaultDate={selectedDate}
        onOpenChange={(open) => {
          setEventDialogOpen(open)
          if (!open) setEditingEvent(null)
        }}
      />
      <TodoFormDialog
        open={todoDialogOpen}
        todo={editingTodo}
        defaultDueDate={selectedDate}
        onOpenChange={(open) => {
          setTodoDialogOpen(open)
          if (!open) setEditingTodo(null)
        }}
      />
      <ConfirmDialog
        open={Boolean(deleteEventTarget)}
        title="Delete event?"
        description={`Delete “${deleteEventTarget?.title}”? This cannot be undone.`}
        loading={deleteEventState.isLoading}
        onOpenChange={(open) => {
          if (!open) setDeleteEventTarget(null)
        }}
        onConfirm={async () => {
          if (!deleteEventTarget) return
          await deleteEvent(deleteEventTarget.id)
          setDeleteEventTarget(null)
        }}
      />
      <ConfirmDialog
        open={Boolean(deleteTodoTarget)}
        title="Delete todo?"
        description={`Delete “${deleteTodoTarget?.title}”? This cannot be undone.`}
        loading={deleteTodoState.isLoading}
        onOpenChange={(open) => {
          if (!open) setDeleteTodoTarget(null)
        }}
        onConfirm={async () => {
          if (!deleteTodoTarget) return
          await deleteTodo(deleteTodoTarget.id)
          setDeleteTodoTarget(null)
        }}
      />
    </div>
  )
}
