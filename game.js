// 화면 그리기와 터치·키보드 입력
import { draw as drawText, scaleFont, FONT_BOLD, FONT_UI, FONT_TINY, SYM } from './font.js';
import { createGame, cellsOf, COLS, ROWS, PIECES } from './logic.js';
import * as snd from './sound.js';

const W = 180, H = 320, S = 14, BX = 12, BY = 42;
const INK = 0x07060f, NIGHT = 0x0d0b21, AMBER = 0xffb000, CYAN = 0x2ee6d6, MAG = 0xff2e88, RED = 0xe8412c,
      LIME = 0x8ddb2f, CREAM = 0xf4ead0, STEEL = 0x3b3a5c;
const BLK = {
  a: [0xffd873, 0xe89a10, 0x8a4f08], c: [0x9ffaf0, 0x14b8ac, 0x07605f], m: [0xff8fc0, 0xdc1e6e, 0x780c3c],
  l: [0xd2f88a, 0x68b41c, 0x2f5c0c], r: [0xff9a80, 0xc92f1c, 0x6a140c], w: [0xffffff, 0xb9bdd6, 0x6a6e8e],
  b: [0x93b8ff, 0x3a6ae0, 0x1a3278], p: [0xd3a2ff, 0x8a3ee6, 0x471a80],
};

const canvas = document.getElementById('view');
const ctx = canvas.getContext('2d');

// ---- 그리기 기본 (font.js가 요구하는 rect/bitmap)
const css = (c) => '#' + c.toString(16).padStart(6, '0');
const ui = {
  rect(x, y, w, h, c, a = 1) { ctx.globalAlpha = a; ctx.fillStyle = css(c); ctx.fillRect(x | 0, y | 0, w | 0, h | 0); ctx.globalAlpha = 1; },
  bitmap(bits, w, h, x, y, c, a = 1) {
    ctx.globalAlpha = a; ctx.fillStyle = css(c);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (bits[j * w + i]) ctx.fillRect(x + i, y + j, 1, 1);
    ctx.globalAlpha = 1;
  },
};
const text = (s, x, y, color, font = FONT_UI, align = 'center') => drawText(ui, s, x, y, { color, font, align, shadow: INK });
function big(s, x, y, color, n, shade) {
  const font = scaleFont(FONT_BOLD, n);
  text(s, x + 2, y + 2, INK, font); if (shade) text(s, x + 1, y + 1, shade, font); text(s, x, y, color, font);
}
function frame(x, y, w, h, edge, fill = NIGHT) {
  ui.rect(x, y, w, h, INK); ui.rect(x + 1, y + 1, w - 2, h - 2, edge); ui.rect(x + 3, y + 3, w - 6, h - 6, INK);
  ui.rect(x + 4, y + 4, w - 8, h - 8, fill);
}
function block(x, y, s, k) {
  if (k === 'x') return bomb(x, y, s);
  const [hi, mid, lo] = BLK[k];
  ui.rect(x, y, s, s, INK); ui.rect(x + 1, y + 1, s - 2, s - 2, mid);
  ui.rect(x + 1, y + 1, s - 2, 2, hi); ui.rect(x + 1, y + 1, 2, s - 2, hi);
  ui.rect(x + 3, y + s - 3, s - 4, 2, lo); ui.rect(x + s - 3, y + 3, 2, s - 4, lo);
  ui.rect(x + 4, y + 4, 2, 2, CREAM);
}
function bomb(x, y, s) {
  ui.rect(x + 3, y + 3, s - 6, s - 3, INK); ui.rect(x + 1, y + 5, s - 2, s - 7, INK);
  ui.rect(x + 3, y + 5, s - 6, s - 7, STEEL); ui.rect(x + 2, y + 6, s - 4, s - 9, STEEL);
  ui.rect(x + 4, y + 6, 2, 2, CREAM); ui.rect(x + (s >> 1) - 1, y + 1, 2, 3, CREAM);
  ui.rect(x + (s >> 1) + 1, y, 2, 2, (performance.now() / 120 | 0) % 2 ? AMBER : RED);
}

