import { z } from 'zod'

export const bookmarkFormSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  url: z.string().url('Enter a valid URL'),
  groupId: z.string().optional().nullable(),
})

export const bookmarkGroupFormSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  color: z.string().min(1),
})

export const todoFormSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  priority: z.enum(['low', 'medium', 'high']),
  dueDate: z.string().optional().nullable(),
  urgent: z.boolean(),
  important: z.boolean(),
})

export const noteFormSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  content: z.string().optional(),
})

export const calendarEventFormSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  date: z.string().min(1, 'Date is required'),
  notes: z.string().optional().nullable(),
})

export type BookmarkFormValues = z.infer<typeof bookmarkFormSchema>
export type BookmarkGroupFormValues = z.infer<typeof bookmarkGroupFormSchema>
export type TodoFormValues = z.infer<typeof todoFormSchema>
export type NoteFormValues = z.infer<typeof noteFormSchema>
export type CalendarEventFormValues = z.infer<typeof calendarEventFormSchema>
