const MAX_WIDTH = 1920
const THUMB_MAX_WIDTH = 480
const JPEG_QUALITY = 0.72
const THUMB_JPEG_QUALITY = 0.7
const MAX_BYTES = 1.8 * 1024 * 1024
const THUMB_MAX_BYTES = 180 * 1024

/** Compress an image File to a JPEG data URL suitable for local persistence. */
export async function compressImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file')
  }

  const objectUrl = URL.createObjectURL(file)
  try {
    return await compressImageSrc(objectUrl, MAX_WIDTH, JPEG_QUALITY, MAX_BYTES)
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

/** Smaller JPEG data URL for gallery thumbnails. */
export async function compressImageFileToThumb(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file')
  }

  const objectUrl = URL.createObjectURL(file)
  try {
    return await compressImageSrc(objectUrl, THUMB_MAX_WIDTH, THUMB_JPEG_QUALITY, THUMB_MAX_BYTES)
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

/** Fetch a theme/preset image URL and compress it like an upload. */
export async function compressImageUrl(url: string, filename = 'theme.jpg'): Promise<string> {
  const res = await fetch(url)
  if (!res.ok) throw new Error('Could not load theme image')
  const blob = await res.blob()
  const file = new File([blob], filename, { type: blob.type || 'image/jpeg' })
  return compressImageFile(file)
}

async function compressImageSrc(
  src: string,
  maxWidth: number,
  qualityStart: number,
  maxBytes: number,
): Promise<string> {
  const image = await loadImage(src)
  const scale = Math.min(1, maxWidth / image.width)
  const width = Math.max(1, Math.round(image.width * scale))
  const height = Math.max(1, Math.round(image.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not process image')
  ctx.drawImage(image, 0, 0, width, height)

  let quality = qualityStart
  let dataUrl = canvas.toDataURL('image/jpeg', quality)
  while (estimateBytes(dataUrl) > maxBytes && quality > 0.4) {
    quality -= 0.08
    dataUrl = canvas.toDataURL('image/jpeg', quality)
  }

  if (estimateBytes(dataUrl) > maxBytes) {
    throw new Error('Image is too large even after compression. Try a smaller photo.')
  }

  return dataUrl
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not load image'))
    img.src = src
  })
}

function estimateBytes(dataUrl: string): number {
  const base64 = dataUrl.split(',')[1] ?? ''
  return Math.ceil((base64.length * 3) / 4)
}
