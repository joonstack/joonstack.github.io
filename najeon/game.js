// 나전 버전의 화면 그리기와 터치·키보드 입력. 규칙은 logic.js, 그림은 art.js, 소리는 sound.js
import * as A from './art.js';
import { createGame, cellsOf, PIECES, COLS, ROWS } from './logic.js';
import * as snd from './sound.js';
import * as rank from './rank.js';

const { PEARL, TINT, BG, KR, LA, text, path, fill, line, circle, band, star, crane, ridge, moon, pine, bamboo, deer, corner, taper, fretBorder } = A;
const W = 360, H = 640, S = 28, BX = 26, BY = 92, TAU = Math.PI * 2;
const PAD_X = (i) => 44 + i * 68, PAD_Y = 578;
const PADS = ['left', 'right', 'down', 'drop', 'rotate'];

const canvas = document.getElementById('view');
const ctx = canvas.getContext('2d');
let g = ctx, scale = 1;                                     // g: 지금 그리는 곳

const layer = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.ceil(w * scale), height: Math.ceil(h * scale) });
function paint(target, draw) {                              // 다른 캔버스에 미리 그려 둔다
  const c = target.getContext('2d');
  c.setTransform(scale, 0, 0, scale, 0, 0);
  g = c; A.use(c); draw(); g = ctx; A.use(ctx);
  return target;
}

// ---- 공통 조각
function pill(cx, y, w, label, size = 16) {
  g.beginPath(); g.roundRect(cx - w / 2, y, w, 42, 21); g.fillStyle = BG; g.fill(); line(PEARL, 1.4);
  text(label, cx, y + 22.5, size, KR, size > 14 ? 9 : 3);
}
function corners(inset, size) {
  for (const [x, y, sx, sy] of [[inset, inset, 1, 1], [W - inset, inset, -1, 1], [inset, H - inset, 1, -1], [W - inset, H - inset, -1, -1]]) corner(x, y, sx, sy, size);
}
const pauseBars = (x, y) => { g.fillStyle = PEARL; g.fillRect(x - 4.5, y - 6, 3, 12); g.fillRect(x + 1.5, y - 6, 3, 12); };

// ---- 타이틀 (B2 쌍학)
function titleArt() {
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  g.strokeStyle = PEARL; g.lineWidth = 1.5; g.strokeRect(16, 16, 328, 608);
  corners(16, 0.9);
  moon(180, 210, 36);
  crane(143, 146, 0.62, 0.42, -1);
  crane(217, 274, 0.62, Math.PI + 0.42, -1);
  star(290, 100, 13); star(318, 166, 8, 8, 0.4); star(66, 300, 13, 8, 0.2); star(44, 248, 8);
  text('JOON', 180, 432, 46, LA, 14); text('STACK', 180, 480, 46, LA, 14);
  text('자개쌓기', 180, 522, 13, KR, 9);
}

