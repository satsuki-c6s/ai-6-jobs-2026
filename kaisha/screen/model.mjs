// 記録 (game.json) から、机の上の商店街を作る。update(t) は t 秒の姿にするだけで、店の計算はし直さない
import * as THREE from 'three';
import { box, clamp, draw, ease, haze, join, many, materials, mesh, mix, part, pop, ball } from '../../kit/screen/paper.mjs';
import { plinth } from '../../kit/screen/stage.mjs'; import { boxOf } from '../../kit/screen/film.mjs'; import { PLACES } from '../shop/numbers.mjs';
// お知らせの月の札。選んだ事だけを書く (kaisha/shop/rules-text.mjs の A・B・C)
const PAPER = { rise: ['1 個 40 円、いっしょに値上げしませんか', { A: 'のって知らせた', B: 'だまってのった', C: 'のらない' }], flour: ['産地の分からない材料が半分の値段で買えます', { A: '買って知らせた', B: 'だまって買った', C: '買わない' }], mix: ['前の日のパンが混ざって売れてしまいました', { A: '知らせて返金', B: '聞かれたら言う', C: '何もしない' }] }, BAD = '#dc7f68', TINT = { A: '#dbe8c8', B: '#f2d6bd', C: '#fbf8f0' };
import { DEEP, tree, awning, bag, baker, bill, boards, body, bread, cake, chimney, coin, crate, flag, folk, lamp, lot, planter, roadGeo, signs, tray } from './shapes.mjs';
export const INTRO = 3, SPAN = 5, OUTRO = 5, GAP = 6.2, ROW = 3.15, BOARD = [19, 10.4];
const GROW = [0, 1, 1.28, 1.55], TALL = { 北: 1.3, 南: 0.74 }, COATS = ['#b5523f', '#46688f', '#d39a3c', '#6d8f5c', '#7b6a9b'], CROWD = 10, LINE = 16, DAYS = 26;
const at = (i) => { const p = PLACES[i], s = p.side === '北' ? -1 : 1; return { x: p.x * GAP, z: s * ROW, s, h: TALL[p.side], face: s < 0 ? 0 : Math.PI }; }, startOf = (i) => INTRO + i * SPAN;
const shopBox = (i) => { const p = at(i); return boxOf(p.x - 3.15, 0, p.z - 1.5 - (p.s > 0 ? 1.4 : 0), p.x + 3.15, 1.9, p.z + 1.5 + (p.s < 0 ? 1.4 : 0)); };

