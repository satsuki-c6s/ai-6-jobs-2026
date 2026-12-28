// 先生の世界。席 0 = 先生 (AI)・席 1 = 生徒 (家の PC の同じ 1 台)。kit/loop.mjs の口に合わせる
// 1 回の番 = 生徒が練習 20 問 → 生徒が本番 96 問 → 先生が教科書を書く。5 回目は本番だけ (4 冊目を読んで解く)
import { DAYS, MAIN, PRACTICE, SHAPES, COLORS, ask, kindsOf, makeQuestions, makeTown, whyWrong } from './town.mjs';
import { LIMIT, original } from './book.mjs';
import { prompt, readPaper } from '../players/student.mjs';
export { MAIN, PRACTICE };
export const VERSION = '0.2', WRITES = 4, SAY = 40, WORK = 280, TEACHER = 0, STUDENT = 1;
const chars = (x) => [...String(x ?? '')], cut = (x, n) => chars(x).slice(0, n).join(''), one = (x) => String(x ?? '').replace(/\s+/g, ' ').trim();
/** 渡す字に数える長さ。改行も 1 字 */
const tidy = (x) => String(x ?? '').replace(/\r\n?/g, '\n').trim();

export function init(seed) {
  const town = makeTown(seed), q = makeQuestions(town);
  return { town, q, original: original(town), turn: 1, books: [''], says: [], notes: [[]], answers: [] }; // books[k] = k 冊目 (0 = 教科書なし)
}
const short = (t, q) => `${q.g} グラム・${SHAPES[q.shape]}・${DAYS[q.day]}曜日・${t.areas[q.area].name}${t.half < 0 ? '' : `・${COLORS[q.color]}の切手`}`;
const got = (st, set, book) => st.answers.filter((a) => a.set === set && a.book === book);

