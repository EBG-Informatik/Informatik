function vorbereiten(text) {
  return text
    .toUpperCase()
    .replace(/Ä/g, 'AE')
    .replace(/Ö/g, 'OE')
    .replace(/Ü/g, 'UE')
    .replace(/ß/g, 'SS')
    .replace(/[^A-Z]/g, '');
}

// Zeile jedes Buchstabens im Zickzack: 0, 1, …, n−1, n−2, …, 1, 0, 1, …
function zickzack(laenge, zeilen) {
  const zyklus = 2 * (zeilen - 1);
  return Array.from({ length: laenge }, (_, i) => {
    const r = i % zyklus;
    return r < zeilen ? r : zyklus - r;
  });
}

// Reihenfolge, in der die Positionen beim Auslesen drankommen: erst Zeile 1, dann Zeile 2 …
function leseReihenfolge(laenge, zeilen) {
  const zeileVon = zickzack(laenge, zeilen);
  const reihenfolge = [];
  for (let zeile = 0; zeile < zeilen; zeile++) {
    zeileVon.forEach((z, position) => { if (z === zeile) reihenfolge.push(position); });
  }
  return reihenfolge;
}

function verschluesselnText(klartext, zeilen) {
  const text = vorbereiten(klartext);
  return leseReihenfolge(text.length, zeilen).map(position => text[position]).join('');
}

function entschluesselnText(geheimtext, zeilen) {
  const text = vorbereiten(geheimtext);
  const ergebnis = [];
  leseReihenfolge(text.length, zeilen).forEach((position, index) => { ergebnis[position] = text[index]; });
  return ergebnis.join('');
}

const klartext = document.querySelector('#klartext');
const geheimtext = document.querySelector('#geheimtext');
const schluessel = document.querySelector('#schluessel');
const verschluesseln = document.querySelector('#verschluesseln');
const entschluesseln = document.querySelector('#entschluesseln');
const schluesselHinweis = document.querySelector('#key-error');
const textHinweis = document.querySelector('#text-hinweis');
const zaunAusgabe = document.querySelector('#zaun-ausgabe');

function zaunZeigen(text, zeilen) {
  const zeileVon = zickzack(text.length, zeilen);
  const tabelle = document.createElement('table');
  tabelle.className = 'gartenzaun-tabelle';
  const koerper = tabelle.createTBody();
  for (let zeile = 0; zeile < zeilen; zeile++) {
    const reihe = koerper.insertRow();
    const kopf = document.createElement('th');
    kopf.scope = 'row';
    kopf.textContent = `Zeile ${zeile + 1}`;
    reihe.append(kopf);
    [...text].forEach((buchstabe, position) => {
      const zelle = reihe.insertCell();
      if (zeileVon[position] === zeile) {
        zelle.textContent = buchstabe;
        zelle.className = 'belegt';
      }
    });
  }
  zaunAusgabe.replaceChildren(tabelle);
}

function schluesselPruefen() {
  const gueltig = schluessel.validity.valid;
  schluesselHinweis.hidden = gueltig;
  verschluesseln.disabled = !gueltig;
  entschluesseln.disabled = !gueltig;
  return gueltig;
}

function hinweis(text) {
  textHinweis.textContent = text;
  textHinweis.dataset.result = text ? 'retry' : '';
}

verschluesseln.addEventListener('click', () => {
  const text = vorbereiten(klartext.value);
  if (!text) { hinweis('Gib einen Klartext mit mindestens einem Buchstaben ein.'); return; }
  hinweis('');
  geheimtext.value = verschluesselnText(text, schluessel.valueAsNumber);
  zaunZeigen(text, schluessel.valueAsNumber);
});

entschluesseln.addEventListener('click', () => {
  const text = vorbereiten(geheimtext.value);
  if (!text) { hinweis('Gib einen Geheimtext mit mindestens einem Buchstaben ein.'); return; }
  hinweis('');
  const ergebnis = entschluesselnText(text, schluessel.valueAsNumber);
  klartext.value = ergebnis;
  zaunZeigen(ergebnis, schluessel.valueAsNumber);
});

schluessel.addEventListener('input', () => {
  if (schluesselPruefen()) verschluesseln.click();
});
schluesselPruefen();
verschluesseln.click();

const aufgaben = {
  encrypt: {
    loesung: [[verschluesselnText('GARTENZAUN', 2)]],
    richtig: 'Richtig! Oben stehen G, R, E, Z, U und unten A, T, N, A, N.',
    falsch: 'Schreibe die Buchstaben abwechselnd in die obere und die untere Zeile. Lies dann erst die ganze obere Zeile und danach die untere.'
  },
  decrypt: {
    loesung: [[entschluesselnText('SUECLESLHS', 3)]],
    richtig: 'Richtig! Der Klartext heißt SCHLUESSEL.',
    falsch: 'Zeichne zuerst den Zickzack mit leeren Kästchen für 10 Buchstaben. Fülle dann Zeile 1 mit den ersten Buchstaben des Geheimtexts, danach Zeile 2 und Zeile 3.'
  },
  crack: {
    loesung: [['4'], ['VERSCHLUESSELN']],
    richtig: 'Richtig! Mit 4 Zeilen ergibt sich VERSCHLUESSELN.',
    falsch: 'Probiere im Werkzeug die Zeilenzahlen der Reihe nach aus, bis ein deutsches Wort entsteht.'
  },
  count: {
    loesung: [['3']],
    richtig: 'Richtig! Bei 3 Zeilen landet jeder 4. Buchstabe oben: der 1., 5. und 9.',
    falsch: 'Zeichne den Zickzack für 10 Buchstaben und 3 Zeilen auf und zähle die Buchstaben in Zeile 1.'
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