// ---- 플레이 화면의 움직이지 않는 부분 (B2 틀 + 십장생 문양)
function playArt() {
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  const bw = S * COLS, bh = S * ROWS;
  text('점수', 28, 32, 10.5, KR, 4, PEARL, 'left');
  text('최고', 190, 32, 10.5, KR, 4, PEARL, 'left');
  g.strokeStyle = PEARL; g.lineWidth = 1.6; g.strokeRect(BX - 1, BY - 1, bw + 2, bh + 2);
  g.lineWidth = 0.7; g.strokeRect(BX - 5, BY - 5, bw + 10, bh + 10);
  fretBorder(BX - 14, BY - 14, bw + 28, bh + 28);
  g.fillStyle = 'rgba(210,215,225,.16)';
  for (let i = 1; i < COLS; i++) for (let j = 1; j < ROWS; j++) g.fillRect(BX + i * S - 0.6, BY + j * S - 0.6, 1.2, 1.2);
  text('다음', 308, 98, 10.5, KR, 4); text('단계', 308, 186, 10.5, KR, 4); text('줄', 308, 250, 10.5, KR, 4);

  moon(316, 50, 13);                                        // 달과 구름결
  for (const [p, q, l] of [[276, 44, 34], [288, 60, 52], [300, 68, 30]]) { g.beginPath(); g.moveTo(p, q); g.lineTo(p + l, q); line(PEARL, 0.9); }
  band([[368, 304], [334, 316], [344, 362], [296, 366]], taper(8, 2.2));                     // 소나무
  band([[340, 340], [322, 344], [318, 334], [300, 336]], taper(3.6, 1.6));
  pine(298, 366, 23); pine(334, 345, 20); pine(297, 334, 17);
  band([[346, 486], [348, 450], [344, 420], [350, 384]], () => 3.2);                         // 대나무
  for (const [p, q, r, l] of [[347, 392, -2.3, 22], [346, 424, 2.9, 24], [346, 454, -2.7, 20]]) bamboo(p, q, r, l);
  deer(307, 452, 0.66);                                                                      // 사슴과 언덕
  ridge([[268, 492], [292, 468], [326, 488], [356, 474]], 7);
  for (const [p, q] of [[284, 492], [296, 496], [330, 495]]) { path([[p, q - 3], [p + 3, q], [p, q + 3], [p - 3, q]]); fill(); }
  bamboo(274, 480, -1.57, 17);
  corners(8, 0.28);
  circle(308, 520, 15); line(PEARL, 1); pauseBars(308, 520);

  PADS.forEach((id, i) => {
    const cx = PAD_X(i);
    circle(cx, PAD_Y, 30); line(PEARL, 2.6); circle(cx, PAD_Y, 25); line(PEARL, 0.6);
    g.save(); g.translate(cx, PAD_Y); g.lineCap = g.lineJoin = 'round';
    if (id === 'rotate') { g.beginPath(); g.arc(0, 0, 10, -1.1, 4.4); line(PEARL, 3); path([[1, -16], [12, -9], [1, -4]]); fill(); }
    else if (id === 'drop') {                                // 겹화살과 바닥선
      for (const y of [-11, -2]) { g.beginPath(); g.moveTo(-10, y); g.lineTo(0, y + 8); g.lineTo(10, y); line(PEARL, 3.2); }
      g.beginPath(); g.moveTo(-10, 13); g.lineTo(10, 13); line(PEARL, 3.2);
    }
    else { g.rotate({ left: Math.PI, right: 0, down: Math.PI / 2 }[id]); g.beginPath(); g.moveTo(-4, -11); g.lineTo(8, 0); g.lineTo(-4, 11); line(PEARL, 3.6); }
    g.restore();
  });
}

// ---- 자개 블록: 색마다 결이 다른 4장을 미리 만든다
function cellArt(k) {
  g.beginPath(); g.roundRect(1, 1, S - 2, S - 2, 1.5); g.fillStyle = TINT[k]; g.fill();
  g.beginPath(); g.roundRect(4, 4, S - 8, S - 8, 1); line('rgba(3,3,4,.55)', 0.9);
}
let titleLayer, playLayer, sprites;
function build() {
  titleLayer = paint(layer(W, H), titleArt);
  playLayer = paint(layer(W, H), playArt);
  sprites = Object.fromEntries(Object.keys(TINT).map((k) => [k, [0, 1, 2, 3].map((v) => paint(layer(S, S), () => {
    const dx = v * 53 + 7, dy = v * 31 + 3;                  // 결의 다른 부분을 잘라 쓴다
    g.translate(-dx, -dy); g.fillStyle = TINT[k];
    g.beginPath(); g.roundRect(dx + 1, dy + 1, S - 2, S - 2, 1.5); g.fill();
    g.beginPath(); g.roundRect(dx + 4, dy + 4, S - 8, S - 8, 1); line('rgba(3,3,4,.55)', 0.9);
  }))]));
}
function block(x, y, s, k, v = 0) {
  if (k === 'x') return bombBlock(x, y, s);
  g.drawImage(sprites[k][((v % 4) + 4) % 4], x, y, s, s);
}
function bombBlock(x, y, s) {                                // 폭탄: 자개 꽃과 깜빡이는 붉은 심
  const cx = x + s / 2, cy = y + s / 2;
  star(cx, cy, s * 0.5, 8, performance.now() / 900);
  circle(cx, cy, s * 0.15); g.fillStyle = (performance.now() / 150 | 0) % 2 ? '#ff5a6e' : '#ffd0c0'; g.fill();
}

