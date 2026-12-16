// Potenz mit Rest durch schnelles Quadrieren, damit auch große Exponenten schnell gehen.
function potenzMod(basis, exponent, modul) {
  let ergebnis = 1n;
  let b = BigInt(basis) % BigInt(modul);
  let e = BigInt(exponent);
  const m = BigInt(modul);
  while (e > 0n) {
    if (e % 2n === 1n) ergebnis = (ergebnis * b) % m;
    b = (b * b) % m;
    e /= 2n;
  }
  return Number(ergebnis);
}

function ganzeZahl(feld, min, max) {
  const wert = feld.valueAsNumber;
  return Number.isInteger(wert) && wert >= min && wert <= max ? wert : null;
}

// ---------- Zahlen-Werkstatt ----------
const dh = {
  zahlen: document.querySelector('#dh-zahlen'),
  a: document.querySelector('#dh-a'),
  b: document.querySelector('#dh-b'),
  A: document.querySelector('#dh-A'),
  B: document.querySelector('#dh-B'),
  kAlice: document.querySelector('#dh-K-alice'),
  kBob: document.querySelector('#dh-K-bob'),
  oeffentlich: document.querySelector('#dh-oeffentlich'),
  leitung: document.querySelector('#dh-leitung'),
  eve: document.querySelector('#dh-eve'),
  senden: document.querySelector('#dh-schritt-senden'),
  schluessel: document.querySelector('#dh-schritt-schluessel'),
  eveKnopf: document.querySelector('#dh-schritt-eve'),
  meldung: document.querySelector('#dh-meldung')
};

function oeffentlicheZahlen() {
  const [p, g] = dh.zahlen.value.split(',').map(Number);
  return { p, g };
}

function anzeigen(element, text) {
  element.innerHTML = text;
  element.dataset.leer = 'false';
}

function leeren(element) {
  element.textContent = '?';
  element.dataset.leer = 'true';
}

function geheimeZahlen() {
  const { p } = oeffentlicheZahlen();
  const a = ganzeZahl(dh.a, 2, p - 2);
  const b = ganzeZahl(dh.b, 2, p - 2);
  return { a, b };
}

function dhZuruecksetzen(ab) {
  const { p, g } = oeffentlicheZahlen();
  dh.oeffentlich.textContent = `p = ${p}, g = ${g}`;
  dh.a.max = p - 2;
  dh.b.max = p - 2;
  if (ab <= 1) [dh.A, dh.B, dh.leitung].forEach(leeren);
  if (ab <= 2) [dh.kAlice, dh.kBob].forEach(leeren);
  leeren(dh.eve);
  const { a, b } = geheimeZahlen();
  const gueltig = a !== null && b !== null;
  dh.senden.disabled = !gueltig;
  dh.schluessel.disabled = ab <= 1;
  dh.eveKnopf.disabled = ab <= 2;
  if (ab <= 1) {
    dh.meldung.textContent = gueltig
      ? 'Alice und Bob haben ihre geheimen Zahlen gewählt. Weiter mit Schritt 2.'
      : `Wähle für Alice und Bob je eine geheime ganze Zahl von 2 bis ${p - 2}.`;
  }
}

dh.senden.addEventListener('click', () => {
  const { p, g } = oeffentlicheZahlen();
  const { a, b } = geheimeZahlen();
  const A = potenzMod(g, a, p);
  const B = potenzMod(g, b, p);
  anzeigen(dh.A, `${g}<sup>${a}</sup> mod ${p} = <strong>${A}</strong>`);
  anzeigen(dh.B, `${g}<sup>${b}</sup> mod ${p} = <strong>${B}</strong>`);
  anzeigen(dh.leitung, `A = ${A} (von Alice)<br>B = ${B} (von Bob)`);
  dhZuruecksetzen(2);
  dh.schluessel.disabled = false;
  dh.meldung.textContent = 'A und B gehen über die Leitung. Eve sieht beide Zahlen. Weiter mit Schritt 3.';
});

dh.schluessel.addEventListener('click', () => {
  const { p, g } = oeffentlicheZahlen();
  const { a, b } = geheimeZahlen();
  const A = potenzMod(g, a, p);
  const B = potenzMod(g, b, p);
  const kAlice = potenzMod(B, a, p);
  const kBob = potenzMod(A, b, p);
  anzeigen(dh.kAlice, `${B}<sup>${a}</sup> mod ${p} = <strong>${kAlice}</strong>`);
  anzeigen(dh.kBob, `${A}<sup>${b}</sup> mod ${p} = <strong>${kBob}</strong>`);
  leeren(dh.eve);
  dh.eveKnopf.disabled = false;
  dh.meldung.textContent = `Alice und Bob haben beide den Schlüssel K = ${kAlice}, obwohl keiner die geheime Zahl des anderen kennt.`;
});

