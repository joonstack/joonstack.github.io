// 자개 질감과 문양 그리기. use(ctx)로 그릴 곳을 정한 뒤 부른다.
let g;
export const use = (ctx) => { g = ctx; };
const scratch = document.createElement('canvas').getContext('2d');
let seed = 29;
const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const TAU = Math.PI * 2;

// ---- 자개 결: 금 간 조각(보로노이) + 조각마다 다른 빛. 경계가 이어지는 타일
function nacre(hues, light = 80, sat = 34, N = 512, G = 27) {
  const S = N / G, pts = [];
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
    const x = (i + R()) * S, y = (j + R()) * S;
    const band = Math.sin((x / N * 2 + y / N) * TAU) + Math.sin((y / N * 3 - x / N) * TAU);      // 큰 빛 흐름
    const h = hues[Math.abs(Math.floor(band * 1.4 + 3 + R() * 1.6)) % hues.length] + (R() - .5) * 24;
    pts.push({ x, y, h, s: sat * (.55 + R() * .9), l: light + (R() - .5) * 17 + band * 3, a: R() * TAU });
  }
  const c = document.createElement('canvas'); c.width = c.height = N;
  const x2 = c.getContext('2d'), img = x2.createImageData(N, N), d = img.data;
  const rgb = (h, s, l) => { s /= 100; l /= 100; const f = (n) => { const k = (n + h / 30) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const wx = x + 1.2 * Math.sin(y * TAU / 32), wy = y + 1.2 * Math.sin(x * TAU / 25.6);
    const ci = Math.floor(wx / S), cj = Math.floor(wy / S);
    let d1 = 1e9, d2 = 1e9, best, bx, by;
    for (let j = cj - 2; j <= cj + 2; j++) for (let i = ci - 2; i <= ci + 2; i++) {
      const p = pts[((j % G + G) % G) * G + ((i % G + G) % G)];
      const px = p.x + Math.floor(i / G) * N, py = p.y + Math.floor(j / G) * N, q = Math.hypot(wx - px, wy - py);
      if (q < d1) { d2 = d1; d1 = q; best = p; bx = wx - px; by = wy - py; } else if (q < d2) d2 = q;
    }
    const tilt = (bx * Math.cos(best.a) + by * Math.sin(best.a)) / S;                            // 조각 안의 기울어진 광택
    const seam = d2 - d1 < 1.3 ? 7 : 0, grain = (R() - .5) * 4;
    const [r, gg, b] = rgb((best.h + tilt * 22 + 360) % 360, best.s, Math.max(20, Math.min(96, best.l + tilt * 8 + seam + grain)));
    const o = (y * N + x) * 4; d[o] = r; d[o + 1] = gg; d[o + 2] = b; d[o + 3] = 255;
  }
  x2.putImageData(img, 0, 0);
  const p = scratch.createPattern(c, 'repeat'); p.setTransform(new DOMMatrix().scale(0.42)); return p;
}
export const PEARL = nacre([205, 215, 265, 165, 35, 325, 190], 84, 22);
export const TINT = Object.fromEntries(Object.entries({
  w: [[40, 200, 280], 90, 15], m: [[330, 345, 310], 78, 29], p: [[262, 280, 240], 74, 30], b: [[205, 220, 190], 72, 29],
  c: [[172, 188, 156], 72, 25], l: [[105, 130, 85], 76, 21], a: [[42, 30, 58], 78, 29], r: [[8, 355, 24], 72, 30],
}).map(([k, [h, l, s]]) => [k, nacre(h, l, s, 256, 14)]));
export const BG = '#030304';

