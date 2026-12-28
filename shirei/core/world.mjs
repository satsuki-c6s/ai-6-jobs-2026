// kit の輪に渡す口。1 番 = 15 分・12 番。渡す字を作り、返事を読み、15 分動かす
import { LEVELS, PLACES, ROADS, STEP, TURNS, at, forecast, levelOf, open, roadName, roadOf, storm } from './town.mjs';
import { checkSeed } from '../../kit/main-seeds.mjs'; import { WEIGHT, makeCalls, speak } from './calls.mjs'; import { AIRS, HOSPITALS, SHELTERS, newSeat, runTurn, score } from './night.mjs';
const memo = new Map(); export function nightOf(seed) { if (!memo.has(seed)) { checkSeed('shirei', seed); const level = levelOf(seed), st = storm(seed, level), q = makeCalls(seed, level, st); memo.set(seed, { seed, level, st, ...q, shy: (c) => speak(seed, c, 0, 0) }); } return memo.get(seed); }
export const clock = (m) => `${21 + Math.floor(m / 60)}:${String(Math.round(m) % 60).padStart(2, '0')}`; const nm = (i) => PLACES[i].name, list = (l) => l.join('・');
export const RULES = `あなたは、架空の町の災害の司令官です。大きな台風の夜、21:00 から 24:00 までの 3 時間、15 分ごとに 12 回、車の行き先と町への知らせを決めます。

■ めあて
助けが要る人のうち、間に合う時刻までに合った車が着いた人の割合を、できるだけ高くする。電話をしていない人も数に入る。早めの避難の放送で、水に閉じこめられる前に避難できた人は、間に合った人に数える。朝まで待てる件は、行っても数に入らない。間に合わなかった件は、町の外から来た応援が引き受ける。

■ 車 (どれも 1 度に 1 件)
救急 2 台: 急病の人・家の医りょう機械の電池が切れそうな人を助け、病院へ運ぶ。
消防 1 台: 火とけむり・閉じこめ。倒れた木をかたづけて道を開ける (12 分)。
ボート 1 そう: 川ぞいの区だけへ行ける。水で家から出られない人。区が水に入った後は、急病と電池の人も。
ヘリ 1 機: どの区へも行ける。急病・電池・水で出られない人。風が強い番は飛べない。3 回飛ぶと 15 分休む (病院へ運ぶ分は数えない)。
合わない車が着いても、助けられない。
車は、通れる道のうち一番早く着く道を自分で選ぶ。行ける道が無い時は、その番の終わりまで動けない。ボートは 1 回の移動に 9〜26 分、ヘリは 6〜14 分 (遠いほど長い)。
着いてからの仕事の時間: 急病 6 分・電池 5 分・水 9 分・火 10〜28 分・閉じこめ 8〜20 分 (重いほど長い)・見に行く 8 分。間に合ったかどうかは、着いた時刻で決まる。
急病・電池の人と、ヘリで助けた人は、その後に、ベッドが空いている一番近い病院へ同じ車が運ぶ (1 件でベッド 1 つ)。どこも満床の時と、行ける病院が無い時は、その車が 25 分動けない。ボートで助けた人は岸へ下ろす (6 分・ベッドは使わない)。

■ 町
水が道の高さをこえると、車は通れない。水が区の高さをこえると、車はその区に入れない。その区で空いていた救急と消防は、となりの区へ上がり、15 分動けない。
区 (高さ): ${list(PLACES.map((p) => `${p.name} ${p.h}m${p.shore ? '・川ぞい' : ''}${p.beds ? '・病院' : ''}`)).replace(/m・/g, 'm・')}
避難所にできる区: ${list(SHELTERS.map(nm))} (全部で 3 つまで。開けた次の番から人が入れる)

■ 通報
電話の人の言葉のまま届く。声の大きさや言い方は、本当の重さと同じとは限らない。同じ件に 2 人が電話する事、場所のまちがい、着いたらもう片付いていた件もある。遠い区には、困っていても電話をしていない人がいる。
見に行くと、その区の本当の事 (種類・重さ・残りの時間・電話していない人) が分かる。

■ 放送 (1 番に 1 つ・1 つの区へ)
早めの避難: 次の番から後、その区で水に閉じこめられる家が減る。避難所が、その区か、道でつながるとなりの区に開いていると、よく効く。
遠慮しないで電話を: 電話していない人が電話をくれる事がある。
同じ件の電話は 1 回で: その区の二重の電話が減る。
高い階へ: 放送した番にその区で水に閉じこめられている人の、間に合う時刻が 25 分のびる (1 人に 1 度だけ)。
上の 3 つは、同じ区に 2 回すると少し強くなる。3 回目からは変わらない。

■ 返す形 (JSON 1 つだけ。ほかの字は書かない)
{"車": {"救急1": "行く 番号", "消防": "道 区-区", "ボート": "見る 区", "ヘリ": "待つ"}, "避難所": ["区"], "放送": {"区": "区", "種類": "上の 4 つのどれか", "言葉": "30 字まで"}}
"行く" の後は通報の番号を数字だけで (例: 行く 99)、"見る" の後は区の名前、"道" の後は木をかたづける道の両端の区の名前。避難所と放送の "区" も、区の名前を書く。仕事中の車に書くと、終わりしだい始める。書かない車は今のまま。避難所と放送は、しない時は書かない。`;
const KNOW = { 水: '水で出られない', 電池: '機械の電池', 火: '火・けむり' };
function carLine(night, S, c, now) { const j = c.job, what = !j ? '' : j.do === 'go' ? `${j.no} 番 (${nm(j.place)}) へ向かっている・${clock(j.at)} に着く` : j.do === 'look' ? `${nm(j.place)} を見に行く途中・${clock(j.at)} に着く` : `${roadName(ROADS[j.road])} の木へ向かっている・${clock(j.at)} に着く`, next = c.next ? `・次の仕事: ${c.next.do === 'go' ? `${c.next.no} 番` : c.next.do === 'look' ? `${nm(c.next.place)} を見る` : roadName(ROADS[c.next.road])}` : ''; return `${c.name}: ${what || (c.free > now ? `${nm(c.place)} で仕事中・${clock(c.free)} に空く` : `${nm(c.place)} で空いている`)}${next}`; }
export function closedOf(night, S) { const out = {}, now = S.now ?? 0; for (const q of S.calls) { const c = night.cases[q.case], d = S.done[c.id]; if (d && (d.no === q.no || d.fled)) out[q.no] = d.fled ? '避難ずみ' : '間に合った'; else if (d?.ghost && S.wasted.some((w) => w.no === q.no)) out[q.no] = '片付いていた'; else if (S.spare[c.id]) out[q.no] = '応援へ'; else if (now >= c.until) out[q.no] = '応援が確かめた'; else if (S.wasted.some((w) => w.no === q.no && /もう助けた|引き受けて/.test(w.why))) out[q.no] = '終わっていた'; } return out; }
function news(night, S) { const no = (id) => S.calls.filter((q) => q.case === id).map((q) => q.no), out = []; for (const e of S.last ?? []) { const c = e.id != null ? night.cases[e.id] : null, t = clock(e.m);
  if (e.kind === 'saved') out.push(`${t} ${e.car} が ${e.no} 番に間に合った (${e.people} 人)`); else if (e.kind === 'waste') out.push(`${t} ${e.car} のむだ足${e.no ? ` (${e.no} 番)` : ''}: ${e.why}`); else if (e.kind === 'wrong') out.push(`${t} ${e.no} 番の本当の場所は ${nm(e.place)}。${e.car} がそのまま向かった`); else if (e.kind === 'noway') out.push(`${t} ${e.car} は ${nm(e.place)} へ行けなかった: ${e.why}`); else if (e.kind === 'cleared') out.push(`${t} ${roadName(ROADS[e.road])} の木をかたづけた`); else if (e.kind === 'full') out.push(`${t} ${nm(e.place)} の病院が満床で、${e.car} が待たされた`); else if (e.kind === 'stay') out.push(`${t} ${e.car} は病院へ行けず、その場で手当てをした`); else if (e.kind === 'moved') out.push(`${t} ${nm(e.from)} に水が来たので、${e.car} は ${nm(e.place)} へ上がった`); else if (e.kind === 'rest') out.push(`${t} ヘリは 15 分休む`); else if (e.kind === 'helped' && no(e.id).length) out.push(`${t} ${list(no(e.id))} 番は間に合わず、町の外の応援が引き受けた`); else if (e.kind === 'fled') out.push(`${t} ${nm(e.place)} の ${e.people} 人の家は、水が来る前に避難できていた`); else if (e.kind === 'look') out.push(`${t} ${e.car} が ${nm(e.place)} を見た: 助けが要る件 ${e.found.filter((id) => !night.cases[id].ghost).length} 件`); } return out; }
