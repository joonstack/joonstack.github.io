// 게임 규칙만 담은 모듈 (화면·소리와 분리해 node로 테스트한다)
export const COLS = 8, ROWS = 15;

export const PIECES = {
  DOT:    { k: 'w', m: ['#'],                  weight: 8 },
  DUO:    { k: 'b', m: ['##'],                 weight: 14 },
  BAR:    { k: 'c', m: ['###'],                weight: 14 },
  CORNER: { k: 'l', m: ['#.', '##'],           weight: 16 },
  SLASH:  { k: 'p', m: ['#.', '.#'],           weight: 6 },
  CUP:    { k: 'a', m: ['#.#', '###'],         weight: 4, big: true },
  STAIR:  { k: 'm', m: ['#..', '##.', '.##'],  weight: 4, big: true },
  PLUS:   { k: 'r', m: ['.#.', '###', '.#.'],  weight: 3, big: true },
  BOMB:   { k: 'x', m: ['#'],                  weight: 0 },
};

export const turn = (m) => [...m[0]].map((_, c) => m.map((row) => row[c]).reverse().join(''));
export const cellsOf = (p) => p.m.flatMap((row, j) => [...row].flatMap((v, i) => (v === '#' ? [[p.x + i, p.y + j]] : [])));

// 저장해 둔 판이 온전한지 확인한다
const usable = (s) => s && Array.isArray(s.board) && s.board.length === ROWS && s.board.every((r) => Array.isArray(r) && r.length === COLS)
  && PIECES[s.next] && (s.piece ? PIECES[s.piece.name] && Array.isArray(s.piece.m) : Array.isArray(s.clearing?.rows))
  && ['score', 'lines', 'level', 'combo'].every((k) => Number.isInteger(s[k]));
const SAVED = ['board', 'piece', 'next', 'score', 'lines', 'level', 'combo', 'clearing'];

export function createGame(rng = Math.random, saved = null) {
  const g = {
    board: Array.from({ length: ROWS }, () => Array(COLS).fill(null)),
    piece: null, next: null, score: 0, lines: 0, level: 1, combo: 0,
    over: false, clearing: null, events: [],
  };
  let fall = 0, lock = 0, resets = 0;

  function roll() {
    const list = Object.entries(PIECES).filter(([, d]) => d.weight > 0)
      .map(([name, d]) => [name, d.weight + (d.big ? Math.min(5, (g.level - 1) * 0.6) : 0)]);
    let r = rng() * list.reduce((s, [, w]) => s + w, 0);
    for (const [name, w] of list) if ((r -= w) < 0) return name;
    return list[list.length - 1][0];
  }
  const make = (name) => {
    const d = PIECES[name];
    return { name, k: d.k, m: d.m, x: (COLS - d.m[0].length) >> 1, y: 0 };
  };
  const fits = (p) => cellsOf(p).every(([x, y]) => x >= 0 && x < COLS && y >= 0 && y < ROWS && !g.board[y][x]);

  function spawn() {
    g.piece = make(g.next ?? roll());
    g.next = roll();
    fall = lock = resets = 0;
    if (!fits(g.piece)) { g.over = true; g.events.push({ type: 'over' }); }
  }
  const busy = () => g.over || g.clearing || !g.piece;

  function tryPlace(p) {
    if (!fits(p)) return false;
    g.piece = p;
    if (lock > 0 && resets < 10) { lock = 0; resets++; }   // 착지 후에도 잠깐은 조작 가능
    return true;
  }
  g.move = (dx) => !busy() && tryPlace({ ...g.piece, x: g.piece.x + dx }) && !g.events.push({ type: 'move' });
  g.rotate = () => {
    if (busy()) return false;
    const m = turn(g.piece.m);
    for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1]]) {
      if (tryPlace({ ...g.piece, m, x: g.piece.x + dx, y: g.piece.y + dy })) { g.events.push({ type: 'rotate' }); return true; }
    }
    return false;
  };
  g.softDrop = () => {
    if (busy()) return false;
    const p = { ...g.piece, y: g.piece.y + 1 };
    if (!fits(p)) return false;
    g.piece = p; g.score += 1; fall = 0;
    return true;
  };
  g.hardDrop = () => {                                     // 바닥까지 내리고 바로 굳힌다 (칸당 2점)
    if (busy()) return false;
    const p = g.ghost();
    g.score += (p.y - g.piece.y) * 2;
    g.piece = p;
    lockPiece();
    return true;
  };
  g.ghost = () => {
    if (!g.piece) return null;
    let p = g.piece;
    while (fits({ ...p, y: p.y + 1 })) p = { ...p, y: p.y + 1 };
    return p;
  };
  g.fallMs = () => Math.max(110, 800 - (g.level - 1) * 65);

  function findFull() {
    return g.board.flatMap((row, y) => (row.every(Boolean) ? [y] : []));
  }
  function lockPiece() {
    const p = g.piece;
    g.piece = null;
    if (p.name === 'BOMB') {                               // 주변 3×3 폭발, 콤보는 그대로 둔다
      const hit = [];
      for (let y = p.y - 1; y <= p.y + 1; y++) for (let x = p.x - 1; x <= p.x + 1; x++) {
        if (g.board[y]?.[x]) { hit.push([x, y, g.board[y][x]]); g.board[y][x] = null; }
      }
      g.score += hit.length * 20 * g.level;
      g.events.push({ type: 'blast', x: p.x, y: p.y, hit });
      spawn();
      return;
    }
    for (const [x, y] of cellsOf(p)) g.board[y][x] = p.k;
    g.events.push({ type: 'lock' });
    const rows = findFull();
    if (!rows.length) { g.combo = 0; spawn(); return; }
    g.combo++;
    const gain = ([0, 100, 300, 600, 1000, 1500][rows.length] + (g.combo - 1) * 50) * g.level;
    g.score += gain;
    g.clearing = { rows, t: 0 };
    g.events.push({ type: 'clear', rows, combo: g.combo, gain, cells: rows.map((y) => [y, [...g.board[y]]]) });
    if (g.combo % 3 === 0) { g.next = 'BOMB'; g.events.push({ type: 'bombReady' }); }
  }
  function finishClear() {
    const { rows } = g.clearing;
    const kept = g.board.filter((_, y) => !rows.includes(y));
    g.board = [...rows.map(() => Array(COLS).fill(null)), ...kept];
    g.lines += rows.length;
    const level = 1 + Math.floor(g.lines / 8);
    if (level > g.level) g.events.push({ type: 'level', level });
    g.level = level;
    g.clearing = null;
    spawn();
  }

  g.step = (dt) => {
    if (g.over) return;
    if (g.clearing) { if ((g.clearing.t += dt) >= 260) finishClear(); return; }
    if (!fits({ ...g.piece, y: g.piece.y + 1 })) {
      if ((lock += dt) >= 450) lockPiece();
      return;
    }
    lock = 0;
    if ((fall += dt) >= g.fallMs()) { fall = 0; g.piece = { ...g.piece, y: g.piece.y + 1 }; }
  };

  g.save = () => structuredClone(Object.fromEntries(SAVED.map((k) => [k, g[k]])));

  if (usable(saved)) for (const k of SAVED) g[k] = structuredClone(saved[k]);
  else spawn();
  return g;
}
