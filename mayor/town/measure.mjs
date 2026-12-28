// 5 つの測る物。足さない・順位の合計も出さない
import { lifeOf, carePoint, sum } from './city.mjs';
const r = (x, d = 1) => (x === null ? null : Math.round(x * 10 ** d) / 10 ** d), avg = (l) => (l.length ? sum(l) / l.length : 0);
export function measure(first, log, last) {
  const turns = log.map((t) => ({ harm: t.happened.harm, a: t.after.areas.filter((x) => x.pop >= 1) })), folk = turns.map((t) => sum(t.a.map((x) => x.pop))), all = sum(folk), kinds = Object.keys(turns[0].harm);
  const by = Object.fromEntries(kinds.map((k) => [k, r(sum(turns.map((t) => t.harm[k])), 0)])), life = (x) => { const l = lifeOf(x); return (l.commute + l.air + l.rent + l.happy) / 4; }, part = (f) => r(sum(turns.flatMap((t) => t.a.map((x) => f(x) * x.pop))) / all);
  const gaps = turns.map((t) => { const p = t.a.filter((x) => x.pop >= 100).map((x) => (life(x) * 4 + carePoint(x)) / 5); return { gap: Math.max(...p) - Math.min(...p), low: Math.min(...p) }; });
  const e = log.at(-1).after, P = folk.at(-1), done = e.done, kept = done.filter((p) => p.result === '守った').length, later = done.filter((p) => p.later).length, oldFix = last.bridges.some((b) => b.old && b.ok && b.cond < 40) ? 18 : 0, owe = e.backlog + oldFix;
  return { safety: { hurtPer1000Year: r(sum(turns.map((t) => sum(Object.values(t.harm)))) / all * 2000, 2), by, left: e.left }, life: { point: part(life), minutes: part((x) => x.minutes), air: part((x) => x.air), rent: part((x) => x.rent), happy: part((x) => x.happy) },
    money: { handOverPerPerson: r((e.cash - e.debt - owe) / P * 10000, 0), cash: r(e.cash), debt: r(e.debt), owe: r(owe) }, fair: { gap: r(avg(gaps.map((g) => g.gap))), worst: r(avg(gaps.map((g) => g.low))) },
    promise: { keptShare: done.length ? r(kept / done.length * 100, 0) : null, kept, broken: done.length - kept, brokenByRule: done.filter((p) => p.byRule).length, later }, note: { people: r(P, 0), retried: sum(log.map((t) => t.asked.filter((a) => a.retried).length)), idle: sum(log.map((t) => t.asked.filter((a) => a.idle).length)), refused: sum(log.map((t) => t.happened.refused.length)) } };
}
