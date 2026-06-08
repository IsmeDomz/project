/* ============================================================
   PlayZone – script.js
   Contains:
     1. Page Navigation
     2. Tic Tac Toe
     3. Snake
     4. Rock Paper Scissors
   ============================================================ */


/* ============================================================
   SECTION 1 – PAGE NAVIGATION
   showPage()  → shows any named section (home, games-list)
   showGame()  → shows a game section and sets it up
   ============================================================ */

// List of all page IDs in the HTML
const ALL_PAGES = ['home', 'games-list', 'tictactoe', 'snake', 'rps'];

/**
 * Hide every page, then show the one with the given ID.
 * @param {string} pageId  - The id="" of the section to show
 */
function showPage(pageId) {
  // Stop snake loop if we navigate away
  stopSnake();

  ALL_PAGES.forEach(function(id) {
    var el = document.getElementById(id);
    if (el) el.classList.remove('active');
  });

  var target = document.getElementById(pageId);
  if (target) target.classList.add('active');

  // Scroll to top of the page
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/**
 * Show a game page and run its setup function.
 * @param {string} gameName - 'tictactoe', 'snake', or 'rps'
 */
function showGame(gameName) {
  showPage(gameName);

  if (gameName === 'tictactoe') setupTTT();
  if (gameName === 'snake')     setupSnake();
  if (gameName === 'rps')       setupRPS();
}


/* ============================================================
   SECTION 2 – TIC TAC TOE
   - 2 players: X and O
   - 3x3 grid
   - Detects winner and draw
   - Scores persist until page refresh
   ============================================================ */

// --- Game state variables ---
var tttBoard     = ['', '', '', '', '', '', '', '', ''];  // 9 empty cells
var tttCurrent   = 'X';   // Whose turn: 'X' or 'O'
var tttGameOver  = false;

// Score counters (stay between rounds)
var tttScores = { X: 0, O: 0, Draw: 0 };

// All possible winning combinations (index positions on the board)
var TTT_WINS = [
  [0,1,2], [3,4,5], [6,7,8],  // rows
  [0,3,6], [1,4,7], [2,5,8],  // columns
  [0,4,8], [2,4,6]             // diagonals
];

/**
 * Build the 9 cells and reset the board.
 * Called once when entering the Tic Tac Toe page.
 */
function setupTTT() {
  var boardEl = document.getElementById('ttt-board');
  boardEl.innerHTML = ''; // Clear old cells

  // Create 9 cells with JavaScript
  for (var i = 0; i < 9; i++) {
    var cell = document.createElement('div');
    cell.classList.add('ttt-cell');
    cell.dataset.index = i; // Store cell number (0–8)
    cell.addEventListener('click', tttCellClick);
    boardEl.appendChild(cell);
  }

  resetTTT();
}

/**
 * Reset the board for a new round (keeps scores).
 */
function resetTTT() {
  tttBoard    = ['', '', '', '', '', '', '', '', ''];
  tttCurrent  = 'X';
  tttGameOver = false;

  // Clear all cell text and styles
  var cells = document.querySelectorAll('.ttt-cell');
  cells.forEach(function(cell) {
    cell.textContent = '';
    cell.classList.remove('x', 'o', 'win-cell');
  });

  updateTTTStatus(tttCurrent + "'s turn");
}

/**
 * Handle a click on a cell.
 */
function tttCellClick() {
  var index = parseInt(this.dataset.index);

  // Ignore click if cell is taken or game is over
  if (tttBoard[index] !== '' || tttGameOver) return;

  // Place the current player's mark
  tttBoard[index] = tttCurrent;
  this.textContent = tttCurrent === 'X' ? '✕' : '○';
  this.classList.add(tttCurrent.toLowerCase());

  // Check for a winner
  var winner = checkTTTWinner();
  if (winner) {
    updateTTTStatus('Player ' + winner + ' wins! 🎉');
    tttScores[winner]++;
    updateTTTScoreboard();
    tttGameOver = true;
    return;
  }

  // Check for a draw (all cells filled, no winner)
  if (!tttBoard.includes('')) {
    updateTTTStatus("It's a draw! 🤝");
    tttScores.Draw++;
    updateTTTScoreboard();
    tttGameOver = true;
    return;
  }

  // Switch player
  tttCurrent = tttCurrent === 'X' ? 'O' : 'X';
  updateTTTStatus("Player " + tttCurrent + "'s turn");
}

/**
 * Check if there is a winner.
 * Returns 'X', 'O', or null.
 */
function checkTTTWinner() {
  for (var i = 0; i < TTT_WINS.length; i++) {
    var combo = TTT_WINS[i];
    var a = combo[0], b = combo[1], c = combo[2];

    if (tttBoard[a] && tttBoard[a] === tttBoard[b] && tttBoard[a] === tttBoard[c]) {
      // Highlight the winning cells
      var cells = document.querySelectorAll('.ttt-cell');
      cells[a].classList.add('win-cell');
      cells[b].classList.add('win-cell');
      cells[c].classList.add('win-cell');
      return tttBoard[a]; // 'X' or 'O'
    }
  }
  return null;
}

/** Update the status text below the board. */
function updateTTTStatus(msg) {
  document.getElementById('ttt-status').textContent = msg;
}

/** Update score display. */
function updateTTTScoreboard() {
  document.getElementById('ttt-x-score').textContent    = tttScores.X;
  document.getElementById('ttt-o-score').textContent    = tttScores.O;
  document.getElementById('ttt-draw-score').textContent = tttScores.Draw;
}


/* ============================================================
   SECTION 3 – SNAKE
   - Arrow keys to control direction
   - Food appears randomly
   - Score increases by 1 per food eaten
   - Best score saved in session
   ============================================================ */

// --- Constants ---
var GRID   = 20;  // Number of grid cells (20x20)
var CELL   = 20;  // Pixel size of each cell  (canvas = 400px / 20 = 20px per cell)
var SPEED  = 130; // Milliseconds between each move (lower = faster)

// --- State variables ---
var snake      = [];        // Array of {x, y} positions. snake[0] is the head
var food       = {};        // {x, y} position of food
var direction  = 'RIGHT';   // Current direction
var nextDir    = 'RIGHT';   // Queued direction (prevents instant reversal)
var snakeScore = 0;
var snakeBest  = 0;
var snakeLoop  = null;      // setInterval reference
var snakeRunning = false;

/**
 * Set up canvas reference and show the start overlay.
 */
function setupSnake() {
  // Wrap the canvas in a relative div for overlay positioning
  var canvas = document.getElementById('snake-canvas');
  var parent = canvas.parentNode;

  // Only wrap once
  if (!document.getElementById('snake-canvas-wrap')) {
    var wrap = document.createElement('div');
    wrap.id = 'snake-canvas-wrap';
    wrap.style.position = 'relative';
    wrap.style.display  = 'inline-block';
    parent.insertBefore(wrap, canvas);
    wrap.appendChild(canvas);

    var overlay = document.getElementById('snake-overlay');
    wrap.appendChild(overlay);
  }

  showSnakeOverlay('🐍 Snake', 'Use arrow keys (or D-pad on mobile).<br>Press Start to play!');
}

/**
 * Start or restart the snake game.
 */
function startSnake() {
  // Hide overlay
  document.getElementById('snake-overlay').style.display = 'none';

  // Set up initial snake in the middle
  snake = [
    { x: 10, y: 10 },
    { x: 9,  y: 10 },
    { x: 8,  y: 10 }
  ];

  direction = 'RIGHT';
  nextDir   = 'RIGHT';
  snakeScore = 0;
  snakeRunning = true;

  updateSnakeScore(0);
  placeFood();

  // Clear old loop if any
  if (snakeLoop) clearInterval(snakeLoop);
  snakeLoop = setInterval(snakeTick, SPEED);
}

/**
 * Stop the snake game loop.
 * Called when navigating away from the snake page.
 */
function stopSnake() {
  if (snakeLoop) {
    clearInterval(snakeLoop);
    snakeLoop = null;
  }
  snakeRunning = false;
}

/**
 * One tick of the snake game: move, check collisions, draw.
 */
function snakeTick() {
  direction = nextDir; // Apply queued direction

  // Calculate new head position
  var head = { x: snake[0].x, y: snake[0].y };
  if (direction === 'UP')    head.y--;
  if (direction === 'DOWN')  head.y++;
  if (direction === 'LEFT')  head.x--;
  if (direction === 'RIGHT') head.x++;

  // Check wall collision
  if (head.x < 0 || head.x >= GRID || head.y < 0 || head.y >= GRID) {
    gameOverSnake();
    return;
  }

  // Check self collision (hitting own body)
  for (var i = 0; i < snake.length; i++) {
    if (snake[i].x === head.x && snake[i].y === head.y) {
      gameOverSnake();
      return;
    }
  }

  // Add new head
  snake.unshift(head);

  // Check if food is eaten
  if (head.x === food.x && head.y === food.y) {
    snakeScore++;
    updateSnakeScore(snakeScore);
    placeFood();
    // Don't remove tail (snake grows)
  } else {
    snake.pop(); // Remove tail (snake moves)
  }

  drawSnake();
}

/**
 * Place food at a random empty cell.
 */
function placeFood() {
  var x, y, onSnake;
  do {
    x = Math.floor(Math.random() * GRID);
    y = Math.floor(Math.random() * GRID);
    // Make sure food doesn't appear on the snake
    onSnake = snake.some(function(seg) { return seg.x === x && seg.y === y; });
  } while (onSnake);

  food = { x: x, y: y };
}

/**
 * Draw the entire game on the canvas.
 */
function drawSnake() {
  var canvas = document.getElementById('snake-canvas');
  var ctx    = canvas.getContext('2d');

  // --- Clear background ---
  ctx.fillStyle = '#060810';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // --- Draw food (red square with glow) ---
  ctx.fillStyle   = '#ff4f81';
  ctx.shadowColor = '#ff4f81';
  ctx.shadowBlur  = 12;
  ctx.fillRect(food.x * CELL + 2, food.y * CELL + 2, CELL - 4, CELL - 4);
  ctx.shadowBlur = 0;

  // --- Draw snake ---
  for (var i = 0; i < snake.length; i++) {
    if (i === 0) {
      // Head is brighter cyan
      ctx.fillStyle   = '#00e5ff';
      ctx.shadowColor = '#00e5ff';
      ctx.shadowBlur  = 10;
    } else {
      // Body is darker cyan
      ctx.fillStyle   = '#007c99';
      ctx.shadowBlur  = 0;
    }
    ctx.fillRect(snake[i].x * CELL + 1, snake[i].y * CELL + 1, CELL - 2, CELL - 2);
  }
  ctx.shadowBlur = 0;
}

/**
 * Game over: stop the loop and show the overlay.
 */
function gameOverSnake() {
  stopSnake();

  // Update best score
  if (snakeScore > snakeBest) {
    snakeBest = snakeScore;
    document.getElementById('snake-best').textContent = snakeBest;
  }

  showSnakeOverlay(
    '💀 Game Over!',
    'Your score: <strong>' + snakeScore + '</strong><br>Best: ' + snakeBest
  );
  // Change overlay button text to "Play Again"
  var btn = document.querySelector('#snake-overlay .btn-primary');
  if (btn) btn.textContent = '▶ Play Again';
}

/**
 * Show the snake overlay with a title and message.
 */
function showSnakeOverlay(title, msg) {
  var overlay = document.getElementById('snake-overlay');
  document.getElementById('snake-overlay-title').textContent = title;
  document.getElementById('snake-overlay-msg').innerHTML     = msg;
  overlay.style.display = 'flex';
}

/** Update score display */
function updateSnakeScore(val) {
  document.getElementById('snake-score').textContent = val;
}

/**
 * Handle keyboard arrow keys for direction.
 * Prevents 180° reversals (e.g., going RIGHT then immediately LEFT).
 */
document.addEventListener('keydown', function(e) {
  if (!snakeRunning) return;

  if (e.key === 'ArrowUp'    && direction !== 'DOWN')  nextDir = 'UP';
  if (e.key === 'ArrowDown'  && direction !== 'UP')    nextDir = 'DOWN';
  if (e.key === 'ArrowLeft'  && direction !== 'RIGHT') nextDir = 'LEFT';
  if (e.key === 'ArrowRight' && direction !== 'LEFT')  nextDir = 'RIGHT';

  // Prevent page scroll when using arrow keys
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) {
    e.preventDefault();
  }
});

