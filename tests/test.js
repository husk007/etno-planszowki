// Testy zasad: losowe partie do końca + ruchy komputera dla każdej gry.
// Uruchomienie: node tests/test.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = p => fs.readFileSync(path.join(__dirname, '..', 'src', p), 'utf8');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(src('games.js') + '\n' + src('games-extra.js') + '\n;this.GAMES = GAMES; this.aiMove = aiMove;', ctx);
const { GAMES, aiMove } = ctx;

let failed = 0;
const ok = (cond, msg) => { if (!cond) { failed++; console.error('  ✗ ' + msg); } };

for (const g of GAMES) {
  const res = { 0: 0, 1: 0, 2: 0 };
  // 1) losowe partie muszą się kończyć, a każdy ruch musi być legalny
  for (let k = 0; k < 40; k++) {
    let s = g.init(), r, n = 0;
    while (!(r = g.result(s))) {
      const ms = g.moves(s);
      ok(ms.length > 0, `${g.id}: brak ruchów bez zakończenia gry`);
      if (!ms.length) break;
      const m = ms[Math.floor(Math.random() * ms.length)];
      ok(Array.isArray(m.clicks) && m.clicks.length > 0, `${g.id}: ruch bez kliknięć`);
      s = g.apply(s, m);
      if (++n > 3000) { ok(false, `${g.id}: partia się nie kończy`); break; }
    }
    if (r) res[r.winner]++;
  }
  // 2) komputer (poziom trudny) musi zawsze zwrócić legalny ruch
  let s = g.init(), t0 = Date.now(), slow = 0;
  for (let n = 0; n < 30 && !g.result(s); n++) {
    const a = Date.now(), m = aiMove(g, s, 2);
    slow = Math.max(slow, Date.now() - a);
    ok(m && g.moves(s).some(x => JSON.stringify(x.clicks) === JSON.stringify(m.clicks)), `${g.id}: komputer zwrócił nielegalny ruch`);
    s = g.apply(s, m);
  }
  ok(slow < 3000, `${g.id}: ruch komputera trwał ${slow} ms`);
  console.log(`${g.id.padEnd(10)} wygrane (0/1/remis): ${res[0]}/${res[1]}/${res[2]}  najdłuższy ruch AI: ${slow} ms`);
}

// 3) kilka zasad sprawdzanych wprost
const G = id => GAMES.find(g => g.id === id);
ok(G('konane').moves(G('konane').init()).length === 4, 'konane: otwarcie – 4 możliwe kamyki do zdjęcia');
ok(G('sidza').moves(G('sidza').init()).every(m => m.place !== 12), 'sidza: nie wolno stawiać na środku');
ok(G('halatafl').init().b.filter(v => v === 0).length === 20, 'halatafl: 20 owiec');
ok(G('jasyr').G.edges.length === 39, 'jasyr: 39 linii na planszy');
const mt = G('mutorere'), ms0 = mt.moves(mt.init());
ok(ms0.length === 2 && ms0.every(m => m.to === 8), 'mū tōrere: na start tylko 2 wejścia do pūtahi');

// 4) każda gra ma aktualny co do liczby stron arkusz do druku (python3 tools/pdf.py)
for (const g of GAMES) {
  const f = path.join(__dirname, '..', 'pdf', g.id + '.pdf');
  const pages = fs.existsSync(f) ? (fs.readFileSync(f, 'latin1').match(/\/Type\s*\/Page\b/g) || []).length : 0;
  ok(pages === 2, `${g.id}: pdf/${g.id}.pdf ma mieć 2 strony, ma ${pages}`);
}

console.log(failed ? `\n${failed} błędów` : '\nWszystkie testy przeszły.');
process.exit(failed ? 1 : 0);
