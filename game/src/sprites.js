// Hand-drawn sprites for everything on the island, in a soft 3/4 top-down view: each function
// paints one thing at screen coordinates. No image files: the look lives in this code.

const TAU = Math.PI * 2;

function shadow(g, x, y, rx, ry, a = 0.28) {
  g.fillStyle = `rgba(10,20,10,${a})`;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, TAU);
  g.fill();
}

export function drawTree(g, x, y, n, time, wind) {
  const sway = Math.sin(time * 1.3 + n.variant * 9) * (1.5 + wind * 3) + n.shake * Math.sin(time * 40) * 3;
  shadow(g, x + 6, y + 6, 26, 11);
  g.fillStyle = '#5b3a22';
  g.fillRect(x - 4, y - 14, 8, 20);
  const tall = 34 + n.variant * 10;
  const tiers = [[0, 26, '#2f6b3a'], [12, 21, '#3d8247'], [22, 14, '#4f9a55']];
  for (const [lift, w, c] of tiers) {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(x - w + sway * 0.3, y - 8 - lift);
    g.lineTo(x + w + sway * 0.3, y - 8 - lift);
    g.lineTo(x + sway, y - tall - lift * 0.6);
    g.closePath();
    g.fill();
  }
  g.fillStyle = 'rgba(255,255,220,0.12)';
  g.beginPath();
  g.moveTo(x + sway, y - tall - 13);
  g.lineTo(x + 12 + sway * 0.4, y - 28);
  g.lineTo(x + 4 + sway * 0.5, y - 26);
  g.fill();
}

export function drawStump(g, x, y) {
  shadow(g, x + 3, y + 3, 10, 5);
  g.fillStyle = '#6b4528';
  g.beginPath();
  g.ellipse(x, y, 8, 5, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#c79a63';
  g.beginPath();
  g.ellipse(x, y - 2, 6, 3.5, 0, 0, TAU);
  g.fill();
}

export function drawRock(g, x, y, n) {
  const s = 0.85 + n.variant * 0.35;
  const jx = n.shake * Math.sin(n.shake * 60) * 2;
  shadow(g, x + 4, y + 6, 20 * s, 8 * s);
  g.fillStyle = '#7d8189';
  g.beginPath();
  g.moveTo(x - 18 * s + jx, y + 4);
  g.lineTo(x - 12 * s + jx, y - 12 * s);
  g.lineTo(x + 3 * s + jx, y - 17 * s);
  g.lineTo(x + 17 * s + jx, y - 6 * s);
  g.lineTo(x + 15 * s + jx, y + 6);
  g.closePath();
  g.fill();
  g.fillStyle = '#a3a8b0';
  g.beginPath();
  g.moveTo(x - 10 * s + jx, y - 10 * s);
  g.lineTo(x + 3 * s + jx, y - 15 * s);
  g.lineTo(x + 9 * s + jx, y - 6 * s);
  g.lineTo(x - 4 * s + jx, y - 3 * s);
  g.closePath();
  g.fill();
}

export function drawBush(g, x, y, n, ripe) {
  shadow(g, x + 3, y + 5, 16, 6);
  g.fillStyle = '#2e6a34';
  for (const [dx, dy, r] of [[-7, -4, 9], [6, -5, 9], [0, -10, 9], [0, -2, 10]]) {
    g.beginPath();
    g.arc(x + dx, y + dy, r, 0, TAU);
    g.fill();
  }
  if (!ripe) return;
  g.fillStyle = '#c2365a';
  for (const [dx, dy] of [[-6, -6], [5, -9], [2, -2], [-1, -12], [8, -3]]) {
    g.beginPath();
    g.arc(x + dx, y + dy, 2.6, 0, TAU);
    g.fill();
  }
}

export function drawReeds(g, x, y, n, time, wind) {
  g.strokeStyle = '#b5ad55';
  g.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const bx = x - 8 + i * 3.2;
    const sway = Math.sin(time * 2 + i + n.variant * 5) * (2 + wind * 4);
    g.beginPath();
    g.moveTo(bx, y);
    g.quadraticCurveTo(bx + sway * 0.5, y - 10, bx + sway, y - 18 - (i % 3) * 3);
    g.stroke();
  }
  g.fillStyle = '#7a5a30';
  g.fillRect(x - 1 + Math.sin(time * 2) * 2, y - 22, 3, 7);
}

