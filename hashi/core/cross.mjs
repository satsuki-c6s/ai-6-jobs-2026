// トラックを渡す試験。1 本ずつ外して計算し直す。骨組み 1 枚の計算 (車・風は半分ずつ)
import { MATS, DECKS, G, pushCap, pullCap } from './material.mjs'; import { factor } from './truss.mjs';
export const AXLE = 4, SAG = 40, TIP = 0.3, MAX_T = 300, STEP = 0.25;
export function build(d, v) {
  const J = d.joints, bars = d.bars.map((b) => { const L = Math.hypot(J[b.a][0] - J[b.b][0], J[b.a][1] - J[b.b][1]), s = MATS[b.mat].sec[b.size - 1]; return { ...b, L, EA: MATS[b.mat].E * s.A, pull: pullCap(b.mat, b.size), push: pushCap(b.mat, b.size, L), w: s.w * L, rope: b.mat === '綱' }; });
  const fix = J.map(([x, y]) => { const a = v.anchors.find((q) => Math.abs(q[1] - x) < 0.011 && Math.abs(q[2] - y) < 0.011); return a ? [a[3] === '固い', true] : [false, false]; }), dk = DECKS[d.deckMat].sec[d.deckSize - 1], X = d.deck.map((i) => J[i][0]);
  const dead = new Float64Array(J.length * 2), wind = new Float64Array(J.length * 2); for (const b of bars) { dead[2 * b.a + 1] -= b.w / 2; dead[2 * b.b + 1] -= b.w / 2; }
  for (let i = 1; i < X.length; i++) for (const k of [d.deck[i - 1], d.deck[i]]) { dead[2 * k + 1] -= dk.w * (X[i] - X[i - 1]) / 2; wind[2 * k + 1] += v.wind * (X[i] - X[i - 1]) / 2; }
  const cache = new Map(), set = (off) => { const key = [...off].sort((p, q) => p - q).join(','); let c = cache.get(key); if (c) return c; const on = bars.map((_, i) => i).filter((i) => !off.has(i)), f = factor(J, on.map((i) => bars[i]), fix); if (!f.ok) { c = { ok: false, joint: f.joint }; cache.set(key, c); return c; }
    const wide = (r) => { const N = new Float64Array(bars.length); on.forEach((i, k) => { N[i] = r.N[k]; }); return { N, u: r.u }; }; c = { ok: true, on, dead: wide(f.solve(dead)), wind: wide(f.solve(wind)), unit: d.deck.map((j) => { const p = new Float64Array(J.length * 2); p[2 * j + 1] = -1; return wide(f.solve(p)); }) }; cache.set(key, c); return c; };
  const stops = [...new Set([...Array.from({ length: Math.floor((v.L + AXLE) / STEP) + 1 }, (_, i) => i * STEP), ...X, ...X.map((x) => x + AXLE)].map((x) => Math.round(x * 1e4) / 1e4))].filter((x) => x >= 0 && x <= v.L + AXLE).sort((p, q) => p - q);
  const m = { d, v, J, bars, fix, dk, X, set, stops };
  /** つなぎ目ごとの外の力 (橋・床・風・車)。確かめと、落ちる動きで使う */
  m.loadAt = (x, T, s) => { const f = Float64Array.from(dead, (q, i) => q + s * wind[i]); for (const [a, P] of axles(x, T)) { const q = onDeck(m, a); if (q) { f[2 * d.deck[q.i - 1] + 1] -= P * (1 - q.t); f[2 * d.deck[q.i] + 1] -= P * q.t; } } return f; };
  return m;
}
// 前輪 1/3・後輪 2/3。返す物 [場所, 力 kN (1 枚分)]
const axles = (x, T) => [[x, T * G / 6], [x - AXLE, T * G / 3]].filter((a) => a[1] > 0);
export const onDeck = (m, a) => { if (a < 0 || a > m.v.L) return null; let i = 1; while (i < m.X.length - 1 && a > m.X[i]) i++; const l = m.X[i] - m.X[i - 1]; return { i, l, t: (a - m.X[i - 1]) / l, z: a - m.X[i - 1] }; };
/** 1 つの姿: 車の場所 x・重さ T・風 s (0, 1 = 上へ, -1 = 下へ)・外れた部材 off */
export function pose(m, x, T, s, off) { const c = m.set(off); if (!c.ok) return c; const N = Float64Array.from(c.dead.N), u = Float64Array.from(c.dead.u), add = (r, k) => { for (let i = 0; i < N.length; i++) N[i] += k * r.N[i]; for (let i = 0; i < u.length; i++) u[i] += k * r.u[i]; };
  if (s) add(c.wind, s); for (const [a, P] of axles(x, T)) { const q = onDeck(m, a); if (!q) continue; add(c.unit[q.i - 1], P * (1 - q.t)); add(c.unit[q.i], P * q.t); } return { ok: true, N, u }; }