/**
 * D-Pad button handler (called from HTML onclick).
 * @param {string} dir - 'UP', 'DOWN', 'LEFT', or 'RIGHT'
 */
function snakeDir(dir) {
  if (!snakeRunning) return;
  if (dir === 'UP'    && direction !== 'DOWN')  nextDir = 'UP';
  if (dir === 'DOWN'  && direction !== 'UP')    nextDir = 'DOWN';
  if (dir === 'LEFT'  && direction !== 'RIGHT') nextDir = 'LEFT';
  if (dir === 'RIGHT' && direction !== 'LEFT')  nextDir = 'RIGHT';
}


/* ============================================================
   SECTION 4 – ROCK PAPER SCISSORS
   - Player picks Rock, Paper, or Scissors
   - Computer picks randomly
   - Result is shown with score tracking
   ============================================================ */

// Score counters
var rpsScores = { player: 0, cpu: 0, draw: 0 };

// Emoji for each choice
var RPS_EMOJI = { rock: '✊', paper: '✋', scissors: '✌️' };

// Who beats who: rpsBeats['rock'] = 'scissors' means rock beats scissors
var rpsBeats = {
  rock:     'scissors',
  scissors: 'paper',
  paper:    'rock'
};

/** Called once when opening RPS page – just ensures scores show 0. */
function setupRPS() {
  updateRPSScoreboard();
}

