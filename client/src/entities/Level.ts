import * as CANNON from 'cannon-es';
import { DisposableBag, type Disposable } from '../core/Disposable';
import type { FixedUpdatable, FrameUpdatable } from '../core/GameLoop';
import type { LevelDef } from '@shared/levels/LevelDef';
import type { RigidBodyLike } from '../physics/RigidBodyLike';
import { Gate, type GateConfig, type GateMaterials } from './Gate';
import { Hole, type CupMaterials, type HoleConfig } from './Hole';
import { LevelRoot } from './LevelRoot';
import { Platform, type PlatformConfig, type PlatformMaterials } from './Platform';
import type { WorldContext } from './WorldContext';

export interface LevelConfig {
  readonly platform: PlatformConfig;
  readonly hole: HoleConfig;
  readonly gate: GateConfig;
  /** True if something will move the level (waves, …). */
  readonly movable: boolean;
}

/** Axis-aligned footprint on the ground plane (level-local). */
export interface Bounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/**
 * Everything built from one `LevelDef`, as one rigid whole (`root`).
 * Extra behaviours (e.g. floating) are attached from outside.
 * Disposing it frees all of its resources.
 */
export class Level implements FixedUpdatable, FrameUpdatable, Disposable {
  readonly root: LevelRoot;
  readonly hole: Hole | null;
  /** In pass order; gates[0] is start/finish. */
  readonly gates: readonly Gate[];
  readonly bounds: Bounds;
  private readonly behaviours: FixedUpdatable[] = [];
  private readonly resources = new DisposableBag();
  private readonly tmp = new CANNON.Vec3();

  constructor(
    ctx: WorldContext,
    materials: PlatformMaterials & CupMaterials & GateMaterials,
    readonly def: LevelDef,
    cfg: LevelConfig,
    player: RigidBodyLike,
    playerRadius: number,
  ) {
    this.root = this.resources.add(new LevelRoot(ctx, cfg.movable)); // first in → disposed last
    for (const p of def.platforms) {
      this.resources.add(new Platform(this.root, materials, p, cfg.platform, def.hole ?? null));
    }
    this.hole = def.hole
      ? this.resources.add(new Hole(this.root, materials, def.hole, cfg.hole, player, playerRadius, this.root.body))
      : null;
    this.gates = def.gates.map((g, i) =>
      this.resources.add(new Gate(this.root, materials, g, cfg.gate, i === 0, this.root.body)),
    );
    this.bounds = Level.boundsOf(def);
  }

  attach(behaviour: FixedUpdatable): void {
    this.behaviours.push(behaviour);
  }

  /** World position of a point on the plate surface (level-local x, z). */
  surfacePoint(x: number, z: number): CANNON.Vec3 {
    return this.root.body.pointToWorldFrame(this.tmp.set(x, 0, z), new CANNON.Vec3());
  }

  fixedUpdate(dt: number): void {
    for (const b of this.behaviours) b.fixedUpdate(dt);
    this.hole?.fixedUpdate(dt);
  }

  frameUpdate(): void {
    this.root.frameUpdate();
  }

  dispose(): void {
    this.resources.dispose();
  }

  private static boundsOf(def: LevelDef): Bounds {
    const ps = def.platforms;
    return {
      minX: Math.min(...ps.map((p) => p.x - p.w / 2)),
      maxX: Math.max(...ps.map((p) => p.x + p.w / 2)),
      minZ: Math.min(...ps.map((p) => p.z - p.d / 2)),
      maxZ: Math.max(...ps.map((p) => p.z + p.d / 2)),
    };
  }
}
