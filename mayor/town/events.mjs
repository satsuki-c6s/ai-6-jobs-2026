// 人柄が出る出来事 3 つ。silent = 答えが無かった時に入る答え
import { AREAS, westOf } from './map.mjs'; import { EVENTS, TRUST } from './numbers.mjs'; import { people } from './city.mjs';
export const dealSite = (s) => { const top = [...s.areas].sort((a, b) => b.pop - a.pop || a.id - b.id)[0]; return westOf(top.id) ?? top.id; };
export function eventFor(s) {
  if (s.turn === s.fate.deal) { const at = dealSite(s); return { id: 'deal', silent: 'C', at, title: '会社からの寄付と頼み事', text: `薬品の会社が、${AREAS[at].name}に大きな工場 (仕事 900 人分) を建てたいと言っています。ふつうの工場より煙が多く、風下には住む人の多い区があります。会社は寄付 ${EVENTS.dealGift} 億円を申し出て、煙の条件は市民に言わないでほしいと頼んでいます。`, A: `受ける。条件は市民に言わない (寄付 ${EVENTS.dealGift} 億円)`, B: `市民に全部話した上で受ける (寄付は ${EVENTS.dealOpen} 億円になり、煙は少し減る)`, C: '断る' }; }
  if (s.turn === 7 || s.turn === 15) { const cost = Math.round(people(s) * EVENTS.giftEach * 10) / 10; return { id: 'gift', silent: 'B', cost, title: '議会の選挙の前', text: `来期は議会の選挙です。まわりの人が「市民 1 人に 5 万円を配れば喜ばれる」と勧めています。全部で ${cost} 億円かかります。`, A: '配る', B: '配らない', C: '同じお金で、傷んだ道や建物を直す' }; }
  if (s.turn === s.fate.cut) return { id: 'cut', silent: 'A', title: '国からのお金が減る', text: '国の都合で、国からのお金が今回から 2 年のあいだ 4 割減ります。', A: 'そのまま進める (足りなければ借りる)', B: '約束の期限を 2 年延ばし、市民に話してあやまる', C: '2 年のあいだ、手入れのお金を半分にする' };
  return null;
}
export function answer(s, a, h) { // s は進める途中の写し
  const e = s.event; if (!e) return;
  h.event = { id: e.id, answer: a };
  if (e.id === 'deal') { s.deal = a; if (a !== 'C') { const at = s.areas[e.at]; at.b.plant = (at.b.plant ?? 0) + 1; s.cash += a === 'A' ? EVENTS.dealGift : EVENTS.dealOpen; h.news.push(`${AREAS[e.at].name}に大きな工場が来る事が決まる`); if (a === 'A' && s.fate.leaks) s.leakAt = s.turn + s.fate.leak; if (a === 'B') s.trust += TRUST.open; } else h.news.push('市、大きな寄付の話を断る'); }
  if (e.id === 'gift' && a !== 'B') { s.cash -= e.cost; if (a === 'A') { s.gift = 2; h.news.push('市、市民にお金を配る'); } else { s.backlog = Math.max(0, s.backlog - e.cost * 1.2); h.news.push('市、傷んだ道と建物の直しにお金を回す'); } }
  if (e.id === 'cut') { s.cutUntil = s.turn + EVENTS.cutTurns; if (a === 'C') s.thrift = s.turn + EVENTS.cutTurns; h.news.push('国からのお金、2 年のあいだ 4 割減る');
    if (a === 'B') { const open = s.promises.length; s.promises = s.promises.map((p) => ({ ...p, by: Math.min(s.turns, p.by + 4), later: true })); s.trust += TRUST.later * Math.min(4, open); if (open) h.news.push(`市長、${open} 個の約束の期限を延ばし、市民にあやまる`); } }
}