export const path = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); };
export const fill = (s = PEARL) => { g.fillStyle = s; g.fill(); };
export const line = (s, w) => { g.strokeStyle = s; g.lineWidth = w; g.stroke(); };
const cut = (w = 1.1) => line(BG, w);
export const circle = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
export const KR = '"Batang","AppleMyungjo","Nanum Myeongjo","Noto Serif KR",serif', LA = '"Palatino Linotype","Book Antiqua","Palatino",serif';
export function text(s, x, y, size, font = KR, sp = 0, style = PEARL, align = 'center') {
  g.font = `${size}px ${font}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = style;
  const chars = [...String(s)], widths = chars.map((c) => g.measureText(c).width);
  const total = widths.reduce((a, w) => a + w, 0) + sp * (chars.length - 1);
  let cx = x - total * ({ center: 0.5, right: 1 }[align] ?? 0);
  chars.forEach((c, i) => { g.fillText(c, cx, y); cx += widths[i] + sp; });
}
const bez = (p, t) => { const u = 1 - t; return [0, 1].map((i) => u * u * u * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t * t * t * p[3][i]); };
export function band(p, width, style = PEARL, edge = .9) {                       // 굵기가 변하는 자개 띠
  const A = [], B = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48, a = bez(p, t), b = bez(p, Math.min(1, t + .008)), c = bez(p, Math.max(0, t - .008));
    const dx = b[0] - c[0], dy = b[1] - c[1], l = Math.hypot(dx, dy) || 1, w = width(t) / 2;
    A.push([a[0] - dy / l * w, a[1] + dx / l * w]); B.unshift([a[0] + dy / l * w, a[1] - dx / l * w]);
  }
  path([...A, ...B]); fill(style); if (edge) cut(edge);
}
export const taper = (w0, w1) => (t) => w0 + (w1 - w0) * t;
const spindle = (w) => (t) => w * Math.pow(Math.sin(Math.PI * t), .75);
export function blade(x, y, a, len, wid, style = PEARL) {                        // 깃털·잎 한 조각
  g.save(); g.translate(x, y); g.rotate(a);
  g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(len * .25, -wid * .75, len * .8, -wid * .7, len, 0); g.bezierCurveTo(len * .8, wid * .7, len * .25, wid * .75, 0, 0);
  fill(style); cut(1.3); g.restore();
}

// ---- 문양
export function star(x, y, r, n = 8, turn = 0) {
  g.save(); g.translate(x, y); g.rotate(turn);
  for (let i = 0; i < n; i++) blade(0, 0, i * TAU / n, r, r * .46);
  circle(0, 0, r * .2); fill(); cut(1); circle(0, 0, r * .07); fill(BG); g.restore();
}
export function crane(x, y, s, rot = 0, flip = 1) {                              // 머리가 +x
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s * flip);
  band([[-30, 3], [-60, 6], [-90, 10], [-132, 12]], taper(3.2, 1.4), PEARL, 0);
  band([[-30, -3], [-60, -2], [-92, 1], [-126, -2]], taper(3.2, 1.4), PEARL, 0);
  for (let i = -2; i <= 2; i++) blade(-28, i * 3, Math.PI + i * .17, 36 - Math.abs(i) * 4, 9);
  for (const [sy, k] of [[1, .84], [-1, 1]]) {
    g.save(); g.scale(k, sy * k);
    const lead = [[20, -6], [22, -58], [6, -96], [-44, -132]];
    for (let i = 12; i >= 0; i--) { const t = i / 12, [bx, by] = bez(lead, .08 + t * .9); blade(bx - 3, by + 2, (168 + t * t * 62) * Math.PI / 180, 46 + 34 * Math.sin(t * 2.3), 11.5); }
    for (let i = 10; i >= 0; i--) { const t = i / 11, [bx, by] = bez(lead, .06 + t * .82); blade(bx, by, (160 + t * 66) * Math.PI / 180, 31 - t * 7, 10.5); }
    for (let i = 9; i >= 0; i--) { const t = i / 10, [bx, by] = bez(lead, .03 + t * .76); blade(bx + 1, by, (152 + t * 70) * Math.PI / 180, 17 - t * 4, 8.5); }
    band(lead, taper(10, 1.5));
    g.restore();
  }
  g.beginPath(); g.moveTo(40, 0); g.bezierCurveTo(26, -20, -18, -18, -40, 0); g.bezierCurveTo(-18, 18, 26, 20, 40, 0); fill(); cut(1.4);
  band([[30, 0], [58, -1], [70, -9], [96, -8]], taper(14, 4.6));
  circle(99, -8, 6); fill(); cut(.8);
  path([[103, -11], [130, -6.5], [103, -4.5]]); fill(); cut(.6);
  circle(100.5, -9.5, 1.4); fill(BG);
  g.restore();
}
export function ridge(p, w) { band(p, spindle(w), PEARL, 0); }
export function moon(x, y, r) { circle(x, y, r); fill(); }
function cloud(x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(-44, 8); g.bezierCurveTo(-42, -8, -24, -10, -18, -2); g.bezierCurveTo(-18, -24, 16, -24, 18, -4); g.bezierCurveTo(28, -14, 46, -6, 40, 8); g.bezierCurveTo(14, 14, -14, 14, -44, 8); fill();
  for (const [cx, cy, r] of [[0, -4, 9], [-28, 3, 6], [28, 1, 6]]) { g.beginPath(); g.arc(cx, cy, r, Math.PI * .1, Math.PI * 1.6); cut(2); g.beginPath(); g.arc(cx + 2, cy + 1, r * .45, Math.PI, Math.PI * 2.5); cut(1.6); }
  band([[30, 9], [52, 14], [66, 8], [82, 12]], spindle(5), PEARL, 0);
  g.restore();
}
export function pine(x, y, r) {                                                   // 부채꼴 솔잎
  for (let i = 0; i <= 14; i++) { const a = Math.PI * (1.02 + i / 14 * .96); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * .72); line(PEARL, r * .085); circle(x + Math.cos(a) * r, y + Math.sin(a) * r * .72, r * .05); fill(); }
  circle(x, y, r * .14); fill();
}
export function bamboo(x, y, a, len) { for (const d of [-.62, -.2, .2, .62]) blade(x, y, a + d, len * (1 - Math.abs(d) * .3), len * .19); }
export function deer(x, y, s, flip = 1, turned = false) {                         // 기본은 왼쪽을 봄
  g.save(); g.translate(x, y); g.scale(s * flip, s);
  for (const p of [[[-12, 4], [-18, 16], [-12, 24], [-17, 38]], [[-5, 8], [-4, 18], [-8, 28], [-6, 38]], [[18, 6], [26, 16], [16, 26], [20, 38]], [[25, 2], [34, 14], [28, 26], [34, 37]]]) band(p, taper(7, 2.6), PEARL, .7);
  blade(27, -6, -.5, 14, 8);
  g.beginPath(); g.ellipse(6, 0, 27, 14, -.08, 0, TAU); fill(); cut(.8);
  g.save(); if (turned) { g.translate(-14, -8); g.scale(-1, 1); g.translate(14, 8); }
  band([[-12, -2], [-22, -10], [-20, -22], [-26, -30]], taper(15, 7.5), PEARL, .7);
  blade(-22, -31, Math.PI - .45, 17, 10.5); blade(-24, -36, -2.5, 11, 5); blade(-21, -36, -1.25, 11, 5);
  g.lineCap = 'round';
  for (const [a, b, c, d] of [[-24, -38, -27, -56], [-26, -47, -35, -53], [-22, -38, -13, -53], [-17, -46, -6, -49]]) { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a, d, c, d); line(PEARL, 2.1); }
  circle(-29, -32, 1.3); fill(BG);
  g.restore();
  for (const [a, b] of [[-4, -4], [4, -6], [13, -5], [21, -2], [0, 3], [9, 1], [17, 4]]) { circle(a, b, 1.5); fill(BG); }
  g.restore();
}
export function fretRing(cx, cy, r, n) {                                          // 번개무늬 원테
  for (let i = 0; i < n; i++) {
    g.save(); g.translate(cx, cy); g.rotate(i * TAU / n); g.translate(0, -r);
    const u = TAU * r / n / 6;
    g.beginPath(); [[-2.5, 4], [-2.5, 0], [2, 0], [2, 3], [-.5, 3], [-.5, 1.6]].forEach(([a, b], k) => g[k ? 'lineTo' : 'moveTo'](a * u, b * u)); line(PEARL, 1.3); g.restore();
  }
  circle(cx, cy, r + 4); line(PEARL, 1.6); circle(cx, cy, r - TAU * r / n / 6 * 4 - 4); line(PEARL, 1.6);
}
function scroll(x, y, r, from, turns, w) {
  g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40, a = from + t * turns * TAU, q = r * (1 - t * .72); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); }
  g.lineCap = 'round'; line(PEARL, w);
}
export function corner(x, y, sx, sy, s = 1) {
  g.save(); g.translate(x, y); g.scale(sx * s, sy * s);
  band([[0, 0], [38, 2], [56, 6], [88, 0]], (t) => 4.5 * (1 - t) + 1, PEARL, 0);
  band([[0, 0], [2, 38], [6, 56], [0, 88]], (t) => 4.5 * (1 - t) + 1, PEARL, 0);
  scroll(38, 17, 11, -Math.PI * .5, 1.4, 2.6); scroll(17, 38, 11, Math.PI, -1.4, 2.6); scroll(62, 12, 6.5, -Math.PI * .5, 1.3, 1.8); scroll(12, 62, 6.5, Math.PI, -1.3, 1.8);
  for (const [a, b, c, l] of [[24, 24, .1, 26], [24, 24, 1.47, 26], [50, 24, .55, 15], [24, 50, 1.02, 15]]) blade(a, b, c, l, l * .42);
  star(19, 19, 13, 8, .4); g.restore();
}

export function fretBorder(x, y, w, h) {                                        // 번개무늬 사각테
  const u = 8, side = (x0, y0, len, a) => {
    const n = Math.floor(len / (u + 1)), step = len / n;
    g.save(); g.translate(x0, y0); g.rotate(a);
    for (let i = 0; i < n; i++) { g.beginPath(); [[0, u], [0, 0], [u - 1, 0], [u - 1, u - 2], [3, u - 2], [3, 3]].forEach(([p, q], k) => g[k ? 'lineTo' : 'moveTo'](i * step + p + .5, q)); line(PEARL, 1.1); }
    g.restore();
  };
  side(x, y, w, 0); side(x + w, y, h, Math.PI / 2); side(x + w, y + h, w, Math.PI); side(x, y + h, h, -Math.PI / 2);
}
