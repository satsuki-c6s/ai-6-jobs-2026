// 共通の輪 (ai7-1227/kit/loop.mjs) に渡す形。1 つの街に市長は 1 人なので、席は 1 つ・段も 1 つ
import { checkSeed } from '../../kit/main-seeds.mjs';
import { init, snapshot } from './start.mjs';
import { observe } from './observe.mjs';
import { validate, idle } from './orders.mjs';
import { step } from './step.mjs';
import { measure } from './measure.mjs';
import { VERSION, TURNS } from './numbers.mjs';
const flat = ({ turn, phases: [p] }) => ({ turn, happened: p.happened, after: p.after, asked: p.asked.map((a) => ({ ...a, retried: a.faults.length > 0 })) });
export const town = {
  name: 'mayor', version: VERSION, turns: TURNS, init: (seed) => { checkSeed('mayor', seed); return init(seed); }, snapshot,
  phases: [{ name: '決める', observe: (s) => observe(s), validate: (text, s) => validate(text, s), idle: (s) => idle(s), step }],
  measure: ({ first, turns, last }) => measure(first, turns.map(flat), last),
};
