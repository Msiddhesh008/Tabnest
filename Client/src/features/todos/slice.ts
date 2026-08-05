import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { TodoFilter } from './types'

interface TodosUiState {
  filter: TodoFilter
  searchQuery: string
}

const initialState: TodosUiState = {
  filter: 'all',
  searchQuery: '',
}

const todosSlice = createSlice({
  name: 'todos',
  initialState,
  reducers: {
    setTodoFilter(state, action: PayloadAction<TodoFilter>) {
      state.filter = action.payload
    },
    setTodoSearch(state, action: PayloadAction<string>) {
      state.searchQuery = action.payload
    },
  },
})

export const { setTodoFilter, setTodoSearch } = todosSlice.actions
export default todosSlice.reducer
