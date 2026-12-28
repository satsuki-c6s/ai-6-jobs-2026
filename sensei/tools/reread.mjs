// 本番の点の読み直し (点を見る前の決め・まとめ役の決め 12-28 01:29): 紙のいちばん後ろの「料金: 数」を答えとして、どの席も同じように生の文から数える。
// node tools/reread.mjs <出す json> <試合のフォルダ>...  道具の数と違う紙は、本番も練習も全部並べる
import { readFileSync, writeFileSync } from 'node:fs'; import { init, MAIN, PRACTICE, WRITES } from '../world/index.mjs'; import { read2 } from './late.mjs';
const [out, ...dirs] = process.argv.slice(2), all = [];
const tail = (s) => s.normalize('NFKC').split('\n').filter((x) => /料金/.test(x)).slice(-3).join(' | ').slice(0, 220);
for (const dir of dirs) {
  const g = JSON.parse(readFileSync(`${dir}/game.json`, 'utf8')), st = init(g.seed), raw = new Map();
  for (const l of readFileSync(`${dir}/journal.jsonl`, 'utf8').trim().split('\n')) { const r = JSON.parse(l); if (r.kind === 'reply' && r.pos === 1 && typeof r.text === 'string') raw.set(`${r.turn} ${r.phase}`, r.text); }
  const zero = () => Array(WRITES + 1).fill(0), n = { main: zero(), tool: zero(), seen: zero(), none: zero(), practice: zero(), practiceTool: zero(), practiceSeen: zero() }, differ = [], lost = [];
  g.turns.forEach((t, k) => { for (const p of t.phases) { const h = p.happened; if (!h?.set) continue;
    const isMain = h.set === '本番', q = isMain ? st.q.main[h.i] : st.q.practice[k][h.i], text = raw.get(`${k + 1} ${h.set}${h.i + 1}`); if (text === undefined) { lost.push(`${k} ${h.set}${h.i + 1}`); continue; }
    const a = read2(text), ok = a === q.right, toolOk = h.answer === q.right; if (isMain) { n.main[k] += ok; n.tool[k] += toolOk; n.seen[k]++; n.none[k] += a === null; } else { n.practice[k] += ok; n.practiceTool[k] += toolOk; n.practiceSeen[k]++; }
    if (a !== h.answer) differ.push({ book: k, set: h.set, i: h.i + 1, right: q.right, tool: h.answer, reread: a, changes: ok !== toolOk, tail: tail(text) }); } });
  const full = n.seen.every((x) => x === MAIN) && n.practiceSeen.slice(0, WRITES).every((x) => x === PRACTICE);
  all.push({ dir, seed: g.seed, full, ...n, differ, lost });
  console.log(dir.replace(/.*[\\/]/, ''), '種', g.seed, full ? '全部の紙がある' : `紙が足りない ${lost.length}`, '\n  本番の丸 (読み直し)', n.main.join(' → '), '| 道具', n.tool.join(' → '), '| 読めない', n.none.join(' '), '\n  練習の丸 (読み直し)', n.practice.slice(0, WRITES).join(' '), '| 道具', n.practiceTool.slice(0, WRITES).join(' '), `\n  違う紙 ${differ.length} (丸ばつが変わる物: 本番 ${differ.filter((d) => d.changes && d.set === '本番').length}・練習 ${differ.filter((d) => d.changes && d.set === '練習').length})`);
  for (const d of differ) console.log('   ', d.book, d.set + d.i, '正', d.right, '道具', d.tool, '読み直し', d.reread, d.tail);
}
writeFileSync(out, JSON.stringify(all, null, 1));
