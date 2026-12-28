# Architektura

Strona to czysty JavaScript bez bibliotek i bez kroku kompilacji. `build.py` tylko skleja pliki z `src/` w jeden `index.html`:

```
src/shell.html  ──┐
src/games.js    ──┼──► build.py ──► index.html
src/games-extra.js┤
src/print.js    ──┤
src/ui.js       ──┘
```

## Silnik (`src/games.js`, górna część)

### Plansza jako graf

Każda plansza to **graf punktów i linii**:

- `makeGraph(pts, edges)` – z listy punktów `{x, y}` i par `[a, b]` buduje:
  - `adj[i]` – sąsiedzi punktu `i` (zwykłe ruchy),
  - `jumps[i]` – możliwe skoki `{over, to, dir}`: z `i` przez sąsiada `over` do `to`, ale tylko gdy trzy punkty leżą **na jednej prostej**. Dzięki temu bicie przez przeskok działa na każdej planszy (trójkąt, krzyż, klepsydra) bez osobnego kodu.
- `gridGraph(w, h, diag, keep)` – siatka `w × h`. `diag = 'alq'` dodaje przekątne w stylu alquerque (z punktów, gdzie `x + y` jest parzyste). `keep(x, y)` wycina kształt, np. krzyż w Halataflu.

Współrzędne `x, y` służą też do rysowania – plansza jest skalowana automatycznie.

### Stan gry

Stan to zwykły obiekt:

```js
{ b: [...], turn: 0, ply: 0, ...pola gry }
```

- `b[i]` – zawartość punktu `i`: `E` (`-1`) = pusto, `0` / `1` = pionek gracza. Wyższe bity mogą nieść dodatkowe informacje (w Jasyrze `| 2` oznacza łucznika, który bił). Właściciela zwraca `own(v)`.
- `turn` – kto ma ruch, `ply` – licznik ruchów.
- dodatkowe pola według gry: `hand` (pionki do rozstawienia), `phase`, `caught`, `cont` (kontynuacja bicia) itd.

Stan jest **niezmienny** – `apply` zawsze zwraca nową kopię (`cloneS`). To pozwala komputerowi przeszukiwać ruchy, a interfejsowi cofać ruchy z historii.

### Ruch

Ruch to obiekt z listą kliknięć:

```js
{ clicks: [z, przez, do], from, to, caps: [zbite], place?, rem?, remove? }
```

`clicks` to dokładnie te punkty, które gracz dotyka po kolei. Interfejs nie zna zasad – po każdym dotknięciu filtruje listę legalnych ruchów po początku `clicks` i podświetla możliwe następne punkty. Dlatego:

- rozstawianie to `clicks: [pole]`,
- zwykły ruch to `[skąd, dokąd]`,
- bicie wielokrotne to `[skąd, lądowanie1, lądowanie2, ...]`,
- młynek ze zdjęciem pionka to `[skąd, dokąd, zdejmowany]`.

Jeśli pełny ruch jest jednocześnie początkiem dłuższego (nieobowiązkowa kontynuacja bicia), pojawia się przycisk **Zakończ ruch**.

Pomocnicze funkcje:

- `stepMoves(G, s, p, dirOk?)` – ruchy o jedno pole na wolny punkt, opcjonalnie z filtrem kierunku (`fwd` = do przodu lub w bok).
- `jumpSeqs(G, b, from, opts)` – wszystkie serie bić z punktu. Opcje: `enemy(v)` co wolno przeskoczyć, `single` (jedno bicie), `mustContinue` (bicie wielokrotne obowiązkowe), `straight` (dalsze skoki w tym samym kierunku – Konane).

### Komputer

`aiMove(g, s, level)` to minimax z cięciami alfa-beta:

- poziom 0 (łatwy) – głębokość 1 i 35% losowych ruchów,
- poziom 1 (średni) – głębokość `g.depth - 2`,
- poziom 2 (trudny) – głębokość `g.depth`,
- limit 60 000 węzłów, żeby ruch zawsze trwał krótko na telefonie.

