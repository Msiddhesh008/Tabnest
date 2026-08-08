import { ChevronDown, Pencil, Share2, Trash2 } from 'lucide-react'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { usePageActions } from '@/hooks/usePageActions'
import type { Page } from '@/types'
import { cn } from '@/utils/cn'
import { PAGE_TARGET_ATTR } from '@/utils/pageTarget'

interface PageTabProps {
  page: Page
  isActive: boolean
  canDelete: boolean
  onSelect: () => void
  fallbackPageId: string | null
}

/** Page tab with options menu: rename, share, delete. */
export function PageTab({
  page,
  isActive,
  canDelete,
  onSelect,
  fallbackPageId,
}: PageTabProps) {
  const {
    confirmDelete,
    setConfirmDelete,
    renamePage,
    sharePage,
    onDelete,
    deleteLoading,
  } = usePageActions(page)

  return (
    <>
      <div
        className={cn(
          'page-tab group/tab flex shrink-0 overflow-hidden rounded-2xl',
          isActive ? 'page-tab--active bg-primary text-primary-foreground' : 'bg-white/10 text-white',
        )}
        {...(isActive ? { [PAGE_TARGET_ATTR]: page.id } : {})}
      >
        <Button
          className={cn(
            'rounded-none px-4 shadow-none',
            isActive
              ? 'bg-transparent text-primary-foreground hover:bg-black/10'
              : 'bg-transparent text-white hover:bg-white/10',
          )}
          onClick={onSelect}
        >
          {page.name}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              size="icon"
              title="Page options"
              className={cn(
                'h-auto w-0 shrink-0 overflow-hidden rounded-none border-l border-transparent p-0 opacity-0 pointer-events-none transition-all',
                'group-hover/tab:w-9 group-hover/tab:opacity-100 group-hover/tab:pointer-events-auto',
                'data-[state=open]:w-9 data-[state=open]:opacity-100 data-[state=open]:pointer-events-auto',
                isActive
                  ? 'group-hover/tab:border-black/20 group-hover/tab:bg-black/15 data-[state=open]:border-black/20 data-[state=open]:bg-black/15 text-primary-foreground hover:bg-black/25'
                  : 'group-hover/tab:border-white/15 data-[state=open]:border-white/15 bg-transparent text-white/80 hover:bg-white/10 hover:text-white',
              )}
            >
              <ChevronDown className="h-3.5 w-3.5 shrink-0" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            className="glass-panel min-w-[11rem] border-white/15 text-white"
          >
            <DropdownMenuItem onClick={() => void renamePage()}>
              <Pencil className="h-4 w-4" />
              Rename
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => void sharePage()}>
              <Share2 className="h-4 w-4" />
              Share Page
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-red-300 focus:text-red-200"
              disabled={!canDelete}
              onClick={() => {
                if (!canDelete) return
                setConfirmDelete(true)
              }}
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete page?"
        description={`Delete “${page.name}” and all of its boards? This cannot be undone.`}
        loading={deleteLoading}
        onOpenChange={setConfirmDelete}
        onConfirm={() => void onDelete({ isActive, fallbackPageId })}
      />
    </>
  )
}
