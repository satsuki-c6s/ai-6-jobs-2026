// 種と名前から 0〜1 の数を引く。順番に引く 1 本の列ではないので、市長の行動で災害がずれない
export function draw(seed, ...keys) {
  let h = 2166136261 >>> 0;
  for (const c of [seed, ...keys].join('|')) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; }
  h ^= h >>> 16; h = Math.imul(h, 2246822507) >>> 0; h ^= h >>> 13; h = Math.imul(h, 3266489909) >>> 0; h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
export const pick = (list, u) => list[Math.min(list.length - 1, Math.floor(u * list.length))];
