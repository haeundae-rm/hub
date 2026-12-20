// 🌤 날씨 글 만들기 시험 (2026-12-20) — node test/weather_run.mjs
import { view, kind, html } from '../ui/weather.js';
let pass = 0, fail = 0; const ok = (c, l) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + l); };
const v = view({ current: { temperature_2m: 4.3, weather_code: 2, is_day: 1 }, daily: { temperature_2m_max: [9.1], temperature_2m_min: [0.8], precipitation_probability_max: [10] } });
ok(v.t === '4°', '기온 반올림 4°'); ok(v.nm === '구름 조금' && v.ic === 'psun', '2 = 구름 조금(낮)');
ok(v.hl === '최고 9° · 최저 1°', '최고·최저'); ok(v.pp === '비 10%', '비 확률');
ok(view({ current: { temperature_2m: -0.4, weather_code: 0, is_day: 0 } }).t === '-0°' || view({ current: { temperature_2m: -0.4, weather_code: 0, is_day: 0 } }).t === '0°', '영하 근처');
ok(kind(0, false)[1] === 'moon', '밤 맑음 = 달'); ok(kind(63, true)[0] === '비', '63 = 비'); ok(kind(81, true)[0] === '소나기', '81 = 소나기');
ok(kind(73, true)[0] === '눈', '73 = 눈'); ok(kind(95, true)[0] === '뇌우', '95 = 뇌우'); ok(kind(45, true)[0] === '안개', '45 = 안개');
ok(view(null) === null && view({}) === null && view({ current: {} }) === null, '자료 없으면 null (자리 비움)');
const v2 = view({ current: { temperature_2m: 12, weather_code: 3, is_day: 1 } }); ok(v2.hl === '' && v2.pp === '' && !/ · <span/.test(html(v2).split('</b>')[1]), '하루 자료 없어도 깨지지 않음');
ok(/<svg/.test(html(v)) && /해운대/.test(html(v)), 'html 에 아이콘·해운대');
console.log(pass + '개 통과 · ' + fail + '개 실패'); process.exit(fail ? 1 : 0);
