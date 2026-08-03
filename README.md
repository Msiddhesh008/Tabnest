# Tabnest

Chrome Manifest V3 **New Tab** with floating liquid-glass boards over a custom background.

Data is persisted locally behind a swappable RTK Query base query so you can later point the same hooks at a REST or Supabase backend without changing component logic.

## Features

- Full-bleed **background image** upload (compressed, stored in `chrome.storage.local`)
- **Accent color** auto-extracted from the background (manual override available)
- **Pages / workspaces** via + beside page tabs (Add New Page)
- Floating **glass boards** packed with **CSS multi-column** layout (stack + side-by-side)
- Hover-only **ADD BOARD**
- **Add list** beside **Add link** on each board
- **Full drag-and-drop** for list rows and board items (`@dnd-kit`)
- Right icon rail for Search, Todos, Notes, Settings
- Framer Motion page transitions

## Stack

- React 19 + TypeScript + Vite
- Chrome Extension Manifest V3 (`@crxjs/vite-plugin`)
- Redux Toolkit + RTK Query + React Redux
- React Hook Form + Zod
- Tailwind CSS + shadcn/ui + Lucide + Framer Motion
- `@dnd-kit` for sortable lists

## Getting started

```bash
npm install
npm run dev
```

### Load the extension in Chrome

1. Run `npm run build` (or keep `npm run dev` running for HMR).
2. Open `chrome://extensions`.
3. Enable **Developer mode**.
4. Click **Load unpacked**.
5. Select the `dist` folder.
6. Open a new tab — Tabnest should replace the default New Tab page.
7. Use the bottom-left image button to upload a background.

## GitHub Pages (web demo)

This is still a Chrome extension. Pages hosts a **browser demo** of the UI (localStorage; not an installable extension).

```bash
npm run build:pages
```

Deploy is automatic via `.github/workflows/deploy-pages.yml` on push to `main`.

Live URL (after first successful deploy):

https://Msiddhesh008.github.io/Tabnest/

## Architecture

```
src/
  components/boards/   # GlassBoard, dialogs, background picker
  features/            # Redux slices + RTK Query APIs
  services/            # createApi + StorageService + localStorageBaseQuery
  layouts/NewTabLayout.tsx
  pages/DashboardPage.tsx  # boards canvas
```

### Swap Local Storage for a real backend

In `src/services/api.ts`, replace `localStorageBaseQuery` with `fetchBaseQuery({ baseUrl })`. Components stay unchanged.

## Storage

- Boards / links / lists / todos / notes / settings → `localStorage` via `StorageService`
- Background image → `chrome.storage.local` key `tabnest:backgroundImage` (fallback to `localStorage` in plain Vite)

## License

Private / unpublished.
