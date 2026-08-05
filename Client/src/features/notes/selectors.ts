import type { RootState } from '@/store'

export const selectNoteSearch = (state: RootState) => state.notes.searchQuery