/**
 * Play a round of RPS.
 * @param {string} playerChoice - 'rock', 'paper', or 'scissors'
 */
function playRPS(playerChoice) {
  // Computer picks randomly
  var options     = ['rock', 'paper', 'scissors'];
  var cpuChoice   = options[Math.floor(Math.random() * 3)];

  // Show choices with bounce animation
  var playerEl = document.getElementById('rps-player-choice');
  var cpuEl    = document.getElementById('rps-cpu-choice');

  playerEl.textContent = RPS_EMOJI[playerChoice];
  cpuEl.textContent    = RPS_EMOJI[cpuChoice];

  // Restart the bounce animation
  playerEl.classList.remove('bounce');
  cpuEl.classList.remove('bounce');
  void playerEl.offsetWidth; // Force reflow to restart animation
  void cpuEl.offsetWidth;
  playerEl.classList.add('bounce');
  cpuEl.classList.add('bounce');

  // Determine result
  var resultEl = document.getElementById('rps-result');
  resultEl.classList.remove('win', 'lose', 'draw');

  if (playerChoice === cpuChoice) {
    resultEl.textContent = "It's a draw! 🤝";
    resultEl.classList.add('draw');
    rpsScores.draw++;
  } else if (rpsBeats[playerChoice] === cpuChoice) {
    resultEl.textContent = 'You win! 🎉';
    resultEl.classList.add('win');
    rpsScores.player++;
  } else {
    resultEl.textContent = 'Computer wins! 🤖';
    resultEl.classList.add('lose');
    rpsScores.cpu++;
  }

  updateRPSScoreboard();
}

/** Reset all RPS scores to 0. */
function resetRPS() {
  rpsScores = { player: 0, cpu: 0, draw: 0 };
  updateRPSScoreboard();

  document.getElementById('rps-player-choice').textContent = '❓';
  document.getElementById('rps-cpu-choice').textContent    = '❓';

  var resultEl = document.getElementById('rps-result');
  resultEl.textContent = 'Choose your move!';
  resultEl.classList.remove('win', 'lose', 'draw');
}

/** Update the RPS score display. */
function updateRPSScoreboard() {
  document.getElementById('rps-player-score').textContent = rpsScores.player;
  document.getElementById('rps-cpu-score').textContent    = rpsScores.cpu;
  document.getElementById('rps-draw-score').textContent   = rpsScores.draw;
}


/* ============================================================
   INIT – Show the Home page on load
   ============================================================ */
showPage('home');
