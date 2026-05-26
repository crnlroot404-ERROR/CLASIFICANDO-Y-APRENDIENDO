"use strict";

const STORAGE_KEY = "clasificacion-seriacion-progress-v1";

const LEVELS = {
  facil: { label: "Facil", next: "medio", previous: null },
  medio: { label: "Medio", next: "dificil", previous: "facil" },
  dificil: { label: "Dificil", next: null, previous: "medio" }
};

const AVATARS = ["🧑", "👧", "👦", "🧒"];
const GOOD_MESSAGES = ["¡Muy bien!", "¡Excelente trabajo!", "¡Eres muy inteligente!", "¡Lo lograste!"];
const TRY_MESSAGES = ["¡Intentalo otra vez!", "¡Vamos de nuevo!", "Mira con calma y prueba otra vez"];

const gameDefinitions = [
  {
    id: "color",
    icon: "🎨",
    title: "Clasificacion por color",
    skill: "Observa el color y lleva cada pieza a su casa.",
    cardColor: "#b4aaff",
    build: buildColorGame
  },
  {
    id: "forma",
    icon: "▲",
    title: "Clasificacion por forma",
    skill: "Reconoce circulos, cuadrados y triangulos.",
    cardColor: "#87f29a",
    build: buildShapeGame
  },
  {
    id: "tamano",
    icon: "📏",
    title: "Seriacion por tamaño",
    skill: "Ordena del mas pequeño al mas grande.",
    cardColor: "#ffd166",
    build: buildSizeGame
  },
  {
    id: "cantidad",
    icon: "🔢",
    title: "Seriacion por cantidad",
    skill: "Compara grupos y ordena segun cuantos hay.",
    cardColor: "#67d7ff",
    build: buildQuantityGame
  },
  {
    id: "patrones",
    icon: "🧠",
    title: "Patrones",
    skill: "Completa secuencias que se repiten.",
    cardColor: "#ff8fa3",
    build: buildPatternGame
  },
  {
    id: "categoria",
    icon: "🐾",
    title: "Clasificacion por categoria",
    skill: "Agrupa animales, frutas y objetos.",
    cardColor: "#b4aaff",
    build: buildCategoryGame
  },
  {
    id: "semejanza",
    icon: "🎨",
    title: "Agrupacion por semejanza",
    skill: "Relaciona elementos parecidos.",
    cardColor: "#87f29a",
    build: buildSimilarityGame
  },
  {
    id: "secuencia",
    icon: "⏳",
    title: "Secuencia logica",
    skill: "Ordena acciones desde el inicio hasta el final.",
    cardColor: "#ffd166",
    build: buildLogicalSequenceGame
  }
];

const elements = {
  homeScreen: document.getElementById("homeScreen"),
  appScreen: document.getElementById("appScreen"),
  startButton: document.getElementById("startButton"),
  menuButton: document.getElementById("menuButton"),
  menuView: document.getElementById("menuView"),
  gameView: document.getElementById("gameView"),
  creditsView: document.getElementById("creditsView"),
  avatarChoices: document.getElementById("avatarChoices"),
  currentAvatar: document.getElementById("currentAvatar"),
  levelSelector: document.getElementById("levelSelector"),
  adaptiveBadge: document.getElementById("adaptiveBadge"),
  totalStars: document.getElementById("totalStars"),
  progressBar: document.getElementById("progressBar"),
  gamesGrid: document.getElementById("gamesGrid"),
  gameIcon: document.getElementById("gameIcon"),
  gameTitle: document.getElementById("gameTitle"),
  gameInstruction: document.getElementById("gameInstruction"),
  gameArea: document.getElementById("gameArea"),
  roundScore: document.getElementById("roundScore"),
  roundStars: document.getElementById("roundStars"),
  backToMenuButton: document.getElementById("backToMenuButton"),
  newRoundButton: document.getElementById("newRoundButton"),
  hintButton: document.getElementById("hintButton"),
  creditsButton: document.getElementById("creditsButton"),
  creditsBackButton: document.getElementById("creditsBackButton"),
  resetButton: document.getElementById("resetButton"),
  teacherUnlockButton: document.getElementById("teacherUnlockButton"),
  surpriseButton: document.getElementById("surpriseButton"),
  feedbackToast: document.getElementById("feedbackToast"),
  musicToggle: document.getElementById("musicToggle"),
  voiceToggle: document.getElementById("voiceToggle"),
  confettiCanvas: document.getElementById("confettiCanvas")
};

let progress = loadProgress();
let currentState = null;
let selectedItemId = null;
let draggedItemId = null;
let toastTimer = 0;
let audioContext = null;
let musicTimer = 0;
let confettiParticles = [];
let confettiAnimation = 0;

document.addEventListener("DOMContentLoaded", init);

