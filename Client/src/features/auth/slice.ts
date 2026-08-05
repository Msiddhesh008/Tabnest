import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { AuthSession, AuthUser } from './types'

interface AuthState {
  user: AuthUser
  token: string | null
  status: 'idle' | 'loading' | 'authenticated' | 'error'
  error: string | null
}

const guestUser: AuthUser = {
  id: 'guest',
  name: 'Guest',
  isGuest: true,
}

const initialState: AuthState = {
  user: guestUser,
  token: null,
  status: 'idle',
  error: null,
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
    setAuthLoading(state) {
      state.status = 'loading'
      state.error = null
    },
    setAuthSession(state, action: PayloadAction<AuthSession>) {
      state.token = action.payload.token
      state.user = { ...action.payload.user, isGuest: false }
      state.status = 'authenticated'
      state.error = null
    },
    setAuthError(state, action: PayloadAction<string>) {
      state.status = 'error'
      state.error = action.payload
    },
    clearAuth(state) {
      state.user = guestUser
      state.token = null
      state.status = 'idle'
      state.error = null
    },
  },
})

export const {
  setUser,
  setGuestName,
  setAuthLoading,
  setAuthSession,
  setAuthError,
  clearAuth,
} = authSlice.actions
export default authSlice.reducer
