import * as CANNON from 'cannon-es';
import { DisposableBag, type Disposable } from '../core/Disposable';
import type { FixedUpdatable, FrameUpdatable } from '../core/GameLoop';
import type { LevelDef } from '@shared/levels/LevelDef';
import { levelBounds, type Bounds } from '@shared/levels/footprint';
import { Block, type BlockConfig, type BlockMaterials } from './Block';
import { Gate, type GateConfig, type GateMaterials } from './Gate';
import { LevelRoot } from './LevelRoot';
import { Platform, type PlatformConfig } from './Platform';
import { Wall, type WallConfig, type WallMaterials } from './Wall';
import type { WorldContext } from './WorldContext';

export type { Bounds };

export interface LevelConfig {
  readonly platform: PlatformConfig;
  readonly gate: GateConfig;
  readonly wall: WallConfig;
  readonly block: BlockConfig;
  /** True if something will move the level (waves, …). */
  readonly movable: boolean;
}

/**
 * Everything built from one `LevelDef`, as one rigid whole (`root`).
 * Extra behaviours (e.g. floating) are attached from outside.
 * Disposing it frees all of its resources.
 */
export class Level implements FixedUpdatable, FrameUpdatable, Disposable {
  readonly root: LevelRoot;
  /** In pass order; gates[0] is start/finish. */
  readonly gates: readonly Gate[];
  readonly bounds: Bounds;
  private readonly behaviours: FixedUpdatable[] = [];
  private readonly resources = new DisposableBag();
  private readonly tmp = new CANNON.Vec3();

  constructor(
    ctx: WorldContext,
    materials: BlockMaterials & GateMaterials & WallMaterials,
    readonly def: LevelDef,
    cfg: LevelConfig,
  ) {
    this.root = this.resources.add(new LevelRoot(ctx, cfg.movable)); // first in → disposed last
    for (const p of def.platforms) {
      this.resources.add(new Platform(this.root, materials, p, cfg.platform));
    }
    for (const w of def.walls ?? []) this.resources.add(new Wall(this.root, materials, w, cfg.wall));
    for (const b of def.blocks ?? []) this.resources.add(new Block(this.root, materials, b, cfg.block));
    this.gates = def.gates.map((g, i) =>
      this.resources.add(new Gate(this.root, materials, g, cfg.gate, i === 0, this.root.body)),
    );
    this.bounds = levelBounds(def, cfg.block.rampRunPerHeight);
  }

  attach(behaviour: FixedUpdatable): void {
    this.behaviours.push(behaviour);
  }

  /** World position of a level-local point (e.g. on a surface). */
  surfacePoint(x: number, y: number, z: number): CANNON.Vec3 {
    return this.root.body.pointToWorldFrame(this.tmp.set(x, y, z), new CANNON.Vec3());
  }

  fixedUpdate(dt: number): void {
    for (const b of this.behaviours) b.fixedUpdate(dt);
  }

  frameUpdate(): void {
    this.root.frameUpdate();
  }

  dispose(): void {
    this.resources.dispose();
  }
}