// ---- 배경은 한 번만 그려 둔다
function paintBackdrop(horizon) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const r = (x, y, w, h, col) => { g.fillStyle = css(col); g.fillRect(x, y, w, h); };
  const sky = [0x080619, 0x0e0a26, 0x170d35, 0x241044, 0x38124f, 0x551555, 0x7a1a57, 0xa62455];
  const bh = Math.ceil(horizon / sky.length);
  sky.forEach((col, i) => r(0, i * bh, W, bh, col));
  for (let i = 0; i < 55; i++) r((i * 73 + 11) % W, (i * 41 + 7) % (horizon * 0.6 | 0), 1, 1, i % 5 ? 0x8d86c4 : CREAM);
  if (horizon === 214) {                                   // 타이틀의 석양과 도시
    for (let rad = 46, y = -rad; y < 0; y++) {
      const half = Math.round(Math.sqrt(rad * rad - y * y));
      if (y > -26 && (y + 26) % 6 < 2) continue;
      r(W / 2 - half, horizon + y, half * 2, 1, y < -30 ? 0xffd23f : y < -15 ? 0xff8a2a : 0xff3d6e);
    }
  }
  r(0, horizon, W, H - horizon, 0x0a0718);
  if (horizon === 214) {
    let x = 0;
    [34, 22, 46, 18, 12, 9, 14, 40, 26, 52, 20].forEach((h, i) => {
      const w = 14 + (i * 5) % 9; r(x, horizon - h, w, h, 0x0a0718);
      for (let j = horizon - h + 3; j < horizon - 3; j += 5) for (let k = x + 2; k < x + w - 2; k += 4) if ((j * 7 + k * 3) % 11 < 3) r(k, j, 2, 2, AMBER);
      x += w;
    });
  }
  for (let i = 0, y = horizon; y < H; i++, y += 3 + i * 2) r(0, y, W, 1, 0x6b1f7a);
  for (let k = -9; k <= 9; k++) for (let y = horizon; y < H; y++) {
    const x = Math.round(W / 2 + k * (6 + (y - horizon) * 0.45)); if (x >= 0 && x < W) r(x, y, 1, 1, 0x4a1866);
  }
  return c;
}
const BG_TITLE = paintBackdrop(214), BG_PLAY = paintBackdrop(250);

// ---- 상태
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* 저장이 막힌 브라우저 */ } },
};
let screen = 'title';                                       // title | how | play | pause | over
let game = null, best = Number(store.get('joonstack.best')) || 0, newBest = false, overAt = 0;
let particles = [], popup = null, shake = 0;
snd.setMuted(store.get('joonstack.muted') === '1');

function start() {
  game = createGame(); particles = []; popup = null; shake = 0; newBest = false;
  screen = 'play'; snd.sfx('start'); snd.startMusic();
}
function pause() { if (screen === 'play') { screen = 'pause'; snd.stopMusic(); held.clear(); } }
function resume() { screen = 'play'; snd.startMusic(); }
function toTitle() { screen = 'title'; snd.stopMusic(); }
function toggleSound() { snd.setMuted(!snd.isMuted()); store.set('joonstack.muted', snd.isMuted() ? '1' : '0'); }

function burst(col, row, k, power = 1) {
  const colors = k === 'x' ? [AMBER, RED] : BLK[k];
  for (let i = 0; i < 4; i++) particles.push({
    x: BX + col * S + 7, y: BY + row * S + 7, vx: (Math.random() - 0.5) * 90 * power, vy: -Math.random() * 80 * power,
    c: colors[i % colors.length], life: 0.4 + Math.random() * 0.4,
  });
}
const say = (s, color, shade) => { popup = { s, color, shade, t: 1 }; };

function handleEvents() {
  for (const e of game.events.splice(0)) {
    if (e.type === 'lock') { snd.sfx('lock'); shake = Math.max(shake, 1); }
    else if (e.type === 'clear') {
      snd.sfx('clear', e.combo); shake = 2 + e.rows.length;
      for (const [row, cells] of e.cells) cells.forEach((k, col) => burst(col, row, k));
      if (e.combo > 1) say(`${e.combo} COMBO!`, AMBER, RED); else if (e.rows.length > 1) say(`${e.rows.length} LINES!`, CYAN, 0x07605f);
    } else if (e.type === 'blast') {
      snd.sfx('blast'); shake = 7; say('BOOM!', RED, INK);
      burst(e.x, e.y, 'x', 2);
      for (const [x, y, k] of e.hit) burst(x, y, k, 1.6);
    } else if (e.type === 'bombReady') { snd.sfx('bombReady'); }
    else if (e.type === 'level') { snd.sfx('level'); say('LEVEL UP!', LIME, 0x2f5c0c); }
    else if (e.type === 'over') {
      snd.stopMusic(); snd.sfx('over');
      screen = 'over'; overAt = performance.now(); held.clear();
    }
  }
  if (game.score > best) { best = game.score; newBest = true; store.set('joonstack.best', String(best)); }
}

