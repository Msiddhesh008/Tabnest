import { createSlice } from '@reduxjs/toolkit'

interface BookmarkGroupsUiState {
  isCreateOpen: boolean
}

const initialState: BookmarkGroupsUiState = {
  isCreateOpen: false,
}

const bookmarkGroupsSlice = createSlice({
  name: 'bookmarkGroups',
  initialState,
  reducers: {
    openCreateGroup(state) {
      state.isCreateOpen = true
    },
    closeCreateGroup(state) {
      state.isCreateOpen = false
    },
  },
})

export const { openCreateGroup, closeCreateGroup } = bookmarkGroupsSlice.actions
export default bookmarkGroupsSlice.reducer
