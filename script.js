// ELEMENTOS DO HTML
const startButton = document.getElementById("startButton");
const menu = document.getElementById("menu");
const game = document.getElementById("game");
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const lapElement = document.getElementById("lap");
const timerElement = document.getElementById("timer");

// CONFIGURAÇÕES
let gameStarted = false;
let score = 0;
let laps = 0;
let timeLeft = 160;
let lastTime = 0;
let collisionCooldown = 0;

const keys = {};

const kart = {
    x: 380,
    y: 120,
    angle: 0,
    speed: 0,
    maxSpeed: 5,
    acceleration: 0.15,
    friction: 0.98,
    rotationSpeed: 0.045
};

// CRIAR HUD
function createHUD() {
    const hud = document.createElement("div");

    hud.style.display = "flex";
    hud.style.justifyContent = "space-around";
    hud.style.alignItems = "center";
    hud.style.flexWrap = "wrap";
    hud.style.gap = "15px";
    hud.style.padding = "12px";
    hud.style.margin = "10px 0";
    hud.style.background = "#eeeeee";
    hud.style.borderRadius = "8px";
    hud.style.fontFamily = "Arial, sans-serif";

    game.insertBefore(hud, canvas);

    function createCounter(label, id) {
        const box = document.createElement("div");
        box.style.textAlign = "center";
        box.style.minWidth = "100px";

        const title = document.createElement("div");
        title.textContent = label;
        title.style.fontSize = "13px";
        title.style.color = "#555";

        const number = document.createElement("div");
        number.id = id;
        number.textContent = "0";
        number.style.fontSize = "26px";
        number.style.fontWeight = "bold";
        number.style.color = "#222";
        number.style.transition = "color 0.2s";

        box.appendChild(title);
        box.appendChild(number);
        hud.appendChild(box);

        return number;
    }

    return {
        score: createCounter("PONTUAÇÃO", "scoreHUD"),
        timer: createCounter("TEMPO", "timerHUD"),
        laps: createCounter("VOLTAS", "lapsHUD")
    };
}

const hud = createHUD();

// ANIMAÇÃO DOS NÚMEROS
function animateNumber(element, newValue, color = "#222") {
    if (!element) return;

    element.textContent = newValue;
    element.style.color = color;

    element.animate(
        [
            { transform: "translateY(12px)", opacity: 0 },
            { transform: "translateY(-3px)", opacity: 1, offset: 0.7 },
            { transform: "translateY(0)", opacity: 1 }
        ],
        {
            duration: 350,
            easing: "ease-out"
        }
    );
}

// FORMATAR TEMPO
function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return (
        String(minutes).padStart(2, "0") +
        ":" +
        String(remainingSeconds).padStart(2, "0")
    );
}

// CONTROLES
window.addEventListener("keydown", (event) => {
    if (event.key.startsWith("Arrow")) {
        event.preventDefault();
    }

    keys[event.key] = true;
});

window.addEventListener("keyup", (event) => {
    keys[event.key] = false;
});

// INICIAR JOGO
startButton.addEventListener("click", () => {
    if (gameStarted) return;

    gameStarted = true;

    score = 0;
    laps = 0;
    timeLeft = 160;
    collisionCooldown = 0;

    kart.x = 380;
    kart.y = 120;
    kart.angle = 0;
    kart.speed = 0;

    menu.style.display = "none";
    game.style.display = "block";

    updateHUD(true);

    lastTime = performance.now();
    gameLoop(lastTime);
});

// CRIAR PISTA
function createTrack() {
    const track = new Path2D();

    track.moveTo(100, 120);
    track.lineTo(650, 120);

    track.lineTo(690, 145);
    track.lineTo(650, 185);
    track.lineTo(610, 175);
    track.lineTo(650, 220);
    track.lineTo(690, 220);

    track.lineTo(690, 350);

    track.bezierCurveTo(690, 430, 640, 460, 570, 460);

    track.lineTo(220, 460);

    track.bezierCurveTo(140, 460, 100, 420, 100, 350);

    track.lineTo(100, 300);
    track.lineTo(170, 300);
    track.lineTo(200, 330);
    track.lineTo(230, 290);
    track.lineTo(260, 320);
    track.lineTo(290, 280);

    track.lineTo(260, 240);
    track.lineTo(150, 240);

    track.bezierCurveTo(80, 240, 60, 170, 100, 120);

    return track;
}

const track = createTrack();

// DESENHAR PISTA
function drawTrack() {
    ctx.fillStyle = "#398c35";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "#222222";
    ctx.lineWidth = 145;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke(track);

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 135;
    ctx.setLineDash([20, 20]);
    ctx.stroke(track);

    ctx.strokeStyle = "#555555";
    ctx.lineWidth = 115;
    ctx.setLineDash([]);
    ctx.stroke(track);

    ctx.strokeStyle = "#eeeeee";
    ctx.lineWidth = 3;
    ctx.setLineDash([18, 18]);
    ctx.stroke(track);

    ctx.setLineDash([]);

    // LINHA DE LARGADA
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(350, 60, 12, 120);

    for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#000000" : "#ffffff";
        ctx.fillRect(350, 60 + i * 15, 12, 15);
    }
}

