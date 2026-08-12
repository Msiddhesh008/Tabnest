import { useMemo, useState } from 'react'
import { CheckSquare, Plus } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { SearchInput } from '@/components/SearchInput'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { TodoFormDialog } from '@/components/forms/TodoFormDialog'
import { EisenhowerMatrix } from '@/components/todos/EisenhowerMatrix'
import { TodoRow } from '@/components/todos/TodoRow'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  useDeleteTodoMutation,
  useGetTodosQuery,
  useToggleTodoCompleteMutation,
  useUpdateTodoMutation,
} from '@/features/todos/todoApi'
import { useGetSettingsQuery } from '@/features/settings/settingsApi'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { selectTodoFilter, selectTodoSearch } from '@/features/todos/selectors'
import { setTodoFilter, setTodoSearch } from '@/features/todos/slice'
import { selectGlobalSearch } from '@/features/ui/selectors'
import type { Todo } from '@/types'
import type { TodoFilter } from '@/features/todos/types'
import { cn } from '@/utils/cn'

export default function TodosPage() {
  const dispatch = useAppDispatch()
  const filter = useAppSelector(selectTodoFilter)
  const search = useAppSelector(selectTodoSearch)
  const globalSearch = useAppSelector(selectGlobalSearch)
  const { data: settings } = useGetSettingsQuery()
  const { data: todos = [], isLoading } = useGetTodosQuery()
  const [toggleTodo] = useToggleTodoCompleteMutation()
  const [updateTodo] = useUpdateTodoMutation()
  const [deleteTodo, deleteState] = useDeleteTodoMutation()

  const todoView = settings?.todoView ?? 'list'
  const isMatrix = todoView === 'matrix'

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Todo | null>(null)
  const [deleteId, setDeleteId] = useState<Todo | null>(null)
  const [defaultUrgent, setDefaultUrgent] = useState(false)
  const [defaultImportant, setDefaultImportant] = useState(false)

  const query = (search || globalSearch).trim().toLowerCase()

  const filtered = useMemo(() => {
    return todos.filter((todo) => {
      const matchesFilter =
        filter === 'all' ||
        (filter === 'active' && !todo.completed) ||
        (filter === 'completed' && todo.completed)
      const matchesQuery = !query || todo.title.toLowerCase().includes(query)
      return matchesFilter && matchesQuery
    })
  }, [todos, filter, query])

  const matrixTodos = useMemo(() => {
    if (!query) return todos
    return todos.filter((todo) => todo.title.toLowerCase().includes(query))
  }, [todos, query])

  const openCreate = (urgent = false, important = false) => {
    setEditing(null)
    setDefaultUrgent(urgent)
    setDefaultImportant(important)
    setDialogOpen(true)
  }

  const openEdit = (todo: Todo) => {
    setEditing(todo)
    setDialogOpen(true)
  }

  return (
    <div className={cn('neu-page mx-auto', isMatrix ? 'max-w-5xl' : 'max-w-3xl')}>
      <PageHeader
        title="Todos"
        description={
          isMatrix
            ? 'Organize by urgency and importance.'
            : 'Track what needs attention today.'
        }
        actions={
          <Button onClick={() => openCreate()}>
            <Plus className="h-4 w-4" />
            New todo
          </Button>
        }
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          containerClassName="sm:max-w-sm"
          className="neu-search"
          placeholder="Filter todos…"
          value={search}
          onChange={(e) => dispatch(setTodoSearch(e.target.value))}
        />
        {!isMatrix ? (
          <Tabs
            value={filter}
            onValueChange={(value) => dispatch(setTodoFilter(value as TodoFilter))}
          >
            <TabsList className="neu-tabs">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="active">Active</TabsTrigger>
              <TabsTrigger value="completed">Done</TabsTrigger>
            </TabsList>
          </Tabs>
        ) : null}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      ) : isMatrix ? (
        <EisenhowerMatrix
          todos={matrixTodos}
          onToggle={(id) => void toggleTodo(id)}
          onEdit={openEdit}
          onDelete={setDeleteId}
          onAddInQuadrant={openCreate}
          onMoveToQuadrant={(todoId, urgent, important) => {
            void updateTodo({ id: todoId, urgent, important })
          }}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No todos here"
          description="Create a todo or switch filters to see more."
          actionLabel="New todo"
          onAction={() => openCreate()}
        />
      ) : (
        <Card>
          <CardContent className="divide-y divide-border/70 p-0">
            {filtered.map((todo) => (
              <TodoRow
                key={todo.id}
                todo={todo}
                showMatrixBadges
                onToggle={(id) => void toggleTodo(id)}
                onEdit={openEdit}
                onDelete={setDeleteId}
              />
            ))}
          </CardContent>
        </Card>
      )}

      <TodoFormDialog
        open={dialogOpen}
        todo={editing}
        defaultUrgent={editing ? undefined : defaultUrgent}
        defaultImportant={editing ? undefined : defaultImportant}
        onOpenChange={setDialogOpen}
      />
      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete todo?"
        description={`Delete “${deleteId?.title}”? This cannot be undone.`}
        loading={deleteState.isLoading}
        onOpenChange={(open) => {
          if (!open) setDeleteId(null)
        }}
        onConfirm={async () => {
          if (!deleteId) return
          await deleteTodo(deleteId.id)
          setDeleteId(null)
        }}
      />
    </div>
  )
}
