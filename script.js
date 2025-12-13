const dropZone = document.getElementById('drop-zone');
const candle = document.getElementById('candle');
const flame = document.getElementById('flame');
const puffLayer = document.getElementById('puff-layer');
const hintText = document.getElementById('hint-text');
const collageStack = document.getElementById('collage-stack');
const trayCards = document.getElementById('tray-cards');
const wallArea = document.getElementById('wall-area');
const organizeBtn = document.getElementById('organize-btn');
const shuffleBtn = document.getElementById('shuffle-btn');
const slider = document.getElementById('slider');
const sliderWrapper = document.getElementById('slider-wrapper');
const swipeHint = document.getElementById('swipe-hint');
const confettiCanvas = document.getElementById('confetti-canvas');
const ctx = confettiCanvas.getContext('2d');

// Simple pastel placeholders to avoid broken images. Replace paths in photoPool with your files inside /assets.
const placeholder = (label, color) => {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='500' viewBox='0 0 400 500'><defs><linearGradient id='g' x1='0' x2='1' y1='0' y2='1'><stop stop-color='${color}' offset='0'/><stop stop-color='#ffffff' stop-opacity='0.8' offset='1'/></linearGradient></defs><rect width='400' height='500' rx='28' fill='url(#g)'/><text x='50%' y='52%' dominant-baseline='middle' text-anchor='middle' font-family="Arial, sans-serif" font-size='46' fill='#1b1b1b' opacity='0.72'>${label}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

const photoPool = [
  { src: 'assets/tobias1.jpg', placeholder: placeholder('tobias1.jpg', '#ffe0ef') },
  { src: 'assets/tobias2.jpg', placeholder: placeholder('tobias2.jpg', '#d6f2e2') },
  { src: 'assets/tobias3.jpg', placeholder: placeholder('tobias3.jpg', '#dce8ff') },
  { src: 'assets/tobias4.jpg', placeholder: placeholder('tobias4.jpg', '#fff2d8') }
];

const randomCaptions = [
  'Tobias mode on',
  'Aniversariante oficial',
  'Meu rei festivo',
  'Carinha de parabens',
  'Pronto pra foto',
  'Olha o bolo!',
  'Tobias superstar',
  'Muito amor e lambidas'
];


let candleState = {
  dragging: false,
  placed: false,
  lit: false,
  moved: false,
  snapPos: null
};

let dragOffset = { x: 0, y: 0 };
let startPointer = null;
let currentPhotoIndex = 0;
let revealedCount = 0;
let sceneIndex = 0;
let confettiPieces = [];
let initialCandlePos = { x: 0, y: 0 };
let rafParallax = null;

function setCanvasSize() {
  const dpr = window.devicePixelRatio || 1;
  confettiCanvas.width = window.innerWidth * dpr;
  confettiCanvas.height = window.innerHeight * dpr;
  confettiCanvas.style.width = `${window.innerWidth}px`;
  confettiCanvas.style.height = `${window.innerHeight}px`;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.scale(dpr, dpr);
}

setCanvasSize();
window.addEventListener('resize', setCanvasSize);

function updateSwipeHint() {
  if (revealedCount > 0) {
    swipeHint.classList.add('visible');
    swipeHint.textContent = sceneIndex === 0 ? 'Deslize ->' : '<- Voltar';
  } else {
    swipeHint.classList.remove('visible');
  }
}

function goToScene(index) {
  sceneIndex = Math.max(0, Math.min(1, index));
  slider.style.transform = `translateX(-${sceneIndex * 100}vw)`;
  updateSwipeHint();
}

// Candle drag and drop
const stage = candle.parentElement;

function setInitialCandlePosition() {
  const stageRect = stage.getBoundingClientRect();
  const rect = candle.getBoundingClientRect();
  const x = rect.left - stageRect.left;
  const y = rect.top - stageRect.top;
  candle.style.left = `${x}px`;
  candle.style.top = `${y}px`;
  initialCandlePos = { x, y };
}

setInitialCandlePosition();

// Parallax / tilt for scenes
function enableParallax(container) {
  if (!container) return;
  container.addEventListener('pointermove', (e) => {
    if (rafParallax) return;
    rafParallax = requestAnimationFrame(() => {
      const rect = container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const pctX = (x / rect.width - 0.5) * 2;
      const pctY = (y / rect.height - 0.5) * 2;
      document.documentElement.style.setProperty('--tiltX', `${pctX * 6}deg`);
      document.documentElement.style.setProperty('--tiltY', `${-pctY * 4}deg`);
      document.documentElement.style.setProperty('--parallaxX', `${pctX * 18}px`);
      document.documentElement.style.setProperty('--parallaxY', `${pctY * 14}px`);
      rafParallax = null;
    });
  });

  container.addEventListener('pointerleave', () => {
    document.documentElement.style.setProperty('--tiltX', '0deg');
    document.documentElement.style.setProperty('--tiltY', '0deg');
    document.documentElement.style.setProperty('--parallaxX', '0px');
    document.documentElement.style.setProperty('--parallaxY', '0px');
  });
}

enableParallax(document.querySelector('.scene-cake .scene-content'));
enableParallax(document.querySelector('.scene-wall .scene-content'));

function startCandleDrag(e) {
  e.preventDefault();
  candleState.dragging = true;
  candleState.moved = false;
  dragOffset = {
    x: e.clientX - candle.getBoundingClientRect().left,
    y: e.clientY - candle.getBoundingClientRect().top
  };
  candle.setPointerCapture(e.pointerId);
  candle.classList.add('dragging');
  dropZone.classList.add('active');
}

function moveCandle(e) {
  if (!candleState.dragging) return;
  const stageRect = stage.getBoundingClientRect();
  let x = e.clientX - stageRect.left - dragOffset.x;
  let y = e.clientY - stageRect.top - dragOffset.y;

  // keep inside stage
  x = Math.max(0, Math.min(stageRect.width - candle.offsetWidth, x));
  y = Math.max(stageRect.height * 0.15, Math.min(stageRect.height - candle.offsetHeight, y));

  candle.style.left = `${x}px`;
  candle.style.top = `${y}px`;

  const centerX = x + candle.offsetWidth / 2 + stageRect.left;
  const centerY = y + candle.offsetHeight / 2 + stageRect.top;
  const overZone = pointInsideDropZone(centerX, centerY);
  dropZone.classList.toggle('active', overZone);

  candleState.moved = true;
}

function endCandleDrag(e) {
  if (!candleState.dragging) return;
  candle.releasePointerCapture(e.pointerId);
  candle.classList.remove('dragging');
  dropZone.classList.remove('active');

  const stageRect = stage.getBoundingClientRect();
  const rect = candle.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const overZone = pointInsideDropZone(centerX, centerY);

  if (overZone) {
    snapCandle();
    igniteCandle();
  } else if (!candleState.placed) {
    resetCandlePosition();
  } else if (!candleState.moved && !candleState.lit) {
    igniteCandle();
  } else if (candleState.snapPos) {
    candle.style.left = `${candleState.snapPos.x}px`;
    candle.style.top = `${candleState.snapPos.y}px`;
  }

  candleState.dragging = false;
}

function pointInsideDropZone(x, y) {
  const zone = dropZone.getBoundingClientRect();
  return x >= zone.left && x <= zone.right && y >= zone.top && y <= zone.bottom;
}

function resetCandlePosition() {
  candle.style.left = `${initialCandlePos.x}px`;
  candle.style.top = `${initialCandlePos.y}px`;
}

function snapCandle() {
  const stageRect = stage.getBoundingClientRect();
  const zoneRect = dropZone.getBoundingClientRect();
  const x = zoneRect.left - stageRect.left + zoneRect.width / 2 - candle.offsetWidth / 2;
  const y = zoneRect.top - stageRect.top + zoneRect.height - candle.offsetHeight + 12;
  candle.style.left = `${x}px`;
  candle.style.top = `${y}px`;
  candleState.placed = true;
  candleState.snapPos = { x, y };
}

function igniteCandle() {
  if (candleState.lit) return;
  candleState.lit = true;
  flame.classList.add('visible');
  hintText.textContent = 'Agora apague a vela';
  launchConfetti();
}

function extinguishCandle() {
  if (!candleState.lit) return;
  candleState.lit = false;
  flame.classList.remove('visible');
  showPuff();
  revealCollage();
  hintText.textContent = 'Toque na vela para reacender e revelar mais';
}

function showPuff() {
  const puff = document.createElement('div');
  puff.className = 'puff';
  puffLayer.appendChild(puff);
  setTimeout(() => puff.remove(), 450);
}

flame.addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  extinguishCandle();
});