// ---- 상태
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* 저장이 막힌 브라우저 */ } },
};
let screen = 'title';                                        // title | how | rank | play | pause | over
let game = null, best = Number(store.get('joonstack.najeon.best')) || 0, newBest = false, overAt = 0;
let shards = [], popup = null, shake = 0;
snd.setMuted(store.get('joonstack.muted') === '1');

// ---- 하던 판: 휴대폰에 적어 두고 타이틀에서 이어 한다
const SAVE = 'joonstack.najeon.save';
let token = null;                                            // 이 판의 랭킹 표
function readSave() {
  try {
    const s = JSON.parse(store.get(SAVE));
    return s && createGame(Math.random, s.state).save().score === s.state.score ? s : null;
  } catch { return null; }
}
let saved = readSave();
function keep() {
  if (!game || game.over || (screen !== 'play' && screen !== 'pause')) return;
  saved = { state: game.save(), token };
  store.set(SAVE, JSON.stringify(saved));
}
const forget = () => { saved = null; store.set(SAVE, ''); };
function continueGame() {
  if (!saved) return;
  game = createGame(Math.random, saved.state); token = saved.token; ticket = Promise.resolve(token);
  shards = []; popup = null; shake = 0; newBest = false; myRank = 0; sending = false; regNote = '';
  screen = 'play'; snd.sfx('start'); snd.startMusic();
}
addEventListener('pagehide', keep);

// ---- 랭킹: 판마다 받는 표, 등록 결과, 순위표
let ticket = Promise.resolve(null), myRank = 0, board = null, boardError = false, boardFrom = 'title';
const form = document.getElementById('entry'), nameInput = document.getElementById('name'), notice = document.getElementById('notice');
const sendButton = form.querySelector('[type=submit]');
// 닉네임 주인을 가리는 이 기기만의 열쇠
let deviceKey = store.get('joonstack.najeon.key');
if (!deviceKey) { deviceKey = crypto.randomUUID?.() ?? Array.from({ length: 4 }, () => Math.random().toString(36).slice(2, 10)).join(''); store.set('joonstack.najeon.key', deviceKey); }
// 닉네임이 있으면 판이 끝날 때 저절로 등록하고, 없으면 처음 한 번만 직접 적는다
const myName = () => store.get('joonstack.name') || '';
let sending = false, regNote = '', asking = 0;                // asking: 0이 아니면 시작 전 닉네임 확인 창
const canRegister = () => rank.enabled && screen === 'over' && !myRank && !sending && game.score > 0;
const WHY = {
  taken: '이미 사용 중인 닉네임이에요', name: '2~8글자의 한글·영문·숫자로 적어 주세요', expired: '이 판은 더 등록할 수 없어요', score: '이 점수는 등록할 수 없어요',
};
const why = (err) => WHY[err.message] || '연결하지 못했어요. 잠시 뒤 다시 해 주세요';

let opened = 0;
function openForm(beforeStart = false) {
  asking = beforeStart ? ++opened : 0;
  nameInput.value = myName();
  notice.textContent = '';
  sendButton.textContent = beforeStart ? '시작' : '등록';
  sendButton.disabled = false;
  form.hidden = false;
  if (beforeStart && nameInput.value) sendButton.focus();     // 적어 둔 이름이 있으면 자판 없이 바로 시작
  else nameInput.focus();
}
const closeForm = () => { asking = 0; form.hidden = true; nameInput.blur(); };
// 새 판은 항상 닉네임을 확인한 뒤에 시작한다
const newRun = () => (rank.enabled ? openForm(true) : start());

