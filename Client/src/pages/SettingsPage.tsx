import { useRef, useState } from 'react'
import {
  CloudDownload,
  CloudUpload,
  Download,
  HardDrive,
  ImagePlus,
  Trash2,
  Upload,
} from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { GlassPanel } from '@/components/boards/GlassPanel'
import { BackgroundPickerDialog } from '@/components/boards/BackgroundPickerDialog'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useGetSettingsQuery, useUpdateSettingsMutation } from '@/features/settings/settingsApi'
import { useCreateWallpaperMutation, useDeleteWallpaperMutation, useGetWallpapersQuery } from '@/features/wallpapers/wallpaperApi'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import {
  selectAuthError,
  selectAuthStatus,
  selectAuthToken,
  selectAuthUser,
} from '@/features/auth/selectors'
import {
  clearAuth,
  setAuthError,
  setAuthLoading,
  setAuthSession,
  setGuestName,
} from '@/features/auth/slice'
import { useThemeSync } from '@/hooks/useThemeSync'
import { StorageService } from '@/services/storage/storage.service'
import {
  backupToDrive,
  getDriveBackupMeta,
  restoreFromDrive,
} from '@/services/driveBackup'
import { pullCloudToLocal, pushLocalToCloud } from '@/services/cloudSync'
import { signInWithGoogle, signOutLocal, hasChromeIdentity } from '@/services/googleAuth'
import { isAdminEmail } from '@/utils/admin'
import { compressImageFile, compressImageFileToThumb } from '@/utils/image'
import { hexLuminance } from '@/utils/color'
import {
  formatSyncTime,
  getLastSyncMeta,
  syncKindLabel,
  type LastSyncMeta,
} from '@/utils/syncMeta'
import type {
  AccentMode,
  BoardLayoutMode,
  ClockFormat,
  DockSize,
  PetSize,
  PetType,
  TabViewMode,
  ThemeMode,
  TodoViewMode,
  UiStyle,
} from '@/types'

const ACCENTS = [
  '#FFFFFF',
  '#B91C1C',
  '#0F766E',
  '#0369A1',
  '#B45309',
  '#7C3AED',
  '#15803D',
]

function accentSwatchBorder(color: string, selected: boolean): string {
  if (selected) return 'white'
  if (hexLuminance(color) > 0.55) return 'rgb(255 255 255 / 0.35)'
  return 'transparent'
}

