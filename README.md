# Cricmind frontend

React 19 + Vite + Tailwind 4 + Redux Toolkit (RTK Query) client for the
[Cricmind backend](https://github.com/rahulm682/Cricmind-backend): an AI cricket analyst (chat → SQL → answers and charts), player
profiles, live scores and news.

## Run it

```bash
cp .env.example .env     # VITE_API_BASE_URL -> your backend (default http://localhost:7000)
npm install
npm run dev              # http://localhost:5173  (the backend allows this origin when DEBUG=True)
```

| Script | What it does |
|---|---|
| `npm run dev` / `build` / `preview` | Vite dev server / production build / serve the build |
| `npm run lint` | ESLint |
| `npm test` | Unit tests for the pure logic (`node --test`, no extra dependencies) |

## Deploying (Vercel)

Set `VITE_API_BASE_URL` to your backend URL, and add the Vercel domain to the backend's
`CORS_ALLOWED_ORIGINS`. `vercel.json` already rewrites all routes to `index.html` and sets security and
cache headers.

## How it is organised

```
src/
  services/baseQuery.js   fetch + silent JWT refresh (single-flight, rotating refresh tokens)
  services/cricketApi.js  every backend endpoint as an RTK Query hook
  features/authSlice.js   session state; store.js clears all cached data on sign-out
  hooks/useChatManager.js chat state (optimistic, temp ids -> server ids)
  utils/                  pure, unit-tested helpers (errors, chat turn flow, CSV, history)
  components/             chat, auth, layout, players, live, news, data (charts), account, common
```

Key behaviours worth knowing:

* **Sessions** – access tokens are short-lived; on a 401 the app refreshes once (even if many requests fail at
  the same moment), stores the *new* refresh token, and replays the request. A dead refresh token signs you out.
  Signing out clears every cached response, blacklists the refresh token server-side, and signs out other tabs.
* **Chats** – a new chat has a temporary local id; the server's id replaces it after the first save.
  Failed answers show an inline error and are never saved or sent back as context.
* **Errors** – `utils/errors.js` turns backend errors (validation lists, rate limits with `retry_after`,
  AI outages, network failures) into readable messages.
* **Security note** – tokens live in `localStorage` (standard for SPAs, but readable by any script that runs on
  the page). Keep dependencies updated and avoid rendering untrusted HTML.
