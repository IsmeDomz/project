
const ALL_PAGES = ['home', 'games-list', 'tictactoe', 'snake', 'rps'];

/**
 
 @param {string} pageId  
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



var tttBoard     = ['', '', '', '', '', '', '', '', ''];  
var tttCurrent   = 'X';   
var tttGameOver  = false;


var tttScores = { X: 0, O: 0, Draw: 0 };


var TTT_WINS = [
  [0,1,2], [3,4,5], [6,7,8],  
  [0,3,6], [1,4,7], [2,5,8],  
  [0,4,8], [2,4,6]             
];


function setupTTT() {
  var boardEl = document.getElementById('ttt-board');
  boardEl.innerHTML = ''; 


  for (var i = 0; i < 9; i++) {
    var cell = document.createElement('div');
    cell.classList.add('ttt-cell');
    cell.dataset.index = i; 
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

 
  var cells = document.querySelectorAll('.ttt-cell');
  cells.forEach(function(cell) {
    cell.textContent = '';
    cell.classList.remove('x', 'o', 'win-cell');
  });

  updateTTTStatus(tttCurrent + "'s turn");
}


function tttCellClick() {
  var index = parseInt(this.dataset.index);

  
  if (tttBoard[index] !== '' || tttGameOver) return;


  tttBoard[index] = tttCurrent;
  this.textContent = tttCurrent === 'X' ? '✕' : '○';
  this.classList.add(tttCurrent.toLowerCase());

 
  var winner = checkTTTWinner();
  if (winner) {
    updateTTTStatus('Player ' + winner + ' wins! 🎉');
    tttScores[winner]++;
    updateTTTScoreboard();
    tttGameOver = true;
    return;
  }


  if (!tttBoard.includes('')) {
    updateTTTStatus("It's a draw! 🤝");
    tttScores.Draw++;
    updateTTTScoreboard();
    tttGameOver = true;
    return;
  }

  
  tttCurrent = tttCurrent === 'X' ? 'O' : 'X';
  updateTTTStatus("Player " + tttCurrent + "'s turn");
}


function checkTTTWinner() {
  for (var i = 0; i < TTT_WINS.length; i++) {
    var combo = TTT_WINS[i];
    var a = combo[0], b = combo[1], c = combo[2];

    if (tttBoard[a] && tttBoard[a] === tttBoard[b] && tttBoard[a] === tttBoard[c]) {
      
      var cells = document.querySelectorAll('.ttt-cell');
      cells[a].classList.add('win-cell');
      cells[b].classList.add('win-cell');
      cells[c].classList.add('win-cell');
      return tttBoard[a]; // 'X' or 'O'
    }
  }
  return null;
}


function updateTTTStatus(msg) {
  document.getElementById('ttt-status').textContent = msg;
}


function updateTTTScoreboard() {
  document.getElementById('ttt-x-score').textContent    = tttScores.X;
  document.getElementById('ttt-o-score').textContent    = tttScores.O;
  document.getElementById('ttt-draw-score').textContent = tttScores.Draw;
}



var GRID   = 20;  
var CELL   = 20;  
var SPEED  = 130; 


var snake      = [];        
var food       = {};        
var direction  = 'RIGHT';   
var nextDir    = 'RIGHT';   
var snakeScore = 0;
var snakeBest  = 0;
var snakeLoop  = null;      
var snakeRunning = false;


function setupSnake() {
  
  var canvas = document.getElementById('snake-canvas');
  var parent = canvas.parentNode;

 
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


function startSnake() {
  
  document.getElementById('snake-overlay').style.display = 'none';

  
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

  
  if (snakeLoop) clearInterval(snakeLoop);
  snakeLoop = setInterval(snakeTick, SPEED);
}


function stopSnake() {
  if (snakeLoop) {
    clearInterval(snakeLoop);
    snakeLoop = null;
  }
  snakeRunning = false;
}


function snakeTick() {
  direction = nextDir; 

  
  var head = { x: snake[0].x, y: snake[0].y };
  if (direction === 'UP')    head.y--;
  if (direction === 'DOWN')  head.y++;
  if (direction === 'LEFT')  head.x--;
  if (direction === 'RIGHT') head.x++;

  
  if (head.x < 0 || head.x >= GRID || head.y < 0 || head.y >= GRID) {
    gameOverSnake();
    return;
  }

  
  for (var i = 0; i < snake.length; i++) {
    if (snake[i].x === head.x && snake[i].y === head.y) {
      gameOverSnake();
      return;
    }
  }

  
  snake.unshift(head);

  
  if (head.x === food.x && head.y === food.y) {
    snakeScore++;
    updateSnakeScore(snakeScore);
    placeFood();
    
  } else {
    snake.pop(); 
  }

  drawSnake();
}


function placeFood() {
  var x, y, onSnake;
  do {
    x = Math.floor(Math.random() * GRID);
    y = Math.floor(Math.random() * GRID);
    
    onSnake = snake.some(function(seg) { return seg.x === x && seg.y === y; });
  } while (onSnake);

  food = { x: x, y: y };
}


function drawSnake() {
  var canvas = document.getElementById('snake-canvas');
  var ctx    = canvas.getContext('2d');

  
  ctx.fillStyle = '#060810';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  
  ctx.fillStyle   = '#ff4f81';
  ctx.shadowColor = '#ff4f81';
  ctx.shadowBlur  = 12;
  ctx.fillRect(food.x * CELL + 2, food.y * CELL + 2, CELL - 4, CELL - 4);
  ctx.shadowBlur = 0;

  
  for (var i = 0; i < snake.length; i++) {
    if (i === 0) {
      
      ctx.fillStyle   = '#00e5ff';
      ctx.shadowColor = '#00e5ff';
      ctx.shadowBlur  = 10;
    } else {
      
      ctx.fillStyle   = '#007c99';
      ctx.shadowBlur  = 0;
    }
    ctx.fillRect(snake[i].x * CELL + 1, snake[i].y * CELL + 1, CELL - 2, CELL - 2);
  }
  ctx.shadowBlur = 0;
}


function gameOverSnake() {
  stopSnake();

  
  if (snakeScore > snakeBest) {
    snakeBest = snakeScore;
    document.getElementById('snake-best').textContent = snakeBest;
  }

  showSnakeOverlay(
    '💀 Game Over!',
    'Your score: <strong>' + snakeScore + '</strong><br>Best: ' + snakeBest
  );
  
  var btn = document.querySelector('#snake-overlay .btn-primary');
  if (btn) btn.textContent = '▶ Play Again';
}


function showSnakeOverlay(title, msg) {
  var overlay = document.getElementById('snake-overlay');
  document.getElementById('snake-overlay-title').textContent = title;
  document.getElementById('snake-overlay-msg').innerHTML     = msg;
  overlay.style.display = 'flex';
}


function updateSnakeScore(val) {
  document.getElementById('snake-score').textContent = val;
}


document.addEventListener('keydown', function(e) {
  if (!snakeRunning) return;

  if (e.key === 'ArrowUp'    && direction !== 'DOWN')  nextDir = 'UP';
  if (e.key === 'ArrowDown'  && direction !== 'UP')    nextDir = 'DOWN';
  if (e.key === 'ArrowLeft'  && direction !== 'RIGHT') nextDir = 'LEFT';
  if (e.key === 'ArrowRight' && direction !== 'LEFT')  nextDir = 'RIGHT';

  
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) {
    e.preventDefault();
  }
});


/**
 * @param {string} dir
 */
