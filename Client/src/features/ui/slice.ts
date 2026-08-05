import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { ConfirmDialogState, DialogType } from './types'

interface UiState {
  sidebarCollapsed: boolean
  globalSearch: string
  activeDialog: DialogType
  editingId: string | null
  confirmDialog: ConfirmDialogState | null
}

const initialState: UiState = {
  sidebarCollapsed: false,
  globalSearch: '',
  activeDialog: null,
  editingId: null,
  confirmDialog: null,
}

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleSidebar(state) {
      state.sidebarCollapsed = !state.sidebarCollapsed
    },
    setSidebarCollapsed(state, action: PayloadAction<boolean>) {
      state.sidebarCollapsed = action.payload
    },
    setGlobalSearch(state, action: PayloadAction<string>) {
      state.globalSearch = action.payload
    },
    openDialog(
      state,
      action: PayloadAction<{ dialog: Exclude<DialogType, null>; editingId?: string | null }>,
    ) {
      state.activeDialog = action.payload.dialog
      state.editingId = action.payload.editingId ?? null
    },
    closeDialog(state) {
      state.activeDialog = null
      state.editingId = null
      state.confirmDialog = null
    },
    openConfirmDialog(state, action: PayloadAction<ConfirmDialogState>) {
      state.activeDialog = 'confirm'
      state.confirmDialog = action.payload
    },
  },
})

export const {
  toggleSidebar,
  setSidebarCollapsed,
  setGlobalSearch,
  openDialog,
  closeDialog,
  openConfirmDialog,
} = uiSlice.actions
export default uiSlice.reducer
