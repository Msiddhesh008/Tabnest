import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

interface BookmarksUiState {
  searchQuery: string
  selectedGroupId: string | 'all' | 'ungrouped'
}

const initialState: BookmarksUiState = {
  searchQuery: '',
  selectedGroupId: 'all',
}

const bookmarksSlice = createSlice({
  name: 'bookmarks',
  initialState,
  reducers: {
    setBookmarkSearch(state, action: PayloadAction<string>) {
      state.searchQuery = action.payload
    },
    setSelectedGroupId(state, action: PayloadAction<BookmarksUiState['selectedGroupId']>) {
      state.selectedGroupId = action.payload
    },
  },
})

export const { setBookmarkSearch, setSelectedGroupId } = bookmarksSlice.actions
export default bookmarksSlice.reducer
