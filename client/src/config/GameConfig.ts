/** All tuning values. Components receive only the slice they need. */
export const GameConfig = {
  loop: {
    fixedStep: 1 / 120,
    maxSubSteps: 10,
  },
  physics: {
    gravity: -32, // ~3× real; higher = heavier, snappier falls
    friction: 0.6,
    restitution: 0.05,
  },
  ball: {
    radius: 0.5,
    mass: 1,
    linearDamping: 0.05, // air drag — how fast the ball coasts to a stop
    angularDamping: 0.15, // rolling resistance
  },
  tilt: {
    maxTilt: 20, // deg from the starting pose for full push
    deadZone: 2, // deg ignored around it
  },
  drive: {
    accel: 12, // m/s² while an arrow is held ("gas pedal")
    maxSpeed: 8, // m/s — no more push past this speed in that direction
  },
  level: {
    plateThickness: 0.5,
    rimMargin: 0.1, // precise collision only this far around a hole; flat boxes elsewhere
    loseY: -8,
  },
  hole: {
    cupDepth: 1.3, // ball diameter is 1
    pullDown: 40, // extra m/s² down while over the hole; 0 = pure physics
    pullIn: 25, // m/s² toward hole center while over it
    wallSegments: 24, // collision boxes around the cup wall
  },
  gate: {
    width: 2.4, // default opening; ball diameter is 1
    height: 1.6,
    thickness: 0.15,
    lineWidth: 0.08,
    startLineWidth: 0.4, // start/finish line
  },
  wall: {
    height: 0.8, // default; the ball is 1 m across
    thickness: 0.3,
  },
  block: {
    skirt: 0.5, // = level.plateThickness: reaches as deep as the plates
    rampRunPerHeight: 4, // default slope ≈ 14°; steeper ramps are hard to climb at gravity −32
    narrowWidth: 2.4,
    rampThickness: 0.4,
  },
  race: {
    laps: 3,
  },
  render: {
    fov: 50,
    background: 0xcfe1ea, // = water.look.skyHorizon
    maxPixelRatio: 2,
    shadowMapSize: 1024,
    shadowExtent: 15,
  },
  camera: {
    offset: [0, 11.2, 9.2] as const, // from the point it looks at; scale both to zoom, keeping the angle
    sunOffset: [6, 14, 4] as const,
    deadZone: 0.8, // m
    lookAhead: 0.3, // s of travel
    maxLead: 3, // m
    smoothing: 3.5, // 1/s
    zoomOutAtSpeed: 0.25, // 25 % farther at top speed
    zoomOutBackward: 0.2, // + up to 20 % more when rolling toward the camera
    zoomSmoothing: 1.5, // 1/s
  },
  water: {
    enabled: true,
    level: -0.42, // mean surface; the plate top is at 0, so 0.42 m sticks out
    // Gerstner waves: these move the water AND rock the platform
    waves: [
      { dirX: 1.0, dirZ: 0.35, wavelength: 13, steepness: 0.048 },
      { dirX: 0.6, dirZ: 1.0, wavelength: 8, steepness: 0.056 },
      { dirX: -0.4, dirZ: 1.0, wavelength: 5, steepness: 0.056 },
      { dirX: 1.0, dirZ: -0.7, wavelength: 3.2, steepness: 0.064 },
    ],
    size: 120, // m
    segments: 240, // vertex every 0.5 m
    // Surface detail for shading only (sparkle), no displacement
    ripples: { count: 10, minWavelength: 0.3, maxWavelength: 1.8, steepness: 0.06 },
    foam: {
      slots: 4, // splashes visible at once
      duration: 1.8, // s
      ringSpeed: 1.6, // m/s
      fullSpeed: 8, // m/s impact for the most foam
      color: 0xeef6f8,
    },
    look: {
      deep: 0x0b3442,
      shallow: 0x2a7f8f,
      skyZenith: 0x7fa9c4,
      skyHorizon: 0xcfe1ea,
      sun: 0xfff1d6,
      sunDirection: [-0.35, 0.55, -0.75] as const, // toward the sun; behind the scene so glints face the camera
      fogNear: 25,
      fogFar: 60,
      rippleFade: [12, 35] as const, // m: ripples fade out with distance (avoids flicker)
      sunSharpness: 300, // higher = smaller, sharper glints
      sunIntensity: 1.4,
    },
  },
  buoyancy: {
    density: 0.45, // relative to water; < 1 floats, and ≈ the share under water at rest
    drag: 6, // 1/s water resistance; lower = bouncier, can pop back out
    angularDrag: 4, // 1/s spin damping in water
    splashMinSpeed: 1, // m/s
    lostAtSubmerged: 0.1, // share under water that counts as overboard
  },
  float: {
    heaveFrequency: 2.2, // rad/s
    tiltFrequency: 1.4, // rad/s — lower = lazier, heavier rocking
    damping: 0.45,
    tiltScale: 1.2, // 0 = level, 1 = follows the averaged water slope, >1 = exaggerated (2+ can roll an idle ball overboard)
    loadTilt: 0, // rad per kg·m — ball weight tips the platform; > 0.0002 throws an idle ball off within ~15 s
    loadHeave: 0.01, // m per kg
    samples: 4, // water samples per side under the platform
  },
  effects: {
    marker: {
      fill: 0.85, // ring size relative to the opening
      ringWidth: 0.14, // relative to the ring radius
      pulseSpeed: 4, // rad/s
      pulseAmount: 0.06,
    },
    pulseDurationMs: 700,
    pulseGrowth: 1.8,
    splash: {
      droplets: 60,
      lifeMs: 1100,
      size: 0.09, // m, largest droplet radius
      spread: 0.45,
      launch: 0.75, // × impact speed
      maxLaunch: 7, // m/s
      gravityScale: 0.5, // droplets fall slower than the (exaggerated) game gravity
    },
  },
  audio: {
    masterVolume: 0.7,
    rolling: {
      maxGain: 0.5,
      minFreq: 10,
      maxFreq: 50,
      rumbleCutoff: 100,
      textureGain: 0.05,
      revolutionWobble: 0.2,
      smoothing: 0.07,
    },
    splash: {
      gain: 0.1,
      fullSpeed: 10, // m/s impact for full volume and size
      bubbles: 36, // at full speed
      bubbleFreq: [450, 2400] as const, // Hz
      bubbleSpread: 0.45, // s
    },
    hole: {
      clunkGain: 0.9,
      ringGain: 0.15,
      chimeGain: 0.05,
      chimeNotes: [880, 1320] as const, // A5 → E6 (a fifth up)
      chimeDelay: 0.12,
      chimeSpacing: 0.09,
    },
    gate: { gain: 0.05, notes: [880] as const, spacing: 0 },
    lap: { gain: 0.06, notes: [880, 1320] as const, spacing: 0.09 },
    finish: { gain: 0.07, notes: [880, 1109, 1320, 1760] as const, spacing: 0.1 }, // A major arpeggio
  },
  ui: {
    winMessageDelayMs: 600,
  },
  account: {
    nickname: { min: 2, max: 24 }, // same limits as the backend (User.MinNicknameLength / MaxNicknameLength)
  },
  online: {
    timeoutMs: 8000, // give up loading the tracks after this and say the server is unavailable
  },
} as const;

export type Config = typeof GameConfig;
