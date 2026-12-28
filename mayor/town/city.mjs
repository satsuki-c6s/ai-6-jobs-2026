// 街の様子から出す数 (時間・空気・家賃・満足など)。どれも同じ様子なら同じ答え
import { AREAS, LINKS, near, westOf } from './map.mjs'; import { CELLS, LAND, HOMES, JOBS, FLOW, SMOKE, THINGS, TAKE, FIRM } from './numbers.mjs';
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sum = (l) => l.reduce((p, c) => p + c, 0), r2 = (x) => Math.round(x * 100) / 100;
export const people = (s) => sum(s.areas.map((a) => a.pop)), have = (a, k) => a.b[k] ?? 0;
export const homes = (a) => sum(Object.entries(HOMES).map(([k, n]) => have(a, k) * n)), used = (a) => sum(Object.entries(CELLS).map(([k, n]) => have(a, k) * n)), room = (a) => LAND[a.road] - used(a);
export const mean = (s, f) => { const p = people(s); return p ? sum(s.areas.map((a) => f(a) * a.pop)) / p : 0; };
export const hire = (s) => clamp(1 - FIRM.each * (s.tax.firm - FIRM.from), FIRM.least, 1); // 会社の税が高いと、会社が雇う人を減らす
export const jobsIn = (a, school, firm = 1) => ((a.id === 4 ? JOBS.base : a.road && a.pop ? 40 : 0) + sum(['shop', 'factory', 'plant'].map((k) => have(a, k) * JOBS[k])) + have(a, 'office') * JOBS.office * clamp(0.35 + 0.65 * school, 0.35, 1)) * firm + sum(['school', 'clinic', 'hospital', 'fire'].map((k) => have(a, k) * JOBS[k]));
export const schoolCover = (s, a) => clamp((have(a, 'school') * 2500 + sum(near(a.id).map((n) => have(s.areas[n], 'school'))) * 800) / Math.max(1, a.pop), 0, 1) * clamp(s.pots.care / 100, 0, 1.1);
export const load = (a) => (a.road ? (a.pop + 0.4 * (a.lastJobs ?? 0)) / (a.road * 1700) : 0);
export function times(s) { // 区から区への分。橋が無い川は渡れない (宿場の渡し舟だけ 60 分)
  const slow = (a) => [2.4, 1.5, 1.1, 0.85][a.road] * (1 + 0.55 * clamp(load(a) - 0.8, 0, 2.5)) * (have(a, 'bus') ? 1 - 0.2 * clamp(s.pots.bus / 100, 0, 1.1) : 1) * (1 + 0.3 * clamp(s.wear, 0, 1));
  const T = AREAS.map((_, i) => AREAS.map((_, k) => (i === k ? 7 * slow(s.areas[i]) : 1e6)));
  for (const l of LINKS) { const ok = !l.river || s.bridges.some((b) => b.row === l.row && b.ok), t = ok ? 9 * (slow(s.areas[l.a]) + slow(s.areas[l.b])) / 2 * (l.far ? 2 : 1) + 4 : l.row === 1 ? 60 : 1e6; T[l.a][l.b] = T[l.b][l.a] = t; }
  for (let k = 0; k < 9; k++) for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) if (i !== j && T[i][k] + T[k][j] < T[i][j] && i !== k && j !== k) T[i][j] = T[i][k] + T[k][j];
  return T;
}
export const OUTSIDE = 70; // 街に仕事が無い人は、隣の市まで 70 分かけて通う
export function commute(s, T) { // 近い仕事から順に決まる
  const left = s.areas.map((a) => a.pop * (AREAS[a.id].far ? 0.38 : FLOW.work)), open = s.areas.map((a) => jobsIn(a, schoolCover(s, a), hire(s))), want = [...left], jobs = [...open], got = left.map(() => 0), min = left.map(() => 0);
  for (const { i, j, t } of T.flatMap((row, i) => row.map((t, j) => ({ i, j, t }))).filter((x) => x.t <= 100).sort((x, y) => x.t - y.t || x.i - y.i || x.j - y.j)) { const n = Math.min(left[i], open[j]); if (n > 0) { left[i] -= n; open[j] -= n; got[i] += n; min[i] += n * t; } }
  return { minutes: got.map((g, i) => (want[i] > 0 ? (min[i] + (want[i] - g) * OUTSIDE) / want[i] : 45)), working: got, want, jobs, jobless: sum(want) ? 1 - sum(got) / sum(want) : 0 };
}
const nearest = (s, T, i, key, none) => Math.min(none, ...s.areas.filter((a) => have(a, key)).map((a) => T[i][a.id]));
export const access = (s, T, i) => (0.5 * nearest(s, T, i, 'clinic', 60) + 0.5 * nearest(s, T, i, 'hospital', 80)) * (1 + 1 * clamp(1 - s.pots.care / 100, 0, 1));
export function smoke(s) { const own = s.areas.map((a) => (have(a, 'factory') - a.filter) * SMOKE.factory + a.filter * SMOKE.filtered + have(a, 'plant') * (s.deal === 'B' ? SMOKE.plantOpen : SMOKE.plant) + a.pop * SMOKE.car + a.shack * 0.006);
  return s.areas.map((a) => clamp(a.air * SMOKE.stay + own[a.id] * SMOKE.own + (westOf(a.id) === null ? 0 : own[westOf(a.id)] * SMOKE.wind) - Math.min(8, have(a, 'park') * SMOKE.park), 0, 100)); }
export function rentOf(a, s) { const h = homes(a), full = h ? a.pop / h : 1, all = people(s) / Math.max(1, sum(s.areas.map(homes)));
  const raw = clamp(19 + 60 * clamp(0.5 * full + 0.5 * all - 0.82, 0, 0.45) + 15 * (h ? have(a, 'tower') * HOMES.tower / h : 0) - 9 * (h ? have(a, 'pub') * HOMES.pub / h : 0), 14, 60); return clamp(raw * (1 - TAKE.living - 0.08) / (1 - TAKE.living - s.tax.people / 100), 10, 80); } // 税が高いほど手取りが減り、家賃が重くなる (税 8% で 1 倍)
export const fireCover = (s, a) => clamp(have(a, 'fire') + 0.5 * sum(near(a.id).map((n) => have(s.areas[n], 'fire'))), 0, 1) * clamp(s.pots.rescue / 100, 0, 1);
export const lifeOf = (a) => ({ commute: clamp(100 - (a.minutes - 10) * 2, 0, 100), air: 100 - a.air, rent: clamp((50 - a.rent) / 30 * 100, 0, 100), happy: a.happy }); // 暮らしの 4 つ (0〜100)
export const carePoint = (a) => clamp((60 - a.access) / 50 * 100, 0, 100);
export const needs = (s) => { const n = { fix: 0.3 * s.bridges.filter((b) => b.ok).length + 0.2 * sum(s.levee), care: 0, rescue: 0, bus: 0 }; for (const a of s.areas) for (const t of Object.values(THINGS)) if (t.pot && t.key !== 'levee' && t.key !== 'bridge') n[t.pot] += t.need * (t.key === 'road' ? a.road : have(a, t.key)); return n; };
