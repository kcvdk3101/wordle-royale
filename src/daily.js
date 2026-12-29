(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.WordleDaily = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const EPOCH_UTC = Date.UTC(2026, 0, 1); // 2026-01-01 = Daily #1
  const MS_PER_DAY = 86400000;
  const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function formatDateKey(date) {
    const d = date instanceof Date ? date : new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function parseDateKey(dateKey) {
    if (typeof dateKey !== 'string') return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
    if (!match) return null;
    const year = Number.parseInt(match[1], 10);
    const monthIndex = Number.parseInt(match[2], 10) - 1;
    const day = Number.parseInt(match[3], 10);
    if (monthIndex < 0 || monthIndex > 11 || day < 1 || day > 31) return null;
    const probe = new Date(year, monthIndex, day);
    if (probe.getFullYear() !== year || probe.getMonth() !== monthIndex || probe.getDate() !== day) {
      return null;
    }
    return { year, monthIndex, day };
  }

  function formatDisplayDate(dateKey) {
    const parsed = parseDateKey(dateKey);
    if (!parsed) return '';
    return `${pad2(parsed.day)}/${pad2(parsed.monthIndex + 1)}/${parsed.year}`;
  }

  function getPreviousDateKey(dateKey) {
    const parsed = parseDateKey(dateKey);
    if (!parsed) return null;
    const prev = new Date(parsed.year, parsed.monthIndex, parsed.day - 1);
    return formatDateKey(prev);
  }

  function compareDateKeys(a, b) {
    if (a === b) return 0;
    return a < b ? -1 : 1;
  }

  // FNV-1a 32-bit hash for deterministic daily word selection
  function hashDateKey(dateKey) {
    const input = `wordle-royale:${String(dateKey).trim()}`;
    let hash = 0x811c9dc5;
    for (let i = 0; i < input.length; i++) {
      hash ^= input.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    return hash >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getDailyWord(dateKey, answerWords) {
    if (!Array.isArray(answerWords) || answerWords.length === 0) {
      throw new Error('answerWords must be a non-empty array');
    }
    const rng = mulberry32(hashDateKey(dateKey));
    const idx = Math.floor(rng() * answerWords.length);
    return answerWords[Math.max(0, Math.min(answerWords.length - 1, idx))];
  }

  function getDailyNumber(dateKey) {
    const parsed = parseDateKey(dateKey);
    if (!parsed) return 1;
    const targetUtc = Date.UTC(parsed.year, parsed.monthIndex, parsed.day);
    const diffDays = Math.floor((targetUtc - EPOCH_UTC) / MS_PER_DAY) + 1;
    return Math.max(1, diffDays);
  }

  function buildCalendarMonth(year, monthIndex, todayKey, dailyHistory = {}) {
    const safeHistory = dailyHistory && typeof dailyHistory === 'object' ? dailyHistory : {};
    const first = new Date(year, monthIndex, 1);
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    // Monday-first grid: Monday=0 .. Sunday=6
    const leadingBlanks = (first.getDay() + 6) % 7;

    const days = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
      const entry = safeHistory[dateKey];
      const status = entry && (entry.status === 'won' || entry.status === 'lost') ? entry.status : null;
      days.push({
        dateKey,
        day,
        displayDate: `${pad2(day)}/${pad2(monthIndex + 1)}/${year}`,
        isToday: dateKey === todayKey,
        isFuture: compareDateKeys(dateKey, todayKey) > 0,
        status,
        attempts: entry && Number.isInteger(entry.attempt) ? entry.attempt : null,
        payout: entry && Number.isInteger(entry.payout) ? entry.payout : 0,
      });
    }

    return {
      year,
      monthIndex,
      label: `${MONTH_NAMES[monthIndex]} ${year}`,
      leadingBlanks,
      days,
    };
  }

  return {
    MONTH_NAMES,
    formatDateKey,
    parseDateKey,
    formatDisplayDate,
    getPreviousDateKey,
    compareDateKeys,
    hashDateKey,
    getDailyWord,
    getDailyNumber,
    buildCalendarMonth,
  };
}));
