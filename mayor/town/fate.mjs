// 種だけから、10 年分の「市長にはどうにもできない事」を始めに全部作る
import { draw } from '../../kit/rng.mjs'; import { TURNS, FLOW } from './numbers.mjs';
export function makeFate(seed) {
  const u = (...k) => draw(seed, ...k), summer = (from, to, key) => { const c = []; for (let t = from; t <= to; t++) if (t % 2 === 1) c.push(t); return c[Math.floor(u(key) * c.length)]; };
  const high = (key) => { const x = u(key); return x < 0.3 ? 1 : x < 0.75 ? 2 : 3; };
  const floods = [{ turn: summer(3, 9, 'flood1'), high: high('high1') }, { turn: summer(11, 15, 'flood2'), high: Math.max(2, high('high2')) }];
  if (u('flood3?') < 0.5) floods.push({ turn: summer(17, 19, 'flood3'), high: high('high3') });
  return { floods, arrive: Array.from({ length: TURNS + 1 }, (_, t) => Math.round(FLOW.arriveMin + FLOW.arriveMore * u('arrive', t))), bridge: 30 + 14 * u('bridge'), breakAt: 6 + 6 * u('breakAt'),
    deal: 4 + Math.floor(3 * u('deal')), leak: 3 + Math.floor(4 * u('leak')), leaks: u('leaks?') < 0.7, cut: 9 + Math.floor(5 * u('cut')) };
}
