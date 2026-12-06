
# Sudoku

A Sudoku web app built with Next.js. Four modes (Classic, Zen, Time Attack, Daily Challenge), dark mode, notes, hints, stats and a day streak.

Progress is saved on the device automatically. If Supabase is configured, players can also create an account so their games and stats follow them across devices.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. To test on your phone, connect it to the same Wi-Fi and open `http://<your-computer-IP>:3000`.

## Turn on accounts (Supabase)

1. Create a project at https://supabase.com.
2. **SQL Editor → New query**, paste everything from `supabase/schema.sql`, and run it.
3. **Project Settings → API**: copy the Project URL and the `anon` (or "publishable") key.
4. Copy `.env.example` to `.env.local` and fill in both values. Restart `npm run dev`.
5. **Authentication → URL Configuration**: set *Site URL* to your deployed address (e.g. your Vercel URL) and add `http://localhost:3000` to *Redirect URLs*. The confirmation e-mail links use these.
6. On Vercel, add the same two variables under **Project Settings → Environment Variables** and redeploy.

Without these variables the app still works as a local-only game.

Never put the `service_role` / secret key in this project; only the public `anon`/publishable key belongs here. Row Level Security (in `schema.sql`) is what keeps each player's data private.

## How saving works

- `src/lib/gameStorage.ts`: local storage layer. One saved game **per mode**, stats, completed daily dates.
- `src/lib/cloudSync.ts` + `src/lib/merge.ts`: when signed in, local progress is merged with the cloud copy on sign-in (newest game per mode wins, counters keep the higher value) and uploaded every few seconds while playing.
- `src/components/AuthContext.tsx`: sign in / sign up / sign out and the sync scheduler.