candle.addEventListener('pointerdown', startCandleDrag);
window.addEventListener('pointermove', moveCandle);
window.addEventListener('pointerup', endCandleDrag);

// Collages
function randomCaption() {
  return randomCaptions[Math.floor(Math.random() * randomCaptions.length)];
}

function createCollageCard(data) {
  const card = document.createElement('div');
  card.className = 'collage-card pop';
  const img = document.createElement('img');
  img.src = data.src;
  img.alt = 'Foto do Tobias';
  img.onerror = () => { img.src = data.placeholder; };
  const cap = document.createElement('div');
  cap.className = 'caption';
  cap.textContent = randomCaption();
  card.appendChild(img);
  card.appendChild(cap);
  return card;
}

function revealCollage() {
  const data = photoPool[currentPhotoIndex % photoPool.length];
  currentPhotoIndex += 1;
  revealedCount += 1;

  const stackCard = createCollageCard(data);
  stackCard.style.transform = `rotate(${(Math.random() * 8 - 4).toFixed(2)}deg)`;
  collageStack.prepend(stackCard);

  const trayCard = createCollageCard(data);
  trayCard.dataset.cardId = `collage-${revealedCount}`;
  trayCard.style.transform = `rotate(${(Math.random() * 6 - 3).toFixed(2)}deg)`;
  makeCardDraggable(trayCard);
  trayCards.prepend(trayCard);

  updateSwipeHint();
}