export function drawCampfire(g, x, y, s, time) {
  g.fillStyle = '#5c5a58';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    g.beginPath();
    g.ellipse(x + Math.cos(a) * 14, y + Math.sin(a) * 8, 5, 3.5, 0, 0, TAU);
    g.fill();
  }
  g.strokeStyle = '#4a2e18';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(x - 10, y + 3); g.lineTo(x + 10, y - 3);
  g.moveTo(x - 10, y - 3); g.lineTo(x + 10, y + 3);
  g.stroke();
  if (s.fuel <= 0) {
    g.fillStyle = 'rgba(80,80,80,0.6)';
    g.beginPath();
    g.arc(x, y - 2, 5, 0, TAU);
    g.fill();
    return;
  }
  const h = 14 + Math.min(1, s.fuel / 50) * 14;
  for (const [c, k] of [['#ff6a1a', 1], ['#ffb230', 0.7], ['#fff0a0', 0.38]]) {
    g.fillStyle = c;
    g.beginPath();
    const f = Math.sin(time * 11 + k * 3) * 3;
    g.moveTo(x - 9 * k, y);
    g.quadraticCurveTo(x - 6 * k + f, y - h * k * 0.6, x + f * 0.6, y - h * k - 4);
    g.quadraticCurveTo(x + 6 * k + f, y - h * k * 0.6, x + 9 * k, y);
    g.closePath();
    g.fill();
  }
  if (s.cooking > 0) {
    g.fillStyle = '#b05a2a';
    g.fillRect(x - 7, y - h - 6, 14, 6);
    g.strokeStyle = '#3a2a1a';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x - 16, y - h - 3); g.lineTo(x + 16, y - h - 3);
    g.stroke();
  }
}

export function drawWall(g, x, y) {
  shadow(g, x + 4, y + 10, 22, 6);
  for (let i = 0; i < 5; i++) {
    const sx = x - 18 + i * 9;
    g.fillStyle = i % 2 ? '#8a5a32' : '#9c6a3c';
    g.beginPath();
    g.moveTo(sx - 4, y + 10);
    g.lineTo(sx - 4, y - 14);
    g.lineTo(sx, y - 22);
    g.lineTo(sx + 4, y - 14);
    g.lineTo(sx + 4, y + 10);
    g.closePath();
    g.fill();
  }
  g.fillStyle = '#5a3a20';
  g.fillRect(x - 22, y - 4, 44, 4);
}

export function drawLantern(g, x, y, time) {
  shadow(g, x + 2, y + 4, 8, 4);
  g.fillStyle = '#4a4a55';
  g.fillRect(x - 2, y - 26, 4, 28);
  const pulse = 0.75 + Math.sin(time * 3) * 0.25;
  g.fillStyle = `rgba(170,150,255,${pulse})`;
  g.beginPath();
  g.moveTo(x, y - 40); g.lineTo(x + 8, y - 30); g.lineTo(x, y - 20); g.lineTo(x - 8, y - 30);
  g.closePath();
  g.fill();
}

export function drawCastaway(g, x, y, p, time, torchLit) {
  const bob = p.moving ? Math.abs(Math.sin(p.walkCycle)) * 2.5 : 0;
  const flash = p.hurt > 0 && Math.floor(time * 30) % 2 === 0;
  shadow(g, x, y + 8, 13, 5);
  const step = p.moving ? Math.sin(p.walkCycle) * 4 : 0;
  g.fillStyle = '#3b2c22';
  g.fillRect(x - 6, y + 2 + step * 0.3, 4, 8);
  g.fillRect(x + 2, y + 2 - step * 0.3, 4, 8);
  g.fillStyle = flash ? '#ffffff' : '#2f6f8f';
  g.beginPath();
  g.ellipse(x, y - 6 - bob, 10, 12, 0, 0, TAU);
  g.fill();
  g.fillStyle = flash ? '#ffffff' : '#e3b48a';
  g.beginPath();
  g.arc(x, y - 22 - bob, 8, 0, TAU);
  g.fill();
  g.fillStyle = '#c94a2e';
  g.beginPath();
  g.ellipse(x, y - 27 - bob, 9, 4, 0, Math.PI, TAU);
  g.fill();
  g.fillRect(x + 3, y - 28 - bob, 9, 3);

  // the tool in hand swings through an arc toward the mouse
  const swingT = p.swing > 0 ? 1 - p.swing / 0.32 : 0;
  const arm = p.aim + (p.swing > 0 ? (swingT - 0.5) * 2.2 : 0.6);
  const hx = x + Math.cos(arm) * 16;
  const hy = y - 8 - bob + Math.sin(arm) * 12;
  g.strokeStyle = '#7a5434';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(x, y - 8 - bob);
  g.lineTo(hx, hy);
  g.stroke();
  if (torchLit) {
    g.fillStyle = '#ffb347';
    g.beginPath();
    g.arc(hx, hy - 3, 4 + Math.sin(time * 20), 0, TAU);
    g.fill();
  }
  if (p.swing > 0) {
    g.strokeStyle = `rgba(255,255,255,${0.5 * (1 - swingT)})`;
    g.lineWidth = 3;
    g.beginPath();
    g.arc(x, y - 8, 30, p.aim - 1.1, p.aim - 1.1 + swingT * 2.2);
    g.stroke();
  }
}

