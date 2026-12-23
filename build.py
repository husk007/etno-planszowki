#!/usr/bin/env python3
"""Składa src/ w jeden samowystarczalny plik index.html (bez zależności)."""
from pathlib import Path
root = Path(__file__).resolve().parent
src = root / "src"
games = (src / "games.js").read_text(encoding="utf-8") + "\n" + (src / "games-extra.js").read_text(encoding="utf-8")
ui = (src / "ui.js").read_text(encoding="utf-8")
shell = (src / "shell.html").read_text(encoding="utf-8")
assert "/*GAMES*/" in shell and "/*UI*/" in shell, "shell.html musi zawierać /*GAMES*/ i /*UI*/"
(root / "index.html").write_text(shell.replace("/*GAMES*/", games).replace("/*UI*/", ui), encoding="utf-8")
print("Zbudowano index.html")