// Dragging collages to the wall
let draggingCard = null;
let cardOffset = { x: 0, y: 0 };
let cardOriginalParent = null;

function makeCardDraggable(card) {
  card.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    draggingCard = card;
    cardOriginalParent = card.parentElement;
    const rect = card.getBoundingClientRect();
    cardOffset = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    card.classList.add('dragging');
    card.style.position = 'fixed';
    card.style.left = `${rect.left}px`;
    card.style.top = `${rect.top}px`;
    card.style.zIndex = '40';
    window.addEventListener('pointermove', onCardMove);
    window.addEventListener('pointerup', onCardUp);
  });
}

function onCardMove(e) {
  if (!draggingCard) return;
  const x = e.clientX - cardOffset.x;
  const y = e.clientY - cardOffset.y;
  draggingCard.style.left = `${x}px`;
  draggingCard.style.top = `${y}px`;
}

function onCardUp(e) {
  if (!draggingCard) return;
  const wallRect = wallArea.getBoundingClientRect();
  const inWall = e.clientX >= wallRect.left && e.clientX <= wallRect.right && e.clientY >= wallRect.top && e.clientY <= wallRect.bottom;
  draggingCard.classList.remove('dragging');

  if (inWall) {
    const x = e.clientX - wallRect.left - cardOffset.x;
    const y = e.clientY - wallRect.top - cardOffset.y;
    pinCardOnWall(draggingCard, x, y);
  } else {
    cardOriginalParent.prepend(draggingCard);
    draggingCard.style.position = '';
    draggingCard.style.left = '';
    draggingCard.style.top = '';
    draggingCard.style.zIndex = '';
    draggingCard.classList.remove('pinned');
  }

  draggingCard = null;
  cardOriginalParent = null;
  window.removeEventListener('pointermove', onCardMove);
  window.removeEventListener('pointerup', onCardUp);
}

