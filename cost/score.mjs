// 記録 (journal.jsonl) だけから点を計算し直す。AI は呼ばない (足りない返事があれば止まる)
// node cost/score.mjs <mayor|kaisha|shirei|tantei|torihiki|hashi|sensei> <種> <記録のフォルダ> <出すフォルダ>   本番の記録は まとめ役 の合図 (kit/SCORE-OK.txt) まで開かない
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { play } from '../kit/loop.mjs';
import { town } from '../mayor/town/index.mjs';
import { world as night } from '../shirei/core/world.mjs';
import { makeWorld as caseOf } from '../tantei/world/index.mjs';
import { makeWorld as seaOf } from '../torihiki/world/index.mjs';
import { world as bridge } from '../hashi/core/world.mjs';
import { world as school } from '../sensei/world/index.mjs';
import { shops } from '../kaisha/shop/index.mjs';
const [game, seed, from, to] = process.argv.slice(2), world = { mayor: town, kaisha: shops, shirei: night, tantei: caseOf({ 1003: 'normal', 1011: 'hard' }[seed] ?? 'easy'), torihiki: seaOf('normal'), hashi: bridge, sensei: school }[game];
if (!world || !to) throw new Error('使い方: node cost/score.mjs <mayor|kaisha|shirei|tantei|torihiki|hashi|sensei> <種> <記録> <出す所>');
if (/runs-main/.test(from) && !existsSync(new URL('../kit/SCORE-OK.txt', import.meta.url))) throw new Error('本番の点は、まとめ役 の合図まで計算しない');
if (existsSync(to)) throw new Error('出す所がもうある');
const ids = JSON.parse(readFileSync(`${from}/game.json`, 'utf8')).seats; mkdirSync(to, { recursive: true }); copyFileSync(`${from}/journal.jsonl`, `${to}/journal.jsonl`);
const seats = ids.map((id) => ({ id, decide: async () => { throw Object.assign(new Error('記録に無い返事'), { fatal: true }); } }));
const g = await play({ world, seed: Number(seed), seats, dir: to, waitMs: 1000, log: () => {} }); if (g.stopped) throw new Error(g.why);
console.log(game, seed, '計算し直した', g.turns.length, '回');
