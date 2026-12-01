// Deterministic screenshot scenes behind ?shot=start|play|action|over.
// Each scene plays the real rules forward from a fresh seeded world, steered
// by a simple autopilot (chase the nearest parcel, swerve away from the
// closest rock or mine), so every frame is what a real game looks like and
// the same seed always gives the same frame.
import { COURIER_CONFIG } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 22;
const ACTION_SECONDS = 28;
const OVER_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

// The play pilot looks far ahead and survives; the action pilot takes risks
// and racks up a combo; the game-over pilot looks only a moment ahead, so it
// is caught out once the field speeds up, as a hurried player is.
//
// The pilot scores nine candidate steering directions: each one is judged by
// how close the nearest rock or mine would come if the skiff flew that way
// for a third of a second, minus how far it leaves the ship from its parcel.
// A direction that would collide scores far below every safe one.
function autopilot(state, horizon, reckless) {
  const player = state.player;
  let parcel = null;
  for (const item of state.parcels) {
    if (item.active && (parcel === null || item.y > parcel.y)) parcel = item;
  }
  const targetX = parcel === null ? COURIER_CONFIG.fieldWidth / 2 : parcel.x;
  const targetY = parcel === null ? player.y : parcel.y;
  const lookAhead = Math.max(0.08, horizon * 0.42 - (reckless ? 0.1 : 0));
  const directions = [];
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    directions.push({ dx: Math.cos(angle), dy: Math.sin(angle) });
  }
  const toParcel = { dx: targetX - player.x, dy: targetY - player.y };
  const parcelLength = Math.hypot(toParcel.dx, toParcel.dy) || 1;
  directions.push({ dx: toParcel.dx / parcelLength, dy: toParcel.dy / parcelLength });
  let best = directions[8];
  let bestScore = -Infinity;
  for (const direction of directions) {
    const nextX = player.x + direction.dx * 320 * lookAhead;
    const nextY = player.y + direction.dy * 320 * lookAhead;
    let nearestThreat = Infinity;
    for (const threat of [...state.rocks, ...state.mines]) {
      if (!threat.active) continue;
      const threatX = threat.x + threat.vx * lookAhead;
      const threatY = threat.y + threat.vy * lookAhead;
      const gap = Math.hypot(threatX - nextX, threatY - nextY) - threat.r - player.r;
      if (gap < nearestThreat) nearestThreat = gap;
    }
    const parcelGap = Math.hypot(targetX - nextX, targetY - nextY);
    // Threats only matter while they are close (capped): beyond ~120px the
    // parcel chase must win, or the ship hides in a corner and scores nothing.
    let score = Math.min(nearestThreat, 120) * 1.5 - parcelGap * 1.5;
    if (nearestThreat < 55) score -= 600;
    if (score > bestScore) {
      bestScore = score;
      best = direction;
    }
  }
  return { dx: best.dx, dy: best.dy, byMouse: false };
}

export function stageCourierShot(name, courier) {
  const world = courier.state;
  courier.resetRun();
  if (name !== 'play' && name !== 'action' && name !== 'over') {
    for (let i = 0; i < START_SECONDS / (1 / 60); i += 1) courier.ambientStep(1 / 60);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const seconds = name === 'play' ? PLAY_SECONDS : name === 'action' ? ACTION_SECONDS : OVER_LIMIT_SECONDS;
  const reckless = name === 'action';
  const horizon = name === 'over' ? 0.2 : 0.8;
  for (let i = 0; i < seconds / SAMPLE; i += 1) {
    const events = courier.step(SAMPLE, autopilot(world, horizon, reckless));
    if (events.includes('over')) break;
  }
  const over = world.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.score };
}
