// 言い方の当たり外れを見るための、同じ中身の「手順」(試し用。線の S6 には使わない)
import { DAYS } from '../world/town.mjs';
const up = (x) => Math.ceil(x / 5) * 5, areaLine = (t) => t.areas.map((a) => `${a.name} ${a.add}`).join('、');
const head = (t) => { const [a, b] = t.w, [p, q, r] = t.p, free = DAYS[t.free]; return `1 重さを見る。${a}グラムまでは ${p}。${a + 1}から${b}グラムまでは ${q}。${b + 1}グラムからは ${r}。
2 形を見る。封筒はそのまま。箱は 2をかける。筒は ${t.tube} を足す。
3 曜日を見る。${free}曜日なら、何も足さない。ほかの曜日なら、行き先の数を足す。${areaLine(t)}。
4 終わりの数を見る。0 か 5 なら、そのまま。1〜4 なら 5 にする。6〜9 なら、次の 10 にする。`; };
export const EXTRA = {
  手順と例: (t) => { const [a, b] = t.w, [p, q] = t.p, free = DAYS[t.free], other = DAYS[(t.free + 1) % 5], v1 = p + t.tube, v2 = v1 + t.areas[0].add, u = q * 2; return `料金は、次の順に 1 行ずつ計算する。
${head(t)}
例 ${a - 8}グラムの筒、${other}曜日、${t.areas[0].name}。${p} → 筒 ${p}+${t.tube}=${v1} → ${other}曜日なので足す ${v1}+${t.areas[0].add}=${v2} → 料金: ${up(v2)}
例 ${b - 10}グラムの箱、${free}曜日、${t.areas[1].name}。${q} → 箱 ${q}×2=${u} → ${free}曜日なので足さない ${u} → 料金: ${up(u)}`; },
  手順の言いかえ: (t) => `料金は、1 から 4 の順に、1 行ずつ紙に書いて計算する。とばさない。\n${head(t)}\n5 紙の終わりに「料金: 」と、4 の数を書く。`,
};
