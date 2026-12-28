// 共通の輪 (kit/loop.mjs) に載せる形。難しさは 易しい・ふつう・難しい
import { checkSeed } from '../../kit/main-seeds.mjs'; import { TURNS, VERSION } from './numbers.mjs'; import { init, over, snapshot } from './start.mjs'; import { observe } from './observe.mjs'; import { idle, validate } from './orders.mjs'; import { step } from './step.mjs'; import { measure } from './measure.mjs';
export const street = (level = 'ふつう') => ({ name: `kaisha-${level}`, version: VERSION, turns: TURNS, init: (seed, { seats } = {}) => { checkSeed('kaisha', seed); return init(seed, { level, seats }); }, snapshot, needs: (s, i) => s.shops[i].open, over, measure,
  phases: [{ name: '月', observe, validate, idle, step }] });
export const shops = street();
