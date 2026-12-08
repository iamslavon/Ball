# Ball

Browser 3D game: race the ball through gates — three laps, gates in order.

| Folder | What | Stack |
|---|---|---|
| `client/` | The game (deployed to GitHub Pages) | Three.js + cannon-es, TypeScript, Vite |
| `editor/` | Track editor (skeleton) | TypeScript, Vite |
| `shared/` | Track format and built-in tracks, used by client and editor | TypeScript |
| `backend/` | API, later multiplayer (SignalR) and admin | ASP.NET Core, EF Core, SQLite |

## Client

Requires Node.js 20+.

```
cd client
npm install
npm run dev        # http://localhost:5173, live reload
npm run build      # typecheck + production build into client/dist/
```

Controls: arrows accelerate / brake · R: restart · Enter: next level · L or Esc: level list · M: mute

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

## Where things are

- Tuning: `client/src/config/GameConfig.ts`
- Track format and built-in tracks: `shared/src/levels/`
- Rules for writing code: [RULES.md](RULES.md)