Najpierw sprawdzane są ruchy bijące. Przy remisach w ocenie wybór jest losowy, więc partie się nie powtarzają.

## Interfejs (`src/ui.js`)

- Routing po `#id-gry` w adresie – każda gra ma własny link.
- `render()` rysuje planszę w SVG: tło, linie albo pola (`cells`) albo dołki (`theme.holes`), opcjonalne kolorowe pola (`spot`), pionki (z emoji, gdy gra ma `icons`), ślad ostatniego ruchu i podświetlenia.
- Remis po **trzykrotnym powtórzeniu pozycji** liczy interfejs (słownik `rep`), bo silnik przeszukiwania go nie potrzebuje.
- Cofanie trzyma pełne stany w `hist`.

## Wydruk (`src/print.js`)

`buildSheet(g)` przy otwarciu gry buduje ukryty arkusz `#sheet`: dwie strony A4 widoczne tylko w druku. Planszę i pionki rysują te same funkcje co na ekranie (`drawBoard` i `drawPiece` z `ui.js`), więc wydruk zawsze zgadza się z grą. Z arkusza korzysta przycisk **Drukuj** oraz `tools/pdf.py`, który przez Chromium zapisuje `pdf/<id>.pdf` i sprawdza, czy plik ma dokładnie 2 strony.

- `paperRules` usuwa z zasad fragmenty dotyczące tylko przeglądarki (przyciski, limit ruchów). Jeśli dopiszesz taki zwrot w nowej grze, dodaj go tam.
- `marks: { n, text }` w definicji gry dodaje dodatkowe znaczniki do wycięcia (Jasyr).

## Jak dodać nową grę

1. W `src/games-extra.js` (albo `games.js`) dopisz blok w tym samym stylu:

```js
(function () {
  const G = gridGraph(3, 3, 'alq');            // albo makeGraph(pts, edges)
  GAMES.push({
    id: 'mojagra',                              // używane w adresie: #mojagra
    extra: true,                                // true = sekcja „gry dodatkowe”
    name: 'Moja gra', country: 'Kraj', flag: '🏳️',
    G, depth: 6,                                // głębokość myślenia komputera (trudny)
    cap: 150,                                   // limit ruchów
    players: ['Białe', 'Czarne'],               // [0] zaczyna
    // icons: ['🐐', '🐯'],                      // opcjonalnie emoji na pionkach
    theme: { bg, card, board, line, p0, p1, ring0, ring1, accent, ink },
    init() { return { b: Array(G.n).fill(E), turn: 0, ply: 0 }; },
    moves(s) { return stepMoves(G, s, s.turn); },
    apply(s, m) { const t = cloneS(s); /* ... */ t.turn ^= 1; t.ply++; return t; },
    result(s) { /* null albo { winner: 0 | 1 | 2 (remis), reason: 'tekst' } */ },
    evaluate(s, me) { return 0; },              // ocena pozycji z punktu widzenia `me`
    rules: `<p>...</p><ul><li>...</li></ul>`,   // zasady (HTML) – trafiają też do docs/zasady.md
    fact: 'Ciekawostka i opis kolorów.'
  });
})();
```

2. `result` musi zawsze kończyć grę, gdy gracz nie ma ruchu (zwycięstwo, porażka albo przekazanie ruchu – według zasad), i po przekroczeniu `cap`.
3. Kolory w `theme` dobierz do kraju pochodzenia: `card` to tło kafelka i nagłówka (dowolny gradient CSS), `p0`/`p1` to pionki, `ring0`/`ring1` ich obwódki.
4. Uruchom:

```bash
node tools/zasady.js && python3 build.py && python3 tools/pdf.py && node tests/test.js
```

5. Dopisz grę do tabeli w `README.md` i źródło zasad do stopki w `src/shell.html`.

---
⟨·⟩ huSk
