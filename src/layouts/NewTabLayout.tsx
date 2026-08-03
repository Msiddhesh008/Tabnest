import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CheckSquare,
  ImageIcon,
  Plus,
  Search,
  Settings,
  StickyNote,
} from 'lucide-react'
import { BackgroundPickerDialog } from '@/components/boards/BackgroundPickerDialog'
import { AddPageDialog } from '@/components/boards/AddPageDialog'
import { PageTab } from '@/components/boards/PageTab'
import { SearchInput } from '@/components/SearchInput'
import { Button } from '@/components/ui/button'
import { useThemeSync } from '@/hooks/useThemeSync'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { selectGlobalSearch } from '@/features/ui/selectors'
import { setGlobalSearch } from '@/features/ui/slice'
import { useGetPagesQuery } from '@/features/pages/pageApi'
import { selectActivePageId } from '@/features/pages/selectors'
import { setActivePageId } from '@/features/pages/slice'
import { useUpdateSettingsMutation } from '@/features/settings/settingsApi'
import { cn } from '@/utils/cn'

/** Minimal New Tab shell: background, page tabs, right rail. */
export function NewTabLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const globalSearch = useAppSelector(selectGlobalSearch)
  const activePageId = useAppSelector(selectActivePageId)
  const { settings, backgroundImage, setBackgroundImage } = useThemeSync()
  const { data: pages = [] } = useGetPagesQuery()
  const [updateSettings] = useUpdateSettingsMutation()
  const [bgOpen, setBgOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [addPageOpen, setAddPageOpen] = useState(false)

  const isHomeRoute = location.pathname === '/' || location.pathname === ''

  useEffect(() => {
    if (!pages.length) return
    const fromSettings = settings?.activePageId
    const valid =
      (activePageId && pages.some((p) => p.id === activePageId)) ||
      (fromSettings && pages.some((p) => p.id === fromSettings))
    if (!valid) {
      const next = pages[0].id
      dispatch(setActivePageId(next))
      void updateSettings({ activePageId: next })
      return
    }
    if (!activePageId && fromSettings) {
      dispatch(setActivePageId(fromSettings))
    }
  }, [pages, settings?.activePageId, activePageId, dispatch, updateSettings])

  const selectPage = (pageId: string) => {
    dispatch(setActivePageId(pageId))
    void updateSettings({ activePageId: pageId })
    if (!isHomeRoute) navigate('/')
  }

  return (
    <div className="relative min-h-screen overflow-hidden text-white">
      <div
        className="absolute inset-0 -z-20 bg-[#0a0a0a]"
        style={
          backgroundImage
            ? {
                backgroundImage: `url(${backgroundImage})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }
            : {
                backgroundImage:
                  'radial-gradient(900px 500px at 20% 10%, rgb(80 20 20 / 0.45), transparent), radial-gradient(700px 400px at 80% 90%, rgb(40 10 10 / 0.5), transparent)',
              }
        }
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/55 via-black/25 to-black/60" />

      <header className="relative z-20 flex items-center gap-2 border-b border-white/10 bg-black/70 px-4 py-3 backdrop-blur-md">
        <div className="flex max-w-[70vw] items-center gap-2 overflow-x-auto">
          {pages.map((page) => {
            const isActive = isHomeRoute && page.id === activePageId
            const fallbackPageId =
              pages.find((p) => p.id !== page.id)?.id ?? null
            return (
              <PageTab
                key={page.id}
                page={page}
                isActive={isActive}
                canDelete={pages.length > 1}
                fallbackPageId={fallbackPageId}
                onSelect={() => selectPage(page.id)}
              />
            )
          })}
        </div>
        <Button
          size="icon"
          className="shrink-0 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
          title="Add New Page"
          onClick={() => setAddPageOpen(true)}
        >
          <Plus className="h-4 w-4" />
        </Button>
        {searchOpen ? (
          <SearchInput
            containerClassName="ml-2 max-w-sm flex-1"
            className="border-white/15 bg-black/40 text-white placeholder:text-white/40"
            placeholder="Search boards and links…"
            value={globalSearch}
            autoFocus
            onChange={(e) => dispatch(setGlobalSearch(e.target.value))}
            onBlur={() => {
              if (!globalSearch) setSearchOpen(false)
            }}
          />
        ) : null}
      </header>

      <aside className="fixed right-4 top-1/2 z-30 flex -translate-y-1/2 flex-col gap-3">
        <button
          type="button"
          className="glass-rail-btn"
          title="Search"
          data-active={searchOpen}
          onClick={() => setSearchOpen((v) => !v)}
        >
          <Search className="h-4 w-4" />
        </button>
        <NavLink
          to="/todos"
          title="Todos"
          className={({ isActive }) => cn('glass-rail-btn', isActive && 'text-white')}
        >
          <CheckSquare className="h-4 w-4" />
        </NavLink>
        <NavLink
          to="/notes"
          title="Notes"
          className={({ isActive }) => cn('glass-rail-btn', isActive && 'text-white')}
        >
          <StickyNote className="h-4 w-4" />
        </NavLink>
        <NavLink
          to="/settings"
          title="Settings"
          className={({ isActive }) => cn('glass-rail-btn', isActive && 'text-white')}
        >
          <Settings className="h-4 w-4" />
        </NavLink>
      </aside>

      <button
        type="button"
        className="glass-rail-btn fixed bottom-5 left-5 z-30"
        title="Background image"
        onClick={() => setBgOpen(true)}
      >
        <ImageIcon className="h-4 w-4" />
      </button>

      <main
        className={cn(
          'relative z-10 min-h-[calc(100vh-57px)] px-4 py-6 pr-20 sm:px-6',
          isHomeRoute && 'flex items-start justify-center',
        )}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={`${location.pathname}-${activePageId ?? 'none'}`}
            className={cn(isHomeRoute && 'w-full')}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      <BackgroundPickerDialog
        open={bgOpen}
        settings={settings}
        backgroundImage={backgroundImage}
        onOpenChange={setBgOpen}
        onBackgroundChange={setBackgroundImage}
      />
      <AddPageDialog open={addPageOpen} onOpenChange={setAddPageOpen} />
    </div>
  )
}
