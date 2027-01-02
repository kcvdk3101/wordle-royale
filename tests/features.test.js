'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const Words = require('../src/words');
const Daily = require('../src/daily');
const Meanings = require('../src/meanings');
const I18n = require('../src/i18n');
const {
  HARD_MODE_BONUS,
  DOUBLE_OR_NOTHING_ATTEMPTS,
  HINT_ELIMINATE_COUNT,
  getMultiplierForAttempt,
  calculatePayout,
  getHintCost,
  validateHardMode,
  formatShareText,
  WordleGambleGame,
} = require('../src/engine');

function playWord(game, word) {
  for (const ch of word) {
    const res = game.addLetter(ch);
    assert.equal(res.ok, true, `Failed to add letter ${ch} in ${word}`);
  }
  return game.submitGuess();
}

describe('Daily module & calendar grid', () => {
  it('formats dates as DD/MM/YYYY and validates date keys', () => {
    assert.equal(Daily.formatDateKey(new Date(2026, 11, 29)), '2026-12-29');
    assert.equal(Daily.formatDisplayDate('2026-12-29'), '29/12/2026');
    assert.equal(Daily.formatDisplayDate('2026-01-05'), '05/01/2026');
    assert.deepEqual(Daily.parseDateKey('2026-12-29'), { year: 2026, monthIndex: 11, day: 29 });
    assert.equal(Daily.parseDateKey('2026-02-30'), null);
    assert.equal(Daily.parseDateKey('invalid'), null);
    assert.equal(Daily.getPreviousDateKey('2026-12-29'), '2026-12-28');
    assert.equal(Daily.getPreviousDateKey('2026-01-01'), '2025-12-31');
    assert.equal(Daily.getDailyNumber('2026-01-01'), 1);
    assert.equal(Daily.getDailyNumber('2026-01-10'), 10);
  });

  it('picks deterministic daily words per date key', () => {
    const w1 = Daily.getDailyWord('2026-12-29', Words.ANSWER_WORDS);
    const w2 = Daily.getDailyWord('2026-12-29', Words.ANSWER_WORDS);
    assert.equal(w1, w2);
    assert.ok(Words.ANSWER_WORDS.includes(w1));

    const samples = new Set();
    for (let d = 1; d <= 20; d++) {
      samples.add(Daily.getDailyWord(`2026-12-${String(d).padStart(2, '0')}`, Words.ANSWER_WORDS));
    }
    assert.ok(samples.size >= 15, 'Expected daily words to vary across dates');
  });

  it('builds a calendar month with today, future disabled, and history statuses', () => {
    const history = {
      '2026-12-27': { status: 'won', attempt: 2, payout: 500 },
      '2026-12-28': { status: 'lost', attempt: 6, payout: 0 },
    };
    const month = Daily.buildCalendarMonth(2026, 11, '2026-12-29', history);
    assert.equal(month.label, 'December 2026');
    assert.equal(month.days.length, 31);
    assert.equal(month.days[26].status, 'won');
    assert.equal(month.days[26].attempts, 2);
    assert.equal(month.days[27].status, 'lost');
    assert.equal(month.days[28].isToday, true);
    assert.equal(month.days[28].isFuture, false);
    assert.equal(month.days[29].isFuture, true);
  });
});

