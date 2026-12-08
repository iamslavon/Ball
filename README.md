# Ball

Browser 3D prototype: race the ball through gates — three laps, gates in order. Three.js + cannon-es, TypeScript, Vite.

## Run

Requires Node.js 20+.

```
npm install
npm run dev        # http://localhost:5173, live reload
npm run build      # typecheck + production build into dist/
```

## Controls

Arrows: accelerate / brake · R: restart · Enter: next level · L or Esc: level list · M: mute

## Where things are

- Tuning: `src/config/GameConfig.ts`
- Levels: `src/levels/levels.ts`
- Rules for writing code: [RULES.md](RULES.md)