export function drawBoar(g, x, y, c, time) {
  const dir = Math.cos(c.heading) >= 0 ? 1 : -1;
  const trot = Math.sin(c.phase * 10) * 2;
  shadow(g, x, y + 8, 17, 5);
  g.save();
  g.translate(x, y);
  g.scale(dir, 1);
  g.fillStyle = c.flash > 0 ? '#ffffff' : '#6e4a36';
  g.beginPath();
  g.ellipse(0, -4, 17, 10, 0, 0, TAU);
  g.fill();
  g.fillStyle = c.flash > 0 ? '#ffffff' : '#5a3a2a';
  for (let i = -10; i <= 6; i += 4) g.fillRect(i, -15, 2, 5);
  g.beginPath();
  g.ellipse(15, -2, 7, 6, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#e8d9b8';
  g.fillRect(19, 0, 4, 2);
  g.fillStyle = c.angry ? '#ff4040' : '#111';
  g.fillRect(16, -5, 2, 2);
  g.fillStyle = '#3e2a1e';
  g.fillRect(-10, 4 + trot, 4, 6);
  g.fillRect(6, 4 - trot, 4, 6);
  g.restore();
}

export function drawGloomling(g, x, y, c, time) {
  g.globalAlpha = c.fade;
  const hover = Math.sin(c.phase * 5) * 3;
  g.fillStyle = 'rgba(0,0,0,0.3)';
  g.beginPath();
  g.ellipse(x, y + 8, 11, 4, 0, 0, TAU);
  g.fill();
  g.fillStyle = c.flash > 0 ? '#c8b8ff' : '#241a3a';
  g.beginPath();
  g.moveTo(x - 12, y + 4 + hover);
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    g.lineTo(x - 12 + t * 24, y + 4 + hover + (i % 2 ? 5 : 0));
  }
  g.quadraticCurveTo(x + 14, y - 20 + hover, x, y - 22 + hover);
  g.quadraticCurveTo(x - 14, y - 20 + hover, x - 12, y + 4 + hover);
  g.fill();
  g.globalAlpha = 1;
}

export function drawHollow(g, x, y, c, time) {
  g.globalAlpha = c.fade;
  const stomp = Math.abs(Math.sin(c.phase * 3)) * 3;
  shadow(g, x, y + 12, 24, 7, 0.4);
  g.fillStyle = c.flash > 0 ? '#b6a8e0' : '#1c1830';
  g.beginPath();
  g.ellipse(x, y - 14 - stomp, 20, 26, 0, 0, TAU);
  g.fill();
  g.strokeStyle = '#3a2f5a';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(x - 14, y - 34 - stomp); g.lineTo(x - 22, y - 50 - stomp);
  g.moveTo(x + 14, y - 34 - stomp); g.lineTo(x + 22, y - 50 - stomp);
  g.stroke();
  g.fillStyle = '#0e0b18';
  g.fillRect(x - 16, y + 4 - stomp * 0.3, 8, 10);
  g.fillRect(x + 8, y + 4 - stomp * 0.3, 8, 10);
  g.globalAlpha = 1;
}

/** Glowing eyes go in the light pass, so they shine out of the dark before the body shows. */
export function drawEyes(g, x, y, c) {
  g.globalAlpha = c.fade;
  const big = c.kind === 'hollow';
  // a cold rim of shadow-light, so the shape of what is coming reads against the dark
  const aura = g.createRadialGradient(x, y - (big ? 14 : 8), 2, x, y - (big ? 14 : 8), big ? 40 : 24);
  aura.addColorStop(0, big ? 'rgba(255,70,50,0.34)' : 'rgba(150,255,110,0.28)');
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = aura;
  g.beginPath();
  g.arc(x, y - (big ? 14 : 8), big ? 40 : 24, 0, TAU);
  g.fill();
  g.strokeStyle = big ? 'rgba(255,120,90,0.55)' : 'rgba(180,255,140,0.5)';
  g.lineWidth = 1.5;
  g.beginPath();
  if (big) g.ellipse(x, y - 14, 20, 26, 0, 0, TAU);
  else g.ellipse(x, y - 8 + Math.sin(c.phase * 5) * 3, 12, 14, 0, 0, TAU);
  g.stroke();
  const ey = big ? y - 22 : y - 10 + Math.sin(c.phase * 5) * 3;
  const gap = big ? 7 : 4;
  g.fillStyle = big ? '#ff5a3a' : '#9dff6a';
  g.shadowColor = g.fillStyle;
  g.shadowBlur = 10;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.ellipse(x + s * gap, ey, big ? 3.5 : 2.6, big ? 2.2 : 3.2, 0, 0, TAU);
    g.fill();
  }
  g.shadowBlur = 0;
  g.globalAlpha = 1;
}

export function drawHealthPip(g, x, y, c) {
  if (c.hp >= c.maxHp) return;
  const w = 26;
  g.fillStyle = 'rgba(0,0,0,0.55)';
  g.fillRect(x - w / 2, y, w, 4);
  g.fillStyle = c.nocturnal ? '#9d7cff' : '#e05a4a';
  g.fillRect(x - w / 2, y, (w * Math.max(0, c.hp)) / c.maxHp, 4);
}
