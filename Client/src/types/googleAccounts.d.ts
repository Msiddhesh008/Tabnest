/** Minimal Google Identity Services (GIS) OAuth2 typings used by Tabnest web sign-in. */

interface GoogleTokenResponse {
  access_token?: string
  error?: string
  error_description?: string
}

interface GoogleTokenClientConfig {
  client_id: string
  scope: string
  callback: (response: GoogleTokenResponse) => void
  error_callback?: (error: { type?: string; message?: string }) => void
  prompt?: string
}

interface GoogleTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void
}

interface GoogleAccountsOAuth2 {
  initTokenClient: (config: GoogleTokenClientConfig) => GoogleTokenClient
}

interface GoogleAccounts {
  oauth2: GoogleAccountsOAuth2
}

interface GoogleGsiClient {
  accounts: GoogleAccounts
}

interface Window {
  google?: GoogleGsiClient
}
