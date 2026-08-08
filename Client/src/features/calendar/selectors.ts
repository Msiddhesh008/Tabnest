import type { RootState } from '@/store'

export const selectCalendarSelectedDate = (state: RootState) => state.calendar.selectedDate
export const selectCalendarMonthCursor = (state: RootState) => state.calendar.monthCursor
