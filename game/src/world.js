// Ember Courier world: the skiff, parcels, rocks, mine-drones, particles and
// waves. One rule: grab parcels, dodge everything else. Pickups chained
// within the combo window raise the multiplier; grazing a rock pays a
// near-miss bonus; a parcel grabbed with a rock close by pays a risk bonus.
import { COURIER_CONFIG, parcelPoints, waveTuning } from './config.js';
import { makeSeededRandom, randomRange } from './rng.js';

export const CAUSE_ROCK = 'Smashed by an asteroid';
export const CAUSE_MINE = 'Detonated by a mine-drone';
export const STEP_SECONDS = 1 / 60;

function makeRock(random, wave, speed) {
  const radius = randomRange(random, 14, 34);
  const vertices = [];
  const points = 8 + Math.floor(random() * 4);
  for (let i = 0; i < points; i += 1) vertices.push(randomRange(random, 0.72, 1.15));
  return {
    kind: 'rock',
    x: randomRange(random, 30, COURIER_CONFIG.fieldWidth - 30),
    y: -40 - random() * 120,
    vx: randomRange(random, -30, 30),
    vy: speed * randomRange(random, 0.7, 1.3),
    r: radius,
    rot: random() * Math.PI * 2,
    vr: randomRange(random, -1.4, 1.4),
    vertices,
    nearMissed: false,
    active: true,
  };
}

function makeParcel(random) {
  return {
    kind: 'parcel',
    x: randomRange(random, 40, COURIER_CONFIG.fieldWidth - 40),
    y: -30,
    vx: randomRange(random, -14, 14),
    vy: randomRange(random, 46, 80),
    r: 15,
    spin: random() * Math.PI * 2,
    glow: randomRange(random, 0.6, 1),
    active: true,
  };
}

function makeMine(random, speed) {
  return {
    kind: 'mine',
    x: randomRange(random, 40, COURIER_CONFIG.fieldWidth - 40),
    y: -30,
    vx: randomRange(random, -20, 20),
    vy: speed * randomRange(random, 0.5, 0.8),
    r: 17,
    pulse: random() * Math.PI * 2,
    active: true,
  };
}

