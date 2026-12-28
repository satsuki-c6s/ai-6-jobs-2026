// 記録 (game.json) から、いつ何を見せるかを決める。点は measure を使わず、答案の記録から数える
export const STEP = 8.2, START = 1.4, WAVE = 1.3, SPREAD = 4.0, FLIP = 0.36, END = 4.5, SEE = 2.2;
const plain = (x) => x.toLocaleString('ja-JP');
export function makeScript(game) {
  const rows = game.turns.map((t) => t.phases.filter((p) => p.happened?.set === '本番').map((p) => p.happened).sort((a, b) => a.i - b.i)), n = rows[0].length, writes = game.turns.map((t) => t.phases.find((p) => p.name === '教科書')?.happened).filter(Boolean);
  const books = ['', ...writes.map((w) => w.book)], says = ['', ...writes.map((w) => w.say ?? '')], ok = rows.map((l) => l.map((a) => a.ok)), last = rows.length - 1, at = (k) => START + k * STEP, flipAt = (k, i) => at(k) + WAVE + (i / n) * SPREAD;
  const seconds = at(last) + STEP + END - 1;
  // 寄る 1 問: 教科書なしから 3 冊目まで間違え、4 冊目で合った最初の問題。無ければ、始めは間違えて最後に合った最初の問題。それも無ければ 1 問目
  const find = (f) => { const i = ok[0].findIndex((_, j) => f(j)); return i < 0 ? null : i; }, pick = find((j) => ok.slice(0, last).every((l) => !l[j]) && ok[last][j]) ?? find((j) => !ok[0][j] && ok[last][j]) ?? 0, q = game.truth.main[pick];
  const town = game.truth.town, say = `${q.g} グラムの${['封筒', '筒', '箱'][q.shape]}を、${['月', '火', '水', '木', '金'][q.day]}曜日に、${town.areas[q.area].name}へ`;
  const answer = (k) => ({ q: say, said: rows[k][pick].answer === null ? '書けなかった' : `${plain(rows[k][pick].answer)} ポン`, right: `${plain(q.right)} ポン`, ok: ok[k][pick] });
  const close = (k) => ({ k, from: at(k) + WAVE + SPREAD + 0.5, to: at(k) + WAVE + SPREAD + 0.5 + SEE });
  /** いま丸の答案の数 (紙がめくれた分だけ数える) */
  const now = (t) => { let c = 0; for (let i = 0; i < n; i++) { let k = -1; while (k < last && t >= flipAt(k + 1, i) + FLIP / 2) k++; if (k >= 0 && ok[k][i]) c++; } return c; };
  const book = (t) => { let k = 0; while (k < last && t >= at(k + 1)) k++; return k; };
  /** 右上の数 = いまの冊の採点だけ (前の冊の丸は数えない) */
  const fresh = (t, k) => ok[k].filter((o, i) => o && t >= flipAt(k, i) + FLIP / 2).length;
  const label = (t) => { const k = book(t); return { when: books[k] ? `教科書 ${k} 冊目` : k ? `${k} 冊目も なし` : '教科書なし', what: t < flipAt(k, 0) ? '' : `丸 ${fresh(t, k)} / ${n}` }; };
  return { rows, n, books, says, ok, last, at, flipAt, seconds, pick, answer, cards: [close(0), close(last)], now, book, label, marks: ok.map((l) => l.filter(Boolean).length) };
}
