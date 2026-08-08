import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DatePicker } from '@/components/ui/date-picker'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useCreateTodoMutation, useUpdateTodoMutation } from '@/features/todos/todoApi'
import type { Todo } from '@/types'
import { todoFormSchema, type TodoFormValues } from '@/utils/schemas'

interface TodoFormDialogProps {
  open: boolean
  todo?: Todo | null
  /** Prefill due date when creating (e.g. from Calendar day). */
  defaultDueDate?: string
  /** Prefill Eisenhower flags when creating from a matrix quadrant. */
  defaultUrgent?: boolean
  defaultImportant?: boolean
  onOpenChange: (open: boolean) => void
}

/** Create / edit todo dialog. */
export function TodoFormDialog({
  open,
  todo,
  defaultDueDate = '',
  defaultUrgent = false,
  defaultImportant = false,
  onOpenChange,
}: TodoFormDialogProps) {
  const [createTodo, createState] = useCreateTodoMutation()
  const [updateTodo, updateState] = useUpdateTodoMutation()
  const isEdit = Boolean(todo)

  const form = useForm<TodoFormValues>({
    resolver: zodResolver(todoFormSchema),
    defaultValues: {
      title: '',
      priority: 'medium',
      dueDate: '',
      urgent: false,
      important: false,
    },
  })

  useEffect(() => {
    if (open) {
      form.reset(
        todo
          ? {
              title: todo.title,
              priority: todo.priority,
              dueDate: todo.dueDate ?? '',
              urgent: todo.urgent ?? false,
              important: todo.important ?? false,
            }
          : {
              title: '',
              priority: 'medium',
              dueDate: defaultDueDate,
              urgent: defaultUrgent,
              important: defaultImportant,
            },
      )
    }
  }, [open, todo, defaultDueDate, defaultUrgent, defaultImportant, form])

  const onSubmit = form.handleSubmit(async (values) => {
    const payload = {
      title: values.title,
      priority: values.priority,
      dueDate: values.dueDate ? values.dueDate : null,
      urgent: values.urgent,
      important: values.important,
    }
    if (isEdit && todo) {
      await updateTodo({ id: todo.id, ...payload }).unwrap()
    } else {
      await createTodo(payload).unwrap()
    }
    onOpenChange(false)
  })

  const loading = createState.isLoading || updateState.isLoading

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        onPointerDownOutside={(e) => {
          if ((e.target as HTMLElement).closest('.date-picker-panel')) {
            e.preventDefault()
          }
        }}
        onInteractOutside={(e) => {
          if ((e.target as HTMLElement).closest('.date-picker-panel')) {
            e.preventDefault()
          }
        }}
        onFocusOutside={(e) => {
          if ((e.target as HTMLElement).closest('.date-picker-panel')) {
            e.preventDefault()
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit todo' : 'New todo'}</DialogTitle>
        </DialogHeader>
        <form className="space-y-4" onSubmit={onSubmit}>
          <div className="space-y-2">
            <Label htmlFor="todo-title">Title</Label>
            <Input id="todo-title" {...form.register('title')} />
            {form.formState.errors.title ? (
              <p className="text-xs text-destructive">{form.formState.errors.title.message}</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label>Priority</Label>
            <Select
              value={form.watch('priority')}
              onValueChange={(value) =>
                form.setValue('priority', value as TodoFormValues['priority'])
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="todo-due">Due date</Label>
            <DatePicker
              id="todo-due"
              value={form.watch('dueDate') ?? ''}
              allowClear
              placeholder="Optional due date"
              onChange={(next) =>
                form.setValue('dueDate', next, { shouldDirty: true, shouldValidate: true })
              }
            />
          </div>
          <div className="flex flex-col gap-3 rounded-xl border border-border/60 px-3 py-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <Label htmlFor="todo-urgent">Urgent</Label>
                <p className="text-xs text-muted-foreground">Needs attention soon</p>
              </div>
              <Switch
                id="todo-urgent"
                checked={form.watch('urgent')}
                onCheckedChange={(checked) => form.setValue('urgent', checked)}
              />
            </div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <Label htmlFor="todo-important">Important</Label>
                <p className="text-xs text-muted-foreground">High-value work</p>
              </div>
              <Switch
                id="todo-important"
                checked={form.watch('important')}
                onCheckedChange={(checked) => form.setValue('important', checked)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving…' : isEdit ? 'Save' : 'Add todo'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
