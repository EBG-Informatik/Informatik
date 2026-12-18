"""Erzeugt das Stichwortverzeichnis eines Jahrgangs aus den Begriffsdefinitionen der Seiten.

Aufruf (aus dem Hauptordner des Repos):
    python3 werkzeuge/stichwortverzeichnis.py jahrgang-11

Läuft auch automatisch als GitHub Action bei jedem Push auf main
(.github/workflows/stichwortverzeichnis.yml).

Konventionen auf den Seiten
---------------------------
* Ein Begriff kommt ins Verzeichnis, wenn er als <dt id="..."> in einer Liste
  <dl class="begriffe"> steht. Ein <dt> ohne id wird nicht aufgenommen.
* Die id muss auf ihrer Seite eindeutig sein; sie ist das Sprungziel.
* Steht im Begriff ein Zusatz in Klammern, etwa "Referenz (Verweis)", so ist
  "Referenz" der Eintrag und "Verweis" ein Synonym. Mehrere Synonyme in der
  Klammer werden durch Kommas getrennt.
* Weitere Synonyme, die nicht im Begriff stehen sollen, gibt man so an:
  <dt id="beziehung" data-synonyme="Link, Objektbeziehung">Beziehung</dt>
* Ein Synonym erscheint im Verzeichnis als "Verweis siehe Referenz".
* Wird derselbe Begriff (gleicher Text vor der Klammer) auf mehreren Seiten
  definiert, entsteht ein Eintrag mit mehreren Fundstellen, in der Reihenfolge
  des Skripts.

Reihenfolge des Skripts: Das Werkzeug folgt ab jahrgang-XX/index.html den
Kacheln (<a class="card tile">) in der Reihenfolge, in der sie auf den Seiten
stehen. Seiten, zu denen keine Kachel führt, kommen am Ende dazu.
"""
import html
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

VERZEICHNIS = "stichwortverzeichnis.html"


class Seitenleser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.h1 = None
        self.kacheln = []
        self.begriffe = []  # (id, text, synonyme)
        self._in_h1 = False
        self._h1_text = []
        self._dt = None  # [id, textteile, synonyme]

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "h1" and self.h1 is None:
            self._in_h1 = True
        elif tag == "a" and "tile" in (a.get("class") or "").split() and a.get("href"):
            self.kacheln.append(a["href"])
        elif tag == "dt" and a.get("id"):
            self._dt = [a["id"], [], a.get("data-synonyme") or ""]

    def handle_endtag(self, tag):
        if tag == "h1" and self._in_h1:
            self._in_h1 = False
            self.h1 = " ".join("".join(self._h1_text).split())
        elif tag == "dt" and self._dt:
            ident, teile, syn = self._dt
            self.begriffe.append((ident, " ".join("".join(teile).split()), syn))
            self._dt = None

    def handle_data(self, data):
        if self._in_h1:
            self._h1_text.append(data)
        if self._dt:
            self._dt[1].append(data)


def lies(pfad):
    p = Seitenleser()
    p.feed(pfad.read_text(encoding="utf-8"))
    return p


def seiten_in_skriptreihenfolge(wurzel):
    besucht, reihenfolge = set(), []

    def besuche(pfad):
        pfad = pfad.resolve()
        if pfad in besucht or not pfad.is_file() or wurzel.resolve() not in pfad.parents:
            return
        besucht.add(pfad)
        if pfad.name == VERZEICHNIS:
            return
        reihenfolge.append(pfad)
        for href in lies(pfad).kacheln:
            if "://" in href or href.startswith("#"):
                continue
            besuche(pfad.parent / href.split("#")[0])

    besuche(wurzel / "index.html")
    for rest in sorted(wurzel.rglob("*.html")):
        besuche(rest)
    return reihenfolge


def sortierschluessel(text):
    t = text.lower()
    for alt, neu in (("ä", "a"), ("ö", "o"), ("ü", "u"), ("ß", "ss")):
        t = t.replace(alt, neu)
    return (t, text)


def anker(text):
    return "stichwort-" + re.sub(r"[^a-z0-9]+", "-", sortierschluessel(text)[0]).strip("-")


