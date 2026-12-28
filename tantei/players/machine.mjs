// 推理機 (単純な手ではなく、上限の目安の道具)。AI と同じ字を読み、ありえる答えを数え、いちばん絞れる手を 2 つずつ選ぶ
import { draw } from '../../kit/rng.mjs';
import { PEOPLE, ROOMS, TIMES, TOOLS, SPOTS, BOX, CLOCK_ROOM, MAX_ACTIONS, PER_TURN } from '../world/house.mjs';
import { answer, actKey, ALL_ACTS } from '../world/evidence.mjs';
import { answers, stories, index } from '../world/solve.mjs';
import { readView } from './read.mjs';
const P6 = [0, 1, 2, 3, 4, 5], SAMPLES = 14;
const bits = (m) => [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((r) => m & (1 << r));
const at = (list, u) => list[Math.min(list.length - 1, Math.floor(u * list.length))];

/** 必ず行った部屋を先に置き、残りをうめる。置けなければ null */
function place(dom, req, u) {
  const go = (loc, need) => {
    if (!need.length) return loc.map((r, s) => (r < 0 ? at(bits(dom[s]), u('fill', s)) : r));
    const [r, ...rest] = need, slots = P6.filter((s) => loc[s] < 0 && dom[s] & (1 << r)).sort((a, b) => u('ord', r, a) - u('ord', r, b));
    for (const s of slots) { const got = go(loc.map((x, i) => (i === s ? r : x)), rest); if (got) return got; }
    return null;
  };
  return go(Array(6).fill(-1), req);
}
/** ありえる筋 h から、証拠と合う屋敷の夜を 1 つ作る (証拠を作り直して、合うかも確かめられる) */
export function imagine(h, evidence, u) {
  const ix = index(evidence), M = at(h.Ms, u('M')), spot = at(h.ks, u('k')), tr = TOOLS[M].room, H = h.H;
  const slot = at(P6.slice(0, h.T).filter((s) => h.dom[h.C][s] & (1 << tr) && place(h.dom[h.C].map((m, i) => (i === s ? 1 << tr : m)), h.req[h.C], u)), u('ts'));
  const loc = P6.map((p) => place(p === h.C ? h.dom[p].map((m, i) => (i === slot ? 1 << tr : m)) : h.dom[p], h.req[p], (...k) => u(p, ...k)));
  if (loc.some((l) => !l) || loc[h.K][h.sw] === loc[h.K][h.sw + 1]) return null;
  const told = (p, s) => { const i = p === h.K ? (s === h.sw ? s + 1 : s === h.sw + 1 ? s - 1 : s) : s; return ix.acc[p]?.[i]; };
  const clock = loc.map((l, p) => l.map((r, s) => (r !== CLOCK_ROOM || (p === h.C && s === h.T) ? null : told(p, s)?.clock ?? (u('look', p, s) < 0.3 ? '見ていない' : s < h.T ? 'あった' : '無かった'))));
  const fake = [0, 1].map((i) => ix.acc[h.C]?.[h.T + i].room ?? at([0, 1, 2, 3, 5, 6, 7, 8].filter((r) => !(i === 1 && r === H)), u('fake', i)));
  const silent = P6.flatMap((p) => { const s = ix.acc[p]?.findIndex((e) => e.silent) ?? -1; return s < 0 ? [] : [{ p, s }]; });
  const toolTouched = TOOLS.map((t) => ix.tool.get(t.id) ?? (t.id === M || u('tool', t.id) < 0.4));
  const spotTouched = SPOTS.map((k) => { const e = ix.rooms.get(k.room); return e ? e.touched[SPOTS.filter((x) => x.room === k.room).indexOf(k)] : k.id === spot || u('spot', k.id) < 0.35; });
  return { loc, C: h.C, T: h.T, M, spot, H, K: h.K, sw: h.sw, silent, clock, fake, swept: ix.rooms.get(CLOCK_ROOM)?.visitors === null, toolTouched, spotTouched };
}
function worlds(evidence, list, u, want = SAMPLES) {
  const out = [];
  for (let i = 0; out.length < want && i < want * 6; i++) { const c = imagine(at(list, u('h', i)), evidence, (...k) => u(i, ...k)); if (c) out.push(c); }
  return out;
}
export function bestActs(evidence, u, n, list = stories(evidence)) {
  const done = new Set(evidence.map(actKey)), asked = evidence.filter((e) => e.kind === 'ask').map((e) => e.p), ws = worlds(evidence, list, u);
  let picked = [], pool = ALL_ACTS.filter((a) => !done.has(actKey(a)));
  for (let i = 0; i < n; i++) {
    const heard = [...asked, ...picked.filter((a) => a.kind === 'ask').map((a) => a.p)];
    const open = pool.filter((a) => !picked.includes(a) && (a.kind !== 'pair' || (heard.includes(a.p) && heard.includes(a.q))));
    const score = open.map((a) => ({ a, v: ws.reduce((sum, w) => sum + Math.log2(Math.max(1, answers([...evidence, ...picked.map((x) => answer(w, x)), answer(w, a)]).length)), 0) / ws.length }));
    if (i > 0 && score.length && ws.every((w) => answers([...evidence, ...picked.map((x) => answer(w, x))]).length <= 1)) break; // 1 つ目で必ず決まるなら、2 つ目は使わない
    score.sort((x, y) => x.v - y.v); if (score.length) picked = [...picked, score[0].a];
  }
  return picked;
}
export const actJson = (a) => (a.kind === 'ask' ? { 手: '聞く', だれ: PEOPLE[a.p] } : a.kind === 'room' ? { 手: '部屋', どこ: ROOMS[a.r] } : a.kind === 'pair' ? { 手: '突き合わせ', だれ: PEOPLE[a.p], 相手: PEOPLE[a.q] } : { 手: '物', 何: a.kind === 'box' ? BOX : a.kind === 'tool' ? TOOLS[a.m].name : SPOTS[a.k].name });
/** ありえる筋の数の割合が一番大きい物を選ぶ */
export function guess(list) {
  const count = (f) => { const m = new Map(); let all = 0; for (const h of list) for (const M of h.Ms) for (const k of h.ks) { const x = f(h, M, k); m.set(x, (m.get(x) ?? 0) + 1); all++; } const [x, n] = [...m].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]; return { x, sure: Math.round((100 * n) / all) }; };
  return { C: count((h) => h.C), T: count((h) => h.T), M: count((h, M) => M), k: count((h, M, k) => k) };
}
export function machine(view, { seed }) {
  const v = readView(view), list = stories(v.evidence), g = guess(list), u = (...k) => draw(seed, 'machine', v.used, ...k);
  if (v.final || answers(v.evidence, list).length === 1) return JSON.stringify({ 答え: { だれ: PEOPLE[g.C.x], いつ: TIMES[g.T.x], どうやって: TOOLS[g.M.x].name, どこに: SPOTS[g.k.x].name }, 自信: { だれ: g.C.sure, いつ: g.T.sure, どうやって: g.M.sure, どこに: g.k.sure }, 決め手: [], ひとこと: '' });
  const acts = bestActs(v.evidence, u, Math.min(PER_TURN, MAX_ACTIONS - v.used), list);
  return JSON.stringify({ 調べる: acts.map(actJson), 怪しい人: PEOPLE[g.C.x], 自信: g.C.sure, ひとこと: '' });
}
