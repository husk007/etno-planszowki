
// ===== GRY DODATKOWE (spoza zestawu Etno Warsztatów) =====

// --- 11. Achi (Ghana)
(function () {
  const G = gridGraph(3, 3, 'alq');
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const raw = (s, p) => { if (s.hand[p] > 0) { const o = []; for (let i = 0; i < 9; i++) if (s.b[i] === E) o.push({ clicks: [i], place: i, caps: [] }); return o; } return stepMoves(G, s, p); };
  GAMES.push({
    id: 'achi', extra: true, name: 'Achi', country: 'Ghana', flag: '🇬🇭', G, depth: 8, cap: 120,
    players: ['Złote', 'Zielone'],
    theme: { bg: '#3b2412', card: 'repeating-linear-gradient(90deg,#fcd116 0 16px,#006b3f 16px 26px,#ce1126 26px 34px,#111 34px 40px,#fcd116 40px 56px,#ce1126 56px 62px)', board: '#c9935a', line: '#3b2412', p0: '#fcd116', p1: '#006b3f', ring0: '#7a5c00', ring1: '#fcd116', accent: '#ce1126', ink: '#fff' },
    init() { return { b: Array(9).fill(E), turn: 0, ply: 0, hand: [4, 4], pass: false }; },
    moves(s) { return raw(s, s.turn); },
    apply(s, m) {
      const t = cloneS(s); if (m.place !== undefined) { t.b[m.place] = t.turn; t.hand[t.turn]--; } else { t.b[m.to] = t.b[m.from]; t.b[m.from] = E; }
      t.turn ^= 1; t.ply++; t.pass = false;
      if (!raw(t, t.turn).length && raw(t, t.turn ^ 1).length) { t.turn ^= 1; t.pass = true; }
      return t;
    },
    result(s) {
      for (const L of LINES) { const v = s.b[L[0]]; if (v !== E && v === s.b[L[1]] && v === s.b[L[2]]) return { winner: v, reason: 'trzy pionki w rzędzie' }; }
      if (!this.moves(s).length) return { winner: 2, reason: 'nikt nie może się ruszyć' };
      if (s.ply >= this.cap) return { winner: 2, reason: 'limit ruchów' };
      return null;
    },
    evaluate(s, me) { let v = 0; for (const L of LINES) { let a = 0, o = 0; L.forEach(i => { if (s.b[i] === me) a++; else if (s.b[i] !== E) o++; }); if (!o && a === 2) v += 3; if (!a && o === 2) v -= 3; } if (s.b[4] === me) v += 2; else if (s.b[4] !== E) v -= 2; return v; },
    rules: `<p><b>Plansza:</b> kwadrat 3×3 punkty połączone liniami poziomymi, pionowymi i dwiema przekątnymi. Każdy gracz ma 4 pionki.</p>
<ul><li><b>Faza 1:</b> gracze na zmianę kładą po jednym pionku na wolny punkt – jak w kółko i krzyżyk.</li>
<li><b>Faza 2:</b> gdy wszystkie 8 pionków stoi na planszy, zostaje jedno wolne pole. Gracze na zmianę przesuwają swój pionek wzdłuż linii na to wolne pole.</li>
<li><b>Wygrywa</b> ten, kto ułoży 3 swoje pionki w linii (poziomo, pionowo lub po przekątnej).</li>
<li>Jeśli gracz nie ma żadnego ruchu, traci kolejkę. Trzykrotne powtórzenie pozycji oznacza remis.</li></ul>`,
    fact: 'Gra dzieci z Ghany, często grana kamykami na planszy narysowanej na ziemi. Barwy: tkanina kente i flaga Ghany.'
  });
})();

