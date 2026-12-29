(function () {
  'use strict';

  const PROFILE_KEY = 'wordle_royale_profile_v1';
  const META_KEY = 'wordle_royale_meta_v1';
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

  const Words = window.WordleWords;
  const Daily = window.WordleDaily;
  const {
    WORD_LENGTH,
    MAX_ATTEMPTS,
    getMultiplierForAttempt,
    calculatePayout,
    formatShareText,
    WordleGambleGame,
  } = window.WordleEngine;
  const Sound = window.WordleSound;

  // DOM References
  const modeCalendarBtn = document.getElementById('mode-calendar-btn');
  const modeLabelEl = document.getElementById('mode-label');
  const modeUnlimitedBtn = document.getElementById('mode-unlimited-btn');
  const unlimitedLabelEl = document.getElementById('unlimited-label');
  const chipsValueEl = document.getElementById('chips-value');
  const streakPillEl = document.getElementById('streak-pill');
  const streakValueEl = document.getElementById('streak-value');
  const betValueEl = document.getElementById('bet-value');
  const betLockedBadgeEl = document.getElementById('bet-locked-badge');
  const payoutCueLabelEl = document.getElementById('payout-cue-label');
  const payoutCueValueEl = document.getElementById('payout-cue-value');
  const hardBadgeEl = document.getElementById('hard-badge');
  const chipRackEl = document.querySelector('.chip-rack');
  const doubleBannerEl = document.getElementById('double-banner');
  const lengthPickerEl = document.getElementById('length-picker');
  const lengthButtons = Array.from(document.querySelectorAll('.len-btn[data-length]'));
  const chipButtons = Array.from(document.querySelectorAll('.chip[data-bet]'));
  const hintBtn = document.getElementById('hint-btn');
  const reloadBtn = document.getElementById('reload-btn');
  const newHandBtn = document.getElementById('new-hand-btn');
  const statsBtn = document.getElementById('stats-btn');
  const soundToggleBtn = document.getElementById('sound-toggle');
  const soundIconEl = document.getElementById('sound-icon');
  const rulesBtn = document.getElementById('rules-btn');
  const boardEl = document.getElementById('board');
  const keyboardEl = document.getElementById('keyboard');
  const toastContainerEl = document.getElementById('toast-container');
  const confettiLayerEl = document.getElementById('confetti-layer');

  // Calendar Modal
  const calendarModal = document.getElementById('calendar-modal');
  const calendarCloseBtn = document.getElementById('calendar-close-btn');
  const calPrevBtn = document.getElementById('cal-prev-btn');
  const calNextBtn = document.getElementById('cal-next-btn');
  const calendarMonthLabelEl = document.getElementById('calendar-month-label');
  const calendarGridEl = document.getElementById('calendar-grid');
  const calTodayBtn = document.getElementById('cal-today-btn');
  const calUnlimitedBtn = document.getElementById('cal-unlimited-btn');

  // Stats Modal
  const statsModal = document.getElementById('stats-modal');
  const statsCloseBtn = document.getElementById('stats-close-btn');
  const statPlayedEl = document.getElementById('stat-played');
  const statWinPctEl = document.getElementById('stat-win-pct');
  const statDailyStreakEl = document.getElementById('stat-daily-streak');
  const statDailyMaxEl = document.getElementById('stat-daily-max');
  const statBestPayoutEl = document.getElementById('stat-best-payout');
  const statsDistributionEl = document.getElementById('stats-distribution');

  // Result Modal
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
  const modalShareBtn = document.getElementById('modal-share-btn');
  const modalDoubleBtn = document.getElementById('modal-double-btn');
  const modalReloadBtn = document.getElementById('modal-reload-btn');
  const modalNextBtn = document.getElementById('modal-next-btn');

  // Rules Modal
  const rulesModal = document.getElementById('rules-modal');
  const rulesCloseBtn = document.getElementById('rules-close-btn');
  const hardModeToggle = document.getElementById('hard-mode-toggle');
  const rulesLadderEl = document.getElementById('rules-ladder');

  // State
  let game = null;
  let isRevealing = false;
  let displayedChips = 1000;
  let chipAnimFrame = null;
  let todayKey = Daily.formatDateKey(new Date());
  let calYear = new Date().getFullYear();
  let calMonthIndex = new Date().getMonth();
  let lastWinAttempt = -1;
  const rowEls = [];
  const multEls = [];
  const tileMatrix = [];
  const keyEls = new Map();

  function formatNumber(n) {
    return Number(n).toLocaleString('en-US');
  }

  function loadProfile() {
    try {
      return WordleGambleGame.parseProfile(window.localStorage.getItem(PROFILE_KEY));
    } catch {
      return WordleGambleGame.parseProfile(null);
    }
  }

  function loadMeta() {
    try {
      return WordleGambleGame.parseMeta(window.localStorage.getItem(META_KEY));
    } catch {
      return WordleGambleGame.parseMeta(null);
    }
  }

  function saveState() {
    try {
      window.localStorage.setItem(PROFILE_KEY, JSON.stringify(game.exportProfile()));
      window.localStorage.setItem(META_KEY, JSON.stringify(game.exportMeta()));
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

  function isAnyModalOpen() {
    return !rulesModal.classList.contains('hidden')
      || !calendarModal.classList.contains('hidden')
      || !statsModal.classList.contains('hidden');
  }

  function buildBoard() {
    const len = game.wordLength || WORD_LENGTH;
    boardEl.dataset.wordLength = String(len);
    boardEl.style.setProperty('--word-length', String(len));
    boardEl.innerHTML = '';
    rowEls.length = 0;
    multEls.length = 0;
    tileMatrix.length = 0;

    for (let r = 0; r < MAX_ATTEMPTS; r++) {
      const rowEl = document.createElement('div');
      rowEl.className = 'board-row';
      rowEl.setAttribute('role', 'row');
      rowEl.dataset.row = String(r);

      const tilesGroup = document.createElement('div');
      tilesGroup.className = 'tiles-group';

      const rowTiles = [];
      for (let c = 0; c < len; c++) {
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

      rowEl.appendChild(tilesGroup);
      rowEl.appendChild(multEl);
      boardEl.appendChild(rowEl);

      rowEls.push(rowEl);
      multEls.push(multEl);
      tileMatrix.push(rowTiles);
    }
  }

  function ensureBoardLength() {
    const currentCols = tileMatrix[0] ? tileMatrix[0].length : 0;
    if (currentCols !== game.wordLength) {
      buildBoard();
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

  function showToast(message, isError = false, duration = 1750) {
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
    if (diff > 0) bumpChipsValue();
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

    streakValueEl.textContent = formatNumber(game.dailyStreak);
    streakPillEl.classList.toggle('is-warm', game.dailyStreak >= 1);

    const isDailyActive = game.mode === 'daily' && !game.isDoubleOrNothing;
    const isUnlimitedActive = game.mode === 'unlimited' || game.isDoubleOrNothing;
    const displayDailyKey = game.dailyDateKey || todayKey;
    const isNarrow = window.innerWidth <= 480;
    const shortDate = Daily.formatDisplayDate(displayDailyKey);

    modeCalendarBtn.classList.toggle('is-active', isDailyActive);
    modeCalendarBtn.setAttribute('aria-pressed', String(isDailyActive));
    modeLabelEl.textContent = isNarrow ? shortDate : `Daily \u00B7 ${shortDate}`;

    modeUnlimitedBtn.classList.toggle('is-active', isUnlimitedActive && !game.isDoubleOrNothing);
    modeUnlimitedBtn.classList.toggle('is-double', game.isDoubleOrNothing);
    modeUnlimitedBtn.setAttribute('aria-pressed', String(isUnlimitedActive));
    unlimitedLabelEl.textContent = game.isDoubleOrNothing ? '2\u00D7 Bonus' : 'Play Unlimited';
  }

  function renderRulesLadder() {
    rulesLadderEl.innerHTML = '';
    for (let r = 1; r <= MAX_ATTEMPTS; r++) {
      const mult = getMultiplierForAttempt(r, game.hardMode);
      const row = document.createElement('div');
      row.className = 'ladder-row';
      row.innerHTML = `<span>Row ${r}</span><strong>${mult}\u00D7</strong>`;
      rulesLadderEl.appendChild(row);
    }
    hardModeToggle.checked = game.hardMode;
    hardModeToggle.disabled = game.betLocked && game.status === 'playing';
  }

  function renderBetControls() {
    betValueEl.textContent = formatNumber(game.bet);
    const locked = game.betLocked || game.status !== 'playing';
    betLockedBadgeEl.classList.toggle('hidden', !game.betLocked);
    hardBadgeEl.classList.toggle('hidden', !game.hardMode || game.isDoubleOrNothing);

    chipRackEl.classList.toggle('hidden', game.isDoubleOrNothing);
    doubleBannerEl.classList.toggle('hidden', !game.isDoubleOrNothing);

    const lengthLocked = game.mode === 'daily'
      || game.isDoubleOrNothing
      || (game.betLocked && game.status === 'playing')
      || isRevealing;
    lengthPickerEl.classList.toggle('is-locked', lengthLocked);
    lengthPickerEl.title = game.mode === 'daily'
      ? 'Daily mode is always 5 letters'
      : (game.betLocked && game.status === 'playing' ? 'Finish this hand to change word length' : 'Choose word length (4, 5, or 6 letters)');
    lengthButtons.forEach((btn) => {
      const len = Number.parseInt(btn.dataset.length, 10);
      const active = len === game.wordLength;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
      btn.disabled = lengthLocked;
    });

    const activeMult = game.getCurrentMultiplier();
    if (game.status === 'won') {
      payoutCueLabelEl.textContent = `${game.lastMultiplier}\u00D7`;
      payoutCueValueEl.textContent = `+${formatNumber(game.lastPayout)}`;
    } else if (game.status === 'lost') {
      payoutCueLabelEl.textContent = '0\u00D7';
      payoutCueValueEl.textContent = '0';
    } else if (game.isDoubleOrNothing) {
      payoutCueLabelEl.textContent = '2\u00D7';
      payoutCueValueEl.textContent = formatNumber(game.bet * 2);
    } else {
      const attemptNum = game.guesses.length + 1;
      const potential = calculatePayout(game.bet, attemptNum, game.hardMode);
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

    const canHint = game.status === 'playing' && game.betLocked && !game.hintUsed && !isRevealing;
    hintBtn.classList.toggle('hidden', !canHint);
    if (canHint) {
      const cost = game.getHintCost();
      hintBtn.textContent = `Hint \u2212${formatNumber(cost)}`;
      hintBtn.disabled = game.chips < cost;
    }

    const canReload = game.chips === 0 && (!game.betLocked || game.status !== 'playing');
    reloadBtn.classList.toggle('hidden', !canReload);

    if (game.mode === 'daily' && game.status !== 'playing') {
      newHandBtn.textContent = 'Play Unlimited';
    } else if (game.isDoubleOrNothing && game.status === 'playing') {
      newHandBtn.textContent = 'Fold Hand';
    } else {
      newHandBtn.textContent = 'New Hand';
    }
  }

  function renderBoard(skipRevealRow = -1) {
    ensureBoardLength();
    const len = game.wordLength;
    const activeRow = game.status === 'playing' ? game.guesses.length : -1;
    const wonRow = game.status === 'won' ? game.guesses.length - 1 : -1;

    for (let r = 0; r < MAX_ATTEMPTS; r++) {
      const rowEl = rowEls[r];
      const multEl = multEls[r];
      const hiddenRow = r >= game.maxAttempts;
      rowEl.classList.toggle('hidden', hiddenRow);
      if (hiddenRow) continue;

      const rowMult = game.getRowMultiplier(r + 1);
      multEl.textContent = `${rowMult}\u00D7`;
      multEl.title = `Win on row ${r + 1} for ${rowMult}\u00D7 payout`;

      const guessEntry = game.guesses[r];
      const isActive = r === activeRow;
      const isPassed = r < game.guesses.length && r !== wonRow;
      const isWon = r === wonRow;

      rowEl.classList.toggle('is-active', isActive);
      rowEl.classList.toggle('is-passed', isPassed);
      rowEl.classList.toggle('is-won-row', isWon);

      for (let c = 0; c < len; c++) {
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
    renderRulesLadder();
  }

  function renderCalendar() {
    todayKey = Daily.formatDateKey(new Date());
    const todayParsed = Daily.parseDateKey(todayKey);
    const data = Daily.buildCalendarMonth(calYear, calMonthIndex, todayKey, game.dailyHistory);
    calendarMonthLabelEl.textContent = data.label;

    const atCurrentMonth = todayParsed
      && calYear === todayParsed.year
      && calMonthIndex === todayParsed.monthIndex;
    calNextBtn.disabled = Boolean(atCurrentMonth);

    calendarGridEl.innerHTML = '';
    for (let i = 0; i < data.leadingBlanks; i++) {
      const blank = document.createElement('div');
      blank.className = 'cal-blank';
      calendarGridEl.appendChild(blank);
    }

    for (const dayInfo of data.days) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cal-day';
      btn.textContent = String(dayInfo.day);
      btn.dataset.dateKey = dayInfo.dateKey;
      btn.disabled = dayInfo.isFuture;

      if (dayInfo.isToday) btn.classList.add('is-today');
      if (game.mode === 'daily' && game.dailyDateKey === dayInfo.dateKey) {
        btn.classList.add('is-selected');
      }
      if (dayInfo.status === 'won') {
        btn.classList.add('is-won');
        btn.setAttribute('aria-label', `${dayInfo.displayDate} Won`);
        const dot = document.createElement('span');
        dot.className = 'cal-status-dot';
        btn.appendChild(dot);
      } else if (dayInfo.status === 'lost') {
        btn.classList.add('is-lost');
        btn.setAttribute('aria-label', `${dayInfo.displayDate} Missed`);
        const dot = document.createElement('span');
        dot.className = 'cal-status-dot';
        btn.appendChild(dot);
      } else {
        btn.setAttribute('aria-label', dayInfo.displayDate);
      }

      btn.addEventListener('click', () => {
        btn.blur();
        selectDailyDate(dayInfo.dateKey);
      });
      calendarGridEl.appendChild(btn);
    }
  }

  function renderStats() {
    const winPct = game.gamesPlayed > 0
      ? Math.round((game.gamesWon / game.gamesPlayed) * 100)
      : 0;
    statPlayedEl.textContent = formatNumber(game.gamesPlayed);
    statWinPctEl.textContent = `${winPct}%`;
    statDailyStreakEl.textContent = formatNumber(game.dailyStreak);
    statDailyMaxEl.textContent = formatNumber(game.maxDailyStreak);
    statBestPayoutEl.textContent = formatNumber(game.bestPayout);

    const maxCount = Math.max(1, ...game.guessDistribution);
    statsDistributionEl.innerHTML = '';
    for (let i = 0; i < MAX_ATTEMPTS; i++) {
      const count = game.guessDistribution[i] || 0;
      const pct = Math.max(8, Math.round((count / maxCount) * 100));
      const row = document.createElement('div');
      row.className = 'dist-row';

      const label = document.createElement('span');
      label.className = 'dist-label';
      label.textContent = String(i + 1);

      const track = document.createElement('div');
      track.className = 'dist-track';

      const bar = document.createElement('div');
      bar.className = 'dist-bar' + (lastWinAttempt === i + 1 && count > 0 ? ' is-highlight' : '');
      bar.style.width = `${pct}%`;
      bar.textContent = String(count);

      track.appendChild(bar);
      row.appendChild(label);
      row.appendChild(track);
      statsDistributionEl.appendChild(row);
    }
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
    resultWordEl.dataset.wordLength = String(word.length);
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
      if (game.isDoubleOrNothing) {
        resultBadgeEl.textContent = 'Double or Nothing';
        resultTitleEl.textContent = 'Double Jackpot!';
      } else if (game.mode === 'daily') {
        resultBadgeEl.textContent = `Daily Streak ${game.dailyStreak}`;
        resultTitleEl.textContent = mult >= 5 ? 'Daily Jackpot!' : 'Daily Cleared!';
      } else {
        resultBadgeEl.textContent = mult >= 5 ? 'Big payout' : (game.streak >= 2 ? `${game.streak} win streak` : 'Nice solve');
        resultTitleEl.textContent = mult >= 5 ? 'Jackpot!' : 'You won!';
      }
      resultMultiplierEl.textContent = `${mult}\u00D7`;
      resultPayoutLabelEl.textContent = 'Payout';
      resultPayoutEl.textContent = `+${formatNumber(game.lastPayout)}`;
    } else {
      resultBadgeEl.textContent = game.mode === 'daily' ? 'Daily over' : (game.isDoubleOrNothing ? 'Double busted' : 'Round over');
      resultTitleEl.textContent = game.isDoubleOrNothing ? 'House wins!' : 'So close!';
      resultMultiplierEl.textContent = '0\u00D7';
      resultPayoutLabelEl.textContent = 'Result';
      resultPayoutEl.textContent = `-${formatNumber(game.bet)}`;
    }

    modalShareBtn.textContent = 'Share Result';
    const canDouble = isWin && game.lastPayout > 0 && game.chips >= game.lastPayout;
    modalDoubleBtn.classList.toggle('hidden', !canDouble);
    if (canDouble) {
      modalDoubleBtn.textContent = `Double or Nothing (Win ${formatNumber(game.lastPayout * 2)})`;
    }

    const broke = game.chips === 0;
    modalReloadBtn.classList.toggle('hidden', !broke);
    if (broke) {
      modalNextBtn.textContent = 'Play Unlimited (0 Chips)';
    } else if (game.mode === 'daily') {
      modalNextBtn.textContent = 'Play Unlimited';
    } else {
      modalNextBtn.textContent = 'Deal Next Hand';
    }

    resultModal.classList.remove('hidden');
  }

  function closeResultModal() {
    resultModal.classList.add('hidden');
  }

  function openCalendarModal() {
    const active = game.dailyDateKey ? Daily.parseDateKey(game.dailyDateKey) : Daily.parseDateKey(Daily.formatDateKey(new Date()));
    if (active) {
      calYear = active.year;
      calMonthIndex = active.monthIndex;
    }
    renderCalendar();
    calendarModal.classList.remove('hidden');
  }

  function closeCalendarModal() {
    calendarModal.classList.add('hidden');
  }

  function openStatsModal() {
    renderStats();
    statsModal.classList.remove('hidden');
  }

  function closeStatsModal() {
    statsModal.classList.add('hidden');
  }

  function openRulesModal() {
    renderRulesLadder();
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

  function selectDailyDate(dateKey) {
    if (isRevealing) return;
    closeCalendarModal();
    closeResultModal();
    const dailyAnswer = Daily.getDailyWord(dateKey, Words.ANSWER_WORDS);
    const res = game.startDailyRound(dateKey, dailyAnswer);
    saveState();
    Sound.playChip();
    renderAll(false);
    const display = Daily.formatDisplayDate(dateKey);
    if (res.completed) {
      showToast(`Daily ${display} completed (${res.status === 'won' ? 'Won' : 'Missed'})`, false, 1800);
    } else {
      showToast(`Daily · ${display}`, false, 1400);
    }
  }

  function switchToUnlimited(forfeitMsg) {
    if (isRevealing) return;
    const forfeited = game.status === 'playing' && game.betLocked;
    closeCalendarModal();
    closeResultModal();
    game.startUnlimitedRound();
    saveState();
    Sound.playChip();
    renderAll(false);
    if (forfeited) {
      showToast(forfeitMsg || 'New hand dealt — prior bet forfeited', false, 1900);
    } else {
      showToast('Unlimited mode · New hand dealt', false, 1300);
    }
  }

  function handleDoubleOrNothing() {
    if (isRevealing) return;
    const res = game.startDoubleOrNothing();
    if (!res.ok) {
      Sound.playError();
      showToast('Not enough chips to double', true);
      return;
    }
    closeResultModal();
    saveState();
    Sound.playChip();
    renderAll(false);
    showToast(`Double or Nothing! Stake: ${formatNumber(res.bet)}`, false, 1800);
  }

  function handleUseHint() {
    if (isRevealing) return;
    const res = game.useHint();
    if (!res.ok) {
      Sound.playError();
      if (res.error === 'NO_CHIPS') {
        showToast(`Need ${formatNumber(res.cost)} chips for a hint`, true);
      } else if (res.error === 'HINT_USED') {
        showToast('Hint already used this hand', true);
      } else if (res.error === 'NO_HINTS_LEFT') {
        showToast('No wrong letters left to eliminate', true);
      }
      return;
    }
    saveState();
    Sound.playHint();
    renderHud(false);
    renderBetControls();
    renderKeyboard();
    showToast(`Removed: ${res.eliminated.join(', ')}`, false, 2100);
  }

  async function handleShareResult() {
    const shareText = formatShareText({
      mode: game.mode,
      dailyDateKey: game.dailyDateKey,
      dailyNumber: game.dailyDateKey ? Daily.getDailyNumber(game.dailyDateKey) : undefined,
      guesses: game.guesses,
      maxAttempts: game.maxAttempts,
      won: game.status === 'won',
      multiplier: game.lastMultiplier,
      payout: game.lastPayout,
      bet: game.bet,
      streak: game.mode === 'daily' ? game.dailyStreak : game.streak,
      hardMode: game.hardMode,
      isDoubleOrNothing: game.isDoubleOrNothing,
    });

    let copied = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(shareText);
        copied = true;
      } catch {
        copied = false;
      }
    }
    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = shareText;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        ta.remove();
      } catch {
        copied = false;
      }
    }

    if (copied) {
      modalShareBtn.textContent = 'Copied!';
      showToast('Result copied to clipboard', false, 1600);
      window.setTimeout(() => {
        if (modalShareBtn.isConnected) modalShareBtn.textContent = 'Share Result';
      }, 1800);
    } else {
      showToast('Copy unavailable in this browser', true);
    }
  }

  function handleSelectBet(raw) {
    if (isRevealing || game.status !== 'playing') return;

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

    const len = word.length;
    const rowTiles = tileMatrix[rowIndex];
    const rowEl = rowEls[rowIndex];
    rowEl.classList.remove('is-active');

    let correctStreak = 0;
    for (let c = 0; c < len; c++) {
      const tileEl = rowTiles[c];
      const state = evaluation[c];
      const letter = word[c];
      const stepIndex = state === 'correct' ? correctStreak++ : (state === 'present' ? c : 0);

      window.setTimeout(() => {
        tileEl.classList.remove('is-filled', 'is-cursor');
        tileEl.classList.add('is-flipping');

        window.setTimeout(() => {
          tileEl.textContent = letter;
          tileEl.classList.add(`state-${state}`);
          tileEl.dataset.state = state;
          Sound.playFlip(state, stepIndex);
        }, FLIP_HALF_MS);

        window.setTimeout(() => {
          tileEl.classList.remove('is-flipping');
        }, FLIP_DURATION_MS + 20);
      }, c * FLIP_STAGGER_MS);
    }

    const totalRevealMs = (len - 1) * FLIP_STAGGER_MS + FLIP_DURATION_MS + 50;

    window.setTimeout(() => {
      isRevealing = false;
      renderBoard();
      renderKeyboard();

      if (outcome.status === 'won') {
        lastWinAttempt = outcome.attempt;
        rowTiles.forEach((tileEl, idx) => {
          window.setTimeout(() => {
            tileEl.classList.add('is-winning');
          }, idx * 65);
        });
        Sound.playWin(game.mode === 'daily' ? game.dailyStreak : game.streak);
        spawnConfetti();
        renderHud(true);
        renderBetControls();
        renderRulesLadder();
        saveState();
        window.setTimeout(openResultModal, 500);
      } else if (outcome.status === 'lost') {
        Sound.playLose();
        renderHud(false);
        renderBetControls();
        renderRulesLadder();
        saveState();
        window.setTimeout(openResultModal, 340);
      } else {
        renderBetControls();
        renderRulesLadder();
        saveState();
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
      } else if (outcome.error === 'HARD_MODE_REQUIRED') {
        showToast(outcome.message || 'Use revealed hints (Hard Mode)', true, 2000);
      } else if (outcome.error === 'NO_CHIPS') {
        showToast('Out of chips — Reload +500', true);
      }
      return;
    }

    if (!wasLocked && outcome.betLocked) {
      renderHud(false);
      showToast(`Bet locked: ${formatNumber(game.bet)} chips`, false, 1500);
    }
    saveState();
    revealGuessRow(rowIndex, outcome.word, outcome.evaluation, outcome);
  }

  function handleVirtualKey(key) {
    if (isRevealing || isAnyModalOpen()) return;

    if (!resultModal.classList.contains('hidden')) {
      if (key === 'ENTER') {
        if (game.chips === 0) {
          handleReload(true);
        } else {
          switchToUnlimited();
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
      game.startUnlimitedRound();
    }
    saveState();
    Sound.playWin(1);
    renderAll(true);
    showToast('Reloaded +500 chips!', false, 1600);
  }

  function handleSelectLength(len) {
    if (isRevealing) return;
    if (game.mode === 'daily') {
      Sound.playError();
      showToast('Daily mode is always 5 letters', true);
      return;
    }
    if (len === game.wordLength) return;
    const res = game.setWordLength(len);
    if (!res.ok) {
      Sound.playError();
      if (res.error === 'BET_LOCKED') {
        showToast('Finish this hand to change word length', true);
      }
      return;
    }
    buildBoard();
    saveState();
    Sound.playChip();
    renderAll(false);
    showToast(`${len}-letter Unlimited mode`, false, 1400);
  }

  function bindEvents() {
    lengthButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        btn.blur();
        handleSelectLength(Number.parseInt(btn.dataset.length, 10));
      });
    });

    modeCalendarBtn.addEventListener('click', () => {
      modeCalendarBtn.blur();
      openCalendarModal();
    });

    modeUnlimitedBtn.addEventListener('click', () => {
      modeUnlimitedBtn.blur();
      if (game.mode === 'daily' || game.status !== 'playing') {
        switchToUnlimited();
      } else {
        showToast('Already in Unlimited mode', false, 1200);
      }
    });

    window.addEventListener('resize', () => {
      renderHud(false);
    });

    calendarCloseBtn.addEventListener('click', () => {
      calendarCloseBtn.blur();
      closeCalendarModal();
    });

    calPrevBtn.addEventListener('click', () => {
      calMonthIndex -= 1;
      if (calMonthIndex < 0) {
        calMonthIndex = 11;
        calYear -= 1;
      }
      renderCalendar();
    });

    calNextBtn.addEventListener('click', () => {
      calMonthIndex += 1;
      if (calMonthIndex > 11) {
        calMonthIndex = 0;
        calYear += 1;
      }
      renderCalendar();
    });

    calTodayBtn.addEventListener('click', () => {
      calTodayBtn.blur();
      selectDailyDate(Daily.formatDateKey(new Date()));
    });

    calUnlimitedBtn.addEventListener('click', () => {
      calUnlimitedBtn.blur();
      switchToUnlimited();
    });

    statsBtn.addEventListener('click', () => {
      statsBtn.blur();
      openStatsModal();
    });

    statsCloseBtn.addEventListener('click', () => {
      statsCloseBtn.blur();
      closeStatsModal();
    });

    chipButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        btn.blur();
        handleSelectBet(btn.dataset.bet);
      });
    });

    hintBtn.addEventListener('click', () => {
      hintBtn.blur();
      handleUseHint();
    });

    newHandBtn.addEventListener('click', () => {
      newHandBtn.blur();
      switchToUnlimited();
    });

    reloadBtn.addEventListener('click', () => {
      reloadBtn.blur();
      handleReload(true);
    });

    modalShareBtn.addEventListener('click', () => {
      modalShareBtn.blur();
      handleShareResult();
    });

    modalDoubleBtn.addEventListener('click', () => {
      modalDoubleBtn.blur();
      handleDoubleOrNothing();
    });

    modalNextBtn.addEventListener('click', () => {
      modalNextBtn.blur();
      switchToUnlimited();
    });

    modalReloadBtn.addEventListener('click', () => {
      modalReloadBtn.blur();
      handleReload(true);
    });

    hardModeToggle.addEventListener('change', () => {
      const res = game.setHardMode(hardModeToggle.checked);
      if (!res.ok) {
        hardModeToggle.checked = game.hardMode;
        Sound.playError();
        showToast('Finish this hand before changing Hard Mode', true);
        return;
      }
      saveState();
      Sound.playChip();
      renderBetControls();
      renderBoard();
      renderRulesLadder();
      showToast(game.hardMode ? 'Hard Mode ON (+0.5\u00D7 bonus)' : 'Hard Mode OFF', false, 1500);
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

    [calendarModal, statsModal, rulesModal, resultModal].forEach((modal) => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.add('hidden');
      });
    });

    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'Escape') {
        if (!calendarModal.classList.contains('hidden')) return closeCalendarModal();
        if (!statsModal.classList.contains('hidden')) return closeStatsModal();
        if (!rulesModal.classList.contains('hidden')) return closeRulesModal();
        if (!resultModal.classList.contains('hidden')) return closeResultModal();
        return;
      }

      if (isAnyModalOpen()) return;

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
    const meta = loadMeta();
    Sound.setMuted(loadMute());
    game = new WordleGambleGame(Object.assign({}, profile, meta));
    displayedChips = game.chips;

    // Default to today's Daily mode; auto-switch to Unlimited if today's Daily is already finished
    todayKey = Daily.formatDateKey(new Date());
    const dailyAlreadyDone = game.shouldStartInUnlimited(todayKey);
    if (dailyAlreadyDone) {
      game.startUnlimitedRound();
    } else {
      const dailyAnswer = Daily.getDailyWord(todayKey, Words.ANSWER_WORDS);
      game.startDailyRound(todayKey, dailyAnswer);
    }

    buildBoard();
    buildKeyboard();
    bindEvents();
    renderSoundToggle();
    renderAll(false);

    if (dailyAlreadyDone) {
      showToast(`Today's Daily done — playing Unlimited`, false, 2000);
    }
  }

  init();
})();
