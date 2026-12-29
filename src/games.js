// ===== Silnik wspólny =====
const E = -1;
function norm(dx, dy) { const l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; }
function sameDir(a, b) { return Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6; }
function makeGraph(pts, edges) {
  const n = pts.length, adj = Array.from({ length: n }, () => []);
  edges.forEach(([a, b]) => { if (!adj[a].includes(b)) { adj[a].push(b); adj[b].push(a); } });
  const jumps = Array.from({ length: n }, () => []);
  for (let a = 0; a < n; a++) for (const b of adj[a]) for (const c of adj[b]) {
    if (c === a) continue;
    const d1 = norm(pts[b].x - pts[a].x, pts[b].y - pts[a].y), d2 = norm(pts[c].x - pts[b].x, pts[c].y - pts[b].y);
    if (sameDir(d1, d2)) jumps[a].push({ over: b, to: c, dir: d1 });
  }
  return { pts, edges, adj, jumps, n };
}
// siatka: diag = 'none' | 'alq' ; keep(x,y) filtr pól
function gridGraph(w, h, diag, keep) {
  keep = keep || (() => true);
  const pts = [], idx = {};
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (keep(x, y)) { idx[x + ',' + y] = pts.length; pts.push({ x, y }); }
  const id = (x, y) => idx[x + ',' + y];
  const edges = [];
  for (const p of pts) {
    const a = id(p.x, p.y), r = id(p.x + 1, p.y), d = id(p.x, p.y + 1);
    if (r !== undefined) edges.push([a, r]);
    if (d !== undefined) edges.push([a, d]);
    if (diag === 'alq' && (p.x + p.y) % 2 === 0) {
      const dr = id(p.x + 1, p.y + 1), dl = id(p.x - 1, p.y + 1);
      if (dr !== undefined) edges.push([a, dr]);
      if (dl !== undefined) edges.push([a, dl]);
    }
  }
  const g = makeGraph(pts, edges); g.id = id; return g;
}
const own = v => v === E ? -1 : (v & 1);
function cloneS(s) { const t = Object.assign({}, s); t.b = s.b.slice(); if (s.hand) t.hand = s.hand.slice(); if (s.lost) t.lost = s.lost.slice(); if (s.pend) t.pend = s.pend.slice(); if (s.last) t.last = s.last.map(x => x ? x.slice() : x); return t; }
// sekwencje bić skokiem
function jumpSeqs(G, b, from, o) {
  const res = [], me = b[from];
  (function dfs(pos, bb, path, caps, lastDir) {
    let ext = false;
    if (!(o.single && caps.length)) for (const j of G.jumps[pos]) {
      if (o.straight && lastDir && !sameDir(lastDir, j.dir)) continue;
      if (o.dirOk && !o.dirOk(j, pos)) continue;
      if (bb[j.to] !== E || !o.enemy(bb[j.over])) continue;
      const nb = bb.slice(); nb[pos] = E; nb[j.over] = E; nb[j.to] = me;
      ext = true;
      dfs(j.to, nb, path.concat(j.to), caps.concat(j.over), j.dir);
    }
    if (caps.length && (!o.mustContinue || !ext)) res.push({ clicks: path, from, to: pos, caps });
  })(from, b, [from], [], null);
  return res;
}
function doJump(s, m) { const v = s.b[m.from]; s.b[m.from] = E; m.caps.forEach(c => s.b[c] = E); s.b[m.to] = v; }
function stepMoves(G, s, p, dirOk) {
  const out = [];
  for (let i = 0; i < G.n; i++) if (s.b[i] !== E && own(s.b[i]) === p) for (const j of G.adj[i]) if (s.b[j] === E && (!dirOk || dirOk(i, j))) out.push({ clicks: [i, j], from: i, to: j, caps: [] });
  return out;
}
const count = (b, p) => b.reduce((a, v) => a + (v !== E && own(v) === p ? 1 : 0), 0);
const fwd = (G, p) => (i, j) => { const dy = G.pts[j].y - G.pts[i].y; return p === 0 ? dy <= 1e-9 : dy >= -1e-9; }; // do przodu lub w bok

// ===== Minimax =====
function search(g, s, d, a, bt, me, ctx) {
  const r = g.result(s);
  if (r) return r.winner === 2 ? 0 : (r.winner === me ? 100000 + d : -100000 - d);
  if (d === 0 || ctx.nodes > ctx.limit) return g.evaluate(s, me);
  ctx.nodes++;
  const ms = order(g.moves(s));
  const max = s.turn === me;
  let best = max ? -Infinity : Infinity;
  for (const m of ms) {
    const v = search(g, g.apply(s, m), d - 1, a, bt, me, ctx);
    if (max) { if (v > best) best = v; if (v > a) a = v; } else { if (v < best) best = v; if (v < bt) bt = v; }
    if (a >= bt) break;
  }
  return best;
}
function order(ms) { return ms.slice().sort((x, y) => ((y.caps ? y.caps.length : 0) + (y.rem !== undefined ? 1 : 0)) - ((x.caps ? x.caps.length : 0) + (x.rem !== undefined ? 1 : 0))); }
function aiMove(g, s, level) {
  const ms = g.moves(s); if (!ms.length) return null;
  const me = s.turn;
  if (level === 0 && Math.random() < 0.35) return ms[Math.floor(Math.random() * ms.length)];
  const depth = level === 0 ? 1 : level === 1 ? Math.max(2, g.depth - 2) : g.depth;
  const ctx = { nodes: 0, limit: 60000 };
  let best = -Infinity, bestMs = [];
  for (const m of order(ms)) {
    const v = search(g, g.apply(s, m), depth - 1, -Infinity, Infinity, me, ctx) + Math.random() * 0.01;
    if (v > best + 1e-9) { best = v; bestMs = [m]; }
  }
  return bestMs[0];
}

// ===== GRY =====
const GAMES = [];

