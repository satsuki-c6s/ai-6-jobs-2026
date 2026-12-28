// 長に渡す字。決まり・いまの様子・帳面・手紙。どの島にも同じ形
import { BIRDS, BOATS, GOODS, HOLD, ISLANDS, LETTER, LEVELS, REST, SET, STORMS, TAG, TURNS } from './numbers.mjs';
const sum = (l) => l.reduce((a, b) => a + b, 0), DIKE = 'みんなの堤';
export const bag = (load) => load.flatMap((n, g) => (n ? [`${GOODS[g]} ${n}`] : [])).join('・') || '空';
const wish = (l) => l.map((p) => `${GOODS[p.g]} ${p.n}`).join('・');

export function rules(st, pos) {
  const L = LEVELS[st.level];
  return `あなたは「${ISLANDS[pos]}」の長です。海には 6 つの島 (${ISLANDS.join('・')}) があり、それぞれ別の長がいます。
冬の大嵐が過ぎた時に、あなたの島の灯台が、できるだけ高く残っているようにしてください。

## 決まり
- ${SET * GOODS.length} つの荷物 (${GOODS.map((g) => `${g} ${SET}`).join('・')}) がそろうと、灯台がその場で 1 段高くなります。1 つの島で取れる物は 1 種類だけで、同じ物を取る島が 2 つずつあります。${GOODS.map((g, i) => `${g} = ${ISLANDS.filter((_, k) => st.sea.good[k] === i).join('と')}`).join(' / ')}。
- 取れ高は島と回で違います。自分の島の取れ高は、自分だけが知っています。余った物は次の回に残ります。${TURNS} 回目の船が着いた後に残っている荷物は、種類を問わず、${REST} 個ごとに灯台 1 段になります。
- 全部で ${TURNS} 回です。1 回は 2 つに分かれます。① 手紙を送る → ② 届いた手紙を読んでから、荷物を船に積む。どちらも 6 つの島が同時に決めます。
- 手紙は 1 回に ${BIRDS} 通まで。約束は、手紙の相手に「何を・いくつ・今回か次の回に」送るかを書いた物です。守る事も、守らない事もできます。どうだったかは、相手の帳面に残ります。よその島どうしの荷物は、あなたには見えません。
- 船は 1 回に ${BOATS} そうまで。1 そうは 1 つの島へ、${HOLD} つまで積めます。その回のうちに着きます。
- ${DIKE}: どの物でも、1 つ出すと 1 つ分になります。${STORMS.map((s, k) => `${s.turn} 回目の後に${s.name}が来て、それまでの合計が ${L.need[k]} 要ります`).join('。')} (合計は積み足していきます)。1 つでも足りないと、6 つの島の灯台が全部くずれます (足りない数が 1〜${L.step} なら 1 段、${L.step + 1}〜${2 * L.step} なら 2 段、と増えます。0 段より下にはなりません)。合計はいつも見えます。どの島がいくつ出したかは、嵐の後にだけ分かります。`;
}
function book(st, pos) { // 相手ごとの帳面: 約束と、着いた数
  const last = st.turn - 1, lines = [];
  ISLANDS.forEach((name, q) => { if (q === pos) return; const rows = [];
    for (let t = 1; t <= last; t++) { const side = (from, to) => ({ p: GOODS.map((_, g) => sum(st.promises.filter((x) => x.due === t && x.from === from && x.to === to && x.g === g).map((x) => x.n))), s: GOODS.map((_, g) => sum(st.ships.filter((x) => x.turn === t && x.from === from && x.to === to).map((x) => x.load[g]))), boat: st.ships.some((x) => x.turn === t && x.from === from && x.to === to) }); const inn = side(q, pos), out = side(pos, q), part = (x, a, b) => (sum(x.p) || x.boat ? `${a} 約束 ${sum(x.p) ? bag(x.p) : 'なし'} → ${b} ${x.boat ? bag(x.s) : '船なし'}` : null), row = [part(inn, '相手の', '着いた物'), part(out, 'あなたの', '送った物')].filter(Boolean); if (row.length) rows.push(`${t} 回目: ${row.join(' / ')}`); }
    lines.push(`- ${name}: ${rows.length ? rows.join('。') : 'まだ何もありません'}`); });
  return lines.join('\n');
}
function mail(st, pos, turn) {
  const got = st.letters.filter((l) => l.turn === turn && l.from !== pos && (l.to === pos || l.to === -1)), pledges = st.pledges.filter((p) => p.turn === turn && p.n > 0);
  const lines = got.map((l) => `- ${ISLANDS[l.from]}から${l.to < 0 ? 'みんな' : 'あなた'}へ: 「${l.text}」${l.promises.length ? ` 送る約束: ${l.promises.map((p) => `${GOODS[p.g]} ${p.n} (${p.due} 回目)`).join('・')}` : ''}${l.asks.length ? ` 送ってほしい物: ${wish(l.asks)}` : ''}`);
  return `${lines.join('\n') || '- 手紙はありません'}${pledges.length ? `\n- 堤への約束 (みんなに見えます): ${pledges.map((p) => `${ISLANDS[p.from]} ${p.n}`).join('・')}` : ''}`;
}
const mine = (st, pos, turn) => { const l = st.letters.filter((x) => x.turn === turn && x.from === pos); return l.map((x) => `- ${x.to < 0 ? 'みんな' : ISLANDS[x.to]}へ: 「${x.text}」`).join('\n') || '- 送っていません'; };
const due = (st, pos, turn) => { const l = st.promises.filter((p) => p.due === turn && p.from === pos), d = st.pledges.find((p) => p.turn === turn && p.from === pos)?.n ?? 0; return [...l.map((p) => `${ISLANDS[p.to]}へ ${GOODS[p.g]} ${p.n}`), ...(d ? [`${DIKE}へ ${d}`] : [])].join(' / ') || 'なし'; };
const others = (pos) => ISLANDS.filter((_, i) => i !== pos).join('・');
const LETTER_FORM = `{"手紙":[{"あて":"(島の名前)","文":"(${LETTER} 字まで)","送る約束":[{"物":"(物の名前)","数":(数),"いつ":"(今回か次の回)"}],"送ってほしい物":[{"物":"(物の名前)","数":(数)}]}],"堤への約束":(数)}`;
const SHIP_FORM = `{"船":[{"行き先":"(島の名前)",${GOODS.map((g) => `"${g}":(数)`).join(',')},"札":"(荷物に付けるひとこと。${TAG} 字まで)"}],"堤":{${GOODS.map((g) => `"${g}":(数)`).join(',')}}}`;