function burstParticles(list, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const velocity = speed * (0.3 + Math.random() * 0.7);
    list.push({
      x, y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity,
      life: 0.5 + Math.random() * 0.4,
      age: 0,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}

export function createCourierWorld(seed = 1) {
  const random = makeSeededRandom(seed);
  const stars = [];
  for (let i = 0; i < COURIER_CONFIG.starCount; i += 1) {
    stars.push({
      x: random() * COURIER_CONFIG.fieldWidth,
      y: random() * COURIER_CONFIG.fieldHeight,
      size: randomRange(random, 0.6, 2.2),
      drift: randomRange(random, 6, 26),
      twinkle: random() * Math.PI * 2,
    });
  }
  // Fixed nebula blobs so the field has a signature amber-and-teal look.
  const nebulae = [
    { x: 150, y: 110, r: 190, color: 'rgba(255, 140, 40, 0.10)' },
    { x: 830, y: 420, r: 220, color: 'rgba(40, 180, 200, 0.09)' },
    { x: 700, y: 90, r: 150, color: 'rgba(255, 80, 120, 0.07)' },
  ];

  const world = {
    stars,
    nebulae,
    player: {
      x: COURIER_CONFIG.fieldWidth / 2,
      y: COURIER_CONFIG.fieldHeight - 90,
      vx: 0,
      vy: 0,
      r: COURIER_CONFIG.playerRadius,
    },
    rocks: [],
    parcels: [],
    mines: [],
    particles: [],
    popups: [],
    score: 0,
    best: 0,
    lives: COURIER_CONFIG.startLives,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    parcelsCollected: 0,
    waveTarget: COURIER_CONFIG.parcelsToClearWave,
    waveBannerTimer: 0,
    invulnerableTimer: 0,
    spawnTimer: 0,
    time: 0,
    causeOfDeath: '',
    over: false,
    events: [],
  };

  function resetRun() {
    world.player.x = COURIER_CONFIG.fieldWidth / 2;
    world.player.y = COURIER_CONFIG.fieldHeight - 90;
    world.player.vx = 0;
    world.player.vy = 0;
    world.rocks = [];
    world.parcels = [];
    world.mines = [];
    world.particles = [];
    world.popups = [];
    world.score = 0;
    world.lives = COURIER_CONFIG.startLives;
    world.wave = 1;
    world.combo = 0;
    world.comboTimer = 0;
    world.parcelsCollected = 0;
    world.waveTarget = COURIER_CONFIG.parcelsToClearWave;
    world.waveBannerTimer = COURIER_CONFIG.waveBannerSeconds;
    world.invulnerableTimer = 0;
    world.spawnTimer = 0.4;
    world.time = 0;
    world.causeOfDeath = '';
    world.over = false;
    world.events = [];
  }

  function addPopup(x, y, text, color) {
    world.popups.push({ x, y, text, color, age: 0, life: 1.1 });
  }

  function distanceToPlayer(entity) {
    const dx = entity.x - world.player.x;
    const dy = entity.y - world.player.y;
    return Math.hypot(dx, dy);
  }

  function collectParcel(parcel) {
    parcel.active = false;
    world.combo = world.comboTimer > 0 ? world.combo + 1 : 1;
    world.comboTimer = COURIER_CONFIG.comboWindowSeconds;
    const points = parcelPoints(world.combo);
    let gained = points;
    let risky = false;
    for (const rock of world.rocks) {
      if (rock.active && distanceToPlayer(rock) < COURIER_CONFIG.riskyRadius + rock.r) {
        risky = true;
        break;
      }
    }
    if (risky) gained += COURIER_CONFIG.riskyBonusPoints * Math.max(1, Math.min(world.combo, COURIER_CONFIG.comboCap));
    world.score += gained;
    world.parcelsCollected += 1;
    burstParticles(world.particles, parcel.x, parcel.y, '#ffc44d', 12, 160);
    addPopup(parcel.x, parcel.y - 18, `+${gained}${risky ? ' RISKY!' : ''}`, risky ? '#ff9d5c' : '#ffd97a');
    world.events.push(risky ? 'risky' : 'pickup');
    if (world.parcelsCollected >= world.waveTarget) {
      world.wave += 1;
      world.parcelsCollected = 0;
      world.waveTarget = COURIER_CONFIG.parcelsToClearWave
        + (world.wave - 1) * COURIER_CONFIG.parcelsPerExtraWave;
      world.waveBannerTimer = COURIER_CONFIG.waveBannerSeconds;
      world.events.push('wave');
    }
  }

  function loseLife(cause, x, y) {
    world.lives -= 1;
    world.combo = 0;
    world.comboTimer = 0;
    world.invulnerableTimer = COURIER_CONFIG.invulnerableSeconds;
    burstParticles(world.particles, x, y, '#ff6a4d', 26, 260);
    burstParticles(world.particles, x, y, '#ffd97a', 14, 180);
    world.events.push('hit');
    if (world.lives <= 0) {
      world.lives = 0;
      world.over = true;
      world.causeOfDeath = cause;
      world.best = Math.max(world.best, world.score);
      world.events.push('over');
    }
  }

  function spawnStep(dt) {
    const tuning = waveTuning(world.wave);
    world.spawnTimer -= dt;
    if (world.spawnTimer > 0) return;
    world.spawnTimer = tuning.spawnInterval * randomRange(random, 0.75, 1.25);
    const roll = random();
    const liveRocks = world.rocks.filter((rock) => rock.active).length;
    if (roll < COURIER_CONFIG.parcelChance || world.parcels.length === 0) {
      world.parcels.push(makeParcel(random));
    } else if (roll < COURIER_CONFIG.parcelChance + tuning.mineChance) {
      world.mines.push(makeMine(random, tuning.rockSpeed));
    } else if (liveRocks < tuning.maxRocks) {
      world.rocks.push(makeRock(random, world.wave, tuning.rockSpeed));
    } else {
      world.parcels.push(makeParcel(random));
    }
  }

  function moveEntity(entity, dt) {
    entity.x += entity.vx * dt;
    entity.y += entity.vy * dt;
    if (entity.x < -60 || entity.x > COURIER_CONFIG.fieldWidth + 60
      || entity.y > COURIER_CONFIG.fieldHeight + 60) {
      entity.active = false;
    }
  }

  function step(dt, steer) {
    world.time += dt;
    world.events = [];
    if (world.waveBannerTimer > 0) world.waveBannerTimer -= dt;
    if (world.invulnerableTimer > 0) world.invulnerableTimer -= dt;
    if (world.comboTimer > 0) {
      world.comboTimer -= dt;
      if (world.comboTimer <= 0) world.combo = 0;
    }

    const player = world.player;
    if (steer.byMouse) {
      const dx = steer.pointerX - player.x;
      const dy = steer.pointerY - player.y;
      const distance = Math.hypot(dx, dy);
      const speed = Math.min(COURIER_CONFIG.playerMaxSpeed, distance * 6);
      if (distance > 4) {
        player.vx = (dx / distance) * speed;
        player.vy = (dy / distance) * speed;
      } else {
        player.vx = 0;
        player.vy = 0;
      }
    } else {
      player.vx += steer.dx * COURIER_CONFIG.playerAccel * dt;
      player.vy += steer.dy * COURIER_CONFIG.playerAccel * dt;
      const drag = Math.pow(COURIER_CONFIG.playerDrag, dt * 60);
      player.vx *= drag;
      player.vy *= drag;
      const speed = Math.hypot(player.vx, player.vy);
      if (speed > COURIER_CONFIG.playerMaxSpeed) {
        player.vx = (player.vx / speed) * COURIER_CONFIG.playerMaxSpeed;
        player.vy = (player.vy / speed) * COURIER_CONFIG.playerMaxSpeed;
      }
    }
    player.x = Math.max(player.r, Math.min(COURIER_CONFIG.fieldWidth - player.r, player.x + player.vx * dt));
    player.y = Math.max(player.r + 40, Math.min(COURIER_CONFIG.fieldHeight - player.r, player.y + player.vy * dt));

    spawnStep(dt);

    for (const rock of world.rocks) {
      if (!rock.active) continue;
      rock.rot += rock.vr * dt;
      moveEntity(rock, dt);
      if (rock.x < rock.r) { rock.x = rock.r; rock.vx = Math.abs(rock.vx); }
      if (rock.x > COURIER_CONFIG.fieldWidth - rock.r) { rock.x = COURIER_CONFIG.fieldWidth - rock.r; rock.vx = -Math.abs(rock.vx); }
      const gap = distanceToPlayer(rock) - rock.r - player.r;
      if (!rock.nearMissed && gap > 0 && gap < COURIER_CONFIG.nearMissRadius - rock.r + 18 && rock.y > player.y - 10) {
        rock.nearMissed = true;
        world.score += COURIER_CONFIG.nearMissPoints;
        addPopup(player.x, player.y - 30, `NEAR MISS +${COURIER_CONFIG.nearMissPoints}`, '#7de3ff');
        world.events.push('nearmiss');
      }
    }
    for (const mine of world.mines) {
      if (!mine.active) continue;
      mine.pulse += dt * 5;
      // Mine-drones drift toward the skiff once they are on screen.
      if (mine.y > 0 && world.wave >= COURIER_CONFIG.mineUnlockWave) {
        const dx = player.x - mine.x;
        const dy = player.y - mine.y;
        const distance = Math.hypot(dx, dy) || 1;
        mine.vx += (dx / distance) * 26 * dt;
        mine.vy += (dy / distance) * 12 * dt;
      }
      moveEntity(mine, dt);
    }
    for (const parcel of world.parcels) {
      if (!parcel.active) continue;
      parcel.spin += dt * 2;
      moveEntity(parcel, dt);
    }

    if (world.invulnerableTimer <= 0) {
      for (const rock of world.rocks) {
        if (rock.active && distanceToPlayer(rock) < rock.r + player.r - 3) {
          rock.active = false;
          loseLife(CAUSE_ROCK, player.x, player.y);
          break;
        }
      }
      if (!world.over) {
        for (const mine of world.mines) {
          if (mine.active && distanceToPlayer(mine) < mine.r + player.r - 2) {
            mine.active = false;
            loseLife(CAUSE_MINE, player.x, player.y);
            break;
          }
        }
      }
    }
    if (!world.over) {
      for (const parcel of world.parcels) {
        if (parcel.active && distanceToPlayer(parcel) < parcel.r + player.r + 4) {
          collectParcel(parcel);
        }
      }
    }

    world.rocks = world.rocks.filter((rock) => rock.active);
    world.parcels = world.parcels.filter((parcel) => parcel.active);
    world.mines = world.mines.filter((mine) => mine.active);

    for (const particle of world.particles) {
      particle.age += dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= 0.98;
      particle.vy *= 0.98;
    }
    world.particles = world.particles.filter((particle) => particle.age < particle.life);
    for (const popup of world.popups) popup.age += dt;
    world.popups = world.popups.filter((popup) => popup.age < popup.life);

    return world.events;
  }

  // Ambient drift for the title screen: rocks and parcels float by, no deaths.
  function ambientStep(dt) {
    world.time += dt;
    spawnStep(dt);
    for (const rock of world.rocks) { if (rock.active) { rock.rot += rock.vr * dt; moveEntity(rock, dt); } }
    for (const parcel of world.parcels) { if (parcel.active) { parcel.spin += dt * 2; moveEntity(parcel, dt); } }
    for (const mine of world.mines) { if (mine.active) moveEntity(mine, dt); }
    world.rocks = world.rocks.filter((rock) => rock.active);
    world.parcels = world.parcels.filter((parcel) => parcel.active);
    world.mines = world.mines.filter((mine) => mine.active);
    for (const star of stars) {
      star.y += star.drift * dt;
      star.twinkle += dt * 2;
      if (star.y > COURIER_CONFIG.fieldHeight) star.y = 0;
    }
  }

  resetRun();
  return { state: world, resetRun, step, ambientStep, STEP_SECONDS };
}
