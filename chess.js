// Chess Glue Code
// Requires chess.js and chessboard.js to be loaded via CDN

const ChessGame = (() => {
    let board = null;
    let game = null;
    let difficulty = 'medio'; // basico, medio, alto_rendimiento
    let mode = 'bot'; // bot, friend

    let selectedSquare = null;

    function removeHighlights() {
        $('#chessBoard .square-55d63').removeClass('highlight-valid highlight-check');
    }

    function onDragStart(source, piece, position, orientation) {
        if (!game || game.game_over()) return false;
        if ((game.turn() === 'w' && piece.search(/^b/) !== -1) ||
            (game.turn() === 'b' && piece.search(/^w/) !== -1)) return false;
        if (mode === 'bot' && game.turn() === 'b') return false;
        
        removeHighlights();
        selectedSquare = null;
    }

    function onDrop(source, target) {
        removeHighlights();
        selectedSquare = null;
        if (!game) return 'snapback';
        let move = game.move({ from: source, to: target, promotion: 'q' });
        if (move === null) return 'snapback';
        updateStatus();
        if (mode === 'bot') window.setTimeout(makeBotMove, 300);
    }

    function onSnapEnd() {
        board.position(game.fen());
    }

    function updateStatus() {
        removeHighlights();
        if (!game) return;
        let status = '';
        let moveColor = game.turn() === 'w' ? 'Blanco' : 'Negro';

        if (game.in_checkmate()) {
            status = '¡Jaque mate! Gana ' + (game.turn() === 'w' ? 'Negro' : 'Blanco') + '.';
            if (window.playWinSound) window.playWinSound();
        } else if (game.in_draw() || game.in_stalemate() || game.insufficient_material()) {
            status = 'Juego terminado — ¡Empate!';
        } else {
            status = 'Turno de ' + moveColor;
            if (game.in_check()) {
                status += ' ⚠️ (jaque)';
            }
        }

        // Resaltar rey en jaque
        if (game.in_check() || game.in_checkmate()) {
            let boardState = game.board();
            for (let r = 0; r < 8; r++) {
                for (let c = 0; c < 8; c++) {
                    let p = boardState[r][c];
                    if (p && p.type === 'k' && p.color === game.turn()) {
                        let sq = 'abcdefgh'[c] + (8 - r);
                        $('#chessBoard .square-' + sq).addClass('highlight-check');
                    }
                }
            }
        }

        const el = document.getElementById('chessStatus');
        if (el) el.innerText = status;
    }

    // Minimax evaluation values
    const pieceValues = { 'p': 10, 'n': 30, 'b': 30, 'r': 50, 'q': 90, 'k': 900 };

    function evaluateBoard(gameObj) {
        let totalEvaluation = 0;
        const boardState = gameObj.board();
        for (let i = 0; i < 8; i++) {
            for (let j = 0; j < 8; j++) {
                if (boardState[i][j]) {
                    let val = pieceValues[boardState[i][j].type];
                    if (boardState[i][j].color === 'w') {
                        totalEvaluation -= val;
                    } else {
                        totalEvaluation += val;
                    }
                }
            }
        }
        return totalEvaluation;
    }

    function makeBotMove() {
        if (!game || game.game_over()) return;

        let moves = game.moves({ verbose: true });
        let bestMove = null;

        if (difficulty === 'basico') {
            // Random move
            bestMove = moves[Math.floor(Math.random() * moves.length)];
        } else if (difficulty === 'medio') {
            // Greedy: take best immediate piece, or random
            let bestValue = -9999;
            for (let i = 0; i < moves.length; i++) {
                game.move(moves[i].san);
                let boardValue = evaluateBoard(game);
                game.undo();
                if (boardValue > bestValue) {
                    bestValue = boardValue;
                    bestMove = moves[i];
                }
            }
            // If all equal, pick random
            if (!bestMove) bestMove = moves[Math.floor(Math.random() * moves.length)];
        } else if (difficulty === 'alto_rendimiento') {
            // Simple depth-2 search
            let bestValue = -9999;
            for (let i = 0; i < moves.length; i++) {
                game.move(moves[i].san);
                let oppMoves = game.moves();
                let minVal = 9999;
                for(let j = 0; j < oppMoves.length; j++){
                    game.move(oppMoves[j]);
                    let val = evaluateBoard(game);
                    game.undo();
                    if(val < minVal) minVal = val;
                }
                if (oppMoves.length === 0) minVal = evaluateBoard(game);
                game.undo();
                
                if (minVal > bestValue) {
                    bestValue = minVal;
                    bestMove = moves[i];
                }
            }
            if (!bestMove) bestMove = moves[Math.floor(Math.random() * moves.length)];
        }

        if (bestMove) {
            game.move(bestMove.san);
            board.position(game.fen());
            updateStatus();
        }
    }

    function start(selectedMode, selectedDifficulty) {
        mode = selectedMode || 'bot';
        difficulty = selectedDifficulty || 'medio';

        // Always create a fresh game object
        game = new Chess();

        if (!board) {
            const config = {
                draggable: true,
                position: 'start',
                onDragStart: onDragStart,
                onDrop: onDrop,
                onSnapEnd: onSnapEnd,
                pieceTheme: 'https://chessboardjs.com/img/chesspieces/wikipedia/{piece}.png'
            };
            board = Chessboard('chessBoard', config);
            
            // Integrar click to move y guías
            $('#chessBoard').on('click', '.square-55d63', function() {
                if (!game || game.game_over()) return;
                if (mode === 'bot' && game.turn() === 'b') return; // Bloquear en turno bot
                
                let square = $(this).attr('data-square');
                
                // Si había selección y es un click válido para mover
                if (selectedSquare) {
                    let move = game.move({ from: selectedSquare, to: square, promotion: 'q' });
                    if (move) {
                        board.position(game.fen());
                        removeHighlights();
                        selectedSquare = null;
                        updateStatus();
                        if (mode === 'bot') window.setTimeout(makeBotMove, 300);
                        return;
                    }
                }
                
                // Si no se movió, seleccionar/mostrar movimientos
                removeHighlights();
                updateStatus(); // Restaurar el highlight del rey en jaque
                
                let moves = game.moves({ square: square, verbose: true });
                if (moves.length === 0) {
                    selectedSquare = null;
                    return;
                }
                
                selectedSquare = square;
                $('#chessBoard .square-' + square).addClass('highlight-valid');
                for (let i = 0; i < moves.length; i++) {
                    $('#chessBoard .square-' + moves[i].to).addClass('highlight-valid');
                }
            });
            
        } else {
            board.start();
        }

        updateStatus();
        setTimeout(() => board.resize(), 150);
    }
    
    function setSettings(newMode, newDiff) {
        mode = newMode;
        difficulty = newDiff;
        start(mode, difficulty);
    }

    return { start, setSettings, getGame: () => game };
})();
