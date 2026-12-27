'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const Words = require('../src/words');
const {
  STARTING_CHIPS,
  DEFAULT_BET,
  RELOAD_AMOUNT,
  ROW_MULTIPLIERS,
  evaluateGuess,
  mergeKeyStatuses,
  calculatePayout,
  WordleGambleGame,
} = require('../src/engine');

function typeAndSubmit(game, word) {
  for (const ch of word) {
    const res = game.addLetter(ch);
    assert.equal(res.ok, true, `Failed to type letter ${ch} in ${word}`);
  }
  return game.submitGuess();
}

describe('evaluateGuess', () => {
  it('handles exact match and all absent', () => {
    assert.deepEqual(
      evaluateGuess('ROYAL', 'ROYAL'),
      ['correct', 'correct', 'correct', 'correct', 'correct']
    );
    assert.deepEqual(
      evaluateGuess('CRANE', 'ROYAL'),
      ['absent', 'present', 'present', 'absent', 'absent']
    );
    assert.deepEqual(
      evaluateGuess('BENCH', 'ROYAL'),
      ['absent', 'absent', 'absent', 'absent', 'absent']
    );
  });

  it('handles duplicate-letter edge cases accurately', () => {
    // PAPAL vs APPLE: P(0) present, A(1) present, P(2) correct, A(3) absent, L(4) present
    assert.deepEqual(
      evaluateGuess('PAPAL', 'APPLE'),
      ['present', 'present', 'correct', 'absent', 'present']
    );
    // EERIE vs SPEED: E(0) present, E(1) present, R(2) absent, I(3) absent, E(4) absent
    assert.deepEqual(
      evaluateGuess('EERIE', 'SPEED'),
      ['present', 'present', 'absent', 'absent', 'absent']
    );
    // FLOOR vs ROBOT: F(0) absent, L(1) absent, O(2) present, O(3) correct, R(4) present
    assert.deepEqual(
      evaluateGuess('FLOOR', 'ROBOT'),
      ['absent', 'absent', 'present', 'correct', 'present']
    );
    // CATCH vs CRANE: C(0) correct, A(1) present, T(2) absent, C(3) absent, H(4) absent
    assert.deepEqual(
      evaluateGuess('CATCH', 'CRANE'),
      ['correct', 'present', 'absent', 'absent', 'absent']
    );
  });

  it('normalizes lowercase input and throws on invalid lengths', () => {
    assert.deepEqual(
      evaluateGuess('royal', 'RoYaL'),
      ['correct', 'correct', 'correct', 'correct', 'correct']
    );
    assert.throws(() => evaluateGuess('CAT', 'ROYAL'));
    assert.throws(() => evaluateGuess('ROYAL', 'ROYALS'));
  });
});

describe('mergeKeyStatuses', () => {
  it('upgrades key priorities and never downgrades them', () => {
    let keys = {};
    keys = mergeKeyStatuses(keys, 'APPLE', ['present', 'absent', 'correct', 'absent', 'present']);
    assert.equal(keys.A, 'present');
    assert.equal(keys.P, 'correct');
    assert.equal(keys.L, 'absent');
    assert.equal(keys.E, 'present');

    // Attempt to downgrade P to absent and A to absent, upgrade E to correct
    keys = mergeKeyStatuses(keys, 'PASTE', ['absent', 'absent', 'absent', 'absent', 'correct']);
    assert.equal(keys.P, 'correct');
    assert.equal(keys.A, 'present');
    assert.equal(keys.E, 'correct');
    assert.equal(keys.S, 'absent');
  });
});

describe('dictionary integrity', () => {
  it('has unique valid 5-letter uppercase ANSWER_WORDS all inside VALID_GUESSES', () => {
    assert.ok(Words.ANSWER_WORDS.length >= 200, 'Expected at least 200 answer words');
    const seen = new Set();
    for (const word of Words.ANSWER_WORDS) {
      assert.match(word, /^[A-Z]{5}$/, `Invalid answer word format: ${word}`);
      assert.equal(seen.has(word), false, `Duplicate answer word: ${word}`);
      seen.add(word);
      assert.equal(Words.VALID_GUESSES.has(word), true, `Answer missing from VALID_GUESSES: ${word}`);
    }
  });

  it('accepts common words and rejects gibberish or wrong lengths', () => {
    for (const valid of ['CRANE', 'SLATE', 'ADIEU', 'ROYAL', 'POKER', 'PAPAL', 'EERIE', 'FLOOR', 'CATCH', 'APPLE', 'SPEED', 'ROBOT']) {
      assert.equal(Words.isValidWord(valid), true, `Expected ${valid} to be valid`);
      assert.equal(Words.isValidWord(valid.toLowerCase()), true, `Expected lowercase ${valid} to be valid`);
    }
    for (const invalid of ['ZZZZZ', 'QXZJK', 'CAT', 'TOOLONG', '12345', '', '     ']) {
      assert.equal(Words.isValidWord(invalid), false, `Expected ${invalid} to be invalid`);
    }
  });

  it('pickRandomAnswer avoids repeating the excluded word', () => {
    const first = Words.ANSWER_WORDS[0];
    const next = Words.pickRandomAnswer(first, () => 0);
    assert.notEqual(next, first);
    assert.ok(Words.ANSWER_WORDS.includes(next));
  });
});

