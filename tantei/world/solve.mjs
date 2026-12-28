// 証拠から、ありえる答えを全部数える。真相は受け取らない。使うのは、探偵に見せる決まりと証拠だけ
import { ROOMS, CLOCK_ROOM, SPOTS, TOOLS, THEFT_TIMES } from './house.mjs';
import { conflicts } from './evidence.mjs';
const ALL = (1 << ROOMS.length) - 1, R0 = 1 << CLOCK_ROOM, P6 = [0, 1, 2, 3, 4, 5];

/** 必ず行った部屋 (req) を、ちがう時に 1 つずつ割り当てられるか */
export function canVisit(dom, req, used = 0) {
  if (!req.length) return true;
  const [r, ...rest] = req, bit = 1 << r;
  for (let s = 0; s < 6; s++) if (!(used & (1 << s)) && dom[s] & bit && canVisit(dom, rest, used | (1 << s))) return true;
  return false;
}
export function index(evidence) {
  const ix = { acc: Array(6).fill(null), rooms: new Map(), lid: null, tool: new Map(), spot: new Map(), pairs: [] };
  for (const e of evidence) {
    if (e.kind === 'ask') ix.acc[e.p] = e.account;
    else if (e.kind === 'room') ix.rooms.set(e.r, e);
    else if (e.kind === 'box') ix.lid = e.lid;
    else if (e.kind === 'tool') ix.tool.set(e.m, e.touched);
    else if (e.kind === 'spot') ix.spot.set(e.k, e.clock);
    else if (e.kind === 'pair' && e.ok) ix.pairs.push(e);
  }
  return ix;
}
/** ありえる筋の一覧: { C, T, K, sw, H (かくした部屋), M の一覧, 入れ物の一覧, dom, req } */
export function stories(evidence) {
  const ix = index(evidence), out = [];
  const found = [...ix.spot].find(([, v]) => v)?.[0];
  const spots = SPOTS.filter((k) => (found !== undefined ? k.id === found : ix.spot.get(k.id) !== false) && !(ix.rooms.has(k.room) && !ix.rooms.get(k.room).touched[SPOTS.filter((x) => x.room === k.room).indexOf(k)]));
  const tools = TOOLS.filter((t) => (ix.lid === null || t.lid === ix.lid) && ix.tool.get(t.id) !== false);
  const req = P6.map((p) => [...ix.rooms.values()].filter((e) => e.visitors?.includes(p)).map((e) => e.r));
  let base = ALL; const ban = P6.map((p) => [...ix.rooms.values()].reduce((m, e) => (e.visitors && !e.visitors.includes(p) ? m & ~(1 << e.r) : m), base));
  for (const C of P6) for (const T of THEFT_TIMES) for (const K of P6) {
    if (K === C || ix.acc[K]?.some((e) => e.silent) || ix.acc[C]?.some((e) => e.silent)) continue;
    if (ix.acc[C] && [T, T + 1].some((s) => ix.acc[C][s].with.length || ix.acc[C][s].room === CLOCK_ROOM)) continue;
    for (let sw = 0; sw < 5; sw++) {
      const dom = domains(ix, ban, C, T, K, sw); if (!dom) continue;
      if (!ix.pairs.every((e) => pairFits(ix, e, K, sw))) continue;
      const Ms = tools.filter((t) => toolFits(dom[C], req[C], t.room, T)); if (!Ms.length) continue;
      for (let H = 0; H < 9; H++) {
        const bit = 1 << H, ks = spots.filter((k) => k.room === H);
        if (!ks.length || !(dom[C][T + 1] & bit)) continue;
        const d2 = dom.map((d, p) => d.map((m, s) => (s !== T + 1 ? m : p === C ? bit : m & ~bit)));
        if (d2.some((d) => d.includes(0)) || !P6.every((p) => p === C || canVisit(d2[p], req[p]))) continue;
        const M2 = Ms.filter((t) => toolFits(d2[C], req[C], t.room, T));
        if (M2.length) out.push({ C, T, K, sw, H, Ms: M2.map((t) => t.id), ks: ks.map((k) => k.id), dom: d2, req });
      }
    }
  }
  return out;
}
export const toolFits = (dom, req, room, T) => {
  for (let s = 0; s < T; s++) if (dom[s] & (1 << room) && canVisit(dom.map((m, i) => (i === s ? 1 << room : m)), req)) return true;
  return false;
};
function domains(ix, ban, C, T, K, sw) {
  const dom = ban.map((m) => Array(6).fill(m));
  for (const p of P6) dom[p][T] &= p === C ? R0 : ~R0;
  dom[C][T + 1] &= ~R0;
  for (const p of P6) {
    const acc = ix.acc[p]; if (!acc) continue;
    if (p === K && !acc[sw].silent && acc[sw].room === acc[sw + 1].room) return null;
    for (let i = 0; i < 6; i++) {
      const e = acc[i], s = p === K ? (i === sw ? i + 1 : i === sw + 1 ? i - 1 : i) : i;
      if (e.silent) continue;
      if (p === C && (i === T || i === T + 1)) { if (i === T + 1) dom[C][i] &= ~(1 << e.room); continue; }
      const bit = 1 << e.room;
      for (const q of P6) dom[q][s] &= q === p || e.with.includes(q) ? bit : ~bit;
      if (e.clock === 'あった' && s >= T) return null;
      if (e.clock === '無かった' && s <= T) return null;
    }
  }
  return dom.some((d) => d.includes(0)) ? null : dom;
}
function pairFits(ix, e, K, sw) {
  const hit = conflicts(ix.acc[e.p], ix.acc[e.q], e.p, e.q);
  const who = [e.p, e.q].includes(K) && hit.some((s) => s === sw || s === sw + 1);
  return who ? e.fixed?.p === K && e.fixed.s === sw : !e.fixed;
}
/** 答え (だれ・いつ・どうやって・どの入れ物) の一覧。1 つなら決まり */
export function answers(evidence, list = stories(evidence)) {
  const set = new Map();
  for (const h of list) for (const M of h.Ms) for (const k of h.ks) set.set(`${h.C}|${h.T}|${M}|${k}`, { C: h.C, T: h.T, M, k });
  return [...set.values()];
}
