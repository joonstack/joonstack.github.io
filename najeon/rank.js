// 랭킹 창구와 주고받기. 주소가 비어 있으면 게임은 랭킹 버튼을 숨긴다
const LIVE = 'https://joonstack-rank.joonstack.workers.dev';   // Cloudflare의 점수 서버
const API = ['localhost', '127.0.0.1'].includes(location.hostname) ? 'http://localhost:8787' : LIVE;

export const enabled = API !== '';

async function call(path, body) {
  const res = await fetch(API + path, {
    method: body ? 'POST' : 'GET',
    body: body && JSON.stringify(body),                      // 글자 형식이라 사전 확인 요청이 없다
    signal: AbortSignal.timeout(8000),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

export const begin = () => (enabled ? call('/start', {}).then((d) => d.token, () => null) : Promise.resolve(null));
export const claim = (name, key) => call('/name', { name, key });
export const submit = (run) => call('/score', run);
export const top = () => call('/top').then((d) => d.top);
