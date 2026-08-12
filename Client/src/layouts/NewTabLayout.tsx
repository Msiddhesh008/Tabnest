import { useEffect, useRef, useState } from 'react'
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
import { CalendarDateIcon } from '@/components/CalendarDateIcon'
import { BackgroundPickerDialog } from '@/components/boards/BackgroundPickerDialog'
import { AddPageDialog } from '@/components/boards/AddPageDialog'
import { PageDock } from '@/components/boards/PageDock'
import { PageTab } from '@/components/boards/PageTab'
import { SearchInput } from '@/components/SearchInput'
import { SearchResults } from '@/components/SearchResults'
import { Button } from '@/components/ui/button'
import { useThemeSync } from '@/hooks/useThemeSync'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { selectAuthUser } from '@/features/auth/selectors'
import { selectGlobalSearch } from '@/features/ui/selectors'
import { setGlobalSearch } from '@/features/ui/slice'
import { useGetPagesQuery } from '@/features/pages/pageApi'
import { selectActivePageId } from '@/features/pages/selectors'
import { setActivePageId } from '@/features/pages/slice'
import { useUpdateSettingsMutation } from '@/features/settings/settingsApi'
import { PetField } from '@/components/pets/PetField'
import { cn } from '@/utils/cn'

/** Minimal New Tab shell: background, page tabs or dock, right rail. */
export function NewTabLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const globalSearch = useAppSelector(selectGlobalSearch)
  const activePageId = useAppSelector(selectActivePageId)
  const authUser = useAppSelector(selectAuthUser)
  const { settings, backgroundImage, setBackgroundImage } = useThemeSync()
  const { data: pages = [] } = useGetPagesQuery()
  const [updateSettings] = useUpdateSettingsMutation()
  const [bgOpen, setBgOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [addPageOpen, setAddPageOpen] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  const searchWrapRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const isHomeRoute = location.pathname === '/' || location.pathname === ''
  const isDockView = (settings?.tabView ?? 'default') === 'dock'
  const uiStyle = settings?.uiStyle ?? 'glass'
  const isOpaqueStyle = uiStyle !== 'glass'
  const isClay = uiStyle === 'clay'
  const isBrutal = uiStyle === 'brutal'
  const opaqueTextClass = isBrutal
    ? 'text-[var(--brutal-ink)]'
    : isClay
      ? 'text-[var(--clay-text)]'
      : 'text-[var(--neu-text)]'
  const opaqueMutedClass = isBrutal
    ? 'placeholder:text-[var(--brutal-muted)]'
    : isClay
      ? 'placeholder:text-[var(--clay-muted)]'
      : 'placeholder:text-[var(--neu-muted)]'
  const opaqueBgClass = isBrutal
    ? 'bg-[var(--brutal-surface,#f4f1ea)]'
    : isClay
      ? 'bg-[var(--clay-surface,#cfd9ea)]'
      : 'bg-[var(--neu-surface,#2a2a2e)]'
  const opaqueOverlayClass = isBrutal
    ? 'bg-[var(--brutal-surface)]/72'
    : isClay
      ? 'bg-[var(--clay-surface)]/72'
      : 'bg-[var(--neu-surface)]/72'
  const showResults = searchOpen && globalSearch.trim().length > 0
  const isMac =
    typeof navigator !== 'undefined' &&
    /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent)
  const searchShortcutLabel = isMac ? 'Search (⌘K)' : 'Search (Ctrl+K)'
  const searchMotion = reducedMotion
    ? { duration: 0.01 }
    : { duration: 0.2, ease: 'easeOut' as const }

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReducedMotion(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen(true)
        window.requestAnimationFrame(() => {
          searchInputRef.current?.focus()
          searchInputRef.current?.select()
        })
        return
      }
      if (e.key === 'Escape' && searchOpen) {
        dispatch(setGlobalSearch(''))
        setSearchOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [searchOpen, dispatch])

  useEffect(() => {
    if (!searchOpen) return
    window.requestAnimationFrame(() => {
      searchInputRef.current?.focus()
    })
  }, [searchOpen])

  const selectPage = (pageId: string) => {
    dispatch(setActivePageId(pageId))
    void updateSettings({ activePageId: pageId })
    if (!isHomeRoute) navigate('/')
  }

  const closeSearch = () => {
    dispatch(setGlobalSearch(''))
    setSearchOpen(false)
  }

  const onSearchBlur = () => {
    // Delay so result mousedown can run first
    window.setTimeout(() => {
      if (searchWrapRef.current?.contains(document.activeElement)) return
      if (!globalSearch.trim()) setSearchOpen(false)
    }, 120)
  }

  const searchField = (
    <div ref={searchWrapRef} className="relative ml-2 min-w-0 max-w-sm flex-1">
      <SearchInput
        ref={searchInputRef}
        containerClassName="w-full"
        className={
          isOpaqueStyle
            ? cn('neu-search border-transparent', opaqueTextClass, opaqueMutedClass)
            : 'border-white/15 bg-black/40 text-white placeholder:text-white/40'
        }
        placeholder="Search boards and links…"
        value={globalSearch}
        autoFocus
        onChange={(e) => dispatch(setGlobalSearch(e.target.value))}
        onBlur={onSearchBlur}
      />
      {showResults ? (
        <SearchResults query={globalSearch} onClose={closeSearch} />
      ) : null}
    </div>
  )

  return (
    <div
      className={cn(
        'relative min-h-screen overflow-x-hidden',
        isOpaqueStyle ? opaqueTextClass : 'text-white',
      )}
    >
      <div
        className={cn(
          'pointer-events-none fixed inset-0 z-0',
          isOpaqueStyle ? opaqueBgClass : 'bg-[#0a0a0a]',
        )}
        style={
          backgroundImage
            ? {
                backgroundImage: `url(${backgroundImage})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }
            : isOpaqueStyle
              ? undefined
              : {
                  backgroundImage:
                    'radial-gradient(900px 500px at 20% 10%, rgb(80 20 20 / 0.45), transparent), radial-gradient(700px 400px at 80% 90%, rgb(40 10 10 / 0.5), transparent)',
                }
        }
      />
      <div
        className={cn(
          'pointer-events-none fixed inset-0 z-0',
          isOpaqueStyle
            ? backgroundImage
              ? opaqueOverlayClass
              : 'bg-transparent'
            : 'bg-gradient-to-b from-black/55 via-black/25 to-black/60',
        )}
      />

      {!isDockView ? (
        <header
          className={cn(
            'neu-topbar relative z-20 flex items-center gap-2 px-4 py-3',
            !isOpaqueStyle && 'border-b border-white/10 bg-black/50 backdrop-blur-md',
          )}
        >
          <div className="page-tab-strip flex max-w-[70vw] items-center gap-2 overflow-x-auto">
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
          <AnimatePresence initial={false}>
            {searchOpen ? (
              <motion.div
                key="tabs-search"
                className="min-w-0 max-w-sm flex-1 overflow-hidden"
                initial={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, width: 0, x: -8 }
                }
                animate={
                  reducedMotion
                    ? { opacity: 1 }
                    : { opacity: 1, width: 'auto', x: 0 }
                }
                exit={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, width: 0, x: -8 }
                }
                transition={searchMotion}
              >
                {searchField}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </header>
      ) : (
        <AnimatePresence initial={false}>
          {searchOpen ? (
            <motion.header
              key="dock-search"
              className={cn(
                'neu-topbar relative z-20 flex items-center gap-2 px-4 py-3',
                !isOpaqueStyle && 'border-b border-white/10 bg-black/50 backdrop-blur-md',
              )}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={searchMotion}
            >
              {searchField}
              <button
                type="button"
                className="glass-rail-btn ml-auto shrink-0"
                title={searchShortcutLabel}
                data-active={searchOpen}
                onClick={() => setSearchOpen((v) => !v)}
              >
                <Search className="h-4 w-4 translate-x-[1px] translate-y-[2px]" />
              </button>
            </motion.header>
          ) : null}
        </AnimatePresence>
      )}

      {!isDockView ? (
        <aside className="fixed right-4 top-1/2 z-30 flex -translate-y-1/2 flex-col gap-3">
          <button
            type="button"
            className="glass-rail-btn"
            title={searchShortcutLabel}
            data-active={searchOpen}
            onClick={() => setSearchOpen((v) => !v)}
          >
            <Search className="h-4 w-4 translate-x-[1px] translate-y-[2px]" />
          </button>
          <NavLink
            to="/todos"
            title="Todos"
            className={({ isActive }) => cn('glass-rail-btn', isActive && 'active')}
          >
            <CheckSquare className="h-4 w-4" />
          </NavLink>
          <NavLink
            to="/calendar"
            title="Calendar"
            className={({ isActive }) => cn('glass-rail-btn', isActive && 'active')}
          >
            <CalendarDateIcon className="h-4 w-4" />
          </NavLink>
          <NavLink
            to="/notes"
            title="Notes"
            className={({ isActive }) => cn('glass-rail-btn', isActive && 'active')}
          >
            <StickyNote className="h-4 w-4" />
          </NavLink>
          <NavLink
            to="/settings"
            title={authUser.isGuest ? 'Sign in / Settings' : authUser.name}
            className={({ isActive }) =>
              cn('glass-rail-btn overflow-hidden', isActive && 'active')
            }
          >
            {authUser.picture ? (
              <img
                src={authUser.picture}
                alt=""
                className="h-5 w-5 rounded-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <Settings className="h-4 w-4" />
            )}
          </NavLink>
        </aside>
      ) : !searchOpen ? (
        <button
          type="button"
          className="glass-rail-btn fixed right-4 top-4 z-30"
          title={searchShortcutLabel}
          data-active={searchOpen}
          onClick={() => setSearchOpen((v) => !v)}
        >
          <Search className="h-4 w-4 translate-x-[1px] translate-y-[2px]" />
        </button>
      ) : null}

      <div className="fixed bottom-5 left-5 z-30 flex flex-col items-start gap-2">
        
        <button
          type="button"
          className="glass-rail-btn"
          title="Background image"
          onClick={() => setBgOpen(true)}
        >
          <ImageIcon className="h-4 w-4" />
        </button>
      </div>

      {isDockView ? (
        <PageDock
          pages={pages}
          activePageId={activePageId}
          isHomeRoute={isHomeRoute}
          dockSize={settings?.dockSize ?? 'medium'}
          onSelectPage={selectPage}
          onAddPage={() => setAddPageOpen(true)}
        />
      ) : null}

      <main
        className={cn(
          'relative z-10 px-4 py-6 sm:px-6',
          isDockView
            ? 'min-h-screen pb-28 pr-4'
            : 'min-h-[calc(100vh-57px)] pr-20',
          isHomeRoute && 'flex items-start justify-center',
        )}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={`${location.pathname}-${activePageId ?? 'none'}`}
            className={cn(isHomeRoute && 'w-full')}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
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
      {settings?.showPet ? (
        <PetField
          defaultType={settings.petType ?? 'cat'}
          size={settings.petSize ?? 'medium'}
        />
      ) : null}
    </div>
  )
}
