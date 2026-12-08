import type * as THREE from 'three';
import * as CANNON from 'cannon-es';
import type { Level, LevelConfig } from '@game/entities/Level';
import type { LevelDef } from '@shared/levels/LevelDef';

/**
 * Shows the track exactly as the game builds it: it rebuilds the game's own Level on every change.
 * Tracks are small (tens of pieces), so a rebuild per change is cheap.
 */
export class TrackPreview {
  private level: Level | null = null;
  private readonly player = new CANNON.Body({ mass: 1 }); // only for holes; never simulated here

  constructor(
    private readonly createLevel: (def: LevelDef, cfg: LevelConfig, player: CANNON.Body) => Level,
    private readonly cfg: LevelConfig,
  ) {}

  /** The track's meshes, for finding the surface under the pointer. */
  get visuals(): THREE.Object3D | null {
    return this.level?.root.visuals ?? null;
  }

  show(def: LevelDef): void {
    this.level?.dispose();
    this.level = this.createLevel(def, this.cfg, this.player);
    this.level.frameUpdate(); // put the visuals where the (static) body is
  }

  dispose(): void {
    this.level?.dispose();
    this.level = null;
  }
}