function init() {
  elements.startButton.addEventListener("click", () => {
    activateAudio();
    showAppView("menu");
    speak("Bienvenido pequeño explorador. Elige un juego para empezar.");
  });

  elements.menuButton.addEventListener("click", () => showAppView("menu"));
  elements.backToMenuButton.addEventListener("click", () => showAppView("menu"));
  elements.creditsButton.addEventListener("click", showCredits);
  elements.creditsBackButton.addEventListener("click", () => showAppView("menu"));
  elements.newRoundButton.addEventListener("click", () => {
    if (currentState) startGame(currentState.id);
  });
  elements.hintButton.addEventListener("click", showHint);
  elements.surpriseButton.addEventListener("click", startSurpriseRound);
  elements.teacherUnlockButton.addEventListener("click", unlockAllForPresentation);
  elements.resetButton.addEventListener("click", resetProgress);
  elements.musicToggle.addEventListener("click", toggleMusic);
  elements.voiceToggle.addEventListener("click", toggleVoice);

  resizeConfettiCanvas();
  window.addEventListener("resize", resizeConfettiCanvas);
  renderMenu();
  syncAudioButtons();
}

function defaultProgress() {
  return {
    avatar: AVATARS[0],
    level: "facil",
    recommendedLevel: "facil",
    narrator: true,
    music: false,
    unlocked: [gameDefinitions[0].id],
    stars: {},
    completed: [],
    stats: {
      hits: 0,
      misses: 0,
      streak: 0,
      rounds: 0
    }
  };
}

function loadProgress() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return { ...defaultProgress(), ...stored };
  } catch {
    return defaultProgress();
  }
}

function saveProgress() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

function showAppView(viewName) {
  elements.homeScreen.classList.remove("is-active");
  elements.appScreen.classList.add("is-active");
  elements.menuView.hidden = viewName !== "menu";
  elements.gameView.hidden = viewName !== "game";
  elements.creditsView.hidden = viewName !== "credits";
  if (viewName === "menu") renderMenu();
}

function showCredits() {
  showAppView("credits");
  speak("Creditos del proyecto educativo.");
}

function renderMenu() {
  renderAvatars();
  renderLevels();
  renderProgressSummary();
  renderGameCards();
}

function renderAvatars() {
  elements.currentAvatar.textContent = progress.avatar;
  elements.avatarChoices.innerHTML = AVATARS.map((avatar) => `
    <button class="avatar-button ${avatar === progress.avatar ? "is-selected" : ""}" type="button" data-avatar="${avatar}" aria-label="Avatar ${avatar}">
      ${avatar}
    </button>
  `).join("");

  elements.avatarChoices.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      progress.avatar = button.dataset.avatar;
      saveProgress();
      renderAvatars();
      feedback(true, "¡Avatar elegido!");
    });
  });
}

function renderLevels() {
  elements.adaptiveBadge.textContent = `Recomendado: ${LEVELS[progress.recommendedLevel || progress.level].label}`;
  elements.levelSelector.innerHTML = Object.entries(LEVELS).map(([level, data]) => `
    <button class="${progress.level === level ? "is-active" : ""}" type="button" data-level="${level}" aria-pressed="${progress.level === level}">
      ${data.label}
    </button>
  `).join("");

  elements.levelSelector.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      progress.level = button.dataset.level;
      progress.recommendedLevel = button.dataset.level;
      saveProgress();
      renderMenu();
      feedback(true, `Nivel ${LEVELS[progress.level].label}`);
    });
  });
}

function renderProgressSummary() {
  const stars = getTotalStars();
  const unlockedCount = progress.unlocked.filter((id) => gameDefinitions.some((game) => game.id === id)).length;
  const percentage = Math.min(100, Math.round((unlockedCount / gameDefinitions.length) * 100));
  elements.totalStars.textContent = `${stars} ⭐`;
  elements.progressBar.style.width = `${percentage}%`;
}

function renderGameCards() {
  elements.gamesGrid.innerHTML = gameDefinitions.map((game, index) => {
    const unlocked = isGameUnlocked(index);
    const stars = getStarsForGame(game.id, progress.level);
    const starText = "★".repeat(stars) + "☆".repeat(3 - stars);
    return `
      <button class="game-card ${unlocked ? "" : "is-locked"}" type="button" data-game-id="${game.id}" style="--card-color:${game.cardColor}" ${unlocked ? "" : "disabled"}>
        <span class="game-card-icon" aria-hidden="true">${game.icon}</span>
        <h3>${game.title}</h3>
        <p>${game.skill}</p>
        <span class="game-card-footer">
          <span class="mini-stars" aria-label="${stars} estrellas">${starText}</span>
          <span class="lock-label">${unlocked ? LEVELS[progress.level].label : "Bloqueado"}</span>
        </span>
      </button>
    `;
  }).join("");

  elements.gamesGrid.querySelectorAll(".game-card:not(:disabled)").forEach((card) => {
    card.addEventListener("click", () => startGame(card.dataset.gameId));
  });
}

function isGameUnlocked(index) {
  return index === 0 || progress.unlocked.includes(gameDefinitions[index].id);
}

function getStarsForGame(gameId, level) {
  return progress.stars?.[gameId]?.[level] || 0;
}

function getTotalStars() {
  return Object.values(progress.stars || {}).reduce((total, levels) => {
    return total + Object.values(levels).reduce((sum, stars) => sum + stars, 0);
  }, 0);
}

function startGame(gameId) {
  const definition = gameDefinitions.find((game) => game.id === gameId);
  if (!definition) return;
  activateAudio();
  currentState = definition.build(progress.level);
  currentState.id = definition.id;
  currentState.title = definition.title;
  currentState.icon = definition.icon;
  currentState.definition = definition;
  currentState.correct = 0;
  currentState.mistakes = 0;
  currentState.wrongByKey = {};
  currentState.completed = false;
  selectedItemId = null;
  showAppView("game");
  renderGame();
  speak(currentState.instruction);
}