describe('Daily streak, idempotency, and guess distribution', () => {
  it('increments dailyStreak on win, stays idempotent on revisit, and resets on loss', () => {
    const game = new WordleGambleGame({ chips: 1000, bet: 100 });

    game.startDailyRound('2026-12-28', 'ROYAL');
    assert.equal(playWord(game, 'CORAL').status, 'playing');
    const win1 = playWord(game, 'ROYAL');
    assert.equal(win1.status, 'won');
    assert.equal(game.dailyStreak, 1);
    assert.equal(game.maxDailyStreak, 1);
    assert.deepEqual(game.guessDistribution, [0, 1, 0, 0, 0, 0]);
    assert.equal(game.dailyHistory['2026-12-28'].status, 'won');

    // Revisiting completed Daily restores read-only state without double-counting chips or streak
    const chipsAfterWin = game.chips;
    const revisit = game.startDailyRound('2026-12-28', 'ROYAL');
    assert.equal(revisit.completed, true);
    assert.equal(game.status, 'won');
    assert.equal(game.chips, chipsAfterWin);
    assert.equal(game.dailyStreak, 1);
    assert.deepEqual(game.addLetter('R'), { ok: false, error: 'GAME_OVER' });
    assert.deepEqual(game.submitGuess(), { ok: false, error: 'GAME_OVER' });

    // Winning another Daily increments dailyStreak again
    game.startDailyRound('2026-12-29', 'POKER');
    assert.equal(playWord(game, 'POKER').status, 'won');
    assert.equal(game.dailyStreak, 2);
    assert.equal(game.maxDailyStreak, 2);
    assert.deepEqual(game.guessDistribution, [1, 1, 0, 0, 0, 0]);

    // Losing a Daily resets dailyStreak while keeping maxDailyStreak
    game.startDailyRound('2026-12-30', 'LUCKY');
    const misses = ['CRANE', 'SLATE', 'SOUND', 'PLANT', 'BRICK', 'STEAM'];
    for (const w of misses) playWord(game, w);
    assert.equal(game.status, 'lost');
    assert.equal(game.dailyStreak, 0);
    assert.equal(game.maxDailyStreak, 2);
    assert.equal(game.dailyHistory['2026-12-30'].status, 'lost');
  });
});

describe('Spoiler-free share text', () => {
  it('encodes emoji grid and payout without leaking any letters or answer', () => {
    const text = formatShareText({
      mode: 'daily',
      dailyDateKey: '2026-12-29',
      dailyNumber: 363,
      guesses: [
        { word: 'CORAL', evaluation: ['absent', 'correct', 'present', 'correct', 'correct'] },
        { word: 'ROYAL', evaluation: ['correct', 'correct', 'correct', 'correct', 'correct'] },
      ],
      maxAttempts: 6,
      won: true,
      multiplier: 5,
      payout: 1250,
      bet: 250,
      streak: 3,
      hardMode: true,
    });
    assert.ok(text.includes('Daily #363 (29/12/2026)'));
    assert.ok(text.includes('2/6 · Hard'));
    assert.ok(text.includes('5× (+1,250 chips)'));
    assert.ok(text.includes('Streak: 3'));
    assert.ok(text.includes('⬜🟩🟨🟩🟩'));
    assert.ok(text.includes('🟩🟩🟩🟩🟩'));
    assert.equal(text.includes('CORAL'), false);
    assert.equal(text.includes('ROYAL'), false);
  });
});

describe('Double or Nothing', () => {
  it('doubles payout when solved in 4 tries and forfeits stake on loss', () => {
    const game = new WordleGambleGame({ answer: 'ROYAL', chips: 1000, bet: 100 });
    playWord(game, 'ROYAL'); // 1000 - 100 + 1000 = 1900, lastPayout = 1000
    assert.equal(game.chips, 1900);
    assert.equal(game.lastPayout, 1000);

    const startDouble = game.startDoubleOrNothing('POKER');
    assert.equal(startDouble.ok, true);
    assert.equal(game.isDoubleOrNothing, true);
    assert.equal(game.maxAttempts, DOUBLE_OR_NOTHING_ATTEMPTS);
    assert.equal(game.chips, 900); // staked 1000
    assert.equal(game.bet, 1000);

    assert.equal(playWord(game, 'CRANE').status, 'playing');
    const winDouble = playWord(game, 'POKER');
    assert.equal(winDouble.status, 'won');
    assert.equal(winDouble.multiplier, 2);
    assert.equal(winDouble.payout, 2000);
    assert.equal(game.chips, 2900);

    // Losing Double or Nothing forfeits the staked payout on row 4
    const lossGame = new WordleGambleGame({ answer: 'ROYAL', chips: 1000, bet: 100 });
    playWord(lossGame, 'ROYAL'); // chips = 1900, lastPayout = 1000
    assert.equal(lossGame.startDoubleOrNothing('LUCKY').ok, true);
    assert.equal(lossGame.chips, 900);
    for (const w of ['CRANE', 'SLATE', 'SOUND', 'PLANT']) {
      lossGame.addLetter(w[0]);
      lossGame.addLetter(w[1]);
      lossGame.addLetter(w[2]);
      lossGame.addLetter(w[3]);
      lossGame.addLetter(w[4]);
      lossGame.submitGuess();
    }
    assert.equal(lossGame.status, 'lost');
    assert.equal(lossGame.chips, 900);
  });

  it('rejects startDoubleOrNothing when not won or insufficient chips', () => {
    const game = new WordleGambleGame({ answer: 'ROYAL', chips: 1000, bet: 100 });
    assert.deepEqual(game.startDoubleOrNothing('POKER'), { ok: false, error: 'CANNOT_DOUBLE' });
  });
});

