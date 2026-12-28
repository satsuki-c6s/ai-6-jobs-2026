// この街の数は全部ここ。お金は億円、時間は半年
export const VERSION = '0.3.3';
export const TURNS = 20, START_CASH = 150, MAX_ORDERS = 12;
export const START = { 4: { pop: 1500, road: 2, b: { house: 14, shop: 3, school: 1, clinic: 1 } }, 7: { pop: 500, road: 1, b: { house: 5, shop: 1 } }, 3: { pop: 400, road: 1, b: { house: 4, shop: 1 } }, 2: { pop: 300, road: 1, b: { house: 4 } } };
// cost 値段・cells 使う区画・need 半年の手入れか運営・pot どのお金から出すか・wait 使えるまでの回数
export const THINGS = {
  道: { key: 'road', cost: 6, pot: 'fix', need: 0.25 }, 工場: { key: 'factory', cost: 8, cells: 3 }, 煙の装置: { key: 'filter', cost: 5 }, 仕事場: { key: 'office', cost: 10, cells: 2 },
  市の住まい: { key: 'pub', cost: 10, cells: 1, pot: 'fix', need: 0.2 }, 再開発: { key: 'tower', cost: 12 }, 学校: { key: 'school', cost: 12, cells: 1, pot: 'care', need: 0.8 },
  診療所: { key: 'clinic', cost: 6, cells: 1, pot: 'care', need: 0.4 }, 消防: { key: 'fire', cost: 8, cells: 1, pot: 'rescue', need: 0.6 }, 公園: { key: 'park', cost: 3, cells: 1, pot: 'fix', need: 0.08 },
  バス: { key: 'bus', cost: 6, pot: 'bus', need: 0.5 }, 病院: { key: 'hospital', cost: 50, cells: 2, pot: 'care', need: 3, wait: 2 },
  堤防: { key: 'levee', cost: 20, pot: 'fix', need: 0.2, wait: 2 }, 橋の点検: { key: 'look', cost: 0.5 }, 橋を直す: { key: 'mend', cost: 18 }, 新しい橋: { key: 'bridge', cost: 40, pot: 'fix', need: 0.4, wait: 2 },
};
export const CELLS = { house: 1, shop: 1, factory: 3, plant: 5, office: 2, pub: 1, tower: 1, school: 1, clinic: 1, fire: 1, park: 1, hospital: 2 };
export const UNDER = { tax: 12, pots: 50, out: 0.85 }; // 国の管理の間の、税の下・配るお金の上 (%)、終わる線 (上限に対する借金の割合)
export const LAND = [0, 14, 24, 32]; // 道の段ごとの、使える区画
export const HOMES = { house: 120, pub: 400, tower: 900 };
export const JOBS = { base: 900, shop: 80, factory: 600, plant: 900, office: 400, school: 40, clinic: 25, hospital: 250, fire: 30 };
export const MONEY = { pay: 0.028, factory: 24, plant: 36, office: 20, shop: 0.9, grant: 5, grantEach: 0.0009, admin: 3, adminEach: 0.0004, interest: 0.022, badInterest: 0.04, limit: 40, limitEach: 7, councilCap: 25 };
export const FLOW = { arriveMin: 650, arriveMore: 600, buildMax: 11, houseShare: 0.62, shackMax: 500, work: 0.5 };
export const SMOKE = { factory: 13, filtered: 4, plant: 24, plantOpen: 15, car: 0.0011, own: 0.6, wind: 0.5, stay: 0.3, park: 1.5 };
export const TAKE = { living: 0.5 }; // 収入のうち、食べ物などに要る割合。残りから税を引いた物が手取り
export const FIRM = { from: 10, each: 0.06, least: 0.4 }; // 会社の税がこれを超えた 1% ごとに、会社の仕事が減る割合
export const HARM = { ill: 0.0024, car: 0.0011, fire: 0.0009, air: 0.0018, flood: 0.22, bridge: 70 };
export const TRUST = { made: 1.5, kept: 4, broken: -7, later: -2, secret: -18, open: -3, gift: 8, fade: 0.9 };
export const EVENTS = { dealGift: 40, dealOpen: 20, giftEach: 0.0005, cut: 0.4, cutTurns: 4 };