function startSurpriseRound() {
  const availableGames = gameDefinitions.filter((game, index) => isGameUnlocked(index));
  const pool = availableGames.length ? availableGames : [gameDefinitions[0]];
  const game = choice(pool);
  startGame(game.id);
  feedback(true, "¡Reto sorpresa preparado!");
}

function renderGame() {
  if (!currentState) return;
  elements.gameIcon.textContent = currentState.icon;
  elements.gameTitle.textContent = currentState.title;
  elements.gameInstruction.textContent = currentState.instruction;
  renderRoundStatus();

  if (currentState.mode === "classify") renderClassifyGame();
  if (currentState.mode === "slots") renderSlotsGame();
  if (currentState.mode === "pattern") renderPatternGame();
  wireGameInteractions();
}

function renderRoundStatus() {
  if (!currentState) return;
  elements.roundScore.textContent = `${currentState.correct}/${currentState.total}`;
  const previewStars = currentState.completed ? currentState.earnedStars : previewStarsForMistakes(currentState.mistakes);
  elements.roundStars.textContent = "★".repeat(previewStars) + "☆".repeat(3 - previewStars);
}

function renderClassifyGame() {
  const unplaced = currentState.items.filter((item) => !currentState.placed[item.id]);
  const targets = currentState.targets.map((target) => {
    const placedItems = currentState.items
      .filter((item) => currentState.placed[item.id] === target.id)
      .map((item) => pieceHtml(item, { placed: true }))
      .join("");

    return `
      <div class="drop-zone" data-target-id="${target.id}" tabindex="0" role="button" aria-label="${target.label}">
        <div class="zone-label" style="--label-bg:${target.color || "#f0f1f7"}">
          <span aria-hidden="true">${target.icon}</span>
          <strong>${target.label}</strong>
        </div>
        <div class="zone-items">${placedItems}</div>
      </div>
    `;
  }).join("");

  elements.gameArea.innerHTML = `
    <div class="play-layout">
      <aside class="bank" aria-label="Piezas para arrastrar">
        <h3>Piezas</h3>
        <div class="piece-bank">${unplaced.map((item) => pieceHtml(item)).join("")}</div>
      </aside>
      <section class="stage-panel" aria-label="Zonas de clasificacion">
        <h3>Casas correctas</h3>
        <div class="target-grid">${targets}</div>
      </section>
    </div>
  `;
}

function renderSlotsGame() {
  const placedItemIds = new Set(Object.values(currentState.placed));
  const unplaced = currentState.items.filter((item) => !placedItemIds.has(item.id));
  const slots = currentState.slots.map((slot) => {
    const placed = currentState.placed[slot.id];
    const item = placed ? getItemById(placed) : null;
    return `
      <div class="slot" data-slot-id="${slot.id}" data-answer="${slot.answer}" tabindex="0" role="button" aria-label="${slot.label}">
        <div class="slot-label" style="--label-bg:${slot.color || "#f0f1f7"}">
          <span aria-hidden="true">${slot.icon || slot.position}</span>
          <strong>${slot.label}</strong>
        </div>
        <div class="slot-item">${item ? pieceHtml(item, { placed: true, locked: true }) : ""}</div>
      </div>
    `;
  }).join("");

  elements.gameArea.innerHTML = `
    <div class="play-layout">
      <aside class="bank" aria-label="Piezas para ordenar">
        <h3>Piezas</h3>
        <div class="piece-bank">${unplaced.map((item) => pieceHtml(item)).join("")}</div>
      </aside>
      <section class="stage-panel" aria-label="Orden correcto">
        <h3>${currentState.stageTitle}</h3>
        <div class="slot-grid">${slots}</div>
      </section>
    </div>
  `;
}

function renderPatternGame() {
  const placedItemIds = new Set(Object.values(currentState.placed));
  const unplaced = currentState.items.filter((item) => !placedItemIds.has(item.id));
  const cells = currentState.patternCells.map((cell) => {
    if (cell.fixed) {
      return `<div class="pattern-cell fixed">${pieceHtml(cell.item, { placed: true, locked: true })}</div>`;
    }
    const placed = currentState.placed[cell.slot.id];
    const item = placed ? getItemById(placed) : null;
    return `
      <div class="pattern-cell">
        <div class="slot" data-slot-id="${cell.slot.id}" data-answer="${cell.slot.answer}" tabindex="0" role="button" aria-label="${cell.slot.label}">
          <div class="slot-label" style="--label-bg:${cell.slot.color || "#f0f1f7"}">
            <span aria-hidden="true">?</span>
            <strong>${cell.slot.label}</strong>
          </div>
          <div class="slot-item">${item ? pieceHtml(item, { placed: true, locked: true }) : ""}</div>
        </div>
      </div>
    `;
  }).join("");

  elements.gameArea.innerHTML = `
    <div class="play-layout">
      <aside class="bank" aria-label="Opciones de patron">
        <h3>Opciones</h3>
        <div class="piece-bank">${unplaced.map((item) => pieceHtml(item)).join("")}</div>
      </aside>
      <section class="stage-panel" aria-label="Patron">
        <h3>Secuencia</h3>
        <div class="pattern-row">${cells}</div>
      </section>
    </div>
  `;
}

