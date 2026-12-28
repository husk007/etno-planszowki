#!/usr/bin/env python3
"""Generuje pdf/<id>.pdf (plansza + zasady) dla każdej gry z gotowego index.html.

Uruchomienie: python3 build.py && python3 tools/pdf.py [id-gry ...]
Wymaga przeglądarki Chromium lub Chrome (ścieżkę można podać w zmiennej CHROME)
oraz internetu – kroje pisma pochodzą z Google Fonts.
"""
import os, re, shutil, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

root = Path(__file__).resolve().parent.parent
out = root / "pdf"
names = ("chromium", "chromium-browser", "google-chrome", "chrome")
chrome = os.environ.get("CHROME") or next(filter(None, map(shutil.which, names)), None)
if not chrome:
    sys.exit("Nie znaleziono Chromium. Podaj ścieżkę: CHROME=/sciezka/do/chromium python3 tools/pdf.py")

code = "".join((root / "src" / f).read_text(encoding="utf-8") for f in ("games.js", "games-extra.js"))
ids = re.findall(r"^    id: '(\w+)'", code, re.M)
unknown = set(sys.argv[1:]) - set(ids)
if unknown:
    sys.exit(f"Nieznane gry: {', '.join(sorted(unknown))}. Dostępne: {', '.join(ids)}")

def make(i):
    """Tworzy jeden PDF; zwraca (czy się udało, komunikat)."""
    pdf = out / f"{i}.pdf"
    pdf.unlink(missing_ok=True)
    with tempfile.TemporaryDirectory() as profile:
        r = subprocess.run([chrome, "--headless", "--no-sandbox", "--disable-gpu", f"--user-data-dir={profile}",
                            "--no-pdf-header-footer", "--virtual-time-budget=10000", f"--print-to-pdf={pdf}",
                            f"{(root / 'index.html').as_uri()}#{i}"], capture_output=True, text=True, timeout=120)
    if not pdf.exists():
        return False, f"{i}: Chromium nie utworzył pliku\n{r.stderr}"
    data = pdf.read_bytes()
    pages = len(re.findall(rb"/Type\s*/Page\b", data))
    if pages != 2:
        return False, f"{i}: powinny być 2 strony, a jest {pages} – treść się nie mieści"
    if b"Marcellus" not in data:
        return False, f"{i}: nie wczytały się kroje pisma (brak internetu?)"
    return True, f"pdf/{i}.pdf  {len(data) // 1024} kB"


out.mkdir(exist_ok=True)
failed = False
with ThreadPoolExecutor(3) as pool:
    for good, msg in pool.map(make, sys.argv[1:] or ids):
        print(msg)
        failed |= not good
sys.exit(1 if failed else 0)
