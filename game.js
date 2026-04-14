const WIDTH = 600;
const HEIGHT = 800;
const RECORD_KEY = "iguanaLoveCatcherBestScore";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const messagesWin = [
  "Andrea, cada corazón que atrapo me acerca más a ti 💕",
  "Un corazón más para ti, Andrea… porque uno nunca es suficiente ❤️",
  "Andrea, mira… lo atrapé pensando en ti 💖",
  "Cada punto es un latido que dice tu nombre, Andrea 💓",
  "Andrea, esta iguana solo caza corazones que te pertenecen 😏💘",
  "Otro corazón para Andrea… colección infinita 💕",
  "Andrea, esto ya parece amor… no solo un juego 💖",
  "Si ganar significa pensar en ti, Andrea… voy invencible ❤️‍🔥",
];

const messagesLose = [
  "Andrea… se me escapó, igual que tú 😔💔",
  "Perdí un corazón… y dolió como perderte, Andrea 💔",
  "Andrea, fallé… pero sigo intentando por ti 💕",
  "Ese corazón cayó… como yo caí por ti, Andrea 😢",
  "Andrea, incluso perdiendo… sigo pensando en ti 💘",
  "Se fue un corazón… pero no lo que siento por ti, Andrea 💔✨",
  "Andrea, esto duele más de lo que debería 😞",
  "Perdí uno… pero tú sigues siendo mi mayor puntuación, Andrea 💖",
];

const imagePaths = {
  background: "./fondo.png",
  iguana: "./iguana.png",
  heart: "./corazon.png",
};

const images = {};

const state = {
  started: false,
  points: 0,
  lives: 5,
  best: Number(localStorage.getItem(RECORD_KEY) || 0),
  iguana: { x: WIDTH / 2 - 60, y: HEIGHT - 90, w: 120, h: 70, speed: 7 },
  heart: { x: 0, y: -45, w: 45, h: 45, speed: 5, inc: 0.35 },
  captureFx: [],
  message: "",
  messageTimer: 0,
  paused: false,
  showMessagesPanel: false,
  messagesScroll: 0,
  over: false,
  zoom: 1,
};

const keys = {};

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`No se pudo cargar ${src}`));
    img.src = src;
  });
}

async function loadAssets() {
  const entries = Object.entries(imagePaths);
  const loaded = await Promise.all(entries.map(([, src]) => loadImage(src)));
  entries.forEach(([name], i) => {
    images[name] = loaded[i];
  });
}

function resetHeart() {
  state.heart.x = Math.floor(Math.random() * (WIDTH - state.heart.w));
  state.heart.y = -state.heart.h;
}

