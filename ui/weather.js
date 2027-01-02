// 🌤 오늘 날씨 (2026-12-20) — 허브 첫 화면 제목 옆 · 룸메이드 레포트 머리띠에 같이 씀
//   자료: Open-Meteo (무료 · 가입/키 없음) 해운대 좌표. 휴대폰에 30분 보관 → 30분마다 새로.
//   못 받아 오면 자리를 조용히 비워 둠 (화면이 깨지지 않게).
//   쓰는 법: import { mountWeather } from '…/weather.js'; mountWeather(요소);
const URL_ = 'https://api.open-meteo.com/v1/forecast?latitude=35.1587&longitude=129.1604'
  + '&current=temperature_2m,weather_code,is_day'
  + '&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunset'
  + '&timezone=Asia%2FSeoul&forecast_days=1';
const KEY = 'wx1', TTL = 30 * 60e3;

// WMO 날씨 번호 → [이름, 그림]
export function kind(c, day) {
  c = +c;
  if (c === 0) return [day ? '맑음' : '맑음', day ? 'sun' : 'moon'];
  if (c === 1) return ['대체로 맑음', day ? 'sun' : 'moon'];
  if (c === 2) return ['구름 조금', day ? 'psun' : 'pmoon'];
  if (c === 3) return ['흐림', 'cloud'];
  if (c === 45 || c === 48) return ['안개', 'fog'];
  if (c >= 51 && c <= 57) return ['이슬비', 'rain'];
  if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) return [c >= 80 ? '소나기' : '비', 'rain'];
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return ['눈', 'snow'];
  if (c >= 95) return ['뇌우', 'storm'];
  return ['흐림', 'cloud'];
}
const G = '#C8A96A', S = '#64748B', B = '#2F6FD0';
const CL = '<path d="M7.5 19h9.2a3.6 3.6 0 0 0 .4-7.2 5 5 0 0 0-9.5 1 3.1 3.1 0 0 0-.1 6.2z" stroke="' + S + '"/>';
const P = {
  sun: '<circle cx="12" cy="12" r="4" stroke="' + G + '"/><path stroke="' + G + '" d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
  moon: '<path stroke="' + G + '" d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>',
  psun: '<circle cx="9" cy="9" r="3.4" stroke="' + G + '"/><path stroke="' + G + '" d="M9 2.5v1.4M2.5 9h1.4M4.4 4.4l1 1M13.6 4.4l-1 1M4.4 13.6l1-1"/><path d="M10 20h8.2a3.3 3.3 0 0 0 .4-6.6 4.6 4.6 0 0 0-8.7.9A2.9 2.9 0 0 0 10 20z" stroke="' + S + '"/>',
  pmoon: '<path stroke="' + G + '" d="M12.5 8.5A4.5 4.5 0 0 1 6.5 3a4.5 4.5 0 1 0 6 5.5z"/><path d="M10 20h8.2a3.3 3.3 0 0 0 .4-6.6 4.6 4.6 0 0 0-8.7.9A2.9 2.9 0 0 0 10 20z" stroke="' + S + '"/>',
  cloud: CL,
  fog: '<path stroke="' + S + '" d="M4 9h16M6 13h12M4 17h16"/>',
  rain: '<path d="M7.5 15h9.2a3.6 3.6 0 0 0 .4-7.2 5 5 0 0 0-9.5 1 3.1 3.1 0 0 0-.1 6.2z" stroke="' + S + '"/><path stroke="' + B + '" d="M9 18l-1 2.5M13 18l-1 2.5M17 18l-1 2.5"/>',
  snow: '<path d="M7.5 15h9.2a3.6 3.6 0 0 0 .4-7.2 5 5 0 0 0-9.5 1 3.1 3.1 0 0 0-.1 6.2z" stroke="' + S + '"/><path stroke="' + B + '" d="M9 18.5h.01M13 20h.01M17 18.5h.01" stroke-width="2.6"/>',
  storm: '<path d="M7.5 15h9.2a3.6 3.6 0 0 0 .4-7.2 5 5 0 0 0-9.5 1 3.1 3.1 0 0 0-.1 6.2z" stroke="' + S + '"/><path stroke="' + G + '" d="M12.5 15l-2 3.5h3l-2 3.5"/>'
};
export const icon = k => '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[k] || CL) + '</svg>';

// 받은 자료 → 화면 글 (시험에서도 씀)
export function view(j) {
  const c = j && j.current, d = j && j.daily;
  if (!c || typeof c.temperature_2m !== 'number') return null;
  const [nm, ic] = kind(c.weather_code, c.is_day !== 0);
  const r = n => Math.round(n) + '°';
  const hi = d && d.temperature_2m_max ? d.temperature_2m_max[0] : null, lo = d && d.temperature_2m_min ? d.temperature_2m_min[0] : null;
  const pp = d && d.precipitation_probability_max ? d.precipitation_probability_max[0] : null;
  return { t: r(c.temperature_2m), nm, ic, hl: (hi != null && lo != null) ? '최고 ' + r(hi) + ' · 최저 ' + r(lo) : '', pp: pp != null ? '비 ' + Math.round(pp) + '%' : '' };
}
export function html(v) {
  return icon(v.ic) + '<span class="wx-t">' + v.t + '</span><span class="wx-d"><b>' + v.nm + ' · 해운대</b><span>'
    + (v.hl ? '<span class="wx-n">' + v.hl + '</span>' : '') + (v.hl && v.pp ? ' · ' : '') + (v.pp ? '<span class="wx-r">' + v.pp + '</span>' : '') + '</span></span>';
}

function cached() { try { const x = JSON.parse(localStorage.getItem(KEY) || 'null'); return x && x.j ? x : null; } catch (e) { return null; } }
async function load(force) {
  const x = cached();
  if (x && !force && Date.now() - x.at < TTL) return x.j;
  try {
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 8000);
    const res = await fetch(URL_, { signal: ctl.signal, cache: 'no-store' }); clearTimeout(tm);
    if (!res.ok) throw new Error('wx ' + res.status);
    const j = await res.json();
    try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), j })); } catch (e) {}
    return j;
  } catch (e) { return x ? x.j : null; }   // 못 받으면 보관한 것(있으면)
}
export function mountWeather(el) {
  if (!el || el.dataset.wxOn) return; el.dataset.wxOn = '1';
  const paint = j => { if (j) { window.__wx = j; window.dispatchEvent(new CustomEvent('wx', { detail: j })); }   // 12/24 남색 판 날씨 그림(herofx.js)이 받아 씀
    const v = view(j); if (v) { el.innerHTML = html(v); el.title = '해운대 날씨 · Open-Meteo'; el.hidden = false; } else el.hidden = true; };
  const x = cached(); if (x) paint(x.j); else el.hidden = true;   // 보관본 먼저 (바로 보이게)
  const go = () => load().then(paint);
  go(); setInterval(go, TTL);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) go(); });
}
