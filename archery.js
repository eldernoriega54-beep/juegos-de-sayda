// --- ARCHERY MINIGAME ---
let archeryActive = false;
let archeryCanvas;
let archeryCtx;
let archeryAFR;

let arrowsLeft = 7;
let archeryLevel = 1;
let boxesHit = 0;
let boxesToWin = 5;

let cw, ch;
let bow = { cx: 100, cy: 250, dragX: 100, dragY: 250, isDragging: false, maxPull: 100 };
let arrow = { active: false, x: 0, y: 0, vx: 0, vy: 0, angle: 0, width: 40, height: 4 };
let gravity = 0.4;
let boxes = [];
let particles = [];
let lastTime = 0;
let reloading = false;

const goodMessages = [
    "¡ÉPICO!", "¡HEADSHOT!", "¡COMBO!", "¡IMPRESIONANTE!", "¡PERFECTO!", 
    "¡IMPARABLE!", "¡NIVEL DIOS!", "¡RACHA!", "¡DOMINANDO!", "¡LEYENDA!"
];

function synthesizeBowStretch(pitch) {
    if (typeof audioCtx === 'undefined') return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(100 + pitch, audioCtx.currentTime);
    osc.frequency.linearRampToValueAtTime(150 + pitch, audioCtx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.1);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.1);
}

function synthesizeBowShoot() {
    if (typeof audioCtx === 'undefined') return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(800, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.2);
    gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.2);
}

function synthesizeExplosion() {
    if (typeof audioCtx === 'undefined') return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(150, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(20, audioCtx.currentTime + 0.4);
    gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.4);
}

function synthesizeHit() {
    if (typeof audioCtx === 'undefined') return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, audioCtx.currentTime);
    osc.frequency.linearRampToValueAtTime(800, audioCtx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.1);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.1);
}

function synthesizeSlime() {
    if (typeof audioCtx === 'undefined') return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(100, audioCtx.currentTime);
    osc.frequency.linearRampToValueAtTime(50, audioCtx.currentTime + 0.3);
    gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.3);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.3);
}

let archeryMode = 'security';

function startArcheryGame(mode = 'security') {
    if (typeof initAudio === 'function') initAudio();
    document.getElementById('game-overlay').classList.add('active');
    document.getElementById('simon-board').style.display = 'none';
    document.getElementById('archery-container').style.display = 'block';
    
    archeryMode = mode;
    
    if (mode === 'arcade') {
        document.getElementById('game-title').innerHTML = '<svg class="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path></svg> MODO ARCADE: ARQUERÍA';
        document.getElementById('game-title').className = "text-4xl font-bold tech-font text-yellow-400 mb-4 flex items-center justify-center gap-3";
        document.getElementById('game-subtitle').innerText = "Dificultad Progresiva Infinita";
        document.getElementById('game-desc').innerText = "Tira de la cuerda hacia atrás para ajustar fuerza y ángulo. Acierta a las cajas de valores. Sobrevive lo más que puedas.";
    } else {
        document.getElementById('game-title').innerHTML = '<svg class="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path></svg> PROTOCOLO DE IGUALDAD';
        document.getElementById('game-title').className = "text-4xl font-bold tech-font text-cyan-400 mb-4 flex items-center justify-center gap-3";
        document.getElementById('game-subtitle').innerText = "Motor de Físicas - Conexión de Valores";
        document.getElementById('game-desc').innerText = "Tira de la cuerda hacia atrás para ajustar fuerza y ángulo. Acierta a las cajas de valores.";
    }
    
    document.getElementById('game-status').innerText = "CARGANDO ARCO...";
    
    archeryCanvas = document.getElementById('archery-board');
    archeryCtx = archeryCanvas.getContext('2d');
    
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    
    
    // Configuración inicial según modo
    if (archeryMode === 'arcade') {
        let savedLevel = localStorage.getItem('archeryArcadeLevel');
        archeryLevel = savedLevel ? parseInt(savedLevel) : 1;
    } else {
        archeryLevel = 1; // En security siempre empieza en 1
    }
    
    startLevel();
    
    archeryActive = true;
    
    setupArcheryInput();
    
    lastTime = performance.now();
    archeryAFR = requestAnimationFrame(archeryLoop);
}

