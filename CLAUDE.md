# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Install all dependencies (run once)
npm run install:all

# Development (runs both server and client simultaneously)
npm run dev

# Build for production
npm run build        # builds client/dist/

# Run production server (serves built React app)
npm start
```

Individual processes:
```bash
cd server && npm run dev    # Express on port 3001 (with nodemon)
cd client && npm run dev    # Vite on port 5173
```

## Architecture

This is a monorepo with a Node.js/Express backend and a React/Vite frontend.

**Runtime flow:**
- In development: Vite proxies `/api` and `/uploads` to Express on port 3001
- In production: Express serves `client/dist/` as static files and handles the `*` catch-all for React Router

### Backend (`server/`)

- `index.js` — entry point; loads `.env`, creates `uploads/` dir, mounts routes, calls `initDB()`
- `db.js` — mysql2 connection pool + `initDB()` which auto-creates all tables on startup
- `middleware/auth.js` — `requireAuth` (JWT required), `optionalAuth` (JWT optional), `requireAdmin`
- `routes/auth.js` — `/api/auth/{register,login,me}`. First registered user becomes admin automatically.
- `routes/images.js` — upload (multer disk storage, UUID filenames), list, delete. Files stored in `server/uploads/`
- `routes/sequences.js` — CRUD for sequences + `sequence_images`. Uses DB transactions for save operations.
- `routes/users.js` — admin-only user management

**Database schema** (auto-created): `users`, `images`, `sequences`, `sequence_images`. Foreign keys cascade on delete.

**`.env` location:** project root (one level above `server/`). Loaded with `require('dotenv').config({ path: '../.env' })`.

### Frontend (`client/src/`)

- `App.tsx` — React Router v6 routes. Protected routes use `<ProtectedRoute>` which renders `<Outlet>`
- `context/AuthContext.tsx` — JWT stored in `localStorage`. Validates token on load via `/api/auth/me`
- `api.ts` — fetch-based API client; reads `Authorization: Bearer` token from localStorage automatically
- `types.ts` — shared TypeScript types

**Key pages:**
- `Home.tsx` — public sequence listing, playable without login
- `Game.tsx` — fetches sequence and renders `<GameBoard>`
- `MyImages.tsx` — upload (drag-and-drop + file picker), delete, 20-image limit
- `SequenceEditor.tsx` — create/edit sequences with drag-to-reorder image list
- `Admin.tsx` — user management table (admin only)

### Game Logic (`components/GameBoard.tsx`)

The core game component. Key design:
- Image is rendered as CSS `background-image` inside a padding-top aspect-ratio container
- Grid overlay uses CSS `display: grid` positioned absolutely over the image
- Each cell is a dark `div` that fades to `opacity: 0` when revealed
- Reveal order is a Fisher-Yates shuffle of all cell indices

**Stale closure pattern:** `revealedCountRef` and `revealOrderRef` mirror their state counterparts so `setInterval` callbacks can read current values without capturing stale state.

**Timer architecture:**
- `unlimited` mode: single `useEffect` on mount, increments `elapsed`
- `per_image` mode: `useEffect` with `imageIndex` dependency, resets each image
- `total` mode: single `useEffect` on mount, decrements shared `remaining`

**Grid size calculation:**
```
cols = round(sqrt(targetCells * aspectRatio))
rows = round(targetCells / cols)
```
Targets: coarse=25, medium=64, fine=100 cells.

## Environment Variables

```
DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME  # MySQL connection
JWT_SECRET                                          # Min. 32 chars in production
PORT                                                # Express port (default 3001)
NODE_ENV                                            # 'production' enables static file serving
```

## Deployment Notes

- Run `npm run build` to build the client, then `npm start` to serve everything from Express
- `server/uploads/` must be a persistent directory (not reset on deploy)
- MySQL database must exist before first start; tables are auto-created by `initDB()`
- Set `NODE_ENV=production` so Express serves `client/dist/` and the `*` catch-all activates