def sammle(wurzel):
    fundstellen = {}  # Eintrag -> [(Seitentitel, href)]
    synonyme = {}     # Synonym -> [Einträge]
    for pfad in seiten_in_skriptreihenfolge(wurzel):
        seite = lies(pfad)
        rel = pfad.relative_to(wurzel.resolve()).as_posix()
        titel = seite.h1 or pfad.stem
        for ident, text, extra in seite.begriffe:
            m = re.fullmatch(r"(.+?)\s*\((.+)\)", text)
            name, klammer = (m.group(1), m.group(2)) if m else (text, "")
            liste = fundstellen.setdefault(name, [])
            if not any(t == titel for t, _ in liste):
                liste.append((titel, f"{rel}#{ident}"))
            for syn in (klammer + "," + extra).split(","):
                syn = syn.strip()
                if syn and syn != name:
                    ziele = synonyme.setdefault(syn, [])
                    if name not in ziele:
                        ziele.append(name)
    return fundstellen, synonyme


def eintrag_html(name, fundstellen, synonyme):
    teile = []
    if name in fundstellen:
        links = ", ".join(f'<a href="{html.escape(h)}">{html.escape(t)}</a>' for t, h in fundstellen[name])
        teile.append(f": {links}")
    if name in synonyme:
        verweise = ", ".join(f'<a href="#{anker(z)}">{html.escape(z)}</a>' for z in synonyme[name])
        wort = "siehe auch" if name in fundstellen else "siehe"
        teile.append(f"{';' if name in fundstellen else ''} <em>{wort}</em> {verweise}")
    return f'<li id="{anker(name)}"><span class="stichwort">{html.escape(name)}</span>{"".join(teile)}</li>'


def seite_html(jahrgang, gruppen):
    sprung = " ".join(f'<a href="#buchstabe-{b}">{b}</a>' for b in gruppen)
    bloecke = []
    for b, namen in gruppen.items():
        punkte = "\n".join("          " + e for e in namen)
        bloecke.append(f'      <div>\n        <h3 id="buchstabe-{b}">{b}</h3>\n        <ul>\n{punkte}\n        </ul>\n      </div>')
    return f"""<!doctype html>
<!-- Diese Datei wird automatisch von werkzeuge/stichwortverzeichnis.py erzeugt. Bitte nicht von Hand bearbeiten. -->
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="robots" content="noindex">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Stichwortverzeichnis | Informatikunterricht</title>
  <link rel="stylesheet" href="../css/style.css">
</head>
<body>
  <header class="top"><nav class="wrap" aria-label="Brotkrumennavigation"><ol><li><a href="../index.html">Startseite</a></li><li><a href="index.html">{html.escape(jahrgang)}</a></li><li><a href="{VERZEICHNIS}" aria-current="page">Stichwortverzeichnis</a></li></ol></nav></header>
  <main class="wrap">
    <div class="intro"><h1>Stichwortverzeichnis</h1><p>Alle Fachbegriffe aus {html.escape(jahrgang)} von A bis Z. Die Links führen direkt zu den Definitionen.</p></div>
    <section class="card" aria-labelledby="register">
      <h2 id="register">Begriffe</h2>
      <nav class="stichwort-buchstaben" aria-label="Buchstaben">{sprung}</nav>
      <div class="stichwoerter">
{chr(10).join(bloecke)}
      </div>
    </section>
  </main>
  <footer class="site-footer">
    <nav class="wrap" aria-label="Rechtliches">
      <a href="../impressum/index.html">Impressum</a>
      <a href="../datenschutz/index.html">Datenschutz</a>
    </nav>
  </footer>
</body>
</html>
"""


def main():
    if len(sys.argv) != 2:
        sys.exit("Aufruf: python3 werkzeuge/stichwortverzeichnis.py jahrgang-11")
    wurzel = Path(sys.argv[1])
    jahrgang = lies(wurzel / "index.html").h1 or wurzel.name
    fundstellen, synonyme = sammle(wurzel)
    gruppen = {}
    for name in sorted(set(fundstellen) | set(synonyme), key=sortierschluessel):
        b = sortierschluessel(name)[0][:1].upper()
        b = b if b.isalpha() else "#"
        gruppen.setdefault(b, []).append(eintrag_html(name, fundstellen, synonyme))
    (wurzel / VERZEICHNIS).write_text(seite_html(jahrgang, gruppen), encoding="utf-8")
    print(f"{wurzel / VERZEICHNIS}: {len(fundstellen)} Begriffe, {len(synonyme)} Synonyme")


if __name__ == "__main__":
    main()
