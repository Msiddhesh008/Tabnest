export interface AuthUser {
  id: string
  name: string
  email?: string
  picture?: string | null
  givenName?: string | null
  familyName?: string | null
  locale?: string | null
  emailVerified?: boolean
  hd?: string | null
  authProvider?: string
  googleId?: string | null
  isGuest: boolean
}

export interface AuthSession {
  token: string
  user: AuthUser
}
