import {
  Briefcase,
  Calendar,
  CheckSquare,
  Home,
  Plus,
  Settings,
  StickyNote,
  User,
  type LucideIcon,
} from 'lucide-react'

const PAGE_ICONS: Record<string, LucideIcon> = {
  home: Home,
  work: Briefcase,
  personal: User,
}

/** Lucide icon for well-known page names; otherwise null (use letter). */
export function pageLucideIcon(name: string): LucideIcon | null {
  return PAGE_ICONS[name.trim().toLowerCase()] ?? null
}

export function pageInitial(name: string): string {
  const trimmed = name.trim()
  if (!trimmed) return '?'
  return trimmed.charAt(0).toUpperCase()
}

export const DOCK_APP_ICONS = {
  todos: CheckSquare,
  calendar: Calendar,
  notes: StickyNote,
  settings: Settings,
  add: Plus,
} as const
