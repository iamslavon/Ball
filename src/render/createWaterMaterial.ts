import * as THREE from 'three';
import type { Wave } from '../physics/WaveField';

export interface WaterLook {
  readonly deep: number;
  readonly shallow: number;
  readonly skyZenith: number;
  readonly skyHorizon: number;
  readonly sun: number;
  readonly sunDirection: readonly [number, number, number];
  readonly sunSharpness: number;
  readonly sunIntensity: number;
  readonly fogNear: number;
  readonly fogFar: number;
  readonly rippleFade: readonly [number, number];
}

/** Foam left by splashes, drawn into the water surface itself (follows the waves). */
export interface FoamConfig {
  readonly slots: number; // splashes that can be visible at once
  readonly duration: number; // s
  readonly ringSpeed: number; // m/s, how fast the ring spreads
  readonly color: number;
}

/**
 * Procedural water, no textures:
 *  - vertex: Gerstner displacement (the same waves physics uses)
 *  - fragment: wave normal and height evaluated exactly per pixel at the
 *    undisplaced grid position (no faceting from the vertex grid), plus extra
 *    small ripples (normal only), fresnel sky reflection, sun glint, distance
 *    fog to the horizon colour.
 * Update `uniforms.uTime` every frame.
 */
export function createWaterMaterial(
  level: number,
  waves: readonly Wave[],
  ripples: readonly Wave[],
  look: WaterLook,
  foam: FoamConfig,
): THREE.ShaderMaterial {
  const packed = (ws: readonly Wave[]) => ws.map((w) => new THREE.Vector4(w.dx, w.dz, w.k, w.speed));
  const steep = (ws: readonly Wave[]) => ws.map((w) => w.steepness);

  return new THREE.ShaderMaterial({
    defines: { WAVES: waves.length, RIPPLES: ripples.length, SPLASHES: Math.max(1, foam.slots) },
    uniforms: {
      uTime: { value: 0 },
      uLevel: { value: level },
      uWave: { value: packed(waves) },
      uWaveSteep: { value: steep(waves) },
      uRipple: { value: packed(ripples) },
      uRippleSteep: { value: steep(ripples) },
      uDeep: { value: new THREE.Color(look.deep) },
      uShallow: { value: new THREE.Color(look.shallow) },
      uZenith: { value: new THREE.Color(look.skyZenith) },
      uHorizon: { value: new THREE.Color(look.skyHorizon) },
      uSun: { value: new THREE.Color(look.sun) },
      uSunDir: { value: new THREE.Vector3(...look.sunDirection).normalize() },
      uSunShape: { value: new THREE.Vector2(look.sunSharpness, look.sunIntensity) },
      uFog: { value: new THREE.Vector2(look.fogNear, look.fogFar) },
      uRippleFade: { value: new THREE.Vector2(...look.rippleFade) },
      // x, z, start time (wave clock), strength 0..1 (0 = empty slot)
      uSplash: { value: Array.from({ length: Math.max(1, foam.slots) }, () => new THREE.Vector4()) },
      uFoam: { value: new THREE.Vector2(foam.duration, foam.ringSpeed) },
      uFoamColor: { value: new THREE.Color(foam.color) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uLevel;
      uniform vec4 uWave[WAVES];        // dir.x, dir.z, k, speed
      uniform float uWaveSteep[WAVES];
      varying vec3 vWorld;  // displaced surface point (view direction, fog)
      varying vec2 vGrid;   // undisplaced grid point: interpolates exactly, so the fragment can evaluate waves precisely

      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vec2 p = w.xz;
        vGrid = p;
        vec3 d = vec3(0.0);
        for (int i = 0; i < WAVES; i++) {
          vec4 wv = uWave[i];
          float a = uWaveSteep[i] / wv.z;
          float f = wv.z * (dot(wv.xy, p) - wv.w * uTime);
          d.x += wv.x * a * cos(f);
          d.y += a * sin(f);
          d.z += wv.y * a * cos(f);
        }
        w.xyz += d;
        w.y += uLevel;
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uLevel;
      uniform vec4 uWave[WAVES];
      uniform float uWaveSteep[WAVES];
      uniform vec4 uRipple[RIPPLES];
      uniform float uRippleSteep[RIPPLES];
      uniform vec3 uDeep, uShallow, uZenith, uHorizon, uSun, uSunDir;
      uniform vec2 uSunShape, uFog, uRippleFade;
      uniform vec4 uSplash[SPLASHES];
      uniform vec2 uFoam; // duration, ring speed
      uniform vec3 uFoamColor;
      varying vec3 vWorld;
      varying vec2 vGrid;

      // White water from splashes: churn at the centre, then a ring spreading out, broken up by the surface normal
      float splashFoam(vec2 p, vec3 N) {
        float foam = 0.0;
        for (int i = 0; i < SPLASHES; i++) {
          vec4 s = uSplash[i];
          float age = uTime - s.z;
          if (s.w <= 0.0 || age < 0.0 || age > uFoam.x) continue;
          float life = 1.0 - age / uFoam.x;
          float d = distance(p, s.xy);
          float radius = 0.45 + age * uFoam.y;
          float width = 0.18 + age * 0.35;
          float ring = 1.0 - smoothstep(0.0, width, abs(d - radius));
          float churn = (1.0 - smoothstep(0.0, 0.55 + age * 0.8, d)) * (1.0 - smoothstep(0.0, 0.6, age));
          foam += (ring * 0.75 + churn) * s.w * life * life;
        }
        float breakup = smoothstep(-0.15, 0.25, N.x * 1.7 + N.z * 1.3 + 0.08); // patchy, not a clean ring
        return clamp(foam * (0.45 + 0.55 * breakup), 0.0, 1.0);
      }

      // Gerstner tangent/binormal contribution (GPU Gems 1, ch. 1); returns height
      float addWave(vec4 wv, float s, vec2 p, inout vec3 T, inout vec3 B) {
        float f = wv.z * (dot(wv.xy, p) - wv.w * uTime);
        float sn = sin(f), cs = cos(f);
        T += vec3(-wv.x * wv.x * s * sn, wv.x * s * cs, -wv.x * wv.y * s * sn);
        B += vec3(-wv.x * wv.y * s * sn, wv.y * s * cs, -wv.y * wv.y * s * sn);
        return s / wv.z * sn;
      }

      void main() {
        vec2 p = vGrid;
        vec3 toCam = cameraPosition - vWorld;
        float dist = length(toCam);
        float near = 1.0 - smoothstep(uRippleFade.x, uRippleFade.y, dist); // fine detail only up close

        vec3 T = vec3(1.0, 0.0, 0.0), B = vec3(0.0, 0.0, 1.0);
        float h = 0.0;
        for (int i = 0; i < WAVES; i++) h += addWave(uWave[i], uWaveSteep[i], p, T, B);
        for (int i = 0; i < RIPPLES; i++) addWave(uRipple[i], uRippleSteep[i] * near, p, T, B);
        vec3 N = normalize(cross(B, T));

        vec3 V = normalize(toCam);
        float ndv = max(dot(N, V), 0.0);
        float fresnel = 0.02 + 0.98 * pow(1.0 - ndv, 5.0);

        vec3 R = reflect(-V, N);
        vec3 sky = mix(uHorizon, uZenith, clamp(R.y, 0.0, 1.0));

        float crest = clamp(h * 2.0, 0.0, 1.0);
        vec3 body = mix(uShallow, uDeep, ndv) + uShallow * crest * 0.25;

        vec3 sun = uSun * pow(max(dot(R, uSunDir), 0.0), uSunShape.x) * uSunShape.y;
        vec3 col = mix(body, sky, fresnel) + sun;
        col = mix(col, uFoamColor, splashFoam(p, N) * 0.85);

        col = mix(col, uHorizon, smoothstep(uFog.x, uFog.y, dist));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}
