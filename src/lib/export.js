import { OMISSIS } from './redact.js';
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, BorderStyle } from 'docx';

// Testo di un elemento dell'editor: i dati oscurati diventano [omissis],
// gli a capo (<br> o blocchi annidati) restano a capo.
function textOf(node) {
  let s = '';
  for (const n of node.childNodes) {
    if (n.nodeType === 3) s += n.data;
    else if (n.nodeType !== 1) continue;
    else if (n.classList.contains('ox')) s += OMISSIS;
    else if (n.tagName === 'BR') s += '\n';
    else if (/^(DIV|P)$/.test(n.tagName)) s += `\n${textOf(n)}`;
    else s += textOf(n);
  }
  return s;
}
const tidy = (t) => t.replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim();

// Il contenuto del testo, letto dall'editor così include le correzioni fatte a mano.
// Restituisce blocchi { type: 'p', text } oppure { type: 'table', rows: [[text]] }.
export function blocksFromEditor(editor) {
  const out = [];
  for (const el of editor.children) {
    if (el.classList.contains('pbreak')) continue;
    if (el.tagName === 'TABLE') {
      const rows = [...el.rows].map((r) => [...r.cells].map((c) => tidy(textOf(c))));
      if (rows.length) out.push({ type: 'table', rows });
    } else {
      const text = tidy(textOf(el));
      if (text) out.push({ type: 'p', text });
    }
  }
  return out;
}

const escHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function blocksToHtml(blocks) {
  return blocks.map((b) => (b.type === 'p'
    ? `<p>${escHtml(b.text).replace(/\n/g, '<br>')}</p>`
    : `<table border="1" style="border-collapse:collapse">${b.rows.map((r) => `<tr>${r.map((c) => `<td style="padding:2px 6px">${escHtml(c)}</td>`).join('')}</tr>`).join('')}</table>`)).join('\n');
}

export function blocksToText(blocks) {
  return blocks.map((b) => (b.type === 'p' ? b.text : b.rows.map((r) => r.join('\t')).join('\n'))).join('\n\n');
}

// Markdown: paragrafi separati da una riga vuota, tabelle nel formato con le barre | ;
// si proteggono solo i caratteri che cambierebbero il significato del testo.
const mdText = (t) => t
  .replace(/\\/g, '\\\\')
  .replace(/([*_`])/g, '\\$1')
  .replace(/<(?=[A-Za-z/!])/g, '\\<')
  .replace(/^(\s*)([#>])/gm, '$1\\$2')
  .replace(/^(\s*)([-+])(\s)/gm, '$1\\$2$3')
  .replace(/^(\s*\d+)([.)])(\s)/gm, '$1\\$2$3');
const mdCell = (t) => mdText(t).replace(/\|/g, '\\|').replace(/\n+/g, '<br>') || ' ';

export function blocksToMarkdown(blocks, title) {
  const out = [];
  if (title) out.push(`# ${mdText(title)}`);
  for (const b of blocks) {
    if (b.type === 'p') {
      out.push(b.text.split('\n').map(mdText).join('  \n'));
    } else {
      const n = Math.max(...b.rows.map((r) => r.length));
      const row = (r) => `| ${Array.from({ length: n }, (_, k) => mdCell(r[k] || '')).join(' | ')} |`;
      out.push([row(b.rows[0]), `|${' --- |'.repeat(n)}`, ...b.rows.slice(1).map(row)].join('\n'));
    }
  }
  return `${out.join('\n\n')}\n`;
}

export async function blocksToDocx(blocks) {
  const line = { style: BorderStyle.SINGLE, size: 4, color: '9AA9B1' };
  const children = [];
  for (const b of blocks) {
    if (b.type === 'p') {
      const parts = b.text.split('\n');
      children.push(new Paragraph({
        spacing: { after: 160 },
        children: parts.map((t, i) => new TextRun({ text: t, break: i ? 1 : 0 })),
      }));
    } else {
      children.push(new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: { top: line, bottom: line, left: line, right: line, insideHorizontal: line, insideVertical: line },
        rows: b.rows.map((r) => new TableRow({
          children: r.map((c) => new TableCell({ children: [new Paragraph(c)] })),
        })),
      }));
      children.push(new Paragraph(''));
    }
  }
  const doc = new Document({
    styles: { default: { document: { run: { font: 'Calibri', size: 24 } } } },
    sections: [{ children }],
  });
  return Packer.toBlob(doc);
}
