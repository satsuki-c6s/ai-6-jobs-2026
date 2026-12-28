// 本番の席 1 = 生徒 (家の PC の Ministral 3 8B)。線を流した時 (players/student.mjs の once) と同じ頼み方: 温度 0・種 1・前の字の控えなし・1,500 トークンまで
import { home } from '../../kit/seats/index.mjs'; import { TOKENS } from './student.mjs';
/** 接続が切れた時だけ、同じ字でやり直す (答えの中身では、やり直さない) */
export function studentSeat(port) {
  const h = home({ id: 'student', port, maxTokens: TOKENS, temperature: 0, waitMs: 120_000, body: { seed: 1, cache_prompt: false, chat_template_kwargs: { enable_thinking: false } } });
  return { ...h, decide: async (view, ctx) => { for (let n = 1; ; n++) { try { return await h.decide(view, ctx); } catch (e) { if (n >= 6 || /http 4/.test(e.message)) throw e; console.log(new Date().toTimeString().slice(0, 8), '生徒の接続の失敗', n, String(e.message).slice(0, 80)); await new Promise((z) => setTimeout(z, 3000 * n)); } } } };
}
/** 6 つ目の枠: 教科書なし (何も書かない先生) */
export const NONE = { id: 'none', kind: 'fixed', decide: async () => '{"教科書":"","黒板の一言":""}' };
