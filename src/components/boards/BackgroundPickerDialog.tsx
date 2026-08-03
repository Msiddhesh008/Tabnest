import { ImageIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { useUpdateSettingsMutation } from '@/features/settings/settingsApi'
import { StorageService } from '@/services/storage/storage.service'
import { compressImageFile } from '@/utils/image'
import { extractAccentColor } from '@/utils/extractAccentColor'
import { useState } from 'react'
import type { AppSettings } from '@/types'

interface BackgroundPickerDialogProps {
  open: boolean
  settings?: AppSettings
  backgroundImage: string | null
  onOpenChange: (open: boolean) => void
  onBackgroundChange: (dataUrl: string | null) => void
}

/** Upload / remove New Tab background and sync accent from the image. */
export function BackgroundPickerDialog({
  open,
  settings,
  backgroundImage,
  onOpenChange,
  onBackgroundChange,
}: BackgroundPickerDialogProps) {
  const [updateSettings] = useUpdateSettingsMutation()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    setBusy(true)
    setError('')
    try {
      const dataUrl = await compressImageFile(file)
      await StorageService.saveBackgroundImage(dataUrl)
      onBackgroundChange(dataUrl)

      const patch: Partial<AppSettings> = { hasBackgroundImage: true }
      if ((settings?.accentMode ?? 'auto') === 'auto') {
        patch.accentColor = await extractAccentColor(dataUrl)
      }
      await updateSettings(patch).unwrap()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save image')
    } finally {
      setBusy(false)
    }
  }

  const removeBackground = async () => {
    setBusy(true)
    setError('')
    try {
      await StorageService.saveBackgroundImage(null)
      onBackgroundChange(null)
      await updateSettings({ hasBackgroundImage: false }).unwrap()
    } finally {
      setBusy(false)
    }
  }

  const refreshAccent = async () => {
    if (!backgroundImage) return
    setBusy(true)
    try {
      const accentColor = await extractAccentColor(backgroundImage)
      await updateSettings({ accentColor, accentMode: 'auto' }).unwrap()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-panel border-white/15 text-white sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Background</DialogTitle>
          <DialogDescription className="text-white/60">
            Upload a photo for your New Tab. Accent can follow the image automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div
            className="relative overflow-hidden rounded-2xl border border-white/10 bg-black/40"
            style={{
              aspectRatio: '16 / 10',
              backgroundImage: backgroundImage ? `url(${backgroundImage})` : undefined,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            {!backgroundImage ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-white/50">
                <ImageIcon className="h-8 w-8" />
                <span className="text-sm">No background yet</span>
              </div>
            ) : null}
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/30 px-3 py-2">
            <div>
              <Label htmlFor="accent-auto" className="text-white">
                Accent from image
              </Label>
              <p className="text-xs text-white/50">Auto-pick when you upload</p>
            </div>
            <Switch
              id="accent-auto"
              checked={(settings?.accentMode ?? 'auto') === 'auto'}
              onCheckedChange={(checked) =>
                void updateSettings({ accentMode: checked ? 'auto' : 'manual' })
              }
            />
          </div>

          {error ? <p className="text-sm text-red-300">{error}</p> : null}
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          <div className="flex gap-2">
            <Button asChild variant="secondary" disabled={busy}>
              <label className="cursor-pointer">
                {busy ? 'Working…' : 'Upload'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => void handleFile(e.target.files?.[0])}
                />
              </label>
            </Button>
            {backgroundImage ? (
              <Button variant="outline" disabled={busy} onClick={() => void refreshAccent()}>
                Refresh accent
              </Button>
            ) : null}
          </div>
          {backgroundImage ? (
            <Button variant="destructive" disabled={busy} onClick={() => void removeBackground()}>
              Remove
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
