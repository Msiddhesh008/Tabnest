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
import { useGetSettingsQuery } from '@/features/settings/settingsApi'
import type { BookmarkGroup } from '@/types'
import {
  DEFAULT_BOARD_COLOR,
  folderColorSwatches,
  folderSwatchBorder,
  isFolderColorSelected,
} from '@/utils/boardColors'
import { bookmarkGroupFormSchema, type BookmarkGroupFormValues } from '@/utils/schemas'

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
  const { data: settings } = useGetSettingsQuery()
  const isEdit = Boolean(group)

  const form = useForm<BookmarkGroupFormValues>({
    resolver: zodResolver(bookmarkGroupFormSchema),
    defaultValues: { name: '', color: DEFAULT_BOARD_COLOR },
  })

  useEffect(() => {
    if (open) {
      form.reset(
        group
          ? { name: group.name, color: group.color ?? DEFAULT_BOARD_COLOR }
          : { name: '', color: DEFAULT_BOARD_COLOR },
      )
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
  const swatches = folderColorSwatches(
    selectedColor,
    group?.color,
    settings?.accentColor,
  )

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
              {swatches.map((color) => {
                const selected = isFolderColorSelected(color, selectedColor)
                const isDefault = color.toUpperCase() === DEFAULT_BOARD_COLOR.toUpperCase()
                return (
                  <button
                    key={color}
                    type="button"
                    title={isDefault ? 'Default' : undefined}
                    aria-label={isDefault ? 'Default folder color' : `Select ${color}`}
                    className="h-8 w-8 rounded-full border-2 transition"
                    style={{
                      backgroundColor: color,
                      borderColor: folderSwatchBorder(color, selected, {
                        selectedBorder: 'var(--foreground)',
                        surface: 'light',
                      }),
                    }}
                    onClick={() => form.setValue('color', color)}
                  />
                )
              })}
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
