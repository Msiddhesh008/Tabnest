import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

function toDateKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

interface CalendarUiState {
  /** YYYY-MM-DD selected day */
  selectedDate: string
  /** First day of visible month (YYYY-MM-01) */
  monthCursor: string
}

const today = new Date()
const initialState: CalendarUiState = {
  selectedDate: toDateKey(today),
  monthCursor: `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01`,
}

const calendarSlice = createSlice({
  name: 'calendar',
  initialState,
  reducers: {
    setSelectedDate(state, action: PayloadAction<string>) {
      state.selectedDate = action.payload
    },
    setMonthCursor(state, action: PayloadAction<string>) {
      state.monthCursor = action.payload
    },
    shiftMonth(state, action: PayloadAction<number>) {
      const [y, m] = state.monthCursor.split('-').map(Number)
      const next = new Date(y, m - 1 + action.payload, 1)
      state.monthCursor = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-01`
    },
  },
})

export const { setSelectedDate, setMonthCursor, shiftMonth } = calendarSlice.actions
export default calendarSlice.reducer
