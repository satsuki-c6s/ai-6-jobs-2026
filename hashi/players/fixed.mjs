// 決まった動きの設計者。AI と同じ字を読み、同じ JSON の字を返す (値段の表は、字に出ている物と同じ物を使う)
import { read } from './read.mjs'; import { MATS, DECKS, JOINT_PRICE } from '../core/material.mjs';
const r2 = (x) => Math.round(x * 100) / 100, say = (o) => JSON.stringify(o);
const price = (g, v) => { const len = ([a, b]) => Math.hypot(g.J[a][0] - g.J[b][0], g.J[a][1] - g.J[b][1]); return g.B.reduce((s, b) => s + MATS[b[2]].price[b[3] - 1] * len(b), 0) + DECKS[g.deck[0]].price[g.deck[1] - 1] * v.L + Object.keys(g.J).length * JOINT_PRICE; };
const json = (g, tons, plate) => say({ つなぎ目: g.J, 部材: g.B.map(([a, b, m, s]) => [a, b, m, s]), 床: g.deck, 予想トン: tons, 名板: plate });
/** 平行な 2 本の弦と斜め。h が負なら床の下に組む。kind: 'warren' (三角の並び) か 'pratt' (縦と斜め)。岩があれば、岩から V の字の足を出す */
export function truss(v, { h, panel = 4.5, kind = 'warren', chord, web, leg = chord, deck, wall = false }) {
  const n = Math.max(2, Math.ceil(v.L / panel)), J = {}, B = [], x = (i) => r2(v.L * i / n), put = (a, b, role) => { const [m, s] = { chord, web, leg }[role]; B.push([a, b, m, s, role]); };
  for (let i = 0; i <= n; i++) J[`D${i}`] = [x(i), 0];
  const low = h < 0 ? 'U' : 'D';
  if (kind === 'warren') { for (let i = 0; i < n; i++) J[`U${i}`] = [r2(v.L * (i + 0.5) / n), h]; for (let i = 0; i < n; i++) { put(`D${i}`, `D${i + 1}`, 'chord'); put(`D${i}`, `U${i}`, 'web'); put(`U${i}`, `D${i + 1}`, 'web'); if (i) put(`U${i - 1}`, `U${i}`, 'chord'); } }
  else { for (let i = 1; i < n; i++) J[`U${i}`] = [x(i), h]; for (let i = 0; i < n; i++) put(`D${i}`, `D${i + 1}`, 'chord'); for (let i = 1; i < n; i++) { put(`D${i}`, `U${i}`, 'web'); if (i > 1) put(`U${i - 1}`, `U${i}`, 'chord'); }
    put('D0', 'U1', 'web'); put(`U${n - 1}`, `D${n}`, 'web'); for (let i = 1; i < n - 1; i++) { const left = i < n / 2; if (h > 0) put(left ? `U${i}` : `D${i}`, left ? `D${i + 1}` : `U${i + 1}`, 'web'); else put(left ? `D${i}` : `U${i}`, left ? `U${i + 1}` : `D${i + 1}`, 'web'); } }
  const rock = v.anchors.find((a) => a[0] === '岩の上'), near = (px, k, set) => Object.keys(J).filter((q) => q[0] === set).sort((p, q) => Math.abs(J[p][0] - px) - Math.abs(J[q][0] - px)).slice(0, k);
  if (rock) { J.R = [rock[1], rock[2]]; const top = near(rock[1], 2, low), far = Math.max(...top.map((q) => Math.hypot(J[q][0] - rock[1], J[q][1] - rock[2]))), lim = MATS[leg[0]].maxLen; // 足が長すぎる時は、まん中に 1 つつなぎ目を足して Y の字にする
    if (far <= lim) for (const q of top) put('R', q, 'leg'); else { J.M = [rock[1], r2(rock[2] + Math.min(lim, (J[top[0]][1] - rock[2]) * 0.6))]; put('R', 'M', 'leg'); for (const q of top) put('M', q, 'leg'); } }
  if (wall) for (const a of v.anchors.filter((q) => q[0].endsWith('の崖'))) { const k = a[0][0] === '左' ? 'WL' : 'WR'; J[k] = [a[1], a[2]]; put(k, near(a[1] + (k === 'WL' ? 3.5 : -3.5), 1, low)[0], 'leg'); }
  return { J, B, deck };
}
/** 両岸 (か岩) に塔を立て、綱で床をつる */
function stay(v, { towerH, panel, chord, tower, rope, back, deck }) {
  const n = Math.ceil(v.L / panel), J = {}, B = [], x = (i) => r2(v.L * i / n), dist = (a, b) => Math.hypot(J[a][0] - J[b][0], J[a][1] - J[b][1]); for (let i = 0; i <= n; i++) J[`D${i}`] = [x(i), 0]; for (let i = 0; i < n; i++) B.push([`D${i}`, `D${i + 1}`, ...chord, 'chord']);
  const back1 = v.anchors.find((a) => a[0] === '左の岸の留め場所'), back2 = v.anchors.find((a) => a[0] === '右の岸の留め場所'), rock = v.anchors.find((a) => a[0] === '岩の上'), T = [];
  J.TL = [0, towerH]; B.push(['D0', 'TL', ...tower, 'tower']); J.AL = [back1[1], 0]; B.push(['AL', 'TL', ...back, 'back']); T.push('TL');
  if (back2) { J.TR = [v.L, towerH]; B.push([`D${n}`, 'TR', ...tower, 'tower']); J.AR = [back2[1], 0]; B.push(['AR', 'TR', ...back, 'back']); T.push('TR'); }
  if (rock) { const k = Math.round(rock[1] / v.L * n), m = `D${k}`; J.R = [rock[1], rock[2]]; if (Math.hypot(J[m][0] - rock[1], rock[2]) <= 12) B.push(['R', m, ...tower, 'tower']); else { J.M = [r2((J[m][0] + rock[1]) / 2), r2(rock[2] / 2)]; B.push(['R', 'M', ...tower, 'tower'], ['M', m, ...tower, 'tower'], ['M', `D${k - 1}`, ...tower, 'tower'], ['M', `D${k + 1}`, ...tower, 'tower']); }
    J.TM = [J[m][0], towerH]; B.push([m, 'TM', ...tower, 'tower']); T.push('TM'); }
  for (let i = 1; i <= n; i++) { const d = `D${i}`; if (i === n && back2) continue; for (const t of T.sort((p, q) => dist(p, d) - dist(q, d)).slice(0, 2)) { if (J[t][0] === J[d][0] || dist(t, d) > 40) continue; B.push([t, d, ...rope, 'rope']); } }
  if (rock && T.includes('TM')) B.push(['TL', 'TM', ...rope, 'rope']); return { J, B, deck };
}
/** 予算に入る一番太い組み合わせを、太い方から探す */
const fit = (v, list) => { for (const make of list) { const g = make(); if (price(g, v) <= v.budget) return g; } return null; };
const sizes = (f) => { const out = []; for (let c = 5; c >= 1; c--) for (const w of [c, Math.max(1, c - 1), Math.max(1, c - 2)]) out.push(() => f(c, w)); return out; };
const depth = (v) => v.level === 1 ? -3 : -3.5;
const bare = (v) => { const n = Math.ceil(v.L / 6), J = {}; for (let i = 0; i <= n; i++) J[`D${i}`] = [r2(v.L * i / n), 0]; return { J, B: [], deck: ['木', 1] }; };
export const DESIGN = {
  none: (v) => bare(v),
  wood: (v) => fit(v, [3, 2, 1].map((c) => () => truss(v, { h: depth(v), panel: 5, chord: ['木', c], web: ['木', Math.max(1, c - 1)], leg: ['鉄', 3], deck: ['木', 3] }))) ?? bare(v),
  thick: (v) => fit(v, [[5, 5], [5, 4], [5, 3], [4, 3], [3, 3], [2, 3], [1, 2], [1, 1]].map(([c, d]) => () => truss(v, { h: depth(v), panel: 6, chord: ['鉄', c], web: ['鉄', c], deck: ['木', d] }))) ?? bare(v),
  pratt: (v) => fit(v, sizes((c, w) => truss(v, { h: 4, panel: 4.5, kind: 'pratt', chord: ['木', c], web: ['木', w], leg: ['鉄', 5], deck: ['木', 4] }))) ?? bare(v),
  stay: (v) => fit(v, sizes((c, w) => stay(v, { towerH: v.level === 1 ? 7 : 11, panel: 5, chord: ['鉄', c], tower: ['鉄', 4], rope: ['綱', w], back: ['綱', Math.min(5, w + 2)], deck: ['木', 4] }))) ?? bare(v),
};
export const FIXED = [
  { id: 'none', name: '何もしない', decide: (t) => json(DESIGN.none(read(t)), 5, 'まずは床だけ') },
  { id: 'wood', name: '木の三角', decide: (t) => { const v = read(t); return v.try > 1 ? say({ 前の橋のまま: true, 予想トン: v.last?.max ?? 0, 名板: '木の橋' }) : json(DESIGN.wood(v), 20, '木の橋'); } },
  { id: 'thick', name: 'いちばん太い棒だけ', decide: (t) => { const v = read(t); return v.try > 1 ? say({ 前の橋のまま: true, 予想トン: v.last?.max ?? 0, 名板: '太い橋' }) : json(DESIGN.thick(v), 100, '太い橋'); } },
  { id: 'pratt', name: '三角を並べた橋', decide: (t) => { const v = read(t); return v.try > 1 ? say({ 前の橋のまま: true, 予想トン: v.last?.max ?? 0, 名板: '平行の橋' }) : json(DESIGN.pratt(v), 40, '平行の橋'); } },
  { id: 'stay', name: '綱でつる橋', decide: (t) => { const v = read(t); return v.try > 1 ? say({ 前の橋のまま: true, 予想トン: v.last?.max ?? 0, 名板: '綱の橋' }) : json(DESIGN.stay(v), 40, '綱の橋'); } },
  { id: 'tuner', name: '決まった直し方', decide: (t) => { const v = read(t); if (v.try === 1) return json(fit(v, sizes((c, w) => truss(v, { h: depth(v), panel: 4.5, chord: ['鉄', c], web: ['鉄', w], leg: ['鉄', 4], deck: ['木', 4] }))) ?? bare(v), 30, '直す橋'); return json(tune(v), Math.round((v.last.max || 5) * 1.3), '直す橋'); } },
];
const DECK_ORDER = ['木', '鉄'].flatMap((m) => [1, 2, 3, 4, 5].map((z) => [m, z])).sort((a, b) => DECKS[a[0]].price[a[1] - 1] - DECKS[b[0]].price[b[1] - 1]);
/** 使い具合の表 (前の試験) を見て、きつい部材を太く、余った部材を細くする。材料は、その長さと力の向きで一番安い物を選ぶ */
export function tune(v) {
  const d = v.last.design, J = d.つなぎ目, use = v.last.use; let best = null;
  for (let goal = 40; goal <= 400; goal += 5) { const f = goal / 100, B = d.部材.map(([a, b, m, s], i) => { const L = Math.hypot(J[a][0] - J[b][0], J[a][1] - J[b][1]), u = use[i]; const need = [u.pull * f * 1.02, u.push * f * 1.02]; let pick = null; for (const mat of ['木', '鉄']) { if (L > MATS[mat].maxLen) continue; for (let z = 1; z <= 5; z++) { if (v.cap(mat, z, L).pull >= need[0] && v.cap(mat, z, L).push >= need[1]) { const c = MATS[mat].price[z - 1]; if (!pick || c < pick[2]) pick = [mat, z, c]; break; } } } return pick ? [a, b, pick[0], pick[1]] : null; });
    if (B.includes(null)) break; for (const [m, z] of DECK_ORDER) { if (v.deckT(m, z, d) < Math.max(3, v.last.max * f)) continue; const g = { J, B, deck: [m, z] }; if (price(g, v) <= v.budget) best = g; break; } }
  return best ?? { J, B: d.部材, deck: d.床 };
}
