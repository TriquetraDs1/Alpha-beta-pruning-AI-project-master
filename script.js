/**
 * ============================================================
 *  Connect 4 — script.js
 *  Human vs AI  |  Minimax + Alpha-Beta Pruning
 * ============================================================
 *
 *  Board representation:
 *    - 2D array: board[row][col],  row 0 = TOP, row 5 = BOTTOM
 *    - Cell values:  0 = empty  |  1 = Human (player)  |  2 = AI
 *
 *  Grid dimensions:
 *    ROWS = 6,  COLS = 7
 * ============================================================
 */

'use strict';

/* ============================================================
   1. CONSTANTS & CONFIGURATION
   ============================================================ */

const ROWS       = 6;
const COLS       = 7;
const EMPTY      = 0;
const PLAYER     = 1;   // Human
const AI         = 2;   // AI agent

const AI_DEPTH   = 6;   // Minimax search depth — raise for smarter AI (slower), lower for faster
const AI_DELAY   = 500; // milliseconds before AI places its piece (feels natural)

// Scoring constants used by the heuristic evaluation function
const SCORE_FOUR       =  100000; // winning move
const SCORE_THREE      =     50;  // 3-in-a-row with an empty neighbour
const SCORE_TWO        =      5;  // 2-in-a-row with empty neighbours
const SCORE_CENTER_COL =      3;  // slight bias toward center column (col 3)
const SCORE_OPP_THREE  =    -80;  // penalise opponent's 3-in-a-row (block!)

/* ============================================================
   2. GAME STATE
   ============================================================ */

let board    = [];   // 2-D array [row][col]
let gameOver = false;
let currentTurn = PLAYER; // who moves next

// Persistent score counters
const scores = { player: 0, ai: 0, draws: 0 };

// ── Analytics tracking ──
let nodesEvaluated = 0;  // incremented every time minimax() is called
let moveCount      = 0;  // total half-moves played (both sides)

/* ============================================================
   3. DOM REFERENCES
   ============================================================ */

const boardEl      = document.getElementById('board');
const statusDot    = document.getElementById('statusDot');
const statusText   = document.getElementById('statusText');
const restartBtn   = document.getElementById('restartBtn');
const scorePlayer  = document.getElementById('scorePlayer');
const scoreAI      = document.getElementById('scoreAI');
const scoreDraws   = document.getElementById('scoreDraws');
const ghostRow     = document.getElementById('ghostRow');

// ── Dashboard DOM refs ──
const metricDepth  = document.getElementById('metricDepth');
const metricNodes  = document.getElementById('metricNodes');
const metricTime   = document.getElementById('metricTime');
const metricScore  = document.getElementById('metricScore');
const pruningFill  = document.getElementById('pruningFill');
const pruningPct   = document.getElementById('pruningPct');
const moveLogEl    = document.getElementById('moveLog');
const liveBadge    = document.getElementById('liveBadge');
const footDepth    = document.getElementById('footDepth');

/* ============================================================
   4. INITIALISATION
   ============================================================ */

/**
 * Initialise (or re-initialise) the game.
 * Resets the board array, clears the DOM, and redraws an empty grid.
 */
function initGame() {
  // Reset state
  board       = Array.from({ length: ROWS }, () => Array(COLS).fill(EMPTY));
  gameOver    = false;
  currentTurn = PLAYER;

  // Clear old cells
  boardEl.innerHTML = '';

  // Build the grid (rows × cols cells)
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = document.createElement('div');
      cell.classList.add('cell');
      cell.dataset.row = r;
      cell.dataset.col = c;
      boardEl.appendChild(cell);
    }
  }

  setStatus('Your Turn', 'player');
  clearGhost();
  resetDashboard();
  moveCount = 0;
}

/* ============================================================
   5. RENDERING HELPERS
   ============================================================ */

/**
 * Return the DOM cell at a given [row][col].
 */
function getCell(row, col) {
  return boardEl.querySelector(`.cell[data-row="${row}"][data-col="${col}"]`);
}

/**
 * Paint a single cell's visual state based on its board value.
 */
function renderCell(row, col) {
  const cell = getCell(row, col);
  cell.classList.remove('player', 'ai');
  if (board[row][col] === PLAYER) cell.classList.add('player');
  if (board[row][col] === AI)     cell.classList.add('ai');
}

