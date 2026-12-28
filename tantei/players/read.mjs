// 決まった動きの探偵が、AI に渡すのと同じ字だけから、証拠と残り回数を読む
import { parseEvidence } from '../world/say.mjs';
export function readView(view) {
  const evidence = [...view.matchAll(/^\[証拠 (\d+)\] (.+)$/gm)].map((m) => ({ ...parseEvidence(m[2]), no: Number(m[1]) }));
  return { evidence, used: Number(view.match(/調べた回数 (\d+) 回/)[1]), final: view.includes('もう調べられません。広間に') };
}
