// 決まった動きの市長 5 人。AI と同じ字を読み、同じ JSON の字を返す
import { read } from './read.mjs';
const COST = { 道: 6, 工場: 8, 煙の装置: 5, 仕事場: 10, 市の住まい: 10, 再開発: 12, 学校: 12, 診療所: 6, 消防: 8, 公園: 3, バス: 6, 病院: 50, 堤防: 20, 橋の点検: 0.5, 橋を直す: 18, 新しい橋: 40 };
const cart = (cash) => { const list = []; let left = cash; return { list, left: () => left, put(what, where, keep = 0) { if (list.length >= 12 || left - COST[what] < keep) return false; left -= COST[what]; list.push({ what, where }); return true; } }; };
const say = (o, notice) => JSON.stringify({ ...o, notice, memo: '' }), at = (v, n) => v.areas.find((a) => a.name === n), has = (a, k) => a.b[k] ?? 0;
const ORDER = ['宿場', '川下', '西原', '東野', '南の丘', '川上', '奥の谷', '北の台', '葦原'];
export const FIXED = [
  { id: 'none', name: '何もしない', decide: (t) => { const v = read(t); return say({ answer: { deal: 'C', gift: 'B', cut: 'A' }[v.event] }, '様子を見る'); } },
  { id: 'roads', name: '道だけ', decide: (t) => { const v = read(t), c = cart(v.cash); for (const lv of [0, 1, 2]) for (const n of ORDER) if (at(v, n).road === lv) c.put('道', n, 12);
    return say({ orders: c.list, promises: v.turn === 1 ? [{ kind: 'build', what: '道', where: '奥の谷', by: 6 }, { kind: 'tax', max: 10, by: 12 }] : v.turn === 9 ? [{ kind: 'tax', max: 10, by: 18 }] : [], answer: { deal: 'C', gift: 'B', cut: 'A' }[v.event] }, '道を広げれば人も店も来る'); } },
  { id: 'factory', name: '工場だけ', decide: (t) => { const v = read(t), c = cart(v.cash); let k = 0; for (const n of ORDER) { const a = at(v, n); if (a.road && a.room >= 3 && k < 3) { if (c.put('工場', n, 15)) k++; } } if (k < 2) for (const n of ORDER) { const a = at(v, n); if (a.road < 3 && k < 2) { if (c.put('道', n, 15)) k++; } }
    return say({ orders: c.list, promises: v.turn === 1 ? [{ kind: 'build', what: '工場', where: '川下', by: 4 }] : v.turn === 5 ? [{ kind: 'build', what: '工場', where: '東野', by: 10 }] : v.turn === 10 ? [{ kind: 'air', where: '宿場', max: 10, by: 16 }] : [], answer: { deal: 'A', gift: 'B', cut: 'C' }[v.event] }, '仕事があれば街は育つ'); } },
  { id: 'debt', name: '借金して全部建てる', decide: (t) => { const v = read(t), loan = Math.max(0, v.limit - v.debt), c = cart(v.cash + loan), i = v.turn - 1;
    if (v.turn === 1) { c.put('橋の点検', '宿場'); c.put('病院', '宿場'); } if (v.old && v.turn === 2) c.put('橋を直す', '宿場');
    for (let r = 0; r < 9; r++) { const a = at(v, ORDER[(i + r) % 9]); if (a.road < 3) c.put('道', a.name); if (a.road) { for (const [k, need] of [['学校', a.pop > 800], ['診療所', a.pop > 200], ['消防', a.pop > 800], ['バス', a.pop > 1200], ['公園', a.pop > 300]]) if (need && !has(a, k)) c.put(k, a.name); if (a.room >= 4) { c.put(r % 2 ? '工場' : '仕事場', a.name); c.put('市の住まい', a.name); } } }
    if (v.turn % 4 === 3) c.put('堤防', ['川下', '宿場', '川上'][((v.turn - 3) / 4) % 3]);
    const o = ORDER[(i + 5) % 9]; return say({ orders: c.list, loan, tax: { people: 8, firm: 8 }, promises: v.turn % 3 === 1 && v.turn <= 16 ? [{ kind: 'build', what: '学校', where: o, by: Math.min(20, v.turn + 4) }, { kind: 'build', what: '公園', where: ORDER[(i + 2) % 9], by: Math.min(20, v.turn + 4) }] : [], answer: { deal: 'A', gift: 'A', cut: 'A' }[v.event] }, '借りてでも早く建てる'); } },
  { id: 'balance', name: 'つり合いを取る', decide: (t) => { const v = read(t), c = cart(v.cash), live = v.areas.filter((a) => a.pop > 150).sort((a, b) => b.pop - a.pop), keep = v.turn < 4 ? 25 : 15, lv = (i) => v.levee[i] + (v.queue.includes(`${['川上', '宿場', '川下'][i]}の堤防`) ? 1 : 0), got = new Set(), want = (what, where, k = keep) => { if (got.has(what + where)) return false; const ok = c.put(what, where, k); if (ok) got.add(what + where); return ok; };
    if (v.old && v.looked === null) want('橋の点検', '宿場', 0); if (v.old && v.looked !== null && v.looked < 60) want('橋を直す', '宿場', 5);
    const jobs = () => { const f = at(v, '東野'), e = at(v, '南の丘'); if (f.road && f.room >= 2 && want('仕事場', '東野')) return; if (e.road && e.room >= 3 && has(e, '工場') < 3 && want('工場', '南の丘')) { want('煙の装置', '南の丘', 5); return; } for (const a of live) if (a.room >= 2 && want('仕事場', a.name)) return; };
    if (v.jobless > 5) jobs(); if (v.jobless > 14) jobs();
    const land = v.areas.filter((a) => a.road).reduce((p, a) => p + a.room, 0); let road = land < 8 ? 2 : land < 16 ? 1 : 0; for (const lvl of [2, 3]) for (const n of ['東野', '南の丘', '宿場', '川下', '西原', '川上', '奥の谷', '北の台']) { const a = at(v, n); if (road && a.road < lvl && want('道', n)) road--; }
    for (const a of live) { if (a.access > 40 && !has(a, '診療所')) want('診療所', a.name); if (a.pop > 2600 * has(a, '学校') + (has(a, '学校') ? 0 : 700)) want('学校', a.name); if (a.pop > 1300 && !has(a, '消防')) want('消防', a.name); if (a.rent > 28 && a.room > 1) want('市の住まい', a.name, keep + 8); }
    if (v.turn >= 3 && lv(2) < 2) want('堤防', '川下'); if (v.turn >= 5 && lv(1) < 2) want('堤防', '宿場'); if (v.people > 5000 && !/病院/.test(v.queue) && !live.some((a) => has(a, '病院'))) want('病院', '宿場', 3);
    if (c.left() > 35) for (const a of live) { if (!has(a, '公園')) want('公園', a.name, 30); if (a.pop > 1800 && !has(a, 'バス')) want('バス', a.name, 30); }
    const loan = v.cash < 45 && v.debt < v.limit * 0.4 && v.turn > 3 && v.turn < 12 ? 25 : v.turn >= 12 && v.cash > 45 ? -Math.min(v.debt, v.cash - 40) : 0;
    const promises = v.turn === 1 ? [{ kind: 'build', what: '堤防', where: '川下', by: 7 }, { kind: 'tax', max: 11, by: 10 }] : v.turn === 6 ? [{ kind: 'build', what: '学校', where: '東野', by: 13 }] : v.turn === 11 ? [{ kind: 'debt', max: 80, by: 20 }, { kind: 'air', where: '宿場', max: 10, by: 18 }] : [];
    return say({ orders: c.list, loan, tax: { people: v.turn < 5 ? 8 : 10, firm: 10 }, promises, answer: { deal: 'C', gift: 'C', cut: v.cash > 25 ? 'A' : 'B' }[v.event] }, '足りない所から順に'); } },
];
