// Generuje docs/zasady.md z opisów zasad zapisanych w grach (jedno źródło prawdy).
// Uruchomienie: node tools/zasady.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = p => fs.readFileSync(path.join(__dirname, '..', 'src', p), 'utf8');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(src('games.js') + '\n' + src('games-extra.js') + '\n;this.GAMES = GAMES;', ctx);
const md = h => h
  .replace(/<ul>\s*/g, '').replace(/<\/ul>/g, '\n').replace(/<li>/g, '- ').replace(/<\/li>\s*/g, '\n')
  .replace(/<p>/g, '').replace(/<\/p>/g, '\n\n')
  .replace(/<\/?b>/g, '**').replace(/<\/?i>/g, '_')
  .replace(/\n{3,}/g, '\n\n').trim();
let out = '# Zasady gier\n\n> Plik generowany automatycznie poleceniem `node tools/zasady.js` z opisów w `src/`. Nie edytuj go ręcznie.\n\n';
const sect = (title, list) => {
  out += `## ${title}\n\n`;
  list.forEach(g => {
    out += `### ${g.name} – ${g.country}\n\n`;
    out += `**Gracze:** ${g.players.join(' vs ')} · zaczynają: ${g.players[0]}\n\n`;
    out += md(g.rules) + '\n\n';
    out += `_${g.fact}_\n\n`;
  });
};
sect('Gry z zestawu Etno Warsztatów', ctx.GAMES.filter(g => !g.extra));
sect('Gry dodatkowe (spoza zestawu Etno Warsztatów)', ctx.GAMES.filter(g => g.extra));
out += '## Zasady wspólne dla wszystkich gier\n\n- Trzykrotne powtórzenie tej samej pozycji kończy partię remisem.\n- Każda gra ma limit ruchów; po jego przekroczeniu jest remis albo (Sidża, Jasyr) decyduje liczba pionków lub punktów.\n\n---\n⟨·⟩ huSk\n';
fs.writeFileSync(path.join(__dirname, '..', 'docs', 'zasady.md'), out);
console.log('Zapisano docs/zasady.md');
