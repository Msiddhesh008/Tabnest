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
import {
  useCreateBookmarkMutation,
  useUpdateBookmarkMutation,
} from '@/features/bookmarks/bookmarkApi'
import { useGetBookmarkGroupsQuery } from '@/features/bookmarkGroups/bookmarkGroupApi'
import type { Bookmark } from '@/types'
import { bookmarkFormSchema, type BookmarkFormValues } from '@/utils/schemas'

interface BookmarkFormDialogProps {
  open: boolean
  bookmark?: Bookmark | null
  onOpenChange: (open: boolean) => void
}

/** Create / edit bookmark dialog. */
export function BookmarkFormDialog({ open, bookmark, onOpenChange }: BookmarkFormDialogProps) {
  const { data: groups = [] } = useGetBookmarkGroupsQuery()
  const [createBookmark, createState] = useCreateBookmarkMutation()
  const [updateBookmark, updateState] = useUpdateBookmarkMutation()
  const isEdit = Boolean(bookmark)

  const form = useForm<BookmarkFormValues>({
    resolver: zodResolver(bookmarkFormSchema),
    defaultValues: {
      title: '',
      url: 'https://',
      groupId: null,
    },
  })

  useEffect(() => {
    if (open) {
      form.reset(
        bookmark
          ? {
              title: bookmark.title,
              url: bookmark.url,
              groupId: bookmark.groupId ?? null,
            }
          : { title: '', url: 'https://', groupId: null },
      )
    }
  }, [open, bookmark, form])

  const onSubmit = form.handleSubmit(async (values) => {
    const payload = {
      title: values.title,
      url: values.url,
      groupId: values.groupId === 'none' || !values.groupId ? null : values.groupId,
    }
    if (isEdit && bookmark) {
      await updateBookmark({ id: bookmark.id, kind: 'link', ...payload }).unwrap()
    } else {
      await createBookmark({ kind: 'link', ...payload }).unwrap()
    }
    onOpenChange(false)
  })

  const loading = createState.isLoading || updateState.isLoading

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit bookmark' : 'Add bookmark'}</DialogTitle>
        </DialogHeader>
        <form className="space-y-4" onSubmit={onSubmit}>
          <div className="space-y-2">
            <Label htmlFor="bookmark-title">Title</Label>
            <Input id="bookmark-title" {...form.register('title')} />
            {form.formState.errors.title ? (
              <p className="text-xs text-destructive">{form.formState.errors.title.message}</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="bookmark-url">URL</Label>
            <Input id="bookmark-url" {...form.register('url')} />
            {form.formState.errors.url ? (
              <p className="text-xs text-destructive">{form.formState.errors.url.message}</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label>Group</Label>
            <Select
              value={form.watch('groupId') ?? 'none'}
              onValueChange={(value) => form.setValue('groupId', value === 'none' ? null : value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select group" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Ungrouped</SelectItem>
                {groups.map((group) => (
                  <SelectItem key={group.id} value={group.id}>
                    {group.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving…' : isEdit ? 'Save changes' : 'Add bookmark'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