function startLevel() {
    boxesHit = 0;
    boxes = [];
    particles = [];
    arrow.active = false;
    reloading = false;
    
    if (archeryMode === 'arcade') {
        arrowsLeft = 7 + Math.floor(archeryLevel / 2);
        boxesToWin = 5 + Math.floor(archeryLevel / 2);
    } else {
        arrowsLeft = 7;
        boxesToWin = 5;
    }
    
    updateAmmoUI();
    document.getElementById('archery-messages').innerHTML = '';
    document.getElementById('game-status').innerText = "NIVEL " + archeryLevel;
    document.getElementById('game-status').classList.remove('success', 'error');
}

function stopArcheryGame() {
    archeryActive = false;
    cancelAnimationFrame(archeryAFR);
    window.removeEventListener('resize', resizeCanvas);
    document.getElementById('archery-container').style.display = 'none';
    document.getElementById('simon-board').style.display = 'flex';
}

function resizeCanvas() {
    if (!archeryCanvas) return;
    cw = archeryCanvas.parentElement.clientWidth;
    ch = archeryCanvas.parentElement.clientHeight;
    archeryCanvas.width = cw;
    archeryCanvas.height = ch;
    bow.cy = ch / 2;
    if(!bow.isDragging && !arrow.active) {
        bow.dragX = bow.cx;
        bow.dragY = bow.cy;
    }
}

function updateAmmoUI() {
    document.getElementById('ammo-count').innerText = arrowsLeft;
}

function setupArcheryInput() {
    // Evitar múltiples eventos si se llama varias veces
    archeryCanvas.onmousedown = handleDragStart;
    archeryCanvas.onmousemove = handleDragMove;
    window.onmouseup = handleDragEnd; // window para no perder el drag fuera del canvas
    
    archeryCanvas.ontouchstart = (e) => { e.preventDefault(); handleDragStart(e.touches[0]); };
    archeryCanvas.ontouchmove = (e) => { e.preventDefault(); handleDragMove(e.touches[0]); };
    window.ontouchend = handleDragEnd;
}

function getMousePos(e) {
    const rect = archeryCanvas.getBoundingClientRect();
    return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
    };
}

let lastStretchTime = 0;

function handleDragStart(e) {
    if (!archeryActive || arrow.active || arrowsLeft <= 0 || reloading) return;
    bow.isDragging = true;
    handleDragMove(e);
}

function handleDragMove(e) {
    if (!bow.isDragging) return;
    const pos = getMousePos(e);
    
    // Limitar la distancia máxima de arrastre
    let dx = pos.x - bow.cx;
    let dy = pos.y - bow.cy;
    let dist = Math.sqrt(dx*dx + dy*dy);
    
    if (dist > bow.maxPull) {
        dx = (dx / dist) * bow.maxPull;
        dy = (dy / dist) * bow.maxPull;
    }
    
    // Solo permitir jalar hacia atrás (izquierda del arco)
    if (dx > 0) dx = 0;
    
    bow.dragX = bow.cx + dx;
    bow.dragY = bow.cy + dy;
    
    // Sonido de estirar
    if (performance.now() - lastStretchTime > 100) {
        synthesizeBowStretch(dist);
        lastStretchTime = performance.now();
    }
}

function handleDragEnd(e) {
    if (!bow.isDragging) return;
    bow.isDragging = false;
    
    let dx = bow.cx - bow.dragX;
    let dy = bow.cy - bow.dragY;
    
    // Si jaló lo suficiente, disparar
    if (dx > 10) {
        shootArrow(dx, dy);
    } else {
        // Regresar cuerda
        bow.dragX = bow.cx;
        bow.dragY = bow.cy;
    }
}

function shootArrow(dx, dy) {
    synthesizeBowShoot();
    arrow.active = true;
    arrow.x = bow.cx;
    arrow.y = bow.cy;
    // Multiplicador de fuerza
    let force = 0.25;
    arrow.vx = dx * force;
    arrow.vy = dy * force;
    
    bow.dragX = bow.cx;
    bow.dragY = bow.cy;
}

function archeryLoop(timestamp) {
    if (!archeryActive) return;
    
    const dt = (timestamp - lastTime) / 1000;
    lastTime = timestamp;
    
    updatePhysics();
    drawScene();
    
    if (Math.random() < 0.01 + (archeryLevel * 0.005)) {
        spawnBox();
    }
    
    archeryAFR = requestAnimationFrame(archeryLoop);
}

