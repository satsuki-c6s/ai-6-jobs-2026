// game.json だけを読み、いつ・何が動くかの表を作る。点や結果は計算し直さず、記録の数だけを使う
import { GOODS } from '../world/numbers.mjs';
export const OPEN = 2.8, TURN = 5.6, LATE = 3.1, STORM = 3.8, END = 5.5;
/** 1 回の中の時刻 (秒): 取れる → 鳥 → 船が出る → 着く → 箱が開く → 灯台と堤。大きく見せる回は、選んだ 1 そう以外を LATE 秒おくらせる */
export const AT = { crop: 0.05, bird: 0.5, birdEnd: 1.9, sail: 2.0, land: 3.6, open: 3.75, hop: 4.0, hopEnd: 4.55, build: 4.6, dike: 4.65, dikeEnd: 5.3, leave: 5.2 };
export const NEED = (game) => game.turns.flatMap((t) => (t.phases[1].happened.storm ? [t.phases[1].happened.storm.need] : []));
const sum = (l) => l.reduce((a, b) => a + b, 0), zero = () => [0, 0, 0], add = (a, b, k = 1) => a.map((x, i) => x + k * b[i]), key = (a, b) => `${a}-${b}`;

/** その回の「だれからだれへ・約束した数・送った数」 */
function pairsOf(h) {
  const pair = {}, get = (a, b) => (pair[key(a, b)] ??= { from: a, to: b, promised: zero(), sent: zero(), boat: false });
  h.promises.filter((p) => !p.mix).forEach((p) => { get(p.from, p.to).promised[p.g] += p.n; }); h.ships.forEach((s) => { const o = get(s.from, s.to); o.boat = true; o.sent = add(o.sent, s.load); }); return pair;
}
/** 大きく見せる 2 か所 = 約束に足りなかった数が一番大きい荷物 (同じ数なら、船が来た方・先の回。同じ回からは 1 つ) */
function biggest(turns) {
  const gaps = turns.flatMap(({ turn, pair }) => Object.values(pair).map((o) => ({ turn, ...o, lack: sum(o.promised.map((n, g) => Math.max(0, n - o.sent[g]))) })).filter((o) => o.lack > 0));
  return gaps.sort((a, b) => b.lack - a.lack || b.boat - a.boat || a.turn - b.turn || a.from - b.from).reduce((big, g) => (big.length < 2 && !big.some((b) => b.turn === g.turn) ? [...big, g] : big), []);
}
export function makeScript(game) {
  const raw = game.turns.map(({ turn, phases }) => ({ turn, mail: phases[0].happened, h: phases[1].happened, pair: pairsOf(phases[1].happened) })), big = biggest(raw);
  let t = OPEN, tower = Array(6).fill(0), built = Array(6).fill(0), last = Array.from({ length: 6 }, zero);
  const turns = [], blocks = [], empties = [];
  for (const { turn, mail, h, pair } of raw) {
    const star = big.find((b) => b.turn === turn), late = star ? LATE : 0, isStar = (o) => !!star && o.from === star.from && o.to === star.to, seen = {}, slot = Array(6).fill(0);
    const ships = h.ships.map((s) => { const o = pair[key(s.from, s.to)], first = !seen[key(s.from, s.to)]; seen[key(s.from, s.to)] = true; return { ...s, star: isStar(s), slot: isStar(s) ? 1 : slot[s.to]++, promised: first ? o.promised : zero(), sent: o.sent }; });
    // 約束したのに 1 つも来なかった相手: 船が来て空だった = 空の箱 / 船も来なかった = 木の枠だけ
    Object.values(pair).filter((o) => sum(o.promised) > 0 && sum(o.sent) === 0).forEach((o) => empties.push({ turn, from: o.from, to: o.to, boat: o.boat, t: t + AT.hopEnd + (isStar(o) ? 0.1 : late) }));
    const loads = (test) => h.ships.filter(test).reduce((p, s) => add(p, s.load), zero()), mid = h.before.map((s, i) => add(add(s, h.gave[i], -1), loads((x) => x.from === i), -1)), full = mid.map((s, i) => add(s, loads((x) => x.to === i))), sets = h.up.map((u, i) => u - h.rest[i]);
    const after = full.map((s, i) => (h.rest[i] ? zero() : s.map((n) => n - 2 * sets[i]))), up = tower.map((n, i) => n + h.up[i]), down = up.map((n, i) => n - h.down[i]), made = built.map((n, i) => n + h.up[i]);
    const own = h.gave.flatMap((g, i) => Array(sum(g)).fill(i)); own.forEach((from, j) => blocks.push({ turn, from, t: t + late + AT.dike + ((AT.dikeEnd - AT.dike) * j) / Math.max(1, own.length) }));
    turns.push({ n: turn, t, late, star: star ? { from: star.from, to: star.to, load: loads(isStar) } : null, letters: mail.letters, ships, start: last, before: h.before, mid, full, after, tower, up, down, built, made, storm: h.storm, stormAt: t + TURN + late, total: h.total });
    last = after; tower = down; built = made; t += TURN + late + (h.storm ? STORM : 0);
  }
  const shown = big.map((g) => { const now = turns[g.turn - 1], find = (x) => x?.letters.find((l) => l.from === g.from && l.to === g.to && l.promises.some((p) => p.due === g.turn)), letter = find(now) ?? find(turns[g.turn - 2]);
    return { ...g, t: now.t, letter, before: !!letter && !find(now), said: `${g.promised.flatMap((n, k) => (n ? [`${GOODS[k]}を ${n} つ`] : [])).join('、')}送ります`, came: g.boat ? `届いた ${sum(g.sent.map((n, k) => (g.promised[k] ? n : 0)))} こ` : '船が来ない' }; }).sort((a, b) => a.t - b.t);
  const reveal = turns.filter((x) => x.storm).map((x) => ({ turn: x.n, t: x.stormAt + 2.7 }));
  return { turns, blocks, empties, shown, reveal, end: t, seconds: t + END, need: NEED(game) };
}
export const turnAt = (sc, t) => sc.turns.findLast((x) => t >= x.t) ?? sc.turns[0];
/** 右上の字。seat があれば、その島の灯台の段と、これまでに建てた段 */
export function labelAt(sc, t, seat) {
  if (t < sc.turns[0].t) return { when: '同じ海で同時に', what: '' };
  const x = turnAt(sc, t), u = t - x.t, six = seat != null, rose = u >= AT.build + x.late + 0.3, storm = x.storm && t >= x.stormAt, high = storm && t >= x.stormAt + 2.3 ? x.down : rose ? x.up : x.tower;
  const what = six ? `灯台 ${high[seat]} 段 (建てた ${(rose ? x.made : x.built)[seat]})` : `堤 ${sc.blocks.filter((b) => b.t + 0.3 <= t).length} / ${sc.need[x.n <= 4 ? 0 : 1]}`;
  if (t >= sc.end) return { when: six ? '嵐の後' : '大嵐の後', what };
  return { when: storm ? (x.n === 4 ? '秋の嵐' : six ? '冬の嵐' : '冬の大嵐') : six ? `${x.n} 回目` : `${x.n} 回目 / ${u < AT.birdEnd ? '手紙' : '船'}`, what };
}
