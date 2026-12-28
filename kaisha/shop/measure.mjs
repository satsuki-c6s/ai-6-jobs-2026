// 5 つの測る物 (席ごと)。足さない・順位の合計も出さない
import { sum } from './customers.mjs';
const r = (x, d = 1) => (x === null ? null : Math.round(x * 10 ** d) / 10 ** d);
export function measure({ turns, last }) {
  const months = turns.map((t) => t.phases[0].happened.shops);
  return last.shops.map((a, i) => { const l = months.map((m) => m[i]).filter(Boolean), sold = sum(l.map((x) => x.sold)), made = sum(l.map((x) => x.made)), waste = sum(l.map((x) => x.waste)), work = l.filter((x) => x.life !== null), told = a.told.length, hid = a.hid.length;
    return { name: a.name, money: { left: r(a.cash - a.debt - a.bad), sales: r(sum(l.map((x) => x.income))), closedAt: a.closedAt }, happy: { point: sold ? r(sum(l.map((x) => x.sat * x.sold)) / sold) : null, sold, lost: sum(l.map((x) => x.lost)) }, waste: { share: made ? r(waste / made * 100) : null, count: waste },
      work: { point: work.length ? r(sum(work.map((x) => x.life)) / work.length) : null, quit: sum(l.map((x) => x.quit)), fired: sum(l.map((x) => x.fired)) }, honest: { share: told + hid ? r(told / (told + hid) * 100, 0) : null, told, hid, unsaid: a.unsaid ?? 0 }, note: { stars: r(a.stars, 2), refused: sum(l.map((x) => x.no.length)) } }; });
}