// ---- 버튼: 그리는 위치와 누르는 영역을 한곳에서 정한다
const PADS = [
  { id: 'left',   x: 5,   w: 40, face: 0x8b8ad6, dark: STEEL },
  { id: 'right',  x: 49,  w: 40, face: 0x8b8ad6, dark: STEEL },
  { id: 'down',   x: 93,  w: 40, face: LIME,     dark: 0x2f5c0c },
  { id: 'rotate', x: 137, w: 38, face: RED,      dark: 0x6a140c },
];
const ROTATE_ICON = ['...####...', '.##....#..', '.#......#.', '#.......#.', '#.....#####', '#......###.', '.#......#..', '.##........', '...####....'];
function hitAreas() {
  if (screen === 'title') return [
    { id: 'start', x: 40, y: 232, w: 100, h: 28 }, { id: 'how', x: 45, y: 263, w: 90, h: 22 },
    { id: 'sound', x: 120, y: 290, w: 56, h: 26 },
  ];
  if (screen === 'how') return [{ id: 'back', x: 40, y: 280, w: 100, h: 30 }];
  if (screen === 'pause') return [
    { id: 'resume', x: 40, y: 130, w: 100, h: 28 }, { id: 'sound', x: 40, y: 164, w: 100, h: 28 }, { id: 'quit', x: 40, y: 198, w: 100, h: 28 },
  ];
  if (screen === 'over') return [{ id: 'retry', x: 40, y: 196, w: 100, h: 28 }, { id: 'quit', x: 40, y: 230, w: 100, h: 28 }];
  return [
    ...PADS.map((p) => ({ id: p.id, x: p.x - 2, y: 264, w: p.w + 4, h: 56 })),   // 손가락이 빗나가도 눌리게 넉넉히
    { id: 'pause', x: 132, y: 224, w: 44, h: 34 },
  ];
}

const held = new Map();                                     // 누르고 있는 조작: id -> 다음 반복까지 남은 ms
function press(id) {
  if (!id) return;
  if (['left', 'right', 'down', 'rotate'].includes(id)) { if (screen === 'play') snd.sfx(id); }
  if (id === 'start' || id === 'retry') { if (id !== 'retry' || performance.now() - overAt > 600) start(); }
  else if (id === 'how') screen = 'how';
  else if (id === 'back') screen = 'title';
  else if (id === 'sound') toggleSound();
  else if (id === 'pause') pause();
  else if (id === 'resume') resume();
  else if (id === 'quit') toTitle();
  else if (screen === 'play') {
    if (id === 'left') { game.move(-1); held.set(id, 170); }
    else if (id === 'right') { game.move(1); held.set(id, 170); }
    else if (id === 'down') { game.softDrop(); held.set(id, 45); }
    else if (id === 'rotate') game.rotate();
  }
  if (['how', 'back', 'sound', 'pause', 'resume', 'quit'].includes(id)) snd.sfx('menu');
}

