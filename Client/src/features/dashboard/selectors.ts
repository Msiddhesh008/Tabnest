import type { RootState } from '@/store'

export const selectCollapsedWidgets = (state: RootState) =>
  state.dashboard.collapsedWidgets

export const selectIsWidgetCollapsed = (id: string) => (state: RootState) =>
  state.dashboard.collapsedWidgets.includes(id)
