'use strict';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const { createServer } = require('../server');
const { WordleGambleGame } = require('../src/engine');

const ROOT_DIR = path.resolve(__dirname, '..');

function httpGet(port, reqPath) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { hostname: '127.0.0.1', port, path: reqPath, method: 'GET', agent: false },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks).toString('utf8'),
          });
        });
      }
    );
    req.on('error', reject);
    req.end();
  });
}

describe('static server and asset integration', () => {
  let server;
  let port;

  before(async () => {
    server = createServer(ROOT_DIR);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    port = server.address().port;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('serves all application assets with HTTP 200 and proper Content-Type', async () => {
    const expected = [
      { path: '/', type: 'text/html' },
      { path: '/styles.css', type: 'text/css' },
      { path: '/src/words.js', type: 'application/javascript' },
      { path: '/src/daily.js', type: 'application/javascript' },
      { path: '/src/meanings.js', type: 'application/javascript' },
      { path: '/src/i18n.js', type: 'application/javascript' },
      { path: '/src/engine.js', type: 'application/javascript' },
      { path: '/src/sound.js', type: 'application/javascript' },
      { path: '/src/app.js', type: 'application/javascript' },
    ];

    for (const item of expected) {
      const res = await httpGet(port, item.path);
      assert.equal(res.statusCode, 200, `Expected 200 for ${item.path}`);
      assert.ok(
        (res.headers['content-type'] || '').includes(item.type),
        `Expected content-type ${item.type} for ${item.path}, got ${res.headers['content-type']}`
      );
      assert.ok(res.body.length > 0, `Expected non-empty body for ${item.path}`);
    }
  });

  it('returns 404 for unknown routes and blocks path traversal', async () => {
    const missing = await httpGet(port, '/nonexistent');
    assert.equal(missing.statusCode, 404);

    const traversal = await httpGet(port, '/../package.json');
    assert.ok(
      traversal.statusCode === 403 || traversal.statusCode === 404,
      `Expected 403/404 for traversal, got ${traversal.statusCode}`
    );

    const encodedTraversal = await httpGet(port, '/%2e%2e/package.json');
    assert.ok(
      encodedTraversal.statusCode === 403 || encodedTraversal.statusCode === 404,
      `Expected 403/404 for encoded traversal, got ${encodedTraversal.statusCode}`
    );
  });

  it('references only existing classic script files in index.html (no ES modules)', () => {
    const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
    const scriptTags = [...html.matchAll(/<script\b([^>]*)>/gi)];
    assert.ok(scriptTags.length >= 4, 'Expected at least 4 script tags');

    for (const match of scriptTags) {
      const attrs = match[1];
      assert.equal(/type\s*=\s*["']module["']/i.test(attrs), false, 'Should not use ES module scripts');
      const srcMatch = attrs.match(/src\s*=\s*["']([^"']+)["']/i);
      assert.ok(srcMatch, 'Script tag must have a src attribute');
      const scriptFile = path.join(ROOT_DIR, srcMatch[1]);
      assert.equal(fs.existsSync(scriptFile), true, `Referenced script missing: ${srcMatch[1]}`);
    }
  });
});

describe('multi-round end-to-end simulation', () => {
  it('maintains exact chip and stat invariants across wins, losses, bankruptcy, and reload', () => {
    const playWord = (game, word) => {
      for (const ch of word) game.addLetter(ch);
      return game.submitGuess();
    };

    const game = new WordleGambleGame({ answer: 'ROYAL', chips: 1000, bet: 100 });

    // Round 1: bet 250, win on attempt 3 (3x -> 750 payout, net +500 => 1500)
    assert.equal(game.selectBet(250).ok, true);
    assert.equal(playWord(game, 'CRANE').status, 'playing');
    assert.equal(playWord(game, 'POKER').status, 'playing');
    const r1 = playWord(game, 'ROYAL');
    assert.equal(r1.status, 'won');
    assert.equal(r1.payout, 750);
    assert.equal(game.chips, 1500);
    assert.equal(game.streak, 1);

    // Round 2: ALL IN (1500), lose in 6 attempts => chips = 0, streak = 0
    game.startNewRound('LUCKY');
    assert.equal(game.selectAllIn().ok, true);
    const misses = ['CRANE', 'SLATE', 'SOUND', 'PLANT', 'BRICK', 'STEAM'];
    for (const w of misses) playWord(game, w);
    assert.equal(game.status, 'lost');
    assert.equal(game.chips, 0);
    assert.equal(game.streak, 0);
    assert.equal(game.maxStreak, 1);

    // Reload after bankruptcy => 500 chips, 100 bet
    assert.equal(game.reloadChips().ok, true);
    game.startNewRound('FLAME');
    assert.equal(game.chips, 500);
    assert.equal(game.bet, 100);

    // Round 3: win on attempt 1 (10x -> 1000 payout, net +900 => 1400)
    const r3 = playWord(game, 'FLAME');
    assert.equal(r3.status, 'won');
    assert.equal(r3.payout, 1000);
    assert.equal(game.chips, 1400);
    assert.equal(game.gamesPlayed, 3);
    assert.equal(game.gamesWon, 2);
    assert.equal(game.streak, 1);
    assert.equal(game.maxStreak, 1);
    assert.equal(game.bestPayout, 1000);

    // Profile reload preserves all stats
    const restored = new WordleGambleGame(WordleGambleGame.parseProfile(JSON.stringify(game.exportProfile())));
    assert.deepEqual(restored.exportProfile(), game.exportProfile());
  });
});
