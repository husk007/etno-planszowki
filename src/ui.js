// ===== Interfejs =====
const $ = s => document.querySelector(s);
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
const LVL = ['Łatwy', 'Średni', 'Trudny'];
const HOME_TITLE = document.title;
let cur = null; // {g, s, hist, mode, human, level, sel, rep, over, lastMove, thinking}

function buildIndex() {
  const grid = $('#grid'), grid2 = $('#grid2'); grid.innerHTML = ''; grid2.innerHTML = '';
  GAMES.forEach((g, i) => {
    const a = document.createElement('a'); a.href = '#' + g.id; a.className = 'card';
    a.style.setProperty('--cardbg', g.theme.card); a.style.setProperty('--acc', g.theme.accent);
    a.innerHTML = `<div class="cardart"><span class="num">${i + 1}</span><span class="flag">${g.flag}</span></div>
      <div class="cardtxt"><h3>${g.name}</h3><p>${g.country}</p><span class="tags">👥 2 graczy · 💻 z komputerem</span></div>`;
    (g.extra ? grid2 : grid).appendChild(a);
  });
}

function route() {
  const id = location.hash.slice(1);
  const g = GAMES.find(x => x.id === id);
  if (!g) { document.title = HOME_TITLE; $('#sheet').innerHTML = ''; $('#home').hidden = false; $('#game').hidden = true; document.body.style.removeProperty('--pagebg'); cur = null; window.scrollTo(0, 0); return; }
  $('#home').hidden = true; $('#game').hidden = false;
  openGame(g); window.scrollTo(0, 0);
}

function openGame(g) {
  const T = g.theme, gv = $('#game');
  for (const k of ['bg', 'board', 'line', 'p0', 'p1', 'accent']) gv.style.setProperty('--' + k, T[k]);
  gv.style.setProperty('--cardbg', T.card);
  $('#gTitle').textContent = g.name; $('#gCountry').textContent = g.flag + ' ' + g.country;
  $('#gRules').innerHTML = g.rules; $('#gFact').textContent = g.fact;
  $('#srcEtno').hidden = !!g.extra; $('#srcExtra').hidden = !g.extra;
  const side = $('#side'); side.innerHTML = g.players.map((p, i) => `<option value="${i}">${g.icons ? g.icons[i] + ' ' : ''}${p}</option>`).join('');
  const prevMode = cur ? cur.mode : 'pvp', prevLvl = cur ? cur.level : 1;
  cur = { g, mode: prevMode, human: 0, level: prevLvl };
  side.value = '0'; $('#level').value = String(prevLvl);
  document.title = `${g.name} – plansza i zasady`;
  $('#pdf').href = `pdf/${g.id}.pdf`;
  buildSheet(g);
  syncModeButtons(); newGame();
}

function syncModeButtons() {
  $('#mPvp').classList.toggle('on', cur.mode === 'pvp'); $('#mAi').classList.toggle('on', cur.mode === 'ai');
  $('#aiOpts').hidden = cur.mode !== 'ai';
}

function key(s) { return s.b.join(',') + '|' + s.turn + '|' + (s.phase || '') + '|' + (s.hand ? s.hand.join('') : '') + (s.cont ? 'c' : '') + (s.sub || '') + (s.lost ? s.lost.join('') + s.pend.join('') : '') + (s.caught || ''); }

function newGame() {
  const s = cur.g.init();
  Object.assign(cur, { s, hist: [], sel: [], rep: {}, over: null, lastMove: null, thinking: false });
  cur.rep[key(s)] = 1;
  render(); maybeAI();
}

function isAITurn() { return cur.mode === 'ai' && !cur.over && cur.s.turn !== cur.human; }

function commit(m) {
  cur.hist.push({ s: cur.s, lastMove: cur.lastMove, rep: Object.assign({}, cur.rep) });
  cur.s = cur.g.apply(cur.s, m); cur.lastMove = m; cur.sel = [];
  const k = key(cur.s); cur.rep[k] = (cur.rep[k] || 0) + 1;
  cur.over = cur.g.result(cur.s);
  if (!cur.over && cur.rep[k] >= 3) cur.over = { winner: 2, reason: 'trzykrotne powtórzenie pozycji' };
  render(); maybeAI();
}

function maybeAI() {
  if (!isAITurn() || cur.thinking) return;
  cur.thinking = true; render();
  const token = cur;
  setTimeout(() => {
    if (cur !== token || !isAITurn()) { token.thinking = false; return; }
    const m = aiMove(cur.g, cur.s, cur.level);
    cur.thinking = false;
    if (m) commit(m); else render();
  }, 450);
}

