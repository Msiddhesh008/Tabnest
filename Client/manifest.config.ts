import { defineManifest } from '@crxjs/vite-plugin'

export default defineManifest({
  manifest_version: 3,
  name: 'Tabnest',
  description: 'A polished New Tab productivity dashboard for bookmarks, todos, and notes.',
  version: '1.0.0',
  // Stable extension ID (matches Client/dist.pem) for Google OAuth redirect URI.
  key: 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEApO0fmOY7uoaAqS/j/6yEK/ZJfaR8aVBP763JxeZblitt9gLAuLb5UWCJPKVcGlsC7/+OdNitwSFz7jH1foRt2N2wTSjE3JPVcy/6VwBV0kSGaEY7n47GVvNuVFMhWsoXB50jEgSDAbbUjao1W9wSvmuuQcsiuYUkqok323tyuaLkhUql3F6kXCe7BX9fVIu+j1fv3VM8nVjPZuVPIlQvzHLmTdYFEHvIffKELzJw8oag1TgVXUz8cYQztW2SnrkdLOqB8gqgRw90x3/KMrj4d72rqeF3lW1vK+WPNP2bYz3jtWz89nZ6sxmDVP+LPYQ+meN0X1yUIakPHqidQT0Y5wIDAQAB',
  icons: {
    '16': 'icons/icon-16.png',
    '32': 'icons/icon-32.png',
    '48': 'icons/icon-48.png',
    '128': 'icons/icon-128.png',
  },
  chrome_url_overrides: {
    newtab: 'index.html',
  },
  permissions: ['storage', 'identity'],
  host_permissions: ['http://localhost:3001/*', 'https://www.googleapis.com/*'],
  // Sign-in uses launchWebAuthFlow + Web OAuth client redirect URIs.
  // Do not add oauth2.client_id here unless it is a Chrome Extension-type client.
})