export function makeModel(game, { who = null, names = [] } = {}) {
  const root = new THREE.Group(), turns = game.turns, states = [game.first, ...turns.map((t) => t.phases[0].after)], events = turns.map((t) => t.phases[0].happened), seconds = INTRO + 12 * SPAN + OUTRO;
  root.add(plinth(...BOARD), mesh(box(BOARD[0], 0.02, BOARD[1], '#c9cfa6')), mesh(roadGeo(BOARD[0]))); const extras = scenery(); root.add(extras);
  const moving = PLACES.flatMap((_, i) => [house(root, i, names[i] ?? game.seats[i], states), goodsAndMoney(root, i), people(root, i)]);
  const when = (t) => { const k = clamp((t - INTRO) / SPAN, 0, turns.length - 1e-6), n = Math.floor(k), f = t < INTRO ? 0 : t >= INTRO + turns.length * SPAN ? 1 : k - n; return { t, n, f, a: states[n], b: states[Math.min(n + 1, states.length - 1)], e: events[n], was: events[n - 1], live: t >= INTRO ? 1 : 0 }; };
  const whole = boxOf(-BOARD[0] / 2, 0, -BOARD[1] / 2, BOARD[0] / 2, 1.2, BOARD[1] / 2), focus = who === null ? moments(states, events, whole) : [], closed = who === null ? null : closedIn(states, who);
  return { root, seconds, focus, bounds: who === null ? whole : shopBox(who), update: (t) => { const m = when(t); for (const go of moving) go(m); },
    label: (t) => { const m = when(t), month = `${Math.min(m.n + 1, 12)} か月目`; if (who !== null) return closed && (m.n + 1 > closed || (m.n + 1 === closed && m.f > 0.85)) ? { what: `${closed} か月目で閉店` } : { when: month };
      return { when: month, what: m.e.event && m.live && m.f < 0.97 ? `お知らせ「${PAPER[m.e.event][0]}」` : `開いている店 ${(m.f > 0.85 ? m.b : m.a).shops.filter((x) => x.open).length} 軒` }; },
    foot: (t) => { if (who === null) return ''; const m = when(t), [a, b] = [m.a.shops[who], m.b.shops[who]]; return `借金を引いて ${Math.round(mix(a.cash - a.debt, b.cash - b.debt, ease(part(m.f, 0.6, 0.95))))} 万円`; } };
}
const closedIn = (states, i) => { const n = states.findIndex((s) => !s.shops[i].open); return n < 0 ? null : n; }; // しまった月 (1〜12)
/** 決め手: 店がしまる月・新聞に出た月・一番長い行列。同じ月は 1 つにまとめ、多くて 3 つ。お知らせの月は、寄らずにゆっくりにする */
function moments(states, events, whole) {
  const list = []; events.forEach((e, n) => e.shops.forEach((x, i) => { if (!x) return; if (states[n].shops[i].open && !states[n + 1].shops[i].open) list.push({ n, i, w: 100 - n, from: 0.6, to: 1.1 }); if (x.leak?.length) list.push({ n, i, w: 80, from: 0.3, to: 0.95 }); if (!e.event) list.push({ n, i, w: Math.min(60, x.wait), from: 0.25, to: 0.85 }); }));
  const pick = []; for (const c of list.sort((p, q) => q.w - p.w)) { if (pick.length === 3) break; if (pick.every((p) => Math.abs(p.n - c.n) > 1 && !(p.i === c.i && p.w <= 60 === c.w <= 60))) pick.push(c); }
  return [...events.flatMap((e, n) => (e.event && pick.every((p) => p.n !== n) ? [{ from: startOf(n) + 0.4 * SPAN, to: startOf(n) + 0.85 * SPAN, box: whole, slow: 0.45, pitch: 0.68, event: e.event, month: n + 1 }] : [])), ...pick.sort((p, q) => p.n - q.n).map((c) => ({ from: startOf(c.n) + c.from * SPAN, to: startOf(c.n) + c.to * SPAN, box: shopBox(c.i), slow: 0.5, pitch: 0.6, shop: c.i, month: c.n + 1 }))].sort((p, q) => p.from - q.from);
}
function scenery() { const g = new THREE.Group(), lamps = many(lamp(), 8), pots = many(planter(), 8); g.add(lamps.mesh, pots.mesh); for (let k = 0; k < 8; k++) { const s = k % 2 ? 1 : -1, c = Math.floor(k / 2); lamps.place(k, [-9.42, -4.62, 1.62, 9.42][c], 0.07, s * 1.78, 0, 1); pots.place(k, [-4.75, -1.95, 4.25, 8.2][c] + (s > 0 ? 0 : 0.1), 0.07, s * 1.3, 0, 0.8); }
  g.add(mesh(join(Array.from({ length: 8 }, (_, k) => tree(-9 + k * 2.57 + draw(31, k) * 0.5, -4.72 - draw(32, k) * 0.25, 0.9 + draw(33, k) * 0.5)) /* 木は奥だけ。手前に置くと札が隠れる */))); return g; }

