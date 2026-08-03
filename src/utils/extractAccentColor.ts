/** Extract a vivid accent hex color from an image data URL. */
export async function extractAccentColor(dataUrl: string): Promise<string> {
  const image = await loadImage(dataUrl)
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return '#B91C1C'

  ctx.drawImage(image, 0, 0, size, size)
  const { data } = ctx.getImageData(0, 0, size, size)

  const buckets = new Map<string, { count: number; r: number; g: number; b: number; score: number }>()

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const a = data[i + 3]
    if (a < 128) continue

    const { h, s, l } = rgbToHsl(r, g, b)
    if (l < 0.12 || l > 0.88 || s < 0.18) continue

    const key = `${Math.round(h / 12) * 12}-${Math.round(s * 5)}-${Math.round(l * 5)}`
    const existing = buckets.get(key)
    const score = s * (1 - Math.abs(l - 0.45))
    if (existing) {
      existing.count += 1
      existing.r += r
      existing.g += g
      existing.b += b
      existing.score += score
    } else {
      buckets.set(key, { count: 1, r, g, b, score })
    }
  }

  let best: { count: number; r: number; g: number; b: number; score: number } | null = null
  for (const bucket of buckets.values()) {
    if (!best || bucket.score > best.score) best = bucket
  }

  if (!best) return '#B91C1C'

  const r = Math.round(best.r / best.count)
  const g = Math.round(best.g / best.count)
  const b = Math.round(best.b / best.count)
  return rgbToHex(r, g, b)
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not load image'))
    img.src = src
  })
}

function rgbToHsl(r: number, g: number, b: number) {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  if (max === min) return { h: 0, s: 0, l }
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h = 0
  switch (max) {
    case rn:
      h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60
      break
    case gn:
      h = ((bn - rn) / d + 2) * 60
      break
    default:
      h = ((rn - gn) / d + 4) * 60
  }
  return { h, s, l }
}

function rgbToHex(r: number, g: number, b: number) {
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase()
}