// --- 12. Mū tōrere (Nowa Zelandia, Maorysi)
(function () {
  const pts = []; for (let i = 0; i < 8; i++) { const a = (22.5 + 45 * i) * Math.PI / 180; pts.push({ x: 2 * Math.cos(a), y: 2 * Math.sin(a) }); }
  pts.push({ x: 0, y: 0 }); const C = 8;
  const edges = []; for (let i = 0; i < 8; i++) { edges.push([i, (i + 1) % 8]); edges.push([i, C]); }
  const G = makeGraph(pts, edges);
  GAMES.push({
    id: 'mutorere', extra: true, name: 'Mū tōrere', country: 'Nowa Zelandia (Maorysi)', flag: '🇳🇿', G, depth: 9, cap: 120,
    players: ['Czarne', 'Białe'],
    theme: { bg: '#1a0d0b', card: 'radial-gradient(circle at 25% 50%,transparent 0 14px,#f2ece0 14px 18px,transparent 18px 26px,#f2ece0 26px 30px,transparent 30px),radial-gradient(circle at 75% 50%,transparent 0 14px,#f2ece0 14px 18px,transparent 18px 26px,#f2ece0 26px 30px,transparent 30px),#a3241e', board: '#efe3cf', line: '#a3241e', p0: '#1b1b1b', p1: '#f7f2e8', ring0: '#a3241e', ring1: '#1b1b1b', accent: '#a3241e', ink: '#fff' },
    init() { const b = Array(9).fill(E); for (let i = 0; i < 4; i++) { b[i] = 0; b[i + 4] = 1; } return { b, turn: 0, ply: 0 }; },
    moves(s) {
      const p = s.turn, op = p ^ 1, o = [], b = s.b;
      for (let i = 0; i < 8; i++) if (b[i] === p) {
        for (const j of [(i + 1) % 8, (i + 7) % 8]) if (b[j] === E) o.push({ clicks: [i, j], from: i, to: j, caps: [] });
        if (b[C] === E && (b[(i + 1) % 8] === op || b[(i + 7) % 8] === op)) o.push({ clicks: [i, C], from: i, to: C, caps: [] });
      }
      if (b[C] === p) for (let j = 0; j < 8; j++) if (b[j] === E) o.push({ clicks: [C, j], from: C, to: j, caps: [] });
      return o;
    },
    apply(s, m) { const t = cloneS(s); t.b[m.to] = t.b[m.from]; t.b[m.from] = E; t.turn ^= 1; t.ply++; return t; },
    result(s) {
      if (!this.moves(s).length) return { winner: s.turn ^ 1, reason: 'przeciwnik został zablokowany' };
      if (s.ply >= this.cap) return { winner: 2, reason: 'limit ruchów' };
      return null;
    },
    evaluate(s, me) { const t = s.turn; const n = this.moves(s).length; return t === me ? n * 0.5 : -n * 0.5; },
    rules: `<p><b>Plansza:</b> ośmioramienna gwiazda. Na końcach ramion są punkty <i>kewai</i>, a w środku punkt <i>pūtahi</i>. Każdy gracz ma 4 pionki ustawione obok siebie na jednej połowie gwiazdy.</p>
<ul><li>Ruch: przesuń jeden pionek na sąsiedni wolny punkt – wzdłuż obwodu gwiazdy, z ramienia do środka albo ze środka na dowolne ramię.</li>
<li><b>Ważne ograniczenie:</b> do środka (pūtahi) można wejść tylko pionkiem, który sąsiaduje na obwodzie z pionkiem przeciwnika.</li>
<li>Nie ma bicia. <b>Wygrywa</b> ten, kto zablokuje przeciwnika tak, że ten nie może wykonać ruchu.</li>
<li>Trzykrotne powtórzenie pozycji oznacza remis.</li></ul>`,
    fact: 'Jedyna tradycyjna gra planszowa Maorysów, znana z okolic East Cape na Wyspie Północnej. Barwy: czerwień, czerń i biel maoryskich wzorów kōwhaiwhai.'
  });
})();

