import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, X } from 'lucide-react'
import { GlassPanel } from '@/components/boards/GlassPanel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useCreateBookmarkGroupMutation } from '@/features/bookmarkGroups/bookmarkGroupApi'
import { cn } from '@/utils/cn'

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
})

type FormValues = z.infer<typeof schema>

interface AddBoardPlaceholderProps {
  pageId: string
  columnIndex: number
  /** `always` = visible; `hover` = show on column hover (or while composing). */
  visibility?: 'always' | 'hover'
}

/** ADD BOARD control — always visible or revealed on column hover. */
export function AddBoardPlaceholder({
  pageId,
  columnIndex,
  visibility = 'always',
}: AddBoardPlaceholderProps) {
  const [open, setOpen] = useState(false)
  const [createGroup, { isLoading }] = useCreateBookmarkGroupMutation()
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '' },
  })

  const onSubmit = form.handleSubmit(async (values) => {
    await createGroup({ name: values.name, pageId, columnIndex }).unwrap()
    form.reset()
    setOpen(false)
  })

  const hoverHidden =
    visibility === 'hover' &&
    !open &&
    'opacity-0 pointer-events-none group-hover/column:opacity-100 group-hover/column:pointer-events-auto'

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          'add-board-tile flex min-h-[100px] w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/35 bg-black/20 px-4 py-6 text-white/85 backdrop-blur-md transition hover:bg-black/30',
          hoverHidden,
        )}
      >
        <span className="add-board-plus flex h-8 w-8 items-center justify-center rounded-full border border-white/40">
          <Plus className="h-4 w-4" />
        </span>
        <span className="text-xs font-semibold tracking-[0.18em]">ADD BOARD</span>
      </button>
    )
  }

  return (
    <GlassPanel className="w-full p-4 text-white">
      <form onSubmit={onSubmit} className="space-y-3">
        <Input
          autoFocus
          placeholder="Enter board name..."
          className="border-white/15 bg-black/35 placeholder:text-white/40"
          {...form.register('name')}
        />
        {form.formState.errors.name ? (
          <p className="text-xs text-red-300">{form.formState.errors.name.message}</p>
        ) : null}
        <div className="flex items-center gap-2">
          <Button type="submit" disabled={isLoading} className="flex-1">
            {isLoading ? 'Adding…' : 'Add'}
          </Button>
          <Button
            type="button"
            size="icon"
            onClick={() => {
              setOpen(false)
              form.reset()
            }}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </GlassPanel>
  )
}
