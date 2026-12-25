// Calendar puzzle solver. Works both as a browser <script> and as a Node module.
(function (root) {
  'use strict';

  // '' = blank cell that must always be covered, null = not part of the board.
  const BOARD = [
    ['LED', 'ÚNO', 'BŘE', 'DUB', '1', '2', '3', 'Po', 'Út'],
    ['KVĚ', '4', '5', '6', '7', '8', '9', 'St', ''],
    ['ČVN', '10', '11', '12', '13', '31', '15', 'Čt', ''],
    ['ČVC', '16', '17', '18', '19', '20', '21', 'Pá', 'So'],
    ['SRP', '22', '23', '24', '25', '26', '27', '', 'Ne'],
    ['ZÁŘ', 'ŘÍJ', 'LIS', 'PRO', '28', '29', '30', '14', null],
  ];
  const ROWS = BOARD.length, COLS = BOARD[0].length;
  const MONTHS = ['LED', 'ÚNO', 'BŘE', 'DUB', 'KVĚ', 'ČVN', 'ČVC', 'SRP', 'ZÁŘ', 'ŘÍJ', 'LIS', 'PRO'];
  const WEEKDAYS = ['Ne', 'Po', 'Út', 'St', 'Čt', 'Pá', 'So']; // indexed by Date.getDay()

  // The 10 wooden pieces (pentominoes; the set has no W and no X).
  const PIECES = {
    I: ['#####'],
    Z: ['##.', '.#.', '.##'],
    T: ['###', '.#.', '.#.'],
    L: ['##', '.#', '.#', '.#'],
    U: ['#.#', '###'],
    V: ['###', '..#', '..#'],
    F: ['.##', '##.', '.#.'],
    N: ['.#', '##', '#.', '#.'],
    Y: ['..#.', '####'],
    P: ['##.', '###'],
  };
  const NAMES = Object.keys(PIECES);

  // All distinct orientations; pieces may be rotated and flipped over.
  function orientations(shape) {
    let cells = [];
    shape.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === '#') cells.push([r, c]); }));
    const found = new Map();
    for (let i = 0; i < 8; i++) {
      cells = cells.map(([r, c]) => [c, -r]);
      if (i === 4) cells = cells.map(([r, c]) => [r, -c]);
      const minR = Math.min(...cells.map(x => x[0])), minC = Math.min(...cells.map(x => x[1]));
      const norm = cells.map(([r, c]) => [r - minR, c - minC]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      found.set(JSON.stringify(norm), norm);
    }
    return [...found.values()];
  }

  // Placements grouped by their first cell in reading order, then by piece.
  // The 54 cells are split into two 27-bit masks (lo, hi).
  const bit = i => (i < 27 ? [1 << i, 0] : [0, 1 << (i - 27)]);
  const placements = Array.from({ length: ROWS * COLS }, () => NAMES.map(() => []));
  NAMES.forEach((name, p) => {
    for (const shape of orientations(PIECES[name])) {
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const cells = shape.map(([y, x]) => [r + y, c + x]);
        if (!cells.every(([y, x]) => y < ROWS && x < COLS && BOARD[y][x] !== null)) continue;
        const ids = cells.map(([y, x]) => y * COLS + x);
        let lo = 0, hi = 0;
        for (const id of ids) { const [a, b] = bit(id); lo |= a; hi |= b; }
        placements[Math.min(...ids)][p].push({ lo, hi, ids });
      }
    }
  });

  const PLACEMENTS = placements.flatMap(byPiece => byPiece.flatMap((list, p) => list.map(({ ids }) => ({ name: NAMES[p], ids }))));

  function cellOf(label) {
    const i = BOARD.flat().indexOf(label);
    if (!label || i < 0) throw new Error('Unknown label: ' + label);
    return i;
  }

  // labels: the three cells that stay visible. Returns up to `limit` solutions,
  // each a flat array (one item per cell) with the piece name or null.
  // base: optional array of the same form with pieces that are already placed.
  function solve(labels, limit = Infinity, base = null) {
    let lo = 0, hi = 0;
    BOARD.flat().forEach((v, i) => { if (v === null) { const [a, b] = bit(i); lo |= a; hi |= b; } });
    for (const label of labels) { const [a, b] = bit(cellOf(label)); lo |= a; hi |= b; }
    const chosen = new Array(NAMES.length), solutions = [];
    let used = 0, count = 0;
    if (base) {
      if (labels.some(label => base[cellOf(label)])) return [];
      NAMES.forEach((name, p) => {
        const ids = base.flatMap((v, i) => (v === name ? [i] : []));
        if (!ids.length) return;
        for (const id of ids) { const [a, b] = bit(id); lo |= a; hi |= b; }
        chosen[p] = ids; used |= 1 << p; count++;
      });
    }

    (function search(lo, hi, used, count) {
      if (count === NAMES.length) {
        const grid = new Array(ROWS * COLS).fill(null);
        chosen.forEach((ids, p) => ids.forEach(id => { grid[id] = NAMES[p]; }));
        solutions.push(grid);
        return solutions.length >= limit;
      }
      const freeLo = ~lo & 0x7ffffff, freeHi = ~hi & 0x7ffffff;
      const cell = freeLo ? 31 - Math.clz32(freeLo & -freeLo) : 58 - Math.clz32(freeHi & -freeHi);
      for (let p = 0; p < NAMES.length; p++) {
        if (used & (1 << p)) continue;
        for (const pl of placements[cell][p]) {
          if ((pl.lo & lo) || (pl.hi & hi)) continue;
          chosen[p] = pl.ids;
          if (search(lo | pl.lo, hi | pl.hi, used | (1 << p), count + 1)) return true;
        }
      }
      return false;
    })(lo, hi, used, count);
    return solutions;
  }

  const labelsForDate = d => [MONTHS[d.getMonth()], String(d.getDate()), WEEKDAYS[d.getDay()]];

  const api = { BOARD, ROWS, COLS, MONTHS, WEEKDAYS, PIECES, NAMES, PLACEMENTS, solve, labelsForDate };
  if (typeof module !== 'undefined') module.exports = api; else root.Puzzle = api;
})(this);
