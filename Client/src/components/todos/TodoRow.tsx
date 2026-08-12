import type { HTMLAttributes } from 'react'
import { GripVertical, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Todo } from '@/types'
import { cn } from '@/utils/cn'

interface TodoRowProps {
  todo: Todo
  compact?: boolean
  showMatrixBadges?: boolean
  isDragging?: boolean
  /** When set, shows a grip handle for matrix drag-and-drop. */
  dragHandleProps?: HTMLAttributes<HTMLButtonElement>
  onToggle: (id: string) => void
  onEdit: (todo: Todo) => void
  onDelete: (todo: Todo) => void
}

function priorityVariant(priority: Todo['priority']) {
  if (priority === 'high') return 'danger' as const
  if (priority === 'medium') return 'warning' as const
  return 'muted' as const
}

/** Single todo row with checkbox, badges, and edit/delete menu. */
export function TodoRow({
  todo,
  compact = false,
  showMatrixBadges = false,
  isDragging = false,
  dragHandleProps,
  onToggle,
  onEdit,
  onDelete,
}: TodoRowProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-2',
        compact ? 'px-2 py-2' : 'gap-3 px-4 py-3',
        isDragging && 'opacity-60',
      )}
    >
      {dragHandleProps ? (
        <button
          type="button"
          className="glass-icon-btn h-7 w-7 shrink-0 cursor-grab touch-none text-muted-foreground active:cursor-grabbing"
          title="Drag to another quadrant"
          aria-label={`Drag ${todo.title}`}
          {...dragHandleProps}
        >
          <GripVertical className="h-4 w-4" />
        </button>
      ) : null}
      <Checkbox
        checked={todo.completed}
        onCheckedChange={() => onToggle(todo.id)}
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
          <Badge variant={priorityVariant(todo.priority)}>{todo.priority}</Badge>
          {showMatrixBadges && todo.urgent ? (
            <Badge variant="danger">Urgent</Badge>
          ) : null}
          {showMatrixBadges && todo.important ? (
            <Badge variant="warning">Important</Badge>
          ) : null}
          {todo.dueDate ? (
            <span className="text-xs text-muted-foreground">Due {todo.dueDate}</span>
          ) : null}
        </div>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="glass-icon-btn h-8 w-8 shrink-0">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => onEdit(todo)}>
            <Pencil className="h-4 w-4" />
            Edit
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-destructive" onClick={() => onDelete(todo)}>
            <Trash2 className="h-4 w-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
