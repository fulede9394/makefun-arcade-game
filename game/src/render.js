// Ember Courier rendering: every sprite is drawn with canvas paths — no
// images, no fonts from outside game/. The HUD is big and high-contrast so
// it stays readable when the screenshot is shrunk: SCORE across the top,
// lives as skiff icons in the top-left corner, WAVE in the top-right.
import { COURIER_CONFIG } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function drawStarfield(ctx, world, time) {
  for (const nebula of world.nebulae) {
    const gradient = ctx.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.r);
    gradient.addColorStop(0, nebula.color);
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(nebula.x, nebula.y, nebula.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const star of world.stars) {
    const alpha = 0.45 + 0.45 * Math.sin(star.twinkle + time);
    ctx.fillStyle = `rgba(220, 235, 255, ${alpha.toFixed(2)})`;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
}

function drawSkiff(ctx, x, y, radius, tilt, flame, ghost) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  if (ghost) ctx.globalAlpha = 0.45;
  if (flame) {
    ctx.fillStyle = '#ff9d2e';
    ctx.beginPath();
    ctx.moveTo(-6, radius * 0.55);
    ctx.lineTo(0, radius * (1.1 + Math.random() * 0.5));
    ctx.lineTo(6, radius * 0.55);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: amber nose, teal canopy, dark keel.
  ctx.fillStyle = '#ffb13d';
  ctx.beginPath();
  ctx.moveTo(0, -radius);
  ctx.lineTo(radius * 0.85, radius * 0.55);
  ctx.lineTo(radius * 0.35, radius * 0.85);
  ctx.lineTo(-radius * 0.35, radius * 0.85);
  ctx.lineTo(-radius * 0.85, radius * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#12283a';
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.55);
  ctx.lineTo(radius * 0.4, radius * 0.1);
  ctx.lineTo(-radius * 0.4, radius * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7de3ff';
  ctx.beginPath();
  ctx.arc(0, -radius * 0.2, radius * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawParcel(ctx, parcel) {
  ctx.save();
  ctx.translate(parcel.x, parcel.y);
  ctx.rotate(Math.sin(parcel.spin) * 0.2);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
  glow.addColorStop(0, 'rgba(255, 196, 77, 0.55)');
  glow.addColorStop(1, 'rgba(255, 196, 77, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffc44d';
  ctx.strokeStyle = '#8a5a00';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.rect(-11, -11, 22, 22);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#ff5c8a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(0, 11);
  ctx.moveTo(-11, 0);
  ctx.lineTo(11, 0);
  ctx.stroke();
  ctx.restore();
}

function drawRock(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.rot);
  ctx.fillStyle = '#8d97a8';
  ctx.strokeStyle = '#4a5261';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < rock.vertices.length; i += 1) {
    const angle = (i / rock.vertices.length) * Math.PI * 2;
    const radius = rock.r * rock.vertices[i];
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.arc(-rock.r * 0.3, -rock.r * 0.3, rock.r * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMine(ctx, mine) {
  ctx.save();
  ctx.translate(mine.x, mine.y);
  const blink = 0.5 + 0.5 * Math.sin(mine.pulse);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
  glow.addColorStop(0, `rgba(255, 70, 70, ${0.25 + blink * 0.3})`);
  glow.addColorStop(1, 'rgba(255, 70, 70, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c22e2e';
  ctx.strokeStyle = '#ff8a8a';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * mine.r * 0.7, Math.sin(angle) * mine.r * 0.7);
    ctx.lineTo(Math.cos(angle) * (mine.r + 7), Math.sin(angle) * (mine.r + 7));
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, mine.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = blink > 0.5 ? '#ff2d2d' : '#ffb3b3';
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, world) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(`SCORE ${String(world.score).padStart(6, '0')}`, 480, 10);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('EMBER COURIER', 480, 48);

  // Lives: little skiffs in the top-left corner.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('LIVES', 16, 14);
  for (let i = 0; i < world.lives; i += 1) {
    drawSkiff(ctx, 34 + i * 34, 52, 11, 0, false, false);
  }

  // Wave number in the top-right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#7de3ff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave}`, 944, 12);
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(`PARCELS ${world.parcelsCollected}/${world.waveTarget}`, 944, 40);

  // Combo meter under the score.
  if (world.combo > 1 && world.comboTimer > 0) {
    const width = 180;
    const fraction = world.comboTimer / COURIER_CONFIG.comboWindowSeconds;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff9d5c';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(`COMBO x${Math.min(world.combo, COURIER_CONFIG.comboCap)}`, 480, 68);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(480 - width / 2, 92, width, 6);
    ctx.fillStyle = '#ff9d5c';
    ctx.fillRect(480 - width / 2, 92, width * fraction, 6);
  }
}

function drawBanner(ctx, world) {
  if (world.waveBannerTimer <= 0 || world.over) return;
  const alpha = Math.min(1, world.waveBannerTimer);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave}`, 480, 180);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(`Collect ${world.waveTarget} parcels — chain them for a combo!`, 480, 236);
  ctx.restore();
}

function drawPopups(ctx, world) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px system-ui, sans-serif';
  for (const popup of world.popups) {
    ctx.globalAlpha = Math.max(0, 1 - popup.age / popup.life);
    ctx.fillStyle = popup.color;
    ctx.fillText(popup.text, popup.x, popup.y - popup.age * 34);
  }
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(5, 8, 18, 0.62)';
  ctx.fillRect(0, 0, 960, 540);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText('EMBER COURIER', 480, 120);
  ctx.fillStyle = '#7de3ff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Deliver the glow. Dodge the rocks.', 480, 192);
  ctx.fillStyle = '#ffffff';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('Grab glowing parcels — chain pickups for a combo multiplier.', 480, 250);
  ctx.fillText('Graze a rock for a NEAR MISS bonus. Grab parcels close to', 480, 278);
  ctx.fillText('rocks for a RISKY bonus. Mine-drones hunt you from Wave 3.', 480, 306);
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('ARROWS / WASD or MOUSE to fly   •   SPACE or CLICK to launch', 480, 366);
  ctx.fillStyle = '#ffffff';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('3 lives  •  R restarts instantly  •  M mutes sound', 480, 404);
  if (world.best > 0) {
    ctx.fillStyle = '#7de3ff';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(`BEST SCORE ${world.best}`, 480, 446);
  }
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(5, 8, 18, 0.72)';
  ctx.fillRect(0, 0, 960, 540);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6a4d';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText('GAME OVER', 480, 120);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(world.causeOfDeath || 'Your run has ended.', 480, 192);
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(`FINAL SCORE ${world.score}`, 480, 240);
  ctx.fillStyle = '#7de3ff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave}  •  BEST ${Math.max(world.best, world.score)}`, 480, 296);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press R or CLICK to fly again', 480, 356);
}

export function renderCourierFrame(ctx, world, screen, time) {
  ctx.fillStyle = '#0a0e1a';
  ctx.fillRect(0, 0, 960, 540);
  drawStarfield(ctx, world, time);
  for (const parcel of world.parcels) if (parcel.active) drawParcel(ctx, parcel);
  for (const rock of world.rocks) if (rock.active) drawRock(ctx, rock);
  for (const mine of world.mines) if (mine.active) drawMine(ctx, mine);
  for (const particle of world.particles) {
    ctx.globalAlpha = Math.max(0, 1 - particle.age / particle.life);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const player = world.player;
  const blink = world.invulnerableTimer > 0 && Math.floor(time * 12) % 2 === 0;
  if (screen !== SCREEN_TITLE && !world.over) {
    const tilt = Math.max(-0.4, Math.min(0.4, player.vx / 900));
    drawSkiff(ctx, player.x, player.y, player.r, tilt, true, blink);
  }
  drawPopups(ctx, world);
  if (screen !== SCREEN_TITLE) drawHud(ctx, world);
  if (screen === SCREEN_PLAY) drawBanner(ctx, world);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world);
  if (screen === SCREEN_OVER) drawGameOver(ctx, world);
}