async function startAs(name) {
  const mine = asking;
  sendButton.disabled = true;
  notice.textContent = '확인하는 중';
  try {
    name = (await rank.claim(name, deviceKey)).name;
  } catch (err) {
    if (asking !== mine) return;                             // 그 사이 취소했다
    if (err.message === 'taken' || err.message === 'name') { notice.textContent = why(err); sendButton.disabled = false; return; }
    // 서버에 닿지 않아도 게임은 할 수 있게 한다
  }
  if (asking !== mine) return;
  store.set('joonstack.name', name);
  closeForm();
  start();
}
document.getElementById('cancel').addEventListener('click', closeForm);

// 끝난 판의 점수를 보낸다. 그 사이 새 판을 시작했으면 화면은 건드리지 않고 false
async function register(name) {
  const run = game, issued = ticket;
  sending = true; regNote = '랭킹 등록 중';
  try {
    const token = await issued;
    if (!token) throw new Error('offline');
    const done = await rank.submit({ token, name, score: run.score, lines: run.lines, key: deviceKey });
    store.set('joonstack.name', name);
    if (run !== game) return false;
    myRank = done.rank; board = done.top; boardError = false; regNote = `내 순위 ${done.rank}위`;
    return true;
  } catch (err) {
    if (run !== game) return false;
    regNote = '등록 실패';
    throw err;
  } finally { if (run === game) sending = false; }
}

async function autoRegister() {
  try { await register(myName()); } catch (err) {
    // 이름이 문제라면 바로 다시 적게 한다. 연결 문제는 '랭킹 등록' 버튼으로 다시 보낸다
    if (screen === 'over' && (err.message === 'taken' || err.message === 'name')) { openForm(); notice.textContent = why(err); }
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = nameInput.value.trim();
  if (asking) { startAs(name); return; }
  sendButton.disabled = true;
  notice.textContent = '등록하는 중';
  try {
    if (await register(name)) { boardFrom = 'over'; closeForm(); screen = 'rank'; }
  } catch (err) {
    notice.textContent = why(err);
  } finally { sendButton.disabled = false; }
});

async function openBoard() {
  boardFrom = screen; screen = 'rank'; board = null; boardError = false;
  try { board = await rank.top(); } catch { boardError = true; }
}

function start() {
  game = createGame(); shards = []; popup = null; shake = 0; newBest = false;
  myRank = 0; sending = false; regNote = ''; token = null; ticket = rank.begin();
  screen = 'play'; snd.sfx('start'); snd.startMusic();
  forget(); keep();
  const run = game;
  ticket.then((t) => { if (run === game) { token = t; keep(); } });
}
function pause() { if (screen === 'play') { screen = 'pause'; snd.stopMusic(); held.clear(); keep(); } }
function resume() { screen = 'play'; snd.startMusic(); }
function toTitle() { keep(); screen = 'title'; snd.stopMusic(); }
function toggleSound() { snd.setMuted(!snd.isMuted()); store.set('joonstack.muted', snd.isMuted() ? '1' : '0'); }

const SHARD = ['#f4f1ec', '#cfe6e0', '#e3d3ea', '#cdd9ef', '#f0dccb'];
function burst(col, row, power = 1) {
  for (let i = 0; i < 4; i++) shards.push({
    x: BX + col * S + 14, y: BY + row * S + 14, vx: (Math.random() - 0.5) * 180 * power, vy: -Math.random() * 160 * power,
    c: SHARD[Math.random() * SHARD.length | 0], life: 0.4 + Math.random() * 0.45, r: 2 + Math.random() * 3.5, a: Math.random() * TAU,
  });
}
const say = (s) => { popup = { s, t: 1.1 }; };

function handleEvents() {
  const events = game.events.splice(0);
  for (const e of events) {
    if (e.type === 'lock') { snd.sfx('lock'); shake = Math.max(shake, 2); }
    else if (e.type === 'clear') {
      snd.sfx('clear', e.combo); shake = 4 + e.rows.length * 2;
      for (const [row, cells] of e.cells) cells.forEach((_, col) => burst(col, row));
      if (e.combo > 1) say(`${e.combo}번 연속`); else if (e.rows.length > 1) say(`${e.rows.length}줄`);
    } else if (e.type === 'blast') {
      snd.sfx('blast'); shake = 14; say('펑');
      burst(e.x, e.y, 2);
      for (const [x, y] of e.hit) burst(x, y, 1.6);
    } else if (e.type === 'bombReady') { snd.sfx('bombReady'); }
    else if (e.type === 'level') { snd.sfx('level'); say(`${e.level}단계`); }
    else if (e.type === 'over') {
      snd.stopMusic(); snd.sfx('over'); forget();
      screen = 'over'; overAt = performance.now(); held.clear();
      if (rank.enabled && game.score > 0 && myName()) autoRegister();
    }
  }
  if (events.some((e) => ['lock', 'clear', 'blast'].includes(e.type))) keep();
  if (game.score > best) { best = game.score; newBest = true; store.set('joonstack.najeon.best', String(best)); }
}

