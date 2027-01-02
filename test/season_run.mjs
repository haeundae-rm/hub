// 첫 화면 날씨 그림이 날짜와 날씨에 맞게 바뀌는지 (2027-01-02) — node test/season_run.mjs
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const U = path.join(path.dirname(fileURLToPath(import.meta.url)), '../ui/'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'fx')) + '/';
['seasonfx', 'snowfx', 'sunsetfx', 'lampfx'].forEach(f => fs.writeFileSync(T + f + '.mjs', fs.readFileSync(U + f + '.js'))); fs.writeFileSync(T + 'herofx.mjs', fs.readFileSync(U + 'herofx.js', 'utf8').replace(/\.\/(season|snow|sunset|lamp)fx\.js\?v=\d+/g, './$1fx.mjs'));
globalThis.location = { search: '' }; globalThis.window = {};
const { fxMode } = await import(T + 'herofx.mjs'); let bad = 0;
const t = (at, code, day, want) => { const g = fxMode({ current: { weather_code: code, is_day: day }, daily: { sunset: ['2027-10-15T17:43'] } }, Date.parse(at + ':00+09:00')); if (g !== want) bad++; console.log((g === want ? '  ✅ ' : '  ❌ ') + at + ' 날씨 ' + code + (day ? ' 낮' : ' 밤') + ' → ' + (g || '없음') + (g === want ? '' : ' (맞는 값 ' + want + ')')); };
t('2027-02-28T13:00', 0, 1, 'snow'); t('2027-02-28T13:00', 3, 1, 'snow'); t('2027-02-28T22:00', 0, 0, 'night'); t('2027-12-01T09:00', 0, 1, 'snow');
t('2027-03-01T00:30', 3, 0, ''); t('2027-03-01T13:00', 0, 1, 'sun'); t('2027-03-19T13:00', 0, 1, 'sun');
t('2027-03-20T13:00', 0, 1, 'petal'); t('2027-04-15T13:00', 3, 1, 'petal'); t('2027-04-10T13:00', 61, 1, 'rain'); t('2027-04-10T21:00', 0, 0, 'night');
t('2027-04-16T13:00', 0, 1, 'glint'); t('2027-04-16T13:00', 3, 1, ''); t('2027-06-01T13:00', 1, 1, 'glint'); t('2027-08-31T13:00', 2, 1, 'glint'); t('2027-07-05T13:00', 95, 1, 'rain');
t('2027-09-01T13:00', 0, 1, 'sun'); t('2027-10-15T15:42', 0, 1, 'sun'); t('2027-10-15T15:43', 0, 1, 'sunset'); t('2027-11-30T16:00', 0, 1, 'sunset'); t('2027-10-15T16:30', 3, 1, ''); t('2027-10-15T19:00', 0, 0, 'night'); t('2027-04-05T13:00', 73, 1, 'snow');
t('2027-12-28T13:00', 0, 1, 'snow'); t('2027-12-29T00:00', 0, 0, 'night'); t('2027-12-31T13:00', 3, 1, 'snow'); t('2028-01-01T00:01', 0, 0, 'night'); t('2027-01-02T13:00', 73, 1, 'snow'); t('2027-01-03T13:00', 61, 1, 'rain'); t('2027-01-05T23:59', 0, 0, 'night'); t('2027-01-06T00:00', 0, 0, 'night'); t('2027-01-06T13:00', 0, 1, 'snow');
console.log(bad ? '실패 ' + bad : '모두 통과'); process.exit(bad ? 1 : 0);
