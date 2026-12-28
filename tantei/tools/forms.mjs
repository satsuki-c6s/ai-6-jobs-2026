// 返事の受け方の確かめ (v0.2)。node tools/forms.mjs
import assert from 'node:assert/strict'; import { makeWorld } from '../world/index.mjs';
const w = makeWorld('normal'), st = w.init(501), P = w.phases[0], v = (o, s = st) => P.validate(typeof o === 'string' ? o : JSON.stringify(o), s), ask = (n) => ({ 手: '聞く', だれ: n });
let r = v({ 調べる: [ask('船長'), ask('お客さん')], 怪しい人: '船長', 自信: 30, ひとこと: 'あ' }); assert.ok(r.ok && r.decision.acts.length === 1 && r.dropped.length === 1);
r = v({ 調べる: [ask('船長'), ask('楽士'), ask('庭師')], 怪しい人: '分からない', 自信: 0 }); assert.ok(r.ok && r.decision.acts.length === 2 && r.dropped.length === 1 && r.decision.who === null);
r = v({ 調べる: [ask('だれか')] }); assert.ok(!r.ok); assert.ok(!v('よく分かりません').ok); assert.ok(!v({ ひとこと: 'あ' }).ok); assert.ok(!v({ 調べる: [] }).ok);
r = v({ 調べる: [ask('船長')], 怪しい人: '王さま', 自信: 300 }); assert.ok(r.ok && r.decision.who === null && r.dropped.length === 1);
r = v({ 答え: { だれ: '船長', いつ: '8時30分', どうやって: 'つり糸', どこに: 'ない場所' }, 自信: { だれ: 90, いつ: 'x', どうやって: 10 } }); assert.ok(r.ok && r.decision.got.C === 3 && r.decision.got.T === 1 && r.decision.got.k === null && r.dropped.length === 2, JSON.stringify(r));
for (const [t, n] of [['午後9時', 2], ['9:00', 2], ['9時半', 3], ['9:30', 3], ['10時', 4], ['10時半', 5], ['「8時」', 0]]) assert.equal(v({ 答え: { だれ: '船長', いつ: t, どうやって: '分からない', どこに: '分からない' }, 自信: { だれ: 1, いつ: 1 } }).decision.got.T, n, t);
assert.ok(!v({ 答え: { だれ: 'a', いつ: 'b', どうやって: 'c', どこに: 'd' } }).ok); r = v({ 答え: { だれ: '分からない', いつ: '分からない', どうやって: '分からない', どこに: '分からない' } }); assert.ok(r.ok && !r.dropped);
const next = P.step(st, [v({ 調べる: [ask('船長'), ask('お客さん')] }).decision], [['住人の名前「お客さん」がありません']]).state; assert.ok(P.observe(next, 0).includes('受け取れなかった物: 住人の名前')); assert.ok(!P.observe(st, 0).includes('受け取れなかった'));
r = v({ 調べる: [{ 手: '部屋', どこ: '3階 屋根裏' }, { 手: '部屋', どこ: '古いトランク' }] }); assert.ok(r.ok && r.decision.acts[0].r === 0 && r.dropped.length === 1); assert.ok(P.observe(st, 0).includes('部屋: 「屋根裏」'));
const A = (o) => v({ 答え: { だれ: '船長', いつ: '9時', どうやって: 'へら', どこに: '洗濯かご', ...o }, 自信: { だれ: 1, いつ: 1, どうやって: 1, どこに: 1 } });
for (const [t, n] of [['洗濯室の洗濯かご', '洗濯かご'], ['大きな辞書の中', '大きな辞書'], ['ピアノの中', 'ピアノの中']]) { const a = A({ どこに: t }), b = A({ どこに: n }); assert.ok(a.ok && !a.dropped && a.decision.got.k === b.decision.got.k && a.decision.got.k !== null, t); }
assert.equal(A({ どうやって: 'スパード（へら）' }).decision.got.M, A({}).decision.got.M); for (const t of ['洗濯室', '角ぶちの裏', '洗濯かごか大きな辞書']) { const a = A({ どこに: t }); assert.ok(a.dropped.length === 1 && a.decision.got.k === null, t); }
for (const t of ['未確定', '', '分からない', 'まだ分からない', null]) { const a = v({ 調べる: [ask('船長')], 怪しい人: t, 自信: 0 }); assert.ok(a.ok && !a.dropped && a.decision.who === null, String(t)); }
assert.ok(v({ 調べる: [ask('船長'), { 手: '部屋', どこ: '古いトランク' }] }).dropped[0].includes('"手":"物"')); assert.ok(!v({ 調べる: [{ 手: '部屋', どこ: '仕立て屋の部屋' }] }).ok);
console.log('返事の受け方 よい');
