import { useRef, useState } from 'react'
import { Download, Upload } from 'lucide-react'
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
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { selectAuthUser } from '@/features/auth/selectors'
import { setGuestName } from '@/features/auth/slice'
import { useThemeSync } from '@/hooks/useThemeSync'
import { StorageService } from '@/services/storage/storage.service'
import { hexLuminance } from '@/utils/color'
import type { AccentMode, BoardLayoutMode, DockSize, TabViewMode, ThemeMode } from '@/types'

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
  const { data: settings, isLoading } = useGetSettingsQuery()
  const [updateSettings, { isLoading: saving }] = useUpdateSettingsMutation()
  const { backgroundImage, setBackgroundImage } = useThemeSync()
  const [bgOpen, setBgOpen] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [importing, setImporting] = useState(false)
  const [pendingImport, setPendingImport] = useState<unknown | null>(null)
  const [backupError, setBackupError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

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

  if (isLoading || !settings) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-48 bg-white/10" />
        <Skeleton className="h-56 w-full bg-white/10" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl text-white">
      <PageHeader
        title="Settings"
        description="Background, accent, and profile for your New Tab nest."
      />

      <div className="grid gap-4">
        <GlassPanel className="p-5">
          <h2 className="text-base font-semibold">Background & accent</h2>
          <p className="mt-1 text-sm text-white/60">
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
                <SelectTrigger className="border-white/15 bg-black/35 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="glass-panel border-white/15 text-white">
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
                <SelectTrigger className="border-white/15 bg-black/35 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="glass-panel border-white/15 text-white">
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
                <SelectTrigger className="border-white/15 bg-black/35 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="glass-panel border-white/15 text-white">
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
                <SelectTrigger className="border-white/15 bg-black/35 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="glass-panel border-white/15 text-white">
                  <SelectItem value="kanban">Kanban</SelectItem>
                  <SelectItem value="folder">Folder</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </GlassPanel>

        <GlassPanel className="p-5">
          <h2 className="text-base font-semibold">Profile</h2>
          <div className="mt-4 max-w-md space-y-2">
            <Label htmlFor="guest-name">Display name</Label>
            <Input
              id="guest-name"
              className="border-white/15 bg-black/35"
              value={user.name}
              onChange={(e) => dispatch(setGuestName(e.target.value))}
            />
          </div>
        </GlassPanel>

        <GlassPanel className="p-5">
          <h2 className="text-base font-semibold">Backup & migrate</h2>
          <p className="mt-1 text-sm text-white/60">
            Export all pages, boards, links, todos, notes, settings, and background to a JSON
            file. Import it on another PC after loading the extension.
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
          {backupError ? (
            <p className="mt-3 text-sm text-red-300">{backupError}</p>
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
    </div>
  )
}