// --- 1. Szisima (Kenia)
(function () {
  const pts = [];
  for (let i = 0; i < 8; i++) { const a = (-90 + 45 * i) * Math.PI / 180; pts.push({ x: 2 * Math.cos(a), y: 2 * Math.sin(a) }); }
  pts.push({ x: 0, y: 0 });
  const edges = []; for (let i = 0; i < 8; i++) { edges.push([i, (i + 1) % 8]); edges.push([i, 8]); }
  const G = makeGraph(pts, edges);
  const line = (b, p) => { if (b[8] !== p) return false; for (let i = 0; i < 4; i++) if (b[i] === p && b[i + 4] === p) return true; return false; };
  GAMES.push({
    id: 'szisima', name: 'Szisima', country: 'Kenia', flag: '🇰🇪', G, depth: 7, cap: 120,
    players: ['Czarne', 'Czerwone'],
    theme: { bg: '#0b3d1f', card: 'linear-gradient(135deg,#000 0 25%,#fff 25% 28%,#bb0000 28% 72%,#fff 72% 75%,#006600 75%)', board: '#e9d8a6', line: '#3b2412', p0: '#111', p1: '#bb0000', ring0: '#fff', ring1: '#fff', accent: '#bb0000', ink: '#fff' },
    init() { const b = Array(9).fill(E);[3, 4, 5].forEach(i => b[i] = 0);[7, 0, 1].forEach(i => b[i] = 1); return { b, turn: 0, ply: 0 }; },
    moves(s) { return stepMoves(G, s, s.turn); },
    apply(s, m) { const t = cloneS(s); t.b[m.to] = t.b[m.from]; t.b[m.from] = E; t.turn ^= 1; t.ply++; return t; },
    result(s) {
      for (const p of [0, 1]) if (line(s.b, p)) return { winner: p, reason: 'trzy pionki w jednej linii przez środek planszy' };
      if (!this.moves(s).length) return { winner: s.turn ^ 1, reason: 'przeciwnik nie może wykonać ruchu' };
      if (s.ply >= this.cap) return { winner: 2, reason: 'limit ruchów' };
      return null;
    },
    evaluate(s, me) {
      const op = me ^ 1; let v = 0; const b = s.b;
      if (b[8] === me) v += 6; else if (b[8] === op) v -= 6;
      for (let i = 0; i < 4; i++) { const a = b[i], c = b[i + 4]; if ((a === me && c !== op) || (c === me && a !== op)) v += b[8] !== op ? 1 : 0; if ((a === op && c !== me) || (c === op && a !== me)) v -= b[8] !== me ? 1 : 0; }
      return v;
    },
    rules: `<p><b>Plansza:</b> ośmiokąt z 8 punktami na obwodzie i punktem w środku (nazywanym <i>szisima</i> – „źródło wody”). Każdy gracz ma 3 pionki ustawione na trzech sąsiednich punktach po przeciwnych stronach planszy.</p>
<ul><li>Gracze ruszają się na zmianę, przesuwając jeden pionek o jedno pole wzdłuż linii (po obwodzie albo do/z środka) na wolny punkt.</li>
<li>Nie ma bicia ani przeskakiwania.</li>
<li><b>Wygrywa</b> ten, kto ustawi swoje 3 pionki w jednej prostej linii przechodzącej przez środek.</li>
<li>Remis: trzykrotne powtórzenie pozycji lub 120 ruchów bez rozstrzygnięcia.</li></ul>`,
    fact: 'Gra dzieci z plemienia Tiriki w zachodniej Kenii. Kolory planszy nawiązują do flagi Kenii.'
  });
})();

// --- 2. Felli (Maroko)
(function () {
  const pts = [[0, 0], [2, 0], [4, 0], [1, 1], [2, 1], [3, 1], [2, 2], [1, 3], [2, 3], [3, 3], [0, 4], [2, 4], [4, 4]].map(([x, y]) => ({ x, y }));
  const edges = [[0, 1], [1, 2], [3, 4], [4, 5], [0, 3], [3, 6], [2, 5], [5, 6], [1, 4], [4, 6], [6, 7], [7, 10], [6, 9], [9, 12], [6, 8], [8, 11], [7, 8], [8, 9], [10, 11], [11, 12]];
  const G = makeGraph(pts, edges);
  GAMES.push({
    id: 'felli', name: 'Felli', country: 'Maroko', flag: '🇲🇦', G, depth: 6, cap: 160,
    players: ['Zielone', 'Czerwone'],
    theme: { bg: '#5a1010', card: 'radial-gradient(circle at 50% 50%,#006233 0 18%,transparent 19%),#c1272d', board: '#f2e2c4', line: '#1d5c8a', p0: '#006233', p1: '#c1272d', ring0: '#f5d58a', ring1: '#f5d58a', accent: '#006233', ink: '#fff' },
    init() { const b = Array(13).fill(E); for (let i = 7; i < 13; i++) b[i] = 0; for (let i = 0; i < 6; i++) b[i] = 1; return { b, turn: 0, ply: 0 }; },
    moves(s) {
      const out = stepMoves(G, s, s.turn), en = v => v !== E && own(v) !== s.turn;
      for (let i = 0; i < G.n; i++) if (s.b[i] === s.turn) out.push(...jumpSeqs(G, s.b, i, { enemy: en }));
      return out;
    },
    apply(s, m) { const t = cloneS(s); doJump(t, m); t.turn ^= 1; t.ply++; return t; },
    result(s) {
      for (const p of [0, 1]) if (!count(s.b, p)) return { winner: p ^ 1, reason: 'zbite wszystkie pionki przeciwnika' };
      if (!this.moves(s).length) return { winner: s.turn ^ 1, reason: 'przeciwnik został zablokowany' };
      if (s.ply >= this.cap) return { winner: 2, reason: 'limit ruchów' };
      return null;
    },
    evaluate(s, me) { return 10 * (count(s.b, me) - count(s.b, me ^ 1)) + (s.b[6] === me ? 1 : s.b[6] === (me ^ 1) ? -1 : 0); },
    rules: `<p><b>Plansza:</b> dwa trójkąty połączone wierzchołkami („klepsydra”), 13 punktów. Każdy gracz ma 6 pionków w „swoim” trójkącie, środek jest pusty.</p>
<ul><li>Ruch: jeden pionek o jedno pole wzdłuż linii na wolny punkt – w dowolnym kierunku (także do tyłu i w bok).</li>
<li>Bicie: przeskok nad sąsiednim pionkiem przeciwnika na wolny punkt tuż za nim, po prostej linii (jak w warcabach). Zbity pionek schodzi z planszy.</li>
<li>Można bić wielokrotnie w jednym ruchu (kolejne skoki tym samym pionkiem) – możesz też zakończyć serię wcześniej przyciskiem „Zakończ ruch”.</li>
<li>Bicie nie jest obowiązkowe.</li>
<li><b>Wygrywa</b> ten, kto zbije wszystkie pionki przeciwnika albo go zablokuje.</li></ul>`,
    fact: 'Najmniejsza z gier rodziny alquerque. Barwy: czerwień i zieleń flagi Maroka, niebieski jak marokańskie kafle zellige.'
  });
})();

