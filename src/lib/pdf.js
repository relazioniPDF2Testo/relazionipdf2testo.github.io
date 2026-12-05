import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { hasVisibleText } from './textlayer.js';
import { NO_TURN } from './orient.js';
import { makeCanvas, scaledCopy, grayOf, binarize, estimateSkew, straighten, detectFigures, canvasToBlob } from './image.js';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
const BASE = import.meta.env.BASE_URL;

export async function openPdf(blob) {
  const data = new Uint8Array(await blob.arrayBuffer());
  // mappe dei caratteri e font standard sono serviti dal sito stesso: funzionano anche offline
  return pdfjs.getDocument({
    data,
    cMapUrl: `${BASE}pdfjs/cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `${BASE}pdfjs/standard_fonts/`,
    wasmUrl: `${BASE}pdfjs/wasm/`,
    iccUrl: `${BASE}pdfjs/iccs/`,
  }).promise;
}

// Rende la pagina a circa 300 dpi (lato corto ~2480 px per un A4), già ruotata e
// specchiata secondo l'orientamento scelto (vedi orient.js).
async function renderFull(pdf, n, o = NO_TURN) {
  const page = await pdf.getPage(n);
  const rotation = (page.rotate + (o.r || 0)) % 360;
  const vp1 = page.getViewport({ scale: 1, rotation });
  const scale = Math.max(1.5, Math.min(4.5, 2480 / Math.min(vp1.width, vp1.height)));
  const vp = page.getViewport({ scale, rotation });
  const canvas = makeCanvas(vp.width, vp.height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, canvasContext: ctx, viewport: vp }).promise;
  page.cleanup();
  if (!o.m) return canvas;
  const flipped = makeCanvas(canvas.width, canvas.height);
  const fctx = flipped.getContext('2d');
  fctx.translate(canvas.width, 0);
  fctx.scale(-1, 1);
  fctx.drawImage(canvas, 0, 0);
  return flipped;
}

// Prima analisi di una pagina: testo digitale o scansione, inclinazione,
// zone grafiche proposte, anteprima. Le pagine digitali non si raddrizzano:
// il loro testo ha già le coordinate giuste.
export async function preparePage(pdf, n, o = NO_TURN, known = null) {
  let digital = false;
  if (known !== null) digital = known;
  else { try { digital = await hasVisibleText(await pdf.getPage(n)); } catch { /* si tratta come scansione */ } }
  const full = await renderFull(pdf, n, o);
  const skew = digital ? 0 : estimateSkew(binarize(grayOf(scaledCopy(full, 1000))));
  const straight = straighten(full, skew);
  const covers = detectFigures(binarize(grayOf(scaledCopy(straight, 1000))));
  const preview = await canvasToBlob(scaledCopy(straight, 1200));
  return { digital, skew, covers, tables: [], preview, ratio: straight.height / straight.width };
}

// Pagina raddrizzata a piena risoluzione, pronta per l'OCR.
export async function pageForOcr(pdf, n, skew, o = NO_TURN) {
  return straighten(await renderFull(pdf, n, o), skew);
}
