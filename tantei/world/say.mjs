// 探偵に渡す字。証拠の行は決まった型だけで書く (うその話も本当の話も同じ型)。parseEvidence は、同じ字から証拠の形へ戻す
import { TIMES, PEOPLE, TRACES, ROOMS, SPOTS, TOOLS, BOX, CLOCK_ROOM, MAX_ACTIONS, PER_TURN, TURNS, spotsIn } from './house.mjs';

const roomLine = (r) => `${ROOMS[r]} (${r === CLOCK_ROOM ? BOX : [spotsIn(r).map((s) => s.name).join('・'), ...TOOLS.filter((t) => t.room === r).map((t) => `道具: ${t.name}`)].join(' / ')})`;
export const RULES = `# 人形の屋敷と、消えた時計
あなたは、この屋敷に呼ばれた探偵です。屋敷の主人の時計が、箱から消えました。無くなった時計を探す仕事です。けがをした人はいません。
だれが・いつ・どうやって箱から出し・どの入れ物にかくしたかを当ててください。少ない回数で当てるほど、よい探偵です。

## 屋敷 (3 階建て・9 部屋)
3 階: ${[0, 1, 2].map(roomLine).join('、')}
2 階: ${[3, 4, 5].map(roomLine).join('、')}
1 階: ${[6, 7, 8].map(roomLine).join('、')}
どの部屋からどの部屋へも、30 分あれば行けます。

## 住人 6 人と、落とし物
${PEOPLE.map((p, i) => `${p} = ${TRACES[i]}`).join('、')}。人が入った部屋には、その人の落とし物が必ず残ります。いつ落ちた物かは分かりません。

## その夜の事
- ${TIMES[0]}から${TIMES[5]}まで、30 分ごとに 6 つの時があります。どの人も、1 つの時には 1 つの部屋にいました。11 時に、箱が空だと分かりました。
- 時計をかくした人は 1 人です。その人は、(1) 道具のある部屋へ先に行き、(2) ${TIMES[1]}から${TIMES[4]}のどれかに、時計の間に 1 人だけでいて、その道具で時計を出し、(3) そのすぐ次の時に、1 人だけでいた別の部屋の入れ物にかくしました。(1) は (2) より前の時です。
- 出し方は 4 つのどれかです。${TOOLS.filter((t) => t.lid).map((t) => t.how).join('。')}。この 2 つは、箱のふたが動きます。${TOOLS.filter((t) => !t.lid).map((t) => t.how).join('。')}。この 2 つは、ふたが動きません。
- 使った道具と、かくした入れ物には、さわった跡が必ずあります。関係なくさわられた道具や入れ物もあります。

## 話の決まり
- 時計をかくした人は、(2) と (3) の 2 つの時だけ、作り話をします。時計の間ではなく、本当とは違う部屋に「1 人でいた」と言います。ほかの時は本当を言います。
- ほかの 1 人は思い違いをしています。となり合う 2 つの時の話が、そっくり入れかわっています。その 2 つの時は、本当は別の部屋にいました。ほかの時は本当です。
- 時計とは関係のない秘密があって、続いた 2 つの時を「言いたくない」と言う人が、0 人から 2 人います。この人は、時計をかくした人でも、思い違いの人でもありません。
- 残りの人の話は、全部正しいです。
- 話をする人は、同じ部屋にいた人の名前を必ず全員言います。時計の間にいた人は、「時計はあった」「時計は無かった」「時計は見ていない」のどれかを言います。見ていない人がいても、おかしくありません。

## 調べ方 (1 回の番に ${PER_TURN} つまで。全部で ${MAX_ACTIONS} 回まで。番は ${TURNS} 回)
- 聞く: 住人 1 人に、6 つの時の話を聞く。
- 部屋: 部屋を 1 つ調べる。落とし物と、入れ物にさわった跡が分かる。時計の間は、掃除されていて落とし物が分からない事がある。
- 物: 「${BOX}」を調べると、ふたが動いたかが分かる。道具を調べると、その夜にさわられたかが分かる。入れ物を開けると、時計があるかが分かる。
- 突き合わせ: 2 人の話を並べて、食い違う時を見る。2 人とも、もう話を聞いた後でないと、何も分からない (1 回に数える)。食い違う時が、思い違いをしている 2 つの時に当たれば、思い違いの人はその場で言い直す。時計をかくした人は言い直さない。
- 同じ事をもう 1 度調べても、同じ事しか分からず、1 回に数えます。
- 分かったと思ったら、いつ答えてもかまいません。答えは 1 度だけです。`;

