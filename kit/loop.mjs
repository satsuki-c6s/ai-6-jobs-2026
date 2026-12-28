// 共通の輪。1 回の番に「段」を何個でも持てる。返事が 1 つ来るたびに journal.jsonl へ足して書き、途中から続けられる。使い方は API.md
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'; import { createHash } from 'node:crypto'; import { join } from 'node:path'; import { guard } from './guard.mjs'; import { checkSeed } from './main-seeds.mjs';
export const sha = (t) => createHash('sha256').update(t).digest('hex');
const SAY = (why) => `前の返事は形が違いました: ${why}。決まった形の JSON 1 つだけで、もう 1 度答えてください。`, sleep = (ms) => new Promise((z) => setTimeout(z, ms));
export class KitStop extends Error {} // 器の都合で止めた。journal は残っているので、同じ命令で続きから始められる
function readJournal(file) { // 書いている途中で落ちた最後の 1 行だけは捨てる
  if (!existsSync(file)) return []; const lines = readFileSync(file, 'utf8').split('\n'); const out = [];
  lines.forEach((l, i) => { if (!l) return; try { out.push(JSON.parse(l)); } catch { if (i < lines.length - 1) throw new Error(`journal の ${i + 1} 行目がこわれている`); } });
  if (lines.at(-1) !== '') writeFileSync(file, out.map((o) => JSON.stringify(o)).join('\n') + (out.length ? '\n' : ''));
  return out; }