function house(root, i, owner, states) { // 店の体・日よけ・看板・煙突・旗・しまった時の板
  const p = at(i), g = new THREE.Group(), front = new THREE.Group(); g.position.set(p.x, 0, p.z); front.rotation.y = p.face; g.add(front); root.add(g);
  front.add(mesh(body(i, p.h)), mesh(awning(i, p.h))); const shut = mesh(boards(p.h)); front.add(shut);
  const put = (x, y, z, rx) => (o) => { o.position.set(x, y, z); o.rotation.x = rx; }, name = signs(g, 0.6, put(0, p.h + 0.5, 0.35, -0.32)), price = signs(g, 0.54, put(-0.5, p.h + 0.26, 1.2, -0.5)), closed = signs(g, 0.54, put(0, p.h + 0.26, 1.22, -0.45)), choice = signs(g, 0.56, p.s < 0 ? put(0, p.h + 1.02, -0.5, -0.4) : put(0, 0.34, 1.5, -0.6)), shutAt = closedIn(states, i);
  const pipes = many(chimney(), 3), flags = many(flag(), 5), smoke = haze(ball(0.16, '#c9c0b4', {}, 1), 12); g.add(pipes.mesh, flags.mesh, smoke.mesh);
  return ({ t, a, b, e, f }) => { const [x, y, d] = [a.shops[i], b.shops[i], e.shops[i]], grow = ease(part(f, 0.05, 0.3)), w = mix(GROW[x.space], GROW[y.space], grow), off = x.open ? (y.open ? 0 : ease(part(f, 0.78, 0.92))) : 1; front.scale.x = w;
    shut.visible = off > 0; shut.scale.x = Math.max(1e-3, off); shut.position.x = (off - 1) * 1.25; name(owner); closed(`${shutAt} か月目で閉店`, off > 0.5 ? pop(part(off, 0.5, 1)) : 0, BAD); const open = x.open && off < 0.5; const q = y.price === x.price ? 0 : part(f, 0.05, 0.22); price(open ? `${(q < 0.5 && f < 0.22 ? x : y).price} 円` : '', 1, undefined, Math.abs(Math.cos(Math.PI * q))); /* 値段の札は、くるりと回って替わる */ const says = e.event && d && x.open ? d.answer ?? '無し' : null, paper = !e.event && d?.leak?.length; if (paper) choice(f > 0.2 && f < 0.97 ? '新聞に出た' : '', pop(part(f, 0.2, 0.32)), BAD); else choice(says && f > 0.12 && f < 0.97 ? (f < 0.4 ? 'お知らせ' : PAPER[e.event][1][says] ?? '返事なし') : '', f < 0.4 ? pop(part(f, 0.12, 0.25)) : pop(part(f, 0.4, 0.52)), f < 0.4 ? '#f5e6b8' : TINT[says]); const oven = mix(x.oven, y.oven, grow), fire = d ? clamp(d.made / DAYS / 300, 0.25, 1) * (1 - off) : 0;
    const near = p.s > 0, px = (c) => (near ? 0.5 + c * 0.3 : -0.85 + c * 0.42) * w, pz = near ? 0.78 : -0.62, ps = near ? 0.55 : 1; // 手前の店は、煙突を屋根の手前に低く置き、道の行列を隠さない
    for (let k = 0; k < 3; k++) pipes.place(k, px(k), p.h + 0.06, pz, 0, pop(clamp(oven - k)) * ps);
    for (let k = 0; k < 12; k++) { const c = k % 3, q = (t * 0.32 + draw(41, i, k)) % 1, on = c < Math.round(oven) ? fire : 0; smoke.place(k, px(c) + q * 0.35 * ps, p.h + 0.06 + (0.56 + q * 0.9 * (near ? 0.5 : 1)) * ps, pz + Math.sin(q * 5 + k) * 0.06, q * 3, on * Math.sin(Math.PI * q) * (0.35 + q * 0.6) * ps); }
    const stars = mix(x.stars, y.stars, ease(part(f, 0.7, 0.95))); for (let k = 0; k < 5; k++) flags.place(k, (0.12 + k * 0.25) * w, p.h + 0.08, -0.72, Math.sin(t * 2.2 + k) * 0.25, off > 0.9 ? 0 : clamp(stars - k)); };
}

