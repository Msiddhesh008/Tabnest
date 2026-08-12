/** Convert #RRGGBB to "r g b" for Tailwind/CSS color-mix usage. */
export function hexToRgbChannels(hex: string): string {
  const normalized = hex.replace('#', '')
  const full =
    normalized.length === 3
      ? normalized
          .split('')
          .map((c) => c + c)
          .join('')
      : normalized
  const num = Number.parseInt(full, 16)
  const r = (num >> 16) & 255
  const g = (num >> 8) & 255
  const b = num & 255
  return `${r} ${g} ${b}`
}

/** Relative luminance for contrast decisions. */
export function hexLuminance(hex: string): number {
  const [r, g, b] = hexToRgbChannels(hex).split(' ').map(Number)
  const toLinear = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)
}

export interface ClayColorTokens {
  surface: string
  shadow: string
  highlight: string
  text: string
  muted: string
  secondary: string
}

/** Derive claymorphism surface tokens from an accent hex (light or dark). */
export function buildClayColorTokens(accentHex: string, isDark: boolean): ClayColorTokens {
  const accent = accentHex.startsWith('#') ? accentHex : `#${accentHex}`
  if (isDark) {
    return {
      surface: `color-mix(in oklab, ${accent} 24%, #2a3038)`,
      shadow: `color-mix(in oklab, ${accent} 28%, rgb(0 0 0 / 0.55))`,
      highlight: 'rgb(255 255 255 / 0.12)',
      text: '#e8ecf4',
      muted: 'rgb(232 236 244 / 0.58)',
      secondary: `color-mix(in oklab, ${accent} 18%, #3a4150)`,
    }
  }
  return {
    surface: `color-mix(in oklab, ${accent} 16%, #e6ebf2)`,
    shadow: `color-mix(in oklab, ${accent} 32%, rgb(90 110 150 / 0.34))`,
    highlight: 'rgb(255 255 255 / 0.78)',
    text: '#2a3344',
    muted: 'rgb(42 51 68 / 0.62)',
    secondary: `color-mix(in oklab, ${accent} 12%, #d0d8e6)`,
  }
}

export interface BrutalColorTokens {
  surface: string
  ink: string
  shadow: string
  muted: string
  secondary: string
}

/** Derive neo-brutalism surface tokens from an accent hex (light or dark). */
export function buildBrutalColorTokens(accentHex: string, isDark: boolean): BrutalColorTokens {
  const accent = accentHex.startsWith('#') ? accentHex : `#${accentHex}`
  if (isDark) {
    return {
      surface: `color-mix(in oklab, ${accent} 20%, #1c1c1c)`,
      ink: '#f5f5f0',
      shadow: '#f5f5f0',
      muted: 'rgb(245 245 240 / 0.62)',
      secondary: `color-mix(in oklab, ${accent} 28%, #2a2a2a)`,
    }
  }
  return {
    surface: `color-mix(in oklab, ${accent} 14%, #f4f1ea)`,
    ink: '#111111',
    shadow: '#111111',
    muted: 'rgb(17 17 17 / 0.62)',
    secondary: `color-mix(in oklab, ${accent} 22%, #ffffff)`,
  }
}
