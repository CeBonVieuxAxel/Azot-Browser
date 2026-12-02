const ROWS = 9, COLS = 9, MINES_COUNT = 10;
    let board = [], mineTimerInt = null, mineSeconds = 0, gameOver = false;

function initMinesweeper() {
      clearInterval(mineTimerInt);
      mineSeconds = 0;
      document.querySelector('#result').textContent = '';
      gameOver = false;
      document.getElementById('mine-timer').textContent = '000';
      document.getElementById('mines-left').textContent = MINES_COUNT;

      board = Array.from({ length: ROWS }, () =>
        Array.from({ length: COLS }, () => ({ mine: false, revealed: false, flagged: false, count: 0 }))
      );

      let placed = 0;
      while (placed < MINES_COUNT) {
        const r = Math.floor(Math.random() * ROWS);
        const c = Math.floor(Math.random() * COLS);
        if (!board[r][c].mine) {
          board[r][c].mine = true;
          placed++;
        }
      }

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (board[r][c].mine) continue;
          let count = 0;
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = r + dr, nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && board[nr][nc].mine) count++;
            }
          }
          board[r][c].count = count;
        }
      }

      mineTimerInt = setInterval(() => {
        if (!gameOver) {
          mineSeconds++;
          document.getElementById('mine-timer').textContent = String(mineSeconds).padStart(3, '0');
        }
      }, 1000);

      renderMinesweeper();
    }

    function renderMinesweeper() {
      const grid = document.getElementById('mine-grid');
      if (!grid) return;
      grid.innerHTML = '';
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const cell = board[r][c];
          const el = document.createElement('div');
          el.className = 'mine-cell' + (cell.revealed ? ' revealed' : '');
          if (cell.revealed) {
            if (cell.mine) el.innerHTML = '<svg class="glyph text-red-400" aria-hidden="true" viewBox="0 0 512 512"><path fill="currentColor" d="M459.1 52.4L442.6 6.5C440.7 2.6 436.5 0 432.1 0s-8.5 2.6-10.4 6.5L405.2 52.4l-46 16.8c-4.3 1.6-7.3 5.9-7.2 10.4c0 4.5 3 8.7 7.2 10.2l45.7 16.8 16.8 45.8c1.5 4.4 5.8 7.5 10.4 7.5s8.9-3.1 10.4-7.5l16.5-45.8 45.7-16.8c4.2-1.5 7.2-5.7 7.2-10.2c0-4.6-3-8.9-7.2-10.4L459.1 52.4zm-132.4 53c-12.5-12.5-32.8-12.5-45.3 0l-2.9 2.9C256.5 100.3 232.7 96 208 96C93.1 96 0 189.1 0 304S93.1 512 208 512s208-93.1 208-208c0-24.7-4.3-48.5-12.2-70.5l2.9-2.9c12.5-12.5 12.5-32.8 0-45.3l-80-80zM200 192c-57.4 0-104 46.6-104 104v8c0 8.8-7.2 16-16 16s-16-7.2-16-16v-8c0-75.1 60.9-136 136-136h8c8.8 0 16 7.2 16 16s-7.2 16-16 16h-8z"/></svg>';
            else if (cell.count > 0) el.textContent = cell.count;
          } else if (cell.flagged) {
            el.innerHTML = '<svg class="glyph text-amber-400 text-[11px]" aria-hidden="true" viewBox="0 0 448 512"><path fill="currentColor" d="M64 32C64 14.3 49.7 0 32 0S0 14.3 0 32V64 368 480c0 17.7 14.3 32 32 32s32-14.3 32-32V352l64.3-16.1c41.1-10.3 84.6-5.5 122.5 13.4c44.2 22.1 95.5 24.8 141.7 7.4l34.7-13c12.5-4.7 20.8-16.6 20.8-30V66.1c0-23-24.2-38-44.8-27.7l-9.6 4.8c-46.3 23.2-100.8 23.2-147.1 0c-35.1-17.6-75.4-22-113.5-12.5L64 48V32z"/></svg>';
          }
          el.onclick = () => revealCell(r, c);
          el.oncontextmenu = (e) => { e.preventDefault(); toggleFlag(r, c); };
          grid.appendChild(el);
        }
      }
    }

    function revealCell(r, c) {
      if (gameOver || board[r][c].revealed || board[r][c].flagged) return;
      board[r][c].revealed = true;
      if (board[r][c].mine) {
        document.querySelector('#result').textContent = 'Mine touchée';
        gameOver = true;
        board.forEach(row => row.forEach(cell => { if (cell.mine) cell.revealed = true; }));
      } else {
        if (board[r][c].count === 0) {
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = r + dr, nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) revealCell(nr, nc);
            }
          }
        }
        if (board.flat().every(cell => cell.mine || cell.revealed)) {
          gameOver = true;
          document.querySelector('#result').textContent = 'Victoire !';
        }
      }
      renderMinesweeper();
    }

    function toggleFlag(r, c) {
      if (gameOver || board[r][c].revealed) return;
      board[r][c].flagged = !board[r][c].flagged;
      const flags = board.flat().filter(x => x.flagged).length;
      document.getElementById('mines-left').textContent = Math.max(0, MINES_COUNT - flags);
      renderMinesweeper();
    }


const source = new URLSearchParams(location.hash.slice(1));
document.documentElement.dataset.theme = source.get('theme') || 'obsidian';
function reconnect() {
  const target = new URL(source.get('url'));
  if (['https:', 'http:'].includes(target.protocol)) location.replace(target.href);
}
document.getElementById('reconnect').onclick = reconnect;
addEventListener('online', reconnect);
initMinesweeper();

// Some adapters keep reporting "online" during a connectivity loss.
// Probe only the failed origin and stop as soon as the page navigates away.
async function checkConnection() {
  const target = new URL(source.get('url'));
  if (!['http:', 'https:'].includes(target.protocol)) return;
  try {
    await fetch(target.origin, {method:'HEAD',mode:'no-cors',credentials:'omit',
      cache:'no-store',signal:AbortSignal.timeout(3500)});
    reconnect();
  } catch {
    setTimeout(checkConnection,3000);
  }
}
setTimeout(checkConnection,3000);

