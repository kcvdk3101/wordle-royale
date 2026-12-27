(function () {
  'use strict';

  const PROFILE_KEY = 'wordle_royale_profile_v1';
  const MUTE_KEY = 'wordle_royale_muted_v1';
  const FLIP_STAGGER_MS = 125;
  const FLIP_HALF_MS = 210;
  const FLIP_DURATION_MS = 420;

  const KEYBOARD_ROWS = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACKSPACE'],
  ];

  const SPEAKER_ON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
  const SPEAKER_OFF_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>';

  const {
    WORD_LENGTH,
    MAX_ATTEMPTS,
    ROW_MULTIPLIERS,
    calculatePayout,
    WordleGambleGame,
  } = window.WordleEngine;
  const Sound = window.WordleSound;

  // DOM References
  const chipsValueEl = document.getElementById('chips-value');
  const streakPillEl = document.getElementById('streak-pill');
  const streakValueEl = document.getElementById('streak-value');
  const bestValueEl = document.getElementById('best-value');
  const betValueEl = document.getElementById('bet-value');
  const betLockedBadgeEl = document.getElementById('bet-locked-badge');
  const payoutCueLabelEl = document.getElementById('payout-cue-label');
  const payoutCueValueEl = document.getElementById('payout-cue-value');
  const chipButtons = Array.from(document.querySelectorAll('.chip[data-bet]'));
  const reloadBtn = document.getElementById('reload-btn');
  const newHandBtn = document.getElementById('new-hand-btn');
  const soundToggleBtn = document.getElementById('sound-toggle');
  const soundIconEl = document.getElementById('sound-icon');
  const rulesBtn = document.getElementById('rules-btn');
  const rulesModal = document.getElementById('rules-modal');
  const rulesCloseBtn = document.getElementById('rules-close-btn');
  const boardEl = document.getElementById('board');
  const keyboardEl = document.getElementById('keyboard');
  const toastContainerEl = document.getElementById('toast-container');
  const confettiLayerEl = document.getElementById('confetti-layer');

  const resultModal = document.getElementById('result-modal');
  const resultCard = document.getElementById('result-card');
  const resultBadgeEl = document.getElementById('result-badge');
  const resultTitleEl = document.getElementById('result-title');
  const resultWordEl = document.getElementById('result-word');
  const resultBetEl = document.getElementById('result-bet');
  const resultMultiplierEl = document.getElementById('result-multiplier');
  const resultPayoutLabelEl = document.getElementById('result-payout-label');
  const resultPayoutEl = document.getElementById('result-payout');
  const resultBankrollEl = document.getElementById('result-bankroll');
  const modalNextBtn = document.getElementById('modal-next-btn');
  const modalReloadBtn = document.getElementById('modal-reload-btn');

  // State
  let game = null;
  let isRevealing = false;
  let displayedChips = 1000;
  let chipAnimFrame = null;
  const rowEls = [];
  const tileMatrix = [];
  const keyEls = new Map();

  function formatNumber(n) {
    return Number(n).toLocaleString('en-US');
  }

  function loadProfile() {
    try {
      const raw = window.localStorage.getItem(PROFILE_KEY);
      return WordleGambleGame.parseProfile(raw);
    } catch {
      return WordleGambleGame.parseProfile(null);
    }
  }

  function saveProfile() {
    try {
      window.localStorage.setItem(PROFILE_KEY, JSON.stringify(game.exportProfile()));
    } catch {
      // Ignore storage quota/privacy failures
    }
  }

  function loadMute() {
    try {
      return window.localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      return false;
    }
  }

  function saveMute(muted) {
    try {
      window.localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch {
      // Ignore storage failures
    }
  }

  function buildBoard() {
    boardEl.innerHTML = '';
    rowEls.length = 0;
    tileMatrix.length = 0;

    for (let r = 0; r < MAX_ATTEMPTS; r++) {
      const rowEl = document.createElement('div');
      rowEl.className = 'board-row';
      rowEl.setAttribute('role', 'row');
      rowEl.dataset.row = String(r);

      const tilesGroup = document.createElement('div');
      tilesGroup.className = 'tiles-group';

      const rowTiles = [];
      for (let c = 0; c < WORD_LENGTH; c++) {
        const tileEl = document.createElement('div');
        tileEl.className = 'tile';
        tileEl.setAttribute('role', 'gridcell');
        tileEl.dataset.row = String(r);
        tileEl.dataset.col = String(c);
        tilesGroup.appendChild(tileEl);
        rowTiles.push(tileEl);
      }

      const multEl = document.createElement('div');
      multEl.className = 'multiplier-tag';
      multEl.dataset.rowMultiplier = String(r);
      multEl.textContent = `${ROW_MULTIPLIERS[r]}\u00D7`;
      multEl.title = `Win on row ${r + 1} for ${ROW_MULTIPLIERS[r]}\u00D7 payout`;

      rowEl.appendChild(tilesGroup);
      rowEl.appendChild(multEl);
      boardEl.appendChild(rowEl);

      rowEls.push(rowEl);
      tileMatrix.push(rowTiles);
    }
  }

  function buildKeyboard() {
    keyboardEl.innerHTML = '';
    keyEls.clear();

    KEYBOARD_ROWS.forEach((row) => {
      const rowEl = document.createElement('div');
      rowEl.className = 'kb-row';

      row.forEach((key) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'kb-key';
        btn.dataset.key = key;

        if (key === 'ENTER') {
          btn.classList.add('is-wide');
          btn.textContent = 'ENTER';
          btn.setAttribute('aria-label', 'Submit guess');
        } else if (key === 'BACKSPACE') {
          btn.classList.add('is-wide');
          btn.innerHTML = '&#9003;';
          btn.setAttribute('aria-label', 'Delete letter');
        } else {
          btn.textContent = key;
          btn.setAttribute('aria-label', key);
        }

        btn.addEventListener('click', () => {
          btn.blur();
          handleVirtualKey(key);
        });

        rowEl.appendChild(btn);
        keyEls.set(key, btn);
      });

      keyboardEl.appendChild(rowEl);
    });
  }

  function flashPhysicalKey(key) {
    const btn = keyEls.get(key);
    if (!btn) return;
    btn.classList.add('is-pressed');
    window.setTimeout(() => {
      btn.classList.remove('is-pressed');
    }, 110);
  }

  function showToast(message, isError = false, duration = 1700) {
    toastContainerEl.innerHTML = '';
    const toast = document.createElement('div');
    toast.className = 'toast' + (isError ? ' is-error' : '');
    toast.textContent = message;
    toastContainerEl.appendChild(toast);

    window.setTimeout(() => {
      if (!toast.isConnected) return;
      toast.classList.add('is-leaving');
      window.setTimeout(() => {
        if (toast.isConnected) toast.remove();
      }, 220);
    }, duration);
  }

  function bumpChipsValue() {
    chipsValueEl.classList.remove('is-bumped');
    void chipsValueEl.offsetWidth;
    chipsValueEl.classList.add('is-bumped');
  }

  function animateChipsTo(target) {
    if (chipAnimFrame) {
      window.cancelAnimationFrame(chipAnimFrame);
      chipAnimFrame = null;
    }
    const start = displayedChips;
    const diff = target - start;
    if (diff === 0 || Math.abs(diff) < 1) {
      displayedChips = target;
      chipsValueEl.textContent = formatNumber(target);
      return;
    }
    if (diff > 0) {
      bumpChipsValue();
    }
    const duration = 520;
    const startTime = performance.now();

    function step(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      displayedChips = Math.round(start + diff * eased);
      chipsValueEl.textContent = formatNumber(displayedChips);
      if (progress < 1) {
        chipAnimFrame = window.requestAnimationFrame(step);
      } else {
        displayedChips = target;
        chipsValueEl.textContent = formatNumber(target);
        chipAnimFrame = null;
      }
    }

    chipAnimFrame = window.requestAnimationFrame(step);
  }

  function renderHud(animateChips = false) {
    if (animateChips) {
      animateChipsTo(game.chips);
    } else {
      if (chipAnimFrame) {
        window.cancelAnimationFrame(chipAnimFrame);
        chipAnimFrame = null;
      }
      displayedChips = game.chips;
      chipsValueEl.textContent = formatNumber(game.chips);
    }

    streakValueEl.textContent = formatNumber(game.streak);
    streakPillEl.classList.toggle('is-warm', game.streak >= 1);
    bestValueEl.textContent = formatNumber(game.bestPayout);
  }

  function renderBetControls() {
    betValueEl.textContent = formatNumber(game.bet);
    const locked = game.betLocked || game.status !== 'playing';
    betLockedBadgeEl.classList.toggle('hidden', !game.betLocked);

    const activeMult = game.getCurrentMultiplier();
    if (game.status === 'won') {
      payoutCueLabelEl.textContent = `${game.lastMultiplier}\u00D7`;
      payoutCueValueEl.textContent = `+${formatNumber(game.lastPayout)}`;
    } else if (game.status === 'lost') {
      payoutCueLabelEl.textContent = '0\u00D7';
      payoutCueValueEl.textContent = '0';
    } else {
      const attemptNum = game.guesses.length + 1;
      const potential = calculatePayout(game.bet, attemptNum);
      payoutCueLabelEl.textContent = `${activeMult}\u00D7`;
      payoutCueValueEl.textContent = formatNumber(potential);
    }

    const effectiveBankroll = game.betLocked ? game.chips + game.bet : game.chips;
    const isAllInBet = effectiveBankroll > 0 && game.bet === effectiveBankroll;

    chipButtons.forEach((btn) => {
      const raw = btn.dataset.bet;
      const isAllIn = raw === 'all';
      const amount = isAllIn ? game.chips : Number.parseInt(raw, 10);
      const unaffordable = amount <= 0 || amount > game.chips;
      btn.disabled = locked || unaffordable || isRevealing;

      const isActive = isAllIn
        ? isAllInBet
        : (!isAllInBet && game.bet === amount && effectiveBankroll > 0);
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });

    const canReload = game.chips === 0 && (!game.betLocked || game.status !== 'playing');
    reloadBtn.classList.toggle('hidden', !canReload);
  }

  function renderBoard(skipRevealRow = -1) {
    const activeRow = game.status === 'playing' ? game.guesses.length : -1;
    const wonRow = game.status === 'won' ? game.guesses.length - 1 : -1;

    for (let r = 0; r < MAX_ATTEMPTS; r++) {
      const rowEl = rowEls[r];
      const guessEntry = game.guesses[r];
      const isActive = r === activeRow;
      const isPassed = r < game.guesses.length && r !== wonRow;
      const isWon = r === wonRow;

      rowEl.classList.toggle('is-active', isActive);
      rowEl.classList.toggle('is-passed', isPassed);
      rowEl.classList.toggle('is-won-row', isWon);

      for (let c = 0; c < WORD_LENGTH; c++) {
        const tileEl = tileMatrix[r][c];
        if (r === skipRevealRow) continue;

        tileEl.className = 'tile';
        if (guessEntry) {
          const ch = guessEntry.word[c];
          const state = guessEntry.evaluation[c];
          tileEl.textContent = ch;
          tileEl.classList.add(`state-${state}`);
          tileEl.dataset.state = state;
        } else if (isActive && c < game.currentInput.length) {
          tileEl.textContent = game.currentInput[c];
          tileEl.classList.add('is-filled');
          tileEl.dataset.state = 'filled';
        } else if (isActive && c === game.currentInput.length && !isRevealing) {
          tileEl.innerHTML = '<span class="cursor-underline" aria-hidden="true"></span>';
          tileEl.classList.add('is-cursor');
          tileEl.dataset.state = 'empty';
        } else {
          tileEl.textContent = '';
          tileEl.dataset.state = 'empty';
        }
      }
    }
  }

  function renderKeyboard() {
    keyEls.forEach((btn, key) => {
      if (key === 'ENTER' || key === 'BACKSPACE') return;
      btn.classList.remove('state-correct', 'state-present', 'state-absent');
      const status = game.keyStatuses[key];
      if (status) {
        btn.classList.add(`state-${status}`);
        btn.dataset.state = status;
      } else {
        delete btn.dataset.state;
      }
    });
  }

  function renderAll(animateChips = false) {
    renderHud(animateChips);
    renderBetControls();
    renderBoard();
    renderKeyboard();
  }

  function shakeRow(rowIndex) {
    const rowEl = rowEls[rowIndex];
    if (!rowEl) return;
    rowEl.classList.remove('is-shaking');
    void rowEl.offsetWidth;
    rowEl.classList.add('is-shaking');
    window.setTimeout(() => rowEl.classList.remove('is-shaking'), 390);
  }

  function spawnConfetti() {
    confettiLayerEl.innerHTML = '';
    const colors = ['#1ab86a', '#ffb01f', '#ff5533', '#2563eb', '#ffd43b', '#ec4899'];
    const count = 64;
    for (let i = 0; i < count; i++) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      const left = Math.random() * 100;
      const drift = (Math.random() - 0.5) * 240;
      const spin = (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 540);
      const duration = 1.6 + Math.random() * 1.3;
      const delay = Math.random() * 0.3;

      piece.style.left = `${left}%`;
      piece.style.backgroundColor = colors[i % colors.length];
      piece.style.setProperty('--drift-x', `${drift}px`);
      piece.style.setProperty('--spin', `${spin}deg`);
      piece.style.setProperty('--fall-duration', `${duration}s`);
      piece.style.setProperty('--fall-delay', `${delay}s`);
      confettiLayerEl.appendChild(piece);
    }
    window.setTimeout(() => {
      confettiLayerEl.innerHTML = '';
    }, 3300);
  }

  function renderResultWordTiles(word) {
    resultWordEl.innerHTML = '';
    for (const ch of word) {
      const tile = document.createElement('span');
      tile.className = 'reveal-tile';
      tile.textContent = ch;
      resultWordEl.appendChild(tile);
    }
  }

  function openResultModal() {
    const isWin = game.status === 'won';
    resultCard.classList.toggle('is-loss', !isWin);
    renderResultWordTiles(game.answer);
    resultBetEl.textContent = formatNumber(game.bet);
    resultBankrollEl.textContent = formatNumber(game.chips);

    if (isWin) {
      const mult = game.lastMultiplier;
      resultBadgeEl.textContent = mult >= 5 ? 'Big payout' : (game.streak >= 2 ? `${game.streak} win streak` : 'Nice solve');
      resultTitleEl.textContent = mult >= 5 ? 'Jackpot!' : 'You won!';
      resultMultiplierEl.textContent = `${mult}\u00D7`;
      resultPayoutLabelEl.textContent = 'Payout';
      resultPayoutEl.textContent = `+${formatNumber(game.lastPayout)}`;
    } else {
      resultBadgeEl.textContent = 'Round over';
      resultTitleEl.textContent = 'So close!';
      resultMultiplierEl.textContent = '0\u00D7';
      resultPayoutLabelEl.textContent = 'Result';
      resultPayoutEl.textContent = `-${formatNumber(game.bet)}`;
    }

    const broke = game.chips === 0;
    modalReloadBtn.classList.toggle('hidden', !broke);
    modalNextBtn.textContent = broke ? 'New Table (0 Chips)' : 'Deal Next Hand';
    resultModal.classList.remove('hidden');
  }

  function closeResultModal() {
    resultModal.classList.add('hidden');
  }

  function openRulesModal() {
    rulesModal.classList.remove('hidden');
  }

  function closeRulesModal() {
    rulesModal.classList.add('hidden');
  }

  function renderSoundToggle() {
    const muted = Sound.isMuted();
    soundToggleBtn.setAttribute('aria-pressed', String(muted));
    soundToggleBtn.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
    soundIconEl.innerHTML = muted ? SPEAKER_OFF_SVG : SPEAKER_ON_SVG;
  }

  function handleSelectBet(raw) {
    if (isRevealing) return;
    if (game.status !== 'playing') return;

    const result = raw === 'all'
      ? game.selectAllIn()
      : game.selectBet(Number.parseInt(raw, 10));

    if (!result.ok) {
      Sound.playError();
      if (result.error === 'BET_LOCKED') {
        showToast('Bet is locked for this hand', true);
      } else if (result.error === 'NO_CHIPS') {
        showToast('Out of chips — Reload +500', true);
      } else {
        showToast('Not enough chips for that bet', true);
      }
      return;
    }

    Sound.playChip();
    renderBetControls();
  }

  function revealGuessRow(rowIndex, word, evaluation, outcome) {
    isRevealing = true;
    renderBetControls();

    const rowTiles = tileMatrix[rowIndex];
    const rowEl = rowEls[rowIndex];
    rowEl.classList.remove('is-active');

    for (let c = 0; c < WORD_LENGTH; c++) {
      const tileEl = rowTiles[c];
      const state = evaluation[c];
      const letter = word[c];

      window.setTimeout(() => {
        tileEl.classList.remove('is-filled', 'is-cursor');
        tileEl.classList.add('is-flipping');

        window.setTimeout(() => {
          tileEl.textContent = letter;
          tileEl.classList.add(`state-${state}`);
          tileEl.dataset.state = state;
          Sound.playFlip(state);
        }, FLIP_HALF_MS);

        window.setTimeout(() => {
          tileEl.classList.remove('is-flipping');
        }, FLIP_DURATION_MS + 20);
      }, c * FLIP_STAGGER_MS);
    }

    const totalRevealMs = (WORD_LENGTH - 1) * FLIP_STAGGER_MS + FLIP_DURATION_MS + 50;

    window.setTimeout(() => {
      isRevealing = false;
      renderBoard();
      renderKeyboard();

      if (outcome.status === 'won') {
        rowTiles.forEach((tileEl, idx) => {
          window.setTimeout(() => {
            tileEl.classList.add('is-winning');
          }, idx * 65);
        });
        Sound.playWin();
        spawnConfetti();
        renderHud(true);
        renderBetControls();
        saveProfile();
        window.setTimeout(openResultModal, 500);
      } else if (outcome.status === 'lost') {
        Sound.playLose();
        renderHud(false);
        renderBetControls();
        saveProfile();
        window.setTimeout(openResultModal, 340);
      } else {
        renderBetControls();
        saveProfile();
      }
    }, totalRevealMs);
  }

  function handleSubmit() {
    if (isRevealing || game.status !== 'playing') return;

    const wasLocked = game.betLocked;
    const rowIndex = game.guesses.length;
    const outcome = game.submitGuess();

    if (!outcome.ok) {
      Sound.playError();
      shakeRow(rowIndex);
      if (outcome.error === 'TOO_SHORT') {
        showToast('Not enough letters', true);
      } else if (outcome.error === 'INVALID_WORD') {
        showToast('Not in word list', true);
      } else if (outcome.error === 'NO_CHIPS') {
        showToast('Out of chips — Reload +500', true);
      }
      return;
    }

    if (!wasLocked && outcome.betLocked) {
      renderHud(false);
      showToast(`Bet locked: ${formatNumber(game.bet)} chips`, false, 1500);
    }
    saveProfile();
    revealGuessRow(rowIndex, outcome.word, outcome.evaluation, outcome);
  }

  function handleVirtualKey(key) {
    if (isRevealing) return;
    if (!rulesModal.classList.contains('hidden')) return;

    if (!resultModal.classList.contains('hidden')) {
      if (key === 'ENTER') {
        if (game.chips === 0) {
          handleReload(true);
        } else {
          handleNewHand();
        }
      }
      return;
    }

    if (key === 'ENTER') {
      handleSubmit();
    } else if (key === 'BACKSPACE') {
      const res = game.removeLetter();
      if (res.ok) {
        Sound.playKey();
        renderBoard();
      }
    } else if (/^[A-Z]$/.test(key)) {
      const res = game.addLetter(key);
      if (res.ok) {
        Sound.playKey();
        renderBoard();
      }
    }
  }

  function handleNewHand() {
    if (isRevealing) return;
    const forfeited = game.status === 'playing' && game.betLocked;
    closeResultModal();
    game.startNewRound();
    saveProfile();
    Sound.playChip();
    renderAll(false);
    if (forfeited) {
      showToast('New hand dealt — prior bet forfeited', false, 1900);
    } else {
      showToast('New hand dealt', false, 1200);
    }
  }

  function handleReload(startFreshRound = false) {
    if (isRevealing) return;
    const res = game.reloadChips();
    if (!res.ok) {
      Sound.playError();
      showToast('Reload available only at 0 chips', true);
      return;
    }
    closeResultModal();
    if (startFreshRound || game.status !== 'playing') {
      game.startNewRound();
    }
    saveProfile();
    Sound.playWin();
    renderAll(true);
    showToast('Reloaded +500 chips!', false, 1600);
  }

  function bindEvents() {
    chipButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        btn.blur();
        handleSelectBet(btn.dataset.bet);
      });
    });

    newHandBtn.addEventListener('click', () => {
      newHandBtn.blur();
      handleNewHand();
    });

    reloadBtn.addEventListener('click', () => {
      reloadBtn.blur();
      handleReload(true);
    });

    modalNextBtn.addEventListener('click', () => {
      modalNextBtn.blur();
      handleNewHand();
    });

    modalReloadBtn.addEventListener('click', () => {
      modalReloadBtn.blur();
      handleReload(true);
    });

    soundToggleBtn.addEventListener('click', () => {
      soundToggleBtn.blur();
      const nextMuted = !Sound.isMuted();
      Sound.setMuted(nextMuted);
      saveMute(nextMuted);
      renderSoundToggle();
      if (!nextMuted) Sound.playChip();
    });

    rulesBtn.addEventListener('click', () => {
      rulesBtn.blur();
      openRulesModal();
    });

    rulesCloseBtn.addEventListener('click', () => {
      rulesCloseBtn.blur();
      closeRulesModal();
    });

    rulesModal.addEventListener('click', (e) => {
      if (e.target === rulesModal) {
        closeRulesModal();
      }
    });

    resultModal.addEventListener('click', (e) => {
      if (e.target === resultModal) {
        closeResultModal();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'Escape') {
        if (!rulesModal.classList.contains('hidden')) {
          closeRulesModal();
          return;
        }
        if (!resultModal.classList.contains('hidden')) {
          closeResultModal();
          return;
        }
        return;
      }

      if (!rulesModal.classList.contains('hidden')) return;

      if (e.key === 'Enter') {
        e.preventDefault();
        flashPhysicalKey('ENTER');
        handleVirtualKey('ENTER');
        return;
      }

      if (e.key === 'Backspace') {
        e.preventDefault();
        flashPhysicalKey('BACKSPACE');
        handleVirtualKey('BACKSPACE');
        return;
      }

      if (/^[a-zA-Z]$/.test(e.key)) {
        const up = e.key.toUpperCase();
        flashPhysicalKey(up);
        handleVirtualKey(up);
      }
    });
  }

  function init() {
    const profile = loadProfile();
    Sound.setMuted(loadMute());
    game = new WordleGambleGame(profile);
    displayedChips = game.chips;

    buildBoard();
    buildKeyboard();
    bindEvents();
    renderSoundToggle();
    renderAll(false);
  }

  init();
})();
