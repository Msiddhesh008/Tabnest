/** Admin email that can manage the public wallpaper gallery. */
export const ADMIN_EMAIL = (
  (import.meta.env.VITE_ADMIN_EMAIL as string | undefined)?.trim() ||
  'msiddhesh008@gmail.com'
).toLowerCase()

export function isAdminEmail(email: string | undefined | null): boolean {
  return Boolean(email && email.trim().toLowerCase() === ADMIN_EMAIL)
}
