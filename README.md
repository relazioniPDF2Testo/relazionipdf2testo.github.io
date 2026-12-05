# Relazioni, dal PDF al testo

Realizzato da Gianni Di Girolamo.

Sito per trasformare relazioni mediche in PDF (scansionate o digitali) in testo modificabile, Word o Markdown.
Tutto avviene nel browser: i documenti non vengono mai inviati a un server. Dopo la prima apertura funziona anche senza internet e si può installare come app da Chrome.

Indirizzo: https://relazionipdf2testo.github.io/

## Come funziona

1. **Carica**: il PDF viene aperto con PDF.js. Per ogni pagina si capisce se il testo è già nel file (PDF digitale) o se è una scansione. Le scansioni vengono raddrizzate (profilo di proiezione); su richiesta vengono proposte le zone da non leggere (loghi, timbri, firme). Uno strato di testo invisibile messo dallo scanner non conta: quella pagina viene riletta con l'OCR.
2. **Controlla le pagine**: ogni pagina si può ruotare (a sinistra, a destra, sottosopra) o specchiare, anche tutte insieme; le zone già disegnate seguono la pagina. Con lo strumento *Copri* si escludono altre parti; con *Tabella* si segnalano le tabelle e si sistemano le linee delle colonne.
3. **Testo pronto**: per le pagine digitali il testo si prende direttamente dal PDF; per le scansioni si usa l'OCR di Tesseract.js (modello italiano incluso nel sito). Il documento e il testo scorrono insieme; le parole incerte dell'OCR, soprattutto i numeri, sono evidenziate in giallo. Il testo si può copiare o scaricare in Word (.docx) o Markdown (.md).

I documenti restano nell'archivio del browser (IndexedDB) e si cancellano da soli 30 giorni dopo l'ultima apertura.

## Privacy (GDPR)

- **Nessun trattamento lato server**: PDF, OCR ed export avvengono nel browser. Il sito non ha backend.
- **Nessuna uscita di dati possibile**: la Content Security Policy in `index.html` permette connessioni solo verso il sito stesso (`connect-src 'self'`), niente CDN, font esterni o servizi terzi; `referrer` disattivato.
- **Conservazione limitata**: documenti e testo restano nel browser per 30 o 7 giorni dall'ultima apertura, oppure solo finché il sito è aperto (scelta nella prima schermata); si possono eliminare singolarmente o tutti insieme.
- **Nessun cookie, tracciamento o statistica**. In `localStorage` c'è solo la preferenza "Esclusione automatica"; la cache del service worker contiene solo i file del sito.
- **Hosting**: GitHub Pages riceve, come per ogni sito, l'indirizzo IP di chi lo apre, mai i documenti.
- L'informativa breve è nella finestra "I documenti restano su questo computer" in alto a destra.

## Offline

Un service worker (vite-plugin-pwa / Workbox) mette in cache tutto ciò che serve: motore OCR, modello italiano, PDF.js con mappe dei caratteri, font. Gli aggiornamenti del sito si applicano solo quando si torna alla prima schermata, per non interrompere un lavoro in corso.

## Sviluppo

```bash
npm install
npm run dev      # sito in locale
npm run build    # versione da pubblicare in dist/
```

La pubblicazione su GitHub Pages è automatica a ogni push su `main` (vedi `.github/workflows/deploy.yml`).
Nella repository non vanno mai messi PDF o documenti veri: il `.gitignore` li esclude.