// --- 3. Len Czoa (Tajlandia)
(function () {
  const k = 1.25;
  const raw = [[2, 0], [4 / 3, 1], [2, 1], [8 / 3, 1], [2 / 3, 2], [2, 2], [10 / 3, 2], [0, 3], [2, 3], [4, 3]];
  const pts = raw.map(([x, y]) => ({ x: x * k, y }));
  const edges = [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [1, 4], [2, 5], [3, 6], [4, 5], [5, 6], [4, 7], [5, 8], [6, 9], [7, 8], [8, 9]];
  const G = makeGraph(pts, edges);
  GAMES.push({
    id: 'lenczoa', name: 'Len Czoa', country: 'Tajlandia', flag: '🇹🇭', G, depth: 8, cap: 150,
    players: ['Lamparty', 'Tygrys'], icons: ['🐆', '🐯'],
    theme: { bg: '#241d4f', card: 'linear-gradient(180deg,#a51931 0 17%,#f4f5f8 17% 33%,#2d2a4a 33% 67%,#f4f5f8 67% 83%,#a51931 83%)', board: '#f4f5f8', line: '#2d2a4a', p0: '#e8b923', p1: '#a51931', ring0: '#2d2a4a', ring1: '#e8b923', accent: '#a51931', ink: '#fff' },
    init() { const b = Array(10).fill(E); b[0] = 1; return { b, turn: 0, ply: 0, hand: [6, 0], caught: 0 }; },
    moves(s) {
      if (s.turn === 0) {
        if (s.hand[0] > 0) { const o = []; for (let i = 0; i < 10; i++) if (s.b[i] === E) o.push({ clicks: [i], place: i, caps: [] }); return o; }
        return stepMoves(G, s, 0);
      }
      const t = s.b.indexOf(1), out = stepMoves(G, s, 1);
      out.push(...jumpSeqs(G, s.b, t, { enemy: v => v === 0, single: true }));
      return out;
    },
    apply(s, m) {
      const t = cloneS(s);
      if (m.place !== undefined) { t.b[m.place] = 0; t.hand[0]--; }
      else { doJump(t, m); t.caught += m.caps.length; }
      t.turn ^= 1; t.ply++; return t;
    },
    result(s) {
      if (s.caught >= 3) return { winner: 1, reason: 'tygrys zjadł 3 lamparty' };
      if (!this.moves(s).length) return s.turn === 1 ? { winner: 0, reason: 'tygrys został osaczony' } : { winner: 1, reason: 'lamparty nie mogą się ruszyć' };
      if (s.ply >= this.cap) return { winner: 2, reason: 'limit ruchów' };
      return null;
    },
    evaluate(s, me) {
      const t = s.b.indexOf(1); let mob = 0; for (const j of G.adj[t]) if (s.b[j] === E) mob++;
      let jumps = 0; for (const j of G.jumps[t]) if (s.b[j.over] === 0 && s.b[j.to] === E) jumps++;
      const v = 40 * s.caught + 4 * mob + 6 * jumps;
      return me === 1 ? v : -v;
    },
    rules: `<p><b>Plansza:</b> trójkąt przecięty dwiema liniami poziomymi i jedną pionową – 10 punktów. Jeden gracz ma <b>tygrysa</b>, drugi <b>6 lampartów</b>.</p>
<ul><li>Tygrys stoi na początku na szczycie trójkąta. Zaczynają lamparty.</li>
<li>Lamparty w każdej turze dokładają po jednym pionku na dowolny wolny punkt. Dopiero gdy wszystkie 6 są na planszy, mogą się przesuwać o jedno pole wzdłuż linii. Lamparty nie biją.</li>
<li>Tygrys rusza się od początku: o jedno pole wzdłuż linii albo bije, przeskakując nad sąsiednim lampartem na wolny punkt tuż za nim (jedno bicie na turę, bicie nieobowiązkowe).</li>
<li><b>Tygrys wygrywa</b>, gdy zje 3 lamparty. <b>Lamparty wygrywają</b>, gdy osaczą tygrysa tak, że nie może się ruszyć.</li></ul>`,
    fact: 'Opisana w 1839 r. przez kapitana Jamesa Lowa. Kolory: czerwień, biel i granat flagi Tajlandii, złoto jak zdobienia świątyń.'
  });
})();

// --- 4. Pikaria (Pueblo, USA)
(function () {
  const pts = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) pts.push({ x: 2 * c, y: 2 * r });
  [[1, 1], [3, 1], [1, 3], [3, 3]].forEach(([x, y]) => pts.push({ x, y }));
  const edges = [[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8], [0, 3], [3, 6], [1, 4], [4, 7], [2, 5], [5, 8],
    [0, 9], [9, 4], [4, 12], [12, 8], [2, 10], [10, 4], [4, 11], [11, 6], [1, 9], [9, 3], [1, 10], [10, 5], [3, 11], [11, 7], [5, 12], [12, 7]];
  const G = makeGraph(pts, edges);
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 9, 4], [9, 4, 12], [4, 12, 8], [2, 10, 4], [10, 4, 11], [4, 11, 6], [1, 9, 3], [1, 10, 5], [3, 11, 7], [5, 12, 7]];
  GAMES.push({
    id: 'pikaria', name: 'Pikaria', country: 'USA – Indianie Pueblo', flag: '🏜️', G, depth: 7, cap: 100,
    players: ['Turkusowe', 'Terakota'],
    theme: { bg: '#6b3a1e', card: 'repeating-linear-gradient(45deg,#c8553d 0 14px,#f2d0a4 14px 28px,#2a9d8f 28px 42px,#f2d0a4 42px 56px)', board: '#f2d0a4', line: '#5b2a12', p0: '#2a9d8f', p1: '#c8553d', ring0: '#173f3a', ring1: '#5b2a12', accent: '#2a9d8f', ink: '#fff' },
    LINES,
    init() { return { b: Array(13).fill(E), turn: 0, ply: 0, hand: [3, 3] }; },
    moves(s) {
      if (s.hand[s.turn] > 0) { const o = []; for (let i = 0; i < 13; i++) if (s.b[i] === E) o.push({ clicks: [i], place: i, caps: [] }); return o; }
      return stepMoves(G, s, s.turn);
    },
    apply(s, m) { const t = cloneS(s); if (m.place !== undefined) { t.b[m.place] = t.turn; t.hand[t.turn]--; } else { t.b[m.to] = t.b[m.from]; t.b[m.from] = E; } t.turn ^= 1; t.ply++; return t; },
    result(s) {
      for (const L of LINES) { const v = s.b[L[0]]; if (v !== E && v === s.b[L[1]] && v === s.b[L[2]]) return { winner: v, reason: 'trzy pionki w rzędzie' }; }
      if (!this.moves(s).length) return { winner: 2, reason: 'gracz nie może się ruszyć – remis' };
      if (s.ply >= this.cap) return { winner: 2, reason: 'limit ruchów' };
      return null;
    },
    evaluate(s, me) { let v = 0; for (const L of LINES) { let a = 0, o = 0; L.forEach(i => { if (s.b[i] === me) a++; else if (s.b[i] !== E) o++; }); if (!o && a === 2) v += 3; if (!a && o === 2) v -= 3; } if (s.b[4] === me) v += 1; return v; },
    rules: `<p><b>Plansza:</b> kwadrat 2×2 pola z przekątnymi – 13 punktów przecięcia. Każdy gracz ma 3 pionki.</p>
<ul><li><b>Faza 1 – rozstawianie:</b> gracze na zmianę kładą po jednym pionku na dowolny wolny punkt.</li>
<li><b>Faza 2 – ruchy:</b> gdy wszystkie pionki są na planszy, gracze na zmianę przesuwają jeden pionek o jedno pole wzdłuż linii na wolny punkt.</li>
<li><b>Wygrywa</b> ten, kto ustawi 3 pionki w rzędzie (poziomo, pionowo lub po skosie, bez przerw) – w dowolnej fazie gry.</li>
<li>Gdy gracz nie może się ruszyć albo pozycja powtórzy się 3 razy – remis.</li></ul>`,
    fact: 'Gra Indian Pueblo (Zuni) z południowego zachodu USA. Turkus i terakota jak w ceramice i biżuterii Pueblo.'
  });
})();

