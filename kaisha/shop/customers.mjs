// お客がどの店に行くか・売れた数・待つ時間・満足。くじは使わず、割合で決まる
import { DAYKINDS, DAYS, EVENTS, GRADES, HANDS, HOUSEHOLDS, LIKE, OVEN, PIECES, ROOM, WORKING } from './numbers.mjs';
import { TASTES } from './fate.mjs';
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sum = (l) => l.reduce((p, c) => p + c, 0);

export const hands = (a) => (a.staff + 1) * HANDS * a.skill;
export const tasteOf = (a, turn) => GRADES[a.grade].taste + 0.9 * (a.skill - 1) + Math.min(0.21, 0.07 * a.goods) + (turn < a.cheapUntil ? EVENTS.flourTaste : 0);
const pull = (a, g, turn, wait) => { const w = TASTES[g.like];
  return (0.12 + 0.88 * a.fame) * Math.exp(-LIKE.price * w.price * (a.price - 180) + LIKE.taste * w.taste * tasteOf(a, turn) - LIKE.near * w.near * Math.abs(g.home - a.x) - LIKE.wait * w.wait * wait + LIKE.star * w.star * (a.stars - 3) + (turn < a.freshUntil ? LIKE.fresh : 0)); };
const satisfied = (a, g, wait, turn) => { const w = TASTES[g.like]; return clamp(60 + 15 * w.taste * tasteOf(a, turn) - 0.1 * w.price * (a.price - 180) - 1.1 * w.wait * Math.max(0, wait - 3) + (a.seat ? 3 : 0), 0, 100); };

/** 込み具合 (客 ÷ さばける数) から、待つ分 */
const queue = (full, a) => clamp(2 + 22 * Math.max(0, full - 0.55), 0, 45) * (a.seat ? 0.8 : 1);

/** 1 か月分。work[i] = その店が工事中か */
export function market(shops, fate, turn, work) {
  const m = fate.months[turn], open = shops.map((a) => a.open), few = Math.min(m.rain, DAYS - m.rest - m.fest);
  const kinds = [['休み', m.rest], ['祭り', m.fest], ['雨', few], ['平日', DAYS - m.rest - m.fest - few]].filter(([, n]) => n > 0);
  const serve = shops.map((a, i) => Math.max(1, Math.min(ROOM[a.space] * (work[i] ? WORKING : 1), hands(a)))), usual = sum(kinds.map(([k, n]) => DAYKINDS[k] * n)) / DAYS;
  let now = shops.map((a) => a.wait), share, want; // お客は、前からの話と今月の込み具合を半分ずつ見て決める。つり合うまでくり返す
  for (let n = 0; n < 24; n++) { const wait = shops.map((a, i) => 0.5 * a.wait + 0.5 * now[i]);
    share = fate.groups.map((g) => { const p = shops.map((a, i) => (open[i] ? pull(a, g, turn, wait[i]) : 0)), all = sum(p) + Math.exp(LIKE.none); return p.map((x) => x / all); });
    want = shops.map((_, i) => HOUSEHOLDS * PIECES * m.season * sum(fate.groups.map((g, k) => g.size * share[k][i]))); now = now.map((x, i) => 0.6 * x + 0.4 * queue(want[i] * usual / serve[i], shops[i])); }
  const made = shops.map((a, i) => (open[i] ? Math.min(a.bake, OVEN[a.oven], hands(a) * 1.15) : 0)), room = shops.map((a, i) => (open[i] ? Math.min(ROOM[a.space] * (work[i] ? WORKING : 1), hands(a) * 1.15) : 0));
  const total = shops.map(() => ({ sold: 0, lost: 0, waste: 0, wait: 0 }));
  for (const [kind, days] of kinds) {
    const come = want.map((x) => x * DAYKINDS[kind]), cap = made.map((x, i) => Math.min(x, room[i])), first = come.map((x, i) => Math.min(x, cap[i])), turned = come.map((x, i) => x - first[i]);
    const left = cap.map((x, i) => x - first[i]), again = 0.5 * sum(turned), likeAll = sum(want.map((x, i) => (left[i] > 1e-9 ? x : 0))) + 0.5 * sum(want), more = left.map((x, i) => (x > 1e-9 ? Math.min(x, again * want[i] / likeAll) : 0)); // 買えなかった人の半分は、行きたい度合いでほかの店へ回る (あきらめる人もいる)
    shops.forEach((a, i) => { if (!open[i]) return; const sold = first[i] + more[i], wait = queue(come[i] / serve[i], a), t = total[i]; t.sold += sold * days; t.lost += turned[i] * days; t.waste += (made[i] - sold) * days; t.wait += wait * days / DAYS; });
  }
  return shops.map((a, i) => { if (!open[i]) return null; const weight = fate.groups.map((g, k) => g.size * share[k][i]), all = sum(weight), t = total[i];
    return { ...t, made: made[i], load: (0.5 * made[i] + 0.5 * t.sold / DAYS) / hands(a), sat: sum(fate.groups.map((g, k) => weight[k] * satisfied(a, g, t.wait, turn))) / all }; });
}
