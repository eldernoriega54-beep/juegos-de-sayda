const Simon = (() => {
    let sequence = [];
    let playerSequence = [];
    let level = 0;
    let strictMode = false;
    let audioCtx;
    
    // Frequencies for buttons (Green, Red, Yellow, Blue)
    const FREQ = [329.6, 261.6, 392, 440];
    const COLORS = ['green', 'red', 'yellow', 'blue'];
    
    let isPlaying = false;
    let awaitPlayer = false;

    function initAudio() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    function playTone(index, duration = 500) {
        initAudio();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'square';
        osc.frequency.value = FREQ[index];
        
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration/1000);
        
        osc.start();
        osc.stop(audioCtx.currentTime + duration/1000);
    }

    function playError() {
        initAudio();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, audioCtx.currentTime);
        osc.frequency.linearRampToValueAtTime(100, audioCtx.currentTime + 0.5);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
        gain.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.5);
    }

    function lightUp(index, duration = 500) {
        const btn = document.getElementById(`simon-btn-${COLORS[index]}`);
        btn.classList.add('active');
        playTone(index, duration);
        setTimeout(() => {
            btn.classList.remove('active');
        }, duration - 100);
    }

    function nextTurn() {
        level++;
        playerSequence = [];
        document.getElementById('simonLevel').innerText = `Nivel: ${level}`;
        sequence.push(Math.floor(Math.random() * 4));
        playSequence();
    }

    function playSequence() {
        awaitPlayer = false;
        let delay = level > 10 ? 400 : (level > 5 ? 600 : 800);
        
        sequence.forEach((colorIdx, i) => {
            setTimeout(() => {
                lightUp(colorIdx, delay);
            }, (i + 1) * delay);
        });

        setTimeout(() => {
            awaitPlayer = true;
        }, sequence.length * delay + delay);
    }

    function handleInput(index) {
        if (!isPlaying || !awaitPlayer) return;
        
        lightUp(index, 300);
        playerSequence.push(index);
        
        // Check input
        const currentMove = playerSequence.length - 1;
        if (playerSequence[currentMove] !== sequence[currentMove]) {
            // Wrong move
            awaitPlayer = false;
            playError();
            document.getElementById('simonLevel').innerText = "¡ERROR!";
            
            setTimeout(() => {
                if (strictMode) {
                    start();
                } else {
                    document.getElementById('simonLevel').innerText = `Nivel: ${level}`;
                    playSequence(); // Replay same sequence
                }
            }, 1500);
            return;
        }
        
        if (playerSequence.length === sequence.length) {
            awaitPlayer = false;
            if (window.playWinSound) window.playWinSound();
            setTimeout(() => {
                nextTurn();
            }, 1000);
        }
    }

    function start() {
        sequence = [];
        level = 0;
        isPlaying = true;
        nextTurn();
    }
    
    function stop() {
        isPlaying = false;
        sequence = [];
    }

    function bindEvents() {
        COLORS.forEach((color, i) => {
            document.getElementById(`simon-btn-${color}`).addEventListener('click', () => {
                handleInput(i);
            });
        });
    }

    return { start, stop, bindEvents };
})();
