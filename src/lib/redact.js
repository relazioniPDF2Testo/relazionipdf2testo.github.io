// Oscuramento dei dati personali (pseudonimizzazione, art. 4 e 25 GDPR).
// Nel testo a destra i dati oscurati restano leggibili su fondo scuro; quando si copia
// o si scarica, al loro posto c'è [omissis].

export const OMISSIS = '[omissis]';

const W = "A-Za-zÀ-ÖØ-öø-ÿ'’";
const CAP_WORD = `(?:[A-ZÀ-Ý][${W}]+|[A-ZÀ-Ý]{2,})`;
const NAME = `${CAP_WORD}(?:\\s+${CAP_WORD}){0,3}`;
const DATE = '\\d{1,2}[/.-]\\d{1,2}[/.-]\\d{2,4}';

// Ogni regola: espressione regolare e gruppo (o gruppi) da oscurare; 0 = tutta la corrispondenza.
const RULES = [
  // codice fiscale (con le lettere che sostituiscono le cifre in caso di omocodia)
  [/\b[A-Z]{6}[0-9LMNPQRSTUV]{2}[ABCDEHLMPRST][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]\b/gi, 0],
  // IBAN italiano, anche con spazi
  [/\bIT\s?\d{2}\s?[A-Z](?:\s?\d){10}(?:\s?[A-Z0-9]){12}\b/gi, 0],
  // email
  [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, 0],
  // telefoni: cellulari e fissi italiani, con o senza +39
  [/(?:\+39[\s.]?)?\b(?:3\d{2}|0\d{1,3})[\s./-]?\d{3,4}[\s.-]?\d{3,4}\b/g, 0],
  // numeri lunghi (tessera sanitaria, partita IVA, codici pratica)
  [/\b\d{11,20}\b/g, 0],
  // nomi dopo uno o più titoli o etichette ("Gentile Sig. Rossi Mario", "Paziente: …")
  [new RegExp(`(?:\\b(?:Paziente|Assistit[oa]|Sig\\.(?:ra|na)?|Signor[ae]?|Gent\\.(?:mo|ma|ile)?|Gentile|Egr\\.|Spett\\.(?:le)?|Dott\\.(?:ssa)?|Dr\\.(?:ssa)?|Prof\\.(?:ssa)?|Avv\\.|Ing\\.|Cognome e nome|Nome e cognome|Cognome|Nome|Richiedente|Intestatari[oa]|Beneficiari[oa]|Destinatari[oa])\\s*:?\\s+)+(${NAME})`, 'g'), 1],
  // luogo e data di nascita, in tutti e due gli ordini ("nato a X il …", "nato il … a X")
  [new RegExp(`\\b[Nn]at[oa]\\s+a\\s+(${NAME})(?:\\s*\\([A-Z]{2}\\))?(?:\\s*,?\\s*(?:il\\s+)?(${DATE}))?`, 'g'), [1, 2]],
  [new RegExp(`\\b[Nn]at[oa]\\s+(?:il\\s+)?(${DATE})(?:\\s*,?\\s*a\\s+(${NAME}))?`, 'g'), [1, 2]],
  [new RegExp(`\\b[Dd]ata di nascita:?\\s+(${DATE})`, 'g'), [1]],
  [new RegExp(`\\b[Ll]uogo di nascita:?\\s+(${NAME})`, 'g'), [1]],
  // indirizzi: via, piazza, corso… fino al numero civico
  [new RegExp(`\\b(?:Via|Viale|V\\.le|Piazza|P\\.zza|Piazzale|Corso|C\\.so|Largo|Vicolo|Contrada|C\\.da|Località|Loc\\.|Strada)\\s+[${W} .]{2,40}?,?\\s*\\d{1,4}(?:\\s?[A-Za-z])?(?:/[A-Za-z0-9]+)?\\b`, 'g'), 0],
  // CAP seguito dalla città, ed eventuale sigla della provincia
  [new RegExp(`\\b\\d{5}\\s+${NAME}(?:\\s*\\([A-Z]{2}\\))?`, 'g'), 0],
];

// Restituisce gli intervalli [inizio, fine) da oscurare, ordinati e senza sovrapposizioni.
export function findPersonal(text) {
  const found = [];
  for (const [re, g] of RULES) {
    const rx = new RegExp(re.source, re.flags.includes('d') ? re.flags : `${re.flags}d`);
    for (const m of text.matchAll(rx)) {
      for (const k of [].concat(g)) {
        const span = m.indices[k];
        if (span && span[1] > span[0]) found.push([span[0], span[1]]);
      }
    }
  }
  found.sort((x, y) => x[0] - y[0] || y[1] - x[1]);
  const out = [];
  for (const r of found) {
    const last = out[out.length - 1];
    if (last && r[0] < last[1]) last[1] = Math.max(last[1], r[1]);
    else out.push([...r]);
  }
  return out;
}
