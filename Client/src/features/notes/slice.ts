import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

interface NotesUiState {
  searchQuery: string
}

const initialState: NotesUiState = {
  searchQuery: '',
}

const notesSlice = createSlice({
  name: 'notes',
  initialState,
  reducers: {
    setNoteSearch(state, action: PayloadAction<string>) {
      state.searchQuery = action.payload
    },
  },
})

export const { setNoteSearch } = notesSlice.actions
export default notesSlice.reducer
