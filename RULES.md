# Implementation rules

Every change to this project follows these rules. If a change can't, update this file first and say why.

## 1. SOLID

| Principle | What it means here |
|---|---|
| **S** — Single responsibility | One class = one job. `Ball` owns body + mesh. `BallController` turns input into force. `GameSession` runs the race flow on the chosen track. `Hud` only displays. |
| **O** — Open/closed | Extend by **adding** a class, not editing existing ones. New win/lose condition → new `LevelRule`. New input device → new `DirectionInput`. New track → built in the editor and published on the backend. |
| **L** — Liskov | Any implementation of an interface is a drop-in replacement (e.g. `GamepadInput` for `KeyboardInput`). No `instanceof` checks on abstractions. |
| **I** — Interface segregation | Small interfaces: `FixedUpdatable`, `FrameUpdatable`, `Disposable`, `DirectionInput`, `ActionInput`, `LevelRule`, `RigidBodyLike`. Depend only on what you use. |
| **D** — Dependency inversion | Classes get dependencies via the constructor and depend on interfaces. **Only the composition roots (`startGame.ts` and `startAccount.ts` in the client, `main.ts` in the editor) create concrete objects and wire them.** No singletons, no global state, no importing the config inside components. |

## 2. Reusable components

- A component knows nothing about the specific game or level. Config and data come in, behaviour comes out.
- Tuning values live only in `client/src/config/GameConfig.ts`; track layouts only on the backend (made in the editor). No magic numbers in components.
- Gameplay code never touches the DOM. UI code never touches physics.
- Layers depend downward only: `ui`/`gameplay`/`audio` → `entities` → `physics`/`render` → `core`. `core` depends on nothing.
- Sounds depend on small source interfaces (e.g. `RollingSource`), never on `Ball` or physics directly.

## 3. Resources

- **Share, don't duplicate:** materials and textures come from `MaterialLibrary`; never `new Material()` per object.
- **Everything that allocates is `Disposable`:** geometries, bodies, listeners. Per-level objects go into the level's `DisposableBag`, and unloading the level frees them all.
- **No allocations in hot paths:** `fixedUpdate` and `frameUpdate` reuse preallocated vectors.
- **Touch the DOM only on change:** the HUD writes text only when the value changes.
- **Audio:** synthesize where possible (no files); noise buffers generated once and shared; `AudioContext` suspended while muted or tab hidden; sounds skip work when the context isn't running.
- **Idle effects are hidden** (`visible = false`), so they cost no draw calls.
- **Physics:** primitive shapes (boxes); avoid trimeshes: large ones make cannon-es push resting bodies around.
- **One source of truth for shared simulation:** e.g. `WaveField` drives both the water shader and buoyancy, so visuals and physics can't disagree.
- **Rendering:** pixel ratio capped; only the ball casts shadows; shadow map size comes from config.
- **Fixed timestep** (120 Hz) with a capped number of substeps, so a slow frame can't snowball.

## 4. Conventions

- TypeScript `strict`. One exported class per file; the file is named after the class.
- Folder per layer: `core`, `physics`, `render`, `audio`, `entities`, `gameplay`, `input`, `ui`, `config`, `levels`, `account`, `online`, `results`.
- Dependencies via npm (bundled and tree-shaken by Vite), no CDNs. One exception: Google Identity Services (`account/GoogleSignIn`) must be loaded from accounts.google.com; Google ships it only that way, and it is loaded only when sign-in is configured.

## 5. Backend (.NET)

**Architecture:** simplified Clean Architecture, three projects. Dependencies point inward only: `Ball.Api` → `Ball.Application` → `Ball.Domain`.

| Project | What lives there |
|---|---|
| `Ball.Domain` | Entities and their rules (e.g. `Track.Create` validates). Depends on nothing. |
| `Ball.Application` | Use cases (one handler per use case, e.g. `ListTracksHandler`), DTOs, and the abstractions it needs (e.g. `ITrackRepository`). No EF Core, no ASP.NET. |
| `Ball.Api` | Composition root: controllers, DI wiring, config. `Persistence/` holds the EF Core + SQLite implementation (`BallDbContext`, repositories, migrations). There is no separate Infrastructure project yet; move `Persistence/` into one when the backend grows. |

**Rules for all new backend code:**

- **SOLID**, as in section 1: one responsibility per class, extend by adding classes, small interfaces, dependencies via constructor injection on abstractions.
- **Every change is covered by tests.** `tests/Ball.Domain.Tests`, `tests/Ball.Application.Tests` (unit, with test doubles), `tests/Ball.Api.Tests` (HTTP through the real API on an in-memory SQLite database).
- **Tests come from the goal, not from the code.** A test states what the feature must do (the requirement), never just what the current implementation happens to do. Never change a test only to make it pass; if a test is wrong, fix the requirement it states first.
- **TDD is the default:** write a failing test for the requirement, see it fail, then write the code that makes it pass, then refactor.
- `dotnet test backend/Ball.slnx` passes before any change is considered done.

## 6. Workflow (git)

