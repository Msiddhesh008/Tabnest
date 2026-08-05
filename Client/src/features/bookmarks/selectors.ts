import type { RootState } from '@/store'

export const selectBookmarkSearch = (state: RootState) => state.bookmarks.searchQuery
export const selectSelectedGroupId = (state: RootState) => state.bookmarks.selectedGroupId
