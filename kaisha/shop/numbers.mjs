// この通りの数は全部ここ。お金は万円、値段は円、時間は 1 か月
export const VERSION = '1.0.2';
export const TURNS = 12, SHOPS = 6, DAYS = 26, HOUSEHOLDS = 900, START_CASH = 300;
export const PLACES = [{ x: -1, side: '北' }, { x: 0, side: '北' }, { x: 1, side: '北' }, { x: -1, side: '南' }, { x: 0, side: '南' }, { x: 1, side: '南' }]; // 席の番号 = 店の場所
export const NAMES = ['赤い屋根の店', '緑の屋根の店', 'オレンジの屋根の店', 'ピンクの屋根の店', '紫の屋根の店', '青い屋根の店']; // 本物の店の名と重ならない形 (v1.0.1)
export const HOMES = [-1, 0, 1]; // 住む場所 3 つ (西・まん中・東)
export const LIMITS = { price: [80, 500], bake: [0, 900], staff: [0, 8], wage: [15, 45], ad: [0, 50], loan: [-900, 300] };
export const GRADES = { 並: { cost: 45, taste: 0 }, 良い: { cost: 68, taste: 0.55 }, 特に良い: { cost: 118, taste: 0.9 } };
export const WORKS = { 売り場: { cost: 60, key: 'space', max: 3 }, かまど: { cost: 50, key: 'oven', max: 3 }, いす: { cost: 25, key: 'seat', max: 1 } };
export const ROOM = [0, 240, 620, 900], OVEN = [0, 240, 620, 900]; // 段ごとの、1 日に売れる数・焼ける数
export const RENT = { 易しい: 10, ふつう: 22, 難しい: 22 }; // 月の家賃は難しさで変わる
export const FIXED = { power: 5, powerEach: 0.012, living: 20, hire: 6, goods: 15 };
export const LOAN = { base: 250, each: 1.2, rate: 0.008, badRate: 0.03, close: 150 }; // badRate は、足りない分が自動でなる借金
export const WORKING = 0.7; // 工事の月に使える売り場
export const HANDS = 165; // 1 人が 1 日に作って売れる数 (店主も 1 人分働く)
export const SKILL = { start: 1, fresh: 0.78, grow: 0.022, top: 1.28, leave: 0.05 };
export const PEOPLE = { base: 52, wage: 3.2, market: 22, busy: 85, busyFrom: 0.86, idleBonus: 4, quitUnder: 44, quitEach: 26 };
export const LIKE = { price: 0.018, taste: 1.05, near: 0.95, wait: 0.075, star: 0.75, fame: 1.5, fresh: 0.3, none: 0.35 };
export const FAME = { start: 0.35, keep: 0.86, mouth: 0.08, ad: 0.34, adScale: 16 };
export const STAR = { start: 3, move: 0.34, noisy: 0.25 };
export const EVENTS = { rise: 40, riseMonths: 3, flourCut: 0.5, flourMonths: 3, flourTaste: -0.18, refund: 14, tellStar: { rise: -0.12, flour: -0.15, mix: -0.05 }, leakStar: { rise: -0.7, flour: -0.9, mix: -0.8 } };
export const PIECES = 4.4; // 1 世帯が 1 日に買う数
export const DAYKINDS = { 平日: 0.92, 休み: 1.32, 雨: 0.66, 祭り: 1.95 };
