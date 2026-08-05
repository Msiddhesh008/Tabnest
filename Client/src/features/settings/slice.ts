import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

interface SettingsUiState {
  isSaving: boolean
}

const initialState: SettingsUiState = {
  isSaving: false,
}

const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    setSettingsSaving(state, action: PayloadAction<boolean>) {
      state.isSaving = action.payload
    },
  },
})

export const { setSettingsSaving } = settingsSlice.actions
export default settingsSlice.reducer
