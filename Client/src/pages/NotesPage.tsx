import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MoreHorizontal, Pencil, Plus, StickyNote, Trash2 } from 'lucide-react'
import { motion } from 'framer-motion'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { SearchInput } from '@/components/SearchInput'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { NoteFormDialog } from '@/components/forms/NoteFormDialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useDeleteNoteMutation, useGetNotesQuery } from '@/features/notes/notesApi'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { selectNoteSearch } from '@/features/notes/selectors'
import { setNoteSearch } from '@/features/notes/slice'
import { selectGlobalSearch } from '@/features/ui/selectors'
import { stripHtml } from '@/utils/stripHtml'
import type { Note } from '@/types'

export default function NotesPage() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const search = useAppSelector(selectNoteSearch)
  const globalSearch = useAppSelector(selectGlobalSearch)
  const { data: notes = [], isLoading } = useGetNotesQuery()
  const [deleteNote, deleteState] = useDeleteNoteMutation()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Note | null>(null)

  const query = (search || globalSearch).trim().toLowerCase()
  const filtered = useMemo(
    () =>
      notes.filter(
        (note) =>
          !query ||
          note.title.toLowerCase().includes(query) ||
          stripHtml(note.content).toLowerCase().includes(query),
      ),
    [notes, query],
  )

  const openEditor = (noteId: string) => {
    navigate(`/notes/${noteId}`)
  }

  return (
    <div className="neu-page mx-auto max-w-5xl">
      <PageHeader
        title="Notes"
        description="Capture ideas and keep them close."
        actions={
          <Button
            onClick={() => {
              setDialogOpen(true)
            }}
          >
            <Plus className="h-4 w-4" />
            New note
          </Button>
        }
      />

      <SearchInput
        containerClassName="mb-5 max-w-sm"
        className="neu-search"
        placeholder="Filter notes…"
        value={search}
        onChange={(e) => dispatch(setNoteSearch(e.target.value))}
      />

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={StickyNote}
          title="No notes yet"
          description="Write your first note to start nesting ideas."
          actionLabel="New note"
          onAction={() => {
            setDialogOpen(true)
          }}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((note, index) => {
            const previewHtml = note.content || ''
            return (
              <motion.div
                key={note.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04 }}
              >
                <Card
                  className="h-full cursor-pointer transition-opacity hover:opacity-95"
                  role="link"
                  tabIndex={0}
                  onClick={() => openEditor(note.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      openEditor(note.id)
                    }
                  }}
                >
                  <CardHeader className="flex-row items-start justify-between space-y-0">
                    <CardTitle className="text-base">{note.title}</CardTitle>
                    <div
                      onClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => e.stopPropagation()}
                    >
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="glass-icon-btn h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEditor(note.id)}>
                            <Pencil className="h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-destructive"
                            onClick={() => setDeleteTarget(note)}
                          >
                            <Trash2 className="h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div
                      className="note-preview-quill line-clamp-5 whitespace-pre-wrap text-sm"
                      // Quill stores rich content as HTML; render it so color formatting is preserved.
                      // If note.content isn't HTML, it will still display fine as text.
                      dangerouslySetInnerHTML={{
                        __html: previewHtml.trim() ? previewHtml : 'Empty note',
                      }}
                    />
                    <p className="mt-4 text-xs text-muted-foreground">
                      Updated {new Date(note.updatedAt).toLocaleDateString()}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            )
          })}
        </div>
      )}

      <NoteFormDialog open={dialogOpen} note={null} onOpenChange={setDialogOpen} />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete note?"
        description={`Delete “${deleteTarget?.title}”? This cannot be undone.`}
        loading={deleteState.isLoading}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        onConfirm={async () => {
          if (!deleteTarget) return
          await deleteNote(deleteTarget.id)
          setDeleteTarget(null)
        }}
      />
    </div>
  )
}