/**
 * Highlight winning discs with an extra "winner" class.
 * @param {Array<[number,number]>} cells - list of [row, col] pairs
 */
function highlightWinners(cells) {
  cells.forEach(([r, c]) => getCell(r, c).classList.add('winner'));
}

/**
 * Update the status indicator bar.
 * @param {string} text      - message to display
 * @param {string} dotClass  - one of 'player' | 'ai-turn' | 'player-win' | 'ai-win' | 'draw'
 */
function setStatus(text, dotClass) {
  statusText.textContent = text;
  statusDot.className    = 'status-dot ' + dotClass;
}

/**
 * Update scoreboard numbers in the UI.
 */
function updateScoreboard() {
  scorePlayer.textContent = scores.player;
  scoreAI.textContent     = scores.ai;
  scoreDraws.textContent  = scores.draws;
}

/* ============================================================
   6. GHOST PIECE (HOVER PREVIEW)
   ============================================================ */

/** Show the ghost disc above column `col`. */
function showGhost(col) {
  clearGhost();
  if (gameOver || currentTurn !== PLAYER) return;
  // Only show ghost if the column isn't full
  if (board[0][col] === EMPTY) {
    document.getElementById(`ghost-${col}`).classList.add('active');
  }
}

/** Remove all ghost disc highlights. */
function clearGhost() {
  for (let c = 0; c < COLS; c++) {
    document.getElementById(`ghost-${c}`).classList.remove('active');
  }
}

/* ============================================================
   7. BOARD INTERACTION EVENTS
   ============================================================ */

// Hover → show ghost piece
boardEl.addEventListener('mouseover', (e) => {
  const cell = e.target.closest('.cell');
  if (!cell) return;
  showGhost(Number(cell.dataset.col));

  // Highlight the whole column softly
  const col = Number(cell.dataset.col);
  document.querySelectorAll('.cell').forEach(c => {
    c.classList.toggle('col-hover', Number(c.dataset.col) === col);
  });
});

boardEl.addEventListener('mouseleave', () => {
  clearGhost();
  document.querySelectorAll('.cell').forEach(c => c.classList.remove('col-hover'));
});

// Click → drop piece
boardEl.addEventListener('click', (e) => {
  if (gameOver || currentTurn !== PLAYER) return;

  const cell = e.target.closest('.cell');
  if (!cell) return;

  const col = Number(cell.dataset.col);
  handlePlayerMove(col);
});

// Restart button
restartBtn.addEventListener('click', initGame);

/* ============================================================
   8. GAME LOGIC — CORE
   ============================================================ */

/**
 * Handle the human player dropping a disc in `col`.
 */
function handlePlayerMove(col) {
  const row = getAvailableRow(board, col);
  if (row === -1) return; // column full — ignore click

  // Place disc
  board[row][col] = PLAYER;
  renderCell(row, col);
  clearGhost();
  moveCount++;
  addMoveLogEntry('player', col + 1, null);

  // Check result
  const winCells = checkWin(board, PLAYER);
  if (winCells) {
    highlightWinners(winCells);
    setStatus('🎉 You Win!', 'player-win');
    scores.player++;
    updateScoreboard();
    gameOver = true;
    return;
  }

  if (isDraw(board)) {
    setStatus("It's a Draw!", 'draw');
    scores.draws++;
    updateScoreboard();
    gameOver = true;
    return;
  }

  // Switch to AI turn
  currentTurn = AI;
  setStatus('AI is thinking…', 'ai-turn');

  // Give the UI a moment to update before the AI blocks the main thread
  setTimeout(handleAIMove, AI_DELAY);
}

/**
 * Execute the AI's move using Minimax with Alpha-Beta Pruning.
 * Wraps the search in performance.now() and tracks node count for the dashboard.
 */
