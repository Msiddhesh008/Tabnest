import type { RootState } from '@/store'

export const selectIsCreateGroupOpen = (state: RootState) =>
  state.bookmarkGroups.isCreateOpen
