// Short-lived sparks, chips, leaves and floating numbers that make every hit and pickup read.

export function createParticles() {
  return { list: [], texts: [] };
}

export function burst(fx, x, y, color, count, speed = 120, life = 0.6, size = 3) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    fx.list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life, max: life, color, size: size * (0.6 + Math.random() * 0.8), glow: false });
  }
}

export function embers(fx, x, y, count) {
  for (let i = 0; i < count; i++) {
    fx.list.push({ x: x + (Math.random() - 0.5) * 14, y, vx: (Math.random() - 0.5) * 30, vy: -40 - Math.random() * 60, life: 1.1, max: 1.1, color: Math.random() < 0.5 ? '#ffcf5a' : '#ff7a2a', size: 2, glow: true });
  }
}

export function floatText(fx, x, y, text, color) {
  fx.texts.push({ x, y, text, color, life: 1.1 });
}

export function updateParticles(fx, dt) {
  for (const p of fx.list) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.glow ? -10 : 260) * dt;
    p.vx *= 1 - dt * 2;
  }
  fx.list = fx.list.filter((p) => p.life > 0);
  for (const t of fx.texts) { t.life -= dt; t.y -= 34 * dt; }
  fx.texts = fx.texts.filter((t) => t.life > 0);
}

export function drawParticles(g, fx, cam, glowPass) {
  for (const p of fx.list) {
    if (p.glow !== glowPass) continue;
    g.globalAlpha = Math.max(0, p.life / p.max);
    g.fillStyle = p.color;
    g.fillRect(p.x - cam.x - p.size / 2, p.y - cam.y - p.size / 2, p.size, p.size);
  }
  g.globalAlpha = 1;
}

export function drawFloatTexts(g, fx, cam) {
  g.font = 'bold 16px "Trebuchet MS", sans-serif';
  g.textAlign = 'center';
  for (const t of fx.texts) {
    g.globalAlpha = Math.min(1, t.life * 1.6);
    g.fillStyle = 'rgba(0,0,0,0.6)';
    g.fillText(t.text, t.x - cam.x + 1, t.y - cam.y + 1);
    g.fillStyle = t.color;
    g.fillText(t.text, t.x - cam.x, t.y - cam.y);
  }
  g.globalAlpha = 1;
}
