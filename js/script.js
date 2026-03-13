/* =============================================
   Emoji Memory Matching Game — Vanilla JavaScript
   ============================================= */

// -----------------------------------------------
// 1. WEB AUDIO API — Sound Effects (zero deps)
// -----------------------------------------------
const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
let audioCtx;

/** Initialise audio context on first user gesture */
function initAudio() {
    if (!audioCtx) audioCtx = new AudioCtxClass();
}

/**
 * Play a short synthesised sound effect.
 * @param {'flip'|'match'|'mismatch'|'win'} type
 */
function playSound(type) {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    if (type === 'flip') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(300, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(600, audioCtx.currentTime + 0.1);
        gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.1);
    } else if (type === 'match') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(400, audioCtx.currentTime);
        osc.frequency.setValueAtTime(600, audioCtx.currentTime + 0.1);
        gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.3);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.3);
    } else if (type === 'mismatch') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(250, audioCtx.currentTime);
        osc.frequency.linearRampToValueAtTime(150, audioCtx.currentTime + 0.2);
        gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.2);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.2);
    } else if (type === 'win') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(400, audioCtx.currentTime);
        osc.frequency.setValueAtTime(500, audioCtx.currentTime + 0.1);
        osc.frequency.setValueAtTime(600, audioCtx.currentTime + 0.2);
        osc.frequency.setValueAtTime(800, audioCtx.currentTime + 0.3);
        gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.6);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.6);
    }
}

// -----------------------------------------------
// 2. CONFETTI — Custom Canvas Particle System
// -----------------------------------------------
const canvas = document.getElementById('confetti-canvas');
const ctx = canvas.getContext('2d');
let confettiParticles = [];
let animationId;
const neoColors = ['#ffeb3b', '#ff4081', '#00e5ff', '#76ff03', '#ff9100'];

/** Keep canvas sized to the viewport */
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

/** A single confetti particle — neo-brutalist block style */
class Particle {
    constructor() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height - canvas.height;
        this.size = Math.random() * 12 + 8;
        this.speedX = Math.random() * 6 - 3;
        this.speedY = Math.random() * 5 + 3;
        this.color = neoColors[Math.floor(Math.random() * neoColors.length)];
        this.rotation = Math.random() * 360;
        this.rotationSpeed = Math.random() * 10 - 5;
    }
    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        this.rotation += this.rotationSpeed;
        // Loop particles back to the top
        if (this.y > canvas.height) {
            this.y = -20;
            this.x = Math.random() * canvas.width;
        }
    }
    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate((this.rotation * Math.PI) / 180);

        // Neo-Brutalism style confetti block
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);

        // Outline
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.strokeRect(-this.size / 2, -this.size / 2, this.size, this.size);

        ctx.restore();
    }
}

function startConfetti() {
    confettiParticles = [];
    for (let i = 0; i < 120; i++) {
        confettiParticles.push(new Particle());
    }
    animateConfetti();
}

function stopConfetti() {
    cancelAnimationFrame(animationId);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function animateConfetti() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    confettiParticles.forEach(p => {
        p.update();
        p.draw();
    });
    animationId = requestAnimationFrame(animateConfetti);
}

// -----------------------------------------------
// 3. CORE GAME LOGIC
// -----------------------------------------------
const emojis = ['👽', '👻', '🤖', '💩', '🦄', '🦖'];
let flippedCards = [];
let matchedPairs = 0;
let moves = 0;
let lockBoard = false;

// DOM references
const boardElement = document.getElementById('game-board');
const movesCountElement = document.getElementById('moves-count');
const modal = document.getElementById('completion-modal');
const finalMovesElement = document.getElementById('final-moves');
const restartBtn = document.getElementById('restart-btn');
const playAgainBtn = document.getElementById('play-again-btn');

/**
 * Initialise (or restart) the game:
 * — reset state
 * — build a shuffled deck
 * — render cards into the board
 */
function initGame() {
    boardElement.innerHTML = '';
    flippedCards = [];
    matchedPairs = 0;
    moves = 0;
    lockBoard = false;

    movesCountElement.textContent = moves;
    modal.classList.remove('active');
    stopConfetti();

    // Create pairs (12 cards total) and shuffle
    const deck = [...emojis, ...emojis];
    deck.sort(() => Math.random() - 0.5);

    // Bright colour palette for card faces
    const bgColors = [...neoColors, '#cddc39'];

    deck.forEach((emoji, index) => {
        const card = document.createElement('div');
        card.classList.add('card');
        card.dataset.emoji = emoji;

        const cardFront = document.createElement('div');
        cardFront.classList.add('card-face', 'card-front');
        cardFront.textContent = emoji;
        // Assign a colour to reveal when flipped
        const randomBg = bgColors[index % bgColors.length];
        cardFront.style.backgroundColor = '#fff'; // initially white
        cardFront.dataset.color = randomBg;

        const cardBack = document.createElement('div');
        cardBack.classList.add('card-face', 'card-back');

        card.appendChild(cardFront);
        card.appendChild(cardBack);

        card.addEventListener('click', () => flipCard(card));
        boardElement.appendChild(card);
    });
}

/**
 * Handle a card click:
 * — guard against invalid clicks
 * — flip the card
 * — check for a match when two are open
 */
function flipCard(card) {
    initAudio(); // Unlock audio on first gesture

    if (lockBoard) return;                       // board is busy
    if (card === flippedCards[0]) return;         // same card clicked twice
    if (card.classList.contains('matched')) return; // already matched

    card.classList.add('flipped');

    // Colourize the front face when flipped
    const front = card.querySelector('.card-front');
    front.style.backgroundColor = front.dataset.color;

    playSound('flip');
    flippedCards.push(card);

    if (flippedCards.length === 2) {
        moves++;
        movesCountElement.textContent = moves;
        checkForMatch();
    }
}

/** Compare the two flipped cards */
function checkForMatch() {
    const isMatch = flippedCards[0].dataset.emoji === flippedCards[1].dataset.emoji;
    isMatch ? disableCards() : unflipCards();
}

/** Lock matched cards face-up and check for win */
function disableCards() {
    flippedCards[0].classList.add('matched');
    flippedCards[1].classList.add('matched');

    playSound('match');

    matchedPairs++;
    flippedCards = [];

    if (matchedPairs === emojis.length) {
        setTimeout(showCompletion, 600);
    }
}

/** Flip mismatched cards back after a 1-second delay */
function unflipCards() {
    lockBoard = true;

    setTimeout(() => {
        playSound('mismatch');
    }, 500);

    setTimeout(() => {
        // Remove flipped style
        flippedCards[0].classList.remove('flipped');
        flippedCards[1].classList.remove('flipped');

        // Reset colours back to white after flip animation
        setTimeout(() => {
            flippedCards[0].querySelector('.card-front').style.backgroundColor = '#fff';
            flippedCards[1].querySelector('.card-front').style.backgroundColor = '#fff';
            flippedCards = [];
            lockBoard = false;
        }, 200);

    }, 1000);
}

/** Show the victory modal + confetti */
function showCompletion() {
    playSound('win');
    finalMovesElement.textContent = moves;
    modal.classList.add('active');
    startConfetti();
}

// -----------------------------------------------
// 4. EVENT LISTENERS
// -----------------------------------------------
restartBtn.addEventListener('click', initGame);
playAgainBtn.addEventListener('click', initGame);

// Start game on page load
window.addEventListener('DOMContentLoaded', initGame);