export default function SettingsPage() {
  const dispatch = useAppDispatch()
  const user = useAppSelector(selectAuthUser)
  const authStatus = useAppSelector(selectAuthStatus)
  const authError = useAppSelector(selectAuthError)
  const authToken = useAppSelector(selectAuthToken)
  const { data: settings, isLoading } = useGetSettingsQuery()
  const [updateSettings, { isLoading: saving }] = useUpdateSettingsMutation()
  const { backgroundImage, setBackgroundImage } = useThemeSync()
  const [bgOpen, setBgOpen] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [importing, setImporting] = useState(false)
  const [pendingImport, setPendingImport] = useState<unknown | null>(null)
  const [backupError, setBackupError] = useState<string | null>(null)
  const [driveBackingUp, setDriveBackingUp] = useState(false)
  const [driveRestoring, setDriveRestoring] = useState(false)
  const [pendingDriveRestore, setPendingDriveRestore] = useState(false)
  const [driveMessage, setDriveMessage] = useState<string | null>(null)
  const [driveMeta, setDriveMeta] = useState(() => getDriveBackupMeta())
  const [syncing, setSyncing] = useState(false)
  const [restoring, setRestoring] = useState(false)
  const [pendingRestore, setPendingRestore] = useState(false)
  const [syncMessage, setSyncMessage] = useState<string | null>(null)
  const [syncError, setSyncError] = useState<string | null>(null)
  const [lastSyncMeta, setLastSyncMetaState] = useState<LastSyncMeta | null>(() => getLastSyncMeta())
  const [wallpaperName, setWallpaperName] = useState('')
  const [wallpaperBusy, setWallpaperBusy] = useState(false)
  const [wallpaperMessage, setWallpaperMessage] = useState<string | null>(null)
  const [wallpaperError, setWallpaperError] = useState<string | null>(null)
  const [pendingDeleteSlug, setPendingDeleteSlug] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const wallpaperInputRef = useRef<HTMLInputElement>(null)
  const [createWallpaper] = useCreateWallpaperMutation()
  const [deleteWallpaper, { isLoading: deletingWallpaper }] = useDeleteWallpaperMutation()
  const { data: adminWallpapers = [], isLoading: adminWallpapersLoading } = useGetWallpapersQuery(
    undefined,
    { skip: !isAdminEmail(user.email) },
  )
  const isAdmin = isAdminEmail(user.email)

  const downloadBackup = async () => {
    setBackupError(null)
    setExporting(true)
    try {
      const backup = await StorageService.exportAll()
      const blob = new Blob([JSON.stringify(backup, null, 2)], {
        type: 'application/json',
      })
      const url = URL.createObjectURL(blob)
      const stamp = new Date().toISOString().slice(0, 10)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `tabnest-backup-${stamp}.json`
      anchor.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      setBackupError(error instanceof Error ? error.message : 'Export failed')
    } finally {
      setExporting(false)
    }
  }

  const onPickImportFile = async (file: File | null) => {
    if (!file) return
    setBackupError(null)
    try {
      const text = await file.text()
      const parsed: unknown = JSON.parse(text)
      setPendingImport(parsed)
    } catch {
      setBackupError('Could not read that file. Choose a Tabnest backup JSON.')
    }
  }

  const confirmImport = async () => {
    if (!pendingImport) return
    setImporting(true)
    setBackupError(null)
    try {
      await StorageService.importAll(pendingImport)
      setPendingImport(null)
      window.location.reload()
    } catch (error) {
      setBackupError(error instanceof Error ? error.message : 'Import failed')
      setImporting(false)
    }
  }

  const onBackupToDrive = async () => {
    setBackupError(null)
    setDriveMessage(null)
    setDriveBackingUp(true)
    try {
      const meta = await backupToDrive()
      setDriveMeta(meta)
      setDriveMessage('Saved to Google Drive as tabnest-backup.json')
    } catch (error) {
      setBackupError(error instanceof Error ? error.message : 'Drive backup failed')
    } finally {
      setDriveBackingUp(false)
    }
  }

  const confirmRestoreFromDrive = async () => {
    setDriveRestoring(true)
    setBackupError(null)
    setDriveMessage(null)
    try {
      await restoreFromDrive()
      setDriveMeta(getDriveBackupMeta())
      setPendingDriveRestore(false)
      window.location.reload()
    } catch (error) {
      setBackupError(error instanceof Error ? error.message : 'Drive restore failed')
      setDriveRestoring(false)
      setPendingDriveRestore(false)
    }
  }

  const authBusy = authStatus === 'loading'

  const onGoogleSignIn = async () => {
    dispatch(setAuthLoading())
    try {
      const session = await signInWithGoogle()
      dispatch(setAuthSession(session))
    } catch (error) {
      dispatch(setAuthError(error instanceof Error ? error.message : 'Google sign-in failed'))
    }
  }

  const onSignOut = () => {
    signOutLocal()
    dispatch(clearAuth())
  }

  const onSyncToCloud = async () => {
    if (!authToken || user.isGuest) {
      setSyncError('Sign in with Google to sync.')
      return
    }
    setSyncing(true)
    setSyncError(null)
    setSyncMessage(null)
    try {
      const result = await pushLocalToCloud(authToken)
      setLastSyncMetaState(getLastSyncMeta())
      setSyncMessage(
        `Synced ${result.counts.pages} pages, ${result.counts.groups} boards, ${result.counts.bookmarks} items, ${result.counts.todos} todos, ${result.counts.notes} notes, ${result.counts.calendarEvents} events.`,
      )
    } catch (error) {
      setSyncError(error instanceof Error ? error.message : 'Sync failed')
    } finally {
      setSyncing(false)
    }
  }

  const confirmRestoreFromCloud = async () => {
    if (!authToken || user.isGuest) {
      setSyncError('Sign in with Google to restore.')
      setPendingRestore(false)
      return
    }
    setRestoring(true)
    setSyncError(null)
    setSyncMessage(null)
    try {
      await pullCloudToLocal(authToken)
      setLastSyncMetaState(getLastSyncMeta())
      setPendingRestore(false)
      window.location.reload()
    } catch (error) {
      setSyncError(error instanceof Error ? error.message : 'Restore failed')
      setRestoring(false)
    }
  }

  const onAddWallpaperFile = async (file: File | null) => {
    if (!file || !authToken) return
    setWallpaperBusy(true)
    setWallpaperError(null)
    setWallpaperMessage(null)
    try {
      const name =
        wallpaperName.trim() ||
        file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() ||
        'Wallpaper'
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
      setWallpaperMessage(`Added “${created.name}” to the gallery.`)
      setWallpaperName('')
    } catch (error) {
      const message =
        error && typeof error === 'object' && 'data' in error
          ? String((error as { data?: { message?: string } }).data?.message || 'Failed to add wallpaper')
          : error instanceof Error
            ? error.message
            : 'Failed to add wallpaper'
      setWallpaperError(message)
    } finally {
      setWallpaperBusy(false)
    }
  }

  const confirmDeleteWallpaper = async () => {
    if (!pendingDeleteSlug || !authToken) return
    setWallpaperError(null)
    setWallpaperMessage(null)
    try {
      await deleteWallpaper({ slug: pendingDeleteSlug, token: authToken }).unwrap()
      setWallpaperMessage('Wallpaper deleted from the gallery.')
      setPendingDeleteSlug(null)
    } catch (error) {
      const message =
        error && typeof error === 'object' && 'data' in error
          ? String(
              (error as { data?: { message?: string } }).data?.message || 'Failed to delete wallpaper',
            )
          : error instanceof Error
            ? error.message
            : 'Failed to delete wallpaper'
      setWallpaperError(message)
    }
  }

  if (isLoading || !settings) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-48 bg-white/10" />
        <Skeleton className="h-56 w-full bg-white/10" />
      </div>
    )
  }

  return (
    <div className="neu-page mx-auto max-w-3xl">
      <PageHeader
        title="Settings"
        description="Background, accent, and profile for your New Tab nest."
      />

      <div className="grid gap-4">
        <GlassPanel className="p-5">
          <h2 className="text-base font-semibold">Background & accent</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Upload a photo and optionally sync the accent color from it.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button onClick={() => setBgOpen(true)}>Manage background</Button>
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/30 px-3 py-2">
              <div>
                <Label htmlFor="accent-mode">Accent from image</Label>
              </div>
              <Switch
                id="accent-mode"
                checked={settings.accentMode === 'auto'}
                onCheckedChange={(checked) =>
                  void updateSettings({ accentMode: (checked ? 'auto' : 'manual') as AccentMode })
                }
              />
            </div>
          </div>
          <div className="mt-4 space-y-2">
            <Label>Accent color</Label>
            <p className="text-xs text-muted-foreground">
              Also tints Claymorphism and Neo-brutalism surfaces when those UI styles are selected.
            </p>
            <div className="flex flex-wrap gap-2">
              {(ACCENTS.includes(settings.accentColor)
                ? ACCENTS
                : [settings.accentColor, ...ACCENTS]
              ).map((color) => {
                const selected = settings.accentColor === color
                return (
                  <button
                    key={color}
                    type="button"
                    aria-label={`Accent ${color}`}
                    className="h-8 w-8 rounded-full border-2"
                    style={{
                      backgroundColor: color,
                      borderColor: accentSwatchBorder(color, selected),
                    }}
                    onClick={() =>
                      void updateSettings({ accentColor: color, accentMode: 'manual' })
                    }
                    disabled={saving}
                  />
                )
              })}
            </div>
          </div>
        </GlassPanel>

        <GlassPanel className="p-5">
          <h2 className="text-base font-semibold">Appearance</h2>
          <div className="mt-4 grid max-w-lg gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Theme</Label>
              <Select
                value={settings.theme}
                onValueChange={(value) => void updateSettings({ theme: value as ThemeMode })}
              >
                <SelectTrigger className="glass-panel">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="glass-panel">
                  <SelectItem value="dark">Dark</SelectItem>
                  <SelectItem value="light">Light</SelectItem>
                  <SelectItem value="system">System</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Tab view</Label>
              <Select
                value={settings.tabView ?? 'default'}
                onValueChange={(value) =>
                  void updateSettings({ tabView: value as TabViewMode })
                }
              >
                <SelectTrigger className="glass-panel">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="glass-panel">
                  <SelectItem value="default">Default</SelectItem>
                  <SelectItem value="dock">Dock</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Dock size</Label>
              <Select
                value={settings.dockSize ?? 'medium'}
                onValueChange={(value) =>
                  void updateSettings({ dockSize: value as DockSize })
                }
              >
                <SelectTrigger className="glass-panel">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="glass-panel">
                  <SelectItem value="small">Small</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="large">Large</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Board layout</Label>
              <Select
                value={settings.boardLayout ?? 'kanban'}
                onValueChange={(value) =>
                  void updateSettings({ boardLayout: value as BoardLayoutMode })
                }
              >
                <SelectTrigger className="glass-panel">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="glass-panel">
                  <SelectItem value="kanban">Kanban</SelectItem>
                  <SelectItem value="folder">Folder</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Todos view</Label>
              <Select
                value={settings.todoView ?? 'list'}
                onValueChange={(value) =>
                  void updateSettings({ todoView: value as TodoViewMode })
                }
              >
                <SelectTrigger className="glass-panel">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="glass-panel">
                  <SelectItem value="list">Simple list</SelectItem>
                  <SelectItem value="matrix">Eisenhower matrix</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="mt-4 space-y-2 sm:max-w-lg">
            <Label>UI style</Label>
            <Select
              value={settings.uiStyle ?? 'glass'}
              onValueChange={(value) => void updateSettings({ uiStyle: value as UiStyle })}
              disabled={saving}
            >
              <SelectTrigger className="glass-panel">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="glass-panel">
                <SelectItem value="glass">Glass</SelectItem>
                <SelectItem value="neumorph">Neumorphism</SelectItem>
                <SelectItem value="clay">Claymorphism</SelectItem>
                <SelectItem value="brutal">Neo-brutalism</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Glass is frosted. Neumorph is soft emboss. Clay is pastel clay. Neo-brutalism uses hard
              borders and offset shadows — Accent color tints clay and brutal surfaces.
            </p>
          </div>
          <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-black/30 px-3 py-3 sm:max-w-lg">
            <div>
              <Label htmlFor="show-clock">Show clock</Label>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Large digital clock on the New Tab home.
              </p>
            </div>
            <Switch
              id="show-clock"
              checked={settings.showClock !== false}
              onCheckedChange={(checked) => void updateSettings({ showClock: checked })}
              disabled={saving}
            />
          </div>
          {settings.showClock !== false ? (
            <div className="mt-4 space-y-2 sm:max-w-lg">
              <Label>Clock format</Label>
              <Select
                value={settings.clockFormat ?? '12h'}
                onValueChange={(value) =>
                  void updateSettings({ clockFormat: value as ClockFormat })
                }
              >
                <SelectTrigger className="glass-panel">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="glass-panel">
                  <SelectItem value="12h">12-hour</SelectItem>
                  <SelectItem value="24h">24-hour</SelectItem>
                </SelectContent>
              </Select>
            </div>
          ) : null}
          <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-black/30 px-3 py-3 sm:max-w-lg">
            <div>
              <Label htmlFor="show-pet">Virtual pets</Label>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Walk along the bottom of your New Tab (VS Code Pets–style).
              </p>
            </div>
            <Switch
              id="show-pet"
              checked={settings.showPet === true}
              onCheckedChange={(checked) => void updateSettings({ showPet: checked })}
              disabled={saving}
            />
          </div>
          {settings.showPet === true ? (
            <div className="mt-4 grid max-w-lg gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Pet type</Label>
                <Select
                  value={settings.petType ?? 'cat'}
                  onValueChange={(value) => void updateSettings({ petType: value as PetType })}
                  disabled={saving}
                >
                  <SelectTrigger className="glass-panel">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="glass-panel">
                    <SelectItem value="cat">Cat</SelectItem>
                    <SelectItem value="dog">Dog</SelectItem>
                    <SelectItem value="duck">Duck</SelectItem>
                    <SelectItem value="bug">Bug</SelectItem>
                    <SelectItem value="crab">Crab</SelectItem>
                    <SelectItem value="penguin">Penguin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Pet size</Label>
                <Select
                  value={settings.petSize ?? 'medium'}
                  onValueChange={(value) => void updateSettings({ petSize: value as PetSize })}
                  disabled={saving}
                >
                  <SelectTrigger className="glass-panel">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="glass-panel">
                    <SelectItem value="small">Small</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          ) : null}
          <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-black/30 px-3 py-3 sm:max-w-lg">
            <div>
              <Label htmlFor="show-greeting">Show greeting</Label>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Good morning / afternoon / evening above the clock.
              </p>
            </div>
            <Switch
              id="show-greeting"
              checked={settings.showGreeting !== false}
              onCheckedChange={(checked) => void updateSettings({ showGreeting: checked })}
              disabled={saving}
            />
          </div>
        </GlassPanel>

        <GlassPanel className="p-5">
          <h2 className="text-base font-semibold">Profile</h2>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            {user.picture ? (
              <img
                src={user.picture}
                alt=""
                className="h-12 w-12 rounded-full border border-white/20 object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-sm font-semibold">
                {user.name.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {user.isGuest
                  ? 'Local guest mode'
                  : user.email || 'Signed in'}
              </p>
            </div>
            {user.isGuest ? (
              <Button
                className="bg-white text-black hover:bg-white/90"
                disabled={authBusy}
                onClick={() => void onGoogleSignIn()}
              >
                {authBusy ? 'Signing in…' : 'Sign in with Google'}
              </Button>
            ) : (
              <Button
                variant="outline"
                className="border-white/20 bg-black/30 text-white hover:bg-black/45"
                onClick={onSignOut}
              >
                Sign out
              </Button>
            )}
          </div>
          {authError ? (
            <p className="mt-3 text-sm text-red-300 whitespace-pre-wrap">{authError}</p>
          ) : null}
          {user.isGuest && !hasChromeIdentity() ? (
            <p className="mt-2 text-xs text-muted-foreground">
              Works in the Chrome extension and on the website (Google popup).
            </p>
          ) : null}
          {user.isGuest ? (
            <div className="mt-4 max-w-md space-y-2">
              <Label htmlFor="guest-name">Display name</Label>
              <Input
                id="guest-name"
                className="border-white/15 bg-black/35"
                value={user.name}
                onChange={(e) => dispatch(setGuestName(e.target.value))}
              />
            </div>
          ) : null}
        </GlassPanel>

        {isAdmin ? (
          <GlassPanel className="p-5">
            <h2 className="text-base font-semibold">Wallpapers</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Add or remove images in the public gallery. Everyone sees them in the background
              picker.
            </p>
            <div className="mt-4 max-w-md space-y-2">
              <Label htmlFor="wallpaper-name">Name (optional)</Label>
              <Input
                id="wallpaper-name"
                className="border-white/15 bg-black/35"
                placeholder="e.g. Deep Space"
                value={wallpaperName}
                onChange={(e) => setWallpaperName(e.target.value)}
                disabled={wallpaperBusy}
              />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button
                onClick={() => wallpaperInputRef.current?.click()}
                disabled={wallpaperBusy || !authToken}
              >
                <ImagePlus className="h-4 w-4" />
                {wallpaperBusy ? 'Uploading…' : 'Add Wallpaper'}
              </Button>
              <input
                ref={wallpaperInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null
                  void onAddWallpaperFile(file)
                  e.target.value = ''
                }}
              />
            </div>

            <div className="mt-5 space-y-2">
              <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Gallery ({adminWallpapers.length})
              </p>
              {adminWallpapersLoading ? (
                <p className="text-xs text-muted-foreground">Loading…</p>
              ) : adminWallpapers.length === 0 ? (
                <p className="text-xs text-muted-foreground">No wallpapers yet.</p>
              ) : (
                <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                  {adminWallpapers.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/30 p-2"
                    >
                      <span
                        className="h-12 w-20 shrink-0 rounded-lg bg-cover bg-center"
                        style={{ backgroundImage: `url(${item.thumb})` }}
                      />
                      <p className="min-w-0 flex-1 truncate text-sm text-foreground">{item.name}</p>
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        className="shrink-0 border-white/20 bg-transparent text-red-300 hover:bg-red-500/20 hover:text-red-200"
                        title={`Delete ${item.name}`}
                        disabled={wallpaperBusy || deletingWallpaper || !authToken}
                        onClick={() => setPendingDeleteSlug(item.slug || item.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {wallpaperMessage ? (
              <p className="mt-3 text-sm text-emerald-300">{wallpaperMessage}</p>
            ) : null}
            {wallpaperError ? <p className="mt-3 text-sm text-red-300">{wallpaperError}</p> : null}
          </GlassPanel>
        ) : null}

        <GlassPanel className="p-5">
          <h2 className="text-base font-semibold">Cloud sync</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Keep using Tabnest locally. Sync uploads this device’s data to your account; Restore
            replaces local data with the cloud copy. Requires Google Sign-In.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button
              onClick={() => void onSyncToCloud()}
              disabled={user.isGuest || syncing || restoring}
            >
              <CloudUpload className="h-4 w-4" />
              {syncing ? 'Syncing…' : 'Sync to cloud'}
            </Button>
            <Button
              variant="outline"
              className="border-white/20 bg-black/30 text-white hover:bg-black/45"
              onClick={() => setPendingRestore(true)}
              disabled={user.isGuest || syncing || restoring}
            >
              <CloudDownload className="h-4 w-4" />
              Restore from cloud
            </Button>
          </div>
          {user.isGuest ? (
            <p className="mt-3 text-sm text-muted-foreground">Sign in above to enable cloud sync.</p>
          ) : null}
          {lastSyncMeta ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Last sync: {formatSyncTime(lastSyncMeta.at)} ({syncKindLabel(lastSyncMeta.kind)})
            </p>
          ) : null}
          {syncMessage ? <p className="mt-3 text-sm text-emerald-300">{syncMessage}</p> : null}
          {syncError ? <p className="mt-3 text-sm text-red-300">{syncError}</p> : null}
        </GlassPanel>

        <GlassPanel className="p-5">
          <h2 className="text-base font-semibold">Backup & migrate</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Export all pages, boards, links, todos, notes, settings, and background to a JSON
            file. Import it on another PC after loading the extension. Drive backup talks to
            Google directly — no Tabnest server required.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button onClick={() => void downloadBackup()} disabled={exporting}>
              <Download className="h-4 w-4" />
              {exporting ? 'Exporting…' : 'Export'}
            </Button>
            <Button
              variant="outline"
              className="border-white/20 bg-black/30 text-white hover:bg-black/45"
              onClick={() => fileInputRef.current?.click()}
              disabled={importing}
            >
              <Upload className="h-4 w-4" />
              Import
            </Button>
            <Button
              variant="outline"
              className="border-white/20 bg-black/30 text-white hover:bg-black/45"
              onClick={() => void onBackupToDrive()}
              disabled={driveBackingUp || driveRestoring}
            >
              <HardDrive className="h-4 w-4" />
              {driveBackingUp ? 'Backing up…' : 'Backup to Drive'}
            </Button>
            <Button
              variant="outline"
              className="border-white/20 bg-black/30 text-white hover:bg-black/45"
              onClick={() => setPendingDriveRestore(true)}
              disabled={driveBackingUp || driveRestoring}
            >
              <HardDrive className="h-4 w-4" />
              Restore from Drive
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null
                void onPickImportFile(file)
                e.target.value = ''
              }}
            />
          </div>
          {driveMeta ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Last Drive backup: {formatSyncTime(driveMeta.at)}
            </p>
          ) : null}
          {driveMessage ? <p className="mt-3 text-sm text-emerald-300">{driveMessage}</p> : null}
          {backupError ? (
            <p className="mt-3 text-sm text-red-300 whitespace-pre-wrap">{backupError}</p>
          ) : null}
        </GlassPanel>
      </div>

      <BackgroundPickerDialog
        open={bgOpen}
        settings={settings}
        backgroundImage={backgroundImage}
        onOpenChange={setBgOpen}
        onBackgroundChange={setBackgroundImage}
      />

      <ConfirmDialog
        open={pendingImport !== null}
        title="Replace all Tabnest data?"
        description="Importing will overwrite pages, boards, todos, notes, settings, and background on this device."
        confirmLabel="Import"
        loading={importing}
        onOpenChange={(open) => {
          if (!open && !importing) setPendingImport(null)
        }}
        onConfirm={() => void confirmImport()}
      />

      <ConfirmDialog
        open={pendingDriveRestore}
        title="Restore from Google Drive?"
        description="This replaces all local pages, boards, todos, notes, settings, and background with tabnest-backup.json from your Drive."
        confirmLabel="Restore"
        loading={driveRestoring}
        onOpenChange={(open) => {
          if (!open && !driveRestoring) setPendingDriveRestore(false)
        }}
        onConfirm={() => void confirmRestoreFromDrive()}
      />

      <ConfirmDialog
        open={pendingRestore}
        title="Restore from cloud?"
        description="This replaces all local pages, boards, todos, notes, settings, and background with your cloud backup."
        confirmLabel="Restore"
        loading={restoring}
        onOpenChange={(open) => {
          if (!open && !restoring) setPendingRestore(false)
        }}
        onConfirm={() => void confirmRestoreFromCloud()}
      />

      <ConfirmDialog
        open={pendingDeleteSlug !== null}
        title="Delete wallpaper?"
        description="This removes the image from the public gallery for everyone. Files on the server will be deleted."
        confirmLabel="Delete"
        loading={deletingWallpaper}
        onOpenChange={(open) => {
          if (!open && !deletingWallpaper) setPendingDeleteSlug(null)
        }}
        onConfirm={() => void confirmDeleteWallpaper()}
      />
    </div>
  )
}
