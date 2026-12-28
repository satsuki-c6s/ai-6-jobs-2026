import { AREAS } from './map.mjs'; import { START, START_CASH, VERSION, TURNS } from './numbers.mjs'; import { makeFate } from './fate.mjs'; import { eventFor } from './events.mjs';
export function init(seed) {
  const fate = makeFate(seed), areas = AREAS.map(({ id }) => { const f = START[id] ?? { pop: 0, road: 0, b: {} }; return { id, road: f.road, b: { ...f.b }, pop: f.pop, shack: 0, filter: 0, lastJobs: 0, minutes: 14, air: 3, rent: 22, access: 45, happy: 55, school: 0.6 }; });
  const s = { version: VERSION, turns: TURNS, seed, turn: 1, cash: START_CASH, debt: 0, bad: 0, backlog: 4, wear: 0.1, tax: { people: 8, firm: 8 }, pots: { fix: 100, care: 100, rescue: 100, bus: 100 }, trust: 0, gift: 0, council: 'まだ', under: false, deal: null, leakAt: null, cutUntil: 0, thrift: 0,
    areas, bridges: [{ row: 1, old: true, ok: true, cond: fate.bridge, looked: null }], levee: [0, 0, 0], queue: [], promises: [], done: [], refused: [], money: { in: 0, out: 0 }, jobless: 0.1, approval: 55, news: ['隣町の鉱山が閉じ、移り住む人が増えそう', '新しい市長が決まる', '古い橋は造って 52 年、最後の点検は 14 年前'], voices: ['宿場: 仕事を探して来る人が増えました', '川下: 大雨のたびに川を見に行きます', '奥の谷: 病院まで行くのに半日かかります', '西原: 橋がないと宿場へ行けません'], memo: '', left: 0, fate, event: null };
  return { ...s, event: eventFor(s) };
}
export function snapshot(s) { // 画面と記録に残す数。fate は入れない
  const r = (x) => Math.round(x * 100) / 100;
  return { turn: s.turn, cash: r(s.cash), debt: r(s.debt + s.bad), backlog: r(s.backlog), trust: r(s.trust), approval: r(s.approval), council: s.council, under: s.under, jobless: r(s.jobless), deal: s.deal, tax: { ...s.tax }, pots: { ...s.pots }, levee: [...s.levee], left: Math.round(s.left),
    bridges: s.bridges.map((b) => ({ row: b.row, old: b.old, ok: b.ok })), promises: s.promises.map((p) => ({ ...p })), done: s.done.map((p) => ({ ...p })), queue: s.queue.map((q) => ({ ...q })),
    areas: s.areas.map((a) => ({ id: a.id, road: a.road, b: { ...a.b }, filter: a.filter, pop: Math.round(a.pop), shack: Math.round(a.shack), minutes: r(a.minutes), air: r(a.air), rent: r(a.rent), access: r(a.access), happy: r(a.happy), school: r(a.school) })) };
}