// --- 5. Sidża / Seega (Afryka Północna)
(function () {
  const G = gridGraph(5, 5, 'none'); const C = 12;
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function capsAt(b, q, p) {
    const out = [], { x, y } = G.pts[q];
    for (const [dx, dy] of DIRS) {
      const n = G.id(x + dx, y + dy), f = G.id(x + 2 * dx, y + 2 * dy);
      if (n === undefined || f === undefined || n === C) continue;
      if (b[n] === (p ^ 1) && b[f] === p) out.push(n);
    }
    return out;
  }
  function rawMoves(s, p, onlyCap) {
    const o = [];
    for (let i = 0; i < 25; i++) if (s.b[i] === p) for (const j of G.adj[i]) if (s.b[j] === E) {
      const nb = s.b.slice(); nb[i] = E; nb[j] = p; const caps = capsAt(nb, j, p);
      if (!onlyCap || caps.length) o.push({ clicks: [i, j], from: i, to: j, caps });
    }
    return o;
  }
  function unblock(t) { // zablokowany gracz – ruch przechodzi na przeciwnika
    if (!rawMoves(t, t.turn, false).length && count(t.b, t.turn) > 0 && rawMoves(t, t.turn ^ 1, false).length) { t.turn ^= 1; t.pass = true; }
  }
  GAMES.push({
    id: 'sidza', name: 'Sidża', country: 'Afryka Północna (Egipt)', flag: '🇪🇬', G, depth: 4, cap: 220,
    players: ['Czarne', 'Złote'],
    theme: { bg: '#1c2e4a', card: 'repeating-linear-gradient(90deg,#1c3f7a 0 10px,#d4a017 10px 20px,#c09a5b 20px 30px)', board: '#e0c48c', line: '#6b4a1c', p0: '#1b1b1b', p1: '#d4a017', ring0: '#d4a017', ring1: '#6b4a1c', accent: '#1c3f7a', ink: '#fff' },
    cells: true, center: C,
    init() { return { b: Array(25).fill(E), turn: 0, ply: 0, hand: [12, 12], sub: 0, phase: 'place', cont: false, pass: false }; },
    moves(s) {
      if (s.phase === 'place') { const o = []; for (let i = 0; i < 25; i++) if (i !== C && s.b[i] === E) o.push({ clicks: [i], place: i, caps: [] }); return o; }
      return rawMoves(s, s.turn, s.cont);
    },
    apply(s, m) {
      const t = cloneS(s); t.ply++;
      if (m.place !== undefined) {
        t.b[m.place] = t.turn; t.hand[t.turn]--; t.sub++;
        if (t.hand[0] === 0 && t.hand[1] === 0) { t.phase = 'move'; t.turn = 1; t.sub = 0; unblock(t); }
        else if (t.sub === 2) { t.sub = 0; t.turn ^= 1; }
        return t;
      }
      t.b[m.to] = t.b[m.from]; t.b[m.from] = E; m.caps.forEach(c => t.b[c] = E);
      t.pass = false;
      if (m.caps.length && count(t.b, t.turn ^ 1) > 0 && rawMoves(t, t.turn, true).length) { t.cont = true; return t; }
      t.cont = false; t.turn ^= 1; unblock(t);
      return t;
    },
    result(s) {
      if (s.phase === 'place') return null;
      for (const p of [0, 1]) if (!count(s.b, p)) return { winner: p ^ 1, reason: 'zbite wszystkie pionki przeciwnika' };
      const byCount = (why) => { const a = count(s.b, 0), c = count(s.b, 1); return { winner: a > c ? 0 : c > a ? 1 : 2, reason: why + ' – decyduje liczba pionków (' + a + ':' + c + ')' }; };
      if (!rawMoves(s, s.turn, s.cont).length) return byCount('nikt nie może się ruszyć');
      if (s.ply >= this.cap) return byCount('limit ruchów');
      return null;
    },
    evaluate(s, me) {
      if (s.phase === 'place') { let v = 0; for (let i = 0; i < 25; i++) if (s.b[i] !== E) { const { x, y } = G.pts[i]; const edge = (x === 0 || x === 4) + (y === 0 || y === 4); v += (s.b[i] === me ? 1 : -1) * edge; } return v; }
      return 10 * (count(s.b, me) - count(s.b, me ^ 1)) + 0.3 * (rawMoves(s, me, false).length - rawMoves(s, me ^ 1, false).length);
    },
    rules: `<p><b>Plansza:</b> 5×5 pól, każdy gracz ma 12 pionków. Środkowe pole jest wyróżnione.</p>
<ul><li><b>Rozstawianie:</b> gracze na zmianę kładą po <b>dwa</b> pionki na dowolne wolne pola – oprócz środka. Plansza zapełnia się całkowicie, tylko środek zostaje pusty.</li>
<li><b>Ruchy:</b> zaczyna gracz, który rozstawiał jako drugi (pierwszy ruch zawsze prowadzi na środek). Pionek przesuwa się o jedno pole w pionie lub poziomie (nie po skosie).</li>
<li><b>Bicie „w kleszcze”:</b> jeśli po twoim ruchu pionek przeciwnika znajdzie się między dwoma twoimi (w pionie lub poziomie), zostaje zbity. Jednym ruchem można zbić kilka pionków.</li>
<li>Wejście między dwa pionki przeciwnika jest bezpieczne. Pionek stojący na środku nie może zostać zbity.</li>
<li>Jeśli po biciu możesz zbić znowu – grasz dalej (tylko ruchami bijącymi).</li>
<li>Gdy gracz nie ma ruchu, ruch wykonuje ponownie przeciwnik, otwierając grę.</li>
<li><b>Wygrywa</b> ten, kto zbije wszystkie pionki przeciwnika. Gdy nikt nie może się ruszyć albo minie limit ruchów – wygrywa ten, kto ma więcej pionków.</li></ul>`,
    fact: 'Opisana w XIX w. przez Edwarda Lane’a u egipskich fellahów; plansze rysowano w piasku. Barwy: złoto, lapis-lazuli i piasek.'
  });
})();

