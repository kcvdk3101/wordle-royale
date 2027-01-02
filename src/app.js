(function () {
  'use strict';

  const PROFILE_KEY = 'wordle_royale_profile_v1';
  const META_KEY = 'wordle_royale_meta_v1';
  const MUTE_KEY = 'wordle_royale_muted_v1';
  const LANG_KEY = 'wordle_royale_lang_v1';
  const ONBOARDED_KEY = 'wordle_royale_onboarded_v1';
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
  const Meanings = window.WordleMeanings;
  const I18n = window.WordleI18n;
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
  const chipsLabelEl = document.getElementById('chips-label');
  const chipsValueEl = document.getElementById('chips-value');
  const streakPillEl = document.getElementById('streak-pill');
  const streakLabelEl = document.getElementById('streak-label');
  const streakValueEl = document.getElementById('streak-value');
  const langToggleBtn = document.getElementById('lang-toggle');
  const betLabelEl = document.getElementById('bet-label');
  const betValueEl = document.getElementById('bet-value');
  const betLockedBadgeEl = document.getElementById('bet-locked-badge');
  const payoutCueEl = document.getElementById('payout-cue');
  const payoutCueLabelEl = document.getElementById('payout-cue-label');
  const payoutCueValueEl = document.getElementById('payout-cue-value');
  const hardBadgeEl = document.getElementById('hard-badge');
  const chipRackEl = document.querySelector('.chip-rack');
  const allInBtn = document.getElementById('all-in-btn');
  const doubleBannerEl = document.getElementById('double-banner');
  const lengthPickerEl = document.getElementById('length-picker');
  const lenPrefixEl = document.getElementById('len-prefix');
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
  const calendarTitleEl = document.getElementById('calendar-title');
  const calendarCloseBtn = document.getElementById('calendar-close-btn');
  const calPrevBtn = document.getElementById('cal-prev-btn');
  const calNextBtn = document.getElementById('cal-next-btn');
  const calendarMonthLabelEl = document.getElementById('calendar-month-label');
  const calWeekdaysEl = document.getElementById('cal-weekdays');
  const calendarGridEl = document.getElementById('calendar-grid');
  const calWonLabelEl = document.getElementById('cal-won-label');
  const calLostLabelEl = document.getElementById('cal-lost-label');
  const calTodayLabelEl = document.getElementById('cal-today-label');
  const calTodayBtn = document.getElementById('cal-today-btn');
  const calUnlimitedBtn = document.getElementById('cal-unlimited-btn');

  // Stats Modal
  const statsModal = document.getElementById('stats-modal');
  const statsTitleEl = document.getElementById('stats-title');
  const statsCloseBtn = document.getElementById('stats-close-btn');
  const statPlayedEl = document.getElementById('stat-played');
  const statPlayedLabelEl = document.getElementById('stat-played-label');
  const statWinPctEl = document.getElementById('stat-win-pct');
  const statWinPctLabelEl = document.getElementById('stat-win-pct-label');
  const statDailyStreakEl = document.getElementById('stat-daily-streak');
  const statDailyStreakLabelEl = document.getElementById('stat-daily-streak-label');
  const statDailyMaxEl = document.getElementById('stat-daily-max');
  const statDailyMaxLabelEl = document.getElementById('stat-daily-max-label');
  const statBestPayoutLabelEl = document.getElementById('stat-best-payout-label');
  const statBestPayoutEl = document.getElementById('stat-best-payout');
  const statDistLabelEl = document.getElementById('stat-dist-label');
  const statsDistributionEl = document.getElementById('stats-distribution');

  // Result Modal
  const resultModal = document.getElementById('result-modal');
  const resultCard = document.getElementById('result-card');
  const resultBadgeEl = document.getElementById('result-badge');
  const resultTitleEl = document.getElementById('result-title');
  const resultWordLabelEl = document.getElementById('result-word-label');
  const resultWordEl = document.getElementById('result-word');
  const resultMeaningEl = document.getElementById('result-meaning');
  const resultWagerLabelEl = document.getElementById('result-wager-label');
  const resultBetEl = document.getElementById('result-bet');
  const resultMultLabelEl = document.getElementById('result-mult-label');
  const resultMultiplierEl = document.getElementById('result-multiplier');
  const resultPayoutLabelEl = document.getElementById('result-payout-label');
  const resultPayoutEl = document.getElementById('result-payout');
  const resultBankLabelEl = document.getElementById('result-bank-label');
  const resultBankrollEl = document.getElementById('result-bankroll');
  const modalShareBtn = document.getElementById('modal-share-btn');
  const modalDoubleBtn = document.getElementById('modal-double-btn');
  const modalReloadBtn = document.getElementById('modal-reload-btn');
  const modalNextBtn = document.getElementById('modal-next-btn');

  // Rules Modal
  const rulesModal = document.getElementById('rules-modal');
  const rulesTitleEl = document.getElementById('rules-title');
  const rulesCloseBtn = document.getElementById('rules-close-btn');
  const rulesIntroEl = document.getElementById('rules-intro');
  const legendCorrectEl = document.getElementById('legend-correct');
  const legendPresentEl = document.getElementById('legend-present');
  const legendAbsentEl = document.getElementById('legend-absent');
  const hardModeTitleEl = document.getElementById('hard-mode-title');
  const hardModeDescEl = document.getElementById('hard-mode-desc');
  const hardModeToggle = document.getElementById('hard-mode-toggle');
  const ladderTitleEl = document.getElementById('ladder-title');
  const rulesLadderEl = document.getElementById('rules-ladder');
  const rulesFootnoteEl = document.getElementById('rules-footnote');
  const replayTourBtn = document.getElementById('replay-tour-btn');

  // Spotlight Tour
  const tourOverlay = document.getElementById('tour-overlay');
  const tourSpotlightEl = document.getElementById('tour-spotlight');
  const tourCardEl = document.getElementById('tour-card');
  const tourStepBadgeEl = document.getElementById('tour-step-badge');
  const tourSkipBtn = document.getElementById('tour-skip-btn');
  const tourTitleEl = document.getElementById('tour-title');
  const tourDescEl = document.getElementById('tour-desc');
  const tourDemoEl = document.getElementById('tour-demo');
  const tourDemoCorrectEl = document.getElementById('tour-demo-correct');
  const tourDemoPresentEl = document.getElementById('tour-demo-present');
  const tourDemoAbsentEl = document.getElementById('tour-demo-absent');
  const tourPrevBtn = document.getElementById('tour-prev-btn');
  const tourNextBtn = document.getElementById('tour-next-btn');

  const TOUR_STEPS = [
    { selector: '.bet-strip', titleKey: 'tour1Title', descKey: 'tour1Desc', showDemo: false },
    { selector: '#board', titleKey: 'tour2Title', descKey: 'tour2Desc', showDemo: true },
    { selector: '.mode-switch', titleKey: 'tour3Title', descKey: 'tour3Desc', showDemo: false },
  ];

  // State
  let game = null;
  let currentLang = I18n.DEFAULT_LANG;
  let isRevealing = false;
  let displayedChips = 1000;
  let chipAnimFrame = null;
  let todayKey = Daily.formatDateKey(new Date());
  let calYear = new Date().getFullYear();
  let calMonthIndex = new Date().getMonth();
  let lastWinAttempt = -1;
  let tourStepIndex = 0;
  let tourActive = false;
  const rowEls = [];
  const multEls = [];
  const tileMatrix = [];
  const keyEls = new Map();

  function t(key, params) {
    return I18n.t(currentLang, key, params);
  }

  function formatNumber(n) {
    return Number(n).toLocaleString('en-US');
  }

  function loadLang() {
    try {
      return I18n.resolveLang(window.localStorage.getItem(LANG_KEY));
    } catch {
      return I18n.DEFAULT_LANG;
    }
  }

  function saveLang(lang) {
    try {
      window.localStorage.setItem(LANG_KEY, lang);
    } catch {
      // Ignore storage failures
    }
  }

  function hasCompletedOnboarding() {
    try {
      return window.localStorage.getItem(ONBOARDED_KEY) === '1';
    } catch {
      return true;
    }
  }

  function markOnboarded() {
    try {
      window.localStorage.setItem(ONBOARDED_KEY, '1');
    } catch {
      // Ignore storage failures
    }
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

  function isAnyBlockingModalOpen() {
    return tourActive
      || !rulesModal.classList.contains('hidden')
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
          btn.setAttribute('aria-label', t('enterAria'));
        } else if (key === 'BACKSPACE') {
          btn.classList.add('is-wide');
          btn.innerHTML = '&#9003;';
          btn.setAttribute('aria-label', t('backspaceAria'));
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

  function applyStaticTranslations() {
    document.documentElement.lang = currentLang;

    // Header
    langToggleBtn.textContent = currentLang.toUpperCase();
    langToggleBtn.title = t('langSwitchTitle');
    langToggleBtn.setAttribute('aria-label', t('langSwitchAria'));
    modeCalendarBtn.title = t('calendarBtnTitle');
    modeCalendarBtn.setAttribute('aria-label', t('calendarBtnTitle'));
    modeUnlimitedBtn.title = t('unlimitedBtnTitle');
    modeUnlimitedBtn.setAttribute('aria-label', t('unlimitedBtnTitle'));
    chipsLabelEl.textContent = t('chipsLabel');
    streakLabelEl.textContent = t('dailyStreakLabel');
    streakPillEl.title = t('dailyStreakLabel');
    statsBtn.title = t('statsBtnTitle');
    statsBtn.setAttribute('aria-label', t('statsBtnTitle'));
    rulesBtn.title = t('rulesBtnTitle');
    rulesBtn.setAttribute('aria-label', t('rulesBtnTitle'));

    // Betting strip static labels
    allInBtn.textContent = t('allIn');
    doubleBannerEl.textContent = t('doubleBanner');
    lenPrefixEl.textContent = t('lettersLabel');
    betLabelEl.textContent = t('betLabel');
    betLockedBadgeEl.title = t('lockedTitle');
    payoutCueEl.title = t('payoutTitle');
    hardBadgeEl.textContent = t('hardBadge');
    hardBadgeEl.title = t('hardBadgeTitle');
    reloadBtn.textContent = t('reloadBtn');

    // Keyboard aria-labels
    const enterBtn = keyEls.get('ENTER');
    const backBtn = keyEls.get('BACKSPACE');
    if (enterBtn) enterBtn.setAttribute('aria-label', t('enterAria'));
    if (backBtn) backBtn.setAttribute('aria-label', t('backspaceAria'));

    // Calendar modal
    calendarTitleEl.textContent = t('calTitle');
    calendarCloseBtn.setAttribute('aria-label', t('calCloseAria'));
    calPrevBtn.setAttribute('aria-label', t('calPrevAria'));
    calNextBtn.setAttribute('aria-label', t('calNextAria'));
    const weekdays = I18n.getWeekdays(currentLang);
    calWeekdaysEl.innerHTML = weekdays.map((d) => `<span>${d}</span>`).join('');
    calWonLabelEl.textContent = t('calWon');
    calLostLabelEl.textContent = t('calLost');
    calTodayLabelEl.textContent = t('calToday');
    calTodayBtn.textContent = t('calTodayBtn');
    calUnlimitedBtn.textContent = t('calUnlimitedBtn');

    // Stats modal
    statsTitleEl.textContent = t('statsTitle');
    statsCloseBtn.setAttribute('aria-label', t('statsCloseAria'));
    statPlayedLabelEl.textContent = t('statPlayed');
    statWinPctLabelEl.textContent = t('statWinPct');
    statDailyStreakLabelEl.textContent = t('statDailyStreak');
    statDailyMaxLabelEl.textContent = t('statDailyMax');
    statBestPayoutLabelEl.textContent = t('statBestPayout');
    statDistLabelEl.textContent = t('statDistribution');

    // Rules modal
    rulesTitleEl.textContent = t('rulesTitle');
    rulesCloseBtn.setAttribute('aria-label', t('rulesCloseAria'));
    rulesIntroEl.innerHTML = t('rulesIntro');
    legendCorrectEl.textContent = t('legendCorrect');
    legendPresentEl.textContent = t('legendPresent');
    legendAbsentEl.textContent = t('legendAbsent');
    hardModeTitleEl.textContent = t('hardModeTitle');
    hardModeDescEl.textContent = t('hardModeDesc');
    ladderTitleEl.textContent = t('ladderTitle');
    rulesFootnoteEl.innerHTML = t('rulesFootnote');
    replayTourBtn.textContent = t('replayTourBtn');

    // Result modal static labels
    resultWordLabelEl.textContent = t('resultWordLabel');
    resultWagerLabelEl.textContent = t('resultWager');
    resultMultLabelEl.textContent = t('resultMultiplier');
    resultBankLabelEl.textContent = t('resultBankroll');

    // Spotlight tour static labels
    tourSkipBtn.textContent = t('tourSkip');
    tourPrevBtn.textContent = t('tourPrev');
    tourDemoCorrectEl.textContent = t('tourDemoCorrect');
    tourDemoPresentEl.textContent = t('tourDemoPresent');
    tourDemoAbsentEl.textContent = t('tourDemoAbsent');

    renderSoundToggle();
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
    modeLabelEl.textContent = isNarrow ? shortDate : t('modeDaily', { date: shortDate });

    modeUnlimitedBtn.classList.toggle('is-active', isUnlimitedActive && !game.isDoubleOrNothing);
    modeUnlimitedBtn.classList.toggle('is-double', game.isDoubleOrNothing);
    modeUnlimitedBtn.setAttribute('aria-pressed', String(isUnlimitedActive));
    if (game.isDoubleOrNothing) {
      unlimitedLabelEl.textContent = t('modeDouble');
    } else {
      unlimitedLabelEl.textContent = isNarrow ? t('modeUnlimitedShort') : t('modeUnlimited');
    }
  }

  function renderRulesLadder() {
    rulesLadderEl.innerHTML = '';
    for (let r = 1; r <= MAX_ATTEMPTS; r++) {
      const mult = getMultiplierForAttempt(r, game.hardMode);
      const row = document.createElement('div');
      row.className = 'ladder-row';
      row.innerHTML = `<span>${t('ladderRow', { row: r })}</span><strong>${mult}\u00D7</strong>`;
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
      ? t('lettersTitleDaily')
      : (game.betLocked && game.status === 'playing' ? t('lettersTitleLocked') : t('lettersTitleOpen'));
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
      hintBtn.textContent = t('hintBtn', { cost: formatNumber(cost) });
      hintBtn.disabled = game.chips < cost;
    }

    const canReload = game.chips === 0 && (!game.betLocked || game.status !== 'playing');
    reloadBtn.classList.toggle('hidden', !canReload);

    if (game.mode === 'daily' && game.status !== 'playing') {
      newHandBtn.textContent = t('playUnlimitedBtn');
    } else if (game.isDoubleOrNothing && game.status === 'playing') {
      newHandBtn.textContent = t('foldHandBtn');
    } else {
      newHandBtn.textContent = t('newHandBtn');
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
      multEl.title = t('rowMultTitle', { row: r + 1, mult: rowMult });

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
    applyStaticTranslations();
    renderHud(animateChips);
    renderBetControls();
    renderBoard();
    renderKeyboard();
    renderRulesLadder();
    if (!calendarModal.classList.contains('hidden')) renderCalendar();
    if (!statsModal.classList.contains('hidden')) renderStats();
    if (!resultModal.classList.contains('hidden')) populateResultModal();
    if (tourActive) renderTourStep();
  }

  function renderCalendar() {
    todayKey = Daily.formatDateKey(new Date());
    const todayParsed = Daily.parseDateKey(todayKey);
    const data = Daily.buildCalendarMonth(calYear, calMonthIndex, todayKey, game.dailyHistory);
    calendarMonthLabelEl.textContent = I18n.formatMonthLabel(currentLang, data.year, data.monthIndex);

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
        btn.setAttribute('aria-label', `${dayInfo.displayDate} ${t('calWon')}`);
        const dot = document.createElement('span');
        dot.className = 'cal-status-dot';
        btn.appendChild(dot);
      } else if (dayInfo.status === 'lost') {
        btn.classList.add('is-lost');
        btn.setAttribute('aria-label', `${dayInfo.displayDate} ${t('calLost')}`);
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

  function renderResultMeaning(word) {
    if (currentLang !== 'vi' || !Meanings || typeof Meanings.getMeaning !== 'function') {
      resultMeaningEl.classList.add('hidden');
      resultMeaningEl.innerHTML = '';
      return;
    }
    const info = Meanings.getMeaning(word);
    if (!info) {
      resultMeaningEl.classList.add('hidden');
      resultMeaningEl.innerHTML = '';
      return;
    }
    resultMeaningEl.innerHTML = '';
    const posSpan = document.createElement('span');
    posSpan.className = 'meaning-pos';
    posSpan.textContent = info.posVi;
    const textSpan = document.createElement('span');
    textSpan.className = 'meaning-text';
    textSpan.textContent = info.meaningVi;
    resultMeaningEl.appendChild(posSpan);
    resultMeaningEl.appendChild(textSpan);
    resultMeaningEl.classList.remove('hidden');
  }

  function populateResultModal() {
    const isWin = game.status === 'won';
    resultCard.classList.toggle('is-loss', !isWin);
    renderResultWordTiles(game.answer);
    renderResultMeaning(game.answer);
    resultBetEl.textContent = formatNumber(game.bet);
    resultBankrollEl.textContent = formatNumber(game.chips);

    if (isWin) {
      const mult = game.lastMultiplier;
      if (game.isDoubleOrNothing) {
        resultBadgeEl.textContent = t('badgeDoubleWin');
        resultTitleEl.textContent = t('titleDoubleWin');
      } else if (game.mode === 'daily') {
        resultBadgeEl.textContent = t('badgeDailyStreak', { streak: game.dailyStreak });
        resultTitleEl.textContent = mult >= 5 ? t('titleDailyJackpot') : t('titleDailyWin');
      } else {
        resultBadgeEl.textContent = mult >= 5
          ? t('badgeBigWin')
          : (game.streak >= 2 ? t('badgeWinStreak', { streak: game.streak }) : t('badgeNiceSolve'));
        resultTitleEl.textContent = mult >= 5 ? t('titleJackpot') : t('titleWin');
      }
      resultMultiplierEl.textContent = `${mult}\u00D7`;
      resultPayoutLabelEl.textContent = t('resultPayoutLabel');
      resultPayoutEl.textContent = `+${formatNumber(game.lastPayout)}`;
    } else {
      resultBadgeEl.textContent = game.mode === 'daily'
        ? t('badgeDailyOver')
        : (game.isDoubleOrNothing ? t('badgeDoubleBusted') : t('badgeRoundOver'));
      resultTitleEl.textContent = game.isDoubleOrNothing ? t('titleHouseWins') : t('titleSoClose');
      resultMultiplierEl.textContent = '0\u00D7';
      resultPayoutLabelEl.textContent = t('resultLossLabel');
      resultPayoutEl.textContent = `-${formatNumber(game.bet)}`;
    }

    modalShareBtn.textContent = t('shareBtn');
    const canDouble = isWin && game.lastPayout > 0 && game.chips >= game.lastPayout;
    modalDoubleBtn.classList.toggle('hidden', !canDouble);
    if (canDouble) {
      modalDoubleBtn.textContent = t('doubleBtn', { amount: formatNumber(game.lastPayout * 2) });
    }

    modalReloadBtn.textContent = t('reloadModalBtn');
    const broke = game.chips === 0;
    modalReloadBtn.classList.toggle('hidden', !broke);
    if (broke) {
      modalNextBtn.textContent = t('nextUnlimitedBroke');
    } else if (game.mode === 'daily') {
      modalNextBtn.textContent = t('playUnlimitedBtn');
    } else {
      modalNextBtn.textContent = t('nextDealHand');
    }
  }

  function openResultModal() {
    populateResultModal();
    resultModal.classList.remove('hidden');
  }

  function closeResultModal() {
    resultModal.classList.add('hidden');
  }

  function openCalendarModal() {
    const active = game.dailyDateKey
      ? Daily.parseDateKey(game.dailyDateKey)
      : Daily.parseDateKey(Daily.formatDateKey(new Date()));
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

  // 3-Step Interactive Spotlight Onboarding Tour
  function positionSpotlight(instant = false) {
    if (!tourActive) return;
    const step = TOUR_STEPS[tourStepIndex];
    const targetEl = document.querySelector(step.selector);
    if (!targetEl) return;

    if (instant) {
      tourSpotlightEl.style.transition = 'none';
      tourCardEl.style.transition = 'none';
    }

    const pad = 6;
    const rect = targetEl.getBoundingClientRect();
    const spotTop = Math.max(4, rect.top - pad);
    const spotLeft = Math.max(4, rect.left - pad);
    const spotWidth = Math.min(window.innerWidth - 8, rect.width + pad * 2);
    const spotHeight = Math.min(window.innerHeight - 8, rect.height + pad * 2);

    tourSpotlightEl.style.top = `${Math.round(spotTop)}px`;
    tourSpotlightEl.style.left = `${Math.round(spotLeft)}px`;
    tourSpotlightEl.style.width = `${Math.round(spotWidth)}px`;
    tourSpotlightEl.style.height = `${Math.round(spotHeight)}px`;

    const margin = 12;
    const cardW = tourCardEl.offsetWidth || Math.min(344, window.innerWidth - margin * 2);
    const cardH = tourCardEl.offsetHeight || 210;

    const centerX = rect.left + rect.width / 2;
    const left = Math.max(margin, Math.min(window.innerWidth - cardW - margin, centerX - cardW / 2));

    const spaceBelow = window.innerHeight - (spotTop + spotHeight) - margin;
    const spaceAbove = spotTop - margin;
    let top;
    if (spaceBelow >= cardH + 10) {
      top = spotTop + spotHeight + 12;
    } else if (spaceAbove >= cardH + 10) {
      top = spotTop - cardH - 12;
    } else {
      // Dock cleanly near bottom if target fills center (e.g., #board on mobile)
      top = Math.max(margin, window.innerHeight - cardH - margin);
    }

    tourCardEl.style.left = `${Math.round(left)}px`;
    tourCardEl.style.top = `${Math.round(top)}px`;

    if (instant) {
      void tourCardEl.offsetWidth;
      tourSpotlightEl.style.transition = '';
      tourCardEl.style.transition = '';
    }
  }

  function renderTourStep(instant = false) {
    const step = TOUR_STEPS[tourStepIndex];
    tourStepBadgeEl.textContent = t('tourStep', { step: tourStepIndex + 1, total: TOUR_STEPS.length });
    tourTitleEl.textContent = t(step.titleKey);
    tourDescEl.textContent = t(step.descKey);
    tourDemoEl.classList.toggle('hidden', !step.showDemo);
    tourPrevBtn.classList.toggle('hidden', tourStepIndex === 0);
    tourNextBtn.textContent = tourStepIndex === TOUR_STEPS.length - 1 ? t('tourDone') : t('tourNext');

    positionSpotlight(instant);
  }

  function openTour(startStep = 0) {
    closeCalendarModal();
    closeStatsModal();
    closeRulesModal();
    tourStepIndex = Math.max(0, Math.min(TOUR_STEPS.length - 1, startStep));
    tourActive = true;
    tourOverlay.classList.remove('hidden');
    renderTourStep(true);
  }

  function closeTour(markSeen = true) {
    tourActive = false;
    tourOverlay.classList.add('hidden');
    if (markSeen) markOnboarded();
  }

  function renderSoundToggle() {
    const muted = Sound.isMuted();
    const label = muted ? t('unmuteTitle') : t('muteTitle');
    soundToggleBtn.setAttribute('aria-pressed', String(muted));
    soundToggleBtn.setAttribute('aria-label', label);
    soundToggleBtn.title = label;
    soundIconEl.innerHTML = muted ? SPEAKER_OFF_SVG : SPEAKER_ON_SVG;
  }

  function toggleLanguage() {
    currentLang = currentLang === 'vi' ? 'en' : 'vi';
    saveLang(currentLang);
    Sound.playChip();
    renderAll(false);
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
      showToast(t('toastDailyCompleted', {
        date: display,
        status: res.status === 'won' ? t('calWon') : t('calLost'),
      }), false, 1800);
    } else {
      showToast(t('toastDailySelected', { date: display }), false, 1400);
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
      showToast(forfeitMsg || t('toastForfeited'), false, 1900);
    } else {
      showToast(t('toastUnlimitedNew'), false, 1300);
    }
  }

  function handleDoubleOrNothing() {
    if (isRevealing) return;
    const res = game.startDoubleOrNothing();
    if (!res.ok) {
      Sound.playError();
      showToast(t('toastDoubleNoChips'), true);
      return;
    }
    closeResultModal();
    saveState();
    Sound.playChip();
    renderAll(false);
    showToast(t('toastDoubleStart', { bet: formatNumber(res.bet) }), false, 1800);
  }

  function handleUseHint() {
    if (isRevealing) return;
    const res = game.useHint();
    if (!res.ok) {
      Sound.playError();
      if (res.error === 'NO_CHIPS') {
        showToast(t('toastNeedHintChips', { cost: formatNumber(res.cost) }), true);
      } else if (res.error === 'HINT_USED') {
        showToast(t('toastHintUsed'), true);
      } else if (res.error === 'NO_HINTS_LEFT') {
        showToast(t('toastNoHintsLeft'), true);
      }
      return;
    }
    saveState();
    Sound.playHint();
    renderHud(false);
    renderBetControls();
    renderKeyboard();
    showToast(t('toastHintRemoved', { letters: res.eliminated.join(', ') }), false, 2100);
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
      modalShareBtn.textContent = t('copiedBtn');
      showToast(t('toastCopied'), false, 1600);
      window.setTimeout(() => {
        if (modalShareBtn.isConnected) modalShareBtn.textContent = t('shareBtn');
      }, 1800);
    } else {
      showToast(t('toastCopyFailed'), true);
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
        showToast(t('toastBetIsLocked'), true);
      } else if (result.error === 'NO_CHIPS') {
        showToast(t('toastNoChips'), true);
      } else {
        showToast(t('toastNotEnoughChipsBet'), true);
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
        showToast(t('toastTooShort'), true);
      } else if (outcome.error === 'INVALID_WORD') {
        showToast(t('toastInvalidWord'), true);
      } else if (outcome.error === 'HARD_MODE_REQUIRED') {
        const msg = outcome.kind === 'position'
          ? t('toastHardPosition', { position: outcome.position, letter: outcome.letter })
          : t('toastHardInclude', { letter: outcome.letter });
        showToast(msg, true, 2100);
      } else if (outcome.error === 'NO_CHIPS') {
        showToast(t('toastNoChips'), true);
      }
      return;
    }

    if (!wasLocked && outcome.betLocked) {
      renderHud(false);
      showToast(t('toastBetLocked', { bet: formatNumber(game.bet) }), false, 1500);
    }
    saveState();
    revealGuessRow(rowIndex, outcome.word, outcome.evaluation, outcome);
  }

  function handleVirtualKey(key) {
    if (isRevealing || isAnyBlockingModalOpen()) return;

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
      showToast(t('toastReloadOnlyZero'), true);
      return;
    }
    closeResultModal();
    if (startFreshRound || game.status !== 'playing') {
      game.startUnlimitedRound();
    }
    saveState();
    Sound.playWin(1);
    renderAll(true);
    showToast(t('toastReloaded'), false, 1600);
  }

  function handleSelectLength(len) {
    if (isRevealing) return;
    if (game.mode === 'daily') {
      Sound.playError();
      showToast(t('toastDailyLockedLen'), true);
      return;
    }
    if (len === game.wordLength) return;
    const res = game.setWordLength(len);
    if (!res.ok) {
      Sound.playError();
      if (res.error === 'BET_LOCKED') {
        showToast(t('toastFinishToChangeLen'), true);
      }
      return;
    }
    buildBoard();
    saveState();
    Sound.playChip();
    renderAll(false);
    showToast(t('toastSwitchedLen', { len }), false, 1400);
  }

  function bindEvents() {
    langToggleBtn.addEventListener('click', () => {
      langToggleBtn.blur();
      toggleLanguage();
    });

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
        showToast(t('toastAlreadyUnlimited'), false, 1200);
      }
    });

    window.addEventListener('resize', () => {
      renderHud(false);
      if (tourActive) positionSpotlight(true);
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
        showToast(t('toastFinishHard'), true);
        return;
      }
      saveState();
      Sound.playChip();
      renderBetControls();
      renderBoard();
      renderRulesLadder();
      showToast(game.hardMode ? t('toastHardOn') : t('toastHardOff'), false, 1500);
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

    replayTourBtn.addEventListener('click', () => {
      replayTourBtn.blur();
      openTour(0);
    });

    tourSkipBtn.addEventListener('click', () => {
      tourSkipBtn.blur();
      closeTour(true);
    });

    tourPrevBtn.addEventListener('click', () => {
      tourPrevBtn.blur();
      if (tourStepIndex > 0) {
        tourStepIndex -= 1;
        renderTourStep();
      }
    });

    tourNextBtn.addEventListener('click', () => {
      tourNextBtn.blur();
      if (tourStepIndex < TOUR_STEPS.length - 1) {
        tourStepIndex += 1;
        renderTourStep();
      } else {
        closeTour(true);
      }
    });

    tourOverlay.addEventListener('click', (e) => {
      if (e.target === tourOverlay) closeTour(true);
    });

    [calendarModal, statsModal, rulesModal, resultModal].forEach((modal) => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.add('hidden');
      });
    });

    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (tourActive) {
        if (e.key === 'Escape') {
          e.preventDefault();
          closeTour(true);
        } else if (e.key === 'Enter' || e.key === 'ArrowRight') {
          e.preventDefault();
          if (tourStepIndex < TOUR_STEPS.length - 1) {
            tourStepIndex += 1;
            renderTourStep();
          } else {
            closeTour(true);
          }
        } else if (e.key === 'ArrowLeft' && tourStepIndex > 0) {
          e.preventDefault();
          tourStepIndex -= 1;
          renderTourStep();
        }
        return;
      }

      if (e.key === 'Escape') {
        if (!calendarModal.classList.contains('hidden')) return closeCalendarModal();
        if (!statsModal.classList.contains('hidden')) return closeStatsModal();
        if (!rulesModal.classList.contains('hidden')) return closeRulesModal();
        if (!resultModal.classList.contains('hidden')) return closeResultModal();
        return;
      }

      if (isAnyBlockingModalOpen()) return;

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
    currentLang = loadLang();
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
    renderAll(false);

    if (!hasCompletedOnboarding()) {
      window.setTimeout(() => openTour(0), 180);
    } else if (dailyAlreadyDone) {
      showToast(t('toastDailyDoneAuto'), false, 2000);
    }
  }

  init();
})();