// VERIFICAR SE ESTÁ NA PISTA
function isOnTrack(x, y) {
    if (
        x < 0 ||
        x >= canvas.width ||
        y < 0 ||
        y >= canvas.height
    ) {
        return false;
    }

    // LINHA DE LARGADA
    if (
        x >= 340 &&
        x <= 372 &&
        y >= 55 &&
        y <= 185
    ) {
        return true;
    }

    const pixel = ctx.getImageData(
        Math.floor(x),
        Math.floor(y),
        1,
        1
    ).data;

    const r = pixel[0];
    const g = pixel[1];
    const b = pixel[2];

    const isGray =
        Math.abs(r - g) < 10 &&
        Math.abs(g - b) < 10;

    const isWhite =
        r > 200 &&
        g > 200 &&
        b > 200;

    return (isGray && r >= 50) || isWhite;
}

// COLISÕES
function checkCollision(previousX, previousY) {
    const points = [
        [kart.x, kart.y],
        [kart.x + 10, kart.y],
        [kart.x - 10, kart.y],
        [kart.x, kart.y + 10],
        [kart.x, kart.y - 10]
    ];

    const collision = points.some(
        ([x, y]) => !isOnTrack(x, y)
    );

    if (collision) {
        kart.x = previousX;
        kart.y = previousY;
        kart.speed = 0;

        if (collisionCooldown <= 0) {
            score = Math.max(0, score - 5);
            collisionCooldown = 1;
            updateHUD();
        }
    }
}

// ATUALIZAR KART
function updateKart(deltaTime) {
    const previousX = kart.x;
    const previousY = kart.y;

    if (collisionCooldown > 0) {
        collisionCooldown -= deltaTime;
    }

    if (keys["ArrowUp"]) {
        kart.speed += kart.acceleration;
    }

    if (keys["ArrowDown"]) {
        kart.speed -= kart.acceleration;
    }

    kart.speed *= Math.pow(kart.friction, deltaTime * 60);

    kart.speed = Math.max(
        -2,
        Math.min(kart.maxSpeed, kart.speed)
    );

    if (Math.abs(kart.speed) > 0.1) {
        const direction = kart.speed > 0 ? 1 : -1;

        if (keys["ArrowLeft"]) {
            kart.angle -= kart.rotationSpeed * direction;
        }

        if (keys["ArrowRight"]) {
            kart.angle += kart.rotationSpeed * direction;
        }
    }

    kart.x += Math.cos(kart.angle) * kart.speed * deltaTime * 60;
    kart.y += Math.sin(kart.angle) * kart.speed * deltaTime * 60;

    checkCollision(previousX, previousY);
}

// CONTAR VOLTAS
function checkLap(previousX) {
    if (
        previousX < 350 &&
        kart.x >= 350 &&
        kart.y >= 60 &&
        kart.y <= 180 &&
        kart.speed > 0
    ) {
        laps++;
        score += 100;

        updateHUD();
    }
}

// DESENHAR KART
function drawKart(x, y) {
    ctx.save();

    ctx.translate(x, y);
    ctx.rotate(kart.angle + Math.PI / 2);

    // RODAS
    ctx.fillStyle = "#111111";

    ctx.fillRect(-19, -24, 9, 20);
    ctx.fillRect(10, -24, 9, 20);
    ctx.fillRect(-19, 8, 9, 20);
    ctx.fillRect(10, 8, 9, 20);

    // CARROCERIA
    ctx.fillStyle = "#e32636";
    ctx.beginPath();
    ctx.roundRect(-13, -30, 26, 62, 8);
    ctx.fill();

    // PARTE FRONTAL
    ctx.fillStyle = "#ffcc00";
    ctx.fillRect(-8, -25, 16, 7);

    // BANCO
    ctx.fillStyle = "#222222";
    ctx.fillRect(-9, -5, 18, 16);

    // VOLANTE
    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -13, 7, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
}

// ATUALIZAR HUD
function updateHUD(force = false) {
    const scoreValue = String(score);
    const timerValue = formatTime(Math.ceil(timeLeft));
    const lapsValue = String(laps);

    if (force || hud.score.textContent !== scoreValue) {
        animateNumber(hud.score, scoreValue, "#e32636");
    }

    if (force || hud.timer.textContent !== timerValue) {
        animateNumber(hud.timer, timerValue, "#222");
    }

    if (force || hud.laps.textContent !== lapsValue) {
        animateNumber(hud.laps, lapsValue, "#238b45");
    }

    if (timerElement) {
        timerElement.textContent = "Tempo: " + timerValue;
    }

    if (lapElement) {
        lapElement.textContent = "Voltas: " + lapsValue;
    }
}

// FIM DE JOGO
function finishGame() {
    gameStarted = false;

    drawTrack();
    drawKart(kart.x, kart.y);

    ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";

    ctx.font = "bold 42px Arial";
    ctx.fillText("FIM DE JOGO!", canvas.width / 2, 240);

    ctx.font = "24px Arial";
    ctx.fillText("Pontuação: " + score, canvas.width / 2, 300);
    ctx.fillText("Voltas: " + laps, canvas.width / 2, 340);

    ctx.font = "18px Arial";
    ctx.fillText(
        "Atualize a página para jogar novamente.",
        canvas.width / 2,
        400
    );
}

// LOOP DO JOGO
function gameLoop(currentTime) {
    if (!gameStarted) return;

    const deltaTime = Math.min(
        (currentTime - lastTime) / 1000,
        0.05
    );

    lastTime = currentTime;

    // CONTAGEM REGRESSIVA
    timeLeft -= deltaTime;

    if (timeLeft <= 0) {
        timeLeft = 0;
        updateHUD();
        finishGame();
        return;
    }

    drawTrack();

    const previousX = kart.x;

    updateKart(deltaTime);
    checkLap(previousX);

    drawKart(kart.x, kart.y);
    updateHUD();

    requestAnimationFrame(gameLoop);
}