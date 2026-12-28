// 架空の町: 区・道・水・風・倒れた木・道の探し方。どれも種と難しさだけで決まる (席の行いでは変わらない)
import { draw } from './rng.mjs';
export const TURNS = 12, STEP = 15, END = TURNS * STEP, LEVELS = ['弱い', 'ふつう', '強い'];
const FIXED_LEVEL = { 501: 1, 502: 2, 503: 2, 511: 1, 512: 2, 513: 2 }; // 511〜513 = 本番の 3 回 (まとめ役 18:37)・501〜503 は練習用
export const levelOf = (seed) => FIXED_LEVEL[seed] ?? seed % 3;
const p = (name, side, h, x, z, more = {}) => ({ name, side, h, x, z, ...more });
/** h = 高さ m (水がこれをこえると車は入れない)。x・z = 模型の上の場所 */
export const PLACES = [
  p('もりのおく', '北', 9, -7.2, -3.4, { far: true, shelter: true }), p('たかだい', '北', 8, -3.4, -3.6, { beds: 7, shelter: true }), p('おてら前', '北', 5, 0.6, -3.2, { shelter: true }),
  p('あぜみち', '北', 2.4, -5.2, -1.4, { shore: true }), p('はしのたもと', '北', 2.2, -0.8, -1.2, { shore: true }), p('ふなつき', '北', 1.2, 4.2, -1.6, { shore: true }), p('まつばら', '北', 3.2, 7.2, -2.8, { far: true, shelter: true }),
  p('えきまえ', '南', 4, -2.6, 2.6, { beds: 5, shelter: true }), p('いちば', '南', 2.6, 0.8, 1.8, { shore: true, shelter: true }), p('かわしも', '南', 1, 4, 1.4, { shore: true }), p('みなと', '南', 1.6, 7.2, 2.4, { far: true, shore: true }), p('みずべ', '南', 1.4, -6.4, 1.6, { far: true, shore: true })];
export const at = (name) => PLACES.findIndex((q) => q.name === name);
const r = (a, b, min, low, bridge) => ({ a: at(a), b: at(b), min, low, bridge });
/** min = かかる分、low = 一番低い所の高さ m (水がこれをこえると通れない) */
export const ROADS = [
  r('もりのおく', 'たかだい', 8, 7), r('たかだい', 'おてら前', 6, 5), r('もりのおく', 'あぜみち', 7, 3), r('たかだい', 'あぜみち', 7, 3.6), r('あぜみち', 'はしのたもと', 6, 2.2), r('たかだい', 'はしのたもと', 6, 3.2), r('おてら前', 'はしのたもと', 5, 2.6), r('おてら前', 'ふなつき', 6, 1.8), r('ふなつき', 'まつばら', 6, 1.6), r('おてら前', 'まつばら', 9, 3.4),
  r('あぜみち', 'みずべ', 6, 2.5, '西の橋'), r('はしのたもと', 'いちば', 4, 3.4, '中の橋'), r('ふなつき', 'かわしも', 5, 1.4, '東の橋'),
  r('みずべ', 'えきまえ', 7, 1.9), r('えきまえ', 'いちば', 4, 3), r('いちば', 'かわしも', 6, 1.5), r('かわしも', 'みなと', 6, 1.3), r('いちば', 'みなと', 9, 2.1)];
export const roadName = (e) => `${PLACES[e.a].name}-${PLACES[e.b].name}`;
export const roadOf = (text) => { const [a, b] = String(text).split(/[-〜ー–]/).map((s) => at(s.trim())); return ROADS.findIndex((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a)); };
/** 台風: 番ごとの水の高さ・風・倒れる木 */
export function storm(seed, level) {
  const top = [1.7, 2.45, 3.1][level] + (draw(seed, 'top') - 0.5) * 0.2, peak = 7.5 + draw(seed, 'peak') * 2, base = 0.35 + draw(seed, 'base') * 0.15, water = Array.from({ length: TURNS + 4 }, (_, t) => { const u = t <= peak ? Math.sin((t / peak) * Math.PI / 2) ** 1.6 : 1 - (t - peak) * 0.05; return Math.round((base + (top - base) * u) * 100) / 100; });
  const wind = Array.from({ length: TURNS }, (_, t) => draw(seed, 'wind', t) < [0.12, 0.25, 0.38][level] + (Math.abs(t - peak) < 2 ? 0.12 : 0)); wind[0] = false;
  const order = ROADS.map((_, i) => i).filter((i) => !ROADS[i].bridge).sort((a, b) => draw(seed, 'tree', a) - draw(seed, 'tree', b)), trees = order.slice(0, 2 + level).map((road, i) => ({ road, from: Math.round(15 + draw(seed, 'treeAt', i) * 100) }));
  return { water, wind, trees, waterAt: (m) => water[Math.min(water.length - 1, Math.max(0, Math.floor(m / STEP)))] };
}
/** 3 番先までの予報。先ほど幅が広い */
export const forecast = (st, seed, t) => [1, 2, 3].map((n) => { const w = st.water[Math.min(st.water.length - 1, t + n)], e = 0.1 * n, c = w + (draw(seed, 'fc', t, n) - 0.5) * e; return { n, low: Math.max(0, Math.round((c - e) * 10) / 10), high: Math.round((c + e) * 10) / 10, wind: t + n < TURNS ? (draw(seed, 'fw', t, n) < 0.85 ? st.wind[t + n] : !st.wind[t + n]) : null }; });
export const open = (st, cleared, road, m) => st.waterAt(m) <= ROADS[road].low && !st.trees.some((q) => q.road === road && m >= q.from && !(cleared[road] <= m));
/** 車の道: m0 分に出て、一番早く着く道。通っている間も、着く時も、水と木をよけられる道だけ */
export function route(st, cleared, from, to, m0) {
  const best = PLACES.map(() => Infinity), prev = PLACES.map(() => null), done = PLACES.map(() => false); best[from] = m0;
  for (;;) { let u = -1; best.forEach((b, i) => { if (!done[i] && b < Infinity && (u < 0 || b < best[u])) u = i; }); if (u < 0) return null; if (u === to) break; done[u] = true;
    ROADS.forEach((e, i) => { if (e.a !== u && e.b !== u) return; const w = e.a === u ? e.b : e.a, t = best[u] + e.min; if (!open(st, cleared, i, best[u]) || !open(st, cleared, i, t) || st.waterAt(t) > PLACES[w].h || t >= best[w]) return; best[w] = t; prev[w] = { from: u, road: i, enter: best[u], leave: t }; }); }
  const path = []; for (let q = to; q !== from; q = prev[q].from) path.unshift({ ...prev[q], to: q }); return { at: best[to], path };
}
const far = (a, b) => Math.hypot(PLACES[a].x - PLACES[b].x, PLACES[a].z - PLACES[b].z);
/** ボートは川ぞいの区へ、水の上をまっすぐ。ヘリはどこへでも */
export const sail = (from, to, m0) => ({ at: m0 + Math.round(4 + far(from, to) * 1.6), path: [{ from, to, enter: m0 }] });
export const fly = (from, to, m0) => ({ at: m0 + Math.round(5 + far(from, to) * 0.6), path: [{ from, to, enter: m0 }] });
