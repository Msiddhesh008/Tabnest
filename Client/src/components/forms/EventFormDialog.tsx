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
import { DatePicker } from '@/components/ui/date-picker'
import {
  useCreateCalendarEventMutation,
  useUpdateCalendarEventMutation,
} from '@/features/calendar/calendarApi'
import type { CalendarEvent } from '@/types'
import { calendarEventFormSchema, type CalendarEventFormValues } from '@/utils/schemas'

interface EventFormDialogProps {
  open: boolean
  event?: CalendarEvent | null
  defaultDate?: string
  onOpenChange: (open: boolean) => void
}

/** Create / edit calendar event dialog. */
export function EventFormDialog({
  open,
  event,
  defaultDate = '',
  onOpenChange,
}: EventFormDialogProps) {
  const [createEvent, createState] = useCreateCalendarEventMutation()
  const [updateEvent, updateState] = useUpdateCalendarEventMutation()
  const isEdit = Boolean(event)

  const form = useForm<CalendarEventFormValues>({
    resolver: zodResolver(calendarEventFormSchema),
    defaultValues: { title: '', date: defaultDate, notes: '' },
  })

  useEffect(() => {
    if (!open) return
    form.reset(
      event
        ? { title: event.title, date: event.date, notes: event.notes ?? '' }
        : { title: '', date: defaultDate, notes: '' },
    )
  }, [open, event, defaultDate, form])

  const onSubmit = form.handleSubmit(async (values) => {
    const payload = {
      title: values.title,
      date: values.date,
      notes: values.notes?.trim() ? values.notes.trim() : null,
    }
    if (isEdit && event) {
      await updateEvent({ id: event.id, ...payload }).unwrap()
    } else {
      await createEvent(payload).unwrap()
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
          <DialogTitle>{isEdit ? 'Edit event' : 'New event'}</DialogTitle>
        </DialogHeader>
        <form className="space-y-4" onSubmit={onSubmit}>
          <div className="space-y-2">
            <Label htmlFor="event-title">Title</Label>
            <Input id="event-title" {...form.register('title')} />
            {form.formState.errors.title ? (
              <p className="text-xs text-destructive">{form.formState.errors.title.message}</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="event-date">Date</Label>
            <DatePicker
              id="event-date"
              value={form.watch('date') ?? ''}
              allowClear={false}
              placeholder="Pick a date"
              onChange={(next) =>
                form.setValue('date', next, { shouldDirty: true, shouldValidate: true })
              }
            />
            {form.formState.errors.date ? (
              <p className="text-xs text-destructive">{form.formState.errors.date.message}</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="event-notes">Notes</Label>
            <Textarea id="event-notes" rows={3} {...form.register('notes')} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving…' : isEdit ? 'Save' : 'Add event'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
