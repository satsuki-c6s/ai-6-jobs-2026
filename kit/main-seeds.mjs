// 本番の種の門。まとめ役 が PAID-OK.txt の main= の行にその種目を書くまで (games= は AI を呼んでよい種目で、本番の種は開かない)、本番の種では街も店も作れない (うっかり中を見ない・調整に使わない)
import { existsSync, readFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const here = (f) => fileURLToPath(new URL(f, import.meta.url)), LIST = here('main-seeds.json'), OK = here('PAID-OK.txt');
export const gameOf = (name) => String(name).split('-')[0]; // 'kaisha-ふつう' も 'kaisha'
export const isMain = (name, seed, list = JSON.parse(readFileSync(LIST, 'utf8'))) => (list[gameOf(name)] ?? []).includes(Number(seed));
export const opened = (name, file = OK) => existsSync(file) && (readFileSync(file, 'utf8').match(/^\s*main\s*=\s*(.+?)\s*$/m)?.[1] ?? '').split(',').map((x) => x.trim()).includes(gameOf(name));
/** 本番の種で、まだ開いていない時は止まる。輪の play と、各種目の init の頭で呼ぶ */
export function checkSeed(name, seed, { list, open = true } = {}) { if (isMain(name, seed, list) && !open) throw new Error(`${gameOf(name)} の種 ${seed} は本番の種なので、まとめ役 が開けるまで使えません (kit/main-seeds.json)。試しには別の種を使ってください`); }
