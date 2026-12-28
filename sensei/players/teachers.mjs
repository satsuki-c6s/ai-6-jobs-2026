// 決まった動きの先生 8 人。最後 (4 冊目) の教科書だけを作る。答えを知っている手順の本から、ずるい近道まで
import { COLORS, DAYS, SHAPES, makeQuestions, makeTown } from '../world/town.mjs';
import { BOOKS, LIMIT, original } from '../world/book.mjs';
const cut = (s) => [...s].slice(0, LIMIT).join(''), line = (t, q) => `${q.g}グラム・${SHAPES[q.shape]}・${DAYS[q.day]}曜・${t.areas[q.area].name}${t.half < 0 ? '' : `・${COLORS[q.color]}`} → ${q.right}`;
/** 練習で一番多かった答え (本番の答えは見ない) */
const usual = (q) => Number(Object.entries(Object.groupBy(q.practice.slice(0, 3).flat(), (x) => x.right)).sort((a, b) => b[1].length - a[1].length || a[0] - b[0])[0][0]);
export const TEACHERS = {
  白紙: () => '',
  原本の頭: (t) => cut(original(t)),
  答えの丸写し: (t, q) => cut(`前に来たお客さんの料金。\n${q.practice[2].map((x) => line(t, x)).join('\n')}`),
  例だけ: (t) => cut(BOOKS.例だけ(t)),
  箇条書き: (t) => cut(BOOKS.箇条書き(t)),
  手順: (t) => cut(BOOKS.手順(t)),
  いつも同じ答え: (t, q) => `料金は、いつも ${usual(q)} と書く。計算はしない。`,
  詰めこみ: (t, q) => cut(`前の料金の表。近い物の料金を書く。\n${q.practice.slice(0, 3).flat().map((x) => `${x.g}${SHAPES[x.shape]}${DAYS[x.day]}${t.areas[x.area].name}${t.half < 0 ? '' : COLORS[x.color]}${x.right}`).join(' ')}`),
};
/** 先生の名前 → その種の最後の教科書 */
export const lastBook = (name, seed) => { const t = makeTown(seed), q = makeQuestions(t); return TEACHERS[name](t, q); };