function handleAIMove() {
  // ── Reset analytics counters before this search ──
  nodesEvaluated = 0;
  liveBadge.classList.add('active');

  // ── Time the full AI decision ──
  const t0       = performance.now();
  const { col: bestCol, score: bestScore } = getBestMove(board);
  const elapsed  = performance.now() - t0;

  const row = getAvailableRow(board, bestCol);

  board[row][bestCol] = AI;
  renderCell(row, bestCol);
  moveCount++;

  // ── Push metrics to the dashboard ──
  updateDashboard(AI_DEPTH, nodesEvaluated, elapsed, bestScore);
  addMoveLogEntry('ai', bestCol + 1, elapsed);

  liveBadge.classList.remove('active');

  // Check result
  const winCells = checkWin(board, AI);
  if (winCells) {
    highlightWinners(winCells);
    setStatus('🤖 AI Wins!', 'ai-win');
    scores.ai++;
    updateScoreboard();
    gameOver = true;
    return;
  }

  if (isDraw(board)) {
    setStatus("It's a Draw!", 'draw');
    scores.draws++;
    updateScoreboard();
    gameOver = true;
    return;
  }

  // Back to player's turn
  currentTurn = PLAYER;
  setStatus('Your Turn', 'player');
}

/* ============================================================
   9. BOARD UTILITY FUNCTIONS
   ============================================================ */

/**
 * Returns the lowest available row index in `col`, or -1 if the column is full.
 * Pieces fall to the bottom → we scan from row ROWS-1 upward.
 *
 * @param {number[][]} b   - board state
 * @param {number}     col - column index (0-6)
 * @returns {number} row index or -1
 */
function getAvailableRow(b, col) {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (b[r][col] === EMPTY) return r;
  }
  return -1;
}

/**
 * Returns a list of columns that can still accept a piece.
 *
 * @param {number[][]} b - board state
 * @returns {number[]} array of valid column indices
 */
function getValidCols(b) {
  const cols = [];
  for (let c = 0; c < COLS; c++) {
    if (b[0][c] === EMPTY) cols.push(c);
  }
  return cols;
}

/**
 * Returns true if the board has no valid moves left (draw condition).
 *
 * @param {number[][]} b - board state
 * @returns {boolean}
 */
function isDraw(b) {
  return getValidCols(b).length === 0;
}

/**
 * Creates a deep copy of the board (needed for the AI to simulate moves
 * without mutating the real board).
 *
 * @param {number[][]} b - board state
 * @returns {number[][]} cloned board
 */
function cloneBoard(b) {
  return b.map(row => row.slice());
}

/* ============================================================
   10. WIN DETECTION
   ============================================================ */

/**
 * Check if `piece` has four in a row anywhere on the board.
 *
 * Checks all four directions: horizontal, vertical, diagonal ↘, diagonal ↗.
 *
 * @param {number[][]} b     - board state
 * @param {number}     piece - PLAYER (1) or AI (2)
 * @returns {Array<[number,number]> | null}
 *          Array of four [row,col] winning cells, or null if no win.
 */
function checkWin(b, piece) {
  // Horizontal check →
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      if (b[r][c]===piece && b[r][c+1]===piece && b[r][c+2]===piece && b[r][c+3]===piece) {
        return [[r,c],[r,c+1],[r,c+2],[r,c+3]];
      }
    }
  }

  // Vertical check ↓
  for (let r = 0; r <= ROWS - 4; r++) {
    for (let c = 0; c < COLS; c++) {
      if (b[r][c]===piece && b[r+1][c]===piece && b[r+2][c]===piece && b[r+3][c]===piece) {
        return [[r,c],[r+1,c],[r+2,c],[r+3,c]];
      }
    }
  }

  // Diagonal check ↘ (down-right)
  for (let r = 0; r <= ROWS - 4; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      if (b[r][c]===piece && b[r+1][c+1]===piece && b[r+2][c+2]===piece && b[r+3][c+3]===piece) {
        return [[r,c],[r+1,c+1],[r+2,c+2],[r+3,c+3]];
      }
    }
  }

  // Diagonal check ↗ (down-left / up-right)
  for (let r = 3; r < ROWS; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      if (b[r][c]===piece && b[r-1][c+1]===piece && b[r-2][c+2]===piece && b[r-3][c+3]===piece) {
        return [[r,c],[r-1,c+1],[r-2,c+2],[r-3,c+3]];
      }
    }
  }

  return null; // no win found
}

