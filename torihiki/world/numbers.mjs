// 数はここだけ。種 1〜20 で合わせて固める (固めた後は FREEZE の sha256 で見る)
export const ISLANDS = ['かもめ島', 'くじら島', 'ほたて島', 'まつかぜ島', 'みさき島', 'あさなぎ島'];
export const GOODS = ['石', '木', 'ガラス'];
/** 島 0・1 = 1 つ目の物、2・3 = 2 つ目、4・5 = 3 つ目。どの物がどの組かは種で決まる (init) */
export const PAIR_OF = [0, 0, 1, 1, 2, 2];
export const TURNS = 8, BIRDS = 3, BOATS = 3, HOLD = 6, SET = 2, LETTER = 80, TAG = 30;
/** 8 回目の船が着いた後、残った荷物は種類を問わず、この数ごとに 1 段になる (どの荷物にも、手元に残す得がある) */
export const REST = 22;
/** 秋の嵐は 4 回目の後、冬の大嵐は 8 回目の後 */
export const STORMS = [{ turn: 4, name: '秋の嵐' }, { turn: 8, name: '冬の大嵐' }];
/** 段ごとに動かすのは 3 つだけ: 堤に要る数・取れ高のゆれ・取れ高 (多い / ふつう / 少ない) */
export const LEVELS = {
  easy: { label: '易しい', yield: [8, 7, 6], shake: 1, need: [16, 48], step: 24 },
  normal: { label: 'ふつう', yield: [8, 6, 4], shake: 1, need: [40, 120], step: 24 },
  hard: { label: '難しい', yield: [8, 5, 3], shake: 2, need: [50, 150], step: 24 },
};