// --- 13. Bagh-chal (Nepal)
(function () {
  const G = gridGraph(5, 5, 'alq');
  GAMES.push({
    id: 'baghchal', extra: true, name: 'Bagh-chal', country: 'Nepal', flag: '🇳🇵', G, depth: 4, cap: 250,
    players: ['Kozy', 'Tygrysy'], icons: ['🐐', '🐯'],
    theme: { bg: '#003893', card: 'linear-gradient(135deg,#dc143c 0 45%,#003893 45% 52%,#dc143c 52% 60%,#f5f5f5 60%)', board: '#f6efe0', line: '#003893', p0: '#f5f5f5', p1: '#dc143c', ring0: '#003893', ring1: '#7a0b20', accent: '#dc143c', ink: '#fff' },
    init() { const b = Array(25).fill(E);[0, 4, 20, 24].forEach(i => b[i] = 1); return { b, turn: 0, ply: 0, hand: [20, 0], caught: 0 }; },
    moves(s) {
      if (s.turn === 0) {
        if (s.hand[0] > 0) { const o = []; for (let i = 0; i < 25; i++) if (s.b[i] === E) o.push({ clicks: [i], place: i, caps: [] }); return o; }
        return stepMoves(G, s, 0);
      }
      const out = stepMoves(G, s, 1);
      for (let i = 0; i < 25; i++) if (s.b[i] === 1) out.push(...jumpSeqs(G, s.b, i, { enemy: v => v === 0, single: true }));
      return out;
    },
    apply(s, m) {
      const t = cloneS(s);
      if (m.place !== undefined) { t.b[m.place] = 0; t.hand[0]--; }
      else { doJump(t, m); t.caught += m.caps.length; }
      t.turn ^= 1; t.ply++; return t;
    },
    result(s) {
      if (s.caught >= 5) return { winner: 1, reason: 'tygrysy zjadły 5 kóz' };
      if (!this.moves(s).length) return s.turn === 1 ? { winner: 0, reason: 'kozy zablokowały wszystkie tygrysy' } : { winner: 1, reason: 'kozy nie mogą się ruszyć' };
      if (s.ply >= this.cap) return { winner: 2, reason: 'limit ruchów' };
      return null;
    },
    evaluate(s, me) {
      let mob = 0, jumps = 0;
      for (let t = 0; t < 25; t++) if (s.b[t] === 1) {
        for (const j of G.adj[t]) if (s.b[j] === E) mob++;
        for (const j of G.jumps[t]) if (s.b[j.over] === 0 && s.b[j.to] === E) jumps++;
      }
      const v = 50 * s.caught + 2 * mob + 8 * jumps;
      return me === 1 ? v : -v;
    },
    rules: `<p><b>Plansza:</b> 5×5 punktów połączonych liniami poziomymi, pionowymi i ukośnymi. Jeden gracz ma <b>4 tygrysy</b>, drugi <b>20 kóz</b>.</p>
<ul><li>Tygrysy stoją na początku w czterech narożnikach. Kozy czekają poza planszą. Zaczynają kozy.</li>
<li><b>Faza 1:</b> w każdej turze kozy stawiają jedną kozę na dowolnym wolnym punkcie, a tygrysy już się ruszają. Kozy mogą chodzić dopiero, gdy wszystkie 20 stoi na planszy.</li>
<li><b>Faza 2:</b> kozy i tygrysy przesuwają się o jedno pole wzdłuż linii na wolny punkt.</li>
<li>Tygrys zjada kozę, przeskakując nad nią wzdłuż linii na wolny punkt tuż za nią (jedna koza na turę). Zjadanie nie jest obowiązkowe. Kozy nie biją.</li>
<li><b>Tygrysy wygrywają</b>, gdy zjedzą 5 kóz. <b>Kozy wygrywają</b>, gdy zablokują wszystkie tygrysy tak, że żaden nie może się ruszyć.</li></ul>`,
    fact: 'Narodowa gra Nepalu – „bagh-chal” znaczy „ruchy tygrysa”. Barwy flagi Nepalu: karmazyn i granat.'
  });
})();

