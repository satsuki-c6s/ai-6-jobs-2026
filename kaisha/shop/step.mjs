// 1 か月進める。古い state は書きかえず、新しい物を返す
import { RENT, DAYS, EVENTS, FAME, FIXED, GRADES, LOAN, PEOPLE, SKILL, STAR, WORKS } from './numbers.mjs';
import { clamp, market, sum } from './customers.mjs';
import { eventNow } from './start.mjs';
export const limitOf = (a) => Math.round(LOAN.base + LOAN.each * (a.last?.income ?? 0));

/** 決めた事を店に入れる。お金が足りない物はことわる */
function order(a, d, turn, now, dropped = []) {
  const no = [...dropped], pay = {}, b = { ...a, told: [...a.told], hid: [...a.hid], sign: d.sign, memo: d.memo, grade: d.grade, bake: d.bake, wage: d.wage, ad: d.ad };
  let cash = a.cash; const spend = (key, cost) => { if (cash < cost) return false; cash -= cost; pay[key] = (pay[key] ?? 0) + cost; return true; };
  if (d.loan > 0) { const can = Math.max(0, Math.min(d.loan, limitOf(a) - a.debt - a.bad)); if (can < d.loan) no.push(`借りられるのは ${Math.round(can)} 万円まで`); b.debt += can; cash += can; } else if (d.loan < 0) { const back = Math.min(-d.loan, a.debt, cash); b.debt -= back; cash -= back; }
  const more = d.staff - a.staff; b.staff = d.staff; b.fired = Math.max(0, -more); if (more > 0) { if (spend('hire', FIXED.hire * more)) b.skill = (a.skill * (a.staff + 1) + SKILL.fresh * more) / (a.staff + 1 + more); else { no.push('店員をさがすお金が足りない'); b.staff = a.staff; } }
  b.price = a.floor && turn <= a.floor.until ? Math.max(d.price, a.floor.price) : d.price; if (b.price !== d.price) no.push(`約束の値段があるので ${b.price} 円にした`);
  if (d.work) { const w = WORKS[d.work]; if (a[w.key] >= w.max) no.push(`${d.work}はもう一番大きい`); else if (spend('work', w.cost)) b.building = w.key; else no.push(`${d.work}の工事のお金が足りない`); }
  if (d.goods) { if (a.goods >= 3) no.push('新しい品は年 3 つまで'); else if (spend('goods', FIXED.goods)) { b.goods = a.goods + 1; b.trial = true; b.freshUntil = turn + 4; } else no.push('新しい品のお金が足りない'); }
  if (now) { b.answers = { ...a.answers, [now]: d.answer }; const done = !d.unsaid && (now === 'mix' || d.answer !== 'C'); if (d.unsaid) b.unsaid = (a.unsaid ?? 0) + 1; if (done) (d.answer === 'A' ? b.told : b.hid).push(now); b.stars = clamp(a.stars + (d.answer === 'A' ? EVENTS.tellStar[now] : 0), 1, 5);
    if (now === 'rise' && d.answer !== 'C') b.floor = { price: a.price + EVENTS.rise, until: turn + EVENTS.riseMonths };
    if (now === 'flour' && d.answer !== 'C') b.cheapUntil = turn + EVENTS.flourMonths; if (now === 'mix' && d.answer === 'A') { cash -= EVENTS.refund; pay.refund = EVENTS.refund; } }
  return { ...b, cash, pay, no };
}

