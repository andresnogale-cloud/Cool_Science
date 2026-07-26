# Vesper ✦ Your Night, Perfected

An AI nightlife planner. Pick your city, mood, music, budget, and a special mode
(Group, Date, Latin Party, After Hours…) and Vesper builds a timed night-out
itinerary. It also ships an AI Bartender that invents a custom cocktail for any
vibe, plus a "For Bars" partner page.

Built with React + Vite. AI generation is powered by the Claude API through a
serverless function (`api/generate.js`) so the API key never reaches the browser.

## Run locally

```bash
npm install
npm run dev
```

The Vite dev server serves the UI. The `/api/generate` endpoint is a
Vercel-style serverless function, so for full local functionality run it with
`vercel dev` (or deploy — see below). Without the API available, the UI still
works but plan/drink generation will show an error message.

## Deploy (Vercel)

1. Import the repo into Vercel — it auto-detects Vite and picks up `api/generate.js`.
2. Add the `ANTHROPIC_API_KEY` environment variable in the project settings.
3. Deploy.

## Structure

- `index.html` — entry page
- `src/main.jsx` — React bootstrap
- `src/App.jsx` — the whole app (planner, AI bartender, venue page, Vesper Pass upsell)
- `api/generate.js` — serverless proxy to the Claude Messages API