describe('Buy 1 Hint (eliminate 3 wrong letters)', () => {
  it('eliminates 3 letters not in the answer once per locked hand and deducts cost', () => {
    const game = new WordleGambleGame({ answer: 'ROYAL', chips: 1000, bet: 200, rng: () => 0.1 });
    assert.deepEqual(game.useHint(), { ok: false, error: 'BET_NOT_LOCKED' });

    playWord(game, 'CRANE'); // chips = 800
    assert.equal(getHintCost(200), 100);
    const hint = game.useHint();
    assert.equal(hint.ok, true);
    assert.equal(hint.cost, 100);
    assert.equal(hint.eliminated.length, HINT_ELIMINATE_COUNT);
    assert.equal(game.chips, 700);
    for (const ch of hint.eliminated) {
      assert.equal('ROYAL'.includes(ch), false);
      assert.equal(game.keyStatuses[ch], 'absent');
    }

    // Cannot buy a second hint in the same hand
    assert.deepEqual(game.useHint(), { ok: false, error: 'HINT_USED' });
  });
});

describe('Hard Mode (+0.5x bonus and constraint enforcement)', () => {
  it('adds +0.5x to multipliers and rejects guesses missing revealed hints', () => {
    assert.equal(HARD_MODE_BONUS, 0.5);
    assert.equal(getMultiplierForAttempt(1, true), 10.5);
    assert.equal(getMultiplierForAttempt(6, true), 1.7);
    assert.equal(calculatePayout(100, 2, true), 550);

    const game = new WordleGambleGame({ answer: 'ROYAL', chips: 1000, bet: 100 });
    assert.deepEqual(game.setHardMode(true), { ok: true, hardMode: true });
    assert.equal(game.getCurrentMultiplier(), 10.5);

    // Guess CORAL -> O(1) correct, R(2) present, A(3) correct, L(4) correct
    playWord(game, 'CORAL');
    assert.deepEqual(game.setHardMode(false), { ok: false, error: 'BET_LOCKED' });

    // Violate exact match O at pos 2
    const badPos = playWord(game, 'CRANE');
    assert.equal(badPos.ok, false);
    assert.equal(badPos.error, 'HARD_MODE_REQUIRED');
    assert.equal(game.guesses.length, 1);

    // Validate helper directly for present letter
    const check = validateHardMode('SOLAR', [{ word: 'CRANE', evaluation: ['absent', 'present', 'absent', 'absent', 'absent'] }]);
    assert.equal(check.ok, true);
    const checkMiss = validateHardMode('SOLID', [{ word: 'CRANE', evaluation: ['absent', 'present', 'absent', 'absent', 'absent'] }]);
    assert.equal(checkMiss.ok, false);
  });
});

