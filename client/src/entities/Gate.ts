import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import type { Disposable } from '../core/Disposable';
import type { GateDef } from '@shared/levels/LevelDef';
import type { ReferenceFrame } from '../physics/ReferenceFrame';
import type { Vec3Like } from '../physics/RigidBodyLike';
import type { LevelBuild } from './LevelRoot';

export interface GateConfig {
  /** Default opening width (between the posts). */
  readonly width: number;
  /** Opening height (plate top to the bar). */
  readonly height: number;
  /** Post and bar thickness. */
  readonly thickness: number;
  /** Threshold line on the floor between the posts (readable when the gate is seen edge-on). */
  readonly lineWidth: number;
  readonly startLineWidth: number;
}

export interface GateMaterials {
  readonly gateFrame: THREE.Material;
  readonly gateStart: THREE.Material;
}

/** Where a point is relative to a gate, in the level's frame. */
export interface GateReading {
  /** Signed distance along the gate's heading: the sign tells which side of the gate the point is on. */
  along: number;
  /** Signed distance sideways from the gate's center line. */
  lateral: number;
  /** Height above the surface the gate stands on. */
  rise: number;
}

export interface GateSensor {
  readonly halfWidth: number;
  /** Opening height (surface to the bar). */
  readonly height: number;
  /** Reading for a world point. Returns a reused object: read it before the next call. */
  sense(p: Vec3Like): Readonly<GateReading>;
}

/** Placement of a gate in the level's frame, for anything that marks it. */
export interface GatePose {
  readonly x: number;
  /** Surface height it stands on. */
  readonly y: number;
  readonly z: number;
  /** Rotation about Y that turns local −z into the pass direction. */
  readonly yaw: number;
  /** Pass direction on the ground (unit vector), in the level's frame. */
  readonly forwardX: number;
  readonly forwardZ: number;
  readonly halfWidth: number;
  readonly height: number;
}

/**
 * A drone-racing style gate: two posts, a bar and a line on the floor. Posts collide, the bar is
 * out of the ball's reach and is visual only. Tells where a point is
 * relative to it (which side, how far off center); counting passes is gameplay's job.
 * Works in the level's local frame, so it keeps working when the level moves.
 */
export class Gate implements GateSensor, GatePose, Disposable {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly forwardX: number;
  readonly forwardZ: number;
  readonly halfWidth: number;
  readonly height: number;
  private readonly group = new THREE.Group();
  private readonly geometries: THREE.BufferGeometry[];
  private readonly world = new CANNON.Vec3();
  private readonly local = new CANNON.Vec3();
  private readonly reading: GateReading = { along: 0, lateral: 0, rise: 0 };

  constructor(
    build: LevelBuild,
    materials: GateMaterials,
    def: GateDef,
    cfg: GateConfig,
    isStart: boolean,
    private readonly frame: ReferenceFrame,
  ) {
    const h = THREE.MathUtils.degToRad(def.heading);
    const w = def.width ?? cfg.width;
    const t = cfg.thickness;
    const H = cfg.height;
    this.x = def.x;
    this.y = def.y ?? 0;
    this.z = def.z;
    this.yaw = -h; // local x → (cos h, sin h) sideways, local −z → (sin h, −cos h) forward
    this.halfWidth = w / 2;
    this.height = H;
    this.forwardX = Math.sin(h);
    this.forwardZ = -Math.cos(h);

    const material = isStart ? materials.gateStart : materials.gateFrame;
    const postGeometry = new THREE.BoxGeometry(t, H + t, t).translate(0, (H + t) / 2, 0);
    const barGeometry = new THREE.BoxGeometry(w + 2 * t, t, t).translate(0, H + t / 2, 0);
    const lineGeometry = new THREE.PlaneGeometry(w, isStart ? cfg.startLineWidth : cfg.lineWidth)
      .rotateX(-Math.PI / 2)
      .translate(0, 0.01, 0);
    this.geometries = [postGeometry, barGeometry, lineGeometry];
    const postOffset = w / 2 + t / 2;
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(postGeometry, material);
      post.position.x = side * postOffset;
      post.receiveShadow = true;
      this.group.add(post);
    }
    this.group.add(new THREE.Mesh(barGeometry, material), new THREE.Mesh(lineGeometry, material));
    this.group.position.set(def.x, this.y, def.z);
    this.group.rotation.y = this.yaw;
    build.visuals.add(this.group);

    const orientation = new CANNON.Quaternion().setFromAxisAngle(new CANNON.Vec3(0, 1, 0), this.yaw);
    const postShape = new CANNON.Box(new CANNON.Vec3(t / 2, (H + t) / 2, t / 2)); // shared by both posts
    const sideX = Math.cos(h) * postOffset;
    const sideZ = Math.sin(h) * postOffset;
    build.addCollision(
      [-1, 1].map((side) => ({
        shape: postShape,
        offset: new CANNON.Vec3(def.x + side * sideX, this.y + (H + t) / 2, def.z + side * sideZ),
        orientation,
      })),
    );
  }

  sense(p: Vec3Like): Readonly<GateReading> {
    this.world.set(p.x, p.y, p.z);
    const l = this.frame.pointToLocalFrame(this.world, this.local);
    const dx = l.x - this.x;
    const dz = l.z - this.z;
    this.reading.along = dx * this.forwardX + dz * this.forwardZ;
    this.reading.lateral = -dx * this.forwardZ + dz * this.forwardX;
    this.reading.rise = l.y - this.y;
    return this.reading;
  }

  /** Collision shapes go away with the level's body. */
  dispose(): void {
    this.group.removeFromParent();
    for (const g of this.geometries) g.dispose();
  }
}
