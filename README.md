# Sharma Ji's Viva Board (Team Bluff Busters)

## Run
1. Install Node.js 20.6 or newer.
2. Get a free API key from https://aistudio.google.com/apikey
3. Copy `.env.example` to `.env` and paste your key.
4. `npm install`
5. `npm run dev`, then open http://localhost:5173

## Notes
- `server.js`: Gemini calls, scoring and verdict. The key stays on the server.
- `src/App.tsx`: all three screens.
- Sessions are kept in memory, so restarting the server ends a viva.
- Gemini's free tier is rate limited; each viva makes about 6 calls.
