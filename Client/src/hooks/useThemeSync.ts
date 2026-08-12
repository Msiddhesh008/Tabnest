import { useEffect, useMemo, useState } from 'react'
import { useGetSettingsQuery } from '@/features/settings/settingsApi'
import { StorageService } from '@/services/storage/storage.service'
import {
  buildBrutalColorTokens,
  buildClayColorTokens,
  hexLuminance,
  hexToRgbChannels,
} from '@/utils/color'
import { applyAccentFavicon } from '@/utils/favicon'

const CLAY_INLINE_VARS = [
  '--clay-surface',
  '--clay-shadow',
  '--clay-highlight',
  '--clay-text',
  '--clay-muted',
  '--clay-secondary',
] as const

const BRUTAL_INLINE_VARS = [
  '--brutal-surface',
  '--brutal-ink',
  '--brutal-shadow',
  '--brutal-muted',
  '--brutal-secondary',
] as const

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
    const uiStyle = settings?.uiStyle ?? 'glass'
    root.classList.toggle('neumorph', uiStyle === 'neumorph')
    root.classList.toggle('clay', uiStyle === 'clay')
    root.classList.toggle('brutal', uiStyle === 'brutal')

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

    if (uiStyle === 'clay') {
      const clay = buildClayColorTokens(accent, resolvedTheme === 'dark')
      root.style.setProperty('--clay-surface', clay.surface)
      root.style.setProperty('--clay-shadow', clay.shadow)
      root.style.setProperty('--clay-highlight', clay.highlight)
      root.style.setProperty('--clay-text', clay.text)
      root.style.setProperty('--clay-muted', clay.muted)
      root.style.setProperty('--clay-secondary', clay.secondary)
    } else {
      for (const key of CLAY_INLINE_VARS) {
        root.style.removeProperty(key)
      }
    }

    if (uiStyle === 'brutal') {
      const brutal = buildBrutalColorTokens(accent, resolvedTheme === 'dark')
      root.style.setProperty('--brutal-surface', brutal.surface)
      root.style.setProperty('--brutal-ink', brutal.ink)
      root.style.setProperty('--brutal-shadow', brutal.shadow)
      root.style.setProperty('--brutal-muted', brutal.muted)
      root.style.setProperty('--brutal-secondary', brutal.secondary)
    } else {
      for (const key of BRUTAL_INLINE_VARS) {
        root.style.removeProperty(key)
      }
    }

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
    load().catch(console.error)
    return () => {
      cancelled = true
    }
  }, [settings?.hasBackgroundImage, settings?.accentColor])

  return { settings, resolvedTheme, backgroundImage, setBackgroundImage }
}
