// Copia in public/ i file di Tesseract e di PDF.js (worker, motore WebAssembly, modello italiano),
// così il sito non dipende da CDN esterne.
import { cpSync, mkdirSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const nm = join(root, 'node_modules');
const out = join(root, 'public', 'tesseract');

mkdirSync(join(out, 'core'), { recursive: true });
mkdirSync(join(out, 'lang'), { recursive: true });

cpSync(join(nm, 'tesseract.js', 'dist', 'worker.min.js'), join(out, 'worker.min.js'));

const coreDir = join(nm, 'tesseract.js-core');
// Con il motore LSTM (oem 1) servono solo le varianti "-lstm"; il browser ne scarica una.
for (const f of readdirSync(coreDir)) {
  if (f.endsWith('-lstm.wasm.js')) cpSync(join(coreDir, f), join(out, 'core', f));
}

// Modello "best_int": solo LSTM, quantizzato, buon compromesso tra precisione e velocità.
cpSync(
  join(nm, '@tesseract.js-data', 'ita', '4.0.0_best_int', 'ita.traineddata.gz'),
  join(out, 'lang', 'ita.traineddata.gz'),
);

// Mappe dei caratteri e font standard di PDF.js, per leggere il testo dei PDF digitali offline.
const pdfOut = join(root, 'public', 'pdfjs');
cpSync(join(nm, 'pdfjs-dist', 'cmaps'), join(pdfOut, 'cmaps'), { recursive: true });
cpSync(join(nm, 'pdfjs-dist', 'standard_fonts'), join(pdfOut, 'standard_fonts'), { recursive: true });
// Decodificatori delle immagini compresse JBIG2 e JPEG 2000, usati da molti scanner:
// senza questi le pagine scansionate risultano bianche. Più i profili colore ICC.
cpSync(join(nm, 'pdfjs-dist', 'wasm'), join(pdfOut, 'wasm'), { recursive: true });
cpSync(join(nm, 'pdfjs-dist', 'iccs'), join(pdfOut, 'iccs'), { recursive: true });

console.log('Asset di Tesseract e PDF.js copiati in public/');
