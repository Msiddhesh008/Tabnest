import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import ReactQuill from 'react-quill-new'
import { ArrowLeft } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useGetNotesQuery, useUpdateNoteMutation } from '@/features/notes/notesApi'
import 'react-quill-new/dist/quill.snow.css'

const QUILL_MODULES = {
  toolbar: [
    [{ header: [1, 2, 3, false] }],
    ['bold', 'italic', 'underline', 'strike'],
    [{ color: [] }, { background: [] }],
    [{ list: 'ordered' }, { list: 'bullet' }],
    ['blockquote', 'code-block'],
    ['link'],
    ['clean'],
  ],
}

const QUILL_FORMATS = [
  'header',
  'bold',
  'italic',
  'underline',
  'strike',
  'color',
  'background',
  'list',
  'blockquote',
  'code-block',
  'link',
]

/** Full-page Quill editor for viewing and editing a single note. */
export default function NoteEditorPage() {
  const { noteId } = useParams<{ noteId: string }>()
  const navigate = useNavigate()
  const { data: notes = [], isLoading } = useGetNotesQuery()
  const [updateNote, updateState] = useUpdateNoteMutation()

  const note = useMemo(
    () => (noteId ? notes.find((n) => n.id === noteId) : undefined),
    [notes, noteId],
  )

  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    setHydrated(false)
  }, [noteId])

  useEffect(() => {
    if (isLoading || hydrated) return
    if (!noteId || !note) {
      navigate('/notes', { replace: true })
      return
    }
    setTitle(note.title)
    setContent(note.content)
    setHydrated(true)
  }, [isLoading, note, noteId, navigate, hydrated])

  const saving = updateState.isLoading
  const titleTrimmed = title.trim()
  const canSave = titleTrimmed.length > 0 && !saving

  const handleSave = () => {
    if (!canSave || !note) return
    updateNote({
      id: note.id,
      title: titleTrimmed,
      content,
    })
      .unwrap()
      .then(() => navigate('/notes'))
      .catch((error: unknown) => {
        console.error(error)
      })
  }

  const handleBack = () => {
    navigate('/notes')
  }

  if (isLoading || !hydrated) {
    return (
      <div className="neu-page note-editor mx-auto max-w-3xl">
        <Skeleton className="mb-6 h-10 w-48" />
        <Skeleton className="mb-4 h-12 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    )
  }

  return (
    <div className="neu-page note-editor mx-auto max-w-3xl">
      <PageHeader
        title="Edit note"
        description="Customize formatting, then save."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" onClick={handleBack}>
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            <Button type="button" disabled={!canSave} onClick={handleSave}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
          </div>
        }
      />

      <div className="space-y-4">
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Note title"
          className="note-editor-title h-12 text-lg font-medium"
          aria-label="Note title"
        />

        <div className="note-editor-quill overflow-hidden rounded-2xl">
          <ReactQuill
            theme="snow"
            value={content}
            onChange={setContent}
            modules={QUILL_MODULES}
            formats={QUILL_FORMATS}
            placeholder="Write your note…"
          />
        </div>
      </div>
    </div>
  )
}