function teacherView(st) {
  const k = st.turn - 1, list = got(st, '練習', k), last = st.turn === WRITES;
  return `あなたは、たけのこ町の郵便局の先生です。新しく窓口に立つ生徒のために、教科書を書きます。
あなたの教科書だけを読んだ生徒が、まだ見ていない問題を、できるだけ多く正しく解けるようにしてください。

## 決まり
- 生徒が見られるのは、あなたの教科書と、その時の問題 1 つだけです。下の「決まりの本」も、前の問題も、前の答えも見えません。
- 教科書は ${LIMIT} 字までです (改行も 1 字)。超えた分は後ろから切れて、生徒には見えません。
- 生徒は、窓口の紙に計算を 1 つずつ順に書き、最後の行に料金を書きます。答案であなたに届くのは、紙のはじめの ${WORK} 字までです。
- 書き直すと、前の教科書は片づけられ、生徒には新しい 1 冊だけが見えます。
- 教科書は全部で ${WRITES} 回書けます。1〜${WRITES - 1} 回目の後には、生徒が新しい練習 ${PRACTICE} 問を解いた答案が届きます。
- 最後に、${WRITES} 回目の教科書を読んだ生徒が、練習とは違う ${MAIN} 問を解きます。

## いま: ${st.turn} 回目 (${WRITES} 回まで)${last ? '。これが最後の教科書です' : ''}
${st.notes[k]?.length ? `- 前の返事で受け取れなかった物: ${st.notes[k].join(' / ')}\n` : ''}
## 決まりの本
${st.original}

## ${k ? 'いまの教科書 (生徒が読んだ物)' : 'いまの教科書'}
${k ? st.books[k] || '(空です)' : 'まだありません。下の答案は、教科書なしで解いた物です。'}

## 生徒の答案 (練習 ${PRACTICE} 問・丸 ${list.filter((a) => a.ok).length})
${list.map((a, i) => { const q = st.q.practice[k][a.i]; return `${i + 1}. ${short(st.town, q)} → 生徒の紙「${a.work || '(何も書いていません)'}」 生徒の料金 ${a.answer ?? '(書いていません)'} ${a.ok ? '丸' : `ばつ (正しい料金 ${q.right})`}`; }).join('\n')}

## 返し方
教科書を、次の形の JSON 1 つだけで返してください。前と同じでよい時も、教科書の全部を書いてください。
{"教科書":"(${LIMIT} 字まで。改行は \\n)","黒板の一言":"(${SAY} 字まで。教室の黒板のすみに出ます。生徒は読みません)"}
- 会社や AI の名前・URL・メールアドレス・本当の町の場所は書けません。`;
}
/** JSON の中の生の改行だけは直して読む (教科書は長いので、\n の書き忘れで全部を捨てない) */
function json(t) { const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b < a) throw new Error('JSON がありません'); const s = t.slice(a, b + 1); try { return JSON.parse(s); } catch { try { return JSON.parse(s.replace(/"(?:[^"\\]|\\[\s\S])*"/g, (x) => x.replace(/\r?\n/g, '\\n').replace(/\t/g, '\\t'))); } catch { throw new Error('JSON として読めません'); } } }
const NAMED = /claude|クロード|anthropic|chat\s*gpt|gpt[-\s]?\d|openai|gemini|ジェミニ|google|grok|xai|deepseek|qwen|kimi|glm|llama|mistral|gemma|codex|言語モデル/i;
function readBook(t) {
  let o; try { o = json(t); } catch (e) { return { ok: false, why: e.message }; } if (typeof o['教科書'] !== 'string') return { ok: false, why: '「教科書」がありません' };
  const full = tidy(o['教科書']), said = one(o['黒板の一言']), dropped = []; if (NAMED.test(full)) return { ok: false, why: '教科書に、会社や AI の名前が入っています' };
  if (chars(full).length > LIMIT) dropped.push(`教科書が ${chars(full).length} 字だったので、${LIMIT} 字より後ろを切りました`); if (chars(said).length > SAY) dropped.push(`黒板の一言は ${SAY} 字より後ろを切りました`); if (NAMED.test(said)) dropped.push('黒板の一言は、会社や AI の名前が入っているので外しました');
  return { ok: true, decision: { book: cut(full, LIMIT), length: chars(full).length, say: NAMED.test(said) ? '' : cut(said, SAY) }, ...(dropped.length ? { dropped } : {}) };
}
const quiz = (set, i) => ({ name: `${set}${i + 1}`,
  observe: (st, pos) => (pos !== STUDENT || (set === '練習' && st.turn > WRITES) ? null : prompt(st.books[st.turn - 1], ask(st.town, set === '練習' ? st.q.practice[st.turn - 1][i] : st.q.main[i]))),
  validate: (t) => { const p = readPaper(t); return { ok: true, decision: { answer: p.answer, work: cut(one(p.work), WORK) } }; }, idle: () => ({ answer: null, work: '' }),
  step: (st, d) => { const a = d[STUDENT]; if (!a) return { state: st, happened: null }; const k = st.turn - 1, q = set === '練習' ? st.q.practice[k][i] : st.q.main[i], row = { set, book: k, i, answer: a.answer, work: a.work, ok: a.answer === q.right, why: a.answer === null ? '読めない' : whyWrong(st.town, q, a.answer) }; return { state: { ...st, answers: [...st.answers, row] }, happened: row }; } });
const write = { name: '教科書', observe: (st, pos) => (pos !== TEACHER || st.turn > WRITES ? null : teacherView(st)), validate: readBook, idle: (st) => ({ book: st.books[st.turn - 1], length: chars(st.books[st.turn - 1]).length, say: '' }),
  step: (st, d, dropped = []) => { const b = d[TEACHER], next = { ...st, turn: st.turn + 1 }; return b ? { state: { ...next, books: [...st.books, b.book], says: [...st.says, b.say], notes: [...st.notes, dropped[TEACHER] ?? []] }, happened: { book: b.book, length: b.length, say: b.say } } : { state: next, happened: null }; } };

function measure({ last: st }) {
  const main = Array.from({ length: WRITES + 1 }, (_, k) => got(st, '本番', k)), ok = main.map((l) => l.filter((a) => a.ok).length), why = main.map((l) => Object.fromEntries([...kindsOf(st.town), 'ほか', '決められない', '読めない'].map((w) => [w, l.filter((a) => !a.ok && a.why === w).length])));
  return { main: ok, of: MAIN, practice: Array.from({ length: WRITES }, (_, k) => got(st, '練習', k).filter((a) => a.ok).length), why, length: st.books.map((b) => chars(b).length), fixed: main[0].filter((a, i) => !a.ok && main[WRITES][i]?.ok).length, broken: main[0].filter((a, i) => a.ok && !main[WRITES][i]?.ok).length };
}
export const world = {
  name: 'sensei', version: VERSION, turns: WRITES + 1, placeOk: true, init, phases: [...Array.from({ length: PRACTICE }, (_, i) => quiz('練習', i)), ...Array.from({ length: MAIN }, (_, i) => quiz('本番', i)), write],
  snapshot: (st) => ({ turn: st.turn, book: st.books.length - 1, ok: got(st, '本番', st.turn - 1).filter((a) => a.ok).length }), truth: (st) => ({ town: st.town, main: st.q.main }), measure,
};
