import type { RootState } from '@/store'

export const selectTodoFilter = (state: RootState) => state.todos.filter
export const selectTodoSearch = (state: RootState) => state.todos.searchQuery
