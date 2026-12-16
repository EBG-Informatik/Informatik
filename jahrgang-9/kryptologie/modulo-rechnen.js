const SVG = 'http://www.w3.org/2000/svg';

function svgElement(name, attribute) {
  const element = document.createElementNS(SVG, name);
  Object.entries(attribute).forEach(([schluessel, wert]) => element.setAttribute(schluessel, wert));
  return element;
}

function ganzeZahl(feld, min, max) {
  const wert = feld.valueAsNumber;
  return Number.isInteger(wert) && wert >= min && wert <= max ? wert : null;
}

// Potenz mit Rest, Schritt für Schritt, damit die Zahlen klein bleiben.
function potenzMod(g, x, p) {
  let ergebnis = 1;
  for (let i = 0; i < x; i++) ergebnis = (ergebnis * g) % p;
  return ergebnis;
}

// ---------- Modulo-Uhr ----------
const uhr = {
  form: document.querySelector('#uhr-form'),
  zahl: document.querySelector('#uhr-zahl'),
  modul: document.querySelector('#uhr-modul'),
  start: document.querySelector('#uhr-start'),
  fehler: document.querySelector('#uhr-fehler'),
  bild: document.querySelector('#uhr-bild'),
  schritte: document.querySelector('#uhr-schritte'),
  runden: document.querySelector('#uhr-runden'),
  rechnung: document.querySelector('#uhr-rechnung'),
  timer: null,
  zeiger: null,
  stellen: []
};

function winkel(stelle, n) {
  return (stelle / n) * 2 * Math.PI - Math.PI / 2;
}

function uhrZeichnen(n) {
  uhr.bild.replaceChildren();
  uhr.stellen = [];
  uhr.bild.append(svgElement('circle', { cx: 0, cy: 0, r: 100, class: 'uhr-rand' }));
  for (let i = 0; i < n; i++) {
    const w = winkel(i, n);
    const gruppe = svgElement('g', { class: 'uhr-stelle' });
    gruppe.append(svgElement('circle', { cx: 85 * Math.cos(w), cy: 85 * Math.sin(w), r: n > 16 ? 9 : 12 }));
    const text = svgElement('text', { x: 85 * Math.cos(w), y: 85 * Math.sin(w), 'text-anchor': 'middle', 'dominant-baseline': 'central' });
    text.textContent = i;
    gruppe.append(text);
    uhr.bild.append(gruppe);
    uhr.stellen.push(gruppe);
  }
  uhr.zeiger = svgElement('line', { x1: 0, y1: 0, x2: 0, y2: -62, class: 'uhr-zeiger' });
  uhr.bild.append(uhr.zeiger, svgElement('circle', { cx: 0, cy: 0, r: 5, class: 'uhr-mitte' }));
  uhr.bild.setAttribute('aria-label', `Uhr mit den Stellen 0 bis ${n - 1}`);
  zeigerSetzen(0, n);
}

function zeigerSetzen(stelle, n) {
  const w = winkel(stelle, n);
  uhr.zeiger.setAttribute('x2', 62 * Math.cos(w));
  uhr.zeiger.setAttribute('y2', 62 * Math.sin(w));
  uhr.stellen.forEach((gruppe, i) => gruppe.classList.toggle('aktiv', i === stelle));
}

function uhrStoppen() {
  clearInterval(uhr.timer);
  uhr.timer = null;
}

function uhrLaufen() {
  uhrStoppen();
  const a = ganzeZahl(uhr.zahl, 0, 200);
  const n = ganzeZahl(uhr.modul, 2, 26);
  if (a === null || n === null) {
    uhr.fehler.textContent = 'Gib als Zahl eine ganze Zahl von 0 bis 200 und als Modul eine ganze Zahl von 2 bis 26 ein.';
    return;
  }
  uhr.fehler.textContent = '';
  uhrZeichnen(n);
  uhr.schritte.textContent = '0';
  uhr.runden.textContent = '0';
  uhr.rechnung.textContent = ' ';
  const abschluss = () => {
    const q = Math.floor(a / n);
    const r = a % n;
    uhr.runden.textContent = q;
    uhr.rechnung.textContent = `${a} = ${q} · ${n} + ${r}, also ${a} mod ${n} = ${r}`;
  };
  if (a === 0) { abschluss(); return; }
  const pause = Math.max(20, Math.min(300, 4000 / a));
  let schritt = 0;
  uhr.timer = setInterval(() => {
    schritt++;
    zeigerSetzen(schritt % n, n);
    uhr.schritte.textContent = schritt;
    uhr.runden.textContent = Math.floor(schritt / n);
    if (schritt >= a) { uhrStoppen(); abschluss(); }
  }, pause);
}

