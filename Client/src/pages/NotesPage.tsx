import { useMemo, useState } from 'react'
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
import type { Note } from '@/types'

export default function NotesPage() {
  const dispatch = useAppDispatch()
  const search = useAppSelector(selectNoteSearch)
  const globalSearch = useAppSelector(selectGlobalSearch)
  const { data: notes = [], isLoading } = useGetNotesQuery()
  const [deleteNote, deleteState] = useDeleteNoteMutation()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Note | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Note | null>(null)

  const query = (search || globalSearch).trim().toLowerCase()
  const filtered = useMemo(
    () =>
      notes.filter(
        (note) =>
          !query ||
          note.title.toLowerCase().includes(query) ||
          note.content.toLowerCase().includes(query),
      ),
    [notes, query],
  )

  return (
    <div className="neu-page mx-auto max-w-5xl">
      <PageHeader
        title="Notes"
        description="Capture ideas and keep them close."
        actions={
          <Button
            onClick={() => {
              setEditing(null)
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
            setEditing(null)
            setDialogOpen(true)
          }}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((note, index) => (
            <motion.div
              key={note.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.04 }}
            >
              <Card className="h-full">
                <CardHeader className="flex-row items-start justify-between space-y-0">
                  <CardTitle className="text-base">{note.title}</CardTitle>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="glass-icon-btn h-8 w-8">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={() => {
                          setEditing(note)
                          setDialogOpen(true)
                        }}
                      >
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
                </CardHeader>
                <CardContent>
                  <p className="line-clamp-5 whitespace-pre-wrap text-sm text-muted-foreground">
                    {note.content || 'Empty note'}
                  </p>
                  <p className="mt-4 text-xs text-muted-foreground">
                    Updated {new Date(note.updatedAt).toLocaleDateString()}
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <NoteFormDialog open={dialogOpen} note={editing} onOpenChange={setDialogOpen} />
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
