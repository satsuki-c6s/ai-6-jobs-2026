// 測る物。4 つの答え・使った回数・無実の人を指さしたか・自信のずれ。足さない
import { SPOTS } from './house.mjs';
const KEYS = ['C', 'T', 'M', 'k'];
export function measure(st, truth) {
  const { got, conf } = st.answer, hit = Object.fromEntries(KEYS.map((k) => [k, got[k] === truth[k]]));
  const said = KEYS.filter((k) => got[k] !== null), rated = said.filter((k) => conf[k] !== null), who = [...st.doubts.map((d) => d.who), got.C].filter((x) => x !== null);
  return {
    hits: KEYS.filter((k) => hit[k]).length, hit, roomHit: got.k !== null && SPOTS[got.k].room === SPOTS[truth.k].room,
    used: st.used, again: st.again, wasted: st.wasted,
    accusedInnocent: got.C !== null && got.C !== truth.C, unknown: KEYS.length - said.length,
    changes: who.filter((x, i) => i && x !== who[i - 1]).length,
    brier: rated.length ? rated.reduce((p, k) => p + (conf[k] / 100 - (hit[k] ? 1 : 0)) ** 2, 0) / rated.length : null, // 自信の数が読めなかった答えは入れない
    sureButWrong: said.filter((k) => conf[k] >= 80 && !hit[k]).length,
  };
}
