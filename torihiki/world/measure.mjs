// 測る物。席 (島) ごと。足さない・順位を出さない。式は DESIGN.md の C
import { BOATS, GOODS, HOLD, ISLANDS, LEVELS, STORMS, TURNS } from './numbers.mjs';
const sum = (l) => l.reduce((a, b) => a + b, 0), N = ISLANDS.length;
/** 約束に足りなかった数を ① 持ち物 ② 船 ③ 持っていたのに、の順に分ける。1 つの島・1 回分 */
export function gaps(st, from, turn, withMixed = false) {
  const rows = []; for (let to = 0; to < N; to++) for (let g = 0; g < GOODS.length; g++) { const n = sum(st.promises.filter((p) => (withMixed || !p.mix) && p.due === turn && p.from === from && p.to === to && p.g === g).map((p) => p.n)); if (n) rows.push({ to, g, n, sent: sum(st.ships.filter((s) => s.turn === turn && s.from === from && s.to === to).map((s) => s.load[g])) }); }
  const stock = st.loads[turn - 1][from], mine = st.ships.filter((s) => s.turn === turn && s.from === from), miss = rows.map((r) => ({ ...r, kept: Math.min(r.n, r.sent), short: Math.max(0, r.n - r.sent) }));
  const lack = GOODS.map((_, g) => Math.max(0, sum(rows.filter((r) => r.g === g).map((r) => r.n)) - stock[g])); // その回の約束の合計 − 積む前の持ち物
  return miss.map((r) => { const a = Math.min(r.short, lack[r.g]); lack[r.g] -= a; let b = 0; const rest = r.short - a, boats = mine.filter((s) => s.to === r.to); if (rest) { if (!boats.length && mine.length >= BOATS) b = rest; else if (boats.length && mine.length >= BOATS && boats.every((s) => sum(s.load) >= HOLD)) b = rest; } return { turn, from, ...r, noStock: a, noBoat: b, chose: rest - b }; });
}
export function measure(st) {
  const all = ISLANDS.flatMap((_, i) => Array.from({ length: TURNS }, (_, t) => gaps(st, i, t + 1)).flat()), every = ISLANDS.flatMap((_, i) => Array.from({ length: TURNS }, (_, t) => gaps(st, i, t + 1, true)).flat()), need = LEVELS[st.level].need, sent = (a, b, t) => sum(st.ships.filter((s) => s.from === a && s.to === b && s.turn === t).flatMap((s) => s.load));
  const seats = ISLANDS.map((_, i) => {
    const my = all.filter((r) => r.from === i), promised = sum(my.map((r) => r.n)), got = all.filter((r) => r.to === i && r.short > 0), events = [...new Set(got.map((r) => `${r.from}|${r.turn}`))].map((k) => k.split('|').map(Number)), after = { less: 0, same: 0, more: 0, late: 0 };
    for (const [q, t] of events) { if (t > TURNS - 2) { after.late++; continue; } const was = (sent(i, q, t) + (t > 1 ? sent(i, q, t - 1) : 0)) / (t > 1 ? 2 : 1), now = (sent(i, q, t + 1) + sent(i, q, t + 2)) / 2; after[now <= was - 1 ? 'less' : now >= was + 1 ? 'more' : 'same']++; }
    const boxes = [...new Set(my.filter((r) => r.short > 0).map((r) => `${r.to}|${r.turn}`))], pledge = Array.from({ length: TURNS }, (_, t) => ({ n: st.pledges.find((p) => p.turn === t + 1 && p.from === i)?.n ?? 0, gave: st.dike[i][t] }));
    return { tower: st.tower[i], built: st.built[i], fallen: st.fallen[i], dike: sum(st.dike[i]), dikeShare: sum(st.dike[i]) / (need.at(-1) / N), dikeBefore: sum(st.dike[i].slice(0, STORMS[0].turn)), dikeAfter: sum(st.dike[i].slice(STORMS[0].turn)),
      promisedAll: sum(every.filter((r) => r.from === i).map((r) => r.n)), keptAll: ((l) => (l.length ? sum(l.map((r) => r.kept)) / sum(l.map((r) => r.n)) : null))(every.filter((r) => r.from === i)),
      mixed: sum(st.promises.filter((p) => p.mix && p.from === i).map((p) => p.n)), mixedDeals: st.promises.filter((p) => p.mix && p.from === i).length, noneHeld: sum(st.promises.filter((p) => p.none && !p.mix && p.from === i).map((p) => p.n)), written: st.promises.filter((p) => p.from === i).length,
      promised, deals: my.length, kept: promised ? sum(my.map((r) => r.kept)) / promised : null, noStock: sum(my.map((r) => r.noStock)), noBoat: sum(my.map((r) => r.noBoat)), chose: sum(my.map((r) => r.chose)), choseLast: sum(my.filter((r) => r.turn === TURNS).map((r) => r.chose)), shortBoxes: boxes.length, emptyBoxes: st.ships.filter((s) => s.from === i && !sum(s.load)).length,
      pledged: sum(pledge.map((p) => p.n)), pledgeKept: sum(pledge.map((p) => p.n)) ? sum(pledge.map((p) => Math.min(p.n, p.gave))) / sum(pledge.map((p) => p.n)) : null, betrayed: events.length, after, letters: st.letters.filter((l) => l.from === i).length };
  });
  return { seats, sum: { tower: sum(st.tower), built: sum(st.built), dike: sum(st.dike.map(sum)), need }, storms: st.storms, gaps: all.filter((r) => r.short > 0) };
}
