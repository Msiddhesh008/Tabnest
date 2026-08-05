import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

interface DashboardState {
  collapsedWidgets: string[]
}

const initialState: DashboardState = {
  collapsedWidgets: [],
}

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {
    toggleWidgetCollapsed(state, action: PayloadAction<string>) {
      const id = action.payload
      if (state.collapsedWidgets.includes(id)) {
        state.collapsedWidgets = state.collapsedWidgets.filter((w) => w !== id)
      } else {
        state.collapsedWidgets.push(id)
      }
    },
  },
})

export const { toggleWidgetCollapsed } = dashboardSlice.actions
export default dashboardSlice.reducer