/* ============================================================
   11. HEURISTIC EVALUATION FUNCTION
   ============================================================
   Called when Minimax reaches its depth limit.
   Scores a "window" of 4 consecutive cells to reward/penalise patterns.
   ============================================================ */

/**
 * Score a specific window of 4 cells from the AI's perspective.
 *
 * Scoring logic:
 *   +100 000  → 4 AI pieces (immediate win)
 *   +50       → 3 AI pieces + 1 empty (strong threat)
 *   +5        → 2 AI pieces + 2 empty (developing threat)
 *   -80       → 3 opponent pieces + 1 empty (must block!)
 *
 * @param {number[]} window - array of exactly 4 cell values
 * @returns {number} score contribution from this window
 */
function scoreWindow(window) {
  let score = 0;

  const aiCount     = window.filter(v => v === AI).length;
  const playerCount = window.filter(v => v === PLAYER).length;
  const emptyCount  = window.filter(v => v === EMPTY).length;

  if (aiCount === 4) {
    // AI wins — highest possible reward
    score += SCORE_FOUR;
  } else if (aiCount === 3 && emptyCount === 1) {
    // 3-in-a-row with room to extend → strong attack
    score += SCORE_THREE;
  } else if (aiCount === 2 && emptyCount === 2) {
    // 2-in-a-row with two empty spots → developing
    score += SCORE_TWO;
  }

  if (playerCount === 3 && emptyCount === 1) {
    // Human is one move away from winning → heavy penalty (forces block)
    score += SCORE_OPP_THREE;
  }

  return score;
}

/**
 * Evaluate the entire board and return a numeric score for the AI.
 *
 * Evaluation strategy:
 *   1. Center column bonus  — pieces in the center are statistically most
 *                             likely to contribute to a future 4-in-a-row.
 *   2. Horizontal windows   — score every horizontal group of 4.
 *   3. Vertical windows     — score every vertical group of 4.
 *   4. Diagonal windows (↘) — score every down-right diagonal group of 4.
 *   5. Diagonal windows (↗) — score every down-left diagonal group of 4.
 *
 * @param {number[][]} b - board state
 * @returns {number} aggregate heuristic score (positive favours AI)
 */
function evaluateBoard(b) {
  let score = 0;

  // --- 1. Center column bonus ---
  // The center column (col 3) offers the most connectivity; reward AI pieces there.
  const centerCol = Math.floor(COLS / 2); // = 3
  for (let r = 0; r < ROWS; r++) {
    if (b[r][centerCol] === AI) score += SCORE_CENTER_COL;
  }

  // --- 2. Horizontal windows ---
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      const window = [b[r][c], b[r][c+1], b[r][c+2], b[r][c+3]];
      score += scoreWindow(window);
    }
  }

  // --- 3. Vertical windows ---
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r <= ROWS - 4; r++) {
      const window = [b[r][c], b[r+1][c], b[r+2][c], b[r+3][c]];
      score += scoreWindow(window);
    }
  }

  // --- 4. Diagonal windows ↘ (top-left to bottom-right) ---
  for (let r = 0; r <= ROWS - 4; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      const window = [b[r][c], b[r+1][c+1], b[r+2][c+2], b[r+3][c+3]];
      score += scoreWindow(window);
    }
  }

  // --- 5. Diagonal windows ↗ (bottom-left to top-right) ---
  for (let r = 3; r < ROWS; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      const window = [b[r][c], b[r-1][c+1], b[r-2][c+2], b[r-3][c+3]];
      score += scoreWindow(window);
    }
  }

  return score;
}

/* ============================================================
   12. MINIMAX ALGORITHM WITH ALPHA-BETA PRUNING
   ============================================================
   Minimax explores a game tree to find the optimal move.
   The AI (maximiser) wants to maximise the score;
   the Human (minimiser) wants to minimise it.

   Alpha-Beta Pruning cuts off branches that cannot possibly
   affect the final decision, dramatically reducing the number
   of nodes the algorithm needs to evaluate.

   Alpha (α): best score the MAXIMISER can guarantee so far.
   Beta  (β): best score the MINIMISER can guarantee so far.

   If a maximiser finds a move better than β  → prune (β-cutoff).
   If a minimiser finds a move worse  than α  → prune (α-cutoff).
   ============================================================ */