function updatePhysics() {
    if (arrow.active) {
        arrow.vy += gravity;
        arrow.x += arrow.vx;
        arrow.y += arrow.vy;
        arrow.angle = Math.atan2(arrow.vy, arrow.vx);
        
        // Colisiones con cajas
        let hit = false;
        for (let i = boxes.length - 1; i >= 0; i--) {
            let b = boxes[i];
            if (arrow.x > b.x && arrow.x < b.x + b.size &&
                arrow.y > b.y && arrow.y < b.y + b.size) {
                
                hit = true;
                handleHit(b, i);
                break;
            }
        }
        
        // Fuera de pantalla
        if (arrow.x > cw || arrow.y > ch || arrow.y < -100) {
            arrow.active = false;
            arrowsLeft--;
            updateAmmoUI();
            checkGameOver();
            startReload();
        }
    }
    
    // Actualizar cajas
    for (let i = boxes.length - 1; i >= 0; i--) {
        let b = boxes[i];
        b.y += b.vy;
        
        // Rebotar en techo y suelo (con márgenes)
        if (b.y < 0) { b.y = 0; b.vy *= -1; }
        if (b.y + b.size > ch) { b.y = ch - b.size; b.vy *= -1; }
        
        // Desaparecer si salen de la pantalla por izquierda
        if (b.x < 0) {
            boxes.splice(i, 1);
        }
    }
    
    // Actualizar partículas
    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.02;
        if (p.life <= 0) particles.splice(i, 1);
    }
}

function spawnBox() {
    if (boxes.length > 5) return;
    
    let type = "normal";
    
    // Reglas de aparición según nivel en modo arcade (o siempre todo en security)
    if (archeryMode === 'arcade') {
        let r = Math.random();
        if (archeryLevel >= 18) {
            // Nivel 18+: Normal, Slime, TNT
            if (r < 0.2) type = "tnt";
            else if (r < 0.4) type = "slime";
        } else if (archeryLevel >= 10) {
            // Nivel 10-17: Normal, Slime
            if (r < 0.2) type = "slime";
        }
        // Nivel 1-9: solo normal
    } else {
        // En security mode siempre pueden salir para mostrar mecánicas rápido
        let r = Math.random();
        if (r < 0.2) type = "tnt";
        else if (r < 0.4) type = "slime";
    }
    
    let size = type === "slime" ? 40 : 50;
    
    // Aparecen desde el suelo en la parte derecha
    let bx = cw - 100 - Math.random() * 200;
    let by = ch - size;
    
    // Velocidad depende del nivel
    let speed = 2 + (archeryLevel * 0.5);
    let vy = -speed; // Subiendo
    
    boxes.push({ x: bx, y: by, vy: vy, type: type, size: size, id: Math.random() });
}

function handleHit(box, index) {
    if (box.type === "slime") {
        synthesizeSlime();
        arrow.active = false;
        arrow.x = -100; // Ocultar
        showFloatingMessage("¡Bloqueado por un Prejuicio!", box.x, box.y, "#ff00ff");
        arrowsLeft--;
        updateAmmoUI();
        checkGameOver();
        startReload();
    } else if (box.type === "tnt") {
        synthesizeExplosion();
        arrow.active = false; // La flecha no se pierde si le da a la TNT, pero detiene su vuelo
        createExplosion(box.x + box.size/2, box.y + box.size/2, 100);
        showFloatingMessage("¡SÚPER IMPACTO DE TOLERANCIA!", box.x - 50, box.y, "#ff3333");
        
        // Destruir cajas cercanas
        boxes.splice(index, 1);
        for (let i = boxes.length - 1; i >= 0; i--) {
            let b = boxes[i];
            let dist = Math.hypot(b.x - box.x, b.y - box.y);
            if (dist < 150) {
                boxes.splice(i, 1);
                createExplosion(b.x + b.size/2, b.y + b.size/2, 30);
                if (b.type === "normal") processGoodHit();
            }
        }
        startReload();
    } else {
        // Normal
        synthesizeHit();
        arrow.active = false;
        boxes.splice(index, 1);
        let msg = goodMessages[Math.floor(Math.random() * goodMessages.length)];
        showFloatingMessage("+" + msg, box.x, box.y, "#00ffcc");
        createExplosion(box.x + box.size/2, box.y + box.size/2, 20);
        processGoodHit();
        startReload();
    }
}

