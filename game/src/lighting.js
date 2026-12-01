// Darkness and light. The night is painted into its own layer, lights are cut out of it with
// soft radial holes, then warm glows are added on top so fires actually feel hot.

import { VIEW_W, VIEW_H } from './config.js';

let layer = null;

function getLayer() {
  if (!layer) {
    layer = document.createElement('canvas');
    layer.width = VIEW_W;
    layer.height = VIEW_H;
  }
  return layer;
}

/**
 * @param {CanvasRenderingContext2D} g the screen
 * @param {number} dark 0..1 how dark the open world is
 * @param {{x:number,y:number,r:number,warm:boolean}[]} lights in world coordinates
 * @param {{x:number,y:number}} cam
 * @param {number} playerGlow radius of the faint light the castaway always sees by
 */
export function drawLighting(g, dark, lights, cam, player, playerGlow) {
  if (dark <= 0.01) return;
  const L = getLayer();
  const d = L.getContext('2d');
  d.globalCompositeOperation = 'source-over';
  d.clearRect(0, 0, VIEW_W, VIEW_H);
  d.fillStyle = `rgba(6,8,22,${dark})`;
  d.fillRect(0, 0, VIEW_W, VIEW_H);

  d.globalCompositeOperation = 'destination-out';
  const all = [...lights, { x: player.x, y: player.y, r: playerGlow, warm: false }];
  for (const l of all) {
    const x = l.x - cam.x;
    const y = l.y - cam.y;
    if (x < -l.r || y < -l.r || x > VIEW_W + l.r || y > VIEW_H + l.r) continue;
    const grad = d.createRadialGradient(x, y, l.r * 0.15, x, y, l.r);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.85)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    d.fillStyle = grad;
    d.beginPath();
    d.arc(x, y, l.r, 0, Math.PI * 2);
    d.fill();
  }
  g.drawImage(L, 0, 0);

  // warm bloom on top of the cut-out
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (const l of lights) {
    if (!l.warm && l.r < 100) continue;
    const x = l.x - cam.x;
    const y = l.y - cam.y;
    const grad = g.createRadialGradient(x, y, 0, x, y, l.r * 0.8);
    const c = l.warm ? '255,140,50' : '150,130,255';
    grad.addColorStop(0, `rgba(${c},${0.32 * dark + 0.06})`);
    grad.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = grad;
    g.beginPath();
    g.arc(x, y, l.r * 0.8, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

export function drawTint(g, rgba) {
  if (rgba[3] <= 0) return;
  g.save();
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = `rgba(${rgba[0]},${rgba[1]},${rgba[2]},${rgba[3] * 2.2})`;
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  g.restore();
}