function pinCardOnWall(card, x, y) {
  const wallRect = wallArea.getBoundingClientRect();
  const clampedX = Math.max(8, Math.min(wallRect.width - card.offsetWidth - 8, x));
  const clampedY = Math.max(8, Math.min(wallRect.height - card.offsetHeight - 8, y));
  card.style.position = 'absolute';
  card.style.left = `${clampedX}px`;
  card.style.top = `${clampedY}px`;
  card.style.transform = `rotate(${(Math.random() * 10 - 5).toFixed(2)}deg)`;
  card.style.zIndex = '10';
  card.classList.add('pinned');

  if (!card.querySelector('.pin')) {
    const pin = document.createElement('span');
    pin.className = 'pin';
    card.appendChild(pin);
  }

  wallArea.appendChild(card);
}

organizeBtn.addEventListener('click', () => {
  const pinned = wallArea.querySelectorAll('.collage-card');
  const cols = Math.max(2, Math.floor(wallArea.clientWidth / 190));
  const gap = 18;
  let x = gap;
  let y = gap;
  pinned.forEach((card, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    x = gap + col * (card.offsetWidth + gap);
    y = gap + row * (card.offsetHeight + gap);
    pinCardOnWall(card, x, y);
    card.style.transform = 'rotate(0deg)';
  });
});

shuffleBtn.addEventListener('click', () => {
  const pinned = wallArea.querySelectorAll('.collage-card');
  pinned.forEach((card) => {
    const x = Math.random() * (wallArea.clientWidth - card.offsetWidth - 16);
    const y = Math.random() * (wallArea.clientHeight - card.offsetHeight - 16);
    pinCardOnWall(card, x, y);
  });
});

// Swipe between scenes
let swipeStart = null;

function startSwipe(e) {
  if (e.target.closest('.candle') || e.target.closest('.collage-card')) return;
  swipeStart = { x: e.clientX, y: e.clientY };
}

function endSwipe(e) {
  if (!swipeStart) return;
  const dx = e.clientX - swipeStart.x;
  const dy = e.clientY - swipeStart.y;
  if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 60) {
    if (dx < 0 && sceneIndex === 0 && revealedCount > 0) {
      goToScene(1);
    } else if (dx > 0 && sceneIndex === 1) {
      goToScene(0);
    }
  }
  swipeStart = null;
}

sliderWrapper.addEventListener('pointerdown', startSwipe);
sliderWrapper.addEventListener('pointerup', endSwipe);

// Confetti
function launchConfetti() {
  const duration = 1800;
  const start = performance.now();
  const colors = ['#ff7b9c', '#ffd166', '#9ae6b4', '#c3dafe', '#fbcfe8'];

  function spawnPiece() {
    const w = window.innerWidth;
    const size = Math.random() * 9 + 6;
    confettiPieces.push({
      x: Math.random() * w,
      y: -10,
      size,
      rotation: Math.random() * 360,
      speed: Math.random() * 2 + 2,
      drift: Math.random() * 1.5 - 0.75,
      color: colors[Math.floor(Math.random() * colors.length)]
    });
  }

  function frame(now) {
    const elapsed = now - start;
    if (elapsed < duration) {
      for (let i = 0; i < 12; i += 1) spawnPiece();
    }
    updateConfetti();
    if (elapsed < duration || confettiPieces.length > 0) requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

function updateConfetti() {
  ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  confettiPieces = confettiPieces.filter((p) => p.y < confettiCanvas.height + 20);
  confettiPieces.forEach((p) => {
    p.y += p.speed;
    p.x += p.drift;
    p.rotation += p.speed * 3;
    drawConfetti(p);
  });
}

function drawConfetti(p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate((p.rotation * Math.PI) / 180);
  ctx.fillStyle = p.color;
  ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
  ctx.restore();
}

// Initial state
updateSwipeHint();

// Accessibility: keyboard support to extinguish
flame.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    extinguishCandle();
  }
});

// Touch friendly: tap on candle to relight if already colocado
candle.addEventListener('click', () => {
  if (candleState.placed && !candleState.lit && !candleState.dragging) {
    igniteCandle();
  }
});
