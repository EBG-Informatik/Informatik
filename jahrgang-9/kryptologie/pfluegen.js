function vorbereiten(text) {
  return text
    .toUpperCase()
    .replace(/Ä/g, 'AE')
    .replace(/Ö/g, 'OE')
    .replace(/Ü/g, 'UE')
    .replace(/ß/g, 'SS')
    .replace(/[^A-Z]/g, '');
}

// Reihenfolge der Felder auf dem Pflugweg: unten rechts beginnen,
// in der letzten Spalte nach oben, in der Spalte daneben nach unten usw.
function pflugweg(zeilen, spalten) {
  const weg = [];
  for (let schritt = 0; schritt < spalten; schritt++) {
    const spalte = spalten - 1 - schritt;
    const nachOben = schritt % 2 === 0;
    for (let i = 0; i < zeilen; i++) {
      const zeile = nachOben ? zeilen - 1 - i : i;
      weg.push(zeile * spalten + spalte);
    }
  }
  return weg;
}

function verschluesselnText(klartext, spalten) {
  let text = vorbereiten(klartext);
  const zeilen = Math.max(1, Math.ceil(text.length / spalten));
  text = text.padEnd(zeilen * spalten, 'X');
  return pflugweg(zeilen, spalten).map(feld => text[feld]).join('');
}

function entschluesselnText(geheimtext, spalten) {
  const text = vorbereiten(geheimtext);
  const zeilen = text.length / spalten;
  const felder = [];
  pflugweg(zeilen, spalten).forEach((feld, index) => { felder[feld] = text[index]; });
  return felder.join('');
}

const klartext = document.querySelector('#klartext');
const geheimtext = document.querySelector('#geheimtext');
const schluessel = document.querySelector('#schluessel');
const verschluesseln = document.querySelector('#verschluesseln');
const entschluesseln = document.querySelector('#entschluesseln');
const schluesselHinweis = document.querySelector('#key-error');
const laengenHinweis = document.querySelector('#laengen-hinweis');
const tabelleAusgabe = document.querySelector('#tabelle-ausgabe');

function tabelleZeigen(text, spalten, fuellAb) {
  const zeilen = text.length / spalten;
  const tabelle = document.createElement('table');
  tabelle.className = 'pfluegen-tabelle';
  const kopf = tabelle.createTHead().insertRow();
  for (let spalte = 0; spalte < spalten; spalte++) {
    const schritt = spalten - 1 - spalte;
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = `${schritt + 1}. ${schritt % 2 === 0 ? '↑' : '↓'}`;
    kopf.append(th);
  }
  const koerper = tabelle.createTBody();
  for (let zeile = 0; zeile < zeilen; zeile++) {
    const reihe = koerper.insertRow();
    for (let spalte = 0; spalte < spalten; spalte++) {
      const feld = zeile * spalten + spalte;
      const zelle = reihe.insertCell();
      zelle.textContent = text[feld];
      if (feld >= fuellAb) zelle.className = 'fuell';
    }
  }
  tabelleAusgabe.replaceChildren(tabelle);
}

function schluesselPruefen() {
  const gueltig = schluessel.validity.valid;
  schluesselHinweis.hidden = gueltig;
  verschluesseln.disabled = !gueltig;
  entschluesseln.disabled = !gueltig;
  return gueltig;
}

function hinweis(text) {
  laengenHinweis.textContent = text;
  laengenHinweis.dataset.result = text ? 'retry' : '';
}

verschluesseln.addEventListener('click', () => {
  const spalten = schluessel.valueAsNumber;
  const text = vorbereiten(klartext.value);
  if (!text) { hinweis('Gib einen Klartext mit mindestens einem Buchstaben ein.'); return; }
  hinweis('');
  const zeilen = Math.ceil(text.length / spalten);
  geheimtext.value = verschluesselnText(text, spalten);
  tabelleZeigen(text.padEnd(zeilen * spalten, 'X'), spalten, text.length);
});

entschluesseln.addEventListener('click', () => {
  const spalten = schluessel.valueAsNumber;
  const text = vorbereiten(geheimtext.value);
  if (!text) { hinweis('Gib einen Geheimtext mit mindestens einem Buchstaben ein.'); return; }
  if (text.length % spalten !== 0) {
    hinweis(`Der Geheimtext hat ${text.length} Buchstaben. Das lässt sich nicht ohne Rest durch ${spalten} teilen, also passt dieser Schlüssel nicht.`);
    return;
  }
  hinweis('');
  const ergebnis = entschluesselnText(text, spalten);
  klartext.value = ergebnis;
  tabelleZeigen(ergebnis, spalten, ergebnis.length);
});

schluessel.addEventListener('input', () => {
  if (schluesselPruefen()) verschluesseln.click();
});
schluesselPruefen();
verschluesseln.click();

const aufgaben = {
  encrypt: {
    loesung: [[verschluesselnText('INFORMATIK', 4)]],
    richtig: 'Richtig! Die Tabelle hat 3 Zeilen, und die beiden Füll-X sind jetzt im Geheimtext verteilt.',
    falsch: 'Prüfe, ob du unten rechts beginnst, die Füll-X mitzählst und die Richtung in jeder Spalte wechselst.'
  },
  decrypt: {
    loesung: [['KRYPTOLOGIE', entschluesselnText('XGOYRTOEILPK', 3)]],
    richtig: 'Richtig! Der Klartext heißt KRYPTOLOGIE. Das X am Ende war nur ein Füllbuchstabe.',
    falsch: 'Trage den Geheimtext auf dem Pflugweg in eine Tabelle mit 3 Spalten und 4 Zeilen ein und lies sie dann Zeile für Zeile.'
  },
  crack: {
    loesung: [['4'], ['PFLUEGEN']],
    richtig: 'Richtig! Mit 4 Spalten ergibt sich PFLUEGEN. Spaltenzahl 2 liefert dagegen nur Buchstabensalat.',
    falsch: 'Probiere nur Spaltenzahlen, durch die sich 8 ohne Rest teilen lässt, und prüfe, ob ein deutsches Wort entsteht.'
  },
  count: {
    loesung: [['3']],
    richtig: 'Richtig! Du brauchst 5 Zeilen mit je 5 Feldern, also 25 Felder. 25 − 22 = 3.',
    falsch: 'Rechne aus, wie viele Felder die kleinste passende Tabelle mit 5 Spalten hat, und ziehe 22 ab.'
  }
};

document.querySelectorAll('.exercise').forEach(formular => {
  const aufgabe = aufgaben[formular.dataset.check];
  const felder = [...formular.querySelectorAll('input')];
  const rueckmeldung = formular.querySelector('.feedback');

  formular.addEventListener('submit', ereignis => {
    ereignis.preventDefault();
    const richtig = felder.every((feld, index) => {
      const antwort = feld.type === 'number' ? String(feld.valueAsNumber) : vorbereiten(feld.value);
      return aufgabe.loesung[index].includes(antwort);
    });
    rueckmeldung.textContent = richtig ? aufgabe.richtig : aufgabe.falsch;
    rueckmeldung.dataset.result = richtig ? 'correct' : 'retry';
  });

  formular.addEventListener('input', () => {
    rueckmeldung.textContent = '';
  });
});
