const TowerGame = (() => {
    let GRID_COLS = 8;
    let GRID_ROWS = 15; 
    let gameGrid, blockGridElements = []; 
    let gameActive = false, isMovingRight = true;
    let currentLevel = 1, currentRow = 0, currentBlockSize = 3, currentBlockX = 0, gameSpeed = 260;
    let logicalGrid = [], gameLoopTimer = null;
    let audio = null;

    function init(gridId, levelHeaderId, retroAudioInstance) {
        gameGrid = document.getElementById(gridId);
        audio = retroAudioInstance;
        
        // Expose handleStackAction for click events
        document.getElementById('screenTower').addEventListener('click', () => {
            if (gameActive) handleStackAction();
        });
        window.addEventListener('keydown', (e) => {
            if (e.code === 'Space' && gameActive) {
                e.preventDefault();
                handleStackAction();
            }
        });
    }

    function buildGameUI() {
        gameGrid.innerHTML = '';
        blockGridElements = [];
        for (let r = GRID_ROWS - 1; r >= 0; r--) {
            blockGridElements[r] = [];
            for (let c = 0; c < GRID_COLS; c++) {
                const block = document.createElement('div');
                block.className = 'block-square block-off';
                gameGrid.appendChild(block);
                blockGridElements[r][c] = block;
            }
        }
    }

    function start() {
        gameActive = true;
        buildGameUI();
        logicalGrid = [];
        for (let r = 0; r < GRID_ROWS; r++) logicalGrid[r] = Array(GRID_COLS).fill(0);
        currentRow = 0; currentLevel = 1; currentBlockSize = 4; currentBlockX = 0; isMovingRight = true; gameSpeed = 260; 
        updateLevelHeader();
        setupNewRow();
    }
    
    function stop() {
        gameActive = false;
        if (gameLoopTimer) clearInterval(gameLoopTimer);
    }

    function updateLevelHeader() {
        const el = document.getElementById('headerLevel');
        if(el) el.innerText = `Nivel ${currentLevel}`;
    }

    function setupNewRow() {
        if (currentRow >= GRID_ROWS) {
            handleVictory();
            return;
        }
        currentBlockX = 0; isMovingRight = true;
        if (currentRow === 3) currentBlockSize = 3;
        if (currentRow === 7) currentBlockSize = 2;
        if (currentRow === 11) currentBlockSize = 1;
        gameSpeed = Math.max(260 - (currentRow * 13), 60);
        startBlockMovement();
    }

    function startBlockMovement() {
        if (gameLoopTimer) clearInterval(gameLoopTimer);
        gameLoopTimer = setInterval(() => {
            clearRowUI(currentRow);
            if (isMovingRight) {
                currentBlockX++;
                if (currentBlockX + currentBlockSize > GRID_COLS) {
                    currentBlockX = GRID_COLS - currentBlockSize - 1;
                    isMovingRight = false;
                }
            } else {
                currentBlockX--;
                if (currentBlockX < 0) {
                    currentBlockX = 1;
                    isMovingRight = true;
                }
            }
            drawActiveBlock();
            if(audio) audio.playTone(380, 0.01, 'triangle', 0.03);
        }, gameSpeed);
    }

    function clearRowUI(row) {
        for (let c = 0; c < GRID_COLS; c++) updateBlockStateUI(row, c, 0);
    }

    function drawActiveBlock() {
        for (let i = 0; i < currentBlockSize; i++) {
            const col = currentBlockX + i;
            if (col >= 0 && col < GRID_COLS) updateBlockStateUI(currentRow, col, 1);
        }
    }

    function updateBlockStateUI(row, col, state) {
        const block = blockGridElements[row]?.[col];
        if (!block) return;
        block.className = state === 1 ? 'block-square block-on' : 'block-square block-off';
    }

    function handleStackAction() {
        if (!gameActive) return;
        clearInterval(gameLoopTimer);
        if (currentRow === 0) {
            for (let i = 0; i < currentBlockSize; i++) logicalGrid[currentRow][currentBlockX + i] = 1;
            if(audio) audio.playHit(currentLevel);
            currentRow++; currentLevel++; updateLevelHeader(); setupNewRow();
            return;
        }
        const prevRow = currentRow - 1;
        let alignedBlocks = 0, currentLineResults = Array(GRID_COLS).fill(0);
        for (let i = 0; i < currentBlockSize; i++) {
            const col = currentBlockX + i;
            if (logicalGrid[prevRow][col] === 1) {
                currentLineResults[col] = 1; alignedBlocks++;
            }
        }
        for (let c = 0; c < GRID_COLS; c++) {
            updateBlockStateUI(currentRow, c, currentLineResults[c]);
            logicalGrid[currentRow][c] = currentLineResults[c];
        }
        if (alignedBlocks === 0) {
            triggerGameOver();
        } else {
            currentBlockSize = alignedBlocks;
            if(audio) audio.playHit(currentLevel);
            currentRow++; currentLevel++; updateLevelHeader(); setupNewRow();
        }
    }

    function triggerGameOver() {
        gameActive = false;
        if (gameLoopTimer) clearInterval(gameLoopTimer);
        if(audio) audio.playMiss();
        let blinks = 0;
        const blink = setInterval(() => {
            const state = blinks % 2 === 0;
            for (let c = 0; c < GRID_COLS; c++) updateBlockStateUI(currentRow, c, state ? 1 : 0);
            blinks++;
            if (blinks > 6) {
                clearInterval(blink);
                showOverlayScreen(false);
            }
        }, 100);
    }

    function handleVictory() {
        gameActive = false;
        if (gameLoopTimer) clearInterval(gameLoopTimer);
        let r = 0;
        const winAnim = setInterval(() => {
            if (r >= GRID_ROWS) {
                clearInterval(winAnim);
                if (window.playWinSound) window.playWinSound();
                showOverlayScreen(true);
                return;
            }
            for (let c = 0; c < GRID_COLS; c++) updateBlockStateUI(r, c, 1);
            if(audio) audio.playTone(200 + (r * 45), 0.04, 'triangle', 0.1);
            r++;
        }, 45);
    }

    function showOverlayScreen(isWin) {
        document.getElementById('gameOverlay').classList.remove('hidden');
        if (isWin) {
            document.getElementById('overlayTitle').innerText = "¡GANASTE!";
            document.getElementById('overlayMessage').innerText = "¡Has dominado la torre!";
        } else {
            document.getElementById('overlayTitle').innerText = "¡GAME OVER!";
            document.getElementById('overlayMessage').innerText = `Llegaste al nivel ${currentLevel}.`;
        }
    }

    return { init, start, stop };
})();