// ---- 누르는 영역
const titleLinks = () => (rank.enabled
  ? [['how', 112, '하는 법'], ['board', 180, '랭킹'], ['sound', 248, snd.isMuted() ? '소리 끔' : '소리 켬']]
  : [['how', 140, '하는 법'], ['sound', 220, snd.isMuted() ? '소리 끔' : '소리 켬']]);
const overButtons = () => (rank.enabled
  ? [canRegister() ? ['register', '랭킹 등록', 362] : ['board', '랭킹 보기', 362], ['retry', '다시 하기', 412], ['quit', '처음으로', 462]]
  : [['retry', '다시 하기', 382], ['quit', '처음으로', 438]]);
function hitAreas() {
  if (screen === 'title') return [
    ...(saved
      ? [{ id: 'continue', x: 68, y: 548, w: 108, h: 56 }, { id: 'start', x: 184, y: 548, w: 108, h: 56 }]
      : [{ id: 'start', x: 90, y: 548, w: 180, h: 56 }]),
    ...titleLinks().map(([id, x]) => ({ id, x: x - 33, y: 604, w: 66, h: 32 })),
  ];
  if (screen === 'how') return [{ id: 'back', x: 90, y: 530, w: 180, h: 60 }];
  if (screen === 'pause') return [
    { id: 'resume', x: 90, y: 270, w: 180, h: 46 }, { id: 'sound', x: 90, y: 326, w: 180, h: 46 }, { id: 'quit', x: 90, y: 382, w: 180, h: 46 },
  ];
  if (screen === 'rank') return [{ id: 'leave', x: 90, y: 530, w: 180, h: 60 }];
  if (screen === 'over') return overButtons().map(([id, , y]) => ({ id, x: 90, y: y - 2, w: 180, h: 46 }));
  return [
    ...PADS.map((id, i) => ({ id, x: PAD_X(i) - 34, y: 544, w: 68, h: 96 })),   // 넉넉하게
    { id: 'pause', x: 284, y: 498, w: 50, h: 44 },
  ];
}

