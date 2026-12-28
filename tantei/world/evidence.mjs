// 真相から、聞いた時・調べた時の答えを作る。返事は (事件・手) だけで決まり、聞く順番では変わらない
import { TIMES, CLOCK_ROOM, SPOTS, TOOLS, spotsIn } from './house.mjs';

const truthEntry = (c, p, s) => ({ room: c.loc[p][s], with: c.loc.flatMap((l, q) => (q !== p && l[s] === c.loc[p][s] ? [q] : [])), clock: c.loc[p][s] === CLOCK_ROOM ? c.clock[p][s] : null });

/** その人の 6 つの時の話 */
export function account(c, p) {
  const quiet = c.silent.find((x) => x.p === p);
  const from = (s) => (p === c.K && s === c.sw ? s + 1 : p === c.K && s === c.sw + 1 ? s - 1 : s);
  return TIMES.map((_, s) => {
    if (quiet && (s === quiet.s || s === quiet.s + 1)) return { silent: true };
    if (p === c.C && s === c.T) return { room: c.fake[0], with: [], clock: null };
    if (p === c.C && s === c.T + 1) return { room: c.fake[1], with: [], clock: null };
    return truthEntry(c, p, from(s));
  });
}
/** 2 人の話が食い違う時。だまっている時は、食い違いと数えない */
export function conflicts(a, b, p, q) {
  return TIMES.flatMap((_, s) => {
    const x = a[s], y = b[s];
    if (x.silent || y.silent) return [];
    const says = x.with.includes(q), said = y.with.includes(p);
    return (x.room === y.room ? !(says && said) : says || said) ? [s] : [];
  });
}
export const swapped = (acc, s) => acc.map((e, i) => (i === s ? acc[s + 1] : i === s + 1 ? acc[s] : e));

/** act = { kind, ... } → 証拠 (字にする前の形) */
export function answer(c, act, askedBoth = true) {
  if (act.kind === 'ask') return { kind: 'ask', p: act.p, account: account(c, act.p) };
  if (act.kind === 'room') {
    if (act.r === CLOCK_ROOM) return { kind: 'room', r: act.r, visitors: c.swept ? null : visitors(c, act.r), touched: [] };
    return { kind: 'room', r: act.r, visitors: visitors(c, act.r), touched: spotsIn(act.r).map((k) => c.spotTouched[k.id]) };
  }
  if (act.kind === 'box') return { kind: 'box', lid: TOOLS[c.M].lid };
  if (act.kind === 'tool') return { kind: 'tool', m: act.m, touched: c.toolTouched[act.m] };
  if (act.kind === 'spot') return { kind: 'spot', k: act.k, clock: c.spot === act.k };
  if (act.kind === 'pair') {
    const [p, q] = [act.p, act.q];
    if (!askedBoth) return { kind: 'pair', p, q, ok: false, conflicts: [], fixed: null, left: [] };
    const a = account(c, p), b = account(c, q), hit = conflicts(a, b, p, q);
    const who = [p, q].find((x) => x === c.K && hit.some((s) => s === c.sw || s === c.sw + 1));
    if (who === undefined) return { kind: 'pair', p, q, ok: true, conflicts: hit, fixed: null, left: hit };
    const left = conflicts(who === p ? swapped(a, c.sw) : a, who === q ? swapped(b, c.sw) : b, p, q);
    return { kind: 'pair', p, q, ok: true, conflicts: hit, fixed: { p: who, s: c.sw }, left };
  }
  throw new Error(`知らない手: ${act.kind}`);
}
export const visitors = (c, r) => c.loc.flatMap((l, p) => (l.includes(r) ? [p] : []));
export const actKey = (a) => (a.kind === 'pair' ? `pair:${Math.min(a.p, a.q)}-${Math.max(a.p, a.q)}` : `${a.kind}:${a.p ?? a.r ?? a.m ?? a.k ?? ''}`);
export const ALL_ACTS = [
  ...[0, 1, 2, 3, 4, 5].map((p) => ({ kind: 'ask', p })),
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((r) => ({ kind: 'room', r })),
  { kind: 'box' }, ...TOOLS.map((t) => ({ kind: 'tool', m: t.id })), ...SPOTS.map((s) => ({ kind: 'spot', k: s.id })),
  ...[0, 1, 2, 3, 4, 5].flatMap((p) => [0, 1, 2, 3, 4, 5].filter((q) => q > p).map((q) => ({ kind: 'pair', p, q }))),
];
