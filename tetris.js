const Tetris = (() => {
    const COLS = 10;
    const ROWS = 20;
    const BLOCK_SIZE = 30;
    
    const COLORS = [
        '#000000', // Empty
        '#00FFFF', // I (Cyan)
        '#0000FF', // J (Blue)
        '#FFA500', // L (Orange)
        '#FFFF00', // O (Yellow)
        '#00FF00', // S (Green)
        '#800080', // T (Purple)
        '#FF0000'  // Z (Red)
    ];

    const SHAPES = [
        [],
        [[0,0,0,0], [1,1,1,1], [0,0,0,0], [0,0,0,0]], // I
        [[1,0,0], [1,1,1], [0,0,0]],                 // J
        [[0,0,1], [1,1,1], [0,0,0]],                 // L
        [[1,1], [1,1]],                              // O
        [[0,1,1], [1,1,0], [0,0,0]],                 // S
        [[0,1,0], [1,1,1], [0,0,0]],                 // T
        [[1,1,0], [0,1,1], [0,0,0]]                  // Z
    ];

    let canvas, ctx, scoreEl, overlayEl;
    let grid = [];
    let piece = null;
    let score = 0;
    let gameInterval;
    let isGameOver = false;

    function init(canvasId, scoreId, overlayId) {
        canvas = document.getElementById(canvasId);
        ctx = canvas.getContext('2d');
        scoreEl = document.getElementById(scoreId);
        overlayEl = document.getElementById(overlayId);

        canvas.width = COLS * BLOCK_SIZE;
        canvas.height = ROWS * BLOCK_SIZE;

        document.addEventListener('keydown', handleInput);
    }

    function reset() {
        grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
        score = 0;
        isGameOver = false;
        scoreEl.innerText = score;
        overlayEl.classList.add('hidden');
        spawnPiece();
    }

    function spawnPiece() {
        const typeId = Math.floor(Math.random() * 7) + 1;
        const shape = SHAPES[typeId];
        piece = {
            shape,
            color: typeId,
            x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2),
            y: 0
        };

        if (collide()) {
            gameOver();
        }
    }

    function draw() {
        // Draw background
        ctx.fillStyle = '#111827';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Draw grid
        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                if (grid[r][c] > 0) {
                    drawBlock(c, r, grid[r][c]);
                }
            }
        }

        // Draw current piece
        if (piece) {
            for (let r = 0; r < piece.shape.length; r++) {
                for (let c = 0; c < piece.shape[r].length; c++) {
                    if (piece.shape[r][c]) {
                        drawBlock(piece.x + c, piece.y + r, piece.color);
                    }
                }
            }
        }
    }

    function drawBlock(x, y, colorIdx) {
        ctx.fillStyle = COLORS[colorIdx];
        ctx.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
        ctx.strokeStyle = '#222';
        ctx.strokeRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
    }

    function move(dirX) {
        piece.x += dirX;
        if (collide()) {
            piece.x -= dirX;
        }
    }

    function drop() {
        piece.y++;
        if (collide()) {
            piece.y--;
            merge();
            spawnPiece();
            clearLines();
        }
    }

    function rotate() {
        const temp = [];
        for (let i = 0; i < piece.shape.length; i++) {
            temp.push([...piece.shape[i]]);
        }
        
        // Transpose and reverse
        for (let r = 0; r < piece.shape.length; r++) {
            for (let c = 0; c < piece.shape[r].length; c++) {
                temp[c][piece.shape.length - 1 - r] = piece.shape[r][c];
            }
        }
        
        const oldShape = piece.shape;
        piece.shape = temp;
        if (collide()) {
            piece.shape = oldShape;
        }
    }

    function collide() {
        for (let r = 0; r < piece.shape.length; r++) {
            for (let c = 0; c < piece.shape[r].length; c++) {
                if (!piece.shape[r][c]) continue;
                let nx = piece.x + c;
                let ny = piece.y + r;
                if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
                if (ny >= 0 && grid[ny][nx]) return true;
            }
        }
        return false;
    }

    function merge() {
        for (let r = 0; r < piece.shape.length; r++) {
            for (let c = 0; c < piece.shape[r].length; c++) {
                if (piece.shape[r][c] && piece.y + r >= 0) {
                    grid[piece.y + r][piece.x + c] = piece.color;
                }
            }
        }
    }

    function clearLines() {
        let linesCleared = 0;
        outer: for (let r = ROWS - 1; r >= 0; r--) {
            for (let c = 0; c < COLS; c++) {
                if (grid[r][c] === 0) continue outer;
            }
            grid.splice(r, 1);
            grid.unshift(Array(COLS).fill(0));
            linesCleared++;
            r++; // Check the new line dropped at this index
        }
        
        if (linesCleared > 0) {
            score += linesCleared * 100;
            scoreEl.innerText = score;
            if (linesCleared >= 4 && window.playWinSound) {
                window.playWinSound();
            } else {
                // optional: play a small sound for single line
            }
        }
    }

    function gameOver() {
        isGameOver = true;
        clearInterval(gameInterval);
        overlayEl.classList.remove('hidden');
    }

    function handleInput(e) {
        if (isGameOver || !document.getElementById('screenTetris').classList.contains('active-screen')) return;
        if (e.key === 'ArrowLeft') move(-1);
        if (e.key === 'ArrowRight') move(1);
        if (e.key === 'ArrowDown') drop();
        if (e.key === 'ArrowUp') rotate();
        draw();
    }

    function start() {
        reset();
        if (gameInterval) clearInterval(gameInterval);
        gameInterval = setInterval(() => {
            drop();
            draw();
        }, 500);
    }
    
    function stop() {
        if (gameInterval) clearInterval(gameInterval);
    }

    return { init, start, stop };
})();
