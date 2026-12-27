// 국악풍 소리를 코드로 합성한다 (음원 파일 없음). 배경음악 'B 세마치', 효과음 'B 자개·풍경'
export const RATE = 44100;
const TAU = Math.PI * 2;
let seed = 7;
const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

// ---- 악기
function gayageum(m, dur = 1.6, { vib = 0, bend = 0, bright = 0.55 } = {}) {      // 뜯는 현 (Karplus-Strong)
  const n = Math.ceil(dur * RATE), out = new Float32Array(n), buf = new Float32Array(4096), f = hz(m), P = RATE / f;
  let lp = 0;
  for (let i = 0; i < Math.ceil(P) + 2; i++) { lp += (R() - lp) * bright; buf[i] = lp; }
  let w = Math.ceil(P) + 2, prev = 0;
  const loss = 0.001 ** (1 / (f * dur * 1.3));
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    const semi = vib * Math.min(1, Math.max(0, (t - 0.18) * 4)) * Math.sin(TAU * 5.3 * t) + bend * Math.exp(-t * 14);
    const d = P / 2 ** (semi / 12), pos = (w - d + 4096) % 4096, k = Math.floor(pos), fr = pos - k;
    const s = buf[k] * (1 - fr) + buf[(k + 1) % 4096] * fr;
    buf[w] = (s * 0.6 + prev * 0.4) * loss; prev = s; w = (w + 1) % 4096;
    out[i] = s * Math.min(1, (n - i) / 800);
  }
  return out;
}
function partials(list, dur) {                                                    // 쇠·돌 울림: [주파수, 크기, 감쇠, 흔들림]
  const n = Math.ceil(dur * RATE), out = new Float32Array(n);
  for (const [f, a, d, wob = 0] of list) for (let i = 0; i < n; i++) {
    const t = i / RATE;
    out[i] += a * Math.sin(TAU * f * t + wob * Math.sin(TAU * 4 * t)) * Math.exp(-t * d) * Math.min(1, i / 60) * Math.min(1, (n - i) / 800);
  }
  return out;
}
const chime = (m, dur = 1.4) => { const f = hz(m); return partials([[f, .5, 3.5], [f * 2.76, .22, 6], [f * 5.4, .1, 10], [f * 1.003, .2, 3]], dur); };
const jing = (dur = 2.6) => partials([[196, .35, 1.4, 1.5], [247, .25, 1.7, 2], [392, .18, 2.2, 1], [523, .1, 3, 2], [146, .2, 1.2]], dur);
function drum(f0, f1, dur, noise = 0.25) {                                        // 장구 북편
  const n = Math.ceil(dur * RATE), out = new Float32Array(n);
  let ph = 0, lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE; ph += (TAU * (f1 + (f0 - f1) * Math.exp(-t * 30))) / RATE; lp += (R() - lp) * 0.2;
    out[i] = (Math.sin(ph) * Math.exp(-t * 11) + noise * lp * Math.exp(-t * 45)) * Math.min(1, (n - i) / 500);
  }
  return out;
}
function rim(dur = 0.09) {                                                        // 장구 채편
  const n = Math.ceil(dur * RATE), out = new Float32Array(n);
  let lp = 0;
  for (let i = 0; i < n; i++) { const r = R(); lp += (r - lp) * 0.25; out[i] = (r - lp) * Math.exp(-(i / RATE) * 70) * 0.7; }
  return out;
}
const kung = () => drum(150, 82, 0.4), deok = () => rim(), deong = () => { const a = drum(170, 82, 0.45), b = rim(); b.forEach((v, i) => (a[i] += v * .8)); return a; };

// ---- 믹서와 잔향. wrap 이면 끝의 여운을 처음에 겹쳐 반복이 끊기지 않게 한다
function track(seconds, wrap = false) {
  const n = Math.round(seconds * RATE), data = new Float32Array(n);
  return {
    data,
    add(sig, at, gain = 1) { let o = Math.round(at * RATE); for (let i = 0; i < sig.length; i++, o++) { if (o >= n && !wrap) break; data[((o % n) + n) % n] += sig[i] * gain; } },
  };
}
function reverb(x, wet, wrap = false) {
  const n = x.length, y = Float32Array.from(x);
  for (const [d, g] of [[0.031, .5], [0.047, .42], [0.071, .34], [0.113, .25], [0.173, .18]]) {
    const k = Math.round(d * RATE);
    for (let i = 0; i < n; i++) if (i >= k || wrap) y[i] += x[(i - k + n) % n] * g * wet * 2;
  }
  return y;
}