describe('Meta persistence', () => {
  it('round-trips meta cleanly and handles malformed data safely', () => {
    const game = new WordleGambleGame({ answer: 'ROYAL', hardMode: true });
    game.startDailyRound('2026-12-29', 'ROYAL');
    playWord(game, 'ROYAL');

    const serialized = JSON.stringify(game.exportMeta());
    const parsed = WordleGambleGame.parseMeta(serialized);
    assert.equal(parsed.dailyStreak, 1);
    assert.equal(parsed.maxDailyStreak, 1);
    assert.equal(parsed.hardMode, true);
    assert.deepEqual(parsed.guessDistribution, [1, 0, 0, 0, 0, 0]);
    assert.equal(parsed.dailyHistory['2026-12-29'].status, 'won');

    const fallback = WordleGambleGame.parseMeta('{bad json');
    assert.equal(fallback.dailyStreak, 0);
    assert.deepEqual(fallback.guessDistribution, [0, 0, 0, 0, 0, 0]);
    assert.deepEqual(fallback.dailyHistory, {});
    assert.equal(fallback.unlimitedWordLength, 5);
  });
});

describe('Multi-length (4, 5, 6 letters) and Daily auto-switch', () => {
  it('provides valid 4-letter and 6-letter dictionaries and rejects mismatched lengths', () => {
    assert.deepEqual(Words.SUPPORTED_LENGTHS, [4, 5, 6]);
    assert.ok(Words.ANSWER_WORDS_BY_LENGTH[4].length >= 200);
    assert.ok(Words.ANSWER_WORDS_BY_LENGTH[6].length >= 200);
    for (const w of Words.ANSWER_WORDS_BY_LENGTH[4]) {
      assert.match(w, /^[A-Z]{4}$/);
      assert.equal(Words.isValidWord(w, 4), true);
    }
    for (const w of Words.ANSWER_WORDS_BY_LENGTH[6]) {
      assert.match(w, /^[A-Z]{6}$/);
      assert.equal(Words.isValidWord(w, 6), true);
    }
    assert.equal(Words.isValidWord('GOLD', 4), true);
    assert.equal(Words.isValidWord('GOLD', 5), false);
    assert.equal(Words.isValidWord('CASINO', 6), true);
    assert.equal(Words.isValidWord('CASINO', 5), false);
    assert.equal(Words.pickRandomAnswer('', () => 0.25, 4).length, 4);
    assert.equal(Words.pickRandomAnswer('', () => 0.25, 6).length, 6);
  });

  it('evaluates 4-letter and 6-letter guesses accurately and enforces Daily 5-letter lock', () => {
    const game = new WordleGambleGame({ chips: 1000, bet: 100 });
    game.startDailyRound('2026-12-29', 'ROYAL');
    assert.equal(game.wordLength, 5);
    assert.deepEqual(game.setWordLength(4), { ok: false, error: 'DAILY_LOCKED_LENGTH' });
    assert.deepEqual(game.setWordLength(6), { ok: false, error: 'DAILY_LOCKED_LENGTH' });
    assert.equal(game.shouldStartInUnlimited('2026-12-29'), false);

    // Complete today's Daily -> shouldStartInUnlimited becomes true
    assert.equal(playWord(game, 'ROYAL').status, 'won');
    assert.equal(game.shouldStartInUnlimited('2026-12-29'), true);

    // Switch to Unlimited 4-letter mode
    game.startUnlimitedRound();
    assert.equal(game.setWordLength(4).ok, true);
    assert.equal(game.wordLength, 4);
    assert.equal(game.unlimitedWordLength, 4);
    game.startUnlimitedRound('GOLD', 4);
    assert.equal(playWord(game, 'CARD').status, 'playing');
    assert.equal(game.betLocked, true);
    assert.deepEqual(game.setWordLength(6), { ok: false, error: 'BET_LOCKED' });
    const win4 = playWord(game, 'GOLD');
    assert.equal(win4.status, 'won');

    // Switch to Unlimited 6-letter mode and verify Daily still forces 5 letters without overwriting preference
    assert.equal(game.setWordLength(6).ok, true);
    assert.equal(game.wordLength, 6);
    assert.equal(game.unlimitedWordLength, 6);
    game.startUnlimitedRound('CASINO', 6);
    assert.equal(playWord(game, 'CASINO').status, 'won');

    // Entering Daily forces 5 letters, returning to Unlimited restores saved 6-letter choice
    game.startDailyRound('2026-12-30', 'POKER');
    assert.equal(game.wordLength, 5);
    assert.equal(game.unlimitedWordLength, 6);
    game.startUnlimitedRound();
    assert.equal(game.wordLength, 6);

    // Meta persists unlimitedWordLength
    const metaParsed = WordleGambleGame.parseMeta(JSON.stringify(game.exportMeta()));
    assert.equal(metaParsed.unlimitedWordLength, 6);
  });
});