uhr.form.addEventListener('submit', ereignis => { ereignis.preventDefault(); uhrLaufen(); });
uhr.modul.addEventListener('change', () => {
  const n = ganzeZahl(uhr.modul, 2, 26);
  if (n !== null) { uhrStoppen(); uhrZeichnen(n); uhr.rechnung.textContent = ' '; uhr.schritte.textContent = '0'; uhr.runden.textContent = '0'; }
});
uhrZeichnen(5);

// ---------- Potenztabelle ----------
const potenz = {
  form: document.querySelector('#potenz-form'),
  g: document.querySelector('#potenz-g'),
  p: document.querySelector('#potenz-p'),
  fehler: document.querySelector('#potenz-fehler'),
  koerper: document.querySelector('#potenz-tabelle tbody')
};

function potenzTabelle() {
  const g = ganzeZahl(potenz.g, 2, 20);
  const p = ganzeZahl(potenz.p, 3, 50);
  if (g === null || p === null) {
    potenz.fehler.textContent = 'Gib als Grundzahl eine ganze Zahl von 2 bis 20 und als Modul eine ganze Zahl von 3 bis 50 ein.';
    return;
  }
  potenz.fehler.textContent = '';
  potenz.koerper.replaceChildren();
  let voll = 1n;
  let rest = 1;
  for (let x = 1; x < p; x++) {
    voll *= BigInt(g);
    const vorher = rest;
    rest = (rest * g) % p;
    const zeile = document.createElement('tr');
    const vollText = voll.toString();
    const zellen = [
      x,
      vollText.length > 12 ? `${vollText.length} Stellen` : vollText,
      x === 1 ? `${g} mod ${p}` : `${vorher} · ${g} = ${vorher * g} → mod ${p}`,
      rest
    ];
    zellen.forEach((inhalt, i) => {
      const zelle = document.createElement(i === 0 ? 'th' : 'td');
      if (i === 0) zelle.scope = 'row';
      zelle.textContent = inhalt;
      zeile.append(zelle);
    });
    potenz.koerper.append(zeile);
  }
}

potenz.form.addEventListener('submit', ereignis => { ereignis.preventDefault(); potenzTabelle(); });
potenzTabelle();

// ---------- Rückwärts raten ----------
// Primzahlen mit einer Grundzahl, bei der jeder Rest von 1 bis p − 1 genau einmal vorkommt.
const raetselZahlen = [[11, 2], [13, 2], [17, 3], [19, 2], [23, 5], [29, 2], [31, 3]];
const raetsel = {
  text: document.querySelector('#raetsel-text'),
  form: document.querySelector('#raetsel-form'),
  feld: document.querySelector('#raetsel-x'),
  neu: document.querySelector('#raetsel-neu'),
  meldung: document.querySelector('#raetsel-meldung'),
  aktuell: null
};

function neuesRaetsel() {
  const [p, g] = raetselZahlen[Math.floor(Math.random() * raetselZahlen.length)];
  const x = 2 + Math.floor(Math.random() * (p - 3));
  raetsel.aktuell = { g, p, y: potenzMod(g, x, p), versuche: 0 };
  raetsel.text.innerHTML = `<code>${g}<sup>x</sup> mod ${p} = ${raetsel.aktuell.y}</code>`;
  raetsel.feld.value = '';
  raetsel.feld.max = p - 1;
  raetsel.meldung.textContent = `Gesucht ist ein x zwischen 1 und ${p - 1}.`;
  delete raetsel.meldung.dataset.result;
}