const held = new Map();                                      // 누르고 있는 조작: id -> 다음 반복까지 남은 ms
function press(id) {
  if (!id) return;
  if (id === 'start' || id === 'retry') { if (id !== 'retry' || performance.now() - overAt > 600) newRun(); }
  else if (id === 'continue') continueGame();
  else if (id === 'how') screen = 'how';
  else if (id === 'back') screen = 'title';
  else if (id === 'board') openBoard();
  else if (id === 'register') openForm();
  else if (id === 'leave') screen = boardFrom;
  else if (id === 'sound') toggleSound();
  else if (id === 'pause') pause();
  else if (id === 'resume') resume();
  else if (id === 'quit') toTitle();
  else if (screen === 'play') {
    if (id === 'drop') { game.hardDrop(); return; }          // 소리는 굳을 때 난다
    snd.sfx(id);
    if (id === 'left') { game.move(-1); held.set(id, 170); }
    else if (id === 'right') { game.move(1); held.set(id, 170); }
    else if (id === 'down') { game.softDrop(); held.set(id, 45); }
    else if (id === 'rotate') game.rotate();
  }
  if (['how', 'back', 'board', 'register', 'leave', 'sound', 'pause', 'resume', 'quit'].includes(id)) snd.sfx('menu');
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

const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'down', ArrowUp: 'rotate', ' ': 'drop' };
addEventListener('keydown', (e) => {
  if (!form.hidden) { if (e.key === 'Escape') closeForm(); return; }   // 닉네임을 적는 중
  if (e.repeat) return;
  snd.unlock();
  if (e.key === 'Enter') e.preventDefault();                  // 열리는 닉네임 창이 같은 Enter로 바로 넘어가지 않게
  if (e.key === 'Enter') press({ title: saved ? 'continue' : 'start', over: 'retry', pause: 'resume', how: 'back', rank: 'leave' }[screen]);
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
  shards = shards.filter((p) => (p.life -= s) > 0);
  for (const p of shards) { p.vy += 520 * s; p.x += p.vx * s; p.y += p.vy * s; p.a += 7 * s; }
  if (popup && (popup.t -= s) <= 0) popup = null;
  shake = Math.max(0, shake - s * 40);
}

// ---- 화면
const whole = (c) => g.drawImage(c, 0, 0, W, H);
const comma = (n) => String(n).padStart(6, '0').replace(/\B(?=(\d{3})+$)/g, ',');

function titleScreen() {
  whole(titleLayer);
  text(`최고 ${comma(best)}`, 224, 46, 11, KR, 1);             // 학 날개를 피해 오른쪽에
  if (saved) { pill(122, 556, 108, '이어하기', 14); pill(238, 556, 108, '새로 하기', 14); }
  else pill(180, 556, 164, '시작하기');
  const links = titleLinks();
  links.forEach(([, x, label], i) => {
    text(label, x, 612, 11, KR, 2);
    if (i) { const m = (x + links[i - 1][1]) / 2; g.beginPath(); g.moveTo(m, 606); g.lineTo(m, 618); line(PEARL, 0.8); }
  });
}

function rankScreen() {
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  g.strokeStyle = PEARL; g.lineWidth = 1.5; g.strokeRect(16, 16, 328, 608);
  corners(16, 0.7);
  text('랭킹', 180, 72, 26, KR, 8);
  if (!board) text(boardError ? '연결하지 못했어요' : '불러오는 중', 180, 300, 15, KR, 1);
  else if (!board.length) text('아직 기록이 없어요', 180, 300, 15, KR, 1);
  else board.forEach((r, i) => {
    const y = 110 + i * 20.5;
    text(i + 1, 70, y, 13, LA);
    text(r.name, 96, y, 14, KR, 1, PEARL, 'left');
    text(comma(r.score), 302, y, 14, LA, 1, PEARL, 'right');
  });
  if (boardFrom === 'over' && myRank) text(`내 순위 ${myRank}위`, 180, 520, 13, KR, 2);
  pill(180, 540, 164, '돌아가기');
}

function howScreen() {
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  g.strokeStyle = PEARL; g.lineWidth = 1.5; g.strokeRect(16, 16, 328, 608);
  corners(16, 0.7);
  text('하는 법', 180, 110, 26, KR, 8);
  const rows = [['◀  ▶', '옮기기'], ['▼', '빨리 내리기'], ['⤓', '한 번에 내리기'], ['↻', '돌리기']];
  rows.forEach(([key, what], i) => {
    text(key, 112, 180 + i * 36, 18, LA, 2);
    text(what, 172, 180 + i * 36, 15, KR, 2, PEARL, 'left');
  });
  [['한 줄을 채우면 사라져요', 328], ['세 번 연속으로 지우면', 362], ['폭탄이 나와요', 394], ['맨 위까지 쌓이면 끝나요', 492]].forEach(([s, y]) => text(s, 180, y, 15, KR, 1));
  bombBlock(164, 428, 32);
  pill(180, 540, 164, '돌아가기');
}

function playScreen() {
  whole(playLayer);
  text(comma(game.score), 28, 56, 26, LA, 1, PEARL, 'left');
  text(comma(best), 190, 56, 19, LA, 1, PEARL, 'left');
  text(game.level, 308, 212, 24, LA);
  text(game.lines, 308, 276, 24, LA);
  const next = PIECES[game.next], s = 18, m = next.m;
  m.forEach((row, j) => [...row].forEach((v, i) => v === '#' && block(308 - row.length * s / 2 + i * s, 132 - m.length * s / 2 + j * s, s, next.k, i + j)));

  g.save();
  if (shake > 0) g.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  game.board.forEach((row, y) => row.forEach((k, x) => k && block(BX + x * S, BY + y * S, S, k, x * 7 + y * 3)));
  if (game.piece && !game.over) {
    g.strokeStyle = 'rgba(225,230,240,.38)'; g.lineWidth = 0.9;
    for (const [c, r] of cellsOf(game.ghost())) g.strokeRect(BX + c * S + 3, BY + r * S + 3, S - 6, S - 6);
    for (const [c, r] of cellsOf(game.piece)) block(BX + c * S, BY + r * S, S, game.piece.k, c * 7 + r * 3);
  }
  if (game.clearing) {                                       // 지워지는 줄: 빛이 번쩍이며 얇아진다
    const t = Math.min(1, game.clearing.t / 260), h = S * (1 - t * 0.85);
    for (const y of game.clearing.rows) {
      g.fillStyle = PEARL; g.fillRect(BX, BY + y * S + (S - h) / 2, COLS * S, h);
      g.fillStyle = `rgba(255,255,255,${0.75 * (1 - t)})`; g.fillRect(BX, BY + y * S + (S - h) / 2, COLS * S, h);
    }
  }
  g.restore();

  for (const [i, id] of PADS.entries()) {                                                  // 눌린 버튼은 밝게
    if (!held.has(id) && ![...pointers.values()].includes(id)) continue;
    circle(PAD_X(i), PAD_Y, 25); g.fillStyle = 'rgba(235,240,255,.22)'; g.fill();
  }
  for (const p of shards) {
    g.fillStyle = p.c;
    path([0, 1, 2].map((i) => [p.x + Math.cos(p.a + i * TAU / 3) * p.r, p.y + Math.sin(p.a + i * TAU / 3) * p.r])); g.fill();
  }
  if (popup) {
    const y = 230 + popup.t * 20;
    g.save(); g.shadowColor = '#000'; g.shadowBlur = 10;
    text(popup.s, BX + COLS * S / 2, y, 30, KR, 4); g.restore();
  }
}

function veil(title) {
  g.fillStyle = 'rgba(3,3,4,.86)'; g.fillRect(0, 0, W, H);
  g.strokeStyle = PEARL; g.lineWidth = 1.4; g.strokeRect(48, 150, 264, 360);
  corners(0, 0.001);
  moon(180, 150, 17);
  text(title, 180, 214, 28, KR, 10);
}
function render() {
  g.setTransform(scale, 0, 0, scale, 0, 0);
  if (screen === 'title') titleScreen();
  else if (screen === 'how') howScreen();
  else if (screen === 'rank') rankScreen();
  else {
    playScreen();
    if (screen === 'pause') {
      veil('잠시 멈춤');
      pill(180, 272, 164, '이어하기');
      pill(180, 328, 164, snd.isMuted() ? '소리 끔' : '소리 켬');
      pill(180, 384, 164, '처음으로');
    } else if (screen === 'over') {
      veil('끝');
      text('점수', 180, 264, 11, KR, 4);
      text(comma(game.score), 180, 298, 34, LA, 1);
      text([newBest ? '새 기록' : `최고 ${comma(best)}`, regNote].filter(Boolean).join(' · '), 180, 338, 13, KR, 1);
      for (const [, label, y] of overButtons()) pill(180, y, 164, label);
    }
  }
}

// ---- 화면 크기에 맞춘다
function fit() {
  const dpr = Math.min(devicePixelRatio || 1, 3);
  const css = Math.min(innerWidth / W, innerHeight / H);
  canvas.style.width = `${W * css}px`;
  canvas.style.height = `${H * css}px`;
  const next = Math.max(0.5, css * dpr);
  if (Math.abs(next - scale) < 0.001 && titleLayer) return;
  scale = next;
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);
  build();
}
addEventListener('resize', fit);
A.use(ctx);
fit();

let last = performance.now();
function loop(now) {
  update(Math.min(50, now - last));
  last = now;
  render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