// ---- 배경음악: 가야금 세마치 8마디
export function renderMusic() {
  seed = 1180799106;                                         // 고른 미리듣기와 같은 음색이 나게
  const e = 60 / 104 / 2, bar = e * 6, t = track(bar * 8, true);
  const mel = [
    [69, 0, 71, 74, 0, 76], [79, 0, 76, 74, 0, 71], [69, 71, 74, 76, 0, 74], [71, 0, 0, 69, 0, 0],
    [76, 0, 79, 81, 0, 79], [76, 0, 74, 76, 0, 71], [74, 76, 74, 71, 69, 71], [69, 0, 0, 0, 64, 67]];
  const low = [45, 52, 50, 45, 52, 50, 55, 45];
  mel.forEach((row, i) => {
    row.forEach((m, k) => m && t.add(gayageum(m, 1.3, { vib: k === 0 || k === 3 ? .3 : 0, bend: k === 3 ? -.8 : 0 }), i * bar + k * e, .6));
    t.add(gayageum(low[i], 1.8), i * bar, .45); t.add(gayageum(low[i] + 7, 1.2), i * bar + 3 * e, .25);
    t.add(deong(), i * bar, .35); t.add(deok(), i * bar + 2 * e, .18); t.add(kung(), i * bar + 3 * e, .22); t.add(deok(), i * bar + 4 * e, .25); t.add(deok(), i * bar + 5 * e, .12);
  });
  const y = reverb(t.data, .18, true);
  let peak = 0, sq = 0;
  for (const v of y) { peak = Math.max(peak, Math.abs(v)); sq += v * v; }
  const gain = Math.min(0.89 / peak, 0.085 / Math.sqrt(sq / y.length));
  return y.map((v) => v * gain);
}

// ---- 효과음: 자개가 맞부딪는 맑은 소리. [소리, 시작, 크기]
const run = (notes, gap, dur, vol) => notes.map((m, i) => [() => chime(m, dur), i * gap, vol]);
export const SFX = {
  left: [[() => chime(93, .2), 0, .5]],
  right: [[() => chime(95, .2), 0, .5]],
  rotate: [[() => chime(91, .3), 0, .45], [() => chime(98, .35), .045, .4]],
  down: [[() => chime(86, .15), 0, .45]],
  lock: [[() => chime(74, .5), 0, .6], [() => chime(81, .4), .015, .35]],
  clear: run([86, 88, 91, 93, 98, 100], .055, 1.2, .4),
  blast: [...Array.from({ length: 22 }, (_, i) => [() => chime(84 + [0, 2, 4, 7, 9, 12, 14, 16][(i * 5) % 8], .8), i * .018, .3]), [() => jing(2.2), 0, .7]],
  start: run([79, 86, 91], .16, 1.6, .5),
  over: [[86, 0], [81, .3], [76, .6], [69, .95]].map(([m, at]) => [() => chime(m, 1.6), at, .55]),
  menu: run([86, 93], .05, .35, .4),
  bombReady: run([93, 93, 100], .11, .5, .45),
  level: run([81, 86, 88, 93, 98], .09, .9, .45),
};
export function renderSfx(name) {
  const parts = SFX[name].map(([make, at, vol]) => [make(), at, vol]);
  const t = track(Math.max(...parts.map(([sig, at]) => at + sig.length / RATE)) + 0.2);
  for (const [sig, at, vol] of parts) t.add(sig, at, vol);
  return reverb(t.data, .16).map((v) => v * 0.69);           // 0.69: 미리듣기 파일과 같은 크기
}

// ---- 재생
let ac = null, muted = false, master = null, music = null, musicBuf = null;
const cache = new Map();

export const isMuted = () => muted;
export function setMuted(v) { muted = v; if (master) master.gain.value = v ? 0 : 1; }
export function unlock() {                                   // 모바일은 첫 터치 때 소리를 켤 수 있다
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!ac) {
    ac = new AC();
    master = ac.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ac.destination);
  }
  if (ac.state !== 'running') ac.resume();
}
function source(samples, vol) {
  const buffer = ac.createBuffer(1, samples.length, RATE);
  buffer.getChannelData(0).set(samples);
  return { buffer, vol };
}
function play({ buffer, vol }, { loop = false, rate = 1 } = {}) {
  const src = ac.createBufferSource(), gain = ac.createGain();
  src.buffer = buffer; src.loop = loop; src.playbackRate.value = rate;
  gain.gain.value = vol;
  src.connect(gain).connect(master);
  src.start();
  return src;
}
export function sfx(name, combo = 1) {
  if (!ac || muted) return;
  if (!cache.has(name)) cache.set(name, source(renderSfx(name), 0.9));
  play(cache.get(name), { rate: name === 'clear' ? 1 + (combo - 1) * 0.12 : 1 });   // 콤보가 이어지면 음이 높아진다
}
export function startMusic() {
  if (music || !ac) return;
  musicBuf ??= source(renderMusic(), 0.55);                  // 효과음이 묻히지 않게
  music = play(musicBuf, { loop: true });
}
export function stopMusic() { music?.stop(); music = null; }