// --- 6. Młynek (Rzym)
(function () {
  const P = [[0, 0], [3, 0], [6, 0], [1, 1], [3, 1], [5, 1], [2, 2], [3, 2], [4, 2], [0, 3], [1, 3], [2, 3], [4, 3], [5, 3], [6, 3], [2, 4], [3, 4], [4, 4], [1, 5], [3, 5], [5, 5], [0, 6], [3, 6], [6, 6]];
  const MILLS = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [9, 10, 11], [12, 13, 14], [15, 16, 17], [18, 19, 20], [21, 22, 23], [0, 9, 21], [3, 10, 18], [6, 11, 15], [1, 4, 7], [16, 19, 22], [8, 12, 17], [5, 13, 20], [2, 14, 23]];
  const edges = []; MILLS.forEach(m => { edges.push([m[0], m[1]]); edges.push([m[1], m[2]]); });
  const G = makeGraph(P.map(([x, y]) => ({ x, y })), edges);
  const inMill = (b, i) => b[i] !== E && MILLS.some(m => m.includes(i) && m.every(k => b[k] === b[i]));
  const onB = (b, p) => count(b, p);
  function removals(b, p) { const op = p ^ 1, all = []; for (let i = 0; i < 24; i++) if (b[i] === op) all.push(i); const free = all.filter(i => !inMill(b, i)); return free.length ? free : all; }
  GAMES.push({
    id: 'mlynek', name: 'Młynek', country: 'Rzym', flag: '🏛️', G, depth: 4, cap: 200,
    players: ['Białe', 'Purpurowe'],
    theme: { bg: '#3d1033', card: 'linear-gradient(135deg,#6a1b5a 0 40%,#d4af37 40% 46%,#f3efe6 46%)', board: '#f3efe6', line: '#6a1b5a', p0: '#fbfaf7', p1: '#6a1b5a', ring0: '#9a8f7a', ring1: '#d4af37', accent: '#d4af37', ink: '#fff' },
    MILLS,
    init() { return { b: Array(24).fill(E), turn: 0, ply: 0, hand: [9, 9] }; },
    moves(s) {
      const p = s.turn, out = [], b = s.b;
      const add = (from, to) => {
        const nb = b.slice(); if (from !== undefined) nb[from] = E; nb[to] = p;
        if (inMill(nb, to)) removals(nb, p).forEach(r => out.push({ clicks: from === undefined ? [to, r] : [from, to, r], from, to, rem: r, caps: [r] }));
        else out.push({ clicks: from === undefined ? [to] : [from, to], from, to, caps: [] });
      };
      if (s.hand[p] > 0) { for (let i = 0; i < 24; i++) if (b[i] === E) add(undefined, i); return out; }
      const fly = onB(b, p) === 3;
      for (let i = 0; i < 24; i++) if (b[i] === p) {
        const targets = fly ? [...Array(24).keys()].filter(j => b[j] === E) : G.adj[i].filter(j => b[j] === E);
        targets.forEach(j => add(i, j));
      }
      return out;
    },
    apply(s, m) { const t = cloneS(s); if (m.from === undefined) t.hand[t.turn]--; else t.b[m.from] = E; t.b[m.to] = t.turn; if (m.rem !== undefined) t.b[m.rem] = E; t.turn ^= 1; t.ply++; return t; },
    result(s) {
      for (const p of [0, 1]) if (s.hand[p] === 0 && onB(s.b, p) < 3) return { winner: p ^ 1, reason: 'przeciwnikowi zostały tylko 2 pionki' };
      if (!this.moves(s).length) return { winner: s.turn ^ 1, reason: 'przeciwnik został zablokowany' };
      if (s.ply >= this.cap) return { winner: 2, reason: 'limit ruchów' };
      return null;
    },
    evaluate(s, me) {
      const op = me ^ 1; let v = 12 * ((onB(s.b, me) + s.hand[me]) - (onB(s.b, op) + s.hand[op]));
      for (const m of MILLS) { let a = 0, o = 0; m.forEach(i => { if (s.b[i] === me) a++; else if (s.b[i] === op) o++; }); if (a === 2 && !o) v += 2; if (o === 2 && !a) v -= 2; }
      return v;
    },
    rules: `<p><b>Plansza:</b> trzy kwadraty połączone liniami – 24 punkty. Każdy gracz ma 9 pionków.</p>
<ul><li><b>Faza 1:</b> gracze na zmianę kładą po jednym pionku na wolny punkt.</li>
<li><b>Faza 2:</b> gdy pionki się skończą, gracz przesuwa swój pionek o jedno pole wzdłuż linii na wolny punkt.</li>
<li><b>Młynek</b> to 3 pionki jednego gracza w jednej linii. Kto ułoży młynek, zabiera z planszy jeden pionek przeciwnika – ale nie z jego młynka (chyba że wszystkie są w młynkach).</li>
<li><b>Skoki:</b> gdy graczowi zostaną 3 pionki, może przenosić je na dowolny wolny punkt.</li>
<li><b>Wygrywa</b> ten, kto zostawi przeciwnikowi tylko 2 pionki albo go zablokuje.</li></ul>`,
    fact: 'Plansze do gier z rodziny młynka ryto w kamieniu już w starożytnym Rzymie. Barwy: cesarska purpura, złoto i marmur.'
  });
})();

