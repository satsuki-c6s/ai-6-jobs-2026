// 材料。強さは骨組み 1 枚分 (kN・m)、値段は 2 枚分 (万円)。作り物の町の数
export const G = 9.81;
const row = (list, f) => list.map(f), PI2 = Math.PI ** 2;
export const MATS = {
  木: { E: 9e6, maxLen: 7, price: [0.4, 0.75, 1.3, 2.3, 4.0], sec: row([0.10, 0.14, 0.18, 0.23, 0.29], (s) => ({ size: s, A: s * s, I: s ** 4 / 12, pull: s * s * 6000, push: s * s * 10000, w: s * s * 600 * G / 1000 })) },
  鉄: { E: 205e6, maxLen: 12, price: [1.1, 1.9, 3.0, 5.0, 8.4], sec: row([0.08, 0.11, 0.14, 0.18, 0.23], (s) => { const A = 0.12 * s * s; return { size: s, A, I: 0.155 * A * s * s, pull: A * 235000, push: A * 235000, w: A * 7850 * G / 1000 }; }) },
  綱: { E: 160e6, maxLen: 40, price: [0.35, 0.7, 1.3, 2.4, 4.2], sec: row([0.012, 0.018, 0.025, 0.034, 0.045], (d) => { const A = 0.6 * Math.PI / 4 * d * d; return { size: d, A, I: 0, pull: A * 900000, push: 0, w: A * 7850 * G / 1000 }; }) },
};
// 床は、車輪をつなぎ目へ渡す板。骨組みの一部には数えない。bend = 折れる曲げ (kN・m・1 枚分)
export const DECKS = {
  木: { price: [1.0, 1.5, 2.2, 3.2, 4.6], sec: row([0.08, 0.11, 0.14, 0.18, 0.23], (h) => ({ size: h, bend: 1.5 * h * h / 6 * 10000, w: 1.5 * h * 600 * G / 1000 })) },
  鉄: { price: [3.4, 4.8, 6.6, 9.0, 12.5], sec: row([[60, 0.7], [95, 0.95], [150, 1.25], [230, 1.6], [350, 2.1]], ([bend, w]) => ({ size: 0.12, bend, w })) },
};
export const JOINT_PRICE = 2, DECK_MAX = 6;
export const euler = (E, I, L) => PI2 * E * I / (L * L);
/** 押しに耐える力。ランキンの式: 1/N = 1/つぶれる力 + 1/曲がる力 */
export const pushCap = (mat, size, L) => { const m = MATS[mat], s = m.sec[size - 1]; if (!s.I) return 0; return 1 / (1 / s.push + 1 / euler(m.E, s.I, L)); };
export const pullCap = (mat, size) => MATS[mat].sec[size - 1].pull;
