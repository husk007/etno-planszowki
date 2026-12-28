<p align="center"><img src="assets/husk-lockup-dark.svg" alt="huSk" width="160"></p>

# Etno Planszówki – gry planszowe ze świata

15 tradycyjnych gier planszowych z różnych zakątków świata w przeglądarce. Każdą można grać **we dwie osoby na jednym urządzeniu** albo **z komputerem** na jednym z trzech poziomów trudności. Program pilnuje zasad – pozwala wykonać tylko dozwolone ruchy i sam rozpoznaje koniec partii.

Każdą grę można też wydrukować i zagrać na papierze. Cała strona to jeden plik `index.html` bez żadnych zależności (obok leżą tylko gotowe PDF-y do pobrania). Działa offline, na telefonie i na komputerze.

> **Inspiracja:** strona jest inspirowana stroną [Etno Warsztaty](https://www.etnowarsztaty.pl/) (etnowarsztaty.pl) Ani i Robba Maciągów. Pomysły na 10 pierwszych gier pochodzą z ich zestawu [„Etniczne gry planszowe ze świata”](https://www.etnowarsztaty.pl/etniczne-gry-planszowe-ze-swiata/). To nieoficjalny, fanowski projekt – nie jest stroną Etno Warsztatów.

## Gry

### Z zestawu Etno Warsztatów

| # | Gra | Pochodzenie | Typ | Kolory |
|---|-----|-------------|-----|--------|
| 1 | Szisima | Kenia | trzy w linii przez środek | flaga Kenii |
| 2 | Felli | Maroko | bicie przez przeskok | czerwień i zieleń, kafle zellige |
| 3 | Len Czoa | Tajlandia | tygrys kontra 6 lampartów | flaga Tajlandii, złoto |
| 4 | Pikaria | USA – Indianie Pueblo | trzy w rzędzie | turkus i terakota |
| 5 | Sidża (Seega) | Afryka Północna (Egipt) | bicie „w kleszcze” | złoto, lapis, piasek |
| 6 | Młynek | Rzym | młynki i zbijanie | purpura, złoto, marmur |
| 7 | Alquerque | Arabia | obowiązkowe bicie wielokrotne | zieleń i złoto |
| 8 | Konane | Hawaje | każdy ruch to bicie | ocean, hibiskus, drewno koa |
| 9 | Halatafl | Islandia | 2 lisy kontra 20 owiec | flaga Islandii |
| 10 | Jasyr | I Rzeczpospolita | łucznicy, odbijanie jeńców | biel i karmazyn |

### Gry dodatkowe (spoza zestawu, znalezione w internecie)

| # | Gra | Pochodzenie | Typ | Kolory |
|---|-----|-------------|-----|--------|
| 11 | Achi | Ghana | trzy w rzędzie | kente, flaga Ghany |
| 12 | Mū tōrere | Nowa Zelandia (Maorysi) | blokowanie | wzory kōwhaiwhai |
| 13 | Bagh-chal | Nepal | 4 tygrysy kontra 20 kóz | flaga Nepalu |
| 14 | Kono | Korea | bicie przez własny pionek | flaga Korei, papier hanji |
| 15 | Pong Hau K'i | Chiny | blokowanie | czerwień i złoto |

Pełne zasady każdej gry: **[docs/zasady.md](docs/zasady.md)**.

## Jak zagrać

- **Na komputerze lub telefonie:** pobierz `index.html` i otwórz go w przeglądarce. Internet nie jest potrzebny (bez niego zmienią się tylko kroje pisma).
- **Online przez GitHub Pages:** (na darmowym koncie repozytorium musi być publiczne) w repozytorium wejdź w *Settings → Pages*, w *Source* wybierz *Deploy from a branch*, gałąź `main`, folder `/ (root)` i zapisz. Po chwili strona będzie pod adresem `https://husk007.github.io/etno-planszowki/`.
- **Bezpośredni link do gry:** dopisz do adresu nazwę gry po `#`, np. `index.html#jasyr`, `#baghchal`, `#mlynek`.

### Sterowanie

1. Wybierz grę na stronie głównej.
2. Wybierz tryb: **👥 2 graczy** albo **💻 Z komputerem** (wtedy też stronę i poziom: łatwy, średni, trudny).
3. Dotknij pionka – podświetlą się pola, na które może się ruszyć. Dotknij celu.
4. Przy biciu wielokrotnym dotykaj kolejnych pól. Jeśli wolno przerwać serię (Felli, Konane), pojawi się przycisk **✔ Zakończ ruch**.
5. **↶ Cofnij** cofa ruch (w grze z komputerem – Twój ruch i odpowiedź komputera). **↻ Nowa gra** zaczyna od nowa.

### Wersja papierowa (PDF)

Przy każdej grze jest ramka **Zagraj w domu na papierze**:

- **⬇ Pobierz PDF** – gotowy plik A4 z folderu [`pdf/`](pdf/): na pierwszej kartce kolorowa plansza, na drugiej zasady, ustawienie początkowe i pionki do wycięcia.
- **🖨 Drukuj** – drukuje te same dwie kartki od razu z przeglądarki. Działa też bez folderu `pdf/`, gdy masz tylko plik `index.html`.

Drukuj w skali 100%, jednostronnie. Zamiast wyciętych pionków wystarczą guziki, monety albo kamyki.

## Struktura repozytorium

```
index.html            gotowa strona (generowana – nie edytuj ręcznie)
build.py              składa src/ w index.html
src/
  shell.html          HTML i CSS strony, z miejscami /*GAMES*/, /*PRINT*/ i /*UI*/
  games.js            silnik (grafy plansz, ruchy, minimax) + 10 gier Etno Warsztatów
  games-extra.js      5 gier dodatkowych
  print.js            arkusz do druku: plansza, zasady, pionki do wycięcia
  ui.js               interfejs: rysowanie planszy w SVG, kliknięcia, tryby, cofanie
tests/test.js         testy zasad i ruchów komputera
tools/zasady.js       generuje docs/zasady.md z opisów w kodzie
tools/pdf.py          generuje pdf/ z gotowego index.html
pdf/                  plansze i zasady do druku, po jednym pliku na grę (generowane)
docs/
  zasady.md           zasady wszystkich gier
  architektura.md     jak działa silnik i jak dodać nową grę
assets/               logo huSk (SVG)
```

## Praca z kodem

Potrzebne są tylko **Python 3** (budowanie) i **Node.js** (testy, dokumentacja). Bez instalowania pakietów – działa też w Termuxie z globalnie zainstalowanymi `python` i `nodejs`.

```bash
python3 build.py        # zbuduj index.html po zmianach w src/
node tests/test.js      # sprawdź zasady wszystkich gier
node tools/zasady.js    # odśwież docs/zasady.md
python3 tools/pdf.py    # odśwież pdf/ (po build.py; wymaga Chromium i internetu)
```

Testy rozgrywają w każdej grze 40 losowych partii do końca, sprawdzają, że komputer zawsze wybiera dozwolony ruch i myśli krócej niż 3 sekundy, oraz kilka zasad wprost (np. otwarcie Konane, zakaz stawiania na środku w Sidży).

Jak działa silnik i jak dodać kolejną grę: **[docs/architektura.md](docs/architektura.md)**.

## Źródła zasad

- Lista gier i inspiracja: [Etno Warsztaty – Etniczne gry planszowe ze świata](https://www.etnowarsztaty.pl/etniczne-gry-planszowe-ze-swiata/)
- Szczegółowe zasady: Wikipedia (artykuły o grach Shisima, Felli, Len choa, Picaria, Seega, Nine men's morris, Alquerque, Konane, Fox games, Jarmo, Achi, Mū tōrere, Bagh-chal, Four-field kono, Pong Hau K'i) oraz serwis [Ludii](https://ludii.games/).
- Plansza Jasyra odwzorowuje wzór z warsztatów (zdjęcie planszy).

Gdzie źródła nie rozstrzygały szczegółu, przyjęto rozwiązanie opisane w zasadach danej gry – m.in. limit ruchów i remis po trzykrotnym powtórzeniu pozycji, zakaz natychmiastowego powrotu w Jasyrze, utrata kolejki w Achi.

---

<p align="center"><img src="assets/husk-sygnet.svg" alt="" width="28"><br>Wykonane przez <b>huSk</b> · ⟨·⟩ huSk</p>
