(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const words = require('./words');
    module.exports = factory(words);
  } else {
    root.WordleEngine = factory(root.WordleWords);
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function (WordleWords) {
  'use strict';

  const WORD_LENGTH = 5;
  const MAX_ATTEMPTS = 6;
  const STARTING_CHIPS = 1000;
  const DEFAULT_BET = 100;
  const RELOAD_AMOUNT = 500;
  const BET_PRESETS = Object.freeze([50, 100, 250]);
  const ROW_MULTIPLIERS = Object.freeze([10, 5, 3, 2, 1.5, 1.2]);
  const KEY_PRIORITY = Object.freeze({
    absent: 1,
    present: 2,
    correct: 3,
  });

  function isNonNegativeInt(value) {
    return typeof value === 'number' && Number.isInteger(value) && Number.isFinite(value) && value >= 0;
  }

  function isPositiveInt(value) {
    return typeof value === 'number' && Number.isInteger(value) && Number.isFinite(value) && value > 0;
  }

  function normalizeUpper(value) {
    return typeof value === 'string' ? value.trim().toUpperCase() : '';
  }

  function evaluateGuess(guess, answer) {
    const g = normalizeUpper(guess);
    const a = normalizeUpper(answer);
    if (g.length !== WORD_LENGTH || a.length !== WORD_LENGTH) {
      throw new Error(`Guess and answer must be ${WORD_LENGTH} letters long`);
    }

    const result = new Array(WORD_LENGTH).fill('absent');
    const remaining = {};

    // Pass 1: exact matches
    for (let i = 0; i < WORD_LENGTH; i++) {
      if (g[i] === a[i]) {
        result[i] = 'correct';
      } else {
        remaining[a[i]] = (remaining[a[i]] || 0) + 1;
      }
    }

    // Pass 2: present matches respecting remaining letter counts
    for (let i = 0; i < WORD_LENGTH; i++) {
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

  function calculatePayout(bet, attemptNumber) {
    if (!isPositiveInt(bet) || !Number.isInteger(attemptNumber)) {
      return 0;
    }
    if (attemptNumber < 1 || attemptNumber > ROW_MULTIPLIERS.length) {
      return 0;
    }
    return Math.round(bet * ROW_MULTIPLIERS[attemptNumber - 1]);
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

      const providedBet = options.bet;
      if (this.chips === 0) {
        this.bet = 0;
      } else if (isPositiveInt(providedBet) && providedBet <= this.chips) {
        this.bet = providedBet;
      } else {
        this.bet = pickDefaultBetForChips(this.chips, DEFAULT_BET);
      }

      const rawAnswer = normalizeUpper(options.answer);
      this.answer = rawAnswer.length === WORD_LENGTH
        ? rawAnswer
        : WordleWords.pickRandomAnswer('', this._rng);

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
      if (!/^[A-Z]{5}$/.test(clean)) return false;
      if (this._validWords) {
        if (this._validWords instanceof Set) {
          return this._validWords.has(clean);
        }
        if (typeof this._validWords === 'function') {
          return Boolean(this._validWords(clean));
        }
      }
      return WordleWords.isValidWord(clean);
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
      if (this.currentInput.length >= WORD_LENGTH) {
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

    submitGuess() {
      if (this.status !== 'playing') {
        return { ok: false, error: 'GAME_OVER' };
      }
      if (!this.betLocked && (this.chips <= 0 || this.bet <= 0 || this.bet > this.chips)) {
        return { ok: false, error: 'NO_CHIPS' };
      }
      if (this.currentInput.length < WORD_LENGTH) {
        return { ok: false, error: 'TOO_SHORT' };
      }
      const word = this.currentInput;
      if (!this._isValidGuess(word)) {
        return { ok: false, error: 'INVALID_WORD' };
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
        multiplier = ROW_MULTIPLIERS[attempt - 1];
        payout = calculatePayout(this.bet, attempt);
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
      } else if (attempt >= MAX_ATTEMPTS) {
        payout = 0;
        net = -this.bet;
        multiplier = 0;
        this.lastPayout = 0;
        this.lastNet = net;
        this.lastMultiplier = 0;
        this.status = 'lost';
        this.gamesPlayed += 1;
        this.streak = 0;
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

    startNewRound(nextAnswer) {
      if (this.status === 'playing' && this.betLocked) {
        // Locked wager is forfeited without refund when abandoning a live hand
        this.streak = 0;
        if (this.guesses.length > 0) {
          this.gamesPlayed += 1;
        }
      }

      const previousAnswer = this.answer;
      const rawNext = normalizeUpper(nextAnswer);
      this.answer = rawNext.length === WORD_LENGTH
        ? rawNext
        : WordleWords.pickRandomAnswer(previousAnswer, this._rng);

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
        chips: this.chips,
        bet: this.bet,
        status: this.status,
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
      if (this.status !== 'playing' || this.guesses.length >= MAX_ATTEMPTS) {
        return 0;
      }
      return ROW_MULTIPLIERS[this.guesses.length];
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
  }

  return {
    WORD_LENGTH,
    MAX_ATTEMPTS,
    STARTING_CHIPS,
    DEFAULT_BET,
    RELOAD_AMOUNT,
    BET_PRESETS,
    ROW_MULTIPLIERS,
    KEY_PRIORITY,
    evaluateGuess,
    mergeKeyStatuses,
    calculatePayout,
    WordleGambleGame,
  };
}));
