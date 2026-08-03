import type { RootState } from '@/store'

export const selectAuthUser = (state: RootState) => state.auth.user
export const selectIsGuest = (state: RootState) => state.auth.user.isGuest