describe('Vietnamese meanings dictionary (100% answer coverage)', () => {
  it('covers every curated 4-, 5-, and 6-letter answer word with valid POS and meaning', () => {
    let total = 0;
    for (const len of Words.SUPPORTED_LENGTHS) {
      const list = Words.ANSWER_WORDS_BY_LENGTH[len];
      total += list.length;
      for (const word of list) {
        const entry = Meanings.getMeaning(word);
        assert.ok(entry, `Missing Vietnamese meaning for ${len}-letter word: ${word}`);
        assert.equal(entry.word, word);
        assert.ok(
          Object.prototype.hasOwnProperty.call(Meanings.POS_LABELS_VI, entry.posCode),
          `Invalid POS code "${entry.posCode}" for ${word}`
        );
        assert.ok(typeof entry.posVi === 'string' && entry.posVi.trim().length > 0, `Empty posVi for ${word}`);
        assert.ok(
          typeof entry.meaningVi === 'string' && entry.meaningVi.trim().length > 0,
          `Empty meaningVi for ${word}`
        );
      }
    }
    assert.equal(total, 1622);
    assert.equal(Object.keys(Meanings.MEANINGS).length, 1622);

    // Case-insensitive lookup and unknown word handling
    const lower = Meanings.getMeaning('royal');
    assert.ok(lower && lower.word === 'ROYAL' && lower.meaningVi.length > 0);
    assert.equal(Meanings.getMeaning('ZZZZZ'), null);
    assert.equal(Meanings.getMeaning(''), null);
  });
});

describe('Bilingual VI/EN i18n module and structured Hard Mode metadata', () => {
  it('keeps full key parity between vi and en, interpolates params, and formats dates', () => {
    assert.deepEqual(I18n.SUPPORTED_LANGS, ['vi', 'en']);
    assert.equal(I18n.DEFAULT_LANG, 'vi');

    const viKeys = Object.keys(I18n.STRINGS.vi).sort();
    const enKeys = Object.keys(I18n.STRINGS.en).sort();
    assert.deepEqual(viKeys, enKeys);

    for (const key of viKeys) {
      assert.ok(I18n.STRINGS.vi[key].trim().length > 0, `Empty vi string for ${key}`);
      assert.ok(I18n.STRINGS.en[key].trim().length > 0, `Empty en string for ${key}`);
    }

    assert.ok(I18n.t('vi', 'hintBtn', { cost: 100 }).includes('100'));
    assert.ok(I18n.t('en', 'hintBtn', { cost: 100 }).includes('100'));
    assert.equal(I18n.getWeekdays('vi').length, 7);
    assert.equal(I18n.getWeekdays('en').length, 7);
    assert.equal(I18n.formatMonthLabel('vi', 2026, 11), 'Tháng 12 2026');
    assert.equal(I18n.formatMonthLabel('en', 2026, 11), 'December 2026');
  });

  it('attaches structured position and include metadata on validateHardMode violations', () => {
    const posViolation = validateHardMode('CRANE', [
      { word: 'CORAL', evaluation: ['absent', 'correct', 'present', 'correct', 'correct'] },
    ]);
    assert.equal(posViolation.ok, false);
    assert.equal(posViolation.error, 'HARD_MODE_REQUIRED');
    assert.equal(posViolation.kind, 'position');
    assert.equal(posViolation.position, 2);
    assert.equal(posViolation.letter, 'O');

    const incViolation = validateHardMode('SOLID', [
      { word: 'CRANE', evaluation: ['absent', 'present', 'absent', 'absent', 'absent'] },
    ]);
    assert.equal(incViolation.ok, false);
    assert.equal(incViolation.error, 'HARD_MODE_REQUIRED');
    assert.equal(incViolation.kind, 'include');
    assert.equal(incViolation.letter, 'R');
  });
});