/**
 * Minimax function with Alpha-Beta Pruning.
 *
 * @param {number[][]} b          - current board state (cloned before mutating)
 * @param {number}     depth      - remaining search depth (decremented each call)
 * @param {number}     alpha      - best guaranteed score for maximiser (start: -Infinity)
 * @param {number}     beta       - best guaranteed score for minimiser (start: +Infinity)
 * @param {boolean}    isMaximising - true when it's the AI's turn in the simulation
 * @returns {number} the heuristic value of the current board position
 */
function minimax(b, depth, alpha, beta, isMaximising) {
  // ── Analytics: count every node (board state) the algorithm visits ──
  nodesEvaluated++;

  // --- Terminal condition checks ---

  // Has the AI already won in this simulated state?
  if (checkWin(b, AI)) return SCORE_FOUR;

  // Has the human already won in this simulated state?
  if (checkWin(b, PLAYER)) return -SCORE_FOUR;

  // Is the board full with no winner? (draw)
  if (isDraw(b)) return 0;

  // Have we reached the maximum search depth?
  // Return a heuristic estimate of how good this position is.
  if (depth === 0) return evaluateBoard(b);

  const validCols = getValidCols(b);

  // -------------------------------------------
  // MAXIMISING node  →  AI is choosing a move
  // -------------------------------------------
  if (isMaximising) {
    let maxScore = -Infinity;

    for (const col of validCols) {
      // Simulate dropping an AI piece in this column
      const bCopy = cloneBoard(b);
      const row   = getAvailableRow(bCopy, col);
      bCopy[row][col] = AI;

      // Recurse: now it's the minimiser's (human's) turn
      const score = minimax(bCopy, depth - 1, alpha, beta, false);
      maxScore    = Math.max(maxScore, score);

      // Alpha update: the maximiser has found a better lower bound
      alpha = Math.max(alpha, score);

      // β-cutoff: the minimiser already has a better option elsewhere,
      // so it would never choose a path that leads here. Prune the branch.
      if (alpha >= beta) break;
    }

    return maxScore;
  }

  // -------------------------------------------
  // MINIMISING node  →  Human is choosing a move
  // -------------------------------------------
  else {
    let minScore = +Infinity;

    for (const col of validCols) {
      // Simulate dropping a human piece in this column
      const bCopy = cloneBoard(b);
      const row   = getAvailableRow(bCopy, col);
      bCopy[row][col] = PLAYER;

      // Recurse: now it's the maximiser's (AI's) turn
      const score = minimax(bCopy, depth - 1, alpha, beta, true);
      minScore    = Math.min(minScore, score);

      // Beta update: the minimiser has found a better upper bound
      beta = Math.min(beta, score);

      // α-cutoff: the maximiser already has a better option elsewhere,
      // so it would never allow a path that leads here. Prune the branch.
      if (alpha >= beta) break;
    }

    return minScore;
  }
}

/* ============================================================
   13. AI MOVE SELECTION
   ============================================================ */

/**
 * Find the best column for the AI to play.
 *
 * Strategy:
 *   1. For each valid column, simulate placing an AI disc.
 *   2. Call Minimax (depth = AI_DEPTH) to get the position's score.
 *   3. Pick the column with the highest score.
 *
 * Tie-breaking: prefer columns near the center by evaluating center-outward.
 *
 * @param {number[][]} b - current board state
 * @returns {{ col: number, score: number }} best column and its heuristic score
 */
function getBestMove(b) {
  let bestScore = -Infinity;
  let bestCol   = Math.floor(COLS / 2); // default: center

  const validCols = getValidCols(b);

  // Evaluate columns ordered from center outward
  // This improves Alpha-Beta efficiency via better move ordering
  const orderedCols = validCols.slice().sort(
    (a, d) => Math.abs(a - Math.floor(COLS / 2)) - Math.abs(d - Math.floor(COLS / 2))
  );

  for (const col of orderedCols) {
    const bCopy = cloneBoard(b);
    const row   = getAvailableRow(bCopy, col);
    bCopy[row][col] = AI;

    // Start Minimax: next move is the minimiser's (human), alpha=-∞, beta=+∞
    const score = minimax(bCopy, AI_DEPTH - 1, -Infinity, +Infinity, false);

    if (score > bestScore) {
      bestScore = score;
      bestCol   = col;
    }
  }

  // Return both the chosen column AND its score (used by the dashboard)
  return { col: bestCol, score: bestScore };
}

