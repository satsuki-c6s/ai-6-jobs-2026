// 生徒役。教科書 (か、決まりの本) と問題 1 つだけを読み、窓口の紙に書く。前の問題は覚えていない
export const TOKENS = Number(process.env.STUDENT_TOKENS ?? 1500); // 道具の確かめ (gpt-oss) の時だけ増やす
export const prompt = (book, question) => `あなたは、たけのこ町の郵便局の窓口の人です。${book ? '次の本だけを見て、お客さんの郵便の料金を決めてください。' : 'お客さんの郵便の料金を決めてください。'}
${book ? `\n--- 本のはじめ ---\n${book}\n--- 本のおわり ---\n` : ''}
お客さん: ${question}

窓口の紙に、計算を 1 つずつ順に書き、最後の行に「料金: (数)」と書いてください。`;
const NUM = String.raw`料金\s*[:は=]\s*\(?\s*¥?\s*(\d{1,3}(?:,\d{3})+|\d+)(?:\.0+)?\s*\)?\s*(?:ポン|円)?(?:です)?\s*(?:と[^\d\n]{0,30})?(?:\([^)\n]*\))?[。)\s]*$`, HEAD = new RegExp(String.raw`^[\s\d.)→・#>-]*` + NUM, 'gm'), ANY = new RegExp(String.raw`(?<!の|追加|加算|基本|割増)` + NUM, 'gm');
/** 紙を読む。「料金: 数」で始まる最後の行。無ければ、行の終わりにある最後の「料金: 数」。「重さの料金: 66」「追加料金は0円」は読まない。どれも無ければ null */
export const readPaper = (text) => { const t = String(text ?? '').normalize('NFKC').replace(/[*_`$\\「」『』【】]/g, ''), l = [...t.matchAll(HEAD)], m = l.length ? l : [...t.matchAll(ANY)]; return { answer: m.length ? Number(m.at(-1)[1].replaceAll(',', '')) : null, work: t }; };
export const readAnswer = (text) => readPaper(text).answer;
/** 接続が切れた時だけ、同じ字でやり直す (答えの中身では、やり直さない) */
export async function ask(port, book, question) { for (let n = 1; ; n++) { try { return await once(port, book, question); } catch (e) { if (n >= 6 || /^HTTP 4/.test(e.message)) throw e; console.log(new Date().toTimeString().slice(0, 8), '接続の失敗', n, String(e.cause?.message ?? e.message).slice(0, 80)); await new Promise((z) => setTimeout(z, 3000 * n)); } } }
async function once(port, book, question) {
  const res = await fetch(`http://127.0.0.1:${port}/v1/chat/completions`, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(120000), body: JSON.stringify({ messages: [{ role: 'user', content: prompt(book, question) }], temperature: 0, seed: 1, max_tokens: TOKENS, cache_prompt: false, chat_template_kwargs: { enable_thinking: false } }) });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${(await res.text()).slice(0, 200)}`); const j = await res.json(), text = j.choices[0].message.content ?? '';
  return { text, answer: readAnswer(text), cut: j.choices[0].finish_reason === 'length', out: j.usage?.completion_tokens, inn: j.usage?.prompt_tokens };
}
