import { hexLuminance } from '@/utils/color'

/** Shared swatch palette for board / folder accent colors. */
export const BOARD_COLORS = [
  '#FFFFFF',
  '#0F766E',
  '#B91C1C',
  '#0369A1',
  '#B45309',
  '#7C3AED',
  '#15803D',
] as const

export type BoardColor = (typeof BOARD_COLORS)[number]

/** Frosted neutral (matches dock icon faces) — create default. */
export const DEFAULT_BOARD_COLOR: BoardColor = BOARD_COLORS[0]

function colorsEqual(a: string, b: string): boolean {
  return a.toUpperCase() === b.toUpperCase()
}

/** Presets plus any live colors (theme accent / current folder) not already listed. */
export function folderColorSwatches(
  ...extras: Array<string | null | undefined>
): string[] {
  const list: string[] = [...BOARD_COLORS]
  for (const color of extras) {
    if (!color) continue
    if (!list.some((c) => colorsEqual(c, color))) {
      list.unshift(color)
    }
  }
  return list
}

export function isFolderColorSelected(
  swatch: string,
  current: string | null | undefined,
): boolean {
  if (!current) return colorsEqual(swatch, DEFAULT_BOARD_COLOR)
  return colorsEqual(swatch, current)
}

/** Border for folder/board color swatches; keeps white visible when unselected. */
export function folderSwatchBorder(
  color: string,
  selected: boolean,
  options?: { selectedBorder?: string; surface?: 'dark' | 'light' },
): string {
  if (selected) return options?.selectedBorder ?? 'white'
  if (hexLuminance(color) > 0.55) {
    return options?.surface === 'light'
      ? 'rgb(0 0 0 / 0.25)'
      : 'rgb(255 255 255 / 0.35)'
  }
  return 'transparent'
}
