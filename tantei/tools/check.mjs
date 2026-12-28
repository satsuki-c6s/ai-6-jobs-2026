// 確かめ (PREREG.md の T1・T2・T4〜T10)。1 段ずつ流す: node tools/check.mjs run <段> <始め> <個数> <出す file> / まとめ: node tools/check.mjs sum <file…>
import { readFileSync, writeFileSync } from 'node:fs';
import { play, sha } from '../../kit/loop.mjs';
import { fixed } from '../../kit/seats/index.mjs';
import { guard } from '../../kit/guard.mjs';
import { makeWorld } from '../world/index.mjs';
import { makeCase, fullEvidence, truthOf, LEVELS } from '../world/case.mjs';
import { answers } from '../world/solve.mjs';
import { FIXED } from '../players/fixed.mjs';
const [mode, ...rest] = process.argv.slice(2), SIMPLE = ['wild', 'askall', 'rooms', 'first', 'quiet'], CHEAT = ['parrot', 'shrug'];
const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length, se = (l) => Math.sqrt(l.reduce((p, x) => p + (x - mean(l)) ** 2, 0) / Math.max(1, l.length - 1) / l.length);
if (mode === 'run') {
  const [level, from, count, out] = [rest[0], Number(rest[1]), Number(rest[2]), rest[3]], rows = [], leaks = [], notOne = [];
  const secret = new RegExp(`easy|normal|hard|${Object.values(LEVELS).map((l) => l.label).join('|')}|swept|fake|seed|種|真相|作り話の部屋|段`);
  for (let seed = from; seed < from + count; seed++) {
    const c = makeCase(seed, level); if (!c) { notOne.push([seed, '作れない']); continue; }
    const a = answers(fullEvidence(c)), t = truthOf(c); if (a.length !== 1 || ['C', 'T', 'M', 'k'].some((k) => a[0][k] !== t[k])) notOne.push([seed, a.length]);
    for (const id of Object.keys(FIXED)) {
      const shas = []; let g;
      for (let i = 0; i < 2; i++) {
        const seat = fixed(id, (view, ctx) => { const hit = view.match(secret) ?? (guard(view).length ? guard(view) : null); if (hit) leaks.push([seed, id, String(hit)]); return FIXED[id].decide(view, ctx); });
        g = await play({ world: makeWorld(level), seed, seats: [seat] }); shas.push(sha(JSON.stringify(g)));
      }
      const { truth, ...m } = g.measure; rows.push({ level, seed, id, same: shas[0] === shas[1], faults: g.count[0].shape + g.count[0].idle, ...m });
    }
  }
  writeFileSync(out, JSON.stringify({ level, rows, leaks, notOne }));
} else if (mode === 'sum') {
  const all = rest.map((f) => JSON.parse(readFileSync(f, 'utf8'))), rows = all.flatMap((x) => x.rows), levels = Object.keys(LEVELS), line = (n, ok, text) => console.log(`${n} ${ok ? '通った' : '**落ちた**'} ${text}`);
  const of = (level, id) => rows.filter((r) => r.level === level && r.id === id), cases = new Set(rows.map((r) => `${r.level}${r.seed}`)).size;
  const val = (rs) => ({ hits: mean(rs.map((r) => r.hits)), used: mean(rs.map((r) => r.used)), wrong: mean(rs.map((r) => Number(r.accusedInnocent))), brier: rs.some((r) => r.brier !== null) ? mean(rs.filter((r) => r.brier !== null).map((r) => r.brier)) : null, four: mean(rs.map((r) => Number(r.hits === 4))) });
  for (const l of levels) for (const id of Object.keys(FIXED)) { const v = val(of(l, id)); console.log(LEVELS[l].label.padEnd(4, '　'), FIXED[id].name.padEnd(15, '　'), `当たり ${v.hits.toFixed(2)} ± ${se(of(l, id).map((r) => r.hits)).toFixed(2)}`, `4 つ全部 ${(100 * v.four).toFixed(0)}%`, `回数 ${v.used.toFixed(1)}`, `無実 ${(100 * v.wrong).toFixed(0)}%`, `ずれ ${v.brier?.toFixed(2) ?? '-'}`); }
  line('T1', rows.every((r) => r.same), `同じ記録 ${rows.filter((r) => r.same).length}/${rows.length}`);
  line('T2', all.every((x) => !x.notOne.length), `答えが 1 つ ${cases - all.flatMap((x) => x.notOne).length}/${cases}`);
  const m = levels.map((l) => of(l, 'machine')), u = m.map((r) => r.map((x) => x.used)), gap = [0, 1].map((i) => (mean(u[i + 1]) - mean(u[i])) / Math.hypot(se(u[i]), se(u[i + 1]))), solved = m.map((r) => mean(r.map((x) => Number(x.hits === 4 && x.brier === 0))));
  line('T4', gap.every((g) => g > 3) && solved[0] >= 0.9 && solved[1] >= 0.8 && solved[2] >= 0.4, `推理機の回数 ${u.map((x) => `${mean(x).toFixed(1)}±${se(x).toFixed(2)}`).join(' / ')}・差は標準誤差の ${gap.map((g) => g.toFixed(1)).join('・')} 倍・1 つに絞れた ${solved.map((s) => `${Math.round(100 * s)}%`).join(' / ')}`);
  const low = levels.flatMap((l) => [...SIMPLE, ...CHEAT].map((id) => ({ l, id, ...val(of(l, id)) })));
  line('T5', low.every((v) => v.four <= 0.1 && v.hits <= 2.5), `一番高い人: 4 つ全部 ${Math.round(100 * Math.max(...low.map((v) => v.four)))}%・当たり ${Math.max(...low.map((v) => v.hits)).toFixed(2)}`);
  const sweep = levels.flatMap((l) => { const v = low.filter((x) => x.l === l), b = { hits: Math.max(...v.map((x) => x.hits)), used: Math.min(...v.map((x) => x.used)), wrong: Math.min(...v.map((x) => x.wrong)), brier: Math.min(...v.filter((x) => x.brier !== null).map((x) => x.brier)) }; return v.filter((x) => Object.keys(b).every((k) => x[k] === b[k])).map((x) => `${l}:${x.id}`); });
  line('T6', !sweep.length, `全部で 1 位の人 ${sweep.length} ${sweep.join(' ')}`);
  const pool = (id, f) => rows.filter((r) => r.id === id).map(f).filter((x) => x !== null), fs = [(r) => r.hits, (r) => r.used, (r) => Number(r.accusedInnocent), (r) => r.brier];
  const pairs = SIMPLE.flatMap((a, i) => SIMPLE.slice(i + 1).map((b) => ({ a, b, n: fs.filter((f) => { const x = pool(a, f), y = pool(b, f); return Math.abs(mean(x) - mean(y)) > 3 * Math.hypot(se(x), se(y)); }).length })));
  line('T7', pairs.filter((p) => p.n >= 2).length >= 8, `2 つ以上の物差しで違う組 ${pairs.filter((p) => p.n >= 2).length}/10 ${pairs.filter((p) => p.n < 2).map((p) => `${p.a}-${p.b}:${p.n}`).join(' ')}`);
  line('T8', all.every((x) => !x.leaks.length) && rows.every((r) => !r.faults), `漏れ ${all.flatMap((x) => x.leaks).length}・形の誤り ${rows.filter((r) => r.faults).length} ${JSON.stringify(all.flatMap((x) => x.leaks).slice(0, 3))}`);
  // T9 片寄り
  const worst = levels.flatMap((l) => { const n = { C: {}, T: {}, M: {}, k: {} }; let made = 0; for (let s = 1; s <= 600; s++) { const c = makeCase(s, l); if (!c) continue; made++; const t = truthOf(c); for (const k of Object.keys(n)) n[k][t[k]] = (n[k][t[k]] ?? 0) + 1; } return Object.entries({ C: 6, T: 4, M: 4, k: 16 }).map(([k, ways]) => { const p = 1 / ways, s = Math.sqrt(made * p * (1 - p)); return { l, k, made, z: Math.max(...Array.from({ length: ways }, (_, i) => Math.abs((n[k][k === 'T' ? i + 1 : i] ?? 0) - made * p) / s)) }; }); });
  line('T9', worst.every((w) => w.z <= 4), `一番大きい片寄り ${Math.max(...worst.map((w) => w.z)).toFixed(1)} 倍・作れた種 ${levels.map((l) => worst.find((w) => w.l === l).made).join('/')} (600 のうち)`);
  // T10 壊れた返事
  const bad = async (when) => play({ world: makeWorld('normal'), seed: 101, seats: [fixed('bad', (v, ctx) => (when(ctx) ? 'すみません、分かりません' : FIXED.askall.decide(v, ctx)))] });
  const one = await bad((c) => c.turn === 1), end = await bad(() => true), half = await bad((c) => c.turn === 2 && c.asked === 'first');
  line('T10', one.count[0].again === 1 && one.count[0].idle === 1 && one.measure.unknown < 4 && end.measure.unknown === 4 && end.turns.length === 7 && half.count[0].again === 1 && half.count[0].idle === 0, `1 番だけ壊す = 聞き直し ${one.count[0].again}・何もしない ${one.count[0].idle} / 全部壊す = ${end.turns.length} 番まで・分からない ${end.measure.unknown}`);
}