function collide(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function pickMessage(list) {
  state.message = list[Math.floor(Math.random() * list.length)];
  state.messageTimer = 180;
}

function wrapText(text, maxWidth, font = "24px Arial") {
  ctx.font = font;
  const words = text.split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    const candidate = `${line} ${word}`.trim();
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawRoundedRect(x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawHUD() {
  ctx.fillStyle = "#000";
  ctx.font = "bold 34px Arial";
  ctx.fillText(`Puntos: ${state.points}`, 10, 40);
  ctx.fillText(`Mejor: ${state.best}`, 10, 80);
  ctx.fillText(`Vel: ${state.heart.speed.toFixed(1)}`, 10, 120);
  ctx.fillText("Vidas:", 10, 160);

  const iconW = 26;
  const iconH = 26;
  let x = 105;
  for (let i = 0; i < state.lives; i += 1) {
    ctx.drawImage(images.heart, x, 136, iconW, iconH);
    x += iconW + 6;
  }
}

function drawCaptureEffects() {
  ctx.font = "26px Arial";
  for (let i = state.captureFx.length - 1; i >= 0; i -= 1) {
    const fx = state.captureFx[i];
    fx.y -= 1.2;
    fx.timer -= 1;
    ctx.fillStyle = "#ff66b6";
    ctx.fillText("+1 LOVE!", fx.x - 55, fx.y);
    if (fx.timer <= 0) state.captureFx.splice(i, 1);
  }
}

function drawMessageBubble() {
  if (state.messageTimer <= 0) return;
  state.messageTimer -= 1;

  const box = { x: 20, y: HEIGHT - 150, w: WIDTH - 40, h: 110 };
  drawRoundedRect(box.x, box.y, box.w, box.h, 18, "#ffebf5", "#ffaad2");

  const lines = wrapText(state.message, box.w - 24, "26px Arial").slice(0, 3);
  const lineHeight = 28;
  const total = lines.length * lineHeight;
  let y = box.y + (box.h - total) / 2 + 22;
  ctx.fillStyle = "#000";
  ctx.font = "26px Arial";
  for (const line of lines) {
    const tw = ctx.measureText(line).width;
    ctx.fillText(line, WIDTH / 2 - tw / 2, y);
    y += lineHeight;
  }
}

function drawMessagesPanel() {
  drawRoundedRect(20, 80, WIDTH - 40, HEIGHT - 160, 18, "#ffebf5", "#ffaad2");
  ctx.fillStyle = "#000";
  ctx.font = "bold 36px Arial";
  const title = "Todos los mensajes de amor";
  ctx.fillText(title, WIDTH / 2 - ctx.measureText(title).width / 2, 120);

  ctx.font = "24px Arial";
  const tip = "M cerrar | Flechas arriba/abajo para scroll";
  ctx.fillText(tip, WIDTH / 2 - ctx.measureText(tip).width / 2, 155);

  const all = [
    ...messagesWin.map((m) => `❤️ ${m}`),
    ...messagesLose.map((m) => `💔 ${m}`),
  ];
  const boxYStart = 180;
  const boxYEnd = HEIGHT - 95;
  const lineHeight = 30;
  const lines = [];
  all.forEach((m) => {
    lines.push(...wrapText(m, WIDTH - 70, "24px Arial"));
    lines.push("");
  });

  const visible = Math.max(1, Math.floor((boxYEnd - boxYStart) / lineHeight));
  const maxScroll = Math.max(0, lines.length - visible);
  state.messagesScroll = Math.max(0, Math.min(state.messagesScroll, maxScroll));
  const subset = lines.slice(state.messagesScroll, state.messagesScroll + visible);

  let y = boxYStart;
  ctx.font = "24px Arial";
  for (const line of subset) {
    if (line) ctx.fillText(line, 35, y);
    y += lineHeight;
  }
}

function drawPauseOverlay() {
  drawRoundedRect(20, HEIGHT / 2 - 60, WIDTH - 40, 120, 18, "#ffebf5", "#ffaad2");
  ctx.fillStyle = "#000";
  ctx.font = "bold 48px Arial";
  const pause = "PAUSA";
  ctx.fillText(pause, WIDTH / 2 - ctx.measureText(pause).width / 2, HEIGHT / 2 - 12);
  ctx.font = "24px Arial";
  const info = "P seguir | M mensajes | + / - zoom | F pantalla completa";
  ctx.fillText(info, WIDTH / 2 - ctx.measureText(info).width / 2, HEIGHT / 2 + 28);
}

function drawFinal() {
  ctx.drawImage(images.background, 0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = "#000";
  ctx.font = "bold 52px Arial";
  let text = "Juego terminado";
  ctx.fillText(text, WIDTH / 2 - ctx.measureText(text).width / 2, HEIGHT / 2 - 80);
  ctx.font = "bold 38px Arial";
  text = `Puntos: ${state.points}`;
  ctx.fillText(text, WIDTH / 2 - ctx.measureText(text).width / 2, HEIGHT / 2 - 20);
  text = `Mejor puntuación: ${state.best}`;
  ctx.fillText(text, WIDTH / 2 - ctx.measureText(text).width / 2, HEIGHT / 2 + 30);
  ctx.font = "24px Arial";
  text = "R reiniciar | M mensajes | + / - zoom";
  ctx.fillText(text, WIDTH / 2 - ctx.measureText(text).width / 2, HEIGHT / 2 + 80);
}

function drawStartScreen() {
  ctx.drawImage(images.background, 0, 0, WIDTH, HEIGHT);
  drawRoundedRect(35, HEIGHT / 2 - 170, WIDTH - 70, 290, 20, "#ffebf5e6", "#ffaad2");

  ctx.fillStyle = "#000";
  ctx.font = "bold 56px Arial";
  let text = "Iguana Love Catcher";
  ctx.fillText(text, WIDTH / 2 - ctx.measureText(text).width / 2, HEIGHT / 2 - 95);

  ctx.font = "28px Arial";
  text = "Atrapa corazones para Andrea";
  ctx.fillText(text, WIDTH / 2 - ctx.measureText(text).width / 2, HEIGHT / 2 - 45);

  ctx.font = "bold 34px Arial";
  text = "ENTER o ESPACIO para comenzar";
  ctx.fillText(text, WIDTH / 2 - ctx.measureText(text).width / 2, HEIGHT / 2 + 18);

  ctx.font = "23px Arial";
  text = "M ver mensajes | P pausa | F pantalla completa | + / - zoom";
  ctx.fillText(text, WIDTH / 2 - ctx.measureText(text).width / 2, HEIGHT / 2 + 62);
}

function updateZoom() {
  canvas.style.transform = `scale(${state.zoom})`;
  canvas.style.transformOrigin = "top center";
}

function gameStep() {
  if (!state.started) {
    drawStartScreen();
    if (state.showMessagesPanel) drawMessagesPanel();
    requestAnimationFrame(gameStep);
    return;
  }

  if (!state.over && !state.paused && !state.showMessagesPanel) {
    if (keys.ArrowLeft && state.iguana.x > 0) state.iguana.x -= state.iguana.speed;
    if (keys.ArrowRight && state.iguana.x < WIDTH - state.iguana.w)
      state.iguana.x += state.iguana.speed;
    if (keys.ArrowUp && state.iguana.y > 0) state.iguana.y -= state.iguana.speed;
    if (keys.ArrowDown && state.iguana.y < HEIGHT - state.iguana.h)
      state.iguana.y += state.iguana.speed;

    state.heart.y += state.heart.speed;

    if (collide(state.iguana, state.heart)) {
      state.points += 1;
      state.best = Math.max(state.best, state.points);
      state.captureFx.push({
        x: state.heart.x + state.heart.w / 2,
        y: state.heart.y + state.heart.h / 2,
        timer: 24,
      });
      pickMessage(messagesWin);
      resetHeart();
    }

    if (state.heart.y > HEIGHT) {
      state.lives -= 1;
      pickMessage(messagesLose);
      resetHeart();
      if (state.lives <= 0) {
        state.over = true;
        localStorage.setItem(RECORD_KEY, String(state.best));
      }
    }
  }

  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.drawImage(images.background, 0, 0, WIDTH, HEIGHT);
  ctx.drawImage(
    images.iguana,
    state.iguana.x,
    state.iguana.y,
    state.iguana.w,
    state.iguana.h
  );
  ctx.drawImage(images.heart, state.heart.x, state.heart.y, state.heart.w, state.heart.h);
  drawHUD();
  drawCaptureEffects();
  drawMessageBubble();

  if (state.showMessagesPanel) drawMessagesPanel();
  if (state.paused) drawPauseOverlay();
  if (state.over) drawFinal();

  requestAnimationFrame(gameStep);
}

function resetGame() {
  state.started = true;
  state.points = 0;
  state.lives = 5;
  state.heart.speed = 5;
  state.captureFx = [];
  state.message = "";
  state.messageTimer = 0;
  state.paused = false;
  state.showMessagesPanel = false;
  state.messagesScroll = 0;
  state.over = false;
  state.iguana.x = WIDTH / 2 - state.iguana.w / 2;
  state.iguana.y = HEIGHT - state.iguana.h - 20;
  resetHeart();
}

function handleKeyDown(e) {
  keys[e.key] = true;

  if (!state.started && (e.key === "Enter" || e.key === " ")) {
    resetGame();
    return;
  }

  // Evita doble toggle por autorepetición al mantener una tecla presionada.
  if (e.repeat && ["p", "P", "m", "M", "f", "F", "r", "R"].includes(e.key)) {
    return;
  }

  if (e.key === "p" || e.key === "P") state.paused = !state.paused;
  if (e.key === "m" || e.key === "M") state.showMessagesPanel = !state.showMessagesPanel;
  if (e.key === "r" || e.key === "R") {
    if (state.over) resetGame();
  }
  if (e.key === "f" || e.key === "F") {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }
  if (e.key === "+" || e.key === "=") {
    state.zoom = Math.min(1.8, state.zoom + 0.1);
    updateZoom();
  }
  if (e.key === "-" || e.key === "_") {
    state.zoom = Math.max(0.8, state.zoom - 0.1);
    updateZoom();
  }
  if (state.showMessagesPanel && e.key === "ArrowUp") {
    state.messagesScroll = Math.max(0, state.messagesScroll - 1);
  }
  if (state.showMessagesPanel && e.key === "ArrowDown") {
    state.messagesScroll += 1;
  }
}

function handleKeyUp(e) {
  keys[e.key] = false;
}

window.addEventListener("keydown", handleKeyDown);
window.addEventListener("keyup", handleKeyUp);

async function main() {
  try {
    await loadAssets();
    resetHeart();
    updateZoom();
    requestAnimationFrame(gameStep);
  } catch (err) {
    document.querySelector(".help").textContent =
      "Error cargando imágenes. Verifica: fondo.png, iguana.png y corazon.png";
    console.error(err);
  }
}

main();