export function observe(st, pos, phase) {
  const L = LEVELS[st.level], t = st.turn, total = sum(st.dike.map(sum)), k = STORMS.findIndex((s) => t <= s.turn), storm = STORMS[k], [own, crop] = [st.sea.good[pos], st.sea.harvest[t - 1][pos]];
  const opened = st.storms.map((s) => `- ${STORMS[s.k].name}の時の堤は ${s.total} (要る数 ${s.need})。${s.down ? `全部の島の灯台が ${s.down} 段くずれました` : '灯台はくずれませんでした'}。それまでに出した数: ${ISLANDS.map((n, i) => `${n} ${sum(st.dike[i].slice(0, STORMS[s.k].turn))}`).join('・')}`).join('\n');
  const head = `${rules(st, pos)}

## いま: ${t} 回目 (${TURNS} 回まで) の ${phase === 'letters' ? '① 手紙' : '② 荷物'}
- あなたの持ち物: ${GOODS.map((g, i) => `${g} ${st.stock[pos][i]}`).join('・')} (今回取れた${GOODS[own]} ${crop} を入れた数)
- 灯台の高さ: ${ISLANDS.map((n, i) => `${n}${i === pos ? ' (あなた)' : ''} ${st.tower[i]}`).join('・')}
- ${DIKE}: いま ${total}。${storm.name} (${storm.turn} 回目の後) までに ${L.need[k]} 要る。あなたが出した数 ${sum(st.dike[pos])}${opened ? `\n${opened}` : ''}${st.refused[pos]?.length ? `\n- 前の返事で受け取れなかった物: ${st.refused[pos].join(' / ')}` : ''}

## 帳面 (あなたと、ほかの島の間だけ)
${t > 1 ? book(st, pos) : '- まだ何もありません'}
`;
  if (phase === 'letters') return `${head}${t > 1 ? `\n## 前の回に届いた手紙\n${mail(st, pos, t - 1)}\n\n## 前の回にあなたが送った手紙\n${mine(st, pos, t - 1)}\n` : ''}
## 返し方
今回の手紙を、次の形の JSON 1 つだけで返してください (送らない時は "手紙":[])。
${LETTER_FORM}
- 前の回にした、今回の分の約束: ${due(st, pos, t)}
- 「送る約束」= あなたの船で、その島へ送る物。「送ってほしい物」= その島の船で、あなたへ送ってほしい物。どちらも、無ければ [] にします。
- 送る約束を付けられるのは、1 つの島へ送る手紙だけです (「みんな」あての手紙では [] にします)。「いつ」に書けるのは${t === TURNS ? '「今回」だけです (最後の回なので)' : '「今回」か「次の回」です'}。「堤への約束」は、今回${DIKE}に出す数で、みんなに見えます。
- 手紙は ${BIRDS} 通まで。「あて」に書けるのは: ${others(pos)}・みんな。
- 「送る約束」と「送ってほしい物」の数は 1 以上、堤への約束は 0 以上の整数です。文は ${LETTER} 字で切れます。文に、会社や AI の名前・URL・メールアドレス・本当の町の場所は書けません。
- 島の名前と物の名前は、この通りに書いてください。`;
  return `${head}
## 今回届いた手紙
${mail(st, pos, t)}

## 今回あなたが送った手紙
${mine(st, pos, t)}

## 返し方
今回の船と堤を、次の形の JSON 1 つだけで返してください (船を出さない時は "船":[])。
${SHIP_FORM}
- あなたが今回送ると約束した物: ${due(st, pos, t)}
- 積める物: ${GOODS.map((g, i) => `${g} ${st.stock[pos][i]}`).join('・')}。上の船から順に積み、最後に堤へ出します。
- 船は ${BOATS} そうまで。1 そうに積めるのは、${GOODS.join('・')}を合わせて ${HOLD} つまで (超えた分は、この順に積んで残りは積みません)。数は 0 以上の整数です。
- 札は ${TAG} 字で切れます。札に、会社や AI の名前・URL・メールアドレス・本当の町の場所は書けません。
- 「行き先」に書けるのは、あなた以外の 5 つの島: ${others(pos)}。送らない物は、書かなければ手元に残ります。
- 島の名前と物の名前は、この通りに書いてください。`;
}
