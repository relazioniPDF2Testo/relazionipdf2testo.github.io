// Orientamento di una pagina: come si vede = specchio^m ∘ rotazione_r (prima si ruota, poi
// eventualmente si specchia in orizzontale). Bastano due numeri perché lo specchio verticale
// è uno specchio orizzontale più mezzo giro: F_V = R180 ∘ F_H.
//
// Le zone (coperture, tabelle) sono rettangoli normalizzati in [0, 1] sulla pagina come si
// vede, quindi a ogni operazione si trasformano con la stessa operazione:
//   ruota a destra   (x, y) → (1 − y, x)
//   ruota a sinistra (x, y) → (y, 1 − x)
//   sottosopra       (x, y) → (1 − x, 1 − y)
//   specchia ↔       (x, y) → (1 − x, y)
//   specchia ↕       (x, y) → (x, 1 − y)

export const NO_TURN = { r: 0, m: false };

export function orientOf(page) {
  return page.o || NO_TURN;
}

// Nuovo orientamento dopo un'operazione. Ruotare dopo uno specchio equivale a
// specchiare dopo la rotazione opposta: R90 ∘ F = F ∘ R−90.
export function applyOp(o, op) {
  const m = !!o.m, r = o.r || 0;
  const norm = (x) => ((x % 360) + 360) % 360;
  if (op === 'R') return { m, r: norm(r + (m ? -90 : 90)) };
  if (op === 'L') return { m, r: norm(r + (m ? 90 : -90)) };
  if (op === 'U') return { m, r: norm(r + 180) }; // mezzo giro: commuta con lo specchio
  if (op === 'H') return { m: !m, r };
  if (op === 'V') return { m: !m, r: norm(r + 180) };
  return { m, r };
}

export function mapRect(q, op) {
  if (op === 'R') return { ...q, x: 1 - q.y - q.h, y: q.x, w: q.h, h: q.w };
  if (op === 'L') return { ...q, x: q.y, y: 1 - q.x - q.w, w: q.h, h: q.w };
  if (op === 'U') return { ...q, x: 1 - q.x - q.w, y: 1 - q.y - q.h };
  if (op === 'H') return { ...q, x: 1 - q.x - q.w };
  if (op === 'V') return { ...q, y: 1 - q.y - q.h };
  return q;
}

// Colonne di una tabella dopo uno specchio orizzontale: si leggono da destra.
export const mirrorCols = (cols) => cols.map((c) => 1 - c).reverse();
