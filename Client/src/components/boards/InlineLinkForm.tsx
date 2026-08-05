import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  useCreateBookmarkMutation,
  useUpdateBookmarkMutation,
} from '@/features/bookmarks/bookmarkApi'
import type { Bookmark } from '@/types'

const schema = z.object({
  url: z.string().url('Enter a valid URL'),
  title: z.string().optional(),
  description: z.string().max(2000).optional(),
})

type FormValues = z.infer<typeof schema>

interface InlineLinkFormProps {
  boardId: string
  bookmark?: Bookmark | null
  onCancel: () => void
  onSaved: () => void
}

function titleFromUrl(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '')
    return host.charAt(0).toUpperCase() + host.slice(1)
  } catch {
    return 'Link'
  }
}

/** In-card liquid-glass form to add or edit a board link. */
export function InlineLinkForm({ boardId, bookmark, onCancel, onSaved }: InlineLinkFormProps) {
  const [createBookmark, createState] = useCreateBookmarkMutation()
  const [updateBookmark, updateState] = useUpdateBookmarkMutation()
  const [expanded, setExpanded] = useState(Boolean(bookmark))
  const [descCount, setDescCount] = useState(0)

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { url: 'https://', title: '', description: '' },
  })

  useEffect(() => {
    const description = bookmark?.description ?? ''
    form.reset(
      bookmark
        ? { url: bookmark.url, title: bookmark.title, description }
        : { url: 'https://', title: '', description: '' },
    )
    setDescCount(description.length)
    setExpanded(Boolean(bookmark))
  }, [bookmark, form])

  const urlValue = form.watch('url')
  const urlLooksValid = useMemo(() => {
    try {
      new URL(urlValue)
      return urlValue.startsWith('http://') || urlValue.startsWith('https://')
    } catch {
      return false
    }
  }, [urlValue])

  useEffect(() => {
    if (!bookmark && urlLooksValid && !form.getValues('title')) {
      form.setValue('title', titleFromUrl(urlValue), { shouldValidate: true })
    }
  }, [urlLooksValid, urlValue, bookmark, form])

  const onSubmit = form.handleSubmit(async (values) => {
    const title = values.title?.trim() || titleFromUrl(values.url)
    if (bookmark) {
      await updateBookmark({
        id: bookmark.id,
        kind: 'link',
        url: values.url,
        title,
        description: values.description ?? '',
      }).unwrap()
    } else {
      await createBookmark({
        kind: 'link',
        groupId: boardId,
        url: values.url,
        title,
        description: values.description ?? '',
      }).unwrap()
    }
    onSaved()
  })

  const loading = createState.isLoading || updateState.isLoading

  return (
    <form onSubmit={onSubmit} className="mx-2 mb-2 mt-2 space-y-3 rounded-2xl border border-white/10 bg-black/35 p-3">
      <Input
        autoFocus
        className="rounded-full border-primary bg-black/40 text-white"
        placeholder="https://example.com"
        {...form.register('url', {
          onBlur: () => {
            if (urlLooksValid) setExpanded(true)
          },
        })}
      />
      {form.formState.errors.url ? (
        <p className="text-xs text-red-300">{form.formState.errors.url.message}</p>
      ) : null}

      {expanded ? (
        <>
          <Input
            className="bg-black/40 text-white"
            placeholder="Title"
            {...form.register('title')}
          />
          {form.formState.errors.title ? (
            <p className="text-xs text-red-300">{form.formState.errors.title.message}</p>
          ) : null}
          <div>
            <Textarea
              rows={3}
              maxLength={2000}
              className="bg-black/40 text-white"
              placeholder="Optional description (shown below title)"
              {...form.register('description', {
                onChange: (e) => setDescCount(e.target.value.length),
              })}
            />
            <p className="mt-1 text-right text-xs text-white/40">{descCount}/2000</p>
          </div>
        </>
      ) : null}

      <div className="flex items-center gap-2">
        <Button type="submit" disabled={loading} className="flex-1">
          {loading ? 'Saving…' : bookmark ? 'Save link' : 'Add Link'}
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
