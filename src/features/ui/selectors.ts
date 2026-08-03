import type { RootState } from '@/store'

export const selectSidebarCollapsed = (state: RootState) => state.ui.sidebarCollapsed
export const selectGlobalSearch = (state: RootState) => state.ui.globalSearch
export const selectActiveDialog = (state: RootState) => state.ui.activeDialog
export const selectEditingId = (state: RootState) => state.ui.editingId
export const selectConfirmDialog = (state: RootState) => state.ui.confirmDialog
