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
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { useCreateNoteMutation, useUpdateNoteMutation } from '@/features/notes/notesApi'
import type { Note } from '@/types'
import { noteFormSchema, type NoteFormValues } from '@/utils/schemas'

interface NoteFormDialogProps {
  open: boolean
  note?: Note | null
  onOpenChange: (open: boolean) => void
}

/** Create / edit note dialog. */
export function NoteFormDialog({ open, note, onOpenChange }: NoteFormDialogProps) {
  const [createNote, createState] = useCreateNoteMutation()
  const [updateNote, updateState] = useUpdateNoteMutation()
  const isEdit = Boolean(note)

  const form = useForm<NoteFormValues>({
    resolver: zodResolver(noteFormSchema),
    defaultValues: { title: '', content: '' },
  })

  useEffect(() => {
    if (open) {
      form.reset(note ? { title: note.title, content: note.content } : { title: '', content: '' })
    }
  }, [open, note, form])

  const onSubmit = form.handleSubmit(async (values) => {
    if (isEdit && note) {
      await updateNote({ id: note.id, ...values }).unwrap()
    } else {
      await createNote(values).unwrap()
    }
    onOpenChange(false)
  })

  const loading = createState.isLoading || updateState.isLoading

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit note' : 'New note'}</DialogTitle>
        </DialogHeader>
        <form className="space-y-4" onSubmit={onSubmit}>
          <div className="space-y-2">
            <Label htmlFor="note-title">Title</Label>
            <Input id="note-title" {...form.register('title')} />
            {form.formState.errors.title ? (
              <p className="text-xs text-destructive">{form.formState.errors.title.message}</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="note-content">Content</Label>
            <Textarea id="note-content" rows={8} {...form.register('content')} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving…' : isEdit ? 'Save' : 'Create note'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
