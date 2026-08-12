import type { AuthSession, AuthUser } from '@/features/auth/types'
import { STORAGE_KEYS } from '@/services/storage/keys'

const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '')

const GOOGLE_CLIENT_ID =
  (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() || ''

const SCOPES = [
  'openid',
  'email',
  'profile',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
].join(' ')

/** Drive backup only — app-created files (no Tabnest server). */
const DRIVE_SCOPES = 'https://www.googleapis.com/auth/drive.file'

const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client'

let gsiLoadPromise: Promise<void> | null = null

export function hasChromeIdentity(): boolean {
  return typeof chrome !== 'undefined' && Boolean(chrome.identity?.launchWebAuthFlow)
}

function parseHashParams(url: string): URLSearchParams {
  const hash = url.includes('#') ? url.slice(url.indexOf('#') + 1) : ''
  const query = url.includes('?') && !hash ? url.slice(url.indexOf('?') + 1) : ''
  return new URLSearchParams(hash || query)
}

function requireClientId(): string {
  if (!GOOGLE_CLIENT_ID) {
    throw new Error(
      'Missing VITE_GOOGLE_CLIENT_ID. Add your Google OAuth Web client ID to Client/.env',
    )
  }
  return GOOGLE_CLIENT_ID
}

function loadGsiClient(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Sign-In is only available in the browser'))
  }
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve()
  }
  if (gsiLoadPromise) return gsiLoadPromise

  gsiLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SCRIPT_SRC}"]`)
    if (existing) {
      existing.addEventListener('load', () => resolve())
      existing.addEventListener('error', () =>
        reject(new Error('Failed to load Google Identity Services')),
      )
      if (window.google?.accounts?.oauth2) resolve()
      return
    }

    const script = document.createElement('script')
    script.src = GIS_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => {
      gsiLoadPromise = null
      reject(new Error('Failed to load Google Identity Services'))
    }
    document.head.appendChild(script)
  })

  return gsiLoadPromise
}

/** Web / Pages: Google Identity Services token client (popup). */
async function getGoogleAccessTokenWeb(
  scope: string,
  prompt: '' | 'consent' | 'select_account' = '',
): Promise<string> {
  const clientId = requireClientId()
  await loadGsiClient()

  const oauth2 = window.google?.accounts?.oauth2
  if (!oauth2) {
    throw new Error('Google Identity Services failed to initialize')
  }

  return new Promise<string>((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope,
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(
            new Error(
              response.error_description ||
                response.error ||
                'Google sign-in was cancelled or failed',
            ),
          )
          return
        }
        resolve(response.access_token)
      },
      error_callback: (error) => {
        reject(
          new Error(
            error.message ||
              error.type ||
              'Google sign-in popup was blocked or closed',
          ),
        )
      },
    })
    client.requestAccessToken({ prompt })
  })
}

/** Extension: chrome.identity.launchWebAuthFlow + Web OAuth redirect. */
async function getGoogleAccessTokenExtension(scope: string): Promise<string> {
  const clientId = requireClientId()
  const redirectUri = chrome.identity.getRedirectURL()
  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  authUrl.searchParams.set('client_id', clientId)
  authUrl.searchParams.set('response_type', 'token')
  authUrl.searchParams.set('redirect_uri', redirectUri)
  authUrl.searchParams.set('scope', scope)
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

/**
 * Get a Google OAuth access token (profile/email — for Tabnest sign-in).
 * Extension → chrome.identity; website / preview → GIS token client popup.
 */
export async function getGoogleAccessToken(): Promise<string> {
  requireClientId()
  if (hasChromeIdentity()) {
    return getGoogleAccessTokenExtension(SCOPES)
  }
  return getGoogleAccessTokenWeb(SCOPES, 'select_account')
}

/**
 * Get a Google OAuth access token with Drive file scope (client-only backup).
 * Prompts for Drive permission when not yet granted.
 */
export async function getGoogleDriveAccessToken(): Promise<string> {
  requireClientId()
  if (hasChromeIdentity()) {
    return getGoogleAccessTokenExtension(DRIVE_SCOPES)
  }
  try {
    return await getGoogleAccessTokenWeb(DRIVE_SCOPES, '')
  } catch {
    return getGoogleAccessTokenWeb(DRIVE_SCOPES, 'consent')
  }
}

export async function exchangeGoogleToken(accessToken: string): Promise<AuthSession> {
  if (!API_URL) {
    throw new Error('Missing VITE_API_URL. Set your Tabnest API base URL in Client/.env')
  }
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
  if (!API_URL) {
    throw new Error('Missing VITE_API_URL')
  }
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