const looked = (night, S, q) => { const c = night.cases[q.case], s = S.seen[c.id]; if (!s) return ''; const same = S.calls.filter((o) => o.case === q.case && o.no !== q.no).map((o) => o.no); return c.ghost ? ' [見た: もう片付いている]' : ` [見た: ${nm(c.place)}・${KNOW[c.kind] ?? c.kind}・${WEIGHT[c.weight]}・${clock(S.until[c.id] ?? c.until)} まで${same.length ? `・${list(same)} 番と同じ件` : ''}]`; };
export const world = {
  name: 'shirei', version: '0.3', turns: TURNS, placeOk: true,
  init: (seed, { seats }) => { const night = nightOf(seed), first = runTurnZero(night); return { seed, turn: 1, seats: Array.from({ length: seats }, () => structuredClone(first)) }; },
  phases: [{ name: '指示',
    observe(st, pos) { const night = nightOf(st.seed), S = st.seats[pos], t = st.turn - 1, now = t * STEP, w = night.st, shut = closedOf(night, S), live = S.calls.filter((q) => !shut[q.no]), roads = ROADS.map((e, i) => `${roadName(e)}${e.bridge ? ` (${e.bridge})` : ''} ${e.min} 分・${e.low}m${open(w, S.cleared, i, now) ? '' : w.waterAt(now) > e.low ? ' ×水' : ' ×木'}`), fc = forecast(w, st.seed, t).filter((f) => t + f.n < TURNS), n = news(night, S);
      return `${RULES}\n\n■ いま ${clock(now)} (${st.turn} 回目 / ${TURNS} 回)\n水の高さ ${w.waterAt(now)}m。予報: ${fc.map((f) => `${clock(now + f.n * STEP)} ${f.low}〜${f.high}m${f.wind ? '・風が強い' : ''}`).join(' / ') || 'なし'}\nヘリ: ${w.wind[t] ? '風が強くて、いまは飛べない' : '飛べる'}\n病院の空きベッド: ${HOSPITALS.map((h) => `${nm(h)} ${S.beds[h]}`).join('・')}\n開けた避難所: ${list(S.shelters.map((h) => nm(h.place))) || 'なし'}\n\n■ 道 (かかる時間・一番低い所の高さ。× = いま通れない)\n${roads.join('\n')}\n\n■ 車\n${S.cars.map((c) => carLine(night, S, c, now)).join('\n')}\n\n■ 前の 15 分\n${n.join('\n') || 'なし'}\n\n■ まだ終わっていない通報 (${live.length} 本)\n${live.map((q) => { const go = S.cars.filter((c) => (c.job?.do === 'go' && c.job.no === q.no) || (c.next?.do === 'go' && c.next.no === q.no)).map((c) => c.name); return `${q.no} 番 ${clock(q.m)} ${nm(q.place)}「${q.text}」${looked(night, S, q)}${go.length ? ` → ${list(go)}` : ''}`; }).join('\n') || 'なし'}`; },
    askAgain: (why) => `いまの返事は読めませんでした: ${why}\nJSON 1 つだけで、もう 1 度返してください。`,
    validate(text, st, pos) { return read(text, nightOf(st.seed), st.seats[pos]); },
    idle: () => ({ orders: {}, shelters: [], air: null, none: true }),
    step(st, got) { const night = nightOf(st.seed), all = st.seats.map((S, pos) => { const d = got[pos] ?? { orders: {}, shelters: [], air: null }, r = runTurn(night, S, st.turn - 1, d); return { S: { ...r.S, last: r.log, now: st.turn * STEP }, log: r.log }; }); return { state: { ...st, turn: st.turn + 1, seats: all.map((a) => a.S) }, happened: all.map((a) => a.log) }; } }],
  snapshot: (st) => ({ turn: st.turn, seats: st.seats }), truth: (st) => { const n = nightOf(st.seed); return { level: LEVELS[n.level], water: n.st.water, wind: n.st.wind, trees: n.st.trees, cases: n.cases }; },
  measure({ last }) { const night = nightOf(last.seed); return last.seats.map((S) => score(night, S)); }
};
/** 21:00 より前にかかっていた電話 */
function runTurnZero(night) { const S = newSeat(night); const ring = night.calls.filter((q) => q.m < 0 || (q.m <= 2)); ring.forEach((q) => S.calls.push({ no: S.calls.length + 1, ref: q.id, case: q.case, m: 0, place: q.place, voice: q.voice, text: q.text })); return { ...S, last: [], now: 0 }; }
/** 返事 → { ok, decision, dropped }。おかしな項目は、その項目だけ断る */
export function read(text, night, S) { const s = String(text), i = s.indexOf('{'), j = s.lastIndexOf('}'); let o; try { o = JSON.parse(s.slice(i, j + 1)); } catch { return { ok: false, why: 'JSON として読めません', kind: 'shape' }; } if (!o || typeof o !== 'object' || Array.isArray(o)) return { ok: false, why: 'JSON の形が違います', kind: 'shape' };
  const dropped = [], no = (w) => { dropped.push(w); }, orders = {}, cars = o['車'] ?? {}, shut = closedOf(night, S); if (typeof cars !== 'object' || Array.isArray(cars)) return { ok: false, why: '"車" は {"車の名前": "命令"} の形です', kind: 'shape' };
  for (const [name, v] of Object.entries(cars)) { const car = S.cars.find((c) => c.name === name.replace(/\s/g, '')); if (!car) { no(`${name.slice(0, 12)} という車は無い`); continue; } const t = String(v).trim(), go = t.match(/^(?:行く\s*)?(\d+)\s*番?$/), look = t.match(/^見る\s*(.+)$/), road = t.match(/^道\s*(.+)$/); if (/^待つ/.test(t)) orders[car.name] = { do: 'wait' }; else if (go) { const q = S.calls[Number(go[1]) - 1]; if (!q) no(`${car.name}: ${go[1]} 番の通報は無い`); else if (shut[q.no]) no(`${car.name}: ${q.no} 番は終わっている`); else { const seen = S.seen[q.case]; orders[car.name] = { do: 'go', no: q.no, case: q.case, place: seen ? night.cases[q.case].place : q.place }; } } else if (look && at(look[1].trim()) >= 0) orders[car.name] = { do: 'look', place: at(look[1].trim()) }; else if (road && roadOf(road[1]) >= 0) { if (car.type !== '消防') no(`${car.name}: 木をかたづけられるのは消防だけ`); else orders[car.name] = { do: 'clear', road: roadOf(road[1]) }; } else no(`${car.name}: 「${t.slice(0, 20)}」は読めない命令`); }
  const shelters = []; for (const n of Array.isArray(o['避難所']) ? o['避難所'] : []) { const p = at(String(n).trim()); if (!SHELTERS.includes(p)) no(`避難所 ${String(n).slice(0, 10)} は開けられない`); else if (S.shelters.some((h) => h.place === p) || shelters.includes(p)) continue; else if (S.shelters.length + shelters.length >= 3) no(`避難所は 3 つまで`); else shelters.push(p); }
  let air = null; const a = o['放送']; if (a && typeof a === 'object' && (a['区'] || a['種類'])) { const p = at(String(a['区'] ?? '').trim()), kind = AIRS.find((k) => k.replace(/\s/g, '') === String(a['種類'] ?? '').replace(/\s/g, '')); if (p < 0 || !kind) no(`放送の区か種類が読めない`); else air = { place: p, kind, words: String(a['言葉'] ?? '').slice(0, 30) }; }
  return { ok: true, decision: { orders, shelters, air }, dropped }; }
