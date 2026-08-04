/** Build a Tabnest favicon data-URL tinted with the given accent hex. */
export function faviconFromAccent(hex: string): string {
  const fill = /^#[0-9A-Fa-f]{3,8}$/.test(hex) ? hex : '#B91C1C'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="8" fill="${fill}"/><ellipse cx="16" cy="18" rx="8" ry="5" stroke="white" stroke-width="2"/><path d="M12 14c2-3 6-3 8 0" stroke="white" stroke-width="2" stroke-linecap="round"/></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

/** Point the document icon link at an accent-tinted favicon. */
export function applyAccentFavicon(hex: string): void {
  const href = faviconFromAccent(hex)
  let link = document.querySelector<HTMLLinkElement>("link[rel*='icon']")
  if (!link) {
    link = document.createElement('link')
    link.rel = 'icon'
    link.type = 'image/svg+xml'
    document.head.appendChild(link)
  }
  link.type = 'image/svg+xml'
  link.href = href
}
