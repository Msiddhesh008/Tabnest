import type { RootState } from '@/store'

export const selectSettingsSaving = (state: RootState) => state.settings.isSaving