// --- 7. Alquerque (Arabia)
(function () {
  const G = gridGraph(5, 5, 'alq');
  GAMES.push({
    id: 'alquerque', name: 'Alquerque', country: 'Arabia', flag: '🕌', G, depth: 5, cap: 200,
    players: ['Zielone', 'Złote'],
    theme: { bg: '#0d3b2e', card: 'conic-gradient(from 45deg,#0f6b4f 0 25%,#d4af37 0 50%,#0f6b4f 0 75%,#d4af37 0)', board: '#f6efdc', line: '#0f6b4f', p0: '#0f6b4f', p1: '#d4af37', ring0: '#e7d9a8', ring1: '#6d5512', accent: '#d4af37', ink: '#fff' },
    init() {
      const b = Array(25).fill(E);
      for (let y = 3; y < 5; y++) for (let x = 0; x < 5; x++) b[G.id(x, y)] = 0;
      for (let y = 0; y < 2; y++) for (let x = 0; x < 5; x++) b[G.id(x, y)] = 1;
      b[G.id(3, 2)] = 0; b[G.id(4, 2)] = 0; b[G.id(0, 2)] = 1; b[G.id(1, 2)] = 1;
      return { b, turn: 0, ply: 0 };
    },
    moves(s) {
      const p = s.turn, caps = [];
      for (let i = 0; i < 25; i++) if (s.b[i] === p) caps.push(...jumpSeqs(G, s.b, i, { enemy: v => v === (p ^ 1), mustContinue: true }));
      if (caps.length) return caps;
      return stepMoves(G, s, p, fwd(G, p));
    },
    apply(s, m) { const t = cloneS(s); doJump(t, m); t.turn ^= 1; t.ply++; return t; },
    result(s) {
      for (const p of [0, 1]) if (!count(s.b, p)) return { winner: p ^ 1, reason: 'zbite wszystkie pionki przeciwnika' };
      if (!this.moves(s).length) return { winner: s.turn ^ 1, reason: 'przeciwnik został zablokowany' };
      if (s.ply >= this.cap) return { winner: 2, reason: 'limit ruchów' };
      return null;
    },
    evaluate(s, me) { return 10 * (count(s.b, me) - count(s.b, me ^ 1)); },
    rules: `<p><b>Plansza:</b> 5×5 punktów połączonych liniami poziomymi, pionowymi i ukośnymi. Każdy gracz ma 12 pionków; wolny jest tylko środek.</p>
<ul><li>Ruch: pionek przesuwa się o jedno pole wzdłuż linii na wolny punkt – do przodu, po skosie do przodu albo w bok. <b>Nie wolno cofać się</b> zwykłym ruchem.</li>
<li>Bicie: przeskok nad sąsiednim pionkiem przeciwnika na wolny punkt tuż za nim, wzdłuż linii, w dowolnym kierunku.</li>
<li><b>Bicie jest obowiązkowe.</b> Jeśli po skoku możliwy jest kolejny – trzeba go wykonać (bicie wielokrotne).</li>
<li><b>Wygrywa</b> ten, kto zbije wszystkie pionki przeciwnika albo go zablokuje.</li></ul>`,
    fact: 'Opisana w XIII-wiecznej „Księdze gier” Alfonsa X; nazwa pochodzi od arabskiego al-qirkat. Przodek warcabów. Barwy: zieleń i złoto arabskiej ornamentyki.'
  });
})();

// --- 8. Konane (Hawaje)
(function () {
  const N = 6, G = gridGraph(N, N, 'none');
  GAMES.push({
    id: 'konane', name: 'Konane', country: 'Hawaje', flag: '🌺', G, depth: 5, cap: 400,
    players: ['Czarne', 'Białe'],
    theme: { bg: '#073b4c', card: 'linear-gradient(160deg,#118ab2 0 45%,#ef476f 45% 55%,#3a2a1e 55%)', board: '#8b5a2b', line: '#3a2a1e', p0: '#1a1a1a', p1: '#f8f4ec', ring0: '#555', ring1: '#bba', accent: '#ef476f', ink: '#fff', holes: true },
    init() { const b = []; for (let i = 0; i < N * N; i++) { const { x, y } = G.pts[i]; b.push((x + y) % 2); } return { b, turn: 0, ply: 0, phase: 'open1' }; },
    moves(s) {
      const p = s.turn;
      if (s.phase === 'open1') { const c = [G.id(0, 0), G.id(N - 1, N - 1), G.id(2, 2), G.id(3, 3)]; return c.filter(i => s.b[i] === 0).map(i => ({ clicks: [i], remove: i, caps: [] })); }
      if (s.phase === 'open2') { const e = s.b.indexOf(E); return G.adj[e].filter(i => s.b[i] === 1).map(i => ({ clicks: [i], remove: i, caps: [] })); }
      const out = [];
      for (let i = 0; i < N * N; i++) if (s.b[i] === p) out.push(...jumpSeqs(G, s.b, i, { enemy: v => v === (p ^ 1), straight: true }));
      return out;
    },
    apply(s, m) {
      const t = cloneS(s); t.ply++;
      if (m.remove !== undefined) { t.b[m.remove] = E; t.phase = t.phase === 'open1' ? 'open2' : 'play'; t.turn ^= 1; return t; }
      doJump(t, m); t.turn ^= 1; return t;
    },
    result(s) { if (!this.moves(s).length) return { winner: s.turn ^ 1, reason: 'przeciwnik nie ma już żadnego skoku' }; return null; },
    evaluate(s, me) {
      if (s.phase !== 'play') return 0;
      const mob = p => { let c = 0; for (let i = 0; i < N * N; i++) if (s.b[i] === p) for (const j of G.jumps[i]) if (s.b[j.over] === (p ^ 1) && s.b[j.to] === E) c++; return c; };
      return 3 * (mob(me) - mob(me ^ 1));
    },
    rules: `<p><b>Plansza:</b> 6×6 dołków (tradycyjnie bywa większa) całkowicie wypełnionych na przemian czarnymi i białymi kamykami.</p>
<ul><li><b>Otwarcie:</b> czarne zdejmują jeden swój kamyk ze środka planszy albo z narożnika. Potem białe zdejmują jeden swój kamyk sąsiadujący (w pionie lub poziomie) z powstałą dziurą.</li>
<li><b>Ruch = bicie:</b> kamyk przeskakuje w pionie lub poziomie nad sąsiednim kamykiem przeciwnika na pusty dołek tuż za nim. Zbity kamyk schodzi z planszy.</li>
<li>W jednym ruchu można wykonać kilka skoków, ale <b>tylko w tym samym kierunku</b>. Kontynuacja nie jest obowiązkowa (przycisk „Zakończ ruch”).</li>
<li>Nie ma ruchów bez bicia. <b>Przegrywa</b> gracz, który w swojej turze nie może wykonać żadnego skoku.</li></ul>`,
    fact: 'Tradycyjna gra Hawajczyków grana czarnymi kamykami lawy i białymi kamykami koralowymi na kamiennej płycie (papamū). Barwy: ocean, kwiat hibiskusa i drewno koa.'
  });
})();

