// PDF "digitali": il testo c'è già dentro il file, quindi si prende direttamente,
// senza OCR (è esatto, niente parole incerte). Serve solo a ricostruire righe,
// paragrafi e tabelle dalle posizioni dei pezzi di testo.
import * as pdfjs from 'pdfjs-dist';
import { joinLines, fixLigatures, looksGarbled, endsParagraph } from './text.js';
import { orientOf, mapRect, mirrorCols } from './orient.js';

const SHOW_TEXT = new Set([pdfjs.OPS.showText, pdfjs.OPS.showSpacedText, pdfjs.OPS.nextLineShowText, pdfjs.OPS.nextLineSetSpacingShowText]);

// Una pagina è digitale se contiene testo *visibile*. Le scansioni passate da un OCR dello
// scanner hanno spesso uno strato di testo invisibile (modo di rendering 3): quelle le
// trattiamo come scansioni, così si rileggono col nostro OCR e si vedono le parole incerte.
export async function hasVisibleText(page) {
  const tc = await page.getTextContent();
  const all = tc.items.map((it) => it.str || '').join(' ');
  const chars = all.replace(/\s/g, '').length;
  if (chars < 20 || looksGarbled(fixLigatures(all))) return false;
  const ops = await page.getOperatorList();
  let mode = 0, visible = 0;
  const stack = [];
  for (let i = 0; i < ops.fnArray.length; i++) {
    const fn = ops.fnArray[i];
    if (fn === pdfjs.OPS.save) stack.push(mode);
    else if (fn === pdfjs.OPS.restore) mode = stack.length ? stack.pop() : 0;
    else if (fn === pdfjs.OPS.setTextRenderingMode) mode = ops.argsArray[i][0];
    else if (SHOW_TEXT.has(fn) && mode !== 3 && mode !== 7) visible++;
  }
  return visible > 0;
}

const inside = (cx, cy, r) => cx >= r.x && cx <= r.x + r.w && cy >= r.y && cy <= r.y + r.h;

// Pezzi di testo della pagina in coordinate normalizzate [0, 1].
async function pieces(page, o) {
  const vp = page.getViewport({ scale: 1, rotation: (page.rotate + (o.r || 0)) % 360 });
  const tc = await page.getTextContent();
  const out = [];
  for (const it of tc.items) {
    if (!it.str || !it.str.trim()) continue;
    const m = pdfjs.Util.transform(vp.transform, it.transform);
    const h = Math.hypot(m[2], m[3]) || 1;
    const x0 = m[4], base = m[5];
    const x1 = x0 + it.width * (Math.hypot(m[0], m[1]) / Math.max(1e-6, Math.hypot(it.transform[0], it.transform[1])));
    out.push({ t: it.str, x0: x0 / vp.width, x1: x1 / vp.width, y0: (base - h) / vp.height, y1: base / vp.height, h: h / vp.height });
  }
  return out;
}

// Raggruppa i pezzi in righe (stessa linea di base) ordinate da sinistra a destra.
function toLines(ps) {
  const sorted = [...ps].sort((a, b) => a.y1 - b.y1 || a.x0 - b.x0);
  const lines = [];
  for (const p of sorted) {
    const l = lines[lines.length - 1];
    if (l && Math.abs(p.y1 - l.base) < Math.min(p.h, l.h) * 0.5) { l.items.push(p); l.h = Math.max(l.h, p.h); }
    else lines.push({ base: p.y1, h: p.h, items: [p] });
  }
  for (const l of lines) {
    l.items.sort((a, b) => a.x0 - b.x0);
    l.x0 = l.items[0].x0;
    l.x1 = Math.max(...l.items.map((i) => i.x1));
    l.y0 = Math.min(...l.items.map((i) => i.y0));
    l.y1 = Math.max(...l.items.map((i) => i.y1));
    // testo della riga: spazio tra due pezzi solo se c'è davvero distanza tra loro
    let s = '';
    l.items.forEach((it, k) => {
      if (k) {
        const prev = l.items[k - 1];
        const gap = it.x0 - prev.x1;
        if (gap > l.h * 0.12 && !/\s$/.test(s) && !/^\s/.test(it.t)) s += ' ';
      }
      s += it.t;
    });
    l.words = fixLigatures(s).split(/\s+/).filter(Boolean).map((t) => ({ t, u: false }));
  }
  return lines;
}