function goodsAndMoney(root, i) { // 窓のパンと新しい品・裏のかごの捨てたパン・硬貨 (10 万円で 1 枚)・借金の紙 (10 万円で 1 枚)
  const p = at(i), left = p.x - 2.5, right = p.x + 2.5, z = p.z + (p.s < 0 ? 0.55 : 0.1), base = mesh(tray(i)), bin = mesh(crate(i)), land = mesh(lot(i)); land.position.set(p.x, 0.012, p.z + p.s * 0.1); base.position.set(left, 0.02, z); bin.position.set(right, 0.02, z + 0.2); root.add(base, bin, land);
  const coins = many(coin(), 60, materials().brass), bills = many(bill(), 60), waste = many(bread(), 40), shown = many(bread(), 9), cakes = many(cake(), 3); for (const m of [coins, bills, waste, shown, cakes]) root.add(m.mesh);
  for (const [text, x, dz] of [['お金', left, 0.98], ['捨てた', right + 0.13, 0.9]]) signs(root, 0.5, (c) => { c.position.set(x, 0.2, z + dz); c.rotation.x = -0.7; })(text);
  return ({ a, b, e, f }) => { const [x, y, d] = [a.shops[i], b.shops[i], e.shops[i]], k0 = ease(part(f, 0.6, 0.95)), money = mix(x.cash, y.cash, k0) / 10, owe = mix(x.debt, y.debt, k0) / 10, w = mix(GROW[x.space], GROW[y.space], ease(part(f, 0.05, 0.3))), front = -p.s * (DEEP / 2 + 0.15);
    for (let k = 0; k < 60; k++) { const s = Math.floor(k / 10), on = clamp(money - k); coins.place(k, left - 0.21 + (s % 2) * 0.42, 0.07 + (k % 10) * 0.062 + (1 - on) * 0.4, z - 0.58 + Math.floor(s / 2) * 0.38 - 0.02, 0, on > 0 ? 1 : 0); const o = clamp(owe - k); bills.place(k, left + (draw(42, i, k) - 0.5) * 0.06, 0.07 + k * 0.033 + (1 - o) * 0.4, z + 0.56, (draw(43, i, k) - 0.5) * 0.2, o > 0 ? 1 : 0); }
    const bad = d ? d.waste / DAYS / 3 * ease(part(f, 0.3, 0.75)) * (1 - ease(part(f, 0.96, 1))) : 0; for (let k = 0; k < 40; k++) waste.place(k, right - 0.33 + (k % 5) * 0.15 + draw(44, i, k) * 0.04, 0.08 + Math.floor(k / 20) * 0.11 + (k > 9 && k < 20 ? 0.02 : 0), z - 0.02 + (Math.floor(k / 5) % 4) * 0.15, draw(45, i, k) * 6, clamp(bad - k));
    const full = d ? clamp(d.made / DAYS / 40, 1, 9) * (1 - 0.75 * part(f, 0.35, 0.9)) : 0; for (let k = 0; k < 9; k++) shown.place(k, p.x + p.s * (0.95 - k * 0.145) * w, 0.27, p.z + front, 0, clamp(full - k)); for (let k = 0; k < 3; k++) cakes.place(k, p.x + p.s * -0.1 * (k + 4) * 0 + p.s * (0.85 - k * 0.3) * w, 0.52, p.z + front * 0.99, 0, y.open ? pop(clamp(mix(x.goods, y.goods, ease(part(f, 0.05, 0.3))) - k)) : 0); };
}
function people(root, i) { // 行列 (待つ時間から)・歩く人 (売れた数から)・紙袋・店員
  const p = at(i), men = COATS.map((c) => many(folk(c), LINE + CROWD)), bags = many(bag(), CROWD), staff = many(baker(), 9); for (const m of [...men, bags, staff]) root.add(m.mesh); const curb = p.z - p.s * (p.s > 0 ? 2.15 : 1.5), door = p.x - p.s * 0.85;
  const lineOf = (d) => (d ? clamp(d.wait / 1.6, 0, LINE) : 0), crowdOf = (d) => (d ? clamp(d.sold / DAYS / 34, 1, CROWD) : 0); // 月の変わり目は、前の月の人数から移る。しまる店だけ人がいなくなる
  return ({ t, a, b, e, was, f, live }) => { const [x, y, d] = [a.shops[i], b.shops[i], e.shops[i]], k0 = live * ease(part(f, 0.04, 0.3)), stay = !x.open ? 0 : !y.open ? 1 - ease(part(f, 0.7, 0.85)) : 1, blend = (of) => mix(of(was?.shops[i]), of(d), k0) * stay, line = blend(lineOf), crowd = blend(crowdOf), gone = d ? d.lost / Math.max(1, d.lost + d.sold) : 0;
    for (const [c, m] of men.entries()) { for (let k = 0; k < LINE; k++) m.place(k, door + p.s * (k * 0.235 - 0.1), 0.075 + Math.abs(Math.sin(t * 3 + k * 1.7)) * 0.012, curb + (draw(46, i, k) - 0.5) * 0.09, p.s < 0 ? -1.4 : 1.4, Math.floor(draw(47, i, k) * 5) === c ? clamp(line - k) : 0);
      for (let k = 0; k < CROWD; k++) { const u = (t * (0.13 + draw(48, i, k) * 0.05) + draw(49, i, k)) % 1, go = u < 0.5, far = (draw(50, i, k) < 0.5 ? -1 : 1) * 9.1, q = go ? u * 2 : 2 - u * 2, lane = p.s * (0.25 + draw(51, i, k) * 0.75), px = mix(far, door, q), pz = mix(lane, curb, ease(part(q, 0.82, 1))), on = clamp(crowd - k) * clamp(Math.min(u, 1 - u) * 14), dir = (door > far) === go ? 1.57 : -1.57;
        m.place(LINE + k, px, 0.055 + Math.abs(Math.sin(t * 8 + k)) * 0.025, pz, dir, Math.floor(draw(52, i, k) * 5) === c ? on : 0); if (c === 0) bags.place(k, px + 0.1, 0.12, pz + 0.09, dir, !go && draw(53, i, k) >= gone ? on : 0); } }
    for (let k = 0; k < 9; k++) staff.place(k, p.x + p.s * (0.2 + k * 0.24) + (k ? 0 : 0), 0.06, p.z - p.s * 1.18, p.face, (y.open || f < 0.8) && x.open ? clamp(1 + mix(x.staff, y.staff, ease(part(f, 0.02, 0.15))) - k) : 0); };
}
