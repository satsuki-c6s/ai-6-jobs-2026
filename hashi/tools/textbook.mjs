// 教科書の答え (手で出した式) と、骨組みの計算を突き合わせる。node textbook.mjs
import { factor, reactions } from '../core/truss.mjs'; import { euler, pushCap, MATS, DECKS, G } from '../core/material.mjs'; import { deckTruck } from '../core/world.mjs'; import { makeValley } from '../core/valley.mjs'; import { check } from '../core/check.mjs'; import { build, pose } from '../core/cross.mjs'; import { DESIGN } from '../players/fixed.mjs';
let bad = 0; const eq = (name, got, want, tol = 1e-6) => { const ok = Math.abs(got - want) <= tol * Math.max(1, Math.abs(want)); if (!ok) bad++; console.log(`${ok ? '合う' : '違う'}  ${name}  計算 ${got.toFixed(6)}  手 ${want.toFixed(6)}`); };
const run = (J, B, F, P) => { const bars = B.map(([a, b, EA = 1e5]) => ({ a, b, EA })), f = factor(J, bars, F), load = new Float64Array(J.length * 2); if (!f.ok) return { ok: false, joint: f.joint }; for (const [j, x, y] of P) { load[2 * j] += x; load[2 * j + 1] += y; } const r = f.solve(load); return { ok: true, ...r, R: reactions(J, bars, F, f.geo, r.N, load) }; };
const pin = [1, 1], roll = [0, 1], S2 = Math.SQRT2;
{ // 1. 三角 1 つ。底 6m・高さ 4m (3-4-5)・頂点に 80 の重さ → 斜め = −80/2 × 5/4 = −50、底 = 50 × 3/5 = 30
  const t = run([[0, 0], [6, 0], [3, 4]], [[0, 2], [1, 2], [0, 1]], [pin, roll], [[2, 0, -80]]); eq('三角・斜め', t.N[0], -50); eq('三角・底', t.N[2], 30); eq('三角・左の支え', t.R[1], 40); eq('三角・右の支え', t.R[3], 40); }
{ // 2. 平行弦 (プラット) 4 間・1 間 4m・高さ 3m・まん中の下に 60。切断法: 支え 30。上弦 (間 2) = −30×8/3 = −80、下弦 (間 2) = 30×4/3 = 40、斜め (間 1 端の柱) = −30×5/3 = −50、斜め (間 2) = 30×5/3 = 50
  const J = [[0, 0], [4, 0], [8, 0], [12, 0], [16, 0], [4, 3], [8, 3], [12, 3]], B = [[0, 1], [1, 2], [2, 3], [3, 4], [5, 6], [6, 7], [0, 5], [4, 7], [1, 5], [2, 6], [3, 7], [5, 2], [7, 2]], F = [pin, , , , roll], t = run(J, B, F, [[2, 0, -60]]);
  eq('平行弦・上弦', t.N[4], -80); eq('平行弦・下弦', t.N[1], 40); eq('平行弦・端の柱', t.N[6], -50); eq('平行弦・斜め', t.N[11], 50); eq('平行弦・まん中の縦', t.N[9], 0); eq('平行弦・つり下げの縦', t.N[8], 0); eq('平行弦・支えの合計', t.R[1] + t.R[9], 60);
  // 3. たわみ (仮想仕事): d = Σ N n L / EA。n = N/60
  const L = B.map(([a, b]) => Math.hypot(J[a][0] - J[b][0], J[a][1] - J[b][1])), N = [40, 40, 40, 40, -80, -80, -50, -50, 0, 0, 0, 50, 50]; eq('平行弦・まん中のたわみ', -t.u[5], N.reduce((s, x, i) => s + x * (x / 60) * L[i] / 1e5, 0)); }
{ // 4. 余分な部材がある形: 3 本の棒で 1 点をつる。まん中の長さ 3、左右は 45 度 (長さ 3√2)、EA は同じ。まん中 = P / (1 + 2 cos³45) = P / (1 + 1/√2)、左右 = まん中 × cos²45
  const t = run([[0, 0], [-3, 3], [0, 3], [3, 3]], [[0, 1], [0, 2], [0, 3]], [, pin, pin, pin], [[0, 0, -100]]), mid = 100 / (1 + 1 / S2); eq('3 本づり・まん中', t.N[1], mid); eq('3 本づり・左', t.N[0], mid / 2); eq('3 本づり・下がる量', -t.u[1], mid * 3 / 1e5); }
{ // 5. 四角に両方の斜め (余分 1 本)。1 辺 3m・EA 同じ・右上に横 50。力の方法: 余分な斜め X = P(1/√2)(... ) を手で解くと、斜めの差 = 50√2、Σ n²L = 4×(1/2)×3 + 2×3√2 = 6 + 6√2
  const J = [[0, 0], [3, 0], [0, 3], [3, 3]], B = [[0, 1], [0, 2], [1, 3], [2, 3], [0, 3], [1, 2]], t = run(J, B, [pin, pin], [[3, 50, 0]]); // 下の 0-1 は両端が止まっているので力 0
  // 基本の形 = 斜め 1-2 を外す: 上 0・斜め 0-3 = 50√2・右の縦 = −50・左の縦 0。余分 1-2 に 1: 上 −1/√2・左右の縦 −1/√2・斜め 0-3 = 1
  const n0 = [0, -50, 0, 50 * S2], n1 = [-1 / S2, -1 / S2, -1 / S2, 1], L = [3, 3, 3, 3 * S2], a = n0.reduce((s, x, i) => s + x * n1[i] * L[i], 0), b = n1.reduce((s, x, i) => s + x * x * L[i], 0) + 3 * S2, X = -a / b; eq('両斜め・余分な斜め', t.N[5], X); eq('両斜め・もう 1 本', t.N[4], 50 * S2 + X); eq('両斜め・上', t.N[3], -X / S2); eq('両斜め・右の縦', t.N[2], -50 - X / S2); }
{ // 6. 立たない形: 四角だけ・まっすぐ 2 本
  const sq = run([[0, 0], [3, 0], [0, 3], [3, 3]], [[0, 2], [1, 3], [2, 3]], [pin, pin], [[3, 1, 0]]); eq('四角だけ = 立たない', sq.ok ? 1 : 0, 0); const line = run([[0, 0], [3, 0], [6, 0]], [[0, 1], [1, 2]], [pin, , pin], [[1, 0, -1]]); eq('まっすぐ 2 本 = 立たない', line.ok ? 1 : 0, 0);
  // ほとんど一直線 (3m で 1cm ずれ) は立つが、大きく下がる: d = P L / (2 EA sin²)
  const near = run([[0, 0], [3, 0.01], [6, 0]], [[0, 1], [1, 2]], [pin, , pin], [[1, 0, -1]]), l = Math.hypot(3, 0.01); eq('ほとんど一直線・下がる量', -near.u[3], l / (2 * 1e5 * (0.01 / l) ** 2)); }
{ // 7. オイラーの式: 両端が自由に曲がる棒を 200 個に刻み、曲がり始める力を行列で出す (差分の固有値)。1 辺 0.1m の木 4m
  const E = MATS.木.E, I = 0.1 ** 4 / 12, L = 4, n = 200, h = L / n; const lam = (2 - 2 * Math.cos(Math.PI / n)) / (h * h); // −y'' = λ y の一番小さい固有値 (差分の答え)
  let y = Array.from({ length: n - 1 }, (_, i) => 1 + (i % 7) * 0.1), mu = 0; for (let it = 0; it < 60; it++) { const c = [], d = [...y]; let b = 2; c[0] = -1 / b; d[0] = d[0] / b; for (let i = 1; i < n - 1; i++) { b = 2 + c[i - 1]; c[i] = -1 / b; d[i] = (d[i] + d[i - 1]) / b; } for (let i = n - 3; i >= 0; i--) d[i] -= c[i] * d[i + 1]; const m = Math.hypot(...d) / Math.hypot(...y); mu = 1 / (m * h * h); y = d.map((v) => v / Math.hypot(...d)); }
  eq('曲がり始める力 (刻んで解く) と π²EI/L²', E * I * mu, euler(E, I, L), 1e-4); eq('差分の固有値', mu, lam, 1e-6);
  eq('太く短い棒は、つぶれる力に近い', pushCap('鉄', 5, 0.2) / MATS.鉄.sec[4].push, 1, 1e-3); eq('細く長い棒は、曲がる力に近い', pushCap('木', 1, 60) / euler(E, I, 60), 1, 1e-2); }
{ // 8. 床の板: 長さ 4m の板のまん中に後輪 1 つ (前輪は 4m 先で板の外)。曲げ = P L/4 + w L²/8。持てる重さを手で解いた式と、表の数
  const sec = DECKS.木.sec[2], T = (sec.bend - sec.w * 16 / 8) / (4 / 4) * 3 / G; eq('床の板・持てるトラック', deckTruck('木', 3, 4), T, 0.1 / T);
  // 9. 本物の橋で: 車がどこにいても、つなぎ目ごとの力がつり合い、支えの合計 = 橋 + 床 + 車 + 風
  let most = 0, sum = 0, n = 0; for (let seed = 1; seed <= 5; seed++) for (const lv of [1, 2, 3]) { const v = makeValley(seed, lv); for (const id of ['wood', 'thick', 'pratt']) { const g = DESIGN[id](v), c = check(JSON.stringify({ つなぎ目: g.J, 部材: g.B.map((b) => b.slice(0, 4)), 床: g.deck, 予想トン: 1, 名板: '' }), v); if (!c.ok) { bad++; console.log('違う', c.why); continue; } const m = build(c.design, v);
    for (const x of [3.3, v.L / 2, v.L - 1]) for (const w of [-1, 0, 1]) { const T = 12, p = pose(m, x, T, w, new Set()), load = m.loadAt(x, T, w), R = reactions(m.J, m.bars, m.fix, m.bars.map((b) => ({ c: (m.J[b.b][0] - m.J[b.a][0]) / b.L, s: (m.J[b.b][1] - m.J[b.a][1]) / b.L })), p.N, load); let up = 0, down = 0; for (let j = 0; j < m.J.length; j++) for (const k of [0, 1]) { const r = R[2 * j + k], held = m.fix[j][k]; if (!held) most = Math.max(most, Math.abs(r)); else if (k) up += r; if (k) down += load[2 * j + 1]; }
      const wheels = [x, x - 4].filter((a) => a >= 0 && a <= v.L).reduce((a, q, i) => a + T * G / (q === x ? 6 : 3), 0), hand = m.bars.reduce((a, b) => a + b.w, 0) + m.dk.w * v.L - w * v.wind * v.L + wheels; sum = Math.max(sum, Math.abs(up - hand), Math.abs(up + down)); n++; } } }
  eq(`本物の橋 ${n} 通り・止めていないつなぎ目に残る力 (kN)`, most, 0, 1e-5); eq('本物の橋・支えの合計と重さの合計の差 (kN)', sum, 0, 1e-5); }
console.log(bad ? `違う物 ${bad}` : '全部合う'); process.exit(bad ? 1 : 0);
