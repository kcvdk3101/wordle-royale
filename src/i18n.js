(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.WordleI18n = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const SUPPORTED_LANGS = Object.freeze(['vi', 'en']);
  const DEFAULT_LANG = 'vi';

  const MONTHS = {
    vi: [
      'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
      'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12',
    ],
    en: [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ],
  };

  const WEEKDAYS = {
    vi: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'],
    en: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
  };

  const STRINGS = {
    vi: {
      // Header & Modes
      modeDaily: 'Ngày · {date}',
      modeUnlimited: 'Chơi Vô tận',
      modeUnlimitedShort: 'Vô tận',
      modeDouble: 'Nhân đôi 2×',
      chipsLabel: 'Chip',
      dailyStreakLabel: 'Chuỗi ngày',
      langSwitchTitle: 'Đổi sang tiếng Anh (EN)',
      langSwitchAria: 'Đổi ngôn ngữ sang tiếng Anh',
      calendarBtnTitle: 'Mở lịch Từ của Ngày',
      unlimitedBtnTitle: 'Chuyển sang chế độ Chơi Vô tận',
      statsBtnTitle: 'Thống kê',
      muteTitle: 'Tắt âm thanh',
      unmuteTitle: 'Bật âm thanh',
      rulesBtnTitle: 'Cách chơi & Chế độ Khó',

      // Betting Strip
      lettersLabel: 'Số chữ',
      lettersTitleDaily: 'Chế độ Ngày luôn cố định 5 chữ cái',
      lettersTitleLocked: 'Hoàn thành ván hiện tại để đổi số chữ',
      lettersTitleOpen: 'Chọn độ dài từ (4, 5 hoặc 6 chữ cái)',
      allIn: 'TẤT TAY',
      betLabel: 'Cược',
      lockedTitle: 'Mức cược đã khóa cho ván này',
      payoutTitle: 'Tiền thưởng nếu đoán đúng ở hàng hiện tại',
      hardBadge: 'KHÓ',
      hardBadgeTitle: 'Chế độ Khó đang bật (+0.5× thưởng)',
      doubleBanner: 'Nhân đôi hay Mất trắng · 4 lượt · 2×',
      hintBtn: 'Gợi ý −{cost}',
      reloadBtn: 'Nạp +500',
      newHandBtn: 'Ván mới',
      foldHandBtn: 'Bỏ ván',
      playUnlimitedBtn: 'Chơi Vô tận',
      rowMultTitle: 'Đoán trúng ở hàng {row} nhận {mult}× tiền cược',

      // Keyboard
      enterAria: 'Gửi từ đoán',
      backspaceAria: 'Xóa chữ cái',

      // Calendar Modal
      calTitle: 'Lịch Từ của Ngày',
      calCloseAria: 'Đóng lịch',
      calPrevAria: 'Tháng trước',
      calNextAria: 'Tháng sau',
      calWon: 'Thắng',
      calLost: 'Lỡ',
      calToday: 'Hôm nay',
      calTodayBtn: 'Từ hôm nay',
      calUnlimitedBtn: 'Chơi Vô tận',

      // Stats Modal
      statsTitle: 'Thống kê',
      statsCloseAria: 'Đóng thống kê',
      statPlayed: 'Đã chơi',
      statWinPct: 'Tỷ lệ thắng',
      statDailyStreak: 'Chuỗi ngày',
      statDailyMax: 'Kỷ lục ngày',
      statBestPayout: 'Thắng lớn nhất',
      statDistribution: 'Phân bố số lượt đoán',

      // Rules Modal
      rulesTitle: 'Cách chơi',
      rulesCloseAria: 'Đóng hướng dẫn',
      rulesIntro: 'Bắt đầu với <strong>Từ của Ngày</strong> để tích chuỗi thắng, sau đó chơi tiếp không giới hạn ở chế độ <strong>Vô tận</strong>. Mức cược sẽ khóa ngay sau lượt đoán hợp lệ đầu tiên.',
      legendCorrect: 'Đúng chữ, đúng vị trí',
      legendPresent: 'Có trong từ, sai vị trí',
      legendAbsent: 'Không có trong từ',
      hardModeTitle: 'Chế độ Khó',
      hardModeDesc: 'Bắt buộc dùng lại các chữ xanh/vàng đã mở ở lượt sau.',
      ladderTitle: 'Hệ số thưởng theo hàng',
      ladderRow: 'Hàng {row}',
      rulesFootnote: 'Bí từ? Mua 1 lần <strong>Gợi ý</strong> mỗi ván để loại bỏ 3 chữ sai. Hết chip? Bấm <strong>Nạp +500</strong> bất cứ lúc nào khi về 0 chip.',
      replayTourBtn: 'Xem lại hướng dẫn nhanh',

      // Result Modal
      resultWordLabel: 'Từ bí mật là',
      resultWager: 'Tiền cược',
      resultMultiplier: 'Hệ số',
      resultPayoutLabel: 'Tiền thưởng',
      resultLossLabel: 'Kết quả',
      resultBankroll: 'Số dư chip',
      badgeDoubleWin: 'Nhân đôi thành công',
      titleDoubleWin: 'Thắng gấp đôi!',
      badgeDailyStreak: 'Chuỗi ngày {streak}',
      titleDailyJackpot: 'Nổ hũ Ngày!',
      titleDailyWin: 'Qua màn Ngày!',
      badgeBigWin: 'Thắng lớn',
      badgeWinStreak: 'Chuỗi {streak} ván thắng',
      badgeNiceSolve: 'Đoán chuẩn',
      titleJackpot: 'Nổ hũ!',
      titleWin: 'Thắng rồi!',
      badgeDailyOver: 'Hết lượt Ngày',
      badgeDoubleBusted: 'Mất lượt nhân đôi',
      badgeRoundOver: 'Hết lượt',
      titleHouseWins: 'Nhà cái thắng!',
      titleSoClose: 'Suýt trúng!',
      shareBtn: 'Chia sẻ kết quả',
      copiedBtn: 'Đã chép!',
      doubleBtn: 'Nhân đôi (Ăn {amount})',
      reloadModalBtn: 'Nạp +500 Chip',
      nextUnlimitedBroke: 'Chơi Vô tận (0 Chip)',
      nextDealHand: 'Chia ván tiếp',

      // Toasts
      toastTooShort: 'Chưa đủ số chữ cái',
      toastInvalidWord: 'Từ này không có trong từ điển tiếng Anh',
      toastHardPosition: 'Chế độ Khó: Ô thứ {position} phải là chữ {letter}',
      toastHardInclude: 'Chế độ Khó: Phải có chữ {letter}',
      toastNoChips: 'Hết chip rồi — bấm Nạp +500 nhé',
      toastBetLocked: 'Đã chốt cược: {bet} chip',
      toastBetIsLocked: 'Mức cược đã khóa cho ván này',
      toastNotEnoughChipsBet: 'Không đủ chip cho mức cược này',
      toastDailyLockedLen: 'Chế độ Ngày luôn cố định 5 chữ cái',
      toastFinishToChangeLen: 'Hoàn thành ván này để đổi số chữ',
      toastSwitchedLen: 'Chế độ Vô tận {len} chữ cái',
      toastDailyCompleted: 'Từ ngày {date} đã xong ({status})',
      toastDailySelected: 'Từ của Ngày · {date}',
      toastDailyDoneAuto: 'Đã xong Từ hôm nay — chuyển sang Chơi Vô tận',
      toastForfeited: 'Đã chia ván mới — bỏ cược ván trước',
      toastUnlimitedNew: 'Chế độ Vô tận · Ván mới',
      toastAlreadyUnlimited: 'Bạn đang ở chế độ Chơi Vô tận',
      toastDoubleStart: 'Nhân đôi hay Mất trắng! Cược: {bet} chip',
      toastDoubleNoChips: 'Không đủ chip để nhân đôi',
      toastNeedHintChips: 'Cần {cost} chip để mua gợi ý',
      toastHintUsed: 'Bạn đã dùng gợi ý ở ván này rồi',
      toastNoHintsLeft: 'Không còn chữ sai nào để loại thêm',
      toastHintRemoved: 'Đã loại 3 chữ sai: {letters}',
      toastCopied: 'Đã sao chép kết quả',
      toastCopyFailed: 'Trình duyệt không hỗ trợ sao chép tự động',
      toastReloadOnlyZero: 'Chỉ nạp thêm khi số dư về 0 chip',
      toastReloaded: 'Đã nạp +500 chip!',
      toastFinishHard: 'Hoàn thành ván này trước khi đổi Chế độ Khó',
      toastHardOn: 'Đã bật Chế độ Khó (+0.5× thưởng)',
      toastHardOff: 'Đã tắt Chế độ Khó',

      // Spotlight Onboarding Tour (3 steps)
      tourStep: '{step} / {total}',
      tourSkip: 'Bỏ qua',
      tourPrev: 'Quay lại',
      tourNext: 'Tiếp theo',
      tourDone: 'Bắt đầu chơi!',
      tour1Title: '1. Chọn mức Chip cược',
      tour1Desc: 'Chọn chip (50, 100, 250 hoặc TẤT TAY) trước khi đoán từ đầu tiên. Cược chỉ bị khóa khi bạn gửi từ tiếng Anh hợp lệ đầu tiên — ở chế độ Vô tận bạn còn chọn được 4, 5 hoặc 6 chữ cái.',
      tour2Title: '2. Đoán từ & đọc 3 màu gợi ý',
      tour2Desc: 'Nhập một từ tiếng Anh rồi nhấn ENTER. Dựa vào màu lật ra để suy luận cho lượt sau — cuối mỗi ván game sẽ hiện thêm nghĩa tiếng Việt của từ bí mật!',
      tourDemoCorrect: 'Đúng chỗ',
      tourDemoPresent: 'Sai chỗ',
      tourDemoAbsent: 'Không có',
      tour3Title: '3. Thưởng tới 10× & Chuỗi ngày',
      tour3Desc: 'Đoán trúng càng sớm hệ số thưởng càng cao (từ 10× ở hàng 1 xuống 1.2× ở hàng 6). Thắng Từ của Ngày để tăng Chuỗi ngày, chơi xong có thể cày tiếp ở Chơi Vô tận!',
    },
    en: {
      // Header & Modes
      modeDaily: 'Daily · {date}',
      modeUnlimited: 'Play Unlimited',
      modeUnlimitedShort: 'Play Unlimited',
      modeDouble: '2× Bonus',
      chipsLabel: 'Chips',
      dailyStreakLabel: 'Daily',
      langSwitchTitle: 'Switch to Vietnamese (VI)',
      langSwitchAria: 'Switch language to Vietnamese',
      calendarBtnTitle: 'Open daily calendar',
      unlimitedBtnTitle: 'Switch to Unlimited mode',
      statsBtnTitle: 'Statistics',
      muteTitle: 'Mute sound',
      unmuteTitle: 'Unmute sound',
      rulesBtnTitle: 'Rules & Hard Mode',

      // Betting Strip
      lettersLabel: 'Letters',
      lettersTitleDaily: 'Daily mode is always 5 letters',
      lettersTitleLocked: 'Finish this hand to change word length',
      lettersTitleOpen: 'Choose word length (4, 5, or 6 letters)',
      allIn: 'ALL IN',
      betLabel: 'Bet',
      lockedTitle: 'Wager locked for this hand',
      payoutTitle: 'Potential payout if solved on the current row',
      hardBadge: 'HARD',
      hardBadgeTitle: 'Hard Mode active (+0.5× payout)',
      doubleBanner: 'Double or Nothing · 4 tries · 2×',
      hintBtn: 'Hint −{cost}',
      reloadBtn: 'Reload +500',
      newHandBtn: 'New Hand',
      foldHandBtn: 'Fold Hand',
      playUnlimitedBtn: 'Play Unlimited',
      rowMultTitle: 'Win on row {row} for {mult}× payout',

      // Keyboard
      enterAria: 'Submit guess',
      backspaceAria: 'Delete letter',

      // Calendar Modal
      calTitle: 'Daily Calendar',
      calCloseAria: 'Close calendar',
      calPrevAria: 'Previous month',
      calNextAria: 'Next month',
      calWon: 'Won',
      calLost: 'Missed',
      calToday: 'Today',
      calTodayBtn: "Today's Daily",
      calUnlimitedBtn: 'Play Unlimited',

      // Stats Modal
      statsTitle: 'Statistics',
      statsCloseAria: 'Close statistics',
      statPlayed: 'Played',
      statWinPct: 'Win %',
      statDailyStreak: 'Daily Streak',
      statDailyMax: 'Best Daily',
      statBestPayout: 'Best single payout',
      statDistribution: 'Guess distribution',

      // Rules Modal
      rulesTitle: 'How to play',
      rulesCloseAria: 'Close rules',
      rulesIntro: "Start with today's <strong>Daily</strong> puzzle to build your Daily Streak, then keep playing in <strong>Unlimited</strong> mode. Your bet locks on the first valid guess.",
      legendCorrect: 'Right letter, right spot',
      legendPresent: 'In the word, wrong spot',
      legendAbsent: 'Not in the word',
      hardModeTitle: 'Hard Mode',
      hardModeDesc: 'Revealed hints must be reused in later guesses.',
      ladderTitle: 'Row payouts',
      ladderRow: 'Row {row}',
      rulesFootnote: 'Stuck? Buy 1 <strong>Hint</strong> per hand to cross out 3 wrong letters. Out of chips? Hit <strong>Reload +500</strong> anytime at 0 chips.',
      replayTourBtn: 'Replay quick tour',

      // Result Modal
      resultWordLabel: 'The word was',
      resultWager: 'Wager',
      resultMultiplier: 'Multiplier',
      resultPayoutLabel: 'Payout',
      resultLossLabel: 'Result',
      resultBankroll: 'Bankroll',
      badgeDoubleWin: 'Double or Nothing',
      titleDoubleWin: 'Double Jackpot!',
      badgeDailyStreak: 'Daily Streak {streak}',
      titleDailyJackpot: 'Daily Jackpot!',
      titleDailyWin: 'Daily Cleared!',
      badgeBigWin: 'Big payout',
      badgeWinStreak: '{streak} win streak',
      badgeNiceSolve: 'Nice solve',
      titleJackpot: 'Jackpot!',
      titleWin: 'You won!',
      badgeDailyOver: 'Daily over',
      badgeDoubleBusted: 'Double busted',
      badgeRoundOver: 'Round over',
      titleHouseWins: 'House wins!',
      titleSoClose: 'So close!',
      shareBtn: 'Share Result',
      copiedBtn: 'Copied!',
      doubleBtn: 'Double or Nothing (Win {amount})',
      reloadModalBtn: 'Reload +500 Chips',
      nextUnlimitedBroke: 'Play Unlimited (0 Chips)',
      nextDealHand: 'Deal Next Hand',

      // Toasts
      toastTooShort: 'Not enough letters',
      toastInvalidWord: 'Not in word list',
      toastHardPosition: 'Letter {position} must be {letter}',
      toastHardInclude: 'Guess must include {letter}',
      toastNoChips: 'Out of chips — Reload +500',
      toastBetLocked: 'Bet locked: {bet} chips',
      toastBetIsLocked: 'Bet is locked for this hand',
      toastNotEnoughChipsBet: 'Not enough chips for that bet',
      toastDailyLockedLen: 'Daily mode is always 5 letters',
      toastFinishToChangeLen: 'Finish this hand to change word length',
      toastSwitchedLen: '{len}-letter Unlimited mode',
      toastDailyCompleted: 'Daily {date} completed ({status})',
      toastDailySelected: 'Daily · {date}',
      toastDailyDoneAuto: "Today's Daily done — playing Unlimited",
      toastForfeited: 'New hand dealt — prior bet forfeited',
      toastUnlimitedNew: 'Unlimited mode · New hand dealt',
      toastAlreadyUnlimited: 'Already in Unlimited mode',
      toastDoubleStart: 'Double or Nothing! Stake: {bet}',
      toastDoubleNoChips: 'Not enough chips to double',
      toastNeedHintChips: 'Need {cost} chips for a hint',
      toastHintUsed: 'Hint already used this hand',
      toastNoHintsLeft: 'No wrong letters left to eliminate',
      toastHintRemoved: 'Removed: {letters}',
      toastCopied: 'Result copied to clipboard',
      toastCopyFailed: 'Copy unavailable in this browser',
      toastReloadOnlyZero: 'Reload available only at 0 chips',
      toastReloaded: 'Reloaded +500 chips!',
      toastFinishHard: 'Finish this hand before changing Hard Mode',
      toastHardOn: 'Hard Mode ON (+0.5× bonus)',
      toastHardOff: 'Hard Mode OFF',

      // Spotlight Onboarding Tour (3 steps)
      tourStep: '{step} / {total}',
      tourSkip: 'Skip',
      tourPrev: 'Back',
      tourNext: 'Next',
      tourDone: 'Start Playing!',
      tour1Title: '1. Pick your chip wager',
      tour1Desc: 'Choose a chip bet (50, 100, 250, or ALL IN) before your first guess. Your bet only locks once you submit a valid word — and in Unlimited mode you can pick 4, 5, or 6 letters.',
      tour2Title: '2. Guess & read the 3 colors',
      tour2Desc: 'Type a valid English word and press ENTER. Use the flipped tile colors as clues for your next row.',
      tourDemoCorrect: 'Right spot',
      tourDemoPresent: 'Wrong spot',
      tourDemoAbsent: 'Not in word',
      tour3Title: '3. Win up to 10× & Daily Streak',
      tour3Desc: 'Solving earlier multiplies your payout up to 10× (Row 1 down to 1.2× on Row 6). Win each Daily puzzle to grow your Daily Streak, then keep playing in Play Unlimited!',
    },
  };

  function resolveLang(lang) {
    return SUPPORTED_LANGS.includes(lang) ? lang : DEFAULT_LANG;
  }

  function t(lang, key, params) {
    const code = resolveLang(lang);
    const dict = STRINGS[code] || STRINGS[DEFAULT_LANG];
    let text = Object.prototype.hasOwnProperty.call(dict, key)
      ? dict[key]
      : (STRINGS.en[key] || key);
    if (params && typeof params === 'object') {
      for (const k of Object.keys(params)) {
        text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(params[k]));
      }
    }
    return text;
  }

  function getWeekdays(lang) {
    const code = resolveLang(lang);
    return WEEKDAYS[code].slice();
  }

  function formatMonthLabel(lang, year, monthIndex) {
    const code = resolveLang(lang);
    const name = MONTHS[code][monthIndex] || MONTHS.en[monthIndex] || '';
    return `${name} ${year}`;
  }

  return {
    SUPPORTED_LANGS,
    DEFAULT_LANG,
    STRINGS,
    MONTHS,
    WEEKDAYS,
    resolveLang,
    t,
    getWeekdays,
    formatMonthLabel,
  };
}));
