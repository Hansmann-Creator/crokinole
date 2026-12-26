/* Die drei Spielmodi: Wertung und Texte. Reine Funktionen, ohne Brett und Bildschirm; die Partie M lebt in game.js.
   Eine Runde ist überall gleich: 8 Steine je Seite, gezählt wird am Ende. Die Modi unterscheiden sich darin, was der
   Rundensieg bringt und wann Schluss ist.
   - spiel: 2 Zähler für den Rundensieg, je 1 bei Gleichstand, 4 Runden; steht es dann gleich, wird weitergespielt, bis eine Runde entscheidet.
   - match: Spiele wie oben, wer zuerst 2 davon hat, gewinnt.
   - hundert: Der Rundensieger bekommt den Unterschied der Punkte, wer zuerst 100 hat, gewinnt.
   In M: modus, round (Runde im laufenden Spiel), nr (Runde seit Partiebeginn), pts (Zähler oder Punkte), games (gewonnene Spiele). */
window.CrokModi = (() => {
  const RUNDEN = 4, SPIELE = 2, ZIEL = 100;
  const MODI = {
    spiel: { name: 'Ein Spiel', kurz: '4 Runden. Wer mehr davon holt, gewinnt.', regeln: [
      ['Runde', 'Jeder schnipst abwechselnd 8 Steine. Dann zählen die Felder: 5, 10, 15 und 20 im Loch.'],
      ['Wertung', 'Wer mehr Punkte hat, bekommt 2 Zähler. Bei Gleichstand bekommt jeder 1.'],
      ['Sieg', 'Nach 4 Runden gewinnt, wer mehr Zähler hat. Steht es gleich, entscheidet eine Extrarunde.']] },
    match: { name: 'Match', kurz: 'Wer zuerst 2 Spiele gewinnt. Ein Spiel hat 4 Runden.', regeln: [
      ['Runde', 'Jeder schnipst abwechselnd 8 Steine. Dann zählen die Felder: 5, 10, 15 und 20 im Loch.'],
      ['Spiel', '4 Runden. Ein Rundensieg bringt 2 Zähler, ein Gleichstand jedem 1. Wer mehr Zähler hat, gewinnt das Spiel. Steht es gleich, entscheidet eine Extrarunde.'],
      ['Sieg', 'Wie Sätze beim Tennis: Wer zuerst 2 Spiele hat, gewinnt das Match.']] },
    hundert: { name: 'Bis 100', kurz: 'Der Punkteunterschied zählt, bis jemand 100 hat.', regeln: [
      ['Runde', 'Jeder schnipst abwechselnd 8 Steine. Dann zählen die Felder: 5, 10, 15 und 20 im Loch.'],
      ['Wertung', 'Wer mehr Punkte hat, bekommt den Unterschied gutgeschrieben, bei 45 zu 30 also 15. Bei Gleichstand bekommt niemand etwas.'],
      ['Sieg', 'Wer zuerst 100 hat, gewinnt. Die Zahl der Runden ist offen.']] }
  };
  const gibt = (m) => typeof m === 'string' && Object.prototype.hasOwnProperty.call(MODI, m);
  const vorn = (p) => (p[0] === p[1] ? -1 : p[0] > p[1] ? 0 : 1);

  /* Eine Runde ist ausgezählt (tot): Zähler und Spiele fortschreiben. add: was jeder bekommt; gw: wer damit ein Spiel
     gewonnen hat, sonst -1; ende: ob die Partie vorbei ist. */
  function werte(M, tot) {
    const w = vorn(tot), add = M.modus === 'hundert' ? [Math.max(0, tot[0] - tot[1]), Math.max(0, tot[1] - tot[0])] : w < 0 ? [1, 1] : w ? [0, 2] : [2, 0];
    M.pts = [M.pts[0] + add[0], M.pts[1] + add[1]];
    if (M.modus === 'hundert') return { add, gw: -1, ende: Math.max(...M.pts) >= ZIEL };
    const gw = M.round >= RUNDEN ? vorn(M.pts) : -1;
    if (gw >= 0) M.games = M.games.map((g, s) => g + (s === gw ? 1 : 0));
    return { add, gw, ende: gw >= 0 && (M.modus === 'spiel' || M.games[gw] >= SPIELE) };
  }
  const sieger = (M) => vorn(M.modus === 'match' ? M.games : M.pts);
  const endstand = (M) => (M.modus === 'match' ? M.games : M.pts).slice();
  /* Nach einer Runde, die die Partie nicht beendet hat. Das Anspiel wechselt immer, auch von Spiel zu Spiel. */
  function weiter(M) {
    M.nr++; M.starter = 1 - M.starter;
    if (M.res && M.res.gw >= 0) { M.round = 1; M.pts = [0, 0]; M.won = []; } else M.round++;
  }

  /* Was die Anzeigen brauchen. */
  const spielNr = (M) => M.games[0] + M.games[1] + (M.phase !== 'play' && M.res && M.res.gw >= 0 ? 0 : 1);      // nach der letzten Runde ist noch das beendete Spiel gemeint
  /* gewonnene Runden je Seite im laufenden Spiel; ein Gleichstand zählt für niemanden */
  const runden = (M) => [0, 1].map((s) => (M.won || []).filter((w) => w === s).length);
  /* Wer wie viel gewonnen hat, als Bild: Spiele sind Pokale, Runden Felder. Die linke Seite füllt von links, die rechte von rechts, jede in
     ihrer Farbe (--li, --re); in der Mitte bleibt, was noch offen ist. Gleichstände sind zweifarbig. Die Zahlen stehen außen daneben. */
  const POKAL = '<svg viewBox="0 0 24 24"><path d="M6.5 3h11v1.800H21V8c0 2.900-1.800 4.600-4.300 5a5.600 5.600 0 0 1-3.200 2.500v2.700h3.300V21H7.200v-2.800h3.300v-2.700A5.600 5.600 0 0 1 7.300 13C4.800 12.600 3 10.900 3 8V4.800h3.500z"/></svg>';
  function reihe(art, n, von, gleich, zug) {
    const T = []; for (let k = 0; k < von; k++) T.push(k < n[0] ? 'li' : k >= von - n[1] ? 're' : k < n[0] + gleich ? 'un' : 'frei' + (zug && k === n[0] + gleich ? ' jetzt' : ''));
    return `<span class="rh ${art}"><b class="li">${n[0]}</b><span>${T.map((c) => `<i class="${c}">${art === 'spiele' ? POKAL : ''}</i>`).join('')}</span><b class="re">${n[1]}</b></span>`;
  }
  /* mitte: das alles als HTML, für den Spielstand oben und die Zettel „Am Tisch“; sagt: dasselbe in Worten */
  function anzeige(M) {
    const extra = M.round > RUNDEN, p = M.pts.join(' : '), r = runden(M), rt = r.join(' : '), play = M.phase === 'play', von = Math.max(RUNDEN, play ? M.round : 0, (M.won || []).length),
      felder = reihe('runden', r, von, (M.won || []).filter((w) => w === 2).length, play);
    if (M.modus === 'hundert') return { kopf: 'Runde ' + M.round, spalte: 'von 100', mitte: `<span class="wort">Gesamt</span><span class="rh zahl"><b class="li">${M.pts[0]}</b>:<b class="re">${M.pts[1]}</b></span>`, sagt: 'Gesamt ' + p + ', Ziel ' + ZIEL };
    if (M.modus === 'match') return { kopf: 'Spiel ' + spielNr(M) + (extra ? ', extra' : ', Runde ' + M.round), spalte: 'Zähler', mitte: reihe('spiele', M.games, 2 * SPIELE - 1, 0, false) + felder, sagt: 'Gewonnene Spiele ' + M.games.join(' : ') + ', gewonnene Runden ' + rt + (extra ? ', Extrarunde' : ''), spiele: M.games };
    const wort = extra ? 'Extrarunde' : 'Runde ' + M.round + ' von ' + RUNDEN;
    return { kopf: wort, spalte: 'Zähler', mitte: `<span class="wort">${wort}</span>` + felder, sagt: wort + ', gewonnene Runden ' + rt };
  }
  /* Ein Satz zum Stand der Partie, für die Erklärung beim Antippen. name(s): wie die Seite s heißt */
  function lage(M, name) {
    const paar = (a) => name(0) + ' ' + a[0] + ', ' + name(1) + ' ' + a[1], r = M.round > RUNDEN ? 'Extrarunde' : 'Runde ' + M.round + ' von ' + RUNDEN;
    if (M.modus === 'hundert') return 'Gerade: Runde ' + M.round + '. Gesamt: ' + paar(M.pts) + '.';
    return 'Gerade: ' + (M.modus === 'match' ? 'Spiel ' + spielNr(M) + ', ' + r + '. Gewonnene Spiele: ' + paar(M.games) + '.' : r + '.') + ' Gewonnene Runden: ' + paar(runden(M)) + '.' + (r === 'Extrarunde' || M.round > 1 ? ' Zähler: ' + paar(M.pts) + '.' : '');
  }
  /* Der Satz unter der Tabelle am Rundenende: was die Runde gebracht hat und wie es weitergeht. */
  function ergebnis(M, name) {
    const { add, tot, gw } = M.res, w = vorn(add), ende = M.phase === 'matchEnd';
    if (M.modus === 'hundert') {
      const v = vorn(M.pts), a = w < 0 ? 'Gleichstand, niemand bekommt Punkte.' : name(w) + ': ' + tot[w] + ' − ' + tot[1 - w] + ' = ' + add[w] + ' Punkte dazu.';
      return a + (ende ? '' : v < 0 ? ' Beide brauchen noch ' + (ZIEL - M.pts[0]) + '.' : ' ' + name(v) + ': noch ' + (ZIEL - M.pts[v]) + ' bis 100.');
    }
    const a = w < 0 ? 'Gleichstand, je 1 Zähler.' : name(w) + ': 2 Zähler dazu.';
    if (ende) return M.modus === 'match' ? 'Spiele ' + M.games.join(' : ') + '.' : 'Zähler ' + M.pts.join(' : ') + '.';
    if (gw >= 0) return 'Spiele ' + M.games.join(' : ') + '. Wer zuerst ' + SPIELE + ' hat, gewinnt.';
    const n = RUNDEN - M.round;
    return a + (n > 0 ? ' Noch ' + (n === 1 ? 'eine Runde.' : n + ' Runden.') : ' Es steht ' + M.pts.join(' : ') + ', eine Extrarunde entscheidet.');
  }
  const knopf = (M) => (M.phase === 'matchEnd' ? 'Revanche' : M.res.gw >= 0 ? 'Nächstes Spiel' : M.modus !== 'hundert' && M.round >= RUNDEN ? 'Extrarunde' : 'Nächste Runde');
  return { MODI, RUNDEN, SPIELE, ZIEL, gibt, werte, weiter, sieger, endstand, spielNr, anzeige, lage, ergebnis, knopf, runden };
})();
