// Ember Courier tuning: one object holds every number the game balances on,
// so a wave or a score value is changed in exactly one place.
export const COURIER_CONFIG = {
  fieldWidth: 960,
  fieldHeight: 540,
  playerRadius: 16,
  playerAccel: 2600,
  playerMaxSpeed: 420,
  playerDrag: 0.88,
  startLives: 3,
  comboWindowSeconds: 3.0,
  comboCap: 8,
  parcelBasePoints: 50,
  riskyBonusPoints: 25,
  nearMissPoints: 25,
  nearMissRadius: 52,
  riskyRadius: 80,
  invulnerableSeconds: 2.0,
  waveBannerSeconds: 2.2,
  parcelsToClearWave: 6,
  parcelsPerExtraWave: 2,
  rockBaseSpeed: 70,
  rockSpeedPerWave: 14,
  mineUnlockWave: 3,
  spawnIntervalSeconds: 0.75,
  spawnIntervalFloor: 0.28,
  parcelChance: 0.38,
  mineChancePerWave: 0.06,
  starCount: 110,
};

// Wave table: how many rocks may be alive at once and how fast the field
// spawns, per wave. Readable escalation: more rocks, faster rocks, mines join.
export function waveTuning(wave) {
  return {
    maxRocks: Math.min(6 + wave * 3, 26),
    spawnInterval: Math.max(
      COURIER_CONFIG.spawnIntervalFloor,
      COURIER_CONFIG.spawnIntervalSeconds - wave * 0.07,
    ),
    rockSpeed: COURIER_CONFIG.rockBaseSpeed + wave * COURIER_CONFIG.rockSpeedPerWave,
    mineChance: wave >= COURIER_CONFIG.mineUnlockWave
      ? Math.min(0.12 + (wave - 3) * COURIER_CONFIG.mineChancePerWave, 0.34)
      : 0,
  };
}

// Points for one parcel at the current combo, before any risk bonus.
export function parcelPoints(combo) {
  const multiplier = Math.max(1, Math.min(combo, COURIER_CONFIG.comboCap));
  return COURIER_CONFIG.parcelBasePoints * multiplier;
}
