import { useEffect, useMemo, useState } from 'react'
import { useGetSettingsQuery } from '@/features/settings/settingsApi'
import { StorageService } from '@/services/storage/storage.service'
import { hexLuminance, hexToRgbChannels } from '@/utils/color'
import { applyAccentFavicon } from '@/utils/favicon'

/** Applies theme class, accent tokens, and loads background image. */
export function useThemeSync() {
  const { data: settings } = useGetSettingsQuery()
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null)

  const resolvedTheme = useMemo(() => {
    const mode = settings?.theme ?? 'dark'
    if (mode === 'system') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    }
    return mode
  }, [settings?.theme])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', resolvedTheme === 'dark')
    root.classList.toggle('neumorph', (settings?.uiStyle ?? 'glass') === 'neumorph')

    const accent = settings?.accentColor ?? '#B91C1C'
    const channels = hexToRgbChannels(accent)
    root.style.setProperty('--accent-user', accent)
    root.style.setProperty('--accent-user-rgb', channels)
    root.style.setProperty('--primary', `rgb(${channels})`)
    root.style.setProperty(
      '--primary-foreground',
      hexLuminance(accent) > 0.55 ? '#111111' : '#ffffff',
    )
    root.style.setProperty('--ring', `rgb(${channels})`)
    root.style.setProperty('--glass-tint', `rgb(${channels} / 0.28)`)
    applyAccentFavicon(accent)
  }, [resolvedTheme, settings?.accentColor, settings?.uiStyle])

  useEffect(() => {
    if (settings?.theme !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = () => {
      document.documentElement.classList.toggle('dark', mq.matches)
    }
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [settings?.theme])

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!settings?.hasBackgroundImage) {
        if (!cancelled) setBackgroundImage(null)
        return
      }
      const image = await StorageService.getBackgroundImage()
      if (!cancelled) setBackgroundImage(image)
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [settings?.hasBackgroundImage, settings?.accentColor])

  return { settings, resolvedTheme, backgroundImage, setBackgroundImage }
}
