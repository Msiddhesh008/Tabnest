import type { RootState } from '@/store'

export const selectAuthUser = (state: RootState) => state.auth.user
export const selectIsGuest = (state: RootState) => state.auth.user.isGuest
export const selectAuthToken = (state: RootState) => state.auth.token
export const selectAuthStatus = (state: RootState) => state.auth.status
export const selectAuthError = (state: RootState) => state.auth.error
