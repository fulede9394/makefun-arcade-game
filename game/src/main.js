// Ember Courier entry point: fixed-timestep loop, screen state machine
// (title -> play -> game over -> instant restart) and the deterministic
// ?shot= scenes used for screenshots. No network, no storage, no libraries.
import { COURIER_CONFIG } from './config.js';
import { createCourierInput } from './input.js';
import { createCourierAudio } from './audio.js';
import { createCourierWorld, STEP_SECONDS } from './world.js';
import { renderCourierFrame, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageCourierShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') || '7', 10);
const seed = Number.isFinite(seedParam) ? seedParam : 7;

canvas.width = COURIER_CONFIG.fieldWidth;
canvas.height = COURIER_CONFIG.fieldHeight;

const input = createCourierInput(canvas);
const audio = createCourierAudio();
const courier = createCourierWorld(seed);
const world = courier.state;

let screen = SCREEN_TITLE;
let lastTime = performance.now();
let accumulator = 0;
let announcedScore = -1;

function playEventSounds(events) {
  for (const event of events) {
    if (event === 'pickup') audio.pickup(world.combo);
    else if (event === 'risky') audio.risky();
    else if (event === 'nearmiss') audio.nearMiss();
    else if (event === 'hit') audio.hit();
    else if (event === 'wave') audio.waveClear();
    else if (event === 'over') audio.gameOver();
  }
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / 960, window.innerHeight / 540);
  canvas.style.width = `${Math.floor(960 * scale)}px`;
  canvas.style.height = `${Math.floor(540 * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// Deterministic screenshot mode: stage one scene and paint exactly one frame.
const shotName = params.get('shot');
if (shotName !== null) {
  const staged = stageCourierShot(shotName, courier);
  screen = staged.screen;
  world.best = staged.best;
  renderCourierFrame(ctx, world, screen, world.time);
  document.title = `Ember Courier — ${shotName}`;
} else {
  window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  window.addEventListener('keydown', () => audio.unlock(), { once: true });

  function frame(now) {
    const elapsed = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;
    accumulator += elapsed;
    while (accumulator >= STEP_SECONDS) {
      accumulator -= STEP_SECONDS;
      if (screen === SCREEN_TITLE) {
        courier.ambientStep(STEP_SECONDS);
        if (input.consumeStartPress()) {
          audio.unlock();
          audio.launch();
          courier.resetRun();
          screen = SCREEN_PLAY;
        }
      } else if (screen === SCREEN_PLAY) {
        const events = courier.step(STEP_SECONDS, input.steerDirection());
        playEventSounds(events);
        if (world.score !== announcedScore) {
          announcedScore = world.score;
          statusLine.textContent = `Score ${world.score}, wave ${world.wave}, ${world.lives} lives.`;
        }
        if (world.over) screen = SCREEN_OVER;
      } else if (screen === SCREEN_OVER) {
        if (input.consumeRestartPress()) {
          audio.launch();
          courier.resetRun();
          screen = SCREEN_PLAY;
        }
      }
    }
    renderCourierFrame(ctx, world, screen, world.time);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
