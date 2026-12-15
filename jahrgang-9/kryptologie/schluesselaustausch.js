// Farben als RGB. Eine Mischung ist eine Liste von Farbanteilen,
// gemischt wird, indem man den Durchschnitt aller Anteile bildet.
const farben = {
  gelb: { name: 'Gelb', rgb: [245, 205, 40] },
  rot: { name: 'Rot', rgb: [210, 40, 50] },
  blau: { name: 'Blau', rgb: [30, 80, 200] },
  gruen: { name: 'Grün', rgb: [30, 150, 70] },
  violett: { name: 'Violett', rgb: [130, 50, 160] },
  tuerkis: { name: 'Türkis', rgb: [20, 170, 180] },
  braun: { name: 'Braun', rgb: [120, 70, 30] }
};
const grundfarbe = 'gelb';
const geheimeFarben = ['rot', 'blau', 'gruen', 'violett', 'tuerkis', 'braun'];

function mischen(anteile) {
  const summe = [0, 0, 0];
  anteile.forEach(farbe => farben[farbe].rgb.forEach((wert, i) => { summe[i] += wert; }));
  return `rgb(${summe.map(wert => Math.round(wert / anteile.length)).join(', ')})`;
}

function klecks(element, anteile, beschriftung) {
  element.style.background = mischen(anteile);
  element.dataset.leer = 'false';
  element.querySelector('span').textContent = beschriftung;
}

function leeren(element) {
  element.style.background = '';
  element.dataset.leer = 'true';
  element.querySelector('span').textContent = '?';
}

const auswahl = { alice: null, bob: null };

function farbwahlBauen(person) {
  const liste = document.querySelector(`#wahl-${person}`);
  geheimeFarben.forEach(farbe => {
    const knopf = document.createElement('button');
    knopf.type = 'button';
    knopf.className = 'farbwahl';
    knopf.style.background = mischen([farbe]);
    knopf.setAttribute('aria-pressed', 'false');
    knopf.setAttribute('aria-label', farben[farbe].name);
    knopf.title = farben[farbe].name;
    knopf.addEventListener('click', () => {
      auswahl[person] = farbe;
      liste.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === knopf)));
      klecks(document.querySelector(`#geheim-${person}`), [farbe], `geheim: ${farben[farbe].name}`);
      zuruecksetzen(1);
    });
    liste.append(knopf);
  });
}

const schritte = {
  mischen: document.querySelector('#schritt-mischen'),
  tauschen: document.querySelector('#schritt-tauschen'),
  eve: document.querySelector('#schritt-eve')
};
const meldung = document.querySelector('#werkstatt-meldung');

// Alles ab Schritt `ab` wieder leeren.
function zuruecksetzen(ab) {
  if (ab <= 1) {
    ['misch-alice', 'misch-bob', 'leitung-alice', 'leitung-bob'].forEach(id => leeren(document.querySelector(`#${id}`)));
  }
  if (ab <= 2) {
    ['ende-alice', 'ende-bob'].forEach(id => leeren(document.querySelector(`#${id}`)));
  }
  leeren(document.querySelector('#eve-versuch'));
  schritte.mischen.disabled = !(auswahl.alice && auswahl.bob);
  schritte.tauschen.disabled = ab <= 1;
  schritte.eve.disabled = ab <= 2;
  meldung.textContent = auswahl.alice && auswahl.bob
    ? 'Beide haben eine geheime Farbe gewählt. Weiter mit Schritt 2.'
    : 'Wähle für Alice und für Bob je eine geheime Farbe.';
}

schritte.mischen.addEventListener('click', () => {
  const a = auswahl.alice;
  const b = auswahl.bob;
  klecks(document.querySelector('#misch-alice'), [grundfarbe, a], 'Gelb + geheim');
  klecks(document.querySelector('#misch-bob'), [grundfarbe, b], 'Gelb + geheim');
  klecks(document.querySelector('#leitung-alice'), [grundfarbe, a], 'von Alice');
  klecks(document.querySelector('#leitung-bob'), [grundfarbe, b], 'von Bob');
  zuruecksetzen(2);
  schritte.tauschen.disabled = false;
  meldung.textContent = 'Die beiden Mischungen gehen über die Leitung. Eve sieht sie. Weiter mit Schritt 3.';
});

schritte.tauschen.addEventListener('click', () => {
  const a = auswahl.alice;
  const b = auswahl.bob;
  klecks(document.querySelector('#ende-alice'), [grundfarbe, b, a], 'gemeinsame Farbe');
  klecks(document.querySelector('#ende-bob'), [grundfarbe, a, b], 'gemeinsame Farbe');
  schritte.eve.disabled = false;
  meldung.textContent = 'Alice und Bob haben jetzt genau dieselbe Farbe, obwohl keiner die geheime Farbe des anderen kennt.';
});

schritte.eve.addEventListener('click', () => {
  klecks(document.querySelector('#eve-versuch'), [grundfarbe, auswahl.alice, grundfarbe, auswahl.bob], 'Eves Versuch');
  meldung.textContent = 'Eve mischt die beiden Mischungen von der Leitung. Darin steckt das Gelb aber zweimal. Ihre Farbe ist darum zu gelb und passt nicht zur gemeinsamen Farbe.';
});

farbwahlBauen('alice');
farbwahlBauen('bob');
klecks(document.querySelector('#grund'), [grundfarbe], 'Gelb (öffentlich)');
zuruecksetzen(1);

// Aufgaben mit Auswahlantworten
const aufgaben = {
  eve: {
    richtig: 'Richtig! Eve sieht nur das, was über die Leitung geht: die Grundfarbe und die beiden Mischungen.',
    falsch: 'Überlege, welche Farben Alice und Bob wirklich verschicken. Was behalten sie für sich?'
  },
  geheim: {
    richtig: 'Richtig! Die Grundfarbe und die Mischungen dürfen alle sehen. Geheim bleibt nur die eigene Farbe.',
    falsch: 'Die Grundfarbe und die Mischungen gehen über die Leitung. Was bleibt dann noch übrig?'
  },
  zuviel: {
    richtig: 'Richtig! In beiden Mischungen steckt Gelb, also hat Eves Mischung doppelt so viel Gelb wie die gemeinsame Farbe.',
    falsch: 'Vergleiche, welche Farbanteile in der gemeinsamen Farbe und in Eves Mischung stecken. Probiere es in der Werkstatt aus.'
  },
  wozu: {
    richtig: 'Richtig! Die gemeinsame Farbe ist der Schlüssel. Damit verschlüsseln Alice und Bob ihre Nachrichten mit einem symmetrischen Verfahren.',
    falsch: 'Alice und Bob wollten eigentlich einen Schlüssel austauschen. Was machen sie mit einem Schlüssel?'
  }
};

document.querySelectorAll('.exercise').forEach(formular => {
  const aufgabe = aufgaben[formular.dataset.check];
  const rueckmeldung = formular.querySelector('.feedback');
  formular.addEventListener('submit', ereignis => {
    ereignis.preventDefault();
    const gewaehlt = formular.querySelector('input:checked');
    const richtig = gewaehlt && gewaehlt.value === 'ja';
    rueckmeldung.textContent = richtig ? aufgabe.richtig : aufgabe.falsch;
    rueckmeldung.dataset.result = richtig ? 'correct' : 'retry';
  });
  formular.addEventListener('change', () => { rueckmeldung.textContent = ''; });
});
