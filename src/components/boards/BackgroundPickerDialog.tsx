import { ChevronDown, ChevronUp, ImageIcon, Upload } from 'lucide-react'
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
import { THEME_PRESETS, type ThemePreset } from '@/data/themes'
import { useUpdateSettingsMutation } from '@/features/settings/settingsApi'
import { StorageService } from '@/services/storage/storage.service'
import { compressImageFile, compressImageUrl } from '@/utils/image'
import { extractAccentColor } from '@/utils/extractAccentColor'
import { cn } from '@/utils/cn'
import { useRef, useState } from 'react'
import type { AppSettings } from '@/types'

interface BackgroundPickerDialogProps {
  open: boolean
  settings?: AppSettings
  backgroundImage: string | null
  onOpenChange: (open: boolean) => void
  onBackgroundChange: (dataUrl: string | null) => void
}

/** Collapsed gallery height — roughly two rows (~4 cards). */
const COLLAPSED_MAX = '11.5rem'
/** Expanded gallery height for scrolling the full list. */
const EXPANDED_MAX = '22rem'

/** Upload / theme gallery / remove New Tab background and sync accent from the image. */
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
  const [activeThemeId, setActiveThemeId] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(false)
  const galleryRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const persistBackground = async (dataUrl: string) => {
    await StorageService.saveBackgroundImage(dataUrl)
    onBackgroundChange(dataUrl)

    const patch: Partial<AppSettings> = { hasBackgroundImage: true }
    if ((settings?.accentMode ?? 'auto') === 'auto') {
      patch.accentColor = await extractAccentColor(dataUrl)
    }
    await updateSettings(patch).unwrap()
  }

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    setBusy(true)
    setError('')
    setActiveThemeId(null)
    try {
      const dataUrl = await compressImageFile(file)
      await persistBackground(dataUrl)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save image')
    } finally {
      setBusy(false)
    }
  }

  const applyTheme = async (theme: ThemePreset) => {
    setBusy(true)
    setError('')
    setActiveThemeId(theme.id)
    try {
      const dataUrl = await compressImageUrl(theme.full, `${theme.id}.jpg`)
      await persistBackground(dataUrl)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not apply theme')
      setActiveThemeId(null)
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
      setActiveThemeId(null)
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

  const handleMoreWallpapers = () => {
    if (!expanded) {
      setExpanded(true)
      return
    }
    galleryRef.current?.scrollBy({ top: 120, behavior: 'smooth' })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-panel max-h-[90vh] overflow-y-auto border-white/15 text-white sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Background</DialogTitle>
          <DialogDescription className="text-white/60">
            Pick a starter wallpaper or upload your own.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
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

          <div className="overflow-hidden rounded-2xl border border-white/12 bg-black/35">
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="flex w-full items-center gap-2 px-3 py-2.5 text-left transition hover:bg-white/5"
            >
              <span className="text-[11px] font-semibold tracking-wider text-white/55 uppercase">
                Starter Wallpapers
              </span>
              <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-white/70">
                {THEME_PRESETS.length}
              </span>
              <span className="ml-auto text-white/50">
                {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </span>
            </button>

            <div
              ref={galleryRef}
              className="overflow-y-auto border-t border-white/8 px-2.5 pb-2.5 transition-[max-height] duration-300"
              style={{ maxHeight: expanded ? EXPANDED_MAX : COLLAPSED_MAX }}
            >
              <div className="grid grid-cols-2 gap-2 pt-2">
                {THEME_PRESETS.map((theme) => {
                  const selected = activeThemeId === theme.id
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      disabled={busy}
                      title={theme.name}
                      onClick={() => void applyTheme(theme)}
                      className={cn(
                        'group overflow-hidden rounded-xl border text-left transition',
                        'border-white/12 bg-black/40 hover:border-white/30 hover:brightness-110',
                        selected && 'border-primary ring-2 ring-primary/50',
                        busy && 'opacity-70',
                      )}
                    >
                      <span
                        className="block aspect-[16/10] w-full bg-cover bg-center"
                        style={{ backgroundImage: `url(${theme.thumb})` }}
                      />
                      <span className="block truncate px-2 py-1.5 text-xs font-medium text-white/85">
                        {theme.name}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 border-t border-white/10 p-2.5">
              <Button
                type="button"
                variant="secondary"
                disabled={busy}
                className="w-full gap-1.5"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-3.5 w-3.5" />
                {busy ? 'Working…' : 'Upload Wallpaper'}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  void handleFile(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
              <Button
                type="button"
                variant="outline"
                className="w-full border-white/20 bg-transparent text-white hover:bg-white/10"
                onClick={handleMoreWallpapers}
              >
                More Wallpapers
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/30 px-3 py-2">
            <div>
              <Label htmlFor="accent-auto" className="text-white">
                Accent from image
              </Label>
              <p className="text-xs text-white/50">Auto-pick when you upload or pick a theme</p>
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
