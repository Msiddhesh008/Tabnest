import { defineManifest } from '@crxjs/vite-plugin'

export default defineManifest({
  manifest_version: 3,
  name: 'Tabnest',
  description: 'A polished New Tab productivity dashboard for bookmarks, todos, and notes.',
  version: '1.0.0',
  icons: {
    '16': 'icons/icon-16.png',
    '32': 'icons/icon-32.png',
    '48': 'icons/icon-48.png',
    '128': 'icons/icon-128.png',
  },
  chrome_url_overrides: {
    newtab: 'index.html',
  },
  permissions: ['storage'],
})