const ratio = (b, n) => n >= 0 ? n / b.pull : b.rope ? 0 : -n / b.push;
function deckLoad(m, x, T, s) { let worst = null; const w = m.dk.w - s * m.v.wind, A = axles(x, T).map(([a, P]) => ({ P, q: onDeck(m, a) })).filter((a) => a.q); for (const { q } of A) { let M = Math.abs(w) * q.z * (q.l - q.z) / 2; for (const o of A) if (o.q.i === q.i) M += o.P * Math.min(o.q.z, q.z) * (q.l - Math.max(o.q.z, q.z)) / q.l; if (!worst || M > worst.M) worst = { M, i: q.i, r: M / m.dk.bend }; } return worst; }
/** 1 台が渡る。broken = 初めから折れている部材。返す物 { ok, events, why } */
export function crossing(m, T, { stops = m.stops, onPose } = {}) {
  const broken = new Set(), events = [], end = (why, x, s, more = {}) => ({ ok: false, why, x, s, broken: [...broken], events: [...events, { kind: why, x, s, ...more }] });
  for (const x of stops) for (const s of m.v.wind ? [0, -1, 1] : [0]) { let p; const slack = new Set();
    for (;;) { const off = new Set([...broken, ...slack]); p = pose(m, x, T, s, off); if (!p.ok) return end('落ちた', x, s, { joint: p.joint, slack: [...slack] });
      let loose = -1, low = -1e-6; m.bars.forEach((b, i) => { if (b.rope && !off.has(i) && p.N[i] < low) { low = p.N[i]; loose = i; } }); if (loose >= 0) { slack.add(loose); continue; }
      let hot = -1, top = 1 + 1e-9; m.bars.forEach((b, i) => { if (!off.has(i)) { const r = ratio(b, p.N[i]); if (r > top) { top = r; hot = i; } } }); if (hot < 0) break; broken.add(hot); slack.clear(); events.push({ kind: '折れた', x, s, bar: hot, N: p.N[hot], how: p.N[hot] > 0 ? '引きちぎれた' : '押されて曲がった' }); }
    const dl = T > 0 ? deckLoad(m, x, T, s) : null; if (dl && dl.r > 1 + 1e-9) return end('床が折れた', x, s, { panel: dl.i }); const sag = Math.max(...m.d.deck.map((j) => Math.abs(p.u[2 * j + 1]))); if (sag > m.v.L / SAG) return end('たわみすぎた', x, s, { sag });
    const last = m.d.deck.at(-1); if (!m.fix[last][1] && x >= m.X.at(-2) && Math.abs(p.u[2 * last + 1]) > TIP) return end('岸に届かない', x, s, { sag: p.u[2 * last + 1] }); onPose?.(x, s, p, [...broken], [...slack]); }
  return { ok: true, broken: [...broken], events };
}
/** 試験の全部。max = 渡れた一番重い車 (0.1t きざみ)・first = 1 本も折れずに渡れる重さ */
export function trial(d, v) {
  const m = build(d, v), empty = crossing(m, 0, { stops: [0] }); if (!empty.ok || empty.broken.length) return { stands: false, max: 0, first: 0, fail: empty.ok ? { ...empty, why: '自分の重さで部材が折れた' } : empty, model: m };
  const at = (k) => crossing(m, k / 10), clean = (k) => { const r = at(k); return r.ok && !r.broken.length; }; let lo = 0, hi = MAX_T * 10; if (clean(hi)) return { stands: true, max: MAX_T, first: MAX_T, fail: null, model: m }; while (hi - lo > 1) { const k = (lo + hi) >> 1; if (clean(k)) lo = k; else hi = k; }
  const first = lo; let k = lo, fail = null; while (k < MAX_T * 10) { const r = at(k + 1); if (!r.ok) { fail = r; break; } k++; } return { stands: true, max: k / 10, first: first / 10, fail, model: m };
}
/** 部材ごとの、引く力と押す力の一番大きい時 (kN)。折れる事は数えず、ゆるんだ綱だけ外す。立たない形なら null */
export function forces(m, T) {
  const w = m.bars.map(() => ({ pull: 0, push: 0 }));
  for (const x of T > 0 ? m.stops : [0]) for (const s of m.v.wind ? [0, -1, 1] : [0]) { const off = new Set(); let p;
    for (;;) { p = pose(m, x, T, s, off); if (!p.ok) return null; let loose = -1, low = -1e-6; m.bars.forEach((b, i) => { if (b.rope && !off.has(i) && p.N[i] < low) { low = p.N[i]; loose = i; } }); if (loose < 0) break; off.add(loose); }
    p.N.forEach((n, i) => { if (n > w[i].pull) w[i].pull = n; if (-n > w[i].push) w[i].push = -n; }); }
  return w;
}