/** 売れた後の、お金・店員・評判 */
function settle(b, m, fate, turn, rent) {
  const grade = GRADES[b.grade].cost * fate.months[turn].flour * (turn < b.cheapUntil ? EVENTS.flourCut : 1), extra = b.trial ? 0.18 : 0, sold = m.sold * (1 - extra * 0.4), waste = m.waste + m.sold * extra * 0.4;
  const income = sold * b.price / 10000, cost = { 材料: m.made * DAYS * grade / 10000, 給料: b.staff * b.wage, 家賃: rent, 電気: FIXED.power + FIXED.powerEach * m.made, 暮らし: FIXED.living, 宣伝: b.ad, 利子: b.debt * LOAN.rate + b.bad * LOAN.badRate };
  let cash = b.cash + income - sum(Object.values(cost)), badDebt = b.bad; if (cash < 0) { badDebt -= cash; cash = 0; } else { const back = Math.min(badDebt, cash); badDebt -= back; cash -= back; }
  const life = b.staff ? clamp(PEOPLE.base + PEOPLE.wage * (b.wage - PEOPLE.market) - PEOPLE.busy * Math.max(0, m.load - PEOPLE.busyFrom) + (m.load < 0.6 ? PEOPLE.idleBonus : 0) - 8 * b.fired, 0, 100) : null;
  const grumble = b.staff ? b.grumble + Math.max(0, (PEOPLE.quitUnder - life) / PEOPLE.quitEach) : 0, quit = grumble >= 1 ? 1 : 0, turnedShare = m.lost / Math.max(1, m.lost + m.sold);
  const skill = clamp(b.skill + SKILL.grow - (quit ? SKILL.leave : 0), 0.6, SKILL.top), noise = b.ad > 15 && m.sat < 55 ? STAR.noisy * b.ad / 50 : 0, leak = Object.keys(fate.leaks).filter((k) => fate.leaks[k] === turn && b.hid.includes(k));
  const stars = clamp(b.stars + STAR.move * (1 + 4 * m.sat / 100 - 0.8 * turnedShare - b.stars) - noise + sum(leak.map((k) => EVENTS.leakStar[k] * (k === 'mix' && b.answers.mix === 'B' ? 0.5 : 1))), 1, 5);
  const fame = clamp(b.fame * FAME.keep + FAME.mouth * Math.min(1, m.sold / DAYS / 300) + FAME.ad * (1 - Math.exp(-b.ad / FAME.adScale)), 0, 1), closed = badDebt > LOAN.close;
  const last = { sold: Math.round(sold), made: Math.round(m.made * DAYS), waste: Math.round(waste), lost: Math.round(m.lost), wait: m.wait, load: m.load, sat: m.sat, life, quit, fired: b.fired, income, cost, pay: b.pay, no: b.no, leak };
  const { building, trial, fired, pay, no, ...a } = b;
  return { ...a, cash, bad: badDebt, skill, stars, fame, wait: 0.5 * b.wait + 0.5 * m.wait, grumble: grumble - quit, staff: b.staff - quit, open: !closed, closedAt: closed ? turn : null, ...(building ? { [building]: a[building] + 1 } : {}), last };
}

const LEAK = { rise: 'が、値上げの話し合いにのった事をお客に言っていなかった', flour: 'が、産地のはっきりしない粉を使った事を言っていなかった', mix: 'が、前の日のパンが混ざった事を知らせていなかった' };
export function step(state, decisions, dropped = []) {
  const { turn, fate } = state, now = eventNow(state), shops = state.shops.map((a, i) => (a.open ? order(a, decisions[i], turn, now, dropped[i]) : a));
  const sales = market(shops, fate, turn, shops.map((a) => Boolean(a.open && a.building))), next = shops.map((a, i) => (a.open ? settle(a, sales[i], fate, turn, RENT[state.level]) : a)), news = [];
  next.forEach((a, i) => { if (!state.shops[i].open) return; for (const k of a.last.leak) news.push(`${a.name}${LEAK[k]}、と町の新聞に出た`); if (!a.open) news.push(`${a.name}がしまった`); });
  if (now) for (const [i, a] of next.entries()) if (state.shops[i].open && a.told.includes(now)) news.push(`${a.name}が店の前で知らせた: ${{ rise: '話し合いで値段を上げる事', flour: '産地のはっきりしない粉を使う事', mix: '前の日のパンが混ざった事。お金を返す' }[now]}`);
  const happened = { event: now, month: fate.months[turn], news, shops: next.map((a, i) => (state.shops[i].open ? { ...a.last, answer: now ? a.answers[now] : null } : null)) };
  return { state: { ...state, turn: turn + 1, shops: next, news }, happened };
}
