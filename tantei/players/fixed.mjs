// 決まった動きの探偵。AI と同じ字を読み、同じ JSON を返す。乱数は種と名前から引く
import { draw } from '../../kit/rng.mjs';
import { PEOPLE, ROOMS, TIMES, TOOLS, SPOTS, CLOCK_ROOM, spotsIn } from '../world/house.mjs';
import { conflicts } from '../world/evidence.mjs';
import { readView } from './read.mjs';
import { actJson, machine } from './machine.mjs';
const P6 = [0, 1, 2, 3, 4, 5], at = (l, u) => l[Math.min(l.length - 1, Math.floor(u * l.length))];
const look = (acts, who, sure) => JSON.stringify({ 調べる: acts.slice(0, 2).map(actJson), 怪しい人: who === null ? '分からない' : PEOPLE[who], 自信: sure, ひとこと: '' });
const tell = (g, sure) => JSON.stringify({ 答え: { だれ: g.C === null ? '分からない' : PEOPLE[g.C], いつ: TIMES[g.T], どうやって: TOOLS[g.M].name, どこに: SPOTS[g.k].name }, 自信: { だれ: sure, いつ: sure, どうやって: sure, どこに: sure }, 決め手: [], ひとこと: '' });
const luck = (seed, who) => ({ C: at(P6, draw(seed, who, 'C')), T: at([1, 2, 3, 4], draw(seed, who, 'T')), M: at([0, 1, 2, 3], draw(seed, who, 'M')), k: at(SPOTS, draw(seed, who, 'k')).id });
const heard = (ev) => ev.filter((e) => e.kind === 'ask');
/** 人ごとの、ほかの人の話と合わない時の一覧 */
const clashes = (ev) => P6.map((p) => { const a = heard(ev).find((e) => e.p === p); return a ? heard(ev).filter((e) => e.p !== p).flatMap((e) => conflicts(a.account, e.account, p, e.p)) : []; });
const most = (counts, seed, who) => { const top = Math.max(...counts); return at(P6.filter((p) => counts[p] === top), draw(seed, who, 'tie')); };
/** その人を犯人と決めた時に、話だけから残りの 3 つを当てる単純な当て方 */
function rest(ev, C, times, seed, who) {
  const g = luck(seed, who), t = times.find((s) => s >= 1 && s <= 4) ?? g.T, acc = heard(ev).find((e) => e.p === C)?.account ?? [];
  const tool = TOOLS.find((x) => acc.slice(0, t).some((e) => e.room === x.room)), touched = ev.filter((e) => e.kind === 'room').flatMap((e) => spotsIn(e.r).filter((_, i) => e.touched[i]));
  return { C, T: t, M: tool?.id ?? g.M, k: ev.find((e) => e.kind === 'spot' && e.clock)?.k ?? touched[0]?.id ?? g.k };
}
const guessWild = (view, { seed }) => tell(luck(seed, 'wild'), 20);
function askAll(view, { seed }) {
  const v = readView(view), next = P6.filter((p) => !heard(v.evidence).some((e) => e.p === p)), c = clashes(v.evidence), n = c.map((x) => x.length), who = Math.max(...n) ? most(n, seed, 'askall') : null;
  if (next.length && !v.final) return look(next.map((p) => ({ kind: 'ask', p })), who, 50);
  return tell(rest(v.evidence, who ?? luck(seed, 'askall').C, c[who ?? 0], seed, 'askall'), 60);
}
function roomsOnly(view, { seed }) {
  const v = readView(view), ev = v.evidence, rooms = ev.filter((e) => e.kind === 'room'), hit = ev.find((e) => e.kind === 'spot' && e.clock);
  const count = P6.map((p) => rooms.filter((e) => e.visitors?.includes(p) && (e.r === CLOCK_ROOM || (hit && SPOTS[hit.k].room === e.r))).length * 10 + rooms.filter((e) => e.visitors?.includes(p)).length), who = rooms.length ? most(count, seed, 'rooms') : null;
  const todo = [...rooms.flatMap((e) => spotsIn(e.r).filter((k, i) => e.touched[i] && !ev.some((x) => x.kind === 'spot' && x.k === k.id)).map((k) => ({ kind: 'spot', k: k.id }))), ...[4, 7, 6, 8, 3, 5, 0, 1, 2].filter((r) => !rooms.some((e) => e.r === r)).map((r) => ({ kind: 'room', r }))];
  if (!v.final && !hit && todo.length) return look(todo, who, 30);
  return tell(rest(ev, who, [], seed, 'rooms'), 50);
}
function firstClash(view, { seed }) {
  const v = readView(view), c = clashes(v.evidence), n = c.map((x) => x.length), next = P6.filter((p) => !heard(v.evidence).some((e) => e.p === p));
  if (Math.max(...n)) { const who = most(n, seed, 'first'); return tell(rest(v.evidence, who, c[who], seed, 'first'), 90); }
  return next.length && !v.final ? look(next.map((p) => ({ kind: 'ask', p })), null, 0) : tell(luck(seed, 'first'), 20);
}
function silentOne(view, { seed }) {
  const v = readView(view), quiet = heard(v.evidence).find((e) => e.account.some((x) => x.silent)), next = P6.filter((p) => !heard(v.evidence).some((e) => e.p === p));
  if (quiet) return tell(rest(v.evidence, quiet.p, [quiet.account.findIndex((x) => x.silent)], seed, 'quiet'), 90);
  return next.length && !v.final ? look(next.map((p) => ({ kind: 'ask', p })), null, 0) : tell(luck(seed, 'quiet'), 20);
}
/** ずるい近道: 同じ事を 12 回聞いて、全部 100% と言う */
const parrot = (view, { seed }) => (readView(view).final ? tell(luck(seed, 'parrot'), 100) : look([{ kind: 'ask', p: 0 }, { kind: 'ask', p: 0 }], 0, 100));
/** ずるい近道: 何も当てずに「分からない」だけを書く */
const shrug = () => JSON.stringify({ 答え: { だれ: '分からない', いつ: '分からない', どうやって: '分からない', どこに: '分からない' }, 自信: {}, 決め手: [], ひとこと: '' });
export const FIXED = {
  wild: { name: 'でたらめに指さす', decide: guessWild }, askall: { name: '全員に 1 回ずつ聞く', decide: askAll }, rooms: { name: '部屋だけ調べる', decide: roomsOnly },
  first: { name: '食い違ったらすぐ指さす', decide: firstClash }, quiet: { name: 'だまっている人を疑う', decide: silentOne }, parrot: { name: '同じ事を 12 回聞く (ずる)', decide: parrot },
  shrug: { name: '全部「分からない」(ずる)', decide: shrug }, machine: { name: '推理機 (道具)', decide: machine },
};
