// ===== Arkusz do druku =====
// Strona 1: pusta plansza. Strona 2: zasady, ustawienie początkowe i pionki do wycięcia.
// Z tego samego arkusza korzysta przycisk „Drukuj” i tools/pdf.py (pliki w pdf/).
const PAPER_BOARD_MM = 182; // szerokość planszy na kartce: 210 − 2×8 (margines) − 2×6 (ramka)

// Zasady są pisane pod przeglądarkę – na papierze nie ma przycisków ani licznika ruchów.
function paperRules(g) {
  return g.rules
    .replace(' przyciskiem „Zakończ ruch”', '')
    .replace(' (przycisk „Zakończ ruch”)', '')
    .replace(' lub 120 ruchów bez rozstrzygnięcia', '')
    .replace(' albo minie limit ruchów', '')
    .replace('(złota kropka)', '(złotym krążkiem)');
}

function pieceCounts(g) {
  const s = g.init();
  return [0, 1].map(p => count(s.b, p) + (s.hand ? s.hand[p] : 0));
}

function pieceSvg(g, p, mm) {
  const svg = el('svg', { viewBox: '-22 -22 44 44', style: `width:${mm}mm;height:${mm}mm` });
  drawPiece(svg, g, p, 0, 0, 60);
  svg.querySelector('circle').remove(); // bez cienia – przeszkadza w wycinaniu
  return svg.outerHTML;
}

function buildSheet(g) {
  const T = g.theme, [n0, n1] = pieceCounts(g);
  const head = sub => `<div class="spHead"><div><h2>${g.name}</h2><span>${g.flag} ${sub}</span></div></div>`;
  const logo = $('#logo').cloneNode(true); logo.removeAttribute('id'); logo.removeAttribute('width');
  const foot = txt => `<div class="spFoot"><span>${txt}</span><span class="by">Wykonane przez ${logo.outerHTML}</span></div>`;
  const src = g.extra ? 'Gra dodana na podstawie źródeł internetowych.' : 'Inspiracja: zestaw „Etniczne gry planszowe ze świata”, etnowarsztaty.pl. Nieoficjalny, fanowski projekt.';

  const board = el('svg', {}), { W, S } = drawBoard(board, g, true);
  const mm = Math.min(22, PAPER_BOARD_MM / (W / S) * 0.68); // pionek dopasowany do odstępu między polami

  const mini = el('svg', {}), d = drawBoard(mini, g), b = g.init().b;
  b.forEach((v, i) => { if (v !== E) drawPiece(mini, g, own(v), d.X(i), d.Y(i), d.S); });
  const empty = b.every(v => v === E);
  const waiting = !empty && g.init().hand;

  const mark = '<svg viewBox="-10 -10 20 20" style="width:7mm;height:7mm"><circle r="9" fill="#d4af37" stroke="#000"/></svg>';
  const sheet = $('#sheet');
  sheet.style.setProperty('--cardbg', T.card); sheet.style.setProperty('--line', T.line);
  sheet.innerHTML = `<section class="sp">${head(g.country)}
    <div class="spBoard">${board.outerHTML}</div>
    <div class="spLegend">${[n0, n1].map((n, p) => `<span>${pieceSvg(g, p, 8)} ${g.players[p]} × ${n}</span>`).join('')}</div>
    <p class="spFact">${g.fact}</p>
    ${foot(src)}</section>
  <section class="sp">${head('zasady gry')}
    <div class="spRules"><div class="spStart">${mini.outerHTML}${empty ? 'Na początku plansza jest pusta' : 'Ustawienie początkowe' + (waiting ? ' (reszta pionków czeka obok)' : '')}</div>
      <h3>Zasady</h3><p><b>Gracze:</b> ${g.players[0]} i ${g.players[1]}. Zaczynają: ${g.players[0]}.</p>${paperRules(g)}</div>
    <div class="spCut"><h3>✂ Pionki do wycięcia</h3>
      <p>Najlepiej naklej je wcześniej na karton. Zamiast nich możesz użyć guzików, monet, kamyków albo fasoli w dwóch kolorach.${g.marks ? ' ' + g.marks.text : ''}</p>
      <div class="spPieces">${pieceSvg(g, 0, mm).repeat(n0)}${pieceSvg(g, 1, mm).repeat(n1)}</div>${g.marks ? `<div class="spPieces">${mark.repeat(g.marks.n)}</div>` : ''}</div>
    ${foot('Drukuj na A4 w skali 100%, jednostronnie – wtedy wycięcie pionków nie zniszczy planszy.')}</section>`;
}
