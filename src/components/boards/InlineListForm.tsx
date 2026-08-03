import { useEffect } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  useCreateBookmarkMutation,
  useUpdateBookmarkMutation,
} from '@/features/bookmarks/bookmarkApi'
import type { Bookmark } from '@/types'

const schema = z.object({
  title: z.string().min(1, 'Title is required'),
  items: z
    .array(z.object({ id: z.string().optional(), text: z.string().min(1, 'Item required') }))
    .min(1, 'Add at least one item'),
})

type FormValues = z.infer<typeof schema>

interface InlineListFormProps {
  boardId: string
  bookmark?: Bookmark | null
  onCancel: () => void
  onSaved: () => void
}

/** In-card liquid-glass form to add or edit a board list. */
export function InlineListForm({ boardId, bookmark, onCancel, onSaved }: InlineListFormProps) {
  const [createBookmark, createState] = useCreateBookmarkMutation()
  const [updateBookmark, updateState] = useUpdateBookmarkMutation()

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { title: '', items: [{ text: '' }] },
  })

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'items',
  })

  useEffect(() => {
    form.reset(
      bookmark
        ? {
            title: bookmark.title,
            items:
              bookmark.listItems?.length
                ? bookmark.listItems.map((row) => ({ id: row.id, text: row.text }))
                : [{ text: '' }],
          }
        : { title: '', items: [{ text: '' }] },
    )
  }, [bookmark, form])

  const onSubmit = form.handleSubmit(async (values) => {
    const listItems = values.items.map((row) => ({
      id: row.id || crypto.randomUUID(),
      text: row.text.trim(),
      completed:
        bookmark?.listItems?.find((existing) => existing.id === row.id)?.completed ?? false,
    }))

    if (bookmark) {
      await updateBookmark({
        id: bookmark.id,
        kind: 'list',
        title: values.title,
        listItems,
        url: '',
      }).unwrap()
    } else {
      await createBookmark({
        kind: 'list',
        groupId: boardId,
        title: values.title,
        listItems,
      }).unwrap()
    }
    onSaved()
  })

  const loading = createState.isLoading || updateState.isLoading

  return (
    <form onSubmit={onSubmit} className="mx-2 mb-2 mt-2 space-y-3 rounded-2xl border border-white/10 bg-black/35 p-3">
      <Input
        autoFocus
        className="bg-black/40 text-white"
        placeholder="List title"
        {...form.register('title')}
      />
      {form.formState.errors.title ? (
        <p className="text-xs text-red-300">{form.formState.errors.title.message}</p>
      ) : null}

      <div className="space-y-2">
        {fields.map((field, index) => (
          <div key={field.id} className="flex gap-2">
            <Input
              className="bg-black/40 text-white"
              placeholder={`Item ${index + 1}`}
              {...form.register(`items.${index}.text`)}
            />
            <Button
              type="button"
              size="icon"
              variant="ghost"
              disabled={fields.length === 1}
              onClick={() => remove(index)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
        {form.formState.errors.items ? (
          <p className="text-xs text-red-300">
            {form.formState.errors.items.message || form.formState.errors.items.root?.message}
          </p>
        ) : null}
        <Button type="button" variant="outline" size="sm" onClick={() => append({ text: '' })}>
          <Plus className="h-4 w-4" />
          Add item
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <Button type="submit" disabled={loading} className="flex-1">
          {loading ? 'Saving…' : bookmark ? 'Save list' : 'Add List'}
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="bg-black/50 text-primary hover:bg-black/70 hover:text-primary"
          onClick={onCancel}
        >
          Cancel
        </Button>
      </div>
    </form>
  )
}
