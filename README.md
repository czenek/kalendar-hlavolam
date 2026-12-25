# kalendar-hlavolam

Helper for a wooden calendar puzzle: place 10 pieces on the board so that only the chosen
month, day and weekday stay visible.

**Live:** https://czenek.github.io/kalendar-hlavolam/ (GitHub Pages, served from `main`)

Open `index.html` in a browser (from WSL: `explorer.exe index.html`). No server or internet needed
(the Jost font loads from Google Fonts when online, otherwise a system font is used).

## Use

- **Date**: weekday, day and month are chosen independently, no year needed.
  The arrows around **Dnes** move by one day, the weekday included; the nearest year in which the date falls on
  that weekday decides whether February has 29 days.
- **Levels** (tiles below the board, from the easiest to the hardest) start the game again with 5, 3, 2 or 0 pieces
  already laid (Lehká, Střední, Těžká, Nejtěžší). Dark tiles stand for the
  pieces left to the player, light ones for those already laid.
  Laid pieces are faded and fixed. Tapping the current level removes only your own pieces; tapping it again
  deals a new task.
- **Nápověda** (off by default) shows the number of remaining solutions, and **Přidat kostku** adds
  one piece at a time. When the layout cannot be finished, the pieces to lift turn red and the button
  lifts them. With it off there are no checks.
- **Ukaž další řešení (2/81)** replaces that button once the board is finished: each tap shows another solution of
  the same task, keeping the pieces laid by the level. The counter says which one is on the board, 1 being your own;
  all of them are shown before any repeats. With a single solution the button is disabled (1/1).
- **Own pieces**: drag from the tray, or draw the five cells on the board. The first tap selects a piece
  and shows a button for mirroring it, further taps turn it, on the board as well as in the tray.
  A piece that does not fit stays loose until it is turned or moved; a tap elsewhere puts it back.
  Drag a piece off the board to remove it.
- Placing the last piece by hand starts a short celebration (not when the button adds it, and not with
  reduced motion turned on in the system).
- The current layout is remembered in the browser until the end of the day.

## Files

- `solver.js` – board, pieces and the backtracking solver
- `game.js` – logic without UI: compares placed pieces with all solutions, suggests, lifts or deals pieces
- `index.html` – user interface (in Czech)
- `test.js` – verifies every month/day/weekday combination and the game logic: `node test.js` (~10 s)

## Puzzle facts

- The board has 53 cells: 12 months, 31 days, 7 weekdays and 3 blank cells that are always covered.
  As on the real board, 31 sits between 13 and 15, and 14 is in the bottom row.
- The pieces are 10 different pentominoes (I Z T L U V F N Y P): 50 cells, leaving exactly 3 visible.
- Pieces may be rotated and flipped over. All 2562 combinations are solvable.
- Suggestions pick the piece that keeps the most solutions open. Simulated attempts needed to finish
  by hand (median): 146 with no suggestion, 39 after three, 25 after four, 10 after five.
- Levels, measured the same way: 146 attempts with 0 pieces laid, 55 with two, 21 with three, 5 with five.
