// Game logic without UI: compares the pieces on the board with all solutions of the date.
// A placed piece is { name, ids } where ids are sorted board cell indices.
(function (root) {
  'use strict';
  const P = typeof module !== 'undefined' ? require('./solver.js') : root.Puzzle;
  const board = P.BOARD.flat();

  // Awkward pieces first: placing them early leaves the flexible ones for the end.
  const TRAY_ORDER = ['I', 'Z', 'T', 'F', 'U', 'V', 'N', 'Y', 'L', 'P'];

  const byCells = new Map(P.PLACEMENTS.map(p => [[...p.ids].sort((a, b) => a - b).join(), p.name]));
  // Name of the piece formed by exactly these cells, or undefined.
  const identify = ids => byCells.get([...ids].sort((a, b) => a - b).join());

  // Splits the search into short steps so that the page stays responsive.
  function* solveInSteps(labels) {
    const first = board.findIndex(v => v !== null && !labels.includes(v));
    const solutions = [];
    for (const { name, ids } of P.PLACEMENTS) {
      if (Math.min(...ids) !== first || ids.some(i => labels.includes(board[i]))) continue;
      const base = board.map((_, i) => (ids.includes(i) ? name : null));
      solutions.push(...P.solve(labels, Infinity, base));
      yield solutions;
    }
    return solutions;
  }

  const fits = (solution, piece) => piece.ids.every(i => solution[i] === piece.name);
  const matching = (solutions, placed) => solutions.filter(s => placed.every(p => fits(s, p)));

  // The fewest pieces to lift so that the rest can be finished; prefers the most recent ones.
  function piecesToLift(solutions, placed) {
    let best = placed, bestScore = -Infinity;
    for (const s of solutions) {
      const wrong = placed.filter(p => !fits(s, p));
      const score = wrong.reduce((sum, p) => sum + placed.indexOf(p), 0) - wrong.length * 1000;
      if (score > bestScore) { best = wrong; bestScore = score; }
    }
    return best;
  }

  const pieceIn = (solution, name) => ({ name, ids: solution.flatMap((n, i) => (n === name ? [i] : [])) });

  // The next piece that keeps the most solutions open, so the rest is as easy as possible.
  function suggest(candidates, placed) {
    const counts = new Map();
    let best = null, bestCount = 0;
    for (const s of candidates) for (const name of TRAY_ORDER) {
      if (placed.some(p => p.name === name)) continue;
      const piece = pieceIn(s, name), key = piece.ids.join(), count = (counts.get(key) || 0) + 1;
      counts.set(key, count);
      if (count > bestCount) { best = piece; bestCount = count; }
    }
    return best;
  }

  // A random started board with `count` pieces that can be finished. Of several random picks
  // it takes the one with the most solutions left.
  function deal(solutions, count) {
    let best = null, bestLeft = 0;
    for (let i = 0; i < 12; i++) {
      const solution = solutions[Math.floor(Math.random() * solutions.length)];
      const names = [...TRAY_ORDER];
      while (names.length > count) names.splice(Math.floor(Math.random() * names.length), 1);
      const pieces = names.map(name => pieceIn(solution, name)), left = matching(solutions, pieces).length;
      if (left > bestLeft) { best = pieces; bestLeft = left; }
    }
    return best;
  }

  // The solution to show after `current`. Repeated calls go through all of them before any returns;
  // the long stride is there because neighbours in the list differ in a few pieces only.
  function another(solutions, current) {
    const n = solutions.length, gcd = (a, b) => (b ? gcd(b, a % b) : a);
    let stride = Math.max(1, Math.round(n * .38));
    while (gcd(stride, n) > 1) stride++;
    return solutions[(solutions.indexOf(current) + stride) % n];
  }

  const api = { TRAY_ORDER, identify, solveInSteps, matching, piecesToLift, pieceIn, suggest, deal, another };
  if (typeof module !== 'undefined') module.exports = api; else root.Game = api;
})(this);
