import type { RootState } from '@/store'

export const selectActivePageId = (state: RootState) => state.pages.activePageId
