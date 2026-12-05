# Dal PDF al testo

**Trasforma un PDF, scansionato o digitale, in testo da correggere, copiare o scaricare in Word e Markdown.
Tutto succede nel browser: i documenti non lasciano mai il computer, e dopo la prima apertura funziona anche senza internet.**

👉 **[relazionipdf2testo.github.io](https://relazionipdf2testo.github.io/)**

Realizzato da Gianni Di Girolamo.

![Il testo letto accanto al documento originale](docs/screenshots/03-testo-pronto.png)

## Perché

Copiare a mano il testo di un PDF scansionato è lento e porta a errori. I convertitori online invece chiedono di caricare i documenti sui loro server, e con lettere, referti o pratiche personali non va bene.
Questo sito fa la lettura (OCR) direttamente nel browser, con un'interfaccia pensata per chi non è pratico: tre passi, pulsanti grandi, nessun account.

## Come si usa

| | |
|---|---|
| ![Carica il documento](docs/screenshots/01-carica.png) | **1. Carica il documento**<br>Trascina il PDF o sceglilo dal computer. Per ogni pagina il sito capisce da solo se il testo è già nel file (PDF digitale) o se è una scansione da leggere con l'OCR. |
| ![Controlla le pagine](docs/screenshots/02-controlla-le-pagine.png) | **2. Controlla le pagine**<br>Copri le parti da non leggere (loghi, timbri, intestazioni), segna le tabelle e sistema le colonne, scegli le pagine. Le pagine storte vengono raddrizzate; quelle girate si ruotano, si mettono dritte o si specchiano con un clic. |
| ![Testo pronto](docs/screenshots/03-testo-pronto.png) | **3. Testo pronto**<br>Il documento e il testo scorrono insieme. Le parole su cui l'OCR è meno sicuro, soprattutto i numeri, sono in giallo. Il testo si corregge lì, poi si copia o si scarica in **Word (.docx)** o **Markdown (.md)**. |
| ![Oscuramento dei dati personali](docs/screenshots/04-oscuramento.png) | **Oscura i dati personali**<br>"Trova dati personali" individua nomi dopo un titolo, codici fiscali, date e luoghi di nascita, indirizzi, telefoni, email e IBAN; "Oscura la selezione" nasconde qualsiasi altra parte. Nella copia e nei file scaricati al loro posto c'è `[omissis]`. |

## Funzioni

- **PDF digitali e scansioni**: per le pagine digitali il testo si prende così com'è, esatto e immediato; per le scansioni c'è l'OCR in italiano. Uno strato di testo invisibile messo dallo scanner non conta, perché è spesso impreciso: quella pagina viene riletta.
- **Immagini compresse degli scanner** (JBIG2, JPEG 2000) decodificate correttamente.
- **Raddrizzamento automatico** delle pagine storte, con stima dell'angolo dal profilo di proiezione delle righe.
- **Orientamento**: ruota a sinistra o a destra, gira sottosopra, specchia; una pagina o tutte insieme.
- **Coperture e tabelle**: rettangoli per escludere parti; tabelle lette colonna per colonna, con le linee delle colonne proposte e spostabili.
- **Esclusione automatica** (facoltativa) di loghi, timbri e firme.
- **Ingrandimento** fino al 400% a piena risoluzione, anche con Ctrl + rotellina.
- **Correzioni automatiche**: parole spezzate a fine riga, confusioni tipiche nei numeri (O/0, l/1), unità di misura, legature dei PDF creati con Word (Ʃ → tt, Ɵ → ti).
- **Archivio locale**: i documenti si riaprono con le correzioni fatte, e si cancellano da soli.
- **Offline e installabile**: da Chrome si installa come app con la sua icona.

## Privacy

Il sito è costruito perché i dati restino sul computer di chi lo usa.

- **Nessun server**: lettura, OCR ed export avvengono nel browser. Il sito non ha un backend.
- **Nessuna uscita di dati possibile**: la Content Security Policy permette connessioni solo verso il sito stesso. Niente CDN, font esterni, analisi o servizi di terze parti, e il referrer è disattivato.
- **Conservazione a scelta**: 30 giorni, 7 giorni oppure solo finché il sito è aperto. I documenti si possono eliminare uno per uno o tutti insieme.
- **Oscuramento** dei dati personali prima di copiare o scaricare il testo.
- **Nessun cookie, tracciamento o statistica.** In `localStorage` ci sono solo due preferenze.
- **Hosting**: GitHub Pages riceve, come per ogni sito, l'indirizzo IP di chi lo apre, mai i documenti.

Chi usa il sito per dati di altre persone (pazienti, studenti, clienti) resta titolare del trattamento: conviene proteggere il computer con password e cifratura del disco.

## Come funziona

| Parte | Strumento |
|---|---|
| Lettura e rendering del PDF | [PDF.js](https://mozilla.github.io/pdf.js/) |
| OCR | [Tesseract.js](https://tesseract.projectnaptha.com/) con il modello italiano `best_int` |
| File Word | [docx](https://docx.js.org/) |
| Offline | Service worker con [vite-plugin-pwa](https://vite-pwa-org.netlify.app/) (Workbox) |
| Build | [Vite](https://vite.dev/), JavaScript senza framework |
| Caratteri | Atkinson Hyperlegible Next e Source Serif 4, ospitati dal sito |

Tutti i file che servono per lavorare (motore OCR, modello italiano, decodificatori e caratteri di PDF.js) sono serviti dal sito stesso e messi in cache dal service worker.

## Sviluppo

```bash
npm install
npm run dev      # sito in locale
npm run build    # versione da pubblicare in dist/
```

La pubblicazione su GitHub Pages è automatica a ogni push su `main` (`.github/workflows/deploy.yml`).
Nella repository non vanno mai messi documenti veri: il `.gitignore` esclude PDF e file Word, e gli screenshot qui sopra usano dati inventati.
