import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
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
import { useCreatePageMutation } from '@/features/pages/pageApi'
import { useUpdateSettingsMutation } from '@/features/settings/settingsApi'
import { useAppDispatch } from '@/store/hooks'
import { setActivePageId } from '@/features/pages/slice'

const schema = z.object({
  name: z.string().min(1, 'Page name is required'),
})

type FormValues = z.infer<typeof schema>

interface AddPageDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Glass dialog to create a new page / workspace. */
export function AddPageDialog({ open, onOpenChange }: AddPageDialogProps) {
  const dispatch = useAppDispatch()
  const [createPage, { isLoading }] = useCreatePageMutation()
  const [updateSettings] = useUpdateSettingsMutation()

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '' },
  })

  useEffect(() => {
    if (open) form.reset({ name: '' })
  }, [open, form])

  const onSubmit = form.handleSubmit(async (values) => {
    const page = await createPage({ name: values.name }).unwrap()
    dispatch(setActivePageId(page.id))
    await updateSettings({ activePageId: page.id })
    onOpenChange(false)
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-panel border-white/15 text-white sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add New Page</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="page-name">Page Name *</Label>
            <Input
              id="page-name"
              autoFocus
              className="border-primary bg-black/40"
              placeholder="Enter page name..."
              {...form.register('name')}
            />
            {form.formState.errors.name ? (
              <p className="text-xs text-red-300">{form.formState.errors.name.message}</p>
            ) : null}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              className="bg-black/50"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Creating…' : 'Create Page'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