dh.eveKnopf.addEventListener('click', () => {
  const { p, g } = oeffentlicheZahlen();
  const { a, b } = geheimeZahlen();
  const A = potenzMod(g, a, p);
  const B = potenzMod(g, b, p);
  const K = potenzMod(B, a, p);
  const falsch = (A * B) % p;
  // Eve probiert alle Exponenten der Reihe nach, bis sie A erhält.
  let versuche = 0;
  let x = 0;
  for (x = 1; x < p; x++) {
    versuche++;
    if (potenzMod(g, x, p) === A) break;
  }
  anzeigen(dh.eve, `A · B mod ${p} = ${falsch}${falsch === K ? ' (zufällig gleich, aber Eve kann das nicht wissen)' : ' (falsch)'}<br>Ausprobieren: a = ${x} nach ${versuche} Versuchen`);
  dh.meldung.textContent = `Einfach A und B zu verrechnen hilft Eve nicht. Sie muss die geheime Zahl durch Ausprobieren finden. Bei p = ${p} schafft ein Computer das sofort. Bei einem p mit über 600 Stellen wären es mehr Versuche, als es Atome im Universum gibt.`;
});

dh.zahlen.addEventListener('change', () => dhZuruecksetzen(1));
[dh.a, dh.b].forEach(feld => feld.addEventListener('input', () => dhZuruecksetzen(1)));
dhZuruecksetzen(1);

// ---------- Potenzrechner ----------
const rechner = {
  form: document.querySelector('#rechner-form'),
  basis: document.querySelector('#rechner-basis'),
  exponent: document.querySelector('#rechner-exponent'),
  modul: document.querySelector('#rechner-modul'),
  ergebnis: document.querySelector('#rechner-ergebnis')
};

rechner.form.addEventListener('submit', ereignis => {
  ereignis.preventDefault();
  const basis = ganzeZahl(rechner.basis, 0, 100000);
  const exponent = ganzeZahl(rechner.exponent, 0, 100000);
  const modul = ganzeZahl(rechner.modul, 2, 100000);
  if (basis === null || exponent === null || modul === null) {
    rechner.ergebnis.textContent = 'Gib ganze Zahlen ein: Basis und Exponent von 0 bis 100000, Modul von 2 bis 100000.';
    return;
  }
  rechner.ergebnis.innerHTML = `${basis}<sup>${exponent}</sup> mod ${modul} = ${potenzMod(basis, exponent, modul)}`;
});

// ---------- Aufgaben ----------
const aufgaben = {
  oeffentlich: {
    loesung: '5',
    richtig: 'Richtig! 2⁴ = 16 und 16 mod 11 = 5.',
    falsch: 'Rechne 2⁴ aus und bestimme den Rest beim Teilen durch 11.'
  },
  schluessel: {
    loesung: '4',
    richtig: 'Richtig! 8⁴ = 4096 und 4096 mod 11 = 4.',
    falsch: 'Rechne schrittweise: 8 · 8 = 64 → 64 mod 11 = 9. Dann 9 · 8 = 72 → mod 11 … und noch einmal.'
  },
  probe: {
    loesung: 'ja',
    richtig: 'Richtig! Bob nimmt Alices Zahl A = 5 hoch seine geheime Zahl 3: 125 mod 11 = 4. Derselbe Schlüssel wie bei Alice.',
    falsch: 'Bob nimmt die Zahl, die Alice ihm geschickt hat, und rechnet sie hoch seine eigene geheime Zahl.'
  },
  eve: {
    loesung: 'ja',
    richtig: 'Richtig! Eve kennt alles, was über die Leitung geht: p, g und die beiden öffentlichen Zahlen A und B.',
    falsch: 'Überlege, welche Zahlen Alice und Bob laut sagen und welche sie für sich behalten.'
  },
  gross: {
    loesung: 'ja',
    richtig: 'Richtig! Bei kleinem p kann Eve alle Exponenten durchprobieren. Bei riesigem p dauert das länger, als das Universum alt ist.',
    falsch: 'Denke an Schritt 4 in der Werkstatt. Wie hat Eve die geheime Zahl gefunden?'
  }
};

document.querySelectorAll('.exercise').forEach(formular => {
  const aufgabe = aufgaben[formular.dataset.check];
  const rueckmeldung = formular.querySelector('.feedback');
  formular.addEventListener('submit', ereignis => {
    ereignis.preventDefault();
    let antwort;
    if (formular.querySelector('input[type="radio"]')) {
      const gewaehlt = formular.querySelector('input:checked');
      antwort = gewaehlt ? gewaehlt.value : '';
    } else {
      antwort = String(formular.querySelector('input').valueAsNumber);
    }
    const richtig = antwort === aufgabe.loesung;
    rueckmeldung.textContent = richtig ? aufgabe.richtig : aufgabe.falsch;
    rueckmeldung.dataset.result = richtig ? 'correct' : 'retry';
  });
  formular.addEventListener('input', () => { rueckmeldung.textContent = ''; });
});
