// Little item glyphs, shared by the hotbar, the pack strip and the crafting panel, painted in
// the same soft style as the world.

const TAU = Math.PI * 2;

export function drawItemIcon(g, item, x, y, s = 1) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  switch (item) {
    case 'wood':
      g.fillStyle = '#8a5a32';
      g.fillRect(-10, -3, 20, 7);
      g.fillStyle = '#c79a63';
      g.beginPath(); g.ellipse(10, 0.5, 3, 3.5, 0, 0, TAU); g.fill();
      g.fillStyle = '#6b4528';
      g.fillRect(-8, -8, 16, 5);
      break;
    case 'stone':
      g.fillStyle = '#8b9098';
      g.beginPath(); g.moveTo(-9, 5); g.lineTo(-6, -6); g.lineTo(4, -8); g.lineTo(9, 1); g.lineTo(6, 7); g.closePath(); g.fill();
      g.fillStyle = '#b8bdc4';
      g.beginPath(); g.moveTo(-5, -4); g.lineTo(3, -6); g.lineTo(4, -1); g.closePath(); g.fill();
      break;
    case 'berries':
      g.fillStyle = '#c2365a';
      for (const [dx, dy] of [[-4, 2], [4, 2], [0, -4]]) { g.beginPath(); g.arc(dx, dy, 4.5, 0, TAU); g.fill(); }
      g.fillStyle = '#3d8247';
      g.fillRect(-1, -11, 2, 5);
      break;
    case 'fiber':
      g.strokeStyle = '#c9c06a'; g.lineWidth = 2;
      for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 3, 9); g.quadraticCurveTo(i * 5, 0, i * 2, -10); g.stroke(); }
      break;
    case 'meat':
    case 'cooked':
      g.fillStyle = item === 'meat' ? '#d46a6a' : '#9a4a22';
      g.beginPath(); g.ellipse(-2, 0, 9, 7, -0.5, 0, TAU); g.fill();
      g.fillStyle = '#efe6c8';
      g.fillRect(5, 2, 6, 3);
      if (item === 'cooked') { g.strokeStyle = '#5a2a10'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-7, -2); g.lineTo(2, -5); g.moveTo(-6, 3); g.lineTo(3, 0); g.stroke(); }
      break;
    case 'shard':
      g.fillStyle = '#8f7cff';
      g.beginPath(); g.moveTo(0, -11); g.lineTo(6, 0); g.lineTo(0, 11); g.lineTo(-6, 0); g.closePath(); g.fill();
      g.fillStyle = '#d4ccff';
      g.beginPath(); g.moveTo(0, -11); g.lineTo(2, -1); g.lineTo(-3, 0); g.closePath(); g.fill();
      break;
    case 'axe':
      g.strokeStyle = '#7a5434'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(-7, 10); g.lineTo(5, -8); g.stroke();
      g.fillStyle = '#c9c9d1';
      g.beginPath(); g.moveTo(2, -11); g.lineTo(11, -6); g.lineTo(7, 1); g.lineTo(1, -4); g.closePath(); g.fill();
      break;
    case 'spear':
      g.strokeStyle = '#7a5434'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(-10, 10); g.lineTo(6, -6); g.stroke();
      g.fillStyle = '#e0a050';
      g.beginPath(); g.moveTo(5, -5); g.lineTo(11, -11); g.lineTo(8, -2); g.closePath(); g.fill();
      break;
    case 'torch':
      g.fillStyle = '#7a5434';
      g.fillRect(-2, -2, 4, 13);
      g.fillStyle = '#ff8a2a';
      g.beginPath(); g.moveTo(-5, -2); g.quadraticCurveTo(0, -16, 5, -2); g.closePath(); g.fill();
      g.fillStyle = '#ffe27a';
      g.beginPath(); g.moveTo(-2, -2); g.quadraticCurveTo(0, -9, 2, -2); g.closePath(); g.fill();
      break;
    case 'campfire':
      g.strokeStyle = '#4a2e18'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(-9, 8); g.lineTo(9, 3); g.moveTo(-9, 3); g.lineTo(9, 8); g.stroke();
      g.fillStyle = '#ff6a1a';
      g.beginPath(); g.moveTo(-7, 5); g.quadraticCurveTo(0, -18, 7, 5); g.closePath(); g.fill();
      g.fillStyle = '#ffd05a';
      g.beginPath(); g.moveTo(-3, 5); g.quadraticCurveTo(0, -7, 3, 5); g.closePath(); g.fill();
      break;
    case 'wall':
      for (let i = 0; i < 3; i++) {
        g.fillStyle = i % 2 ? '#8a5a32' : '#a5713f';
        g.beginPath(); g.moveTo(-9 + i * 7, 10); g.lineTo(-9 + i * 7, -5); g.lineTo(-6 + i * 7, -11); g.lineTo(-3 + i * 7, -5); g.lineTo(-3 + i * 7, 10); g.closePath(); g.fill();
      }
      break;
    case 'bandage':
      g.fillStyle = '#efe6c8';
      g.fillRect(-9, -5, 18, 10);
      g.fillStyle = '#c94a4a';
      g.fillRect(-2, -4, 4, 8); g.fillRect(-4, -2, 8, 4);
      break;
    case 'lantern':
      g.fillStyle = '#4a4a55'; g.fillRect(-1.5, -2, 3, 13);
      g.fillStyle = '#a99bff';
      g.beginPath(); g.moveTo(0, -12); g.lineTo(6, -5); g.lineTo(0, 2); g.lineTo(-6, -5); g.closePath(); g.fill();
      break;
    default:
      g.fillStyle = '#ccc'; g.fillRect(-6, -6, 12, 12);
  }
  g.restore();
}

export function drawHeart(g, x, y, s) {
  g.fillStyle = '#e8484a';
  g.beginPath();
  g.moveTo(x, y + 6 * s);
  g.bezierCurveTo(x - 9 * s, y - 1 * s, x - 5 * s, y - 9 * s, x, y - 4 * s);
  g.bezierCurveTo(x + 5 * s, y - 9 * s, x + 9 * s, y - 1 * s, x, y + 6 * s);
  g.fill();
}

export function drawDrumstick(g, x, y, s) {
  g.fillStyle = '#d98a3a';
  g.beginPath(); g.ellipse(x - 2 * s, y - 1 * s, 6 * s, 5 * s, -0.6, 0, TAU); g.fill();
  g.fillStyle = '#efe6c8';
  g.fillRect(x + 2 * s, y + 1 * s, 5 * s, 2.5 * s);
}

export function drawBolt(g, x, y, s) {
  g.fillStyle = '#7fd3ff';
  g.beginPath();
  g.moveTo(x + 1 * s, y - 7 * s); g.lineTo(x - 4 * s, y + 1 * s); g.lineTo(x, y + 1 * s);
  g.lineTo(x - 1 * s, y + 7 * s); g.lineTo(x + 4 * s, y - 1 * s); g.lineTo(x, y - 1 * s);
  g.closePath();
  g.fill();
}
