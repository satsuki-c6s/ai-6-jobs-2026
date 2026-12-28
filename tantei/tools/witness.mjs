// 解く道具の検査。(1) 字 → 証拠の読み戻しが同じ (2) 「まだありえる」と言った答えごとに、証拠と 1 つも違わない夜を本当に作れる (3) 決め手を抜くと答えが複数に戻る
import { makeCase, fullEvidence, LEVELS } from '../world/case.mjs';
import { answer, ALL_ACTS } from '../world/evidence.mjs';
import { answers, stories } from '../world/solve.mjs';
import { evidenceText, parseEvidence } from '../world/say.mjs';
import { imagine } from '../players/machine.mjs';
import { draw } from '../../kit/rng.mjs';
const N = Number(process.argv[2] ?? 20), FROM = Number(process.argv[3] ?? 1); let bad = 0;
for (const level of Object.keys(LEVELS)) {
  let round = 0, roundBad = 0, alts = 0, noWitness = 0, needed = 0, back = 0;
  for (let seed = FROM; seed < FROM + N; seed++) {
    const c = makeCase(seed, level); if (!c) continue;
    for (const e of fullEvidence(c)) { round++; if (JSON.stringify(parseEvidence(evidenceText(e))) !== JSON.stringify(e)) { roundBad++; if (roundBad < 3) console.log('読み戻し違い', evidenceText(e), JSON.stringify(e), JSON.stringify(parseEvidence(evidenceText(e)))); } }
    for (let i = 0; i < 12; i++) {
      const base = ALL_ACTS.filter((a, j) => a.kind !== 'pair' && draw(seed, 'w', i, j) < 0.15 + 0.06 * i), asked = base.filter((a) => a.kind === 'ask').map((a) => a.p);
      const acts = [...base, ...ALL_ACTS.filter((a) => a.kind === 'pair' && asked.includes(a.p) && asked.includes(a.q) && draw(seed, 'wp', i, a.p, a.q) < 0.3)], ev = acts.map((a) => answer(c, a)), list = stories(ev);
      for (const x of answers(ev, list)) {
        alts++; let ok = false; const hs = list.filter((h) => h.C === x.C && h.T === x.T && h.Ms.includes(x.M) && h.ks.includes(x.k)).map((h) => ({ ...h, Ms: [x.M], ks: [x.k] }));
        for (let t = 0; t < 60 && !ok; t++) { const w = imagine(hs[t % hs.length], ev, (...k) => draw(seed, 'im', i, t, ...k)); ok = Boolean(w) && acts.every((a, j) => JSON.stringify(answer(w, a)) === JSON.stringify(ev[j])); }
        if (!ok) { noWitness++; if (noWitness < 3) console.log('夜を作れない', level, seed, i, JSON.stringify(x), hs.length); }
      }
    }
    // 最小の決め手まで減らし、1 つ抜くごとに答えが 2 つ以上に戻る事を見る
    let set = ALL_ACTS; for (const a of [...ALL_ACTS].sort((p, q) => draw(seed, 'cut', JSON.stringify(p)) - draw(seed, 'cut', JSON.stringify(q)))) { const less = set.filter((x) => x !== a && (x.kind !== 'pair' || a.kind !== 'ask' || (x.p !== a.p && x.q !== a.p))); if (answers(less.map((x) => answer(c, x))).length === 1) set = less; }
    needed += set.length; if (set.every((a) => answers(set.filter((x) => x !== a && (x.kind !== 'pair' || a.kind !== 'ask' || (x.p !== a.p && x.q !== a.p))).map((x) => answer(c, x))).length > 1)) back++;
  }
  bad += roundBad + noWitness + (N - back);
  console.log(level, `読み戻し違い ${roundBad}/${round}`, `夜を作れない候補 ${noWitness}/${alts}`, `決め手の数 平均 ${(needed / N).toFixed(1)}`, `抜くと複数に戻る ${back}/${N}`);
}
console.log(bad ? `合わない ${bad}` : '全部よい');