- **All changes are made locally**, in the working tree only.
- **Edit and test right here, in this folder** (C:\Ball). No working in a separate copy or clone (e.g. in the cloud) and copying files over afterwards. Builds and test runs happen on this machine too.
- **Nothing is committed automatically.** A commit happens only when Viacheslav explicitly asks for it.
- **Nothing is ever pushed** unless he explicitly asks for that specific push.
- Before changing a file, start from its current version on disk; never overwrite his edits.
- **Commit messages:** a short description, one or two sentences. No over-documenting, no `Co-Authored-By` trailer, no session link.

## Structure

```
client/                    the game (Vite); deployed to GitHub Pages
  src/
    main.ts                entry: loads the published tracks from the backend (no built-in tracks), calls startGame and startAccount
    startGame.ts           composition root: the only place that wires concrete classes (also used by the editor's test drive)
    startAccount.ts        composition root for the player account (Google sign-in) and best times; main.ts calls it only with a backend and VITE_GOOGLE_CLIENT_ID
    online/                PublishedTracksApi, OnlineTracks (published tracks from the backend)
    results/               LeaderboardApi, LeaderboardSync (loads the player's saved best per track into PersonalBests, reports finished races)
    account/               AccountApi (backend), SessionStore (localStorage), GoogleSignIn (Google button), Account (signed-in state)
    config/GameConfig.ts   all tuning values
    core/                  GameLoop, EventBus, Disposable (engine-agnostic)
    physics/               PhysicsWorld, RigidBodyLike, ReferenceFrame, WaveField, FloatingMotion, Buoyancy
    render/                RenderContext, MaterialLibrary, textures
    audio/                 AudioEngine, synthesized sounds, noise buffers
    entities/              Ball, Level + LevelRoot (one rigid whole), Platform, Wall, Block, Gate, GateMarker, WaterSurface, PulseEffect, SplashEffect, GhostEffect
    gameplay/              GameSession, BallController, RaceTimer, Odometer, PersonalBests, GateRespawn, rules/ (incl. LapRaceRule: laps through gates)
    input/                 input interfaces, KeyboardInput, TiltInput (device tilt), ActionButtons (toolbar), CombinedDirectionInput
    ui/                    Hud, FinishPanel, Modal (+ TrackMenu, ControlsDialog), MessageOverlay, TapPrompt, AccountPanel
editor/                    track editor (Vite, port 5174); src/main.ts is its composition root
  src/model/               TrackEditor (all edits, undo/redo), TrackDoc, TrackSession (save/publish via API)
  src/view/                3D preview (the game's own Level), pick boxes, outlines, camera rig
  src/tools/               PointerTools (select/drag/draw)    src/ui/  panels    src/api/  backend client
  play.html + src/play.ts  test drive: runs the game's startGame() on the edited track
shared/src/levels/         track format (LevelDef) + footprint math; imported as `@shared/...` by client and editor
backend/                   .NET: src/Ball.Api, src/Ball.Application, src/Ball.Domain, tests/ (xUnit); EF Core + SQLite, Dockerfile, docker-compose.yml
```

- `shared/` is plain data, types and pure math: no DOM, no three.js, no physics. Client and editor may import it; it imports nothing from them.
- The editor imports the game as `@game/...` (alias to `client/src`) to show and test-drive tracks with the game's own code; the client never imports the editor. `client/src/startGame.ts` is the game's composition root (main.ts only picks the tracks).
- Track format changes stay backward compatible: new fields are optional with documented defaults, so stored tracks keep loading.
- Backend stores a track as JSON in the shared track format: a working copy (`Definition`) plus the copy players get (`PublishedDefinition`, set on publish). `/api/tracks` = published only; `/api/admin/tracks` = editor (drafts, create/update/publish; no auth yet).
- Accounts: players sign in with Google only. The client gets a Google ID token (Google Identity Services); `POST /api/auth/google` checks it (`IGoogleTokenValidator`), finds or creates the `User` (by Google `sub`) and returns the app's own JWT (`IAccessTokenIssuer`), sent as `Authorization: Bearer`. `/api/me` needs it. Playing never needs an account.
- Play: the player picks a track and races on it; there is no level progression. After the finish the Finish card offers Restart or the track list. Falling off doesn't end the race: after `respawn.delaySec` the ball comes back just past the last gate passed (see-through for a moment) and the clock keeps running.
- Leaderboards: one `TrackTime` per user and published track (table `Leaderboard`), holding the user's best total race time in ms; only a faster finish updates it. `GET /api/leaderboards/me` (all of the player's times), `GET`/`POST /api/leaderboards/{trackId}/me` (`LeaderboardController`). Times are trusted as sent (no anti-cheat yet).
- Backend: one class per file, dependencies via DI (constructor injection), HTTP API through `[ApiController]` controllers grouped by audience: `Controllers/Api/` for the public game API (e.g. `TracksController`), `Controllers/Admin/` for admin later; one controller per resource, no Minimal API endpoints; controllers stay thin and only call Application handlers. Request/response DTOs live in a `Models/` folder next to their controllers (`Controllers/Api/Models`, `Controllers/Admin/Models`).
