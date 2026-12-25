// Solves every month/day/weekday combination and checks each result. Run: node test.js
const assert = require('assert');
const P = require('./solver.js');
const board = P.BOARD.flat();

// index.html loads the scripts as name.js?v=<hash>, so that browsers never combine a new page with
// an old cached script. `node test.js --stamp` updates the hashes.
{
  const fs = require('fs'), path = require('path'), page = path.join(__dirname, 'index.html');
  const html = fs.readFileSync(page, 'utf8');
  const stamped = html.replace(/src="(\w+\.js)(\?v=\w+)?"/g, (_, file) => {
    const hash = require('crypto').createHash('sha256').update(fs.readFileSync(path.join(__dirname, file))).digest('hex');
    return `src="${file}?v=${hash.slice(0, 8)}"`;
  });
  if (process.argv.includes('--stamp')) fs.writeFileSync(page, stamped);
  else assert(html === stamped, 'Script versions in index.html are outdated, run: node test.js --stamp');
}
const canon = cells => { // orientation-independent form of a piece
  const forms = [];
  for (let i = 0; i < 8; i++) {
    cells = cells.map(([r, c]) => [c, -r]);
    if (i === 4) cells = cells.map(([r, c]) => [r, -c]);
    const a = Math.min(...cells.map(x => x[0])), b = Math.min(...cells.map(x => x[1]));
    forms.push(cells.map(([r, c]) => `${r - a},${c - b}`).sort().join(' '));
  }
  return forms.sort()[0];
};
const shapes = Object.fromEntries(P.NAMES.map(n => [n, canon(P.PIECES[n].flatMap((row, r) =>
  [...row].flatMap((ch, c) => (ch === '#' ? [[r, c]] : []))))]));

assert.strictEqual(board.filter(v => v !== null).length, 53);
assert.strictEqual(new Set(board.filter(Boolean)).size, 12 + 31 + 7);
assert.deepStrictEqual(P.labelsForDate(new Date(2026, 11, 24)), ['PRO', '24', 'Čt']);

const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
let total = 0, slowest = 0; const unsolved = [];
P.MONTHS.forEach((m, mi) => {
  for (let d = 1; d <= DAYS[mi]; d++) for (const w of P.WEEKDAYS) {
    const labels = [m, String(d), w], t = performance.now();
    const [grid] = P.solve(labels, 1);
    slowest = Math.max(slowest, performance.now() - t);
    total++;
    if (!grid) { unsolved.push(labels.join(' ')); continue; }
    const visible = board.filter((v, i) => v !== null && !grid[i]);
    assert.deepStrictEqual(visible.sort(), labels.sort());
    for (const n of P.NAMES) {
      const cells = grid.flatMap((g, i) => (g === n ? [[Math.floor(i / P.COLS), i % P.COLS]] : []));
      assert.strictEqual(canon(cells), shapes[n], `${labels}: piece ${n}`);
    }
  }
});

// Game logic
const G = require('./game.js');
const count = grid => new Set(grid.filter(Boolean)).size;
for (const labels of [['PRO', '25', 'Pá'], ['LED', '1', 'Po'], ['ČVC', '14', 'Ne'], ['ÚNO', '29', 'Út']]) {
  const all = P.solve(labels);
  let stepped = [], slowestStep = 0, t = performance.now();
  for (const s of G.solveInSteps(labels)) {
    stepped = s; slowestStep = Math.max(slowestStep, performance.now() - t); t = performance.now();
  }
  const sorted = list => list.map(g => g.join()).sort();
  assert.deepStrictEqual(sorted(stepped), sorted(all));
  // Following the suggestions always completes the board.
  const placed = [];
  while (placed.length < 10) {
    const piece = G.suggest(G.matching(all, placed), placed);
    assert.strictEqual(G.identify(piece.ids), piece.name);
    placed.push(piece);
  }
  assert.strictEqual(count(G.matching(all, placed)[0]), 10);
  // A layout mixed from two solutions can be repaired by lifting the reported pieces.
  const mixed = P.NAMES.slice(0, 5).map(n => G.pieceIn(all[0], n));
  const other = P.NAMES.slice(5).map(n => G.pieceIn(all[all.length - 1], n))
    .filter(p => !p.ids.some(i => mixed.some(m => m.ids.includes(i))));
  const layout = [...mixed, ...other], lift = G.piecesToLift(all, layout);
  assert(G.matching(all, layout.filter(p => !lift.includes(p))).length > 0);
  if (G.matching(all, layout).length) assert.strictEqual(lift.length, 0);
  // Dealt boards have the right number of pieces and can be finished.
  for (const n of [2, 3, 5]) for (let i = 0; i < 20; i++) {
    const dealt = G.deal(all, n);
    assert.strictEqual(new Set(dealt.map(p => p.name)).size, n);
    assert(G.matching(all, dealt).length > 0);
  }
  // Browsing goes through every solution once and returns to the first one.
  for (const list of [all, ...[1, 2, 3, 4, 6].map(n => all.slice(0, n))]) {
    const seen = new Set();
    let current = list[0];
    do { seen.add(current); current = G.another(list, current); } while (!seen.has(current));
    assert.strictEqual(seen.size, list.length);
    assert.strictEqual(current, list[0]);
  }
  console.log(`${labels.join(' ')}: ${all.length} solutions, longest step ${slowestStep.toFixed(0)} ms`);
}
console.log(`${total} combinations, ${unsolved.length} unsolvable, slowest ${slowest.toFixed(0)} ms`);
if (unsolved.length) { console.log(unsolved.join('\n')); process.exit(1); }
