// 再生のページの共通の部分。記録は rec/<名前>.js を普通の script として読む (外のサイトも fetch も使わないので、file を開くだけで動く)
const $ = (s) => document.querySelector(s), el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const readScript = (src) => new Promise((ok, ng) => document.head.append(el('script', { src, onload: ok, onerror: () => ng(new Error('記録を読めませんでした')) })));
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const STATE = { cut: '(長さの上限で切れた)', late: '(決めた時間の中に、返事が来なかった)', empty: '(返事は空だった)' };
const talk = (l, nameOf) => el('details', {}, el('summary', { textContent: `${l.turn} 回目・${nameOf(l.seat)}${l.phase ? `・${l.phase}` : ''}${l.asked === 'first' ? '' : '・もう一度聞いた時'}` }), el('h3', { textContent: '渡した文' }), el('pre', { textContent: l.view }), el('h3', { textContent: '返事' }), el('pre', { textContent: [STATE[l.state], l.text].filter(Boolean).join('\n') }));
/** makeFilm(記録, canvas) = { seconds, seek(秒) } を返す */
export async function start(makeFilm) {
  const list = globalThis.AI7_LIST, id = new URLSearchParams(location.search).get('id'), now = list.find((r) => r.id === id) ?? list[0], pick = $('#pick'), note = $('#note');
  for (const kind of [...new Set(list.map((r) => r.group))]) pick.append(el('optgroup', { label: kind }, ...list.filter((r) => r.group === kind).map((r) => el('option', { value: r.id, textContent: r.label, selected: r === now }))));
  pick.addEventListener('change', () => { location.search = `?id=${encodeURIComponent(pick.value)}`; });
  try {
    await readScript(`rec/${now.id}.js`); const data = globalThis.AI7_DATA, film = makeFilm(data, $('#out')), seek = $('#seek'), play = $('#play'), speed = $('#speed');
    let at = 0, last = 0, on = false; seek.max = film.seconds; $('#out').setAttribute('aria-label', `${now.label} の動きの箱庭`);
    const draw = () => { film.seek(at); seek.value = at; seek.setAttribute('aria-valuetext', clock(at)); $('#time').textContent = `${clock(at)} / ${clock(film.seconds)}`; };
    const tick = (n) => { if (!on) return; at = Math.min(film.seconds, at + Math.min(0.2, (n - last) / 1000) * Number(speed.value)); last = n; draw(); if (at >= film.seconds) return set(false); requestAnimationFrame(tick); };
    const set = (v) => { on = v; play.textContent = on ? '止める' : '再生'; if (on) { if (at >= film.seconds) at = 0; last = performance.now(); requestAnimationFrame(tick); } };
    play.addEventListener('click', () => set(!on)); seek.addEventListener('input', () => { at = Number(seek.value); draw(); }); draw(); play.disabled = seek.disabled = false; note.hidden = true;
    if (data.lines?.length) { $('#talk').hidden = false; $('#lines').append(...data.lines.map((l) => talk(l, (s) => data.names?.[s] ?? s))); }
    globalThis.filmReady = true;
  } catch (e) { console.error(e); note.textContent = `再生できませんでした: ${e.message}。3D の絵が出るブラウザ (WebGL 2) で開いてください。`; }
}
