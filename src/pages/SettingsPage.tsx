import { PageHeader } from '@/components/PageHeader'
import { GlassPanel } from '@/components/boards/GlassPanel'
import { BackgroundPickerDialog } from '@/components/boards/BackgroundPickerDialog'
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
import type { AccentMode, ThemeMode } from '@/types'
import { useState } from 'react'

const ACCENTS = ['#B91C1C', '#0F766E', '#0369A1', '#B45309', '#7C3AED', '#15803D']

export default function SettingsPage() {
  const dispatch = useAppDispatch()
  const user = useAppSelector(selectAuthUser)
  const { data: settings, isLoading } = useGetSettingsQuery()
  const [updateSettings, { isLoading: saving }] = useUpdateSettingsMutation()
  const { backgroundImage, setBackgroundImage } = useThemeSync()
  const [bgOpen, setBgOpen] = useState(false)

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
              {ACCENTS.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Accent ${color}`}
                  className="h-8 w-8 rounded-full border-2"
                  style={{
                    backgroundColor: color,
                    borderColor: settings.accentColor === color ? 'white' : 'transparent',
                  }}
                  onClick={() =>
                    void updateSettings({ accentColor: color, accentMode: 'manual' })
                  }
                  disabled={saving}
                />
              ))}
            </div>
          </div>
        </GlassPanel>

        <GlassPanel className="p-5">
          <h2 className="text-base font-semibold">Appearance</h2>
          <div className="mt-4 max-w-sm space-y-2">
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
      </div>

      <BackgroundPickerDialog
        open={bgOpen}
        settings={settings}
        backgroundImage={backgroundImage}
        onOpenChange={setBgOpen}
        onBackgroundChange={setBackgroundImage}
      />
    </div>
  )
}