function undo() {
  if (!cur.hist.length || cur.thinking) return;
  do {
    const h = cur.hist.pop(); cur.s = h.s; cur.lastMove = h.lastMove; cur.rep = h.rep;
  } while (cur.mode === 'ai' && cur.hist.length && cur.s.turn !== cur.human);
  cur.over = null; cur.sel = []; render();
  if (isAITurn()) maybeAI();
}

function candidates() {
  if (cur.over || isAITurn() || cur.thinking) return [];
  const sel = cur.sel;
  return cur.g.moves(cur.s).filter(m => sel.every((p, i) => m.clicks[i] === p));
}

function clickPoint(i) {
  if (cur.over || isAITurn() || cur.thinking) return;
  let cands = candidates();
  const nexts = new Set(cands.filter(m => m.clicks.length > cur.sel.length).map(m => m.clicks[cur.sel.length]));
  if (nexts.has(i)) cur.sel.push(i);
  else {
    const firsts = new Set(cur.g.moves(cur.s).map(m => m.clicks[0]));
    cur.sel = firsts.has(i) ? [i] : [];
  }
  cands = candidates();
  const exact = cands.filter(m => m.clicks.length === cur.sel.length);
  const longer = cands.filter(m => m.clicks.length > cur.sel.length);
  if (cur.sel.length && exact.length === 1 && !longer.length) { commit(exact[0]); return; }
  render();
}

function finishMove() {
  const ex = candidates().filter(m => m.clicks.length === cur.sel.length);
  if (ex.length === 1) commit(ex[0]);
}

function chip(p) { const g = cur.g; return `<span class="chip" style="--c:${p === 0 ? g.theme.p0 : g.theme.p1}">${g.icons ? g.icons[p] + ' ' : ''}${g.players[p]}</span>`; }

function statusText() {
  const g = cur.g, s = cur.s;
  if (cur.over) {
    const w = cur.over.winner;
    return w === 2 ? `🤝 <b>Remis</b> – ${cur.over.reason}.` : `🏆 Wygrywają ${chip(w)} – ${cur.over.reason}!`;
  }
  let t = `Ruch: ${chip(s.turn)}`;
  if (cur.mode === 'ai') t += s.turn === cur.human ? ' <i>(Ty)</i>' : ' <i>(komputer' + (cur.thinking ? ' myśli…' : '') + ')</i>';
  const cands = candidates();
  let hint = '';
  if (!isAITurn()) {
    if (g.id === 'konane' && s.phase === 'open1') hint = 'Zdejmij jeden swój kamyk ze środka planszy lub z narożnika.';
    else if (g.id === 'konane' && s.phase === 'open2') hint = 'Zdejmij swój kamyk sąsiadujący z pustym dołkiem.';
    else if (s.phase === 'place' || (s.hand && s.hand[s.turn] > 0 && g.id !== 'lenczoa') || (g.id === 'lenczoa' && s.turn === 0 && s.hand[0] > 0))
      hint = `Postaw pionek na wolnym punkcie (w ręce: ${s.hand[s.turn]}).` + (g.id === 'sidza' ? ` Kładziesz dwa na turę – ${s.sub === 0 ? 'pierwszy' : 'drugi'}.` : '');
    else if (cands.length && cur.sel.length && cands.some(m => m.rem !== undefined && m.clicks.length === cur.sel.length + 1)) hint = '🎉 Młynek! Wybierz pionek przeciwnika do zdjęcia.';
    else if (cur.sel.length) hint = 'Wybierz pole docelowe (lub inny pionek).';
    else hint = 'Wybierz pionek do ruchu.';
    if (g.id === 'sidza' && s.cont) hint = 'Bicie! Możesz bić dalej – wykonaj kolejny ruch bijący.';
    if (g.id === 'achi' && s.pass) hint = 'Przeciwnik nie miał ruchu, więc grasz ponownie. ' + hint;
    if (g.id === 'sidza' && s.pass) hint = 'Przeciwnik był zablokowany, więc grasz ponownie. ' + hint;
  }
  return t + (hint ? `<div class="hint">${hint}</div>` : '');
}

