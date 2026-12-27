// 8비트 게임기식 소리(사각파·삼각파·노이즈)를 코드로 합성한다. 음원 파일 없음.
export const RATE = 44100;
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = (n) => {
  const [, k, sharp, oct] = n.match(/^([A-G])(#?)(\d)$/);
  return 440 * 2 ** ((NOTE[k] + (sharp ? 1 : 0) + (Number(oct) + 1) * 12 - 69) / 12);
};

function track(seconds) {
  const buf = new Float32Array(Math.ceil(seconds * RATE));
  let lfsr = 1;
  return {
    buf,
    tone(at, dur, f, { wave = 'sq', duty = 0.5, vol = 0.3, to = f, decay = 0.6 } = {}) {
      let phase = 0, held = 1, clock = 0;
      const start = Math.round(at * RATE), n = Math.round(dur * RATE);
      for (let i = 0; i < n && start + i < buf.length; i++) {
        const t = i / n, freq = f * (to / f) ** t;
        phase = (phase + freq / RATE) % 1;
        let s;
        if (wave === 'sq') s = phase < duty ? 1 : -1;
        else if (wave === 'tri') s = Math.round((1 - 4 * Math.abs(phase - 0.5)) * 7.5) / 7.5;
        else {
          if ((clock += freq / RATE) >= 1) { clock %= 1; const bit = (lfsr ^ (lfsr >> 1)) & 1; lfsr = (lfsr >> 1) | (bit << 14); held = lfsr & 1 ? 1 : -1; }
          s = held;
        }
        buf[start + i] += s * vol * Math.min(1, i / 60, (n - i) / 200) * (1 - decay * t);
      }
    },
  };
}

// ---- 배경음악: 'bgm_B_neon' (직접 지은 8마디, 8분음표 단위)
const LEAD = `A4 . C5 E5 A5 . G5 E5 F5 . E5 C5 A4 . . . G4 . B4 D5 G5 . F5 D5 E5 . D5 B4 E5 . . .
              A5 . E5 A5 C6 . B5 A5 F5 . A5 C6 F5 . E5 D5 D5 . G5 B5 D6 . B5 G5 E5 G#5 B5 E6 D6 . B5 .`;
const BASS = `A2 A2 A3 A2 A2 A2 A3 A2 F2 F2 F3 F2 F2 F2 F3 F2 G2 G2 G3 G2 G2 G2 G3 G2 E2 E2 E3 E2 E2 E2 E3 E2`;
export function renderMusic() {
  const step = 60 / 118 / 2, L = LEAD.trim().split(/\s+/), B = BASS.trim().split(/\s+/);
  const T = track(L.length * step);
  L.forEach((n, i) => {
    const at = i * step, b = B[i % B.length];
    if (n !== '.') T.tone(at, step * 0.9, hz(n), { vol: 0.17 });
    T.tone(at, step * 0.85, hz(b), { wave: 'tri', vol: 0.3, decay: 0.2 });
    if (i % 2 === 1) T.tone(at, step * 0.5, hz(n === '.' ? b : n) * 2, { duty: 0.125, vol: 0.05 });
    if (i % 4 === 0) T.tone(at, 0.09, 120, { wave: 'tri', to: 45, vol: 0.4 });
    if (i % 4 === 2) T.tone(at, 0.09, 7000, { wave: 'noise', vol: 0.14, decay: 1 });
    T.tone(at, 0.025, 18000, { wave: 'noise', vol: 0.05, decay: 1 });
  });
  return T.buf;
}

// ---- 효과음: 'sfx_A_beep' 세트 + 같은 방식의 게임 상황음. [시작, 길이, 음, 옵션]
const notes = (list, gap, dur, o) => list.map((n, i) => [i * gap, dur, hz(n), o]);
export const SFX = {
  left:      [[0, 0.05, hz('A4')]],
  right:     [[0, 0.05, hz('C5')]],
  rotate:    [[0, 0.04, hz('E5')], [0.04, 0.05, hz('A5')]],
  down:      [[0, 0.07, hz('E3'), { wave: 'tri', vol: 0.5 }]],
  clear:     notes(['C5', 'E5', 'G5', 'C6', 'E6'], 0.06, 0.08),
  menu:      [[0, 0.04, hz('C5')], [0.04, 0.06, hz('G5')]],
  lock:      [[0, 0.09, 160, { wave: 'tri', to: 70, vol: 0.5 }]],
  blast:     [[0, 0.35, 200, { to: 35 }], [0, 0.4, 2000, { wave: 'noise', to: 300, vol: 0.3 }]],
  bombReady: notes(['A5', 'A5', 'E6'], 0.09, 0.07),
  level:     notes(['G4', 'C5', 'E5', 'G5', 'C6'], 0.08, 0.11),
  over:      notes(['G4', 'E4', 'C4', 'G3', 'C3'], 0.16, 0.22, { wave: 'tri', vol: 0.5 }),
  start:     notes(['C5', 'G5', 'C6'], 0.07, 0.1),
};
export function renderSfx(name) {
  const parts = SFX[name];
  const T = track(Math.max(...parts.map(([t, d]) => t + d)));
  for (const [t, d, f, o] of parts) T.tone(t, d, f, o);
  return T.buf;
}

// ---- 재생
let ac = null, muted = false, master = null, music = null, musicBuf = null;
const cache = new Map();

export const isMuted = () => muted;
export function setMuted(v) { muted = v; if (master) master.gain.value = v ? 0 : 1; }
export function unlock() {                                  // 모바일은 첫 터치 때 소리를 켤 수 있다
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
  if (!cache.has(name)) cache.set(name, source(renderSfx(name), 0.8));
  play(cache.get(name), { rate: name === 'clear' ? 1 + (combo - 1) * 0.12 : 1 });   // 콤보가 이어지면 음이 높아진다
}
export function startMusic() {
  if (music || !ac) return;
  musicBuf ??= source(renderMusic(), 0.3);                  // 효과음이 묻히지 않게 작게
  music = play(musicBuf, { loop: true });
}
export function stopMusic() { music?.stop(); music = null; }
