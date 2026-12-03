export const owlView = { width: 400, height: 360 } as const;

export const owlGeometry = {
  eyeLeft: { x: 142, y: 212 },
  eyeRight: { x: 258, y: 212 },
  irisRadius: 42,
  socketRadius: 52,
  tuftOriginLeft: { x: 128, y: 132 },
} as const;

export const owlTokens = {
  pupil: { min: 12, dark: 26, max: 36, lockBonus: 4, alarm: 36 },
  lid: { travel: 120, relaxed: 0.86, awake: 1, wide: 1.1, lost: 0.95 },
  disc: { sleeping: 0.12, idle: 0.18, stirring: 0.22, locked: 0.45, alarm: 0.85 },
  breathing: { amplitude: 0.015, periodSeconds: 4, sleepingPeriodSeconds: 5 },
  look: { shiftX: 0.035, shiftY: 0.025, eyeShiftX: 11, eyeShiftY: 7, discShiftX: 4, discShiftY: 3, squash: 0.05 },
  roll: { maxDegrees: 15, offsetDegrees: 11, velocityDegrees: 3 },
  tufts: { raise: 5, tiltDegrees: 7 },
  timing: {
    wakingMs: 3200,
    lostMs: 3000,
    swayMs: 800,
    swayAmplitude: 0.22,
    holdMinSeconds: 4,
    holdMaxSeconds: 9,
    membraneMinSeconds: 6,
    membraneMaxSeconds: 14,
    membraneSweepMs: 720,
    stirFreezeMs: 1500,
    maxFrameSeconds: 0.05,
  },
  springs: {
    idle: 12,
    locked: 38,
    glance: 140,
    stir: 260,
    lost: 9,
    alarm: 55,
    roll: 70,
    reducedFactor: 0.45,
  },
} as const;
