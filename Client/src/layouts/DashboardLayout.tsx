import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Bookmark,
  CheckSquare,
  LayoutDashboard,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  StickyNote,
  Sun,
} from 'lucide-react'
import { cn } from '@/utils/cn'
import { Button } from '@/components/ui/button'
import { SearchInput } from '@/components/SearchInput'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { selectAuthUser } from '@/features/auth/selectors'
import {
  selectGlobalSearch,
  selectSidebarCollapsed,
} from '@/features/ui/selectors'
import { setGlobalSearch, toggleSidebar } from '@/features/ui/slice'
import { useGetSettingsQuery, useUpdateSettingsMutation } from '@/features/settings/settingsApi'
import { useThemeSync } from '@/hooks/useThemeSync'

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/bookmarks', label: 'Bookmarks', icon: Bookmark },
  { to: '/todos', label: 'Todos', icon: CheckSquare },
  { to: '/notes', label: 'Notes', icon: StickyNote },
  { to: '/settings', label: 'Settings', icon: Settings },
]

/** App shell with sidebar, top bar, and animated page outlet. */
export function DashboardLayout() {
  const location = useLocation()
  const dispatch = useAppDispatch()
  const collapsed = useAppSelector(selectSidebarCollapsed)
  const globalSearch = useAppSelector(selectGlobalSearch)
  const user = useAppSelector(selectAuthUser)
  const { data: settings } = useGetSettingsQuery()
  const [updateSettings] = useUpdateSettingsMutation()
  const { resolvedTheme } = useThemeSync()

  const cycleTheme = () => {
    const order = ['light', 'dark', 'system'] as const
    const current = settings?.theme ?? 'system'
    const next = order[(order.indexOf(current) + 1) % order.length]
    void updateSettings({ theme: next })
  }

  return (
    <div className="flex min-h-screen">
      <aside
        className={cn(
          'sticky top-0 flex h-screen flex-col border-r border-border/60 bg-card/50 backdrop-blur-xl transition-all duration-300',
          collapsed ? 'w-[76px]' : 'w-64',
        )}
      >
        <div className={cn('flex items-center gap-3 px-4 py-5', collapsed && 'justify-center px-2')}>
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
            <span className="text-sm font-bold">Tn</span>
          </div>
          {!collapsed ? (
            <div>
              <p className="text-base font-semibold tracking-tight">Tabnest</p>
              <p className="text-xs text-muted-foreground">New Tab nest</p>
            </div>
          ) : null}
        </div>

        <nav className="flex flex-1 flex-col gap-1 px-2">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition hover:bg-accent hover:text-accent-foreground',
                  isActive && 'bg-primary/10 text-primary',
                  collapsed && 'justify-center px-2',
                )
              }
              title={label}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed ? <span>{label}</span> : null}
            </NavLink>
          ))}
        </nav>

        <div className={cn('border-t border-border/60 p-3', collapsed && 'flex justify-center')}>
          {!collapsed ? (
            <div className="flex items-center gap-3 rounded-xl bg-secondary/70 px-3 py-2">
              {user.picture ? (
                <img
                  src={user.picture}
                  alt=""
                  className="h-8 w-8 rounded-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : null}
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{user.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {user.isGuest ? 'Local guest mode' : user.email || 'Signed in'}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-secondary text-xs font-semibold">
              {user.picture ? (
                <img src={user.picture} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                user.name.slice(0, 1).toUpperCase()
              )}
            </div>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-border/60 bg-background/70 px-4 py-3 backdrop-blur-xl sm:px-6">
          <Button variant="ghost" size="icon" onClick={() => dispatch(toggleSidebar())}>
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </Button>
          <SearchInput
            containerClassName="max-w-md flex-1"
            placeholder="Search across Tabnest…"
            value={globalSearch}
            onChange={(e) => dispatch(setGlobalSearch(e.target.value))}
          />
          <Button variant="outline" size="icon" onClick={cycleTheme} title={`Theme: ${settings?.theme ?? 'system'}`}>
            {resolvedTheme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </Button>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}