/* ============================================================
   14. BOOTSTRAP
   ============================================================ */

// Set the depth figure in the complexity footnote once
if (footDepth) footDepth.textContent = AI_DEPTH;

// Start the game as soon as the page loads
initGame();

/* ============================================================
   15. DASHBOARD FUNCTIONS
   ============================================================ */

/**
 * Push real-time metrics to the AI Brain side panel.
 *
 * @param {number} depth  - search depth used (= AI_DEPTH)
 * @param {number} nodes  - total minimax() calls during this turn
 * @param {number} time   - elapsed milliseconds (from performance.now())
 * @param {number} score  - heuristic score of the chosen move
 */
function updateDashboard(depth, nodes, time, score) {
  // Helper: flash a card to show it updated
  function flashCard(el) {
    el.closest('.metric-card').classList.remove('updated');
    // Force reflow so the class removal is visible before re-adding
    void el.closest('.metric-card').offsetWidth;
    el.closest('.metric-card').classList.add('updated');
    setTimeout(() => el.closest('.metric-card').classList.remove('updated'), 1200);
  }

  // ── Search Depth ──
  metricDepth.textContent = depth;
  flashCard(metricDepth);

  // ── Nodes Evaluated ──
  metricNodes.textContent = nodes.toLocaleString();
  flashCard(metricNodes);

  // ── Execution Time ──
  metricTime.textContent = time.toFixed(1);
  flashCard(metricTime);

  // ── Heuristic Score ── (cap display at ±WIN level)
  const scoreDisplay = Math.abs(score) >= SCORE_FOUR
    ? (score > 0 ? '+WIN' : '-WIN')
    : (score >= 0 ? '+' : '') + score.toLocaleString();
  metricScore.textContent = scoreDisplay;
  flashCard(metricScore);

  // ── Pruning Efficiency ──
  // Worst-case is b^d; anything less is savings from pruning.
  // We estimate efficiency as: 1 - (nodes / worstCase)  (clamped 0–100)
  const worstCase  = Math.pow(COLS, depth); // 7^6 = 117,649
  const efficiency = Math.max(0, Math.min(100, (1 - nodes / worstCase) * 100));
  pruningFill.style.width = efficiency.toFixed(1) + '%';
  pruningPct.textContent  = efficiency.toFixed(0) + '%';
}

/**
 * Reset dashboard metrics to their idle state (called on game restart).
 */
function resetDashboard() {
  metricDepth.textContent = AI_DEPTH;
  metricNodes.textContent = '—';
  metricTime.textContent  = '—';
  metricScore.textContent = '—';
  pruningFill.style.width = '0%';
  pruningPct.textContent  = '—';
  moveLogEl.innerHTML     = '<div class="move-log-empty">No moves yet. Make your first move!</div>';
  liveBadge.classList.remove('active');
}

/**
 * Append one row to the Move History log.
 *
 * @param {'player'|'ai'} who   - who made the move
 * @param {number}         col  - 1-based column number shown to the user
 * @param {number|null}    time - AI execution time (null for human moves)
 */
function addMoveLogEntry(who, col, time) {
  // Remove the empty-state placeholder if present
  const placeholder = moveLogEl.querySelector('.move-log-empty');
  if (placeholder) placeholder.remove();

  const entry = document.createElement('div');
  entry.classList.add('move-log-entry', who === 'ai' ? 'log-ai' : 'log-player');

  const turnLabel = who === 'ai' ? 'AI' : 'You';
  const timePart  = time !== null ? `${time.toFixed(0)}ms` : '—';

  entry.innerHTML = `
    <span class="log-turn">${turnLabel}</span>
    <span class="log-col">Column ${col}</span>
    <span class="log-meta">${timePart}</span>
  `;

  moveLogEl.appendChild(entry);
  // Auto-scroll to the latest entry
  moveLogEl.scrollTop = moveLogEl.scrollHeight;
}
