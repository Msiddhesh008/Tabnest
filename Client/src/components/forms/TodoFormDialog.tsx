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
  onOpenChange: (open: boolean) => void
}

/** Create / edit todo dialog. */
export function TodoFormDialog({ open, todo, onOpenChange }: TodoFormDialogProps) {
  const [createTodo, createState] = useCreateTodoMutation()
  const [updateTodo, updateState] = useUpdateTodoMutation()
  const isEdit = Boolean(todo)

  const form = useForm<TodoFormValues>({
    resolver: zodResolver(todoFormSchema),
    defaultValues: { title: '', priority: 'medium', dueDate: '' },
  })

  useEffect(() => {
    if (open) {
      form.reset(
        todo
          ? {
              title: todo.title,
              priority: todo.priority,
              dueDate: todo.dueDate ?? '',
            }
          : { title: '', priority: 'medium', dueDate: '' },
      )
    }
  }, [open, todo, form])

  const onSubmit = form.handleSubmit(async (values) => {
    const payload = {
      title: values.title,
      priority: values.priority,
      dueDate: values.dueDate ? values.dueDate : null,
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
      <DialogContent>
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
            <Input id="todo-due" type="date" {...form.register('dueDate')} />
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
