# Tabnest Client (Chrome MV3 New Tab + GitHub Pages)

```bash
cp .env.example .env
# Set VITE_API_URL and VITE_GOOGLE_CLIENT_ID (see Server/README.md)

npm install

# Extension (Chrome New Tab)
npm run build          # → dist-extension/
# Load unpacked: chrome://extensions → Client/dist-extension

# Web app (GitHub Pages)
npm run build:pages    # → dist-pages/
# Or both: npm run build:all
# Deploy: npm run deploy:pages
```

Google Sign-In is in **Settings → Profile**. Boards/todos/notes stay local for now.