function snakeDir(dir) {
  if (!snakeRunning) return;
  if (dir === 'UP'    && direction !== 'DOWN')  nextDir = 'UP';
  if (dir === 'DOWN'  && direction !== 'UP')    nextDir = 'DOWN';
  if (dir === 'LEFT'  && direction !== 'RIGHT') nextDir = 'LEFT';
  if (dir === 'RIGHT' && direction !== 'LEFT')  nextDir = 'RIGHT';
}



var rpsScores = { player: 0, cpu: 0, draw: 0 };


var RPS_EMOJI = { rock: '✊', paper: '✋', scissors: '✌️' };


var rpsBeats = {
  rock:     'scissors',
  scissors: 'paper',
  paper:    'rock'
};


function setupRPS() {
  updateRPSScoreboard();
}

/**
 * @param {string} playerChoice
 */
function playRPS(playerChoice) {
 
  var options     = ['rock', 'paper', 'scissors'];
  var cpuChoice   = options[Math.floor(Math.random() * 3)];

  
  var playerEl = document.getElementById('rps-player-choice');
  var cpuEl    = document.getElementById('rps-cpu-choice');

  playerEl.textContent = RPS_EMOJI[playerChoice];
  cpuEl.textContent    = RPS_EMOJI[cpuChoice];

 
  playerEl.classList.remove('bounce');
  cpuEl.classList.remove('bounce');
  void playerEl.offsetWidth; 
  void cpuEl.offsetWidth;
  playerEl.classList.add('bounce');
  cpuEl.classList.add('bounce');

 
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


function resetRPS() {
  rpsScores = { player: 0, cpu: 0, draw: 0 };
  updateRPSScoreboard();

  document.getElementById('rps-player-choice').textContent = '❓';
  document.getElementById('rps-cpu-choice').textContent    = '❓';

  var resultEl = document.getElementById('rps-result');
  resultEl.textContent = 'Choose your move!';
  resultEl.classList.remove('win', 'lose', 'draw');
}


function updateRPSScoreboard() {
  document.getElementById('rps-player-score').textContent = rpsScores.player;
  document.getElementById('rps-cpu-score').textContent    = rpsScores.cpu;
  document.getElementById('rps-draw-score').textContent   = rpsScores.draw;
}



showPage('home');
