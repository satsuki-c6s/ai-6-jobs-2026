// game.json だけを読み、いつ・何が動くかの表を作る (計算し直さない)
import { TIMES, SPOTS, TOOLS, PEOPLE, ROOMS, CLOCK_ROOM } from '../world/house.mjs';
export const OPEN = 2.4, GIVEN = 2.8, TURN = 5.2, ACT = 2.3, TURNS = 6, TELL = 3.4, SLOT = 1.75, TOKENS = 0.55;
const roomOfAct = (a) => (a.kind === 'room' ? a.r : a.kind === 'box' || a.kind === 'pair' ? CLOCK_ROOM : a.kind === 'tool' ? TOOLS[a.m].room : a.kind === 'spot' ? SPOTS[a.k].room : null);
export function makeScript(game) {
  const start = OPEN, hasGiven = game.first.evidence > 0, t0 = start + (hasGiven ? GIVEN : 0), tell = t0 + TURNS * TURN, show = tell + TELL, end = show + SLOT * 6 + 0.9, seconds = end + TOKENS * 4 + 3.2;
  const acts = [], doubts = [{ t: 0, who: null, sure: 0 }], says = []; let answer = null, answeredAt = tell;
  const given = game.first.given ?? [];
  given.forEach((f) => acts.push({ ...f, t: start + 0.15, d: GIVEN - 0.3, given: true, room: roomOfAct(f.act) }));
  for (const { turn, phases } of game.turns) {
    const h = phases[0].happened, t = t0 + (turn - 1) * TURN;
    if (h.answer) { answer = h.answer; answeredAt = Math.min(tell, t + 0.2); doubts.push({ t: answeredAt, who: h.answer.got.C, sure: h.answer.conf.C ?? 0 }); if (h.answer.say) says.push({ t: answeredAt, text: h.answer.say }); continue; }
    (h.found ?? []).forEach((f, i) => acts.push({ ...f, t: t + i * ACT, d: ACT - 0.1, room: roomOfAct(f.act) }));
    doubts.push({ t: t + 2 * ACT, who: h.who ?? null, sure: h.sure ?? 0 }); if (h.say) says.push({ t: t + 0.1, text: h.say });
  }
  return { acts: acts.sort((a, b) => a.t - b.t), doubts, says, answer, answeredAt, tell, show, end, seconds, slotAt: (s) => show + 0.5 + s * SLOT, truth: game.measure.truth, hit: game.measure.hit, t0, start };
}
/** その時に見せる数 (左上の名札の横) */
export function labelAt(sc, t) {
  const done = sc.acts.filter((a) => !a.given && a.t <= t).length;
  if (t >= sc.show) { const s = Math.min(5, Math.max(0, Math.floor((t - sc.show - 0.5) / SLOT))); return t < sc.end ? { when: '本当の夜', what: TIMES[s] } : { when: '当たり', what: `${['C', 'T', 'M', 'k'].filter((k, n) => sc.hit[k] && t >= sc.end + 0.8 + n * TOKENS).length} / 4` }; }
  const now = sc.doubts.filter((d) => d.t <= t).at(-1), who = now?.who == null ? 'まだ' : PEOPLE[now.who];
  if (t >= sc.answeredAt) return { when: `答えた (${done} 回)`, what: now?.who == null ? '分からない' : `犯人は ${who}` };
  return t < sc.t0 ? { when: t < sc.start ? '時計が消えた' : '先に分かっている事', what: '' } : { when: `${done} / 12 回`, what: `疑い: ${who}` };
}
/** 大きく見せる時の、横の板に貼る短い字 (1 行 9 字まで)。人は色の丸で、分かった事は印で */
export function noteOf(ev, hue) {
  if (ev.kind === 'ask') return { text: `${PEOPLE[ev.p]}の話`, dots: [hue[ev.p]] };
  if (ev.kind === 'room') return ev.visitors === null ? { text: `${ROOMS[ev.r]} 掃除` } : { text: ROOMS[ev.r], dots: ev.visitors.map((p) => hue[p]) };
  if (ev.kind === 'box') return { text: ev.lid ? 'ふたが動いた' : 'ふたは動かず' };
  if (ev.kind === 'tool') return { text: `${TOOLS[ev.m].name}の跡`, mark: ev.touched ? '○' : '×' };
  if (ev.kind === 'spot') return { text: SPOTS[ev.k].name, mark: ev.clock ? '○' : '×' };
  return { text: '話を比べた', dots: [hue[ev.p], hue[ev.q]], mark: !ev.ok ? '' : ev.conflicts.length ? '×' : '○' };
}
