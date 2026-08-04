export const PAGE_TARGET_ATTR = 'data-page-target'

export interface Point {
  x: number
  y: number
}

/** Center of the active page control (tab pill or dock icon). */
export function getPageTargetCenter(pageId: string): Point {
  const el = document.querySelector<HTMLElement>(`[${PAGE_TARGET_ATTR}="${pageId}"]`)
  if (el) {
    const rect = el.getBoundingClientRect()
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
  }
  // Fallback: top-center (header) or bottom-center (when no chrome)
  return { x: window.innerWidth / 2, y: 48 }
}

export function rectCenter(rect: DOMRect): Point {
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}

/** Capture current board shell rects keyed by board id. */
export function captureBoardRects(): Map<string, DOMRect> {
  const map = new Map<string, DOMRect>()
  document.querySelectorAll<HTMLElement>('[data-board-shell]').forEach((node) => {
    const id = node.getAttribute('data-board-shell')
    if (id) map.set(id, node.getBoundingClientRect())
  })
  return map
}