function pieceHtml(item, options = {}) {
  const classNames = [
    "game-piece",
    item.className || "",
    options.placed ? "is-placed" : "",
    options.locked ? "is-locked" : "",
    selectedItemId === item.id ? "is-selected" : ""
  ].filter(Boolean).join(" ");
  const draggable = options.placed ? "false" : "true";
  const label = item.hideLabel ? "" : `<span class="piece-label">${item.label}</span>`;
  const visual = item.shape
    ? `<span class="shape-drawing shape-${item.shape}" style="${item.visualStyle || ""}" aria-hidden="true"></span>`
    : `<span class="emoji" aria-hidden="true">${item.icon}</span>`;
  const answerAttr = item.answer ? `data-answer="${item.answer}"` : "";
  const valueAttr = item.value !== undefined ? `data-value="${item.value}"` : "";
  return `
    <button class="${classNames}" type="button" data-item-id="${item.id}" ${answerAttr} ${valueAttr} draggable="${draggable}" style="${item.style || ""}" aria-label="${item.label}">
      ${visual}
      ${label}
    </button>
  `;
}

function wireGameInteractions() {
  elements.gameArea.querySelectorAll(".game-piece:not(.is-placed)").forEach((piece) => {
    piece.addEventListener("click", () => selectItem(piece.dataset.itemId));
    piece.addEventListener("dragstart", (event) => {
      draggedItemId = piece.dataset.itemId;
      event.dataTransfer.setData("text/plain", draggedItemId);
      event.dataTransfer.effectAllowed = "move";
      piece.classList.add("is-selected");
    });
    piece.addEventListener("dragend", () => {
      draggedItemId = null;
      piece.classList.remove("is-selected");
    });
  });

  elements.gameArea.querySelectorAll(".drop-zone").forEach((zone) => {
    zone.addEventListener("click", () => tryPlaceSelected({ targetId: zone.dataset.targetId }));
    zone.addEventListener("keydown", (event) => handleKeyboardDrop(event, { targetId: zone.dataset.targetId }));
    wireDropZone(zone, (itemId) => tryPlaceClassify(itemId, zone.dataset.targetId));
  });

  elements.gameArea.querySelectorAll(".slot").forEach((slot) => {
    slot.addEventListener("click", () => tryPlaceSelected({ slotId: slot.dataset.slotId }));
    slot.addEventListener("keydown", (event) => handleKeyboardDrop(event, { slotId: slot.dataset.slotId }));
    wireDropZone(slot, (itemId) => tryPlaceSlot(itemId, slot.dataset.slotId));
  });
}

function wireDropZone(zone, onDrop) {
  zone.addEventListener("dragover", (event) => {
    event.preventDefault();
    zone.classList.add("is-highlighted");
  });
  zone.addEventListener("dragleave", () => zone.classList.remove("is-highlighted"));
  zone.addEventListener("drop", (event) => {
    event.preventDefault();
    zone.classList.remove("is-highlighted");
    const itemId = event.dataTransfer.getData("text/plain") || draggedItemId;
    onDrop(itemId);
  });
}

function handleKeyboardDrop(event, target) {
  if (event.key !== "Enter" && event.key !== " ") return;
  event.preventDefault();
  tryPlaceSelected(target);
}

function selectItem(itemId) {
  if (!itemId || !currentState) return;
  selectedItemId = selectedItemId === itemId ? null : itemId;
  renderGame();
  if (selectedItemId) {
    speak("Muy bien. Ahora elige su lugar.");
  }
}

function tryPlaceSelected(target) {
  if (!selectedItemId) {
    feedback(false, "Toca primero una pieza.");
    return;
  }
  if (target.targetId) tryPlaceClassify(selectedItemId, target.targetId);
  if (target.slotId) tryPlaceSlot(selectedItemId, target.slotId);
}

function tryPlaceClassify(itemId, targetId) {
  if (!currentState || currentState.completed || !itemId || !targetId) return;
  const item = getItemById(itemId);
  if (!item || currentState.placed[item.id]) return;

  if (item.answer === targetId) {
    currentState.placed[item.id] = targetId;
    registerHit();
    selectedItemId = null;
    feedback(true);
    renderGame();
    maybeCompleteRound();
    return;
  }

  registerMiss(item.answer);
  shakeItem(item.id);
  feedback(false);
}

function tryPlaceSlot(itemId, slotId) {
  if (!currentState || currentState.completed || !itemId || !slotId) return;
  const item = getItemById(itemId);
  const slot = currentState.slots.find((candidate) => candidate.id === slotId);
  if (!item || !slot || currentState.placed[slot.id]) return;

  if (String(item.value) === String(slot.answer)) {
    currentState.placed[slot.id] = item.id;
    registerHit();
    selectedItemId = null;
    feedback(true);
    renderGame();
    maybeCompleteRound();
    return;
  }

  registerMiss(slot.answer);
  shakeItem(item.id);
  feedback(false);
}

function registerHit() {
  currentState.correct += 1;
  progress.stats.hits += 1;
  progress.stats.streak += 1;
  saveProgress();
}

