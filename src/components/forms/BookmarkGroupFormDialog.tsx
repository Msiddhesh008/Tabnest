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
  useCreateBookmarkGroupMutation,
  useUpdateBookmarkGroupMutation,
} from '@/features/bookmarkGroups/bookmarkGroupApi'
import type { BookmarkGroup } from '@/types'
import { bookmarkGroupFormSchema, type BookmarkGroupFormValues } from '@/utils/schemas'

const COLORS = ['#0F766E', '#0369A1', '#B45309', '#BE123C', '#7C3AED', '#15803D']

interface BookmarkGroupFormDialogProps {
  open: boolean
  pageId?: string
  group?: BookmarkGroup | null
  onOpenChange: (open: boolean) => void
}

/** Create / edit bookmark group dialog. */
export function BookmarkGroupFormDialog({
  open,
  pageId,
  group,
  onOpenChange,
}: BookmarkGroupFormDialogProps) {
  const [createGroup, createState] = useCreateBookmarkGroupMutation()
  const [updateGroup, updateState] = useUpdateBookmarkGroupMutation()
  const isEdit = Boolean(group)

  const form = useForm<BookmarkGroupFormValues>({
    resolver: zodResolver(bookmarkGroupFormSchema),
    defaultValues: { name: '', color: COLORS[0] },
  })

  useEffect(() => {
    if (open) {
      form.reset(group ? { name: group.name, color: group.color ?? COLORS[0] } : { name: '', color: COLORS[0] })
    }
  }, [open, group, form])

  const onSubmit = form.handleSubmit(async (values) => {
    if (isEdit && group) {
      await updateGroup({ id: group.id, ...values }).unwrap()
    } else {
      if (!pageId) return
      await createGroup({ ...values, pageId }).unwrap()
    }
    onOpenChange(false)
  })

  const loading = createState.isLoading || updateState.isLoading
  const selectedColor = form.watch('color')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit group' : 'New group'}</DialogTitle>
        </DialogHeader>
        <form className="space-y-4" onSubmit={onSubmit}>
          <div className="space-y-2">
            <Label htmlFor="group-name">Name</Label>
            <Input id="group-name" {...form.register('name')} />
            {form.formState.errors.name ? (
              <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label>Color</Label>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Select ${color}`}
                  className="h-8 w-8 rounded-full border-2 transition"
                  style={{
                    backgroundColor: color,
                    borderColor: selectedColor === color ? 'var(--foreground)' : 'transparent',
                  }}
                  onClick={() => form.setValue('color', color)}
                />
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving…' : isEdit ? 'Save' : 'Create group'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
