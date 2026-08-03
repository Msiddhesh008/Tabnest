import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { AuthUser } from './types'

interface AuthState {
  user: AuthUser
}

const initialState: AuthState = {
  user: {
    id: 'guest',
    name: 'Guest',
    isGuest: true,
  },
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser(state, action: PayloadAction<AuthUser>) {
      state.user = action.payload
    },
    setGuestName(state, action: PayloadAction<string>) {
      state.user.name = action.payload.trim() || 'Guest'
    },
  },
})

export const { setUser, setGuestName } = authSlice.actions
export default authSlice.reducer
