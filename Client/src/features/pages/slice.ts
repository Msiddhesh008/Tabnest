import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

interface PagesUiState {
  // Mirrored for quick UI; source of truth also in settings.activePageId
  activePageId: string | null
}

const initialState: PagesUiState = {
  activePageId: null,
}

const pagesSlice = createSlice({
  name: 'pages',
  initialState,
  reducers: {
    setActivePageId(state, action: PayloadAction<string | null>) {
      state.activePageId = action.payload
    },
  },
})

export const { setActivePageId } = pagesSlice.actions
export default pagesSlice.reducer
