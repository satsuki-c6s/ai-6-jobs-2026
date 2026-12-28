// 屋敷の形・住人・道具・入れ物。数は全部 0 から
export const TIMES = ['8時', '8時半', '9時', '9時半', '10時', '10時半'];
export const PEOPLE = ['料理長', '庭師', '絵かき', '船長', '仕立て屋', '楽士'];
export const TRACES = ['小麦粉', '土', '絵の具', '塩', '糸くず', '松やに'];
export const ROOMS = ['屋根裏', '星見の部屋', '絵の部屋', '楽器の部屋', '時計の間', '本の部屋', '台所', '玄関', '洗濯室'];
export const CLOCK_ROOM = 4;
export const SPOTS = [
  ['古いトランク', 0], ['帽子の箱', 0], ['望遠鏡の筒', 1], ['星図の引き出し', 1], ['筆のつぼ', 2], ['額ぶちの裏', 2], ['ピアノの中', 3], ['太鼓の中', 3],
  ['大きな辞書', 5], ['地球儀の中', 5], ['小麦粉のつぼ', 6], ['パンかご', 6], ['かさ立て', 7], ['長ぐつの中', 7], ['洗濯かご', 8], ['せっけんの箱', 8],
].map(([name, room], id) => ({ id, name, room }));
// lid = その道具で取り出すと、箱のふたが動く
export const TOOLS = [
  { id: 0, name: 'つり糸', room: 0, lid: false, how: 'つり糸で、すき間からつり上げた' },
  { id: 1, name: 'へら', room: 2, lid: false, how: 'へらで、底の板をずらした' },
  { id: 2, name: 'ねじ回し', room: 3, lid: true, how: 'ねじ回しで、ふたの金具を外した' },
  { id: 3, name: '合いかぎ', room: 7, lid: true, how: '合いかぎで、ふたを開けた' },
];
export const BOX = '時計の箱';
export const spotsIn = (room) => SPOTS.filter((s) => s.room === room);
export const THEFT_TIMES = [1, 2, 3, 4]; // 8時半〜10時
export const MAX_ACTIONS = 12, PER_TURN = 2, TURNS = 6;
