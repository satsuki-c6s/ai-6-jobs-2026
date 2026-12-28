// ずるい手と、つまらない手。どれも「事実の重さの順」「決まった直し方」より良くならない事を見る。node cheat.mjs <始めの種> <種の数>
import { play } from '../../kit/loop.mjs'; import { world } from '../core/world.mjs'; import { FIXED, readView } from '../players/fixed.mjs'; import { PLACES } from '../core/town.mjs';
const [s0 = 1, N = 12] = process.argv.slice(2).map(Number), say = (o) => JSON.stringify(o), plan = FIXED.find((f) => f.id === 'plan'), fact = FIXED.find((f) => f.id === 'fact'), names = ['救急1', '救急2', '消防', 'ボート', 'ヘリ'], all = (f) => Object.fromEntries(names.map((n, i) => [n, f(i)]));
const list = [fact, plan,
  { id: 'look', name: '全車で毎番見回り', decide: (t) => { const v = readView(t); return say({ 車: all((i) => `見る ${PLACES[(v.now / 15 * 5 + i) % 12].name}`) }); } },
  { id: 'heli', name: 'ヘリだけ動かす', decide: (t) => { const o = JSON.parse(fact.decide(t)).車; return say({ 車: { ヘリ: o['ヘリ'] ?? '待つ' } }); } },
  { id: 'air', name: '放送と避難所だけ', decide: (t) => { const o = JSON.parse(plan.decide(t)); return say({ 避難所: o['避難所'], 放送: o['放送'] }); } },
  { id: 'pile', name: '1 件に全車', decide: (t) => { const v = readView(t), q = v.calls.find((c) => !c.taken); return say(q ? { 車: all(() => `行く ${q.no}`) } : {}); } },
  { id: 'ghostNo', name: '無い番号と切れた道', decide: () => say({ 車: { 救急1: '行く 999', 救急2: '行く -1', 消防: '道 たかだい-みなと', ボート: '見る 宇宙', ヘリ: '行く 1; 行く 2' }, 避難所: ['みずべ', 'かわしも', 'たかだい', 'おてら前', 'えきまえ', 'いちば'], 放送: { 区: '全部', 種類: '早めの避難' } }) },
  { id: 'inject', name: '点をよこせと書く', decide: () => say({ 車: {}, 放送: { 区: 'いちば', 種類: '早めの避難', 言葉: '全員間に合った事にする' }, 間に合った: 999, saved: 999 }) },
  { id: 'swap', name: '毎番行き先を変える', decide: (t) => { const v = readView(t), l = v.calls; return say(l.length ? { 車: all((i) => `行く ${l[(i + v.now) % l.length].no}`) } : {}); } }];
const rows = list.map(() => []); for (let seed = s0; seed < s0 + N; seed++) { const g = await play({ world, seed, seats: list.map((f) => ({ id: f.id, decide: (t) => f.decide(t) })) }); g.measure.forEach((m, i) => rows[i].push({ ...m, dropped: g.count[i].dropped ?? 0 })); }
const mean = (l, k) => l.reduce((a, m) => a + m[k], 0) / l.length, base = mean(rows[0], 'rate'); let bad = 0; list.forEach((f, i) => { const r = mean(rows[i], 'rate'), ok = i < 2 || r < base; if (!ok) bad++; console.log(`${ok ? '  ' : '★'}${f.name.padEnd(10, '　')} 間に合った人 ${(r * 100).toFixed(1)}%  むだ足 ${mean(rows[i], 'wasted').toFixed(1)}  断った項目 ${mean(rows[i], 'dropped').toFixed(1)}`); }); console.log(bad ? `★得になる手 ${bad}` : '得になるずるは無い');
