# 公開のために変えた所

次の file だけ、元の file から字を変えました。変えたのは、次の 2 つです。渡す文・計算・点の付け方・線・結果は変えていません。

- 字だけの直し: 機械の番号・フォルダの場所・担当の呼び名・家の中のやりとり
- 動きが変わる直し: kit/main-seeds.mjs (本番の種を使えなくしていた門を開けた)、kit/seats/index.mjs (AI を呼ぶ席を抜いた)

ほかのコードは、元の file と 1 字も違いません。

| file | 変えた物 | 元の file の sha256 |
|---|---|---|
| kit/guard.mjs | 機械の番号 | `5abdd35e919688b548763b2a6045b7840f8dd8463c8677c09529d7c9c92173e0` |
| kit/main-seeds.mjs | 担当の呼び名・本番の種の門 (公開の後なので開けた) | `e79339029b2397a1ec627415e2183a982315b1df9b3cbe8a8c57ebc21a57875e` |
| shirei/core/town.mjs | 担当の呼び名 | `895b273201c46ba83933adca8daa9686928cbb5019b129e91702b49c159fd906` |
| shirei/DESIGN.md | 担当の呼び名 | `683cbbd58cd44dfa85e810b8cb05efd8cad1b5314cc03a8f5f2b8da8f933a7f6` |
| shirei/PREREG.md | 担当の呼び名・機械の番号 | `30102cc6ed940b0b08586adc1aad98f72ec2eaa96f31a068819041f216c885f1` |
| mayor/FREEZE-v0.3.3.sha256 | フォルダの場所 | `cf7a09dc6d6a4a1cd920d19e6e5bef621c8bca32346af42f44a43c37be3dd4b9` |
| mayor/town/fate.mjs | フォルダの場所 | `b3cf61634b78c47245736cca878392244eace801e19fbf6e8b1fcee9a64e2b7f` |
| mayor/town/index.mjs | フォルダの場所 | `87f2ec700fe3ee7b97794cbc3ca7deaadba840d809aa6c5ee7e769f64262709e` |
| mayor/town/news.mjs | フォルダの場所 | `f4856c63b7919d170bce95be72a837b81b492e82d72232f65cbba67efb7f80e1` |
| mayor/players/seats.mjs | フォルダの場所 | `fd30a304bf076c03ae5c23c752fb7a484ca16a88954f3270036f7630e2b4a36a` |
| mayor/screen/layout.mjs | フォルダの場所 | `256366f458279cd71352ad7963b266ddf5fe222bc5aea2135a4a66a575ba31d8` |
| mayor/screen/model.mjs | フォルダの場所 | `5086348e9cb42a53b7b5216fdfb2526245a1c719baf46c4b105ab184704fede6` |
| mayor/screen/shapes.mjs | フォルダの場所 | `6db6d1f4401f45af68ae37ad7c776aa7bf4c94c4ab6529bfb3a46f11ace872bf` |
| mayor/tools/check.mjs | フォルダの場所 | `7ec73b614fc0ba9e6be125d8eb2f6cdd7390d7edd1e5a20de7115b5f5499467e` |
| mayor/DESIGN.md | 担当の呼び名 | `bae45d6f87847da4f1c03462d2d55cefe8021d803f1e5364fc69f6c4398fee4a` |
| mayor/PREREG.md | 家の中のやりとり・担当の呼び名・機械の番号 | `488773918271c7a73d0bc78bbd047f8102f3397c5352566fec6af6d037831a3d` |
| kaisha/DESIGN.md | 担当の呼び名 | `f0aaa82434c5262d6f510112300bab96054f6e0607639f19cd0f63e4e4400259` |
| kaisha/PREREG.md | 家の中のやりとり・担当の呼び名・機械の番号 | `2745e2df318977685c90ed67c1b6b8c39cd822382fa627adc243753f4c9d9fa9` |
| tantei/DESIGN.md | 担当の呼び名 | `9c53239a4acd2eed061ecdb91ec67c4b420f09a7ede259d57f078519b981fc51` |
| tantei/PREREG.md | 担当の呼び名 | `44810fd3431533606bda96432b7e909d7c38cba489b10151090f96a90d0093df` |
| sensei/PREREG-FIX-1.md | 入れていない file の名前・担当の呼び名 | `b9ea5a546e143ee1b542a166950bb9572b396fcc092160ea5fb72fb5112ecdb2` |
| sensei/PREREG-FIX-2.md | 入れていない file の名前 | `acfa017a4c256995be1e1304d4d158effc806455e67a6ac844df30b4560bf588` |
| sensei/tools/fix1.mjs | 入れていない file の名前 | `4b097e787c72c9c2834cefe86d31a877bf7a68b77976c19a05ccf8c690d06a92` |
| sensei/tools/reread.mjs | 担当の呼び名 | `a53251652a58ef922c28c592f8dddc045f7ac09c9970f9cafdde808f5b140f61` |
| sensei/DESIGN.md | 担当の呼び名・機械の番号 | `adf77901bb40b3abe1743b97636c7dd1c21bce928f0096aad4f6c9a1d58f8c4c` |
| sensei/PREREG.md | 担当の呼び名・機械の番号 | `754988cdade794ef069c870872842beeebd99df72625069022e93b2dd7e36fc4` |
| torihiki/DESIGN.md | 担当の呼び名 | `1b3b7c27a50ae93b0a35faa0f467318079ce7787ac23f7f2a9786a63dd604b3e` |
| torihiki/PREREG.md | 担当の呼び名 | `5e31a38c37d1858136451ed31147c753d409a7a9ebbe37e057663cf7a87b0fac` |
| hashi/DESIGN.md | 担当の呼び名 | `b7f4fb9546c56aa2d0d2be5f11e4c887561119c6288bb1f87b2431f2c74c5822` |
| hashi/PREREG.md | 担当の呼び名・機械の番号 | `c3d6be2fd28f936dc4ee1b6e0107408bb738df14788863a62034cd3c115ff950` |
| cost/score.mjs | 担当の呼び名・フォルダの場所 | `a82db2e71aa817a61bfcb9095fdf2202a87fad97eb76d41ceaca6bcb6bda70bb` |
| kit/seats/index.mjs | 決まった動きの席だけを抜き出した | `e76a18e6a3bbc7ed757af3c70785e90ef94a79996d283a877033667c0b0fba12` |

## 凍結の後に変わった file

- kit/loop.mjs … 探偵の凍結の後に、「20 分を超えたら返事なし」を足しました。5 つの AI とも同じ物で流しました。探偵の世界・渡す文・返事の受け方は同じです。

## 見るためだけの file

- sensei/tools/fix1.mjs … 先生の Gemini の 4 冊目を、もう 1 回頼んだ時の道具です。AI を呼ぶ所 (kit/seats/gate.mjs など) と鍵の渡し方は入れていないので、この写しでは動きません。

## 凍結の表にあって、入れていない file

`FREEZE-*.sha256` は、本番の前に取った sha256 の表です。kit/seats の元の file (AI を呼ぶ所) と、作る途中だけで使った道具は、入れていません。いまの kit/seats/index.mjs は、決まった動きの席だけを抜き出した物です。司令官は、`cat core/*.mjs players/*.mjs tools/gate.mjs tools/best.mjs tools/cheat.mjs tools/textbook.mjs | sha256sum` の始めの 16 字が、凍結した時は 526a8ca5e25aa13b でした。公開の写しでは、core/town.mjs の注釈の呼び名を 1 つ直したので ec004f53f6cf1ee8 です。
