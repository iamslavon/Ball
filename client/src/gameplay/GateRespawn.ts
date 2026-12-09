import type { Vec3Like } from '../physics/RigidBodyLike';
import type { GatePose } from '../entities/Gate';
import type { PassedGate } from './rules/LapRaceRule';
import type { RespawnPolicy } from './GameSession';

/** The track as far as respawning needs it. */
export interface RespawnTrack {
  readonly gates: readonly GatePose[];
  /** World point for a point in the level's frame (the level may move). */
  surfacePoint(x: number, y: number, z: number): Vec3Like;
}

/** Respawn just past the last gate passed, on the side the player went through; before the start gate, restart. */
export class GateRespawn implements RespawnPolicy {
  constructor(
    readonly delay: number,
    /** How far past the gate, meters. */
    private readonly distance: number,
    private readonly track: () => RespawnTrack | null,
    private readonly lastPassed: () => PassedGate | null,
  ) {}

  point(): Vec3Like | null {
    const track = this.track();
    const passed = this.lastPassed();
    if (!track || !passed) return null;
    const g = track.gates[passed.gate];
    const d = this.distance * passed.side;
    return track.surfacePoint(g.x + g.forwardX * d, g.y, g.z + g.forwardZ * d);
  }
}
