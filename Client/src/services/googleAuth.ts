import type { AuthSession, AuthUser } from '@/features/auth/types'
import { STORAGE_KEYS } from '@/services/storage/keys'

const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ||
  'http://localhost:3001'

const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() || ''

const SCOPES = [
  'openid',
  'email',
  'profile',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
].join(' ')

function hasChromeIdentity(): boolean {
  return typeof chrome !== 'undefined' && Boolean(chrome.identity?.launchWebAuthFlow)
}

function parseHashParams(url: string): URLSearchParams {
  const hash = url.includes('#') ? url.slice(url.indexOf('#') + 1) : ''
  const query = url.includes('?') && !hash ? url.slice(url.indexOf('?') + 1) : ''
  return new URLSearchParams(hash || query)
}

/**
 * Get a Google OAuth access token via chrome.identity.launchWebAuthFlow.
 * Uses a Web application OAuth client + redirect https://<ext-id>.chromiumapp.org/
 */
export async function getGoogleAccessToken(): Promise<string> {
  if (!GOOGLE_CLIENT_ID) {
    throw new Error(
      'Missing VITE_GOOGLE_CLIENT_ID. Add your Google OAuth Web client ID to Client/.env',
    )
  }

  if (!hasChromeIdentity()) {
    throw new Error('Google Sign-In requires the Tabnest Chrome extension (chrome.identity).')
  }

  // Do NOT use getAuthToken here — that requires a "Chrome Extension" OAuth client type.
  // We use a Web client + launchWebAuthFlow.
  const redirectUri = chrome.identity.getRedirectURL()
  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  authUrl.searchParams.set('client_id', GOOGLE_CLIENT_ID)
  authUrl.searchParams.set('response_type', 'token')
  authUrl.searchParams.set('redirect_uri', redirectUri)
  authUrl.searchParams.set('scope', SCOPES)
  authUrl.searchParams.set('prompt', 'select_account')

  const responseUrl = await new Promise<string>((resolve, reject) => {
    chrome.identity.launchWebAuthFlow(
      { url: authUrl.toString(), interactive: true },
      (response) => {
        if (chrome.runtime.lastError || !response) {
          const msg = chrome.runtime.lastError?.message || 'Google auth cancelled'
          reject(
            new Error(
              `${msg}\n\nRedirect URI used by this extension:\n${redirectUri}\n\nAdd that EXACT string (with trailing /) under Authorized redirect URIs for your Web OAuth client.`,
            ),
          )
          return
        }
        resolve(response)
      },
    )
  })

  const params = parseHashParams(responseUrl)
  const accessToken = params.get('access_token')
  if (!accessToken) {
    const err = params.get('error') || params.get('error_description')
    throw new Error(
      err
        ? `Google auth error: ${err}`
        : `Google did not return an access token.\nRedirect URI: ${redirectUri}`,
    )
  }
  return accessToken
}

export async function exchangeGoogleToken(accessToken: string): Promise<AuthSession> {
  const res = await fetch(`${API_URL}/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ accessToken }),
  })
  const data = (await res.json()) as { token?: string; user?: AuthUser; message?: string }
  if (!res.ok || !data.token || !data.user) {
    throw new Error(data.message || 'Google sign-in failed')
  }
  return {
    token: data.token,
    user: { ...data.user, isGuest: false },
  }
}

export async function fetchAuthMe(token: string): Promise<AuthUser> {
  const res = await fetch(`${API_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const data = (await res.json()) as { user?: AuthUser; message?: string }
  if (!res.ok || !data.user) {
    throw new Error(data.message || 'Session expired')
  }
  return { ...data.user, isGuest: false }
}

export function saveAuthSession(session: AuthSession) {
  localStorage.setItem(
    STORAGE_KEYS.auth,
    JSON.stringify({ token: session.token, user: session.user }),
  )
}

export function loadAuthSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.auth)
    if (!raw) return null
    const parsed = JSON.parse(raw) as AuthSession
    if (!parsed?.token || !parsed?.user?.id) return null
    return { token: parsed.token, user: { ...parsed.user, isGuest: false } }
  } catch {
    return null
  }
}

export function clearAuthSession() {
  localStorage.removeItem(STORAGE_KEYS.auth)
}

export async function signInWithGoogle(): Promise<AuthSession> {
  const accessToken = await getGoogleAccessToken()
  const session = await exchangeGoogleToken(accessToken)
  saveAuthSession(session)
  return session
}

export function signOutLocal() {
  clearAuthSession()
  if (hasChromeIdentity() && chrome.identity.clearAllCachedAuthTokens) {
    chrome.identity.clearAllCachedAuthTokens(() => undefined)
  }
}

export { API_URL, GOOGLE_CLIENT_ID }