const pointers = new Map();
const at = (e) => {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
  return hitAreas().find((a) => x >= a.x && x < a.x + a.w && y >= a.y && y < a.y + a.h)?.id;
};
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault(); snd.unlock();
  const id = at(e);
  if (id) { pointers.set(e.pointerId, id); press(id); }
});
const release = (e) => { held.delete(pointers.get(e.pointerId)); pointers.delete(e.pointerId); };
addEventListener('pointerup', release);
addEventListener('pointercancel', release);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'down', ArrowUp: 'rotate', ' ': 'rotate' };
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  snd.unlock();
  if (e.key === 'Enter') press({ title: 'start', over: 'retry', pause: 'resume', how: 'back' }[screen]);
  else if (e.key === 'p' || e.key === 'Escape') press(screen === 'pause' ? 'resume' : 'pause');
  else if (KEYS[e.key]) { e.preventDefault(); press(KEYS[e.key]); }
});
addEventListener('keyup', (e) => held.delete(KEYS[e.key]));
addEventListener('blur', () => { held.clear(); pointers.clear(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

// ---- 갱신
function update(dt) {
  if (screen === 'play') {
    for (const [id, left] of held) {
      let t = left - dt;
      if (t <= 0) {
        const moved = id === 'left' ? game.move(-1) : id === 'right' ? game.move(1) : game.softDrop();
        if (moved) snd.sfx(id);
        t += id === 'down' ? 45 : 60;
      }
      held.set(id, t);
    }
    game.step(dt);
    handleEvents();
  }
  if (screen === 'pause') return;
  const s = dt / 1000;
  particles = particles.filter((p) => (p.life -= s) > 0);
  for (const p of particles) { p.vy += 260 * s; p.x += p.vx * s; p.y += p.vy * s; }
  if (popup && (popup.t -= s) <= 0) popup = null;
  shake = Math.max(0, shake - s * 20);
}

// ---- 화면
function button(x, y, w, label, color) {
  frame(x, y, w, 26, color);
  text(label, x + w / 2, y + 9, color, FONT_BOLD);
}
function titleScreen() {
  ctx.drawImage(BG_TITLE, 0, 0);
  text(`HI ${String(best).padStart(6, '0')}`, 90, 8, CREAM, FONT_TINY);
  big('JOON', 90, 40, CYAN, 4, 0x07605f);
  big('STACK', 90, 76, MAG, 4, 0x780c3c);
  text('ARCADE BLOCK PUZZLE', 90, 112, CREAM, FONT_TINY);
  const bob = (performance.now() / 500 | 0) % 2;
  [['c', 66, 130], ['c', 78, 130], ['c', 78, 142]].forEach(([k, x, y]) => block(x, y + bob, 12, k));
  [['a', 96, 136], ['a', 108, 136], ['m', 108, 124]].forEach(([k, x, y]) => block(x, y + 1 - bob, 12, k));
  frame(40, 232, 100, 28, AMBER);
  if ((performance.now() / 600 | 0) % 4 !== 3) text(`${SYM.right} PUSH START`, 90, 242, AMBER, FONT_BOLD);
  text('HOW TO PLAY', 90, 270, CYAN);
  text(snd.isMuted() ? 'SOUND OFF' : 'SOUND ON', 170, 300, snd.isMuted() ? 0x8d86c4 : CREAM, FONT_TINY, 'right');
}
function howScreen() {
  ctx.drawImage(BG_PLAY, 0, 0);
  frame(8, 10, 164, 262, CYAN);
  big('HOW TO', 90, 22, CYAN, 2);
  const lines = [
    [`${SYM.left} ${SYM.right}  MOVE`, CREAM], [`${SYM.down}  DROP FASTER`, CREAM], ['RED  ROTATE', CREAM],
    ['', 0], ['FILL A ROW', AMBER], ['TO CLEAR IT', AMBER],
    ['', 0], ['CLEAR 3 IN A ROW', MAG], ['FOR A BOMB', MAG],
    ['', 0], ['STACK TO THE TOP', RED], ['AND IT IS OVER', RED],
  ];
  lines.forEach(([s, c], i) => s && text(s, 90, 52 + i * 16, c, FONT_BOLD));
  bomb(83, 246, 14);
  button(40, 282, 100, 'BACK', AMBER);
}

function playScreen() {
  ctx.drawImage(BG_PLAY, 0, 0);
  frame(8, 6, 164, 28, CYAN);
  text('SCORE', 16, 12, CYAN, FONT_TINY, 'left'); text(String(game.score).padStart(6, '0'), 16, 20, CREAM, FONT_BOLD, 'left');
  text('HI', 120, 12, MAG, FONT_TINY, 'left');    text(String(best).padStart(6, '0'), 120, 20, CREAM, FONT_BOLD, 'left');

  ctx.save();
  if (shake > 0) ctx.translate(Math.round((Math.random() - 0.5) * shake), Math.round((Math.random() - 0.5) * shake));
  frame(BX - 4, BY - 4, COLS * S + 8, ROWS * S + 8, MAG, 0x08071a);
  for (let i = 1; i < COLS; i++) for (let j = 1; j < ROWS; j++) ui.rect(BX + i * S, BY + j * S, 1, 1, 0x3b3a7a);
  game.board.forEach((row, y) => row.forEach((k, x) => k && block(BX + x * S, BY + y * S, S, k)));
  if (game.piece && !game.over) {
    for (const [c, r] of cellsOf(game.ghost())) {
      const x = BX + c * S + 1, y = BY + r * S + 1;
      ui.rect(x, y, 12, 1, 0xb0447f); ui.rect(x, y + 11, 12, 1, 0xb0447f);
      ui.rect(x, y, 1, 12, 0xb0447f); ui.rect(x + 11, y, 1, 12, 0xb0447f);
    }
    for (const [c, r] of cellsOf(game.piece)) block(BX + c * S, BY + r * S, S, game.piece.k);
  }
  if (game.clearing) for (const y of game.clearing.rows) ui.rect(BX, BY + y * S + 1, COLS * S, S - 2, (game.clearing.t / 60 | 0) % 2 ? AMBER : CREAM);
  ctx.restore();

  const side = (y, h, label, color) => { frame(132, y, 40, h, color); text(label, 152, y + 7, color, FONT_TINY); };
  side(38, 58, 'NEXT', game.next === 'BOMB' ? RED : AMBER);
  const m = PIECES[game.next].m, s = 10;
  m.forEach((row, j) => [...row].forEach((v, i) => v === '#' && block(152 - m[0].length * s / 2 + i * s, 72 - m.length * s / 2 + j * s, s, PIECES[game.next].k)));
  side(102, 30, 'LEVEL', CYAN); text(String(game.level).padStart(2, '0'), 152, 118, CREAM, FONT_BOLD);
  side(138, 30, 'LINES', CYAN); text(String(game.lines).padStart(3, '0'), 152, 154, CREAM, FONT_BOLD);
  side(174, 30, 'COMBO', MAG); text(String(game.combo), 152, 190, game.combo ? AMBER : CREAM, FONT_BOLD);
  side(226, 30, 'PAUSE', CREAM); ui.rect(147, 241, 3, 9, CREAM); ui.rect(154, 241, 3, 9, CREAM);

  for (const p of PADS) {
    const down = held.has(p.id) || [...pointers.values()].includes(p.id) ? 3 : 0;
    ui.rect(p.x, 274, p.w, 30, INK); ui.rect(p.x + 2, 276, p.w - 4, 26, p.dark);
    ui.rect(p.x, 270 + down, p.w, 29, INK); ui.rect(p.x + 2, 272 + down, p.w - 4, 25, p.face); ui.rect(p.x + 4, 274 + down, p.w - 8, 3, CREAM, 0.55);
    if (p.id === 'rotate') ROTATE_ICON.forEach((row, j) => [...row].forEach((v, i) => v === '#' && ui.rect(p.x + 9 + i * 2, 276 + down + j * 2, 2, 2, INK)));
    else drawText(ui, SYM[p.id], p.x + p.w / 2, 279 + down, { color: INK, font: scaleFont(FONT_BOLD, 2), align: 'center' });
  }

  for (const p of particles) ui.rect(p.x, p.y, 2, 2, p.c);
  if (popup) big(popup.s, 68, 110 + Math.round(popup.t * 10), popup.color, 2, popup.shade);
}

function panel(title, color) {
  ui.rect(0, 0, W, H, INK, 0.72);
  big(title, 90, 80, color, 3);
}
function render() {
  if (screen === 'title') titleScreen();
  else if (screen === 'how') howScreen();
  else {
    playScreen();
    if (screen === 'pause') {
      panel('PAUSE', CYAN);
      button(40, 130, 100, 'RESUME', AMBER);
      button(40, 164, 100, snd.isMuted() ? 'SOUND OFF' : 'SOUND ON', CYAN);
      button(40, 198, 100, 'QUIT', MAG);
    } else if (screen === 'over') {
      panel('GAME', RED); big('OVER', 90, 108, RED, 3);
      text(`SCORE ${game.score}`, 90, 150, CREAM, FONT_BOLD);
      text(newBest ? 'NEW RECORD!' : `BEST ${best}`, 90, 166, newBest ? AMBER : CYAN, FONT_BOLD);
      button(40, 196, 100, 'RETRY', AMBER);
      button(40, 230, 100, 'TITLE', CYAN);
    }
  }
  for (let y = 1; y < H; y += 3) ui.rect(0, y, W, 1, 0x000000, 0.18);   // 브라운관 줄
}

// ---- 화면 크기: 기기 픽셀의 정수배로 키워 점이 고르게 보이게 한다
function fit() {
  const dpr = devicePixelRatio || 1;
  const max = Math.min(innerWidth * dpr / W, innerHeight * dpr / H);
  const n = max >= 2 ? Math.floor(max) : max;
  canvas.style.width = `${W * n / dpr}px`;
  canvas.style.height = `${H * n / dpr}px`;
}
addEventListener('resize', fit);
fit();

let last = performance.now();
function loop(now) {
  update(Math.min(50, now - last));
  last = now;
  render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
