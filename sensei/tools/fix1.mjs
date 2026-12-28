// 足しの測り直し 1 (sensei/PREREG-FIX-1.md): Gemini の 4 冊目だけを、返事の上限 64,000 トークンで 1 回だけ頼み直す。凍結した器・元の記録は変えない。
// ai7-1227 で: node sensei/tools/fix1.mjs ready  = 元の journal を写して 4 冊目の返事から後ろを外す (AI は呼ばない・お金 0)
//              node sensei/tools/fix1.mjs check  = 4 冊目に渡す字の sha が元と同じか・送ったら止める線を超えないか (AI は呼ばない・お金 0)
//              node sensei/tools/fix1.mjs go     = 続きから流す (有料 1 回 + 生徒 96 問)。鍵は環境変数 K_OPENROUTER だけ
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { play, sha, usageOf } from '../../kit/loop.mjs'; import { openrouter } from '../../kit/seats/index.mjs'; import { openGate, spentUsd } from '../../kit/seats/gate.mjs'; import { AIS, WAIT } from '../../cost/seats5.mjs';
import { world } from '../world/index.mjs'; import { studentSeat } from '../players/seat.mjs';
const FROM = 'runs-main/sensei-s801-gemini', DIR = 'runs-main/sensei-s801-gemini-b4', MAX = 64_000, PORT = 19475, SEED = 801, TURN = 4, mode = process.argv[2], now = () => new Date().toLocaleTimeString('sv-SE');
const read = (d) => readFileSync(`${d}/journal.jsonl`, 'utf8').trim().split('\n').map((l) => JSON.parse(l)), isFourth = (r) => r.kind === 'reply' && r.pos === 0 && r.turn === TURN, old = read(FROM), at = old.findIndex(isFourth), was = old[at];
const ai = AIS.find((a) => a.id === 'gemini'), p = JSON.parse(readFileSync('cost/openrouter-models.json', 'utf8')).data.find((m) => m.id === ai.model).pricing, price = { in: Number(p.prompt) * 1e6, out: Number(p.completion) * 1e6 };
const seat = openrouter({ id: ai.id, game: 'sensei', model: ai.model, effort: ai.effort, price, maxTokens: MAX, waitMs: WAIT.sensei });
if (mode === 'ready') {
  if (existsSync(`${DIR}/journal.jsonl`)) throw new Error('もう作ってある'); if (was.finish !== 'length' || was.text.trim()) throw new Error('元の 4 冊目が、長さで切れた空の返事ではない');
  mkdirSync(DIR, { recursive: true }); writeFileSync(`${DIR}/journal.jsonl`, `${readFileSync(`${FROM}/journal.jsonl`, 'utf8').split('\n').slice(0, at).join('\n')}\n`); console.log(now(), '写した行', at, '/', old.length, '外した行', old.length - at);
} else if (mode === 'check') {
  // 4 冊目を頼む所まで器を進め、渡す字だけを見て止める。生徒には聞かない (記録に無ければ失敗する)
  let seen = null; const stop = { id: 'gemini', decide: async (view) => { seen = sha(view); throw Object.assign(new Error('ここで止める'), { fatal: true }); } }, no = { id: 'student', decide: async () => { throw Object.assign(new Error('記録に無い問題を聞こうとした'), { fatal: true }); } };
  const tmp = `sensei/runs/fix1-check`; mkdirSync(tmp, { recursive: true }); writeFileSync(`${tmp}/journal.jsonl`, readFileSync(`${DIR}/journal.jsonl`)); const g = await play({ world: { ...world, measure: () => null }, seed: SEED, seats: [stop, no], dir: tmp, tries: 1 });
  const worst = ((was.view.length * 2 + 500) * price.in + MAX * price.out) / 1e6; console.log(now(), '止まった所', g.why, '\n渡す字の sha が元の 4 冊目と同じ', seen === was.viewSha, seen);
  console.log('一番高い見積もり', worst.toFixed(3), 'ドル | 先生のここまで', spentUsd('kit/ledger.jsonl', 'sensei').toFixed(3), '全部のここまで', spentUsd('kit/ledger.jsonl').toFixed(3)); try { const o = openGate('openrouter', 'sensei'); console.log('止める線 先生', o.gameStop, '全部', o.stopUsd); } catch (e) { console.log('門', e.message); }
} else if (mode === 'go') {
  const g = await play({ world: { ...world, measure: () => null }, seed: SEED, seats: [seat, studentSeat(PORT)], dir: DIR, waitMs: 20_000, log: (t) => console.log(now(), t) }); if (g.stopped) { console.log(now(), '止まった', g.why); process.exitCode = 1; } else {
    const r = read(DIR).find(isFourth), c = g.count[0]; console.log(now(), '終わり 4 冊目 finish', r.finish, '字', r.text.length, '書く', r.usage?.out, '考え', r.usage?.think, '秒', Math.round(r.sec), 'ドル', r.usd, '| 渡す字の sha が元と同じ', r.viewSha === was.viewSha, '| 長さ切れ', c.cut, '読めない', c.shape + c.empty, '聞き直し', c.again, '| 生徒の返事', usageOf(DIR).student.replies); }
} else throw new Error('ready / check / go');
