// 外へ送る字に、PC・人・場所・IP・フォルダの字が無いかを見る。当たったら、当たった種類の名前だけを返す (中身は書かない)
// 人狼の回の guard.mjs が元。変えた所: 3 桁の数だけの字は当たりにしない (家賃や重さの数と区別できないため)。PC と 3 桁の数の形は当たりにする
import os from 'node:os';
const words = [os.userInfo().username, os.hostname(), process.env.USERDOMAIN, ...(process.env.GUARD_WORDS || '').split(',')];
const names = words.filter((x) => x && x.trim().length >= 3).map((x) => x.trim().toLowerCase());
const RULES = {
  ip: /\b\d{1,3}(\.\d{1,3}){3}\b/,
  path: /[A-Za-z]:[\\/]|\/Users\/|\/home\/|\\\\/,
  mail: /[\w.+-]+@[\w-]+\.\w+/,
  pc: /\b(pc|mac|ubuntu)[\s-]?\d{3}\b/i,
  key: /sk-[A-Za-z0-9_-]{10,}|AQ\.[0-9A-Za-z_-]{20,}|AIza[0-9A-Za-z_-]{10,}/,
  url: /https?:\/\//i,
  place: /住所|丁目|番地/,
};
/** placeOk = 町の住所の字 (丁目・番地・住所) が普通に出る種目 (先生・司令官) だけ true。ほかの決まりは外せない */
export function guard(text, { placeOk = false } = {}) {
  const t = String(text), low = t.toLowerCase();
  const hit = Object.entries(RULES).filter(([k, r]) => !(placeOk && k === 'place') && r.test(t)).map(([k]) => k);
  return names.some((n) => low.includes(n)) ? [...hit, 'name'] : hit;
}