const entryText = (e, s) => (e.silent ? `${TIMES[s]} 言いたくない` : `${TIMES[s]} ${ROOMS[e.room]} (${e.with.length ? `${e.with.map((q) => PEOPLE[q]).join('・')}といっしょ` : '1 人'}${e.clock ? `・時計は${e.clock}` : ''})`);
const touch = (t) => (t ? 'さわった跡あり' : 'さわった跡なし');
export function evidenceText(e) {
  if (e.kind === 'ask') return `${PEOPLE[e.p]}の話: ${e.account.map(entryText).join(' / ')}`;
  if (e.kind === 'room') {
    const v = e.visitors === null ? '掃除されていて、落とし物は分からない' : e.visitors.length ? `落とし物は ${e.visitors.map((p) => `${TRACES[p]} (${PEOPLE[p]})`).join('・')}` : '落とし物は無い';
    return `${ROOMS[e.r]}を調べた: ${v}。${spotsIn(e.r).map((k, i) => `${k.name} = ${touch(e.touched[i])}`).join('・')}`;
  }
  if (e.kind === 'box') return `${BOX}を調べた: ふたは${e.lid ? '動いている' : '動いていない'}`;
  if (e.kind === 'tool') return `${TOOLS[e.m].name}を調べた: ${touch(e.touched)}`;
  if (e.kind === 'spot') return `${SPOTS[e.k].name}を開けた: ${e.clock ? '時計があった' : '空だった'}`;
  const pair = `${PEOPLE[e.p]}と${PEOPLE[e.q]}の話を突き合わせた: `, t = (l) => l.map((s) => TIMES[s]).join('と');
  if (!e.ok) return `${pair}まだ話を聞いていない人がいて、何も分からなかった`;
  if (!e.conflicts.length) return `${pair}食い違いは無い`;
  if (!e.fixed) return `${pair}${t(e.conflicts)}が食い違う。2 人とも言い直さなかった`;
  return `${pair}${t(e.conflicts)}が食い違う。${PEOPLE[e.fixed.p]}が「${TIMES[e.fixed.s]}と${TIMES[e.fixed.s + 1]}の話を取り違えていた」と言い直した。${e.left.length ? `言い直した後も、${t(e.left)}は食い違う` : '言い直した後は、食い違いは無い'}`;
}
const no = (list, name) => { const i = list.indexOf(name); if (i < 0) throw new Error(`読めない名前: ${name}`); return i; };
const names = (list) => list.map((x) => x.name);
const times = (t) => t.split('と').map((x) => no(TIMES, x));
/** 決まった動きの探偵が、AI と同じ字だけを読むための読み戻し */
export function parseEvidence(line) {
  let m;
  if ((m = line.match(/^(.+?)の話: (.+)$/))) return { kind: 'ask', p: no(PEOPLE, m[1]), account: m[2].split(' / ').map((x) => {
    const [, , rest] = x.match(/^(\S+) (.+)$/); if (rest === '言いたくない') return { silent: true };
    const [, room, inside] = rest.match(/^(\S+) \((.+)\)$/), [who, clock] = inside.split('・時計は');
    return { room: no(ROOMS, room), with: who === '1 人' ? [] : who.replace('といっしょ', '').split('・').map((q) => no(PEOPLE, q)), clock: clock ?? null };
  }) };
  if ((m = line.match(/^(.+?)と(.+?)の話を突き合わせた: (.+)$/))) {
    const [p, q] = [no(PEOPLE, m[1]), no(PEOPLE, m[2])], rest = m[3];
    if (rest.startsWith('まだ')) return { kind: 'pair', p, q, ok: false, conflicts: [], fixed: null, left: [] };
    const hit = rest.match(/^(\S+?)が食い違う/), fix = rest.match(/。(\S+?)が「(\S+?)と(\S+?)の話を取り違えていた/), left = rest.match(/言い直した後も、(\S+?)は食い違う/);
    const conflicts = hit ? times(hit[1]) : [];
    return { kind: 'pair', p, q, ok: true, conflicts, fixed: fix ? { p: no(PEOPLE, fix[1]), s: no(TIMES, fix[2]) } : null, left: fix ? (left ? times(left[1]) : []) : conflicts };
  }
  if ((m = line.match(/^(.+?)を開けた: (.+)$/))) return { kind: 'spot', k: no(names(SPOTS), m[1]), clock: m[2] === '時計があった' };
  if ((m = line.match(/^(.+?)を調べた: (.+)$/))) {
    if (m[1] === BOX) return { kind: 'box', lid: m[2] === 'ふたは動いている' };
    if (names(TOOLS).includes(m[1])) return { kind: 'tool', m: no(names(TOOLS), m[1]), touched: m[2] === 'さわった跡あり' };
    const r = no(ROOMS, m[1]), [seen, marks] = m[2].split('。');
    return { kind: 'room', r, visitors: seen.startsWith('掃除') ? null : [...seen.matchAll(/\((.+?)\)/g)].map((x) => no(PEOPLE, x[1])), touched: marks ? marks.split('・').map((x) => x.endsWith('さわった跡あり')) : [] };
  }
  throw new Error(`読めない証拠: ${line}`);
}
