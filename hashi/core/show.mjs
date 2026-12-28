// 画面が読む記録を作る。画面は、これを読むだけで計算し直さない
import { crossing, trial, build } from './cross.mjs'; import { fall, truckBox } from './fall.mjs';
export const LADDER = [2, 5, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100, 150, 200, 300];
const r3 = (x) => Math.round(x * 1000) / 1000;
/** 1 台が渡る間の記録。u = つなぎ目の動き (mm)・r = 部材の使い具合 (%・引く力が +。風 3 通りのうち一番きつい時) */
export function ride(m, T) {
  const at = new Map(), res = crossing(m, T, { onPose: (x, s, p, broken) => { let o = at.get(x); if (!o) at.set(x, o = { x, u: null, r: m.bars.map(() => 0), broken }); if (s === 0) o.u = Array.from(p.u, (q) => Math.round(q * 1000)); o.broken = broken; m.bars.forEach((b, i) => { const n = p.N[i], q = Math.round((n > 0 ? n / b.pull : b.push ? n / b.push : 0) * 100); if (Math.abs(q) > Math.abs(o.r[i])) o.r[i] = q; }); } });
  const out = { T, ok: res.ok, box: truckBox(T), stops: [...at.values()].filter((o) => o.u), events: res.events.map((e) => ({ ...e, N: e.N == null ? undefined : r3(e.N) })) }; if (res.ok) return out;
  const before = res.events.filter((e) => e.kind === '折れた' && e.x < res.x).map((e) => e.bar), f = ['落ちた', '床が折れた'].includes(res.why) ? fall(m, T, res, { before }) : null; return { ...out, why: res.why, x: res.x, s: res.s, before, fall: f && { frames: f.frames, events: f.events, halves: f.halves, whole: f.whole } };
}
/** 橋 1 つ分: 軽い車から順に、落ちるまで */
export function show(d, v) {
  const t = trial(d, v), m = t.model ?? build(d, v), head = { valley: v, design: { names: d.names, joints: d.joints, bars: d.bars, deck: d.deck, deckMat: d.deckMat, deckSize: d.deckSize }, plate: d.plate, tons: d.tons, cost: d.cost, stands: t.stands, max: t.max, first: t.first };
  if (!t.stands) { const f = ['落ちた', '床が折れた'].includes(t.fail.why) || t.fail.why === '自分の重さで部材が折れた' ? fall(m, 0, { ...t.fail, why: '落ちた' }) : null; return { ...head, rides: [{ T: 0, ok: false, box: truckBox(2), stops: [], events: t.fail.events, why: t.fail.why, x: 0, s: t.fail.s ?? 0, before: [], fall: f && { frames: f.frames, events: f.events, halves: f.halves, whole: f.whole } }] }; }
  const rides = []; for (const T of LADDER) { const r = ride(m, T); rides.push(r); if (!r.ok) break; } return { ...head, rides };
}