function registerMiss(key) {
  currentState.mistakes += 1;
  progress.stats.misses += 1;
  progress.stats.streak = 0;
  currentState.wrongByKey[key] = (currentState.wrongByKey[key] || 0) + 1;
  saveProgress();
  if (currentState.wrongByKey[key] >= 2) {
    setTimeout(() => showHint(key), 180);
  }
}

function shakeItem(itemId) {
  const piece = elements.gameArea.querySelector(`[data-item-id="${CSS.escape(itemId)}"]`);
  if (!piece) return;
  piece.classList.add("is-shaking");
  setTimeout(() => piece.classList.remove("is-shaking"), 360);
}

function maybeCompleteRound() {
  if (!currentState || currentState.correct < currentState.total || currentState.completed) return;
  currentState.completed = true;
  currentState.earnedStars = previewStarsForMistakes(currentState.mistakes);
  progress.stats.rounds += 1;

  if (!progress.stars[currentState.id]) progress.stars[currentState.id] = {};
  const previousStars = getStarsForGame(currentState.id, progress.level);
  progress.stars[currentState.id][progress.level] = Math.max(previousStars, currentState.earnedStars);

  if (!progress.completed.includes(currentState.id)) progress.completed.push(currentState.id);
  unlockNextGame(currentState.id);
  adaptDifficulty(currentState.earnedStars);
  saveProgress();
  renderRoundStatus();
  fireConfetti();
  feedback(true, `¡Excelente trabajo! Ganaste ${currentState.earnedStars} estrellas.`);
  speak(`Excelente trabajo. Ganaste ${currentState.earnedStars} estrellas.`);

  if (progress.completed.length >= gameDefinitions.length) {
    setTimeout(showCredits, 1400);
  }
}

function unlockNextGame(gameId) {
  const index = gameDefinitions.findIndex((game) => game.id === gameId);
  const next = gameDefinitions[index + 1];
  if (next && !progress.unlocked.includes(next.id)) {
    progress.unlocked.push(next.id);
    setTimeout(() => feedback(true, "¡Nuevo juego desbloqueado!"), 900);
  }
}

function adaptDifficulty(stars) {
  if (stars === 3 && LEVELS[progress.level].next) {
    progress.recommendedLevel = LEVELS[progress.level].next;
    progress.level = progress.recommendedLevel;
    return;
  }
  if (currentState.mistakes >= 3 && LEVELS[progress.level].previous) {
    progress.recommendedLevel = LEVELS[progress.level].previous;
    progress.level = progress.recommendedLevel;
  }
}

function previewStarsForMistakes(mistakes) {
  if (mistakes === 0) return 3;
  if (mistakes <= 2) return 2;
  return 1;
}

function getItemById(itemId) {
  return currentState?.items.find((item) => item.id === itemId);
}

function showHint(key) {
  if (!currentState || currentState.completed) return;
  clearHints();

  if (currentState.mode === "classify") {
    const item = selectedItemId ? getItemById(selectedItemId) : currentState.items.find((candidate) => !currentState.placed[candidate.id]);
    const targetId = key || item?.answer;
    const target = targetId ? elements.gameArea.querySelector(`[data-target-id="${CSS.escape(targetId)}"]`) : null;
    if (target) target.classList.add("is-hint");
  } else {
    const item = selectedItemId ? getItemById(selectedItemId) : currentState.items.find((candidate) => !Object.values(currentState.placed).includes(candidate.id));
    const slot = item
      ? currentState.slots.find((candidate) => String(candidate.answer) === String(item.value) && !currentState.placed[candidate.id])
      : currentState.slots.find((candidate) => !currentState.placed[candidate.id]);
    const slotNode = slot ? elements.gameArea.querySelector(`[data-slot-id="${CSS.escape(slot.id)}"]`) : null;
    if (slotNode) slotNode.classList.add("is-hint");
  }

  feedback(false, "Mira la pista brillante.");
  speak("Mira la pista brillante.");
  setTimeout(clearHints, 1800);
}

function clearHints() {
  elements.gameArea.querySelectorAll(".is-hint").forEach((node) => node.classList.remove("is-hint"));
}

function feedback(isGood, customText) {
  const text = customText || choice(isGood ? GOOD_MESSAGES : TRY_MESSAGES);
  showFeedback(text, isGood ? "good" : "try");
  playFeedbackSound(isGood);
  speak(text);
}

function showFeedback(text, type) {
  clearTimeout(toastTimer);
  elements.feedbackToast.textContent = text;
  elements.feedbackToast.className = `feedback-toast is-visible is-${type}`;
  toastTimer = setTimeout(() => {
    elements.feedbackToast.className = "feedback-toast";
  }, 1500);
}

function toggleVoice() {
  progress.narrator = !progress.narrator;
  saveProgress();
  syncAudioButtons();
  if (progress.narrator) speak("Narrador activado.");
}

function toggleMusic() {
  activateAudio();
  progress.music = !progress.music;
  saveProgress();
  syncAudioButtons();
  if (progress.music) startMusic();
  else stopMusic();
}

function syncAudioButtons() {
  elements.voiceToggle.classList.toggle("is-on", progress.narrator);
  elements.musicToggle.classList.toggle("is-on", progress.music);
  if (progress.music) startMusic();
}