// plansza bez pionków; print = wersja na papier: większe pola, startowe w kolorach graczy
function drawBoard(svg, g, print) {
  const G = g.G, T = g.theme;
  svg.innerHTML = '';
  const S = 60, xs = G.pts.map(p => p.x), ys = G.pts.map(p => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const pad = 0.75 * S, W = (maxX - minX) * S + 2 * pad, H = (maxY - minY) * S + 2 * pad;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const X = i => (G.pts[i].x - minX) * S + pad, Y = i => (G.pts[i].y - minY) * S + pad;
  el('rect', { x: 4, y: 4, width: W - 8, height: H - 8, rx: 22, fill: T.board, stroke: T.line, 'stroke-width': 4 }, svg);
  const start = print ? g.init().b : null;
  const startFill = i => start[i] === E ? '#fff' : own(start[i]) ? T.p1 : T.p0;
  const deco = el('g', {}, svg);
  if (g.cells) {
    G.pts.forEach((p, i) => {
      const fill = !print ? 'none' : i === g.center ? T.p1 : (p.x + p.y) % 2 ? 'rgba(255,255,255,.55)' : 'none';
      el('rect', { x: X(i) - S / 2, y: Y(i) - S / 2, width: S, height: S, fill, stroke: T.line, 'stroke-width': 2 }, deco);
      if (i === g.center) { el('line', { x1: X(i) - S / 2 + 6, y1: Y(i) - S / 2 + 6, x2: X(i) + S / 2 - 6, y2: Y(i) + S / 2 - 6, stroke: T.line, 'stroke-width': 2, opacity: .5 }, deco); el('line', { x1: X(i) + S / 2 - 6, y1: Y(i) - S / 2 + 6, x2: X(i) - S / 2 + 6, y2: Y(i) + S / 2 - 6, stroke: T.line, 'stroke-width': 2, opacity: .5 }, deco); }
    });
  } else if (T.holes) {
    G.pts.forEach((p, i) => el('circle', Object.assign({ cx: X(i), cy: Y(i), r: S * 0.36, fill: print ? startFill(i) : 'rgba(0,0,0,.35)' }, print ? { stroke: T.line, 'stroke-width': 3 } : {}), deco));
  } else {
    if (g.PEN) { const xs2 = g.PEN.map(X), ys2 = g.PEN.map(Y); el('rect', { x: Math.min(...xs2) - S * .4, y: Math.min(...ys2) - S * .4, width: Math.max(...xs2) - Math.min(...xs2) + S * .8, height: Math.max(...ys2) - Math.min(...ys2) + S * .8, rx: 14, fill: T.accent, opacity: .18 }, deco); }
    G.edges.forEach(([a, b]) => el('line', { x1: X(a), y1: Y(a), x2: X(b), y2: Y(b), stroke: T.line, 'stroke-width': 3.5, 'stroke-linecap': 'round' }, deco));
    if (g.spot) G.pts.forEach((p, i) => el('circle', { cx: X(i), cy: Y(i), r: S * 0.42, fill: g.spot(i), stroke: '#222', 'stroke-width': 1.5 }, deco));
    else if (print) G.pts.forEach((p, i) => el('circle', { cx: X(i), cy: Y(i), r: S * 0.17, fill: startFill(i), stroke: T.line, 'stroke-width': 3 }, deco));
    else G.pts.forEach((p, i) => el('circle', { cx: X(i), cy: Y(i), r: 5, fill: T.line }, deco));
  }
  return { S, X, Y, W, H };
}

function drawPiece(parent, g, p, x, y, S) {
  const T = g.theme, gp = el('g', {}, parent);
  el('circle', { cx: x, cy: y + 3, r: S * 0.33, fill: 'rgba(0,0,0,.25)' }, gp);
  el('circle', { cx: x, cy: y, r: S * 0.33, fill: p ? T.p1 : T.p0, stroke: p ? T.ring1 : T.ring0, 'stroke-width': 3 }, gp);
  el('circle', { cx: x - S * .1, cy: y - S * .1, r: S * 0.1, fill: '#fff', opacity: .25 }, gp);
  if (g.icons) { const t = el('text', { x, y: y + S * 0.12, 'text-anchor': 'middle', 'font-size': S * 0.36 }, gp); t.textContent = g.icons[p]; }
  return gp;
}

function render() {
  if (!cur) return;
  const g = cur.g, G = g.G, T = g.theme, s = cur.s;
  $('#status').innerHTML = statusText();
  // info
  let info = '';
  if (s.hand && g.id !== 'konane') info += `W ręce: ${chip(0)} ${s.hand[0]} · ${chip(1)} ${s.hand[1]}`;
  if (g.id === 'lenczoa') info = `Lamparty w ręce: ${s.hand[0]} · zjedzone: ${s.caught}/3`;
  if (g.id === 'baghchal') info = `Kozy w ręce: ${s.hand[0]} · zjedzone: ${s.caught}/5`;
  if (['felli', 'alquerque', 'sidza', 'mlynek', 'konane', 'halatafl', 'kono'].includes(g.id)) {
    const c = p => s.b.filter(v => v !== E && own(v) === p).length;
    info += (info ? ' · ' : '') + `Na planszy: ${g.players[0]} ${c(0)}, ${g.players[1]} ${c(1)}`;
  }
  if (g.id === 'jasyr') info = `W jasyrze: ${g.players[0]} ${s.lost[0]}, ${g.players[1]} ${s.lost[1]}`;
  $('#info').innerHTML = info;
  const cands = candidates();
  const ex = cands.filter(m => m.clicks.length === cur.sel.length), lo = cands.filter(m => m.clicks.length > cur.sel.length);
  $('#finish').hidden = !(cur.sel.length && ex.length === 1 && lo.length);
  $('#undo').disabled = !cur.hist.length;

  // plansza
  const svg = $('#board'), { S, X, Y } = drawBoard(svg, g);
  // ostatni ruch
  const lm = cur.lastMove;
  if (lm) {
    const pts = (lm.clicks || []).filter(i => i !== lm.rem);
    pts.forEach(i => el('circle', { cx: X(i), cy: Y(i), r: S * 0.44, fill: T.accent, opacity: .22 }, svg));
    if (pts.length > 1) for (let k = 1; k < pts.length; k++) el('line', { x1: X(pts[k - 1]), y1: Y(pts[k - 1]), x2: X(pts[k]), y2: Y(pts[k]), stroke: T.accent, 'stroke-width': 4, 'stroke-dasharray': '6 6', opacity: .6 }, svg);
  }
  // podświetlenia
  const nextIdx = cur.sel.length;
  const nexts = new Map();
  cands.forEach(m => { if (m.clicks.length > nextIdx) { const p = m.clicks[nextIdx]; const isRem = m.rem === p && nextIdx === m.clicks.length - 1 || m.remove === p; nexts.set(p, isRem ? 'rem' : 'go'); } });
  // pionki
  for (let i = 0; i < G.n; i++) {
    const v = s.b[i]; if (v === E) continue;
    const gp = drawPiece(svg, g, own(v), X(i), Y(i), S);
    if (v & 2) el('circle', { cx: X(i), cy: Y(i), r: S * 0.09, fill: '#d4af37', stroke: '#000', 'stroke-width': 1 }, gp);
  }
  // zaznaczenie
  cur.sel.forEach(i => el('circle', { cx: X(i), cy: Y(i), r: S * 0.41, fill: 'none', stroke: T.accent, 'stroke-width': 5 }, svg));
  nexts.forEach((kind, i) => {
    if (kind === 'rem') el('circle', { cx: X(i), cy: Y(i), r: S * 0.41, fill: 'none', stroke: '#ff2d2d', 'stroke-width': 4, 'stroke-dasharray': '5 4', class: 'pulse' }, svg);
    else if (s.b[i] !== E && nextIdx === 0) el('circle', { cx: X(i), cy: Y(i), r: S * 0.40, fill: 'none', stroke: '#fff', 'stroke-width': 3, opacity: .85, class: 'pulse' }, svg);
    else el('circle', { cx: X(i), cy: Y(i), r: S * 0.14, fill: T.accent, stroke: '#fff', 'stroke-width': 2, class: 'pulse' }, svg);
  });
  // strefy kliknięć
  for (let i = 0; i < G.n; i++) {
    const h = el('circle', { cx: X(i), cy: Y(i), r: S * 0.48, fill: 'transparent', class: 'hit' }, svg);
    h.addEventListener('click', () => clickPoint(i));
  }
}

document.addEventListener('DOMContentLoaded', () => {
  buildIndex();
  $('#mPvp').onclick = () => { cur.mode = 'pvp'; syncModeButtons(); newGame(); };
  $('#mAi').onclick = () => { cur.mode = 'ai'; syncModeButtons(); newGame(); };
  $('#side').onchange = e => { cur.human = +e.target.value; newGame(); };
  $('#level').onchange = e => { cur.level = +e.target.value; };
  $('#print').onclick = () => window.print();
  $('#pdfNote').hidden = location.protocol !== 'file:';
  $('#new').onclick = newGame; $('#undo').onclick = undo; $('#finish').onclick = finishMove;
  window.addEventListener('hashchange', route); route();
});