// --- 9. Halatafl (Islandia)
(function () {
  const keep = (x, y) => (y >= 2 && y <= 4) || (x >= 2 && x <= 4);
  const G = gridGraph(7, 7, 'alq', keep);
  const PEN = []; for (let y = 0; y < 3; y++) for (let x = 2; x < 5; x++) PEN.push(G.id(x, y));
  const S = 0, F = 1;
  const sheepDir = (i, j) => { const a = G.pts[i], b = G.pts[j]; const dx = b.x - a.x, dy = b.y - a.y; return (dx === 0 && dy === -1) || (dy === 0 && Math.abs(dx) === 1); };
  GAMES.push({
    id: 'halatafl', name: 'Halatafl', country: 'Islandia', flag: '🇮🇸', G, depth: 4, cap: 250,
    players: ['Owce', 'Lisy'], icons: ['🐑', '🦊'],
    theme: { bg: '#02529c', card: 'linear-gradient(90deg,transparent 0 30%,#fff 30% 34%,#dc1e35 34% 42%,#fff 42% 46%,transparent 46%),linear-gradient(0deg,transparent 0 38%,#fff 38% 43%,#dc1e35 43% 57%,#fff 57% 62%,transparent 62%),#02529c', board: '#e8eef5', line: '#02529c', p0: '#ffffff', p1: '#dc1e35', ring0: '#02529c', ring1: '#7a0f1c', accent: '#dc1e35', ink: '#fff' },
    PEN,
    init() {
      const b = Array(G.n).fill(E);
      for (let y = 3; y < 7; y++) for (let x = 0; x < 7; x++) { const i = G.id(x, y); if (i !== undefined) b[i] = S; }
      b[G.id(2, 2)] = F; b[G.id(4, 2)] = F;
      return { b, turn: 0, ply: 0 };
    },
    moves(s) {
      if (s.turn === S) return stepMoves(G, s, S, sheepDir);
      const caps = []; for (let i = 0; i < G.n; i++) if (s.b[i] === F) caps.push(...jumpSeqs(G, s.b, i, { enemy: v => v === S, mustContinue: true }));
      return caps.length ? caps : stepMoves(G, s, F);
    },
    apply(s, m) { const t = cloneS(s); doJump(t, m); t.turn ^= 1; t.ply++; return t; },
    result(s) {
      if (PEN.every(i => s.b[i] === S)) return { winner: S, reason: 'owce zapełniły zagrodę' };
      if (count(s.b, S) < 9) return { winner: F, reason: 'zostało za mało owiec, by zapełnić zagrodę' };
      if (!this.moves(s).length) return s.turn === F ? { winner: S, reason: 'lisy zostały osaczone' } : { winner: F, reason: 'owce nie mogą się ruszyć' };
      if (s.ply >= this.cap) return { winner: 2, reason: 'limit ruchów' };
      return null;
    },
    evaluate(s, me) {
      let v = 0, n = 0;
      for (let i = 0; i < G.n; i++) if (s.b[i] === S) { n++; v += (6 - G.pts[i].y) * 0.6; }
      v += 25 * n + 4 * PEN.filter(i => s.b[i] === S).length;
      let fm = 0; for (let i = 0; i < G.n; i++) if (s.b[i] === F) for (const j of G.adj[i]) if (s.b[j] === E) fm++;
      v -= fm * 0.5;
      return me === S ? v : -v;
    },
    rules: `<p><b>Plansza:</b> krzyż z 33 punktów połączonych liniami (także ukośnymi). Na górze krzyża jest <b>zagroda</b> – kwadrat 9 punktów. Jeden gracz ma <b>2 lisy</b>, drugi <b>20 owiec</b>.</p>
<ul><li>Lisy stoją w dolnych narożnikach zagrody, owce wypełniają dolną część planszy. Zaczynają owce.</li>
<li>Owca przesuwa się o jedno pole do przodu (w stronę zagrody) albo w bok – nigdy do tyłu ani po skosie.</li>
<li>Lis przesuwa się o jedno pole wzdłuż dowolnej linii, także do tyłu i po skosie.</li>
<li>Lis bije, przeskakując nad sąsiednią owcą na wolny punkt za nią. <b>Bicie jest obowiązkowe</b>, a jeśli możliwy jest kolejny skok – lis musi go wykonać.</li>
<li><b>Owce wygrywają</b>, gdy zapełnią wszystkie 9 pól zagrody albo osaczą oba lisy. <b>Lisy wygrywają</b>, gdy zostanie mniej niż 9 owiec (zagrody nie da się już zapełnić).</li></ul>`,
    fact: 'Gra wikingów wspomniana w islandzkiej Sadze o Grettirze (XIV w.). Przodek gry „lis i gęsi”. Barwy flagi Islandii.'
  });
})();