function activateAudio() {
  if (!audioContext) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) audioContext = new AudioCtx();
  }
  if (audioContext?.state === "suspended") audioContext.resume();
}

function playFeedbackSound(isGood) {
  if (!audioContext) return;
  if (isGood) {
    playNote(523.25, 0.06, 0.1);
    setTimeout(() => playNote(659.25, 0.06, 0.1), 80);
    setTimeout(() => playNote(783.99, 0.07, 0.12), 160);
  } else {
    playNote(220, 0.05, 0.12);
    setTimeout(() => playNote(196, 0.05, 0.12), 100);
  }
}

function playNote(frequency, volume, duration) {
  if (!audioContext) return;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = frequency;
  gain.gain.value = 0;
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  const now = audioContext.currentTime;
  gain.gain.linearRampToValueAtTime(volume, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  oscillator.start(now);
  oscillator.stop(now + duration + 0.03);
}

function startMusic() {
  if (musicTimer || !progress.music) return;
  const melody = [261.63, 329.63, 392, 329.63, 293.66, 349.23, 440, 349.23];
  let index = 0;
  musicTimer = window.setInterval(() => {
    playNote(melody[index % melody.length], 0.018, 0.22);
    index += 1;
  }, 620);
}

function stopMusic() {
  window.clearInterval(musicTimer);
  musicTimer = 0;
}

function speak(text) {
  if (!progress.narrator || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "es-PE";
  utterance.rate = 0.92;
  utterance.pitch = 1.16;
  window.speechSynthesis.speak(utterance);
}

function unlockAllForPresentation() {
  progress.unlocked = gameDefinitions.map((game) => game.id);
  saveProgress();
  renderMenu();
  feedback(true, "Modo presentacion listo.");
}

function resetProgress() {
  const shouldReset = window.confirm("¿Reiniciar el avance guardado?");
  if (!shouldReset) return;
  progress = defaultProgress();
  saveProgress();
  stopMusic();
  renderMenu();
  syncAudioButtons();
  feedback(true, "Avance reiniciado.");
}

function buildColorGame(level) {
  const colors = [
    { id: "rojo", label: "Rojo", icon: "●", hex: "#ff5a6a", soft: "#ffe1e5" },
    { id: "azul", label: "Azul", icon: "●", hex: "#4d9fff", soft: "#e2f0ff" },
    { id: "verde", label: "Verde", icon: "●", hex: "#45d66f", soft: "#e4ffe9" },
    { id: "amarillo", label: "Amarillo", icon: "●", hex: "#ffd166", soft: "#fff4cb" },
    { id: "morado", label: "Morado", icon: "●", hex: "#9b7bff", soft: "#efeaff" }
  ];
  const targetCount = level === "facil" ? 3 : level === "medio" ? 4 : 5;
  const repeats = level === "facil" ? 1 : level === "medio" ? 2 : 2;
  const selected = shuffle(colors).slice(0, targetCount);
  const targets = selected.map((color) => ({
    id: color.id,
    label: color.label,
    icon: color.icon,
    color: color.hex
  }));
  const items = shuffle(selected.flatMap((color, index) => Array.from({ length: repeats }, (_, repeat) => ({
    id: `color-${index}-${repeat}-${randomId()}`,
    label: color.label,
    icon: "●",
    answer: color.id,
    style: `--piece-bg:${color.soft}; color:${color.hex}; --emoji-size:2.45rem;`
  }))));
  return {
    mode: "classify",
    instruction: "Arrastra cada objeto al color correcto.",
    targets,
    items,
    placed: {},
    total: items.length
  };
}

function buildShapeGame(level) {
  const shapes = [
    { id: "circulo", label: "Circulo", icon: "●", shape: "circle" },
    { id: "cuadrado", label: "Cuadrado", icon: "■", shape: "square" },
    { id: "triangulo", label: "Triangulo", icon: "▲", shape: "triangle" }
  ];
  const repeats = level === "facil" ? 1 : level === "medio" ? 2 : 3;
  const palette = ["#ff8fa3", "#67d7ff", "#87f29a", "#ffd166", "#b4aaff"];
  const targets = shapes.map((shape) => ({
    id: shape.id,
    label: shape.label,
    icon: shape.icon,
    color: "#f1efff"
  }));
  const items = shuffle(shapes.flatMap((shape, index) => Array.from({ length: repeats }, (_, repeat) => ({
    id: `shape-${index}-${repeat}-${randomId()}`,
    label: shape.label,
    answer: shape.id,
    shape: shape.shape,
    visualStyle: `--shape-color:${palette[(index + repeat) % palette.length]};`,
    style: "--piece-bg:#ffffff;"
  }))));
  return {
    mode: "classify",
    instruction: "Lleva cada figura a su forma correcta.",
    targets,
    items,
    placed: {},
    total: items.length
  };
}

function buildSizeGame(level) {
  const count = level === "facil" ? 3 : level === "medio" ? 4 : 5;
  const labels = ["Muy pequeño", "Pequeño", "Mediano", "Grande", "Muy grande"];
  const slots = Array.from({ length: count }, (_, index) => ({
    id: `size-slot-${index}`,
    label: `${index + 1}`,
    icon: `${index + 1}`,
    position: index + 1,
    answer: index + 1,
    color: "#fff4cb"
  }));
  const items = shuffle(Array.from({ length: count }, (_, index) => {
    const value = index + 1;
    return {
      id: `size-${value}-${randomId()}`,
      label: labels[index],
      icon: "🍎",
      value,
      className: "size-token",
      style: `--size:${1.18 + value * 0.34}rem; --piece-bg:#fff7e1;`
    };
  }));
  return {
    mode: "slots",
    instruction: "Ordena de pequeño a grande.",
    stageTitle: "Pequeño → Grande",
    slots,
    items,
    placed: {},
    total: slots.length
  };
}

function buildQuantityGame(level) {
  const count = level === "facil" ? 3 : level === "medio" ? 4 : 5;
  const values = shuffle(range(1, level === "dificil" ? 9 : 7)).slice(0, count).sort((a, b) => a - b);
  const slots = values.map((value, index) => ({
    id: `quantity-slot-${index}`,
    label: `${index + 1}`,
    icon: `${index + 1}`,
    position: index + 1,
    answer: value,
    color: "#dff5ff"
  }));
  const items = shuffle(values.map((value) => ({
    id: `quantity-${value}-${randomId()}`,
    label: `${value} elementos`,
    icon: Array.from({ length: value }, () => "🍓").join(" "),
    value,
    className: "quantity-token",
    style: "--piece-bg:#f2fbff;"
  })));
  return {
    mode: "slots",
    instruction: "Ordena las tarjetas segun la cantidad de elementos.",
    stageTitle: "Menos → Mas",
    slots,
    items,
    placed: {},
    total: slots.length
  };
}

function buildPatternGame(level) {
  const tokenMap = {
    rojo: { label: "Rojo", icon: "🔴", color: "#ffe1e5" },
    azul: { label: "Azul", icon: "🔵", color: "#e2f0ff" },
    amarillo: { label: "Amarillo", icon: "🟡", color: "#fff4cb" },
    verde: { label: "Verde", icon: "🟢", color: "#e4ffe9" }
  };
  const setup = {
    facil: { base: ["rojo", "azul"], length: 5, hidden: [4], distractors: ["verde"] },
    medio: { base: ["rojo", "azul", "amarillo"], length: 6, hidden: [4, 5], distractors: ["verde"] },
    dificil: { base: ["rojo", "rojo", "azul", "amarillo"], length: 8, hidden: [5, 6, 7], distractors: ["verde"] }
  }[level];
  const sequence = Array.from({ length: setup.length }, (_, index) => setup.base[index % setup.base.length]);
  const hiddenSet = new Set(setup.hidden);
  const slots = [];
  const patternCells = sequence.map((value, index) => {
    const token = tokenMap[value];
    if (!hiddenSet.has(index)) {
      return {
        fixed: true,
        item: {
          id: `fixed-${index}`,
          label: token.label,
          icon: token.icon,
          value,
          hideLabel: true,
          style: `--piece-bg:${token.color}; --emoji-size:2.2rem;`
        }
      };
    }
    const slot = {
      id: `pattern-slot-${index}`,
      label: `Lugar ${index + 1}`,
      answer: value,
      color: token.color
    };
    slots.push(slot);
    return { fixed: false, slot };
  });
  const choices = setup.hidden.map((index) => sequence[index]).concat(setup.distractors);
  const items = shuffle(choices.map((value, index) => {
    const token = tokenMap[value];
    return {
      id: `pattern-${value}-${index}-${randomId()}`,
      label: token.label,
      icon: token.icon,
      value,
      style: `--piece-bg:${token.color}; --emoji-size:2.2rem;`
    };
  }));
  return {
    mode: "pattern",
    instruction: "Completa el patron que se repite.",
    slots,
    patternCells,
    items,
    placed: {},
    total: slots.length
  };
}

function buildCategoryGame(level) {
  const categories = [
    {
      id: "animales",
      label: "Animales",
      icon: "🐾",
      color: "#e4ffe9",
      items: [
        ["Gato", "🐱"],
        ["Perro", "🐶"],
        ["Pez", "🐟"]
      ]
    },
    {
      id: "frutas",
      label: "Frutas",
      icon: "🍎",
      color: "#ffe1e5",
      items: [
        ["Manzana", "🍎"],
        ["Banana", "🍌"],
        ["Uva", "🍇"]
      ]
    },
    {
      id: "objetos",
      label: "Objetos",
      icon: "🧸",
      color: "#f1efff",
      items: [
        ["Pelota", "⚽"],
        ["Lapiz", "✏️"],
        ["Libro", "📘"]
      ]
    }
  ];
  const repeats = level === "facil" ? 1 : level === "medio" ? 2 : 3;
  const targets = categories.map((category) => ({
    id: category.id,
    label: category.label,
    icon: category.icon,
    color: category.color
  }));
  const items = shuffle(categories.flatMap((category) => shuffle(category.items).slice(0, repeats).map(([label, icon]) => ({
    id: `category-${category.id}-${label}-${randomId()}`,
    label,
    icon,
    answer: category.id,
    style: `--piece-bg:${category.color}; --emoji-size:2rem;`
  }))));
  return {
    mode: "classify",
    instruction: "Agrupa cada elemento en su categoria.",
    targets,
    items,
    placed: {},
    total: items.length
  };
}

function buildSimilarityGame(level) {
  const pairs = [
    { id: "rojo", model: "🍎", modelLabel: "rojo", item: ["Fresa", "🍓"], color: "#ffe1e5" },
    { id: "amarillo", model: "🌞", modelLabel: "amarillo", item: ["Banana", "🍌"], color: "#fff4cb" },
    { id: "agua", model: "🐟", modelLabel: "agua", item: ["Barco", "⛵"], color: "#dff5ff" },
    { id: "musica", model: "🎸", modelLabel: "musica", item: ["Trompeta", "🎺"], color: "#f1efff" },
    { id: "rueda", model: "🚗", modelLabel: "rueda", item: ["Bicicleta", "🚲"], color: "#e4ffe9" }
  ];
  const count = level === "facil" ? 3 : level === "medio" ? 4 : 5;
  const selected = shuffle(pairs).slice(0, count);
  const slots = selected.map((pair, index) => ({
    id: `similarity-slot-${pair.id}`,
    label: `Similar a ${pair.model}`,
    icon: pair.model,
    position: index + 1,
    answer: pair.id,
    color: pair.color
  }));
  const items = shuffle(selected.map((pair) => ({
    id: `similarity-${pair.id}-${randomId()}`,
    label: pair.item[0],
    icon: pair.item[1],
    value: pair.id,
    style: `--piece-bg:${pair.color}; --emoji-size:2.1rem;`
  })));
  return {
    mode: "slots",
    instruction: "Relaciona cada elemento con otro parecido.",
    stageTitle: "Parejas por semejanza",
    slots,
    items,
    placed: {},
    total: slots.length
  };
}

function buildLogicalSequenceGame(level) {
  const sequences = [
    {
      name: "Dia de juego",
      steps: [
        ["Despertar", "🛏️"],
        ["Comer", "🥣"],
        ["Jugar", "🧩"],
        ["Guardar", "🧺"],
        ["Descansar", "🌙"]
      ]
    },
    {
      name: "Planta",
      steps: [
        ["Semilla", "🌱"],
        ["Regar", "💧"],
        ["Brote", "🌿"],
        ["Flor", "🌻"],
        ["Fruto", "🍎"]
      ]
    },
    {
      name: "Antes de comer",
      steps: [
        ["Lavarse", "🧼"],
        ["Sentarse", "🪑"],
        ["Comer", "🍽️"],
        ["Limpiar", "🧽"],
        ["Sonreir", "😊"]
      ]
    }
  ];
  const count = level === "facil" ? 3 : level === "medio" ? 4 : 5;
  const sequence = choice(sequences);
  const steps = sequence.steps.slice(0, count);
  const slots = steps.map((step, index) => ({
    id: `sequence-slot-${index}`,
    label: `Paso ${index + 1}`,
    icon: `${index + 1}`,
    position: index + 1,
    answer: index,
    color: "#fff4cb"
  }));
  const items = shuffle(steps.map(([label, icon], index) => ({
    id: `sequence-${index}-${randomId()}`,
    label,
    icon,
    value: index,
    style: "--piece-bg:#fff8df; --emoji-size:2rem;"
  })));
  return {
    mode: "slots",
    instruction: `Ordena la secuencia: ${sequence.name}.`,
    stageTitle: "Inicio → Final",
    slots,
    items,
    placed: {},
    total: slots.length
  };
}

function resizeConfettiCanvas() {
  const ratio = window.devicePixelRatio || 1;
  elements.confettiCanvas.width = Math.floor(window.innerWidth * ratio);
  elements.confettiCanvas.height = Math.floor(window.innerHeight * ratio);
  elements.confettiCanvas.getContext("2d").setTransform(ratio, 0, 0, ratio, 0, 0);
}

function fireConfetti() {
  const colors = ["#b4aaff", "#87f29a", "#ffd166", "#ff8fa3", "#67d7ff"];
  confettiParticles = Array.from({ length: 90 }, () => ({
    x: window.innerWidth / 2 + random(-110, 110),
    y: window.innerHeight * 0.22 + random(-30, 30),
    size: random(6, 12),
    color: choice(colors),
    vx: random(-4, 4),
    vy: random(-7, -2),
    gravity: random(0.12, 0.22),
    rotation: random(0, Math.PI),
    spin: random(-0.18, 0.18)
  }));
  cancelAnimationFrame(confettiAnimation);
  animateConfetti();
}

function animateConfetti() {
  const ctx = elements.confettiCanvas.getContext("2d");
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  confettiParticles.forEach((particle) => {
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.vy += particle.gravity;
    particle.rotation += particle.spin;
    ctx.save();
    ctx.translate(particle.x, particle.y);
    ctx.rotate(particle.rotation);
    ctx.fillStyle = particle.color;
    ctx.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size * 0.62);
    ctx.restore();
  });
  confettiParticles = confettiParticles.filter((particle) => particle.y < window.innerHeight + 40);
  if (confettiParticles.length) {
    confettiAnimation = requestAnimationFrame(animateConfetti);
  } else {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  }
}

function shuffle(array) {
  const copy = [...array];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

function range(start, end) {
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}

function choice(array) {
  return array[Math.floor(Math.random() * array.length)];
}

function random(min, max) {
  return Math.random() * (max - min) + min;
}

function randomId() {
  return Math.random().toString(36).slice(2, 8);
}
