import { ChevronDown, ChevronUp, ImageIcon, ImagePlus, Trash2, Upload } from 'lucide-react'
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
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { THEME_PRESETS, type ThemePreset } from '@/data/themes'
import {
  useCreateWallpaperMutation,
  useDeleteWallpaperMutation,
  useGetWallpapersQuery,
  type WallpaperPreset,
} from '@/features/wallpapers/wallpaperApi'
import { useUpdateSettingsMutation } from '@/features/settings/settingsApi'
import { useAppSelector } from '@/store/hooks'
import { selectAuthToken, selectAuthUser } from '@/features/auth/selectors'
import { StorageService } from '@/services/storage/storage.service'
import { compressImageFile, compressImageFileToThumb, compressImageUrl } from '@/utils/image'
import { extractAccentColor } from '@/utils/extractAccentColor'
import { isAdminEmail } from '@/utils/admin'
import { cn } from '@/utils/cn'
import { useMemo, useRef, useState } from 'react'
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
  const user = useAppSelector(selectAuthUser)
  const authToken = useAppSelector(selectAuthToken)
  const isAdmin = isAdminEmail(user.email)
  const [updateSettings] = useUpdateSettingsMutation()
  const { data: remoteWallpapers, isLoading: galleryLoading, isError: galleryError } =
    useGetWallpapersQuery(undefined, { skip: !open })
  const [createWallpaper] = useCreateWallpaperMutation()
  const [deleteWallpaper, { isLoading: deleting }] = useDeleteWallpaperMutation()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [adminMessage, setAdminMessage] = useState('')
  const [activeThemeId, setActiveThemeId] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<WallpaperPreset | null>(null)
  const galleryRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const adminFileInputRef = useRef<HTMLInputElement>(null)

  const wallpapers = useMemo<ThemePreset[]>(() => {
    if (remoteWallpapers && remoteWallpapers.length > 0) return remoteWallpapers
    return THEME_PRESETS
  }, [remoteWallpapers])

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

  const handleAdminAddToGallery = async (file: File | undefined) => {
    if (!file || !authToken || !isAdmin) return
    setBusy(true)
    setError('')
    setAdminMessage('')
    try {
      const name =
        file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() || 'Wallpaper'
      const [fullDataUrl, thumbDataUrl] = await Promise.all([
        compressImageFile(file),
        compressImageFileToThumb(file),
      ])
      const created = await createWallpaper({
        name,
        fullDataUrl,
        thumbDataUrl,
        token: authToken,
      }).unwrap()
      setAdminMessage(`Added “${created.name}” to gallery`)
      setExpanded(true)
    } catch (err) {
      const message =
        err && typeof err === 'object' && 'data' in err
          ? String((err as { data?: { message?: string } }).data?.message || 'Could not add wallpaper')
          : err instanceof Error
            ? err.message
            : 'Could not add wallpaper'
      setError(message)
    } finally {
      setBusy(false)
    }
  }

  const confirmDelete = async () => {
    if (!pendingDelete || !authToken) return
    const slug = pendingDelete.slug || pendingDelete.id
    setError('')
    setAdminMessage('')
    try {
      await deleteWallpaper({ slug, token: authToken }).unwrap()
      setAdminMessage(`Deleted “${pendingDelete.name}”`)
      setPendingDelete(null)
    } catch (err) {
      const message =
        err && typeof err === 'object' && 'data' in err
          ? String(
              (err as { data?: { message?: string } }).data?.message || 'Could not delete wallpaper',
            )
          : err instanceof Error
            ? err.message
            : 'Could not delete wallpaper'
      setError(message)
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

  const canDeleteFromGallery = Boolean(isAdmin && remoteWallpapers && remoteWallpapers.length > 0)

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="glass-panel max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Background</DialogTitle>
            <DialogDescription>
              Pick a starter wallpaper or upload your own.
              {isAdmin ? ' Admin: add/delete gallery images below.' : ''}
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
                <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground">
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
                <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Starter Wallpapers
                </span>
                <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-muted-foreground">
                  {wallpapers.length}
                </span>
                <span className="ml-auto text-muted-foreground">
                  {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </span>
              </button>

              <div
                ref={galleryRef}
                className="overflow-y-auto border-t border-white/8 px-2.5 pb-2.5 transition-[max-height] duration-300"
                style={{ maxHeight: expanded ? EXPANDED_MAX : COLLAPSED_MAX }}
              >
                {galleryLoading && !remoteWallpapers ? (
                  <p className="px-1 py-4 text-center text-xs text-muted-foreground">Loading gallery…</p>
                ) : null}
                {galleryError && (!remoteWallpapers || remoteWallpapers.length === 0) ? (
                  <p className="px-1 pt-2 text-center text-[11px] text-muted-foreground">
                    Using offline presets (API unavailable)
                  </p>
                ) : null}
                <div className="grid grid-cols-2 gap-2 pt-2">
                  {wallpapers.map((theme) => {
                    const selected = activeThemeId === theme.id
                    const remoteItem = theme as WallpaperPreset
                    const showDelete = canDeleteFromGallery && Boolean(remoteItem.slug || remoteItem.id)
                    return (
                      <div key={theme.id} className="relative">
                        <button
                          type="button"
                          disabled={busy}
                          title={theme.name}
                          onClick={() => void applyTheme(theme)}
                          className={cn(
                            'group w-full overflow-hidden rounded-xl border text-left transition',
                            'border-white/12 bg-black/40 hover:border-white/30 hover:brightness-110',
                            selected && 'border-primary ring-2 ring-primary/50',
                            busy && 'opacity-70',
                          )}
                        >
                          <span
                            className="block aspect-[16/10] w-full bg-cover bg-center"
                            style={{ backgroundImage: `url(${theme.thumb})` }}
                          />
                          <span className="block truncate px-2 py-1.5 text-xs font-medium text-muted-foreground">
                            {theme.name}
                          </span>
                        </button>
                        {showDelete ? (
                          <button
                            type="button"
                            title={`Delete ${theme.name}`}
                            disabled={busy || deleting}
                            className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-lg border border-white/20 bg-black/70 text-red-300 transition hover:bg-red-500/30 hover:text-red-100"
                            onClick={(e) => {
                              e.stopPropagation()
                              setPendingDelete(remoteItem)
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                      </div>
                    )
                  })}
                </div>
              </div>

              <div
                className={cn(
                  'grid gap-2 border-t border-white/10 p-2.5',
                  isAdmin ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2',
                )}
              >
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
                {isAdmin ? (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full gap-1.5 border-white/20 bg-transparent text-foreground hover:bg-white/10"
                      disabled={busy || !authToken}
                      onClick={() => adminFileInputRef.current?.click()}
                    >
                      <ImagePlus className="h-3.5 w-3.5" />
                      Add to Gallery
                    </Button>
                    <input
                      ref={adminFileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        void handleAdminAddToGallery(e.target.files?.[0])
                        e.target.value = ''
                      }}
                    />
                  </>
                ) : null}
                <Button
                  type="button"
                  variant="outline"
                  className="w-full border-white/20 bg-transparent text-foreground hover:bg-white/10"
                  onClick={handleMoreWallpapers}
                >
                  More Wallpapers
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/30 px-3 py-2">
              <div>
                <Label htmlFor="accent-auto" className="text-foreground">
                  Accent from image
                </Label>
                <p className="text-xs text-muted-foreground">Auto-pick when you upload or pick a theme</p>
              </div>
              <Switch
                id="accent-auto"
                checked={(settings?.accentMode ?? 'auto') === 'auto'}
                onCheckedChange={(checked) =>
                  void updateSettings({ accentMode: checked ? 'auto' : 'manual' })
                }
              />
            </div>

            {adminMessage ? <p className="text-sm text-emerald-300">{adminMessage}</p> : null}
            {error ? <p className="text-sm text-red-300">{error}</p> : null}
            {!user.isGuest && !isAdmin ? (
              <p className="text-[11px] text-muted-foreground">
                Signed in as {user.email || 'unknown'} — gallery admin tools are hidden.
              </p>
            ) : null}
            {user.isGuest ? (
              <p className="text-[11px] text-muted-foreground">
                Sign in with Google (admin account) in Settings to manage the gallery.
              </p>
            ) : null}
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

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete wallpaper?"
        description={
          pendingDelete
            ? `Remove “${pendingDelete.name}” from the public gallery for everyone?`
            : 'Remove this wallpaper from the public gallery?'
        }
        confirmLabel="Delete"
        loading={deleting}
        onOpenChange={(open) => {
          if (!open && !deleting) setPendingDelete(null)
        }}
        onConfirm={() => void confirmDelete()}
      />
    </>
  )
}