// --- 10. Jasyr (I Rzeczpospolita)
(function () {
  // plansza wg wzoru z warsztatów: 5 rzędów po 5 pól, połączenia głównie „ruchem skoczka”
  const pts = []; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) pts.push({ x: x * 1.5, y: y * 1.5 });
  const id = (r, c) => r * 5 + c;
  const E2 = [
    [0,0,1,2],[0,0,2,1],[0,1,1,3],[0,1,2,2],[0,2,1,0],[0,2,2,1],[0,2,1,4],[0,3,1,1],[0,3,2,4],[0,4,1,2],[0,4,2,3],
    [4,0,2,1],[4,0,3,2],[4,1,2,0],[4,1,3,3],[4,2,2,3],[4,2,3,4],[4,2,3,0],[4,3,2,4],[4,3,3,1],[4,4,2,3],[4,4,3,2],
    [1,1,1,2],[1,2,1,3],[2,2,2,3],[3,1,3,2],[3,2,3,3],[1,1,2,1],[2,1,3,1],[1,3,2,3],[2,3,3,3],
    [1,0,3,1],[1,1,2,3],[1,2,2,0],[1,3,3,2],[1,4,2,2],[2,1,3,3],[2,2,3,0],[2,2,3,4]];
  const G = makeGraph(pts, E2.map(([a, b, c, d]) => [id(a, b), id(c, d)]));
  const home = p => p === 0 ? 4 : 0, enemyRow = p => home(p ^ 1);
  const rowOf = i => G.pts[i].y;
  function score(s, p) { let v = 0; for (let i = 0; i < 25; i++) if (s.b[i] !== E && own(s.b[i]) === p) v += rowOf(i) === enemyRow(p) ? 2 : 1; return v; }
  function returnArcher(t, p) {
    while (t.pend[p] > 0 && t.lost[p] > 0) {
      const order = [2, 1, 3, 0, 4].map(x => id(home(p), x)).filter(i => t.b[i] === E);
      if (!order.length) break;
      t.b[order[0]] = p; t.pend[p]--; t.lost[p]--;
    }
    if (t.lost[p] === 0) t.pend[p] = 0;
  }
  GAMES.push({
    id: 'jasyr', name: 'Jasyr', country: 'I Rzeczpospolita', flag: '🇵🇱', G, depth: 4, cap: 160,
    players: ['Białe', 'Karmazynowe'],
    theme: { bg: '#5c0a1a', card: 'linear-gradient(180deg,#fff 0 50%,#9b111e 50%)', board: '#f1e4c8', line: '#9b111e', p0: '#ffffff', p1: '#9b111e', ring0: '#9b111e', ring1: '#d4af37', accent: '#d4af37', ink: '#fff' },
    marks: { n: 10, text: 'Złote krążki to znaczniki: połóż jeden na łuczniku, który bił.' }, // tylko w wersji do druku
    spot: i => (i < 5 || i >= 20) ? '#4a3631' : '#6f9fd2',
    init() { const b = Array(25).fill(E); for (let x = 0; x < 5; x++) { b[id(4, x)] = 0; b[id(0, x)] = 1; } return { b, turn: 0, ply: 0, lost: [0, 0], pend: [0, 0], last: [null, null] }; },
    moves(s) {
      const p = s.turn, out = [], ok = fwd(G, p);
      for (let i = 0; i < 25; i++) if (s.b[i] !== E && own(s.b[i]) === p && rowOf(i) !== enemyRow(p))
        for (const j of G.adj[i]) {
          if (!ok(i, j)) continue;
          if (s.b[j] !== E && own(s.b[j]) === p) continue;
          const L = s.last[p]; if (L && L[0] === j && L[1] === i) continue; // zakaz natychmiastowego powrotu
          out.push({ clicks: [i, j], from: i, to: j, caps: s.b[j] !== E ? [j] : [] });
        }
      return out;
    },
    apply(s, m) {
      const t = cloneS(s), p = t.turn; let v = t.b[m.from];
      if (m.caps.length) { t.lost[p ^ 1]++; v = p | 2; }
      t.b[m.from] = E; t.b[m.to] = v; t.last[p] = [m.from, m.to];
      if (rowOf(m.to) === enemyRow(p) && (v & 2)) { t.b[m.to] = p; t.pend[p]++; }
      returnArcher(t, p);
      t.turn ^= 1; t.ply++; return t;
    },
    result(s) {
      let end = null;
      for (const p of [0, 1]) {
        let n = 0, all = true; for (let i = 0; i < 25; i++) if (s.b[i] !== E && own(s.b[i]) === p) { n++; if (rowOf(i) !== enemyRow(p)) all = false; }
        if (n === 0) { end = 'jeden z graczy stracił wszystkich łuczników'; break; }
        if (all && !(s.pend[p] && s.lost[p])) { end = (this.players[p]) + ' doprowadziły wszystkich łuczników do linii przeciwnika'; break; }
      }
      if (!end && !this.moves(s).length) end = 'gracz nie może się ruszyć';
      if (!end && s.ply >= this.cap) end = 'limit ruchów';
      if (!end) return null;
      const a = score(s, 0), c = score(s, 1);
      return { winner: a > c ? 0 : c > a ? 1 : 2, reason: end + ` – punkty ${a}:${c}` };
    },
    evaluate(s, me) {
      const prog = p => { let v = 0; for (let i = 0; i < 25; i++) if (s.b[i] !== E && own(s.b[i]) === p) v += Math.abs(rowOf(i) - home(p)) * 0.4; return v; };
      return 3 * (score(s, me) - score(s, me ^ 1)) + prog(me) - prog(me ^ 1) + 2 * (s.lost[me ^ 1] - s.lost[me]);
    },
    rules: `<p><b>Plansza:</b> 25 pól w 5 rzędach. Ciemne rzędy na górze i na dole to pierwsze rzędy graczy, niebieskie pola pośrodku to pole bitwy. Pola łączą linie – większość biegnie „ruchem skoczka” (jak konik szachowy), a kilka łączy sąsiednie niebieskie pola. Plansza nie jest symetryczna, więc każdy gracz ma trochę inne drogi – dlatego warto rozegrać dwie partie, zamieniając się stronami, i zsumować punkty. Każdy gracz ma 5 łuczników w swoim ciemnym rzędzie.</p>
<ul><li>Ruch: łucznik przechodzi wzdłuż linii na pole na jej drugim końcu – do przodu albo w bok. <b>Nie wolno się cofać.</b> Nie wolno też od razu wrócić na pole, z którego się przyszło.</li>
<li><b>Bicie:</b> wejście na pole z łucznikiem przeciwnika – zbity schodzi z planszy (dostaje się w <i>jasyr</i>, czyli niewolę). Bicie nie jest obowiązkowe. Łucznik, który bił, zostaje <b>oznaczony</b> (złota kropka).</li>
<li>Łucznik, który dotrze do pierwszego rzędu przeciwnika, zostaje tam do końca gry.</li>
<li><b>Odbicie jeńca:</b> gdy oznaczony łucznik dotrze do rzędu przeciwnika, jego właściciel odzyskuje jednego zbitego łucznika i stawia go na wolnym polu własnego pierwszego rzędu.</li>
<li><b>Koniec:</b> gdy jeden gracz doprowadzi wszystkich swoich łuczników do rzędu przeciwnika (albo ktoś straci wszystkich lub nie może się ruszyć). Punkty: 2 za łucznika w rzędzie przeciwnika, 1 za każdego innego na planszy. Wygrywa ten, kto ma więcej punktów.</li></ul>`,
    fact: 'Odmiana gry jarmo, w którą według legendy grał Batu-chan; „jasyr” to tatarska niewola. Grano w nią na ziemiach dawnej Rzeczypospolitej. Plansza odwzorowuje wzór używany na warsztatach. Pionki w barwach bieli i karmazynu.'
  });
})();