const quant = (arr, f) => { const a = [...arr].sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(a.length * f))]; };

// Righe → paragrafi: si va a capo quando lo spazio tra le righe è più grande del solito
// oppure quando una riga finisce molto prima del margine destro.
function toParagraphs(lines) {
  if (!lines.length) return [];
  const right = quant(lines.map((l) => l.x1), 0.9), left = quant(lines.map((l) => l.x0), 0.1);
  const gaps = [];
  for (let i = 1; i < lines.length; i++) gaps.push(lines[i].base - lines[i - 1].base);
  const typical = gaps.length ? quant(gaps, 0.3) : 0;
  const groups = [];
  let cur = [];
  lines.forEach((l, i) => {
    if (cur.length) {
      const prev = lines[i - 1];
      const gap = l.base - prev.base;
      const lineText = (x) => x.words.map((w) => w.t).join(' ');
      const shortPrev = prev.x1 < right - (right - left) * 0.18 && endsParagraph(lineText(prev), lineText(l));
      if (gap > typical * 1.45 || shortPrev) { groups.push(cur); cur = []; }
    }
    cur.push(l);
  });
  if (cur.length) groups.push(cur);
  return groups.map((g) => {
    const x0 = Math.min(...g.map((l) => l.x0)), x1 = Math.max(...g.map((l) => l.x1));
    const y0 = Math.min(...g.map((l) => l.y0)), y1 = Math.max(...g.map((l) => l.y1));
    return { type: 'p', tokens: joinLines(g.map((l) => l.words)), box: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } };
  }).filter((p) => p.tokens.length);
}

// Tabella: ogni pezzo va nella colonna in cui cade il suo centro; una riga senza
// nulla nella prima colonna continua la riga precedente (celle su più righe).
function toTable(ps, tb) {
  const nCols = tb.cols.length + 1;
  const rows = [];
  for (const l of toLines(ps)) {
    const cells = Array.from({ length: nCols }, () => []);
    for (const it of l.items) {
      const xc = ((it.x0 + it.x1) / 2 - tb.x) / tb.w;
      let k = 0;
      while (k < tb.cols.length && xc > tb.cols[k]) k++;
      cells[k].push(...fixLigatures(it.t).split(/\s+/).filter(Boolean).map((t) => ({ t, u: false })));
    }
    if (rows.length && !cells[0].length) rows[rows.length - 1].forEach((c, k) => c.push(...cells[k]));
    else rows.push(cells);
  }
  return { type: 'table', rows, box: { x: tb.x, y: tb.y, w: tb.w, h: tb.h } };
}

export async function readDigitalPage(pdf, n, page) {
  const o = orientOf(page);
  const pg = await pdf.getPage(n);
  const ps = await pieces(pg, o);
  pg.cleanup();
  // Se la pagina è mostrata specchiata, il testo si ricostruisce nel verso giusto
  // e si specchiano invece le zone; i riquadri dei paragrafi tornano poi nel verso mostrato.
  if (o.m) page = { ...page, covers: page.covers.map((r) => mapRect(r, 'H')), tables: page.tables.map((t) => ({ ...mapRect(t, 'H'), cols: mirrorCols(t.cols) })) };
  const center = (p) => [(p.x0 + p.x1) / 2, (p.y0 + p.y1) / 2];
  const kept = ps.filter((p) => { const [cx, cy] = center(p); return !page.covers.some((r) => inside(cx, cy, r)); });
  const free = kept.filter((p) => { const [cx, cy] = center(p); return !page.tables.some((r) => inside(cx, cy, r)); });
  const items = toParagraphs(toLines(free));
  for (const tb of page.tables) {
    const inT = kept.filter((p) => { const [cx, cy] = center(p); return inside(cx, cy, tb); });
    if (inT.length) items.push(toTable(inT, tb));
  }
  if (o.m) items.forEach((it) => { it.box = mapRect(it.box, 'H'); });
  items.sort((a, b) => a.box.y - b.box.y);
  return items;
}