raetsel.form.addEventListener('submit', ereignis => {
  ereignis.preventDefault();
  const { g, p, y } = raetsel.aktuell;
  const x = ganzeZahl(raetsel.feld, 1, 1000);
  if (x === null) { raetsel.meldung.textContent = 'Gib eine ganze Zahl ein.'; raetsel.meldung.dataset.result = 'retry'; return; }
  raetsel.aktuell.versuche++;
  const ergebnis = potenzMod(g, x, p);
  if (ergebnis === y) {
    raetsel.meldung.textContent = `Richtig! ${g}^${x} mod ${p} = ${y}. Du hast ${raetsel.aktuell.versuche} ${raetsel.aktuell.versuche === 1 ? 'Versuch' : 'Versuche'} gebraucht.`;
    raetsel.meldung.dataset.result = 'correct';
  } else {
    raetsel.meldung.textContent = `Leider nicht: ${g}^${x} mod ${p} = ${ergebnis}. Versuch es weiter.`;
    raetsel.meldung.dataset.result = 'retry';
  }
});
raetsel.neu.addEventListener('click', neuesRaetsel);
neuesRaetsel();

// ---------- Aufgaben ----------
const aufgaben = {
  rest: {
    loesung: '3',
    richtig: 'Richtig! 23 = 4 · 5 + 3, der Rest ist 3.',
    falsch: 'Die 5 passt viermal in 23. Wie viel fehlt dann noch bis 23?'
  },
  uhr: {
    loesung: '15',
    richtig: 'Richtig! 9 + 30 = 39 und 39 mod 24 = 15. Es ist am nächsten Tag 15 Uhr.',
    falsch: 'Rechne 9 + 30 und ziehe so oft 24 ab, bis eine Zahl von 0 bis 23 übrig bleibt.'
  },
  caesar: {
    loesung: 'D',
    richtig: 'Richtig! 29 mod 26 = 3, und Nummer 3 ist D.',
    falsch: 'Berechne 29 mod 26 und zähle ab A = 0 weiter.'
  },
  potenz: {
    loesung: '9',
    richtig: 'Richtig! 64 = 5 · 11 + 9.',
    falsch: 'Rechne zuerst 2⁶ = 64 aus und bestimme dann den Rest beim Teilen durch 11.'
  },
  logarithmus: {
    loesung: '5',
    richtig: 'Richtig! Die Reste sind 3, 2, 6, 4, 5, 1. Bei x = 5 erscheint die 5. Du musstest dafür probieren, einen schnelleren Weg gibt es nicht.',
    falsch: 'Rechne die Reste von 3¹, 3², 3³, … modulo 7 der Reihe nach aus, bis du die 5 findest.'
  },
  einweg: {
    loesung: 'ja',
    richtig: 'Richtig! Vorwärts ist die Rechnung leicht, rückwärts muss man raten. Das ist eine Einwegfunktion.',
    falsch: 'Denke an das Rätsel oben. Was war leicht und was war schwer?'
  }
};

document.querySelectorAll('.exercise').forEach(formular => {
  const aufgabe = aufgaben[formular.dataset.check];
  const rueckmeldung = formular.querySelector('.feedback');
  formular.addEventListener('submit', ereignis => {
    ereignis.preventDefault();
    let antwort;
    const auswahl = formular.querySelector('input[type="radio"]');
    if (auswahl) {
      const gewaehlt = formular.querySelector('input:checked');
      antwort = gewaehlt ? gewaehlt.value : '';
    } else {
      const feld = formular.querySelector('input');
      antwort = feld.type === 'number' ? String(feld.valueAsNumber) : feld.value.trim().toUpperCase();
    }
    const richtig = antwort === aufgabe.loesung;
    rueckmeldung.textContent = richtig ? aufgabe.richtig : aufgabe.falsch;
    rueckmeldung.dataset.result = richtig ? 'correct' : 'retry';
  });
  formular.addEventListener('input', () => { rueckmeldung.textContent = ''; });
});