// --- 14. Kono (Korea)
(function () {
  const G = gridGraph(4, 4, 'none');
  GAMES.push({
    id: 'kono', extra: true, name: 'Kono', country: 'Korea', flag: '🇰🇷', G, depth: 6, cap: 200,
    players: ['Czerwone', 'Niebieskie'],
    theme: { bg: '#1c1c1c', card: 'radial-gradient(circle at 50% 50%,#cd2e3a 0 22px,transparent 23px),linear-gradient(0deg,#0047a0 0 50%,transparent 50%),#f5f0e1', board: '#f5f0e1', line: '#1c1c1c', p0: '#cd2e3a', p1: '#0047a0', ring0: '#6e1018', ring1: '#00224d', accent: '#0047a0', ink: '#fff' },
    init() { const b = Array(16).fill(E); for (let i = 0; i < 16; i++) b[i] = G.pts[i].y >= 2 ? 0 : 1; return { b, turn: 0, ply: 0 }; },
    moves(s) {
      const p = s.turn, out = stepMoves(G, s, p);
      for (let i = 0; i < 16; i++) if (s.b[i] === p) for (const j of G.jumps[i]) if (s.b[j.over] === p && s.b[j.to] === (p ^ 1)) out.push({ clicks: [i, j.to], from: i, to: j.to, caps: [j.to] });
      return out;
    },
    apply(s, m) { const t = cloneS(s); t.b[m.from] = E; t.b[m.to] = s.turn; t.turn ^= 1; t.ply++; return t; },
    result(s) {
      for (const p of [0, 1]) if (count(s.b, p) <= 1) return { winner: p ^ 1, reason: 'przeciwnikowi został tylko jeden pionek' };
      if (!this.moves(s).length) return { winner: s.turn ^ 1, reason: 'przeciwnik został zablokowany' };
      if (s.ply >= this.cap) return { winner: 2, reason: 'limit ruchów' };
      return null;
    },
    evaluate(s, me) { return 10 * (count(s.b, me) - count(s.b, me ^ 1)); },
    rules: `<p><b>Plansza:</b> 4×4 punkty połączone liniami poziomymi i pionowymi. Każdy gracz ma 8 pionków, które na starcie wypełniają jego połowę planszy – nie ma wolnych pól.</p>
<ul><li><b>Bicie:</b> pionek przeskakuje nad <b>własnym</b> sąsiednim pionkiem i ląduje na pionku przeciwnika stojącym tuż za nim (w linii prostej, w pionie lub poziomie). Zbity pionek schodzi z planszy. Jedno bicie na turę.</li>
<li>Pierwszy ruch musi być biciem, bo plansza jest pełna.</li>
<li><b>Ruch:</b> zamiast bić, można przesunąć pionek o jedno pole w pionie lub poziomie na wolny punkt. Bicie nie jest obowiązkowe. Nie wolno ruszać się po skosie.</li>
<li><b>Wygrywa</b> ten, kto zostawi przeciwnikowi tylko jeden pionek (bo jednym nie da się już bić) albo go zablokuje.</li></ul>`,
    fact: 'Koreańska gra „nebat gonu” (gra czterech pól), grywana szklanymi kulkami. Barwy: czerwień i błękit z flagi Korei na tle papieru hanji.'
  });
})();

// --- 15. Pong Hau K'i (Chiny)
(function () {
  const pts = [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]].map(([x, y]) => ({ x, y }));
  const G = makeGraph(pts, [[0, 2], [1, 2], [3, 2], [4, 2], [0, 3], [1, 4], [3, 4]]);
  GAMES.push({
    id: 'ponghauki', extra: true, name: "Pong Hau K'i", country: 'Chiny', flag: '🇨🇳', G, depth: 12, cap: 80,
    players: ['Czerwone', 'Złote'],
    theme: { bg: '#8b0000', card: 'radial-gradient(circle at 20% 30%,#ffde00 0 10px,transparent 11px),radial-gradient(circle at 38% 15%,#ffde00 0 4px,transparent 5px),radial-gradient(circle at 42% 35%,#ffde00 0 4px,transparent 5px),#de2910', board: '#f7e8c8', line: '#8b0000', p0: '#de2910', p1: '#ffde00', ring0: '#6b0000', ring1: '#8b6b00', accent: '#de2910', ink: '#fff' },
    init() { const b = Array(5).fill(E); b[3] = 0; b[4] = 0; b[0] = 1; b[1] = 1; return { b, turn: 0, ply: 0 }; },
    moves(s) { return stepMoves(G, s, s.turn); },
    apply(s, m) { const t = cloneS(s); t.b[m.to] = t.b[m.from]; t.b[m.from] = E; t.turn ^= 1; t.ply++; return t; },
    result(s) {
      if (!this.moves(s).length) return { winner: s.turn ^ 1, reason: 'przeciwnik został zablokowany' };
      if (s.ply >= this.cap) return { winner: 2, reason: 'limit ruchów' };
      return null;
    },
    evaluate() { return 0; },
    rules: `<p><b>Plansza:</b> 5 punktów – cztery narożniki i środek. Narożniki łączą się ze środkiem, a boki – poza górnym – łączą narożniki ze sobą. Każdy gracz ma 2 pionki, środek jest pusty.</p>
<ul><li>Gracze na zmianę przesuwają jeden pionek wzdłuż linii na jedyny wolny punkt.</li>
<li>Nie ma bicia. <b>Wygrywa</b> ten, kto zablokuje przeciwnika tak, że ten nie może się ruszyć.</li>
<li>Przy bezbłędnej grze obu stron gra trwa w nieskończoność, dlatego trzykrotne powtórzenie pozycji oznacza remis.</li></ul>`,
    fact: 'Prosta gra dzieci z południowych Chin; w Korei znana jako u-mul go-nu („gra studni”). Barwy flagi Chin: czerwień i złoto.'
  });
})();
