# Tabnest Client (Chrome MV3 New Tab)

```bash
cp .env.example .env
# Set VITE_API_URL and VITE_GOOGLE_CLIENT_ID (see Server/README.md)

npm install
npm run build          # extension → dist/
# Load unpacked: chrome://extensions → Client/dist
```

Google Sign-In is in **Settings → Profile**. Boards/todos/notes stay local for now.
