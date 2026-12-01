// Weather fronts that roll over the island: clear skies, drizzle, thick fog and thunderstorms.
// Rain makes fires burn faster, fog hides what is coming, storms flash the whole island white.

import { VIEW_W, VIEW_H } from './config.js';
import { lerp } from './rng.js';

const KINDS = {
  clear: { rain: 0, fog: 0, wind: 0.2, label: 'Clear' },
  drizzle: { rain: 0.45, fog: 0.1, wind: 0.5, label: 'Drizzle' },
  fog: { rain: 0, fog: 0.75, wind: 0.1, label: 'Sea fog' },
  storm: { rain: 1, fog: 0.25, wind: 1, label: 'Thunderstorm' },
};

export function createWeather(rng, kind = 'clear') {
  const k = KINDS[kind];
  return {
    rng,
    kind,
    timer: rng.range(45, 70),
    rain: k.rain,
    fog: k.fog,
    wind: k.wind,
    flash: 0,
    nextBolt: rng.range(4, 9),
    drops: Array.from({ length: 260 }, () => ({ x: rng.range(0, VIEW_W), y: rng.range(0, VIEW_H), s: rng.range(0.7, 1.3) })),
  };
}

export const weatherLabel = (w) => KINDS[w.kind].label;

export function setWeather(w, kind) {
  w.kind = kind;
  w.timer = w.rng.range(40, 75);
}

export function updateWeather(w, dt, events) {
  w.timer -= dt;
  if (w.timer <= 0) {
    const next = w.rng.pick(['clear', 'clear', 'drizzle', 'fog', 'storm'].filter((k) => k !== w.kind));
    setWeather(w, next);
    events.push({ type: 'weather', kind: next });
  }
  const target = KINDS[w.kind];
  const ease = Math.min(1, dt * 0.35);
  w.rain = lerp(w.rain, target.rain, ease);
  w.fog = lerp(w.fog, target.fog, ease);
  w.wind = lerp(w.wind, target.wind, ease);
  w.flash = Math.max(0, w.flash - dt * 2.5);
  if (w.kind === 'storm') {
    w.nextBolt -= dt;
    if (w.nextBolt <= 0) {
      w.flash = 1;
      w.nextBolt = w.rng.range(5, 12);
      events.push({ type: 'thunder' });
    }
  }
  const fall = 900;
  for (const d of w.drops) {
    d.y += fall * d.s * dt;
    d.x += (120 + 260 * w.wind) * dt;
    if (d.y > VIEW_H) { d.y -= VIEW_H + 20; d.x = w.rng.range(-100, VIEW_W); }
    if (d.x > VIEW_W) d.x -= VIEW_W + 100;
  }
}

/** Rain streaks, drifting fog bands and the lightning flash, drawn over the lit scene. */
export function drawWeather(g, w, time) {
  if (w.rain > 0.02) {
    const n = Math.floor(w.drops.length * w.rain);
    g.strokeStyle = `rgba(190,215,255,${0.35 + 0.25 * w.rain})`;
    g.lineWidth = 1.2;
    g.beginPath();
    const slant = 0.12 + 0.28 * w.wind;
    for (let i = 0; i < n; i++) {
      const d = w.drops[i];
      const len = 14 * d.s;
      g.moveTo(d.x, d.y);
      g.lineTo(d.x - len * slant, d.y - len);
    }
    g.stroke();
    g.fillStyle = `rgba(30,40,60,${0.16 * w.rain})`;
    g.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (w.fog > 0.02) {
    for (let i = 0; i < 4; i++) {
      const y = ((i * 197 + time * (12 + i * 5)) % (VIEW_H + 300)) - 150;
      const grad = g.createLinearGradient(0, y - 120, 0, y + 120);
      grad.addColorStop(0, 'rgba(200,210,220,0)');
      grad.addColorStop(0.5, `rgba(200,210,220,${0.22 * w.fog})`);
      grad.addColorStop(1, 'rgba(200,210,220,0)');
      g.fillStyle = grad;
      g.fillRect(0, y - 120, VIEW_W, 240);
    }
    // fog closes in from the edges of the view
    const v = g.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 120, VIEW_W / 2, VIEW_H / 2, 640);
    v.addColorStop(0, 'rgba(180,190,200,0)');
    v.addColorStop(1, `rgba(170,180,192,${0.7 * w.fog})`);
    g.fillStyle = v;
    g.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (w.flash > 0) {
    g.fillStyle = `rgba(235,240,255,${0.55 * w.flash * w.flash})`;
    g.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}
