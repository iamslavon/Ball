# Ball

Browser 3D game: race the ball through gates — three laps, gates in order.

| Folder | What | Stack |
|---|---|---|
| `client/` | The game (deployed to GitHub Pages) | Three.js + cannon-es, TypeScript, Vite |
| `editor/` | Track editor (skeleton) | TypeScript, Vite |
| `shared/` | Track format, used by client and editor | TypeScript |
| `backend/` | API, later multiplayer (SignalR) and admin | ASP.NET Core, EF Core, SQLite |

## Client

Requires Node.js 20+.

```
cd client
npm install
npm run dev        # http://localhost:5173, live reload
                   # tracks come from the backend: start it first (see Backend)
npm run build      # typecheck + production build into client/dist/
```

Controls: arrows accelerate / brake · R: restart · L or Esc: track list · H: controls help · M: mute (also on the toolbar buttons)

## Editor

```
cd editor
npm install
npm run dev        # http://localhost:5174
```

## Backend

Requires .NET 10 SDK.

```
cd backend
dotnet run --project src/Ball.Api                                  # http://localhost:5080, /health
dotnet tool restore
dotnet ef migrations add <Name> --project src/Ball.Api             # after changing the model
docker compose up --build                                          # http://localhost:8080, DB in the ball-data volume
```

The database is created and migrated on startup.

## Google sign-in

Playing needs no account; signing in (Google only) is for things that belong to a player, such as saved times.

1. [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → create a project → **OAuth consent screen** (External; app name, support email) → **Credentials → Create credentials → OAuth client ID** → type **Web application**.
2. **Authorized JavaScript origins:** `http://localhost` and `http://localhost:5173` (and later the production origin, e.g. `https://iamslavon.github.io`). No redirect URIs needed.
3. Put the client ID (it is public, not a secret) in two places:
   - `client/.env.local`: `VITE_GOOGLE_CLIENT_ID=<id>` (copy `client/.env.example`); without it the game shows no sign-in
   - `backend/src/Ball.Api/appsettings.json` → `Auth:GoogleClientId`

The backend signs its own access tokens with `Auth:JwtSigningKey` (32+ characters). Development uses the key in `appsettings.Development.json`; anywhere else set a random secret, e.g. `JWT_SIGNING_KEY` in `backend/.env` for docker compose (the API refuses to start without one).

## Where things are

- Tuning: `client/src/config/GameConfig.ts`
- Track format: `shared/src/levels/`; tracks themselves are made in the editor and stored on the backend
- Rules for writing code: [RULES.md](RULES.md)