describe('betting rules and guess validation', () => {
  it('initializes with default 1000 chips and 100 bet', () => {
    const game = new WordleGambleGame({ answer: 'ROYAL' });
    assert.equal(game.chips, STARTING_CHIPS);
    assert.equal(game.bet, DEFAULT_BET);
    assert.equal(game.betLocked, false);
    assert.equal(game.status, 'playing');
    assert.equal(game.getCurrentMultiplier(), 10);
  });

  it('allows changing bet and ALL IN before first valid guess', () => {
    const game = new WordleGambleGame({ answer: 'ROYAL' });
    assert.deepEqual(game.selectBet(250), { ok: true, bet: 250 });
    assert.equal(game.bet, 250);

    assert.deepEqual(game.selectAllIn(), { ok: true, bet: 1000 });
    assert.equal(game.bet, 1000);

    assert.deepEqual(game.selectBet(50), { ok: true, bet: 50 });
    assert.equal(game.bet, 50);
  });

  it('rejects invalid and over-balance bets', () => {
    const game = new WordleGambleGame({ answer: 'ROYAL', chips: 200, bet: 100 });
    assert.deepEqual(game.selectBet(250), { ok: false, error: 'INVALID_BET' });
    assert.deepEqual(game.selectBet(0), { ok: false, error: 'INVALID_BET' });
    assert.deepEqual(game.selectBet(-50), { ok: false, error: 'INVALID_BET' });
    assert.deepEqual(game.selectBet(50.5), { ok: false, error: 'INVALID_BET' });
    assert.equal(game.bet, 100);
  });

  it('does not lock bet or deduct chips on short or invalid word submissions', () => {
    const game = new WordleGambleGame({ answer: 'ROYAL', chips: 1000, bet: 250 });

    assert.equal(game.addLetter('C').ok, true);
    assert.equal(game.addLetter('A').ok, true);
    assert.deepEqual(game.submitGuess(), { ok: false, error: 'TOO_SHORT' });
    assert.equal(game.betLocked, false);
    assert.equal(game.chips, 1000);
    assert.equal(game.guesses.length, 0);

    game.removeLetter();
    game.removeLetter();
    assert.deepEqual(typeAndSubmit(game, 'ZZZZZ'), { ok: false, error: 'INVALID_WORD' });
    assert.equal(game.betLocked, false);
    assert.equal(game.chips, 1000);
    assert.equal(game.guesses.length, 0);
  });

  it('locks bet on first valid guess and rejects subsequent bet changes', () => {
    const game = new WordleGambleGame({ answer: 'ROYAL', chips: 1000, bet: 250 });
    const res = typeAndSubmit(game, 'CRANE');
    assert.equal(res.ok, true);
    assert.equal(game.betLocked, true);
    assert.equal(game.chips, 750);
    assert.equal(game.getCurrentMultiplier(), 5);
    assert.deepEqual(game.selectBet(50), { ok: false, error: 'BET_LOCKED' });
    assert.deepEqual(game.selectAllIn(), { ok: false, error: 'BET_LOCKED' });
  });
});