export async function play({ world, seed, seats, dir, tries = 4, waitMs = 5000, log = () => {} }) { checkSeed(world.name, seed);
  const file = dir && join(dir, 'journal.jsonl'), put = (o) => { if (file) appendFileSync(file, `${JSON.stringify(o)}\n`); }; if (dir) mkdirSync(dir, { recursive: true });
  const old = file ? readJournal(file) : [], head = { kind: 'start', world: world.name, version: world.version, seed, seats: seats.map((s) => s.id) };
  if (old.length) { const { at, ...was } = old[0]; if (JSON.stringify(was) !== JSON.stringify(head)) throw new Error('続きから始められない: 前と、器の版・種・席が違う'); } else put({ ...head, at: new Date().toISOString() });
  const kept = new Map(old.filter((o) => o.kind === 'reply').map((o) => [`${o.turn}|${o.phase}|${o.pos}|${o.asked}`, o])), count = seats.map(() => ({ replies: 0, again: 0, idle: 0, shape: 0, refused: 0, empty: 0, cut: 0 }));
  async function call(turn, phase, pos, asked, view) { // 1 つの返事をもらう。器の都合の失敗は、同じ字でやり直す
    const key = `${turn}|${phase.name}|${pos}|${asked}`, had = kept.get(key); if (had) { if (had.viewSha !== sha(view)) throw new Error(`続きから始められない: 渡す字が前と違う (${key})`); return had; }
    for (let n = 1; ; n++) { const t0 = Date.now(), at = new Date().toISOString();
      try { const r = await seats[pos].decide(view, { turn, phase: phase.name, pos, asked, seed, placeOk: world.placeOk }), o = typeof r === 'string' ? { text: r } : r;
        const row = { kind: 'reply', turn, phase: phase.name, pos, seat: seats[pos].id, asked, view, viewSha: sha(view), text: String(o.text ?? ''), finish: o.finish ?? null, usage: o.usage ?? null, usd: o.usd ?? null, sec: (Date.now() - t0) / 1000, at }; put(row); return row; }
      catch (e) { const why = String(e?.message ?? e).slice(0, 300); put({ kind: 'kit-fail', turn, phase: phase.name, pos, seat: seats[pos].id, asked, n, why, sec: (Date.now() - t0) / 1000, at }); log(`器の都合 ${key} ${n} 回目: ${why}`); if (e?.fatal || n >= tries) throw new KitStop(`${seats[pos].id}: ${why}`); await sleep(waitMs * n); } } }
  async function ask(state, turn, phase, pos) { const view = phase.observe(state, pos); if (view === null) return null; // null = この席は、この段では答えない
    const faults = []; for (const asked of ['first', 'again']) { const why = faults.at(-1)?.why, row = await call(turn, phase, pos, asked, asked === 'first' ? view : `${view}\n\n${(phase.askAgain ?? SAY)(why)}`);
      count[pos].replies++; if (asked === 'again') count[pos].again++;
      const kind = row.finish === 'refusal' ? 'refused' : !row.text.trim() ? (row.finish === 'length' ? 'cut' : row.finish === 'late' ? 'late' : 'empty') : null, dirty = kind ? [] : guard(row.text, { placeOk: world.placeOk }), c = kind ? { ok: false, why: { refused: '答えがもらえなかった', empty: '返事が空だった', cut: '長すぎて、答えの前に切れた', late: '待つ上限までに返事が来なかった' }[kind] } : dirty.length ? { ok: false, why: 'メール・URL・フォルダ・住所のような字は使えない' } : phase.validate(row.text, state, pos); // 次の渡す字や画面に出る前に、ここで止める
      if (c.ok) { const dropped = c.dropped ?? []; if (dropped.length) count[pos].dropped = (count[pos].dropped ?? 0) + dropped.length; return { decision: c.decision, faults, idle: false, ...(dropped.length ? { dropped } : {}) }; } const fault = kind ?? (row.finish === 'length' ? 'cut' : 'shape'); count[pos][fault] = (count[pos][fault] ?? 0) + 1; faults.push({ fault, why: c.why }); if (fault === 'cut' || fault === 'late') break; /* 長さ切れと、返事なしは聞き直さない (どの AI も同じ) */ }
    count[pos].idle++; return { decision: phase.idle(state, pos), faults, idle: true }; }
  let state = world.init(seed, { seats: seats.length }); const first = world.snapshot(state), turns = [], ended = seats.map(() => null); let over = false;
  const live = (pos, turn, phase) => { if (!ended[pos] && world.needs && !world.needs(state, pos)) ended[pos] = { turn, phase: phase.name }; return !ended[pos]; }; // 1 度終わった席には、もう聞かない
  try { for (let turn = 1; turn <= world.turns && !over && !(world.done?.(state)); turn++) { const phases = [];
      for (const phase of world.phases) { const on = seats.map((_, pos) => live(pos, turn, phase)); if (world.over?.(state) || !on.some(Boolean)) { over = true; break; }
        const got = await Promise.allSettled(seats.map((_, pos) => (on[pos] ? ask(state, turn, phase, pos) : null))), bad = got.find((g) => g.status === 'rejected'); if (bad) throw bad.reason; // ほかの席の返事は journal に残してから止まる
        const asked = got.map((g) => g.value), next = phase.step(state, asked.map((a) => a?.decision ?? null), asked.map((a) => a?.dropped ?? [])); state = next.state; phases.push({ name: phase.name, asked, happened: next.happened, after: world.snapshot(state) }); }
      if (phases.length) turns.push({ turn, phases }); log(`${turn}/${world.turns}`); } }
  catch (e) { if (e instanceof KitStop) return { stopped: true, why: e.message, turn: turns.length + 1 }; throw e; }
  const game = { world: world.name, version: world.version, seed, seats: seats.map((s) => s.id), first, turns, count, ...(world.needs ? { ended } : {}), ...(world.truth ? { truth: world.truth(state) } : {}), measure: world.measure({ first, turns, last: state, ended }) };
  if (dir) { writeFileSync(join(dir, 'game.json.part'), JSON.stringify(game)); renameSync(join(dir, 'game.json.part'), join(dir, 'game.json')); } return game; }
export function usageOf(dir) { // 渡した字・返った字・使った量・器の都合の失敗を、journal から数える (時間やお金は game.json に入れない)
  const j = readJournal(join(dir, 'journal.jsonl')), by = {}; for (const o of j) { if (!['reply', 'kit-fail'].includes(o.kind)) continue; const b = (by[o.seat] ??= { replies: 0, kitFail: 0, viewChars: 0, textChars: 0, in: 0, out: 0, think: 0, usd: 0, sec: 0 }); if (o.kind === 'kit-fail') { b.kitFail++; continue; } b.replies++; b.viewChars += o.view.length; b.textChars += o.text.length; b.sec += o.sec; b.usd += o.usd ?? 0; for (const k of ['in', 'out', 'think']) b[k] += o.usage?.[k] ?? 0; } return by; }
export const rotate = (list, n) => list.map((_, i) => list[(i + n) % list.length]); // 席の入れ替え (回ごとに n を変える)
