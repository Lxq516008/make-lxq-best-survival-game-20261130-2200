// Entry point: sets up the canvas, the input and the loop, and moves between the title, play,
// pause and end-of-run screens.

import { VIEW_W, VIEW_H } from './config.js';
import { createInput } from './input.js';
import { createGame, updateGame } from './game.js';
import { renderWorld } from './render.js';
import { drawHud } from './hud.js';
import { drawTitle, drawPause, drawDeath } from './screens.js';
import { stageShot } from './shots.js';
import { unlockAudio } from './audio.js';
import { makeRng } from './rng.js';

const canvas = document.getElementById('screen');
const g = canvas.getContext('2d');
const input = createInput(canvas);
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const shot = params.get('shot');

if (shot) Math.random = makeRng(seed * 977).next; // staged shots repeat exactly

let game = createGame(input, seed);
let best = 0;

function newRun() {
  best = Math.max(best, game.best);
  game = createGame(input, seed + Math.floor(performance.now()) % 1000, best);
  game.mode = 'play';
  game.camera.baseX = game.player.x - VIEW_W / 2;
  game.camera.baseY = game.player.y - VIEW_H / 2;
}

function handleModeKeys() {
  const m = input.mouse;
  if (game.mode === 'title' && (input.wasPressed('enter', ' ') || m.clicked)) {
    unlockAudio();
    game.mode = 'play';
    m.clicked = false;
  } else if (game.mode === 'play' && input.wasPressed('p', 'escape')) {
    game.mode = 'paused';
  } else if (game.mode === 'paused' && (input.wasPressed('p', 'escape') || m.clicked)) {
    game.mode = 'play';
    m.clicked = false;
  } else if (game.mode === 'dead' && (input.wasPressed('r', 'enter') || m.clicked)) {
    newRun();
    m.clicked = false;
  }
}

function draw() {
  renderWorld(g, game);
  if (game.mode === 'title') { drawTitle(g, game); return; }
  drawHud(g, game);
  if (game.mode === 'paused') drawPause(g);
  if (game.mode === 'dead') drawDeath(g, game);
}

const step = (dt) => updateGame(game, dt);

if (shot && stageShot(game, shot, step)) {
  draw();
  document.body.dataset.ready = '1';
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    handleModeKeys();
    if (game.mode === 'title') {
      // the island idles behind the title: camera drifts, fire flickers
      game.time += dt;
      game.camera.x = game.camera.baseX + Math.sin(game.time * 0.1) * 60;
      game.camera.y = game.camera.baseY;
    } else updateGame(game, dt);
    draw();
    input.endFrame();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