describe('payouts, win/loss flow, and bankruptcy', () => {
  it('pays exact multipliers for winning on attempts 1 through 6', () => {
    const wrongWords = ['CRANE', 'SLATE', 'SOUND', 'PLANT', 'BRICK'];
    assert.deepEqual(ROW_MULTIPLIERS, [10, 5, 3, 2, 1.5, 1.2]);

    for (let attempt = 1; attempt <= 6; attempt++) {
      const bet = 100;
      const startChips = 1000;
      const game = new WordleGambleGame({ answer: 'ROYAL', chips: startChips, bet });

      for (let i = 0; i < attempt - 1; i++) {
        const miss = typeAndSubmit(game, wrongWords[i]);
        assert.equal(miss.ok, true);
        assert.equal(miss.status, 'playing');
      }

      const win = typeAndSubmit(game, 'ROYAL');
      const expectedMultiplier = ROW_MULTIPLIERS[attempt - 1];
      const expectedPayout = Math.round(bet * expectedMultiplier);
      assert.equal(calculatePayout(bet, attempt), expectedPayout);
      assert.equal(win.ok, true);
      assert.equal(win.status, 'won');
      assert.equal(win.attempt, attempt);
      assert.equal(win.multiplier, expectedMultiplier);
      assert.equal(win.payout, expectedPayout);
      assert.equal(win.net, expectedPayout - bet);
      assert.equal(game.chips, startChips - bet + expectedPayout);
      assert.equal(game.streak, 1);
      assert.equal(game.maxStreak, 1);
      assert.equal(game.gamesPlayed, 1);
      assert.equal(game.gamesWon, 1);
      assert.equal(game.bestPayout, expectedPayout);
    }
  });

  it('tracks streak, maxStreak, and bestPayout across wins, then resets streak on loss', () => {
    const game = new WordleGambleGame({ answer: 'ROYAL', chips: 1000, bet: 100 });
    typeAndSubmit(game, 'ROYAL'); // Win on row 1: 1000 - 100 + 1000 = 1900
    assert.equal(game.chips, 1900);
    assert.equal(game.streak, 1);
    assert.equal(game.maxStreak, 1);
    assert.equal(game.bestPayout, 1000);

    game.startNewRound('POKER');
    game.selectBet(50);
    typeAndSubmit(game, 'CRANE');
    typeAndSubmit(game, 'POKER'); // Win on row 2: 1900 - 50 + 250 = 2100
    assert.equal(game.chips, 2100);
    assert.equal(game.streak, 2);
    assert.equal(game.maxStreak, 2);
    assert.equal(game.bestPayout, 1000);

    game.startNewRound('LUCKY');
    game.selectBet(100);
    const misses = ['CRANE', 'SLATE', 'SOUND', 'PLANT', 'BRICK', 'STEAM'];
    let last;
    for (const word of misses) {
      last = typeAndSubmit(game, word);
    }
    assert.equal(last.status, 'lost');
    assert.equal(last.payout, 0);
    assert.equal(last.net, -100);
    assert.equal(game.chips, 2000);
    assert.equal(game.streak, 0);
    assert.equal(game.maxStreak, 2);
    assert.equal(game.gamesPlayed, 3);
    assert.equal(game.gamesWon, 2);
    assert.equal(game.bestPayout, 1000);
  });

  it('handles bankruptcy and reloadChips correctly', () => {
    const game = new WordleGambleGame({ answer: 'LUCKY', chips: 500, bet: 100 });
    assert.deepEqual(game.reloadChips(), { ok: false, error: 'CANNOT_RELOAD' });

    assert.equal(game.selectAllIn().ok, true);
    const misses = ['CRANE', 'SLATE', 'SOUND', 'PLANT', 'BRICK', 'STEAM'];
    for (const word of misses) {
      typeAndSubmit(game, word);
    }
    assert.equal(game.status, 'lost');
    assert.equal(game.chips, 0);

    game.startNewRound('ROYAL');
    assert.equal(game.bet, 0);
    assert.deepEqual(typeAndSubmit(game, 'CRANE'), { ok: false, error: 'NO_CHIPS' });

    const reloaded = game.reloadChips();
    assert.deepEqual(reloaded, { ok: true, chips: RELOAD_AMOUNT, bet: 100 });
    assert.equal(game.chips, 500);
    assert.equal(game.bet, 100);

    // Cannot reload again when chips > 0
    assert.deepEqual(game.reloadChips(), { ok: false, error: 'CANNOT_RELOAD' });
  });

  it('forfeits locked bet on mid-game startNewRound and preserves unlocked chips', () => {
    const game = new WordleGambleGame({ answer: 'ROYAL', chips: 1000, bet: 250, streak: 3, maxStreak: 3 });

    // Pre-lock reset keeps chips and streak intact
    game.startNewRound('POKER');
    assert.equal(game.chips, 1000);
    assert.equal(game.streak, 3);
    assert.equal(game.gamesPlayed, 0);

    // Lock bet then abandon mid-round
    typeAndSubmit(game, 'CRANE');
    assert.equal(game.chips, 750);
    assert.equal(game.betLocked, true);
    assert.deepEqual(game.reloadChips(), { ok: false, error: 'CANNOT_RELOAD' });

    game.startNewRound('LUCKY');
    assert.equal(game.chips, 750);
    assert.equal(game.betLocked, false);
    assert.equal(game.streak, 0);
    assert.equal(game.gamesPlayed, 1);
  });
});

describe('profile persistence', () => {
  it('round-trips valid profiles and falls back safely on malformed input', () => {
    const game = new WordleGambleGame({
      answer: 'ROYAL',
      chips: 1250,
      streak: 4,
      maxStreak: 6,
      gamesPlayed: 10,
      gamesWon: 7,
      bestPayout: 2500,
    });
    const serialized = JSON.stringify(game.exportProfile());
    assert.deepEqual(WordleGambleGame.parseProfile(serialized), {
      chips: 1250,
      streak: 4,
      maxStreak: 6,
      gamesPlayed: 10,
      gamesWon: 7,
      bestPayout: 2500,
    });

    const fallback = {
      chips: STARTING_CHIPS,
      streak: 0,
      maxStreak: 0,
      gamesPlayed: 0,
      gamesWon: 0,
      bestPayout: 0,
    };
    assert.deepEqual(WordleGambleGame.parseProfile('{bad json'), fallback);
    assert.deepEqual(WordleGambleGame.parseProfile(null), fallback);
    assert.deepEqual(WordleGambleGame.parseProfile('[]'), fallback);
    assert.deepEqual(
      WordleGambleGame.parseProfile(JSON.stringify({ chips: -10, streak: 3, maxStreak: 1, gamesPlayed: 2, gamesWon: 5 })),
      { chips: STARTING_CHIPS, streak: 3, maxStreak: 3, gamesPlayed: 5, gamesWon: 5, bestPayout: 0 }
    );
  });
});