function startReload() {
    if (arrowsLeft <= 0) return;
    reloading = true;
    document.getElementById('ammo-count').innerText = "RECARGANDO...";
    setTimeout(() => {
        reloading = false;
        updateAmmoUI();
    }, 800); // 800ms reload delay
}

function processGoodHit() {
    boxesHit++;
    if (boxesHit >= boxesToWin) {
        // Nivel superado
        document.getElementById('game-status').innerText = "¡NIVEL " + archeryLevel + " COMPLETADO!";
        document.getElementById('game-status').classList.add('success');
        
        if (archeryMode === 'security' && archeryLevel >= 1) { // Fácil: gana en nivel 1
            gameWinArchery();
        } else if (archeryMode === 'arcade') {
            archeryLevel++;
            localStorage.setItem('archeryArcadeLevel', archeryLevel);
            
            // Pausar y pasar al siguiente nivel
            archeryActive = false;
            setTimeout(() => {
                startLevel();
                archeryActive = true;
                lastTime = performance.now();
                archeryAFR = requestAnimationFrame(archeryLoop);
            }, 2500);
        }
    }
}

function checkGameOver() {
    if (arrowsLeft <= 0) {
        if (archeryMode === 'arcade') {
             document.getElementById('game-status').innerText = "¡FIN DEL JUEGO! LLEGASTE AL NIVEL " + archeryLevel;
        } else {
             document.getElementById('game-status').innerText = "SIN FLECHAS. ACCESO DENEGADO.";
        }
        document.getElementById('game-status').classList.add('error');
        synthesizeExplosion();
        setTimeout(() => {
            stopArcheryGame();
        }, 3000);
    }
}

function gameWinArchery() {
    document.getElementById('game-status').innerText = "¡SISTEMA DESBLOQUEADO!";
    document.getElementById('game-status').classList.add('success');
    if (typeof playWinSound === 'function') playWinSound();
    
    setTimeout(() => {
        stopArcheryGame();
        document.getElementById('game-overlay').classList.remove('active');
        if (typeof showProtocolDetails === 'function') showProtocolDetails('igualdad');
    }, 1500);
}

function createExplosion(x, y, count) {
    for (let i = 0; i < count; i++) {
        particles.push({
            x: x, y: y,
            vx: (Math.random() - 0.5) * 10,
            vy: (Math.random() - 0.5) * 10,
            life: 1.0,
            color: Math.random() > 0.5 ? '#ffaa00' : '#ff3300'
        });
    }
}

function showFloatingMessage(text, x, y, color) {
    const container = document.getElementById('archery-messages');
    const el = document.createElement('div');
    el.innerText = text;
    el.className = 'tech-font font-bold';
    el.style.position = 'absolute';
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    el.style.color = color;
    el.style.fontSize = '24px';
    el.style.textShadow = '0 0 10px ' + color;
    el.style.transition = 'all 1.5s ease-out';
    el.style.pointerEvents = 'none';
    
    container.appendChild(el);
    
    // Forzar reflow
    void el.offsetWidth;
    
    el.style.top = (y - 100) + 'px';
    el.style.opacity = '0';
    
    setTimeout(() => {
        if (el.parentElement) el.remove();
    }, 1500);
}

