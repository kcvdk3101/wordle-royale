(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const words = require('./words');
    const daily = require('./daily');
    module.exports = factory(words, daily);
  } else {
    root.WordleEngine = factory(root.WordleWords, root.WordleDaily);
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function (WordleWords, WordleDaily) {
  'use strict';

  const WORD_LENGTH = 5;
  const SUPPORTED_WORD_LENGTHS = Object.freeze([4, 5, 6]);
  const MAX_ATTEMPTS = 6;
  const DOUBLE_OR_NOTHING_ATTEMPTS = 4;
  const STARTING_CHIPS = 1000;
  const DEFAULT_BET = 100;
  const RELOAD_AMOUNT = 500;
  const HARD_MODE_BONUS = 0.5;
  const HINT_ELIMINATE_COUNT = 3;
  const BET_PRESETS = Object.freeze([50, 100, 250]);
  const ROW_MULTIPLIERS = Object.freeze([10, 5, 3, 2, 1.5, 1.2]);
  const KEY_PRIORITY = Object.freeze({
    absent: 1,
    present: 2,
    correct: 3,
  });
  const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const DEFAULT_SHARE_URL = 'https://kcvdk3101.github.io/wordle-royale/';

  function isNonNegativeInt(value) {
    return typeof value === 'number' && Number.isInteger(value) && Number.isFinite(value) && value >= 0;
  }

  function isPositiveInt(value) {
    return typeof value === 'number' && Number.isInteger(value) && Number.isFinite(value) && value > 0;
  }

  function normalizeUpper(value) {
    return typeof value === 'string' ? value.trim().toUpperCase() : '';
  }

  function isValidWordLength(value) {
    return typeof value === 'number' && SUPPORTED_WORD_LENGTHS.includes(value);
  }

  function evaluateGuess(guess, answer) {
    const g = normalizeUpper(guess);
    const a = normalizeUpper(answer);
    if (g.length !== a.length || !SUPPORTED_WORD_LENGTHS.includes(g.length)) {
      throw new Error(`Guess and answer must have matching supported length (${SUPPORTED_WORD_LENGTHS.join(', ')})`);
    }
    const len = g.length;

    const result = new Array(len).fill('absent');
    const remaining = {};

    // Pass 1: exact matches
    for (let i = 0; i < len; i++) {
      if (g[i] === a[i]) {
        result[i] = 'correct';
      } else {
        remaining[a[i]] = (remaining[a[i]] || 0) + 1;
      }
    }

    // Pass 2: present matches respecting remaining letter counts
    for (let i = 0; i < len; i++) {
      if (result[i] === 'correct') continue;
      const ch = g[i];
      if (remaining[ch] > 0) {
        result[i] = 'present';
        remaining[ch] -= 1;
      }
    }

    return result;
  }

  function mergeKeyStatuses(currentMap, guess, evaluation) {
    const next = Object.assign({}, currentMap);
    const g = normalizeUpper(guess);
    for (let i = 0; i < Math.min(g.length, evaluation.length); i++) {
      const ch = g[i];
      const status = evaluation[i];
      const prevStatus = next[ch];
      const prevPriority = prevStatus ? (KEY_PRIORITY[prevStatus] || 0) : 0;
      const nextPriority = KEY_PRIORITY[status] || 0;
      if (nextPriority > prevPriority) {
        next[ch] = status;
      }
    }
    return next;
  }

  function getMultiplierForAttempt(attemptNumber, hardMode = false) {
    if (!Number.isInteger(attemptNumber) || attemptNumber < 1 || attemptNumber > ROW_MULTIPLIERS.length) {
      return 0;
    }
    return Number((ROW_MULTIPLIERS[attemptNumber - 1] + (hardMode ? HARD_MODE_BONUS : 0)).toFixed(1));
  }

  function calculatePayout(bet, attemptNumber, hardMode = false) {
    if (!isPositiveInt(bet) || !Number.isInteger(attemptNumber)) {
      return 0;
    }
    const mult = getMultiplierForAttempt(attemptNumber, hardMode);
    if (mult <= 0) return 0;
    return Math.round(bet * mult);
  }

  function getHintCost(bet) {
    if (!isPositiveInt(bet)) return 25;
    return Math.max(25, Math.round(bet * 0.5));
  }

  function validateHardMode(guess, previousGuesses) {
    const g = normalizeUpper(guess);
    if (!Array.isArray(previousGuesses) || previousGuesses.length === 0) {
      return { ok: true };
    }

    for (const prev of previousGuesses) {
      if (!prev || typeof prev.word !== 'string' || !Array.isArray(prev.evaluation)) continue;
      const pw = normalizeUpper(prev.word);
      const ev = prev.evaluation;
      const requiredCounts = {};

      // Exact positions first
      for (let i = 0; i < Math.min(g.length, pw.length, ev.length); i++) {
        if (ev[i] === 'correct') {
          if (g[i] !== pw[i]) {
            return {
              ok: false,
              error: 'HARD_MODE_REQUIRED',
              kind: 'position',
              position: i + 1,
              letter: pw[i],
              message: `Letter ${i + 1} must be ${pw[i]}`,
            };
          }
          requiredCounts[pw[i]] = (requiredCounts[pw[i]] || 0) + 1;
        } else if (ev[i] === 'present') {
          requiredCounts[pw[i]] = (requiredCounts[pw[i]] || 0) + 1;
        }
      }

      // Present counts
      const guessCounts = {};
      for (let i = 0; i < g.length; i++) {
        guessCounts[g[i]] = (guessCounts[g[i]] || 0) + 1;
      }
      for (const ch of Object.keys(requiredCounts)) {
        if ((guessCounts[ch] || 0) < requiredCounts[ch]) {
          return {
            ok: false,
            error: 'HARD_MODE_REQUIRED',
            kind: 'include',
            letter: ch,
            message: `Guess must include ${ch}`,
          };
        }
      }
    }

    return { ok: true };
  }

  function formatShareText(payload = {}) {
    const guesses = Array.isArray(payload.guesses) ? payload.guesses : [];
    const maxAttempts = isPositiveInt(payload.maxAttempts) ? payload.maxAttempts : MAX_ATTEMPTS;
    const won = Boolean(payload.won);
    const score = won ? `${guesses.length}/${maxAttempts}` : `X/${maxAttempts}`;
    const hardTag = payload.hardMode && !payload.isDoubleOrNothing ? ' · Hard' : '';
    const mult = typeof payload.multiplier === 'number' && payload.multiplier > 0 ? payload.multiplier : 0;
    const payout = isNonNegativeInt(payload.payout) ? payload.payout : 0;
    const bet = isNonNegativeInt(payload.bet) ? payload.bet : 0;
    const formattedPayout = won
      ? `+${payout.toLocaleString('en-US')}`
      : `-${bet.toLocaleString('en-US')}`;

    let header;
    if (payload.isDoubleOrNothing) {
      header = `Wordle Royale Double or Nothing · ${score}`;
    } else if (payload.mode === 'daily' && payload.dailyDateKey) {
      const displayDate = WordleDaily && WordleDaily.formatDisplayDate
        ? WordleDaily.formatDisplayDate(payload.dailyDateKey)
        : payload.dailyDateKey;
      const num = isPositiveInt(payload.dailyNumber) ? `#${payload.dailyNumber} ` : '';
      header = `Wordle Royale Daily ${num}(${displayDate}) · ${score}${hardTag}`;
    } else {
      header = `Wordle Royale · ${score}${hardTag}`;
    }

    const resultLine = won
      ? `${mult}\u00D7 (${formattedPayout} chips)`
      : `(${formattedPayout} chips)`;

    const gridLines = guesses.map((entry) => {
      const ev = Array.isArray(entry.evaluation) ? entry.evaluation : [];
      return ev.map((state) => {
        if (state === 'correct') return '🟩';
        if (state === 'present') return '🟨';
        return '⬜';
      }).join('');
    });

    const lines = [header, resultLine];
    if (isPositiveInt(payload.streak)) {
      lines.push(`Streak: ${payload.streak}`);
    }
    if (gridLines.length > 0) {
      lines.push('', ...gridLines);
    }
    lines.push('', payload.url || DEFAULT_SHARE_URL);
    return lines.join('\n');
  }

  function pickDefaultBetForChips(chips, preferredBet) {
    if (chips <= 0) return 0;
    if (isPositiveInt(preferredBet) && preferredBet <= chips) {
      return preferredBet;
    }
    const fallbackPresets = [100, 50];
    for (const preset of fallbackPresets) {
      if (preset <= chips) return preset;
    }
    return chips;
  }

  function defaultProfile() {
    return {
      chips: STARTING_CHIPS,
      streak: 0,
      maxStreak: 0,
      gamesPlayed: 0,
      gamesWon: 0,
      bestPayout: 0,
    };
  }

  function defaultMeta() {
    return {
      dailyStreak: 0,
      maxDailyStreak: 0,
      dailyHistory: {},
      guessDistribution: [0, 0, 0, 0, 0, 0],
      hardMode: false,
      unlimitedWordLength: WORD_LENGTH,
    };
  }

  function sanitizeDailyEntry(entry) {
    if (!entry || typeof entry !== 'object') return null;
    if (entry.status !== 'won' && entry.status !== 'lost') return null;
    const answer = normalizeUpper(entry.answer);
    if (!/^[A-Z]{5}$/.test(answer)) return null;
    const guesses = Array.isArray(entry.guesses)
      ? entry.guesses
        .filter((g) => g && typeof g.word === 'string' && Array.isArray(g.evaluation))
        .slice(0, MAX_ATTEMPTS)
        .map((g) => ({
          word: normalizeUpper(g.word),
          evaluation: g.evaluation.slice(0, WORD_LENGTH).map((s) => (
            s === 'correct' || s === 'present' ? s : 'absent'
          )),
        }))
      : [];
    return {
      status: entry.status,
      answer,
      guesses,
      attempt: isPositiveInt(entry.attempt) ? entry.attempt : guesses.length,
      bet: isNonNegativeInt(entry.bet) ? entry.bet : 0,
      payout: isNonNegativeInt(entry.payout) ? entry.payout : 0,
      multiplier: typeof entry.multiplier === 'number' && Number.isFinite(entry.multiplier) && entry.multiplier >= 0
        ? entry.multiplier
        : 0,
      hardMode: Boolean(entry.hardMode),
    };
  }

  class WordleGambleGame {
    constructor(options = {}) {
      this._rng = typeof options.rng === 'function' ? options.rng : Math.random;
      this._validWords = options.validWords || null;

      this.chips = isNonNegativeInt(options.chips) ? options.chips : STARTING_CHIPS;
      this.streak = isNonNegativeInt(options.streak) ? options.streak : 0;
      this.maxStreak = isNonNegativeInt(options.maxStreak) ? options.maxStreak : 0;
      this.gamesPlayed = isNonNegativeInt(options.gamesPlayed) ? options.gamesPlayed : 0;
      this.gamesWon = isNonNegativeInt(options.gamesWon) ? options.gamesWon : 0;
      this.bestPayout = isNonNegativeInt(options.bestPayout) ? options.bestPayout : 0;

      if (this.maxStreak < this.streak) {
        this.maxStreak = this.streak;
      }

      const meta = WordleGambleGame.parseMeta(options);
      this.dailyStreak = meta.dailyStreak;
      this.maxDailyStreak = meta.maxDailyStreak;
      this.dailyHistory = meta.dailyHistory;
      this.guessDistribution = meta.guessDistribution.slice();
      this.hardMode = Boolean(options.hardMode !== undefined ? options.hardMode : meta.hardMode);

      this.mode = options.mode === 'daily' ? 'daily' : 'unlimited';
      this.dailyDateKey = this.mode === 'daily' && typeof options.dailyDateKey === 'string'
        ? options.dailyDateKey
        : null;
      this.unlimitedWordLength = isValidWordLength(options.unlimitedWordLength)
        ? options.unlimitedWordLength
        : (isValidWordLength(options.wordLength) ? options.wordLength : meta.unlimitedWordLength);
      this.wordLength = this.mode === 'daily'
        ? WORD_LENGTH
        : (isValidWordLength(options.wordLength) ? options.wordLength : this.unlimitedWordLength);
      this.isDoubleOrNothing = false;
      this.maxAttempts = MAX_ATTEMPTS;
      this.hintUsed = false;
      this.hintEliminated = [];

      const providedBet = options.bet;
      if (this.chips === 0) {
        this.bet = 0;
      } else if (isPositiveInt(providedBet) && providedBet <= this.chips) {
        this.bet = providedBet;
      } else {
        this.bet = pickDefaultBetForChips(this.chips, DEFAULT_BET);
      }

      const rawAnswer = normalizeUpper(options.answer);
      this.answer = rawAnswer.length === this.wordLength
        ? rawAnswer
        : WordleWords.pickRandomAnswer('', this._rng, this.wordLength);

      this.guesses = [];
      this.currentInput = '';
      this.status = 'playing';
      this.betLocked = false;
      this.lastPayout = 0;
      this.lastNet = 0;
      this.lastMultiplier = 0;
      this.keyStatuses = {};
    }

    _isValidGuess(word) {
      const clean = normalizeUpper(word);
      if (clean.length !== this.wordLength || !/^[A-Z]+$/.test(clean)) return false;
      if (this._validWords) {
        if (this._validWords instanceof Set) {
          return this._validWords.has(clean);
        }
        if (typeof this._validWords === 'function') {
          return Boolean(this._validWords(clean));
        }
      }
      return WordleWords.isValidWord(clean, this.wordLength);
    }

    setWordLength(length) {
      if (this.mode === 'daily') {
        return { ok: false, error: 'DAILY_LOCKED_LENGTH' };
      }
      if (this.betLocked && this.status === 'playing') {
        return { ok: false, error: 'BET_LOCKED' };
      }
      if (!isValidWordLength(length)) {
        return { ok: false, error: 'INVALID_LENGTH' };
      }
      this.unlimitedWordLength = length;
      this.wordLength = length;
      return this.startUnlimitedRound(undefined, length);
    }

    shouldStartInUnlimited(todayKey) {
      if (typeof todayKey !== 'string' || !todayKey) return false;
      return Boolean(this.dailyHistory && this.dailyHistory[todayKey]);
    }

    setHardMode(enabled) {
      if (this.betLocked && this.status === 'playing') {
        return { ok: false, error: 'BET_LOCKED' };
      }
      this.hardMode = Boolean(enabled);
      return { ok: true, hardMode: this.hardMode };
    }

    getRowMultiplier(attemptNumber) {
      if (this.isDoubleOrNothing) {
        return attemptNumber >= 1 && attemptNumber <= this.maxAttempts ? 2 : 0;
      }
      return getMultiplierForAttempt(attemptNumber, this.hardMode);
    }

    getHintCost() {
      return getHintCost(this.bet);
    }

    selectBet(amount) {
      if (this.betLocked || this.status !== 'playing') {
        return { ok: false, error: 'BET_LOCKED' };
      }
      if (!isPositiveInt(amount) || amount > this.chips) {
        return { ok: false, error: 'INVALID_BET' };
      }
      this.bet = amount;
      return { ok: true, bet: this.bet };
    }

    selectAllIn() {
      if (this.chips <= 0) {
        return { ok: false, error: 'NO_CHIPS' };
      }
      return this.selectBet(this.chips);
    }

    addLetter(letter) {
      if (this.status !== 'playing') {
        return { ok: false, error: 'GAME_OVER' };
      }
      if (this.currentInput.length >= this.wordLength) {
        return { ok: false, error: 'ROW_FULL' };
      }
      if (typeof letter !== 'string' || !/^[A-Za-z]$/.test(letter)) {
        return { ok: false, error: 'INVALID_CHAR' };
      }
      this.currentInput += letter.toUpperCase();
      return { ok: true, currentInput: this.currentInput };
    }

    removeLetter() {
      if (this.status !== 'playing') {
        return { ok: false, error: 'GAME_OVER' };
      }
      if (this.currentInput.length === 0) {
        return { ok: false, error: 'ROW_EMPTY' };
      }
      this.currentInput = this.currentInput.slice(0, -1);
      return { ok: true, currentInput: this.currentInput };
    }

    useHint() {
      if (this.status !== 'playing') {
        return { ok: false, error: 'GAME_OVER' };
      }
      if (!this.betLocked) {
        return { ok: false, error: 'BET_NOT_LOCKED' };
      }
      if (this.hintUsed) {
        return { ok: false, error: 'HINT_USED' };
      }
      const cost = this.getHintCost();
      if (this.chips < cost) {
        return { ok: false, error: 'NO_CHIPS', cost };
      }

      const answerLetters = new Set(this.answer.split(''));
      const candidates = ALPHABET.filter((ch) => (
        !answerLetters.has(ch) && this.keyStatuses[ch] !== 'absent'
      ));
      if (candidates.length === 0) {
        return { ok: false, error: 'NO_HINTS_LEFT' };
      }

      // Fisher-Yates shuffle using game RNG
      for (let i = candidates.length - 1; i > 0; i--) {
        const j = Math.floor(this._rng() * (i + 1));
        const tmp = candidates[i];
        candidates[i] = candidates[j];
        candidates[j] = tmp;
      }

      const eliminated = candidates.slice(0, Math.min(HINT_ELIMINATE_COUNT, candidates.length)).sort();
      this.chips -= cost;
      this.hintUsed = true;
      this.hintEliminated = eliminated;
      const nextKeys = Object.assign({}, this.keyStatuses);
      for (const ch of eliminated) {
        nextKeys[ch] = 'absent';
      }
      this.keyStatuses = nextKeys;

      return {
        ok: true,
        eliminated,
        cost,
        chips: this.chips,
      };
    }

    submitGuess() {
      if (this.status !== 'playing') {
        return { ok: false, error: 'GAME_OVER' };
      }
      if (!this.betLocked && (this.chips <= 0 || this.bet <= 0 || this.bet > this.chips)) {
        return { ok: false, error: 'NO_CHIPS' };
      }
      if (this.currentInput.length < this.wordLength) {
        return { ok: false, error: 'TOO_SHORT' };
      }
      const word = this.currentInput;
      if (!this._isValidGuess(word)) {
        return { ok: false, error: 'INVALID_WORD' };
      }
      if (this.hardMode && this.guesses.length > 0 && !this.isDoubleOrNothing) {
        const hardCheck = validateHardMode(word, this.guesses);
        if (!hardCheck.ok) {
          return hardCheck;
        }
      }

      if (!this.betLocked) {
        this.betLocked = true;
        this.chips -= this.bet;
      }

      const evaluation = evaluateGuess(word, this.answer);
      this.guesses.push({ word, evaluation });
      this.keyStatuses = mergeKeyStatuses(this.keyStatuses, word, evaluation);
      this.currentInput = '';

      const attempt = this.guesses.length;
      const isWin = evaluation.every((s) => s === 'correct');
      let payout = 0;
      let net = 0;
      let multiplier = 0;

      if (isWin) {
        if (this.isDoubleOrNothing) {
          multiplier = 2;
          payout = this.bet * 2;
        } else {
          multiplier = this.getRowMultiplier(attempt);
          payout = calculatePayout(this.bet, attempt, this.hardMode);
        }
        net = payout - this.bet;
        this.chips += payout;
        this.lastPayout = payout;
        this.lastNet = net;
        this.lastMultiplier = multiplier;
        this.status = 'won';
        this.gamesPlayed += 1;
        this.gamesWon += 1;
        this.streak += 1;
        if (this.streak > this.maxStreak) this.maxStreak = this.streak;
        if (payout > this.bestPayout) this.bestPayout = payout;
        if (!this.isDoubleOrNothing && attempt >= 1 && attempt <= MAX_ATTEMPTS) {
          this.guessDistribution[attempt - 1] += 1;
        }
        if (this.mode === 'daily' && this.dailyDateKey && !this.dailyHistory[this.dailyDateKey]) {
          this.dailyHistory[this.dailyDateKey] = {
            status: 'won',
            answer: this.answer,
            guesses: this.guesses.map((g) => ({ word: g.word, evaluation: g.evaluation.slice() })),
            attempt,
            bet: this.bet,
            payout,
            multiplier,
            hardMode: this.hardMode,
          };
          this.dailyStreak += 1;
          if (this.dailyStreak > this.maxDailyStreak) {
            this.maxDailyStreak = this.dailyStreak;
          }
        }
      } else if (attempt >= this.maxAttempts) {
        payout = 0;
        net = -this.bet;
        multiplier = 0;
        this.lastPayout = 0;
        this.lastNet = net;
        this.lastMultiplier = 0;
        this.status = 'lost';
        this.gamesPlayed += 1;
        this.streak = 0;
        if (this.mode === 'daily' && this.dailyDateKey && !this.dailyHistory[this.dailyDateKey]) {
          this.dailyHistory[this.dailyDateKey] = {
            status: 'lost',
            answer: this.answer,
            guesses: this.guesses.map((g) => ({ word: g.word, evaluation: g.evaluation.slice() })),
            attempt,
            bet: this.bet,
            payout: 0,
            multiplier: 0,
            hardMode: this.hardMode,
          };
          this.dailyStreak = 0;
        }
      }

      return {
        ok: true,
        word,
        evaluation,
        status: this.status,
        attempt,
        payout,
        net,
        multiplier,
        chips: this.chips,
        betLocked: this.betLocked,
      };
    }

    _forfeitIfLive() {
      if (this.status === 'playing' && this.betLocked) {
        // Locked wager is forfeited without refund when abandoning a live hand
        this.streak = 0;
        if (this.guesses.length > 0) {
          this.gamesPlayed += 1;
        }
      }
    }

    startNewRound(nextAnswer) {
      if (this.mode === 'daily') {
        return this.startUnlimitedRound(nextAnswer);
      }
      return this.startUnlimitedRound(nextAnswer);
    }

    startUnlimitedRound(nextAnswer, wordLength) {
      this._forfeitIfLive();

      if (isValidWordLength(wordLength)) {
        this.unlimitedWordLength = wordLength;
      }
      this.wordLength = this.unlimitedWordLength;

      const previousAnswer = this.answer;
      const rawNext = normalizeUpper(nextAnswer);
      this.answer = rawNext.length === this.wordLength
        ? rawNext
        : WordleWords.pickRandomAnswer(previousAnswer, this._rng, this.wordLength);

      this.mode = 'unlimited';
      this.dailyDateKey = null;
      this.isDoubleOrNothing = false;
      this.maxAttempts = MAX_ATTEMPTS;
      this.hintUsed = false;
      this.hintEliminated = [];
      this.guesses = [];
      this.currentInput = '';
      this.status = 'playing';
      this.betLocked = false;
      this.lastPayout = 0;
      this.lastNet = 0;
      this.lastMultiplier = 0;
      this.keyStatuses = {};
      this.bet = pickDefaultBetForChips(this.chips, this.bet);

      return {
        ok: true,
        mode: this.mode,
        wordLength: this.wordLength,
        chips: this.chips,
        bet: this.bet,
        status: this.status,
      };
    }

    startDailyRound(dateKey, dailyAnswer) {
      this._forfeitIfLive();

      const cleanKey = typeof dateKey === 'string' ? dateKey.trim() : '';
      const resolvedAnswer = normalizeUpper(dailyAnswer).length === WORD_LENGTH
        ? normalizeUpper(dailyAnswer)
        : (WordleDaily && WordleDaily.getDailyWord
          ? WordleDaily.getDailyWord(cleanKey, WordleWords.ANSWER_WORDS)
          : WordleWords.pickRandomAnswer(this.answer, this._rng, WORD_LENGTH));

      this.mode = 'daily';
      this.dailyDateKey = cleanKey;
      this.wordLength = WORD_LENGTH;
      this.isDoubleOrNothing = false;
      this.maxAttempts = MAX_ATTEMPTS;
      this.hintUsed = false;
      this.hintEliminated = [];
      this.currentInput = '';

      const saved = this.dailyHistory[cleanKey];
      if (saved) {
        this.answer = saved.answer;
        this.guesses = saved.guesses.map((g) => ({ word: g.word, evaluation: g.evaluation.slice() }));
        this.status = saved.status;
        this.bet = saved.bet;
        this.betLocked = true;
        this.lastPayout = saved.payout;
        this.lastMultiplier = saved.multiplier;
        this.lastNet = saved.status === 'won' ? (saved.payout - saved.bet) : -saved.bet;
        let keys = {};
        for (const g of this.guesses) {
          keys = mergeKeyStatuses(keys, g.word, g.evaluation);
        }
        this.keyStatuses = keys;
        return {
          ok: true,
          mode: 'daily',
          dateKey: cleanKey,
          completed: true,
          status: this.status,
          chips: this.chips,
          bet: this.bet,
        };
      }

      this.answer = resolvedAnswer;
      this.guesses = [];
      this.status = 'playing';
      this.betLocked = false;
      this.lastPayout = 0;
      this.lastNet = 0;
      this.lastMultiplier = 0;
      this.keyStatuses = {};
      this.bet = pickDefaultBetForChips(this.chips, this.bet);

      return {
        ok: true,
        mode: 'daily',
        dateKey: cleanKey,
        completed: false,
        status: this.status,
        chips: this.chips,
        bet: this.bet,
      };
    }

    startDoubleOrNothing(nextAnswer) {
      if (this.status !== 'won' || this.lastPayout <= 0) {
        return { ok: false, error: 'CANNOT_DOUBLE' };
      }
      if (this.chips < this.lastPayout) {
        return { ok: false, error: 'NO_CHIPS' };
      }

      const stake = this.lastPayout;
      const previousAnswer = this.answer;
      const rawNext = normalizeUpper(nextAnswer);
      this.answer = rawNext.length === this.wordLength
        ? rawNext
        : WordleWords.pickRandomAnswer(previousAnswer, this._rng, this.wordLength);

      this.chips -= stake;
      this.bet = stake;
      this.betLocked = true;
      this.mode = 'unlimited';
      this.dailyDateKey = null;
      this.unlimitedWordLength = this.wordLength;
      this.isDoubleOrNothing = true;
      this.maxAttempts = DOUBLE_OR_NOTHING_ATTEMPTS;
      this.hintUsed = false;
      this.hintEliminated = [];
      this.guesses = [];
      this.currentInput = '';
      this.status = 'playing';
      this.lastPayout = 0;
      this.lastNet = 0;
      this.lastMultiplier = 0;
      this.keyStatuses = {};

      return {
        ok: true,
        bet: this.bet,
        chips: this.chips,
        maxAttempts: this.maxAttempts,
      };
    }

    reloadChips() {
      if (this.chips !== 0) {
        return { ok: false, error: 'CANNOT_RELOAD' };
      }
      if (this.betLocked && this.status === 'playing') {
        return { ok: false, error: 'CANNOT_RELOAD' };
      }
      this.chips = RELOAD_AMOUNT;
      this.bet = Math.min(DEFAULT_BET, RELOAD_AMOUNT);
      return { ok: true, chips: this.chips, bet: this.bet };
    }

    getCurrentMultiplier() {
      if (this.status !== 'playing' || this.guesses.length >= this.maxAttempts) {
        return 0;
      }
      return this.getRowMultiplier(this.guesses.length + 1);
    }

    exportProfile() {
      return {
        chips: this.chips,
        streak: this.streak,
        maxStreak: this.maxStreak,
        gamesPlayed: this.gamesPlayed,
        gamesWon: this.gamesWon,
        bestPayout: this.bestPayout,
      };
    }

    exportMeta() {
      return {
        dailyStreak: this.dailyStreak,
        maxDailyStreak: this.maxDailyStreak,
        dailyHistory: this.dailyHistory,
        guessDistribution: this.guessDistribution.slice(),
        hardMode: this.hardMode,
        unlimitedWordLength: this.unlimitedWordLength,
      };
    }

    static parseProfile(raw) {
      const base = defaultProfile();
      if (!raw) return base;
      let data = raw;
      if (typeof raw === 'string') {
        try {
          data = JSON.parse(raw);
        } catch {
          return base;
        }
      }
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        return base;
      }
      const chips = isNonNegativeInt(data.chips) ? data.chips : base.chips;
      const streak = isNonNegativeInt(data.streak) ? data.streak : base.streak;
      const maxStreakRaw = isNonNegativeInt(data.maxStreak) ? data.maxStreak : base.maxStreak;
      const gamesPlayed = isNonNegativeInt(data.gamesPlayed) ? data.gamesPlayed : base.gamesPlayed;
      const gamesWonRaw = isNonNegativeInt(data.gamesWon) ? data.gamesWon : base.gamesWon;
      const bestPayout = isNonNegativeInt(data.bestPayout) ? data.bestPayout : base.bestPayout;

      return {
        chips,
        streak,
        maxStreak: Math.max(maxStreakRaw, streak),
        gamesPlayed: Math.max(gamesPlayed, gamesWonRaw),
        gamesWon: Math.min(gamesWonRaw, Math.max(gamesPlayed, gamesWonRaw)),
        bestPayout,
      };
    }

    static parseMeta(raw) {
      const base = defaultMeta();
      if (!raw) return base;
      let data = raw;
      if (typeof raw === 'string') {
        try {
          data = JSON.parse(raw);
        } catch {
          return base;
        }
      }
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        return base;
      }
      const dailyStreak = isNonNegativeInt(data.dailyStreak) ? data.dailyStreak : 0;
      const maxDailyRaw = isNonNegativeInt(data.maxDailyStreak) ? data.maxDailyStreak : 0;
      const hardMode = Boolean(data.hardMode);
      const unlimitedWordLength = isValidWordLength(data.unlimitedWordLength)
        ? data.unlimitedWordLength
        : WORD_LENGTH;

      const guessDistribution = Array.isArray(data.guessDistribution) && data.guessDistribution.length === MAX_ATTEMPTS
        ? data.guessDistribution.map((v) => (isNonNegativeInt(v) ? v : 0))
        : base.guessDistribution.slice();

      const dailyHistory = {};
      if (data.dailyHistory && typeof data.dailyHistory === 'object' && !Array.isArray(data.dailyHistory)) {
        for (const key of Object.keys(data.dailyHistory)) {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
          const clean = sanitizeDailyEntry(data.dailyHistory[key]);
          if (clean) dailyHistory[key] = clean;
        }
      }

      return {
        dailyStreak,
        maxDailyStreak: Math.max(maxDailyRaw, dailyStreak),
        dailyHistory,
        guessDistribution,
        hardMode,
        unlimitedWordLength,
      };
    }
  }

  return {
    WORD_LENGTH,
    SUPPORTED_WORD_LENGTHS,
    MAX_ATTEMPTS,
    DOUBLE_OR_NOTHING_ATTEMPTS,
    STARTING_CHIPS,
    DEFAULT_BET,
    RELOAD_AMOUNT,
    HARD_MODE_BONUS,
    HINT_ELIMINATE_COUNT,
    BET_PRESETS,
    ROW_MULTIPLIERS,
    KEY_PRIORITY,
    evaluateGuess,
    mergeKeyStatuses,
    getMultiplierForAttempt,
    calculatePayout,
    getHintCost,
    validateHardMode,
    formatShareText,
    WordleGambleGame,
  };
}));
