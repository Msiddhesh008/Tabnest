import { useState } from 'react'
import { motion } from 'framer-motion'
import { Folder } from 'lucide-react'
import { AddBoardPlaceholder } from '@/components/boards/AddBoardPlaceholder'
import type { BoardWithItems } from '@/components/boards/BoardCanvas'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useUpdateBookmarkGroupMutation } from '@/features/bookmarkGroups/bookmarkGroupApi'
import { useGetSettingsQuery } from '@/features/settings/settingsApi'
import type { BookmarkGroup } from '@/types'
import { DEFAULT_BOARD_COLOR, folderColorSwatches, folderSwatchBorder, isFolderColorSelected } from '@/utils/boardColors'
import { cn } from '@/utils/cn'

interface BoardFolderGridProps {
  pageId: string
  boards: BoardWithItems[]
  expandedBoardId: string | null
  onExpand: (boardId: string) => void
}

/** macOS-style folder tiles for boards. Double-click opens expanded view. */
export function BoardFolderGrid({
  pageId,
  boards,
  expandedBoardId,
  onExpand,
}: BoardFolderGridProps) {
  const sorted = [...boards].sort(
    (a, b) =>
      a.group.columnIndex - b.group.columnIndex || a.group.order - b.group.order,
  )

  return (
    <div className="mx-auto w-full max-w-5xl px-4">
      <div className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {sorted.map(({ group, items }, index) => {
          const hiding = expandedBoardId !== null && expandedBoardId !== group.id
          const isExpanded = expandedBoardId === group.id
          return (
            <FolderTile
              key={group.id}
              group={group}
              itemCount={items.length}
              index={index}
              hidden={hiding || isExpanded}
              onExpand={() => onExpand(group.id)}
            />
          )
        })}
        <div className="flex flex-col items-center justify-start pt-1">
          <div className="w-28">
            <AddBoardPlaceholder pageId={pageId} columnIndex={0} visibility="always" />
          </div>
        </div>
      </div>
    </div>
  )
}

function FolderTile({
  group,
  itemCount,
  index,
  hidden,
  onExpand,
}: {
  group: BookmarkGroup
  itemCount: number
  index: number
  hidden: boolean
  onExpand: () => void
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [updateGroup] = useUpdateBookmarkGroupMutation()
  const { data: settings } = useGetSettingsQuery()
  const accent = group.color
  const swatches = folderColorSwatches(accent, settings?.accentColor)

  return (
    <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
      <DropdownMenuTrigger asChild>
        <motion.button
          type="button"
          data-board-shell={group.id}
          className={cn(
            'group flex flex-col items-center gap-2 outline-none',
            hidden && 'pointer-events-none',
          )}
          initial={{ opacity: 0, y: 12, scale: 0.94 }}
          animate={{
            opacity: hidden ? 0 : 1,
            y: 0,
            scale: hidden ? 0.85 : 1,
          }}
          transition={{
            type: 'spring',
            stiffness: 280,
            damping: 26,
            delay: index * 0.03,
          }}
          onPointerDown={(e) => {
            // Keep left-click for expand; open menu via right-click only.
            if (e.button === 0) e.preventDefault()
          }}
          onDoubleClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            setMenuOpen(false)
            onExpand()
          }}
          onContextMenu={(e) => {
            e.preventDefault()
            setMenuOpen(true)
          }}
        >
          <span className="relative flex h-24 w-28 items-end justify-center">
            <span
              className="glass-folder-tab absolute inset-x-3 top-2 h-4 rounded-t-xl shadow-sm"
              style={{
                clipPath:
                  'polygon(0 40%, 18% 0, 42% 0, 52% 40%, 100% 40%, 100% 100%, 0 100%)',
                ...(accent
                  ? {
                      background: `color-mix(in oklab, ${accent} 35%, rgb(255 255 255 / 0.16))`,
                      borderColor: `${accent}55`,
                    }
                  : null),
              }}
            />
            <span
              className="glass-folder relative flex h-[4.75rem] w-full items-center justify-center rounded-2xl transition group-hover:brightness-110"
              style={
                accent
                  ? {
                      background: `linear-gradient(180deg, ${accent}38, ${accent}10 55%), color-mix(in oklab, ${accent} 14%, rgb(16 16 16 / 0.22))`,
                      borderColor: `${accent}66`,
                    }
                  : undefined
              }
            >
              <Folder
                className="h-10 w-10 text-white/90"
                strokeWidth={1.5}
                fill={accent ? `${accent}40` : 'rgb(255 255 255 / 0.12)'}
                style={accent ? { color: accent } : undefined}
              />
              {itemCount > 0 ? (
                <span className="folder-count absolute bottom-2 right-2 rounded-md bg-black/35 px-1.5 py-0.5 text-[10px] font-medium text-white/85 backdrop-blur-md">
                  {itemCount}
                </span>
              ) : null}
            </span>
          </span>
          <span className="folder-tile-label max-w-[7.5rem] truncate text-center text-sm font-medium text-white/90">
            {group.name}
          </span>
        </motion.button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="top"
        align="center"
        className="glass-panel min-w-[11rem] border-white/15 p-2 text-white"
        onCloseAutoFocus={(e) => e.preventDefault()}
      >
        <DropdownMenuLabel className="px-1 py-1 text-xs font-medium text-white/60">
          Folder color
        </DropdownMenuLabel>
        <div className="flex flex-wrap gap-2 px-1 pb-1 pt-1">
          {swatches.map((color) => {
            const selected = isFolderColorSelected(color, accent)
            const isDefault = color.toUpperCase() === DEFAULT_BOARD_COLOR.toUpperCase()
            return (
              <button
                key={color}
                type="button"
                title={isDefault ? 'Default' : undefined}
                aria-label={isDefault ? 'Default folder color' : `Folder color ${color}`}
                className="h-7 w-7 rounded-full border-2 transition hover:scale-110"
                style={{
                  backgroundColor: color,
                  borderColor: folderSwatchBorder(color, selected),
                }}
                onClick={() => {
                  void updateGroup({ id: group.id, color })
                  setMenuOpen(false)
                }}
              />
            )
          })}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