function drawScene() {
    archeryCtx.clearRect(0, 0, cw, ch);
    
    // Draw trajectory dots if dragging
    if (bow.isDragging) {
        let dx = bow.cx - bow.dragX;
        let dy = bow.cy - bow.dragY;
        if (dx > 0) {
            let force = 0.25;
            let tvx = dx * force;
            let tvy = dy * force;
            let tx = bow.cx;
            let ty = bow.cy;
            
            archeryCtx.fillStyle = 'rgba(0, 242, 255, 0.5)';
            for (let i = 0; i < 30; i++) {
                tvy += gravity;
                tx += tvx;
                ty += tvy;
                if (i % 3 === 0) { // draw every 3rd step
                    archeryCtx.beginPath();
                    archeryCtx.arc(tx, ty, 3, 0, Math.PI * 2);
                    archeryCtx.fill();
                }
            }
        }
        
        // Power bar
        let power = Math.min(100, Math.sqrt(dx*dx + dy*dy));
        archeryCtx.fillStyle = '#111827';
        archeryCtx.fillRect(10, 10, 200, 20);
        archeryCtx.fillStyle = power > 80 ? '#ff3333' : '#00ffcc';
        archeryCtx.fillRect(10, 10, power * 2, 20);
        archeryCtx.strokeStyle = '#374151';
        archeryCtx.strokeRect(10, 10, 200, 20);
    }
    
    // Draw Bow (Wood style)
    archeryCtx.strokeStyle = '#8b5a2b';
    archeryCtx.lineWidth = 6;
    archeryCtx.beginPath();
    // Arc of the bow
    archeryCtx.arc(bow.cx, bow.cy, 60, -Math.PI/2 - 0.2, Math.PI/2 + 0.2);
    archeryCtx.stroke();
    
    // Draw String
    archeryCtx.strokeStyle = '#ffffff';
    archeryCtx.lineWidth = 1.5;
    archeryCtx.beginPath();
    archeryCtx.moveTo(bow.cx, bow.cy - 60);
    archeryCtx.lineTo(bow.dragX, bow.dragY);
    archeryCtx.lineTo(bow.cx, bow.cy + 60);
    archeryCtx.stroke();
    
    // Draw Arrow
    if (arrow.active || bow.isDragging) {
        archeryCtx.save();
        if (arrow.active) {
            archeryCtx.translate(arrow.x, arrow.y);
            archeryCtx.rotate(arrow.angle);
        } else {
            // Arrow on bow while dragging
            let ang = Math.atan2(bow.cy - bow.dragY, bow.cx - bow.dragX);
            archeryCtx.translate(bow.cx, bow.cy);
            archeryCtx.rotate(ang);
        }
        
        // Arrow shaft
        archeryCtx.fillStyle = '#d2b48c';
        archeryCtx.fillRect(-20, -2, 40, 4);
        
        // Arrow head
        archeryCtx.fillStyle = '#bbbbbb';
        archeryCtx.beginPath();
        archeryCtx.moveTo(20, -5);
        archeryCtx.lineTo(30, 0);
        archeryCtx.lineTo(20, 5);
        archeryCtx.fill();
        
        // Fletching (Plumas)
        archeryCtx.fillStyle = '#ff0000';
        archeryCtx.fillRect(-20, -5, 10, 3);
        archeryCtx.fillRect(-20, 2, 10, 3);
        
        archeryCtx.restore();
    }
    
    // Draw Boxes
    for (let b of boxes) {
        archeryCtx.save();
        archeryCtx.translate(b.x, b.y);
        
        if (b.type === "tnt") {
            archeryCtx.fillStyle = '#aa0000';
            archeryCtx.fillRect(0, 0, b.size, b.size);
            archeryCtx.strokeStyle = '#ff0000';
            archeryCtx.strokeRect(0, 0, b.size, b.size);
            archeryCtx.fillStyle = '#ffffff';
            archeryCtx.font = 'bold 20px sans-serif';
            archeryCtx.fillText("TNT", 5, b.size/2 + 7);
        } else if (b.type === "slime") {
            archeryCtx.fillStyle = '#00ff00';
            archeryCtx.beginPath();
            archeryCtx.arc(b.size/2, b.size/2, b.size/2, 0, Math.PI*2);
            archeryCtx.fill();
            // Slime eyes
            archeryCtx.fillStyle = '#000000';
            archeryCtx.fillRect(b.size/4, b.size/4, 5, 5);
            archeryCtx.fillRect(b.size - b.size/4 - 5, b.size/4, 5, 5);
        } else {
            // Normal Box
            archeryCtx.fillStyle = '#cd853f'; // Wood color
            archeryCtx.fillRect(0, 0, b.size, b.size);
            archeryCtx.strokeStyle = '#8b4513';
            archeryCtx.lineWidth = 2;
            archeryCtx.strokeRect(0, 0, b.size, b.size);
            // "X" cross pattern for wooden box
            archeryCtx.beginPath();
            archeryCtx.moveTo(0,0);
            archeryCtx.lineTo(b.size, b.size);
            archeryCtx.moveTo(b.size, 0);
            archeryCtx.lineTo(0, b.size);
            archeryCtx.stroke();
        }
        
        archeryCtx.restore();
    }
    
    // Draw Particles
    for (let p of particles) {
        archeryCtx.fillStyle = p.color;
        archeryCtx.globalAlpha = p.life;
        archeryCtx.beginPath();
        archeryCtx.arc(p.x, p.y, 3, 0, Math.PI*2);
        archeryCtx.fill();
    }
    archeryCtx.globalAlpha = 1.0;
}
