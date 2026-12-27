// 코드로 만드는 8비트풍 효과음과 배경음악 (음원 파일 없음)
let ac = null, muted = false, musicTimer = 0, beat = 0, nextAt = 0;

export const isMuted = () => muted;
export function unlock() {                                  // 모바일은 첫 터치 때 소리를 켤 수 있다
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ac ??= new AC();
  if (ac.state !== 'running') ac.resume();
}
export function setMuted(v) { muted = v; }

function tone(freq, at, dur, type = 'square', vol = 0.08, to = freq) {
  const o = ac.createOscillator(), a = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  o.frequency.exponentialRampToValueAtTime(to, at + dur);
  a.gain.setValueAtTime(vol, at);
  a.gain.exponentialRampToValueAtTime(0.001, at + dur);
  o.connect(a).connect(ac.destination);
  o.start(at); o.stop(at + dur);
}
const seq = (notes, step, vol, type) => notes.forEach((f, i) => tone(f, ac.currentTime + i * step, step * 1.4, type, vol));

export function sfx(name, n = 1) {
  if (!ac || muted) return;
  const t = ac.currentTime;
  if (name === 'move') tone(220, t, 0.04, 'square', 0.04);
  else if (name === 'rotate') tone(440, t, 0.07, 'square', 0.05, 660);
  else if (name === 'lock') tone(160, t, 0.09, 'triangle', 0.2, 70);
  else if (name === 'clear') seq([523, 659, 784, 1047].map((f) => f * (1 + (n - 1) * 0.12)), 0.06, 0.08, 'square');
  else if (name === 'blast') { tone(200, t, 0.35, 'sawtooth', 0.18, 35); tone(90, t, 0.4, 'square', 0.12, 30); }
  else if (name === 'bombReady') seq([880, 0.1, 880, 1320].filter((f) => f > 1), 0.09, 0.07, 'square');
  else if (name === 'level') seq([392, 523, 659, 784, 1047], 0.08, 0.08, 'square');
  else if (name === 'over') seq([392, 330, 262, 196, 131], 0.16, 0.1, 'triangle');
  else if (name === 'start') seq([523, 784, 1047], 0.07, 0.08, 'square');
}

// 직접 지은 16박 루프
const LEAD = [440, 0, 523, 659, 587, 523, 440, 0, 392, 0, 494, 587, 523, 494, 392, 330];
const BASS = [110, 110, 87, 87, 98, 98, 82, 82];
export function startMusic() {
  if (musicTimer || !ac) return;
  beat = 0; nextAt = ac.currentTime + 0.05;
  musicTimer = setInterval(() => {
    while (nextAt < ac.currentTime + 0.2) {
      if (!muted) {
        const f = LEAD[beat % LEAD.length];
        if (f) tone(f, nextAt, 0.13, 'square', 0.025);
        if (beat % 2 === 0) tone(BASS[(beat >> 1) % BASS.length], nextAt, 0.22, 'triangle', 0.09);
      }
      nextAt += 0.16; beat++;
    }
  }, 50);
}
export function stopMusic() { clearInterval(musicTimer); musicTimer = 0; }
