// Full-screen moments: the title card with how to play, the pause card, and the end of a run.

import { VIEW_W, VIEW_H } from './config.js';
import { roundRect } from './hud.js';
import { drawItemIcon } from './icons.js';

const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';

function veil(g, a) {
  g.fillStyle = `rgba(8,10,20,${a})`;
  g.fillRect(0, 0, VIEW_W, VIEW_H);
}

function card(g, w, h) {
  const x = VIEW_W / 2 - w / 2;
  const y = VIEW_H / 2 - h / 2;
  g.fillStyle = 'rgba(38,26,18,0.92)';
  roundRect(g, x, y, w, h, 16);
  g.fill();
  g.strokeStyle = '#a8743f';
  g.lineWidth = 3;
  roundRect(g, x + 2, y + 2, w - 4, h - 4, 14);
  g.stroke();
  return { x, y };
}

function title(g, text, y, size, color) {
  g.textAlign = 'center';
  g.font = `bold ${size}px ${FONT}`;
  g.fillStyle = 'rgba(0,0,0,0.5)';
  g.fillText(text, VIEW_W / 2 + 3, y + 3);
  g.fillStyle = color;
  g.fillText(text, VIEW_W / 2, y);
}

export function drawTitle(g, game) {
  veil(g, 0.35);
  const flick = 0.85 + Math.sin(game.time * 7) * 0.08 + Math.sin(game.time * 13) * 0.05;
  title(g, 'EMBERWILD', 150, 84, `rgba(255,${150 + 40 * flick | 0},60,1)`);
  g.font = `italic 22px ${FONT}`;
  g.fillStyle = '#f4e6c8';
  g.fillText('Washed ashore. Keep the fire. Outlast the dark.', VIEW_W / 2, 192);

  const { x, y } = card(g, 720, 330);
  const rows = [
    ['wood', 'Chop driftwood pines, crack flint, pick duskberries and reed fibre.'],
    ['campfire', 'Craft a campfire before dusk. Feed it driftwood (F) — rain burns it faster.'],
    ['meat', 'Hunt bristle boars by day, roast them on the fire (F) for real food.'],
    ['spear', 'Night brings gloomlings and the hollow. Fire hurts them; a fire spear burns them.'],
    ['wall', 'Stake walls block their path. Shard lanterns glow forever.'],
  ];
  g.textAlign = 'left';
  rows.forEach(([icon, text], i) => {
    const ry = y + 46 + i * 48;
    drawItemIcon(g, icon, x + 50, ry - 5, 1.5);
    g.font = `17px ${FONT}`;
    g.fillStyle = '#f4e6c8';
    g.fillText(text, x + 84, ry);
  });
  g.textAlign = 'center';
  g.font = `14px ${FONT}`;
  g.fillStyle = '#d9c49a';
  g.fillText('WASD move · Shift sprint · Mouse aim · Click swing / place / use · 1-6 or wheel select · E eat · F tend fire · P pause', VIEW_W / 2, y + 296);

  const blink = Math.floor(game.time * 2) % 2 === 0;
  title(g, blink ? 'Click or press Enter to wash ashore' : '', 640, 26, '#ffd88a');
  if (game.best > 0) {
    g.font = `16px ${FONT}`;
    g.fillStyle = '#bfe2ff';
    g.fillText(`Longest survival: ${game.best} day${game.best === 1 ? '' : 's'}`, VIEW_W / 2, 676);
  }
}

export function drawPause(g) {
  veil(g, 0.55);
  card(g, 420, 170);
  title(g, 'Paused', VIEW_H / 2 - 18, 44, '#ffd88a');
  g.font = `17px ${FONT}`;
  g.fillStyle = '#f4e6c8';
  g.fillText('P or Esc to return to the fire', VIEW_W / 2, VIEW_H / 2 + 30);
}

export function drawDeath(g, game) {
  veil(g, 0.6);
  const { y } = card(g, 560, 300);
  title(g, 'The fire went out', y + 70, 46, '#ff8a5a');
  g.font = `20px ${FONT}`;
  g.fillStyle = '#f4e6c8';
  g.textAlign = 'center';
  const s = game.stats;
  g.fillText(`You survived ${game.clock.day - 1 + (game.clock.phase > 0.68 ? 0.5 : 0)} days on Emberwild.`, VIEW_W / 2, y + 120);
  g.font = `16px ${FONT}`;
  g.fillStyle = '#d9c49a';
  g.fillText(`${s.gathered} gathered · ${s.crafted} crafted · ${s.slain} creatures driven off · ${s.meals} meals`, VIEW_W / 2, y + 158);
  g.fillText(`cause: ${game.causeOfDeath}`, VIEW_W / 2, y + 186);
  title(g, 'Press R or click to try again', y + 250, 24, '#ffd88a');
}
