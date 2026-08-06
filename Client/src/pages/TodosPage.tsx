import { useMemo, useState } from 'react'
import { CheckSquare, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { SearchInput } from '@/components/SearchInput'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { TodoFormDialog } from '@/components/forms/TodoFormDialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  useDeleteTodoMutation,
  useGetTodosQuery,
  useToggleTodoCompleteMutation,
} from '@/features/todos/todoApi'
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
  const { data: todos = [], isLoading } = useGetTodosQuery()
  const [toggleTodo] = useToggleTodoCompleteMutation()
  const [deleteTodo, deleteState] = useDeleteTodoMutation()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Todo | null>(null)
  const [deleteId, setDeleteId] = useState<Todo | null>(null)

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

  return (
    <div className="neu-page mx-auto max-w-3xl">
      <PageHeader
        title="Todos"
        description="Track what needs attention today."
        actions={
          <Button
            onClick={() => {
              setEditing(null)
              setDialogOpen(true)
            }}
          >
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
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No todos here"
          description="Create a todo or switch filters to see more."
          actionLabel="New todo"
          onAction={() => {
            setEditing(null)
            setDialogOpen(true)
          }}
        />
      ) : (
        <Card>
          <CardContent className="divide-y divide-border/70 p-0">
            {filtered.map((todo) => (
              <div key={todo.id} className="flex items-center gap-3 px-4 py-3">
                <Checkbox
                  checked={todo.completed}
                  onCheckedChange={() => void toggleTodo(todo.id)}
                  aria-label={`Toggle ${todo.title}`}
                />
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      'truncate text-sm font-medium',
                      todo.completed && 'text-muted-foreground line-through',
                    )}
                  >
                    {todo.title}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        todo.priority === 'high'
                          ? 'danger'
                          : todo.priority === 'medium'
                            ? 'warning'
                            : 'secondary'
                      }
                    >
                      {todo.priority}
                    </Badge>
                    {todo.dueDate ? (
                      <span className="text-xs text-muted-foreground">Due {todo.dueDate}</span>
                    ) : null}
                  </div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={() => {
                        setEditing(todo)
                        setDialogOpen(true)
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                      Edit
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-destructive"
                      onClick={() => setDeleteId(todo)}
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
      )}

      <TodoFormDialog open={dialogOpen} todo={editing} onOpenChange={setDialogOpen} />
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
