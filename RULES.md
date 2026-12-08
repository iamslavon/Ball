# Implementation rules

Every change to this project follows these rules. If a change can't, update this file first and say why.

## 1. SOLID

| Principle | What it means here |
|---|---|
| **S** — Single responsibility | One class = one job. `Ball` owns body + mesh. `BallController` turns input into force. `GameSession` runs level flow. `Hud` only displays. |
| **O** — Open/closed | Extend by **adding** a class, not editing existing ones. New win/lose condition → new `LevelRule`. New input device → new `DirectionInput`. New level → data in `shared/src/levels/levels.ts`. |
| **L** — Liskov | Any implementation of an interface is a drop-in replacement (e.g. `GamepadInput` for `KeyboardInput`). No `instanceof` checks on abstractions. |
| **I** — Interface segregation | Small interfaces: `FixedUpdatable`, `FrameUpdatable`, `Disposable`, `DirectionInput`, `ActionInput`, `LevelRule`, `RigidBodyLike`. Depend only on what you use. |
| **D** — Dependency inversion | Classes get dependencies via the constructor and depend on interfaces. **Only `main.ts` (composition root) creates concrete objects and wires them.** No singletons, no global state, no importing the config inside components. |

## 2. Reusable components

- A component knows nothing about the specific game or level. Config and data come in, behaviour comes out.
- Tuning values live only in `client/src/config/GameConfig.ts`; level layouts only in `shared/src/levels/`. No magic numbers in components.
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
- **Physics:** primitive shapes by default; trimesh only where the shape requires it (a small square around a hole, the cup). Large trimeshes make cannon-es push resting bodies around.
- **One source of truth for shared simulation:** e.g. `WaveField` drives both the water shader and buoyancy, so visuals and physics can't disagree.
- **Rendering:** pixel ratio capped; only the ball casts shadows; shadow map size comes from config.
- **Fixed timestep** (120 Hz) with a capped number of substeps, so a slow frame can't snowball.

## 4. Conventions

- TypeScript `strict`. One exported class per file; the file is named after the class.
- Folder per layer: `core`, `physics`, `render`, `audio`, `entities`, `gameplay`, `input`, `ui`, `config`, `levels`.
- Dependencies via npm (bundled and tree-shaken by Vite), no CDNs.

## 5. Workflow (git)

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
    main.ts                composition root: the only place that wires concrete classes
    config/GameConfig.ts   all tuning values
    core/                  GameLoop, EventBus, Disposable (engine-agnostic)
    physics/               PhysicsWorld, RigidBodyLike, ReferenceFrame, WaveField, FloatingMotion, Buoyancy
    render/                RenderContext, MaterialLibrary, textures
    audio/                 AudioEngine, synthesized sounds, noise buffers
    entities/              Ball, Level + LevelRoot (one rigid whole), Platform, Hole, Gate, GateMarker, WaterSurface, PulseEffect, SplashEffect
    gameplay/              GameSession, BallController, rules/ (incl. LapRaceRule: laps through gates)
    input/                 input interfaces, KeyboardInput, TiltInput (device tilt), TouchButtons, CombinedDirectionInput
    ui/                    Hud, MessageOverlay, LevelMenu, TapPrompt
editor/                    track editor (Vite); src/main.ts is its composition root
shared/src/levels/         track format (LevelDef) + built-in tracks; imported as `@shared/...` by client and editor
backend/                   ASP.NET Core API (src/Ball.Api): EF Core + SQLite, Dockerfile, docker-compose.yml
```

- `shared/` is plain data and types: no DOM, no three.js, no physics. Client and editor may import it; it imports nothing from them.
- Backend stores a track as JSON in the shared track format.
- Backend: one class per file, dependencies via DI (constructor injection), endpoints grouped per feature in `Endpoints/`.
