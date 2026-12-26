/* 萌宠英语乐园 · M5 系统模块公共规则引擎（码工 C：刘云）
 * 同时运行于 Node 后端与浏览器本地（离线降级），保证前后端口径完全一致。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PetRules = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DEFAULT_CONFIG = {
    masteryMaster: 3,
    masteryReviewBelow: -2,
    validAccuracy: 0.8,
    dailyRewardCap: 5,
    coinsPerUnit: 3,
    expPerUnit: 5,
    xpPerLevel: 500,
    difficultyMin: 1,
    difficultyMax: 3,
    streakUp: 3,
    streakDown: 2,
    signCoins: 20,
    recordLimit: 200,
    settledIdLimit: 1000
  };

  const STORAGE_KEYS = [
    'user.profile', 'pet.profile', 'learn.progress', 'learn.records',
    'wrong.book', 'coin.task', 'stats.daily', 'meta.version', 'stats.weekly'
  ];

  function pad(n) { return String(n).padStart(2, '0'); }
  function dateKey(d) {
    const dt = d instanceof Date ? d : new Date(d || Date.now());
    return dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate());
  }
  function yesterdayOf(key) {
    const parts = key.split('-').map(Number);
    const d = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
    d.setDate(d.getDate() - 1);
    return dateKey(d);
  }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function cfgOf(config) { return Object.assign({}, DEFAULT_CONFIG, config || {}); }

  function createInitialState(options) {
    const o = options || {};
    const now = o.now || Date.now();
    const grade = clamp(Number(o.grade) || 1, 1, 3);
    const initUP = {};
    for (let u = 0; u < 12; u++) initUP[u] = { unit: u, total: 10, mastered: 0, completed: false, unlocked: u === 0 };
    return {
      version: 1,
      profile: { nickname: o.nickname || '', grade, parentTimeLimit: 20, createdAt: now, updatedAt: now },
      pet: {
        petType: o.petType || 'cat', activePet: o.petType || 'cat',
        level: 1, exp: Number(o.xp) || 0, happiness: 85, satiety: 70, intimacy: 60,
        ownedItems: [], ownedPets: ['cat', 'dog', 'panda'], updatedAt: now
      },
      learn: {
        mastery: {}, letterMastery: {}, learnedSet: [], unlockedUnits: [0], unitProgress: initUP,
        reviewQueue: [], restricted: {}, correctFacts: {}, wrongFacts: {},
        difficulty: { level: grade, combo: 0, initialized: true }
      },
      records: [],
      wrong: {},
      coin: {
        coinBalance: o.coins === undefined ? 1280 : Number(o.coins) || 0,
        dailyTaskStatus: {}, signRecords: { lastDate: '', count: 0, dates: [] },
        rewardCount: { date: dateKey(new Date(now)), byKnowledge: {} }, updatedAt: now
      },
      statsDaily: {},
      meta: { version: 1, schemaVersion: 1, revision: 1, updatedAt: now, settledIds: [], migratedAt: 0 }
    };
  }

  function normalizeState(raw) {
    const base = createInitialState({ now: (raw && raw.meta && raw.meta.updatedAt) || Date.now() });
    if (!raw || typeof raw !== 'object') return base;
    const s = Object.assign(base, clone(raw));
    s.profile = Object.assign(base.profile, raw.profile || {});
    s.pet = Object.assign(base.pet, raw.pet || {});
    s.learn = Object.assign(base.learn, raw.learn || {});
    s.learn.mastery = Object.assign({}, raw.learn && raw.learn.mastery || {});
    s.learn.letterMastery = Object.assign({}, raw.learn && raw.learn.letterMastery || {});
    s.learn.learnedSet = Array.isArray(raw.learn && raw.learn.learnedSet) ? raw.learn.learnedSet.slice() : [];
    s.learn.unlockedUnits = Array.isArray(raw.learn && raw.learn.unlockedUnits) && raw.learn.unlockedUnits.length ? raw.learn.unlockedUnits.slice() : [0];
    s.learn.unitProgress = Object.assign({}, base.learn.unitProgress, raw.learn && raw.learn.unitProgress || {});
    s.learn.reviewQueue = Array.isArray(raw.learn && raw.learn.reviewQueue) ? raw.learn.reviewQueue.slice() : [];
    s.learn.restricted = Object.assign({}, raw.learn && raw.learn.restricted || {});
    s.learn.correctFacts = Object.assign({}, raw.learn && raw.learn.correctFacts || {});
    s.learn.wrongFacts = Object.assign({}, raw.learn && raw.learn.wrongFacts || {});
    s.learn.difficulty = Object.assign({ level: s.profile.grade || 1, combo: 0, initialized: true }, raw.learn && raw.learn.difficulty || {});
    s.records = Array.isArray(raw.records) ? raw.records.slice(0, 200) : [];
    s.wrong = Object.assign({}, raw.wrong || {});
    s.coin = Object.assign(base.coin, raw.coin || {});
    s.coin.signRecords = Object.assign(base.coin.signRecords, raw.coin && raw.coin.signRecords || {});
    s.coin.rewardCount = Object.assign({ date: '', byKnowledge: {} }, raw.coin && raw.coin.rewardCount || {});
    s.coin.rewardCount.byKnowledge = Object.assign({}, raw.coin && raw.coin.rewardCount && raw.coin.rewardCount.byKnowledge || {});
    s.statsDaily = Object.assign({}, raw.statsDaily || {});
    s.meta = Object.assign(base.meta, raw.meta || {});
    s.meta.settledIds = Array.isArray(raw.meta && raw.meta.settledIds) ? raw.meta.settledIds.slice() : [];
    return s;
  }

  function vocabGroups(vocabData) {
    const words = Array.isArray(vocabData) ? vocabData : (vocabData && vocabData.words) || [];
    const byUnit = {};
    const wordSet = {};
    for (const w of words) {
      const key = w.word || w.w;
      if (!key) continue;
      const u = Number(w.unit) || 0;
      (byUnit[u] = byUnit[u] || []).push(key);
      wordSet[key] = true;
    }
    return { byUnit, wordSet };
  }

  function refreshDerived(next, vocabData, today, now) {
    const cfg = cfgOf();
    const groups = vocabGroups(vocabData);
    const m = next.learn.mastery;
    const reviewQueue = Object.keys(groups.wordSet).filter(w => (Number(m[w]) || 0) < cfg.masteryReviewBelow).sort();
    next.learn.reviewQueue = reviewQueue;

    const unlocked = new Set((next.learn.unlockedUnits || [0]).map(Number));
    unlocked.add(0);
    const unitProgress = {};
    const sortedUnits = Object.keys(groups.byUnit).map(Number).sort((a, b) => a - b);
    for (const u of sortedUnits) {
      const list = groups.byUnit[u] || [];
      const mastered = list.filter(w => (Number(m[w]) || 0) >= cfg.masteryMaster).length;
      const total = list.length;
      const completed = total > 0 && mastered === total;
      unitProgress[u] = { unit: u, total, mastered, completed, unlocked: unlocked.has(u) };
      if (completed && sortedUnits.includes(u + 1)) {
        unlocked.add(u + 1);
        unitProgress[u + 1] = unitProgress[u + 1] || { unit: u + 1, total: (groups.byUnit[u + 1] || []).length, mastered: 0, completed: false, unlocked: true };
        unitProgress[u + 1].unlocked = true;
      }
    }
    // 已解锁不回锁（X11）：只取历史已解锁与本次新增解锁的并集
    const finalUnlocked = Array.from(new Set([...(next.learn.unlockedUnits || []), ...Array.from(unlocked)])).map(Number).sort((a, b) => a - b);
    next.learn.unlockedUnits = finalUnlocked;
    for (const u of finalUnlocked) if (unitProgress[u]) unitProgress[u].unlocked = true;
    next.learn.unitProgress = unitProgress;
  }

  function stepDifficulty(diff, firstCorrect, config) {
    const c = cfgOf(config);
    let level = clamp(Number(diff && diff.level) || 1, c.difficultyMin, c.difficultyMax);
    let combo = Number(diff && diff.combo) || 0;
    combo = firstCorrect ? Math.max(0, combo) + 1 : Math.min(0, combo) - 1;
    if (combo >= c.streakUp) { level = Math.min(c.difficultyMax, level + 1); combo = 0; }
    else if (combo <= -c.streakDown) { level = Math.max(c.difficultyMin, level - 1); combo = 0; }
    return { level, combo, initialized: true };
  }

  function normalizeMode(payload) {
    if (payload.mode === 'review' || payload.review === true) return 'review';
    if (payload.mode === 'exam' || payload.exam === true) return 'exam';
    return 'normal';
  }

  function findRecord(state, sessionId) {
    for (const r of state.records) if (r.sessionId === sessionId) return r;
    return null;
  }

  function dayStat(next, today) {
    if (!next.statsDaily[today]) {
      next.statsDaily[today] = { studyDate: today, dailyDuration: 0, learnedWords: 0, sessionCount: 0, totalQuestions: 0, totalCorrect: 0, avgAccuracy: 0, weakPoints: [], coinsEarned: 0, expEarned: 0 };
    }
    return next.statsDaily[today];
  }

  function settleSession(state, payload, vocabData, config, nowMs) {
    const c = cfgOf(config);
    const now = nowMs || Date.now();
    const p = payload || {};
    const sessionId = typeof p.sessionId === 'string' ? p.sessionId.trim().slice(0, 128) : '';
    if (!sessionId) throw new Error('sessionId 不能为空');
    const next = normalizeState(state);

    const existing = (next.meta.settledIds.includes(sessionId) && findRecord(next, sessionId)) || findRecord(next, sessionId);
    if (existing) return { state: next, settlement: clone(existing), duplicate: true };

    if (p.completed === false) {
      return {
        state: next, duplicate: false,
        settlement: {
          sessionId, status: 'unfinished', completed: false, valid: false, rewardGranted: false,
          coinsDelta: 0, expDelta: 0, reason: '本局未完成，不发放奖励、不写入掌握值（G18/C14）', settledAt: now
        }
      };
    }

    const mode = normalizeMode(p);
    const unitId = Number(p.unitId) || 0;
    const gameType = p.gameType !== undefined ? p.gameType : 'game';
    const duration = Math.max(0, Math.round(Number(p.duration || p.seconds) || 0));
    const today = dateKey(new Date(now));

    // 按 questionId 去重：同一题多次尝试只产生一份计分题（G13/C05）
    const rawAnswers = Array.isArray(p.answers) ? p.answers : [];
    const seenQ = new Set();
    const uniqAnswers = [];
    rawAnswers.forEach((a, i) => {
      if (!a || typeof a !== 'object') return;
      const qid = String(a.questionId || a.qid || ('q' + i));
      if (seenQ.has(qid)) return;
      seenQ.add(qid);
      uniqAnswers.push(Object.assign({ questionId: qid }, a));
    });

    const childAnswers = uniqAnswers.filter(a => (a.actor || 'child') === 'child');
    const parentAnswers = uniqAnswers.filter(a => (a.actor || 'child') === 'parent');
    const ds = dayStat(next, today);

    if (next.coin.rewardCount.date !== today) next.coin.rewardCount = { date: today, byKnowledge: {} };

    const masteryChanges = {};
    const wrongStatus = {};
    const groups = vocabGroups(vocabData);
    let newLearned = 0;
    const firstCorrectCount = childAnswers.filter(a => !!a.firstCorrect).length;

    for (const a of childAnswers) {
      const k = String(a.knowledgeId || a.word || a.w || '').trim();
      if (!k) continue;
      const isLetter = !!a.letter || (!groups.wordSet[k] && k.length === 1);
      const wc = a.c || (a.meaning || '');
      const we = a.e || '📘';
      const wUnit = a.unit !== undefined ? a.unit : unitId;
      const firstOk = !!a.firstCorrect;
      const finalOk = a.finalCorrect === undefined ? firstOk : !!a.finalCorrect;

      if (!isLetter && k.length > 1) {
        if (!next.learn.learnedSet.includes(k)) { next.learn.learnedSet.push(k); newLearned++; }
      }
      if (isLetter) {
        next.learn.letterMastery[k] = (next.learn.letterMastery[k] || 0) + (firstOk ? 1 : -1);
      }

      if (mode === 'review') {
        const reviewedOk = firstOk || finalOk;
        const entry = next.wrong[k];
        if (reviewedOk) {
          if (entry) {
            entry.reviewed = true;
            entry.reviewResult = { correct: true, at: now, sessionId };
          }
          next.learn.restricted[k] = false;
          wrongStatus[k] = 'reviewed';
        } else {
          const prev = entry || { wrongId: 'WB-' + k, word: k, knowledgePoint: 'unit:' + wUnit, sourceGame: String(gameType), wrongCount: 0, c: wc, e: we, unit: wUnit, letter: isLetter };
          prev.wrongCount = (prev.wrongCount || 0) + 1;
          prev.lastWrongTime = now;
          prev.reviewed = false;
          prev.reviewResult = { correct: false, at: now, sessionId };
          next.wrong[k] = prev;
          next.learn.restricted[k] = true;
          wrongStatus[k] = 'review_failed';
        }
        continue;
      }

      // 普通 / 考试模式：首次提交决定一次掌握值变化（G13/X05）；受限错题暂停正向进度增长（X12）
      if (firstOk) next.learn.correctFacts[k] = (next.learn.correctFacts[k] || 0) + 1;
      else next.learn.wrongFacts[k] = (next.learn.wrongFacts[k] || 0) + 1;

      let delta = firstOk ? 1 : -1;
      if (firstOk && next.learn.restricted[k]) delta = 0; // 保留事实记录、暂停进度增长
      const target = isLetter ? next.learn.letterMastery : next.learn.mastery;
      target[k] = (target[k] || 0) + delta;
      masteryChanges[k] = (masteryChanges[k] || 0) + delta;

      if (!firstOk) {
        const prev = next.wrong[k];
        next.wrong[k] = {
          wrongId: (prev && prev.wrongId) || 'WB-' + k,
          word: k,
          knowledgePoint: 'unit:' + wUnit,
          sourceGame: String(gameType),
          wrongCount: ((prev && prev.wrongCount) || 0) + 1,
          lastWrongTime: now,
          reviewed: false,
          reviewResult: (prev && prev.reviewResult) || null,
          c: wc || (prev && prev.c) || k,
          e: we || (prev && prev.e) || '📘',
          unit: wUnit,
          letter: isLetter
        };
        next.learn.restricted[k] = true;
        wrongStatus[k] = prev ? 'wrong_updated' : 'wrong_added';
      } else if (next.wrong[k]) {
        wrongStatus[k] = next.wrong[k].reviewed ? 'reviewed_ok' : 'restricted_no_growth';
      }

      if (mode === 'normal') next.learn.difficulty = stepDifficulty(next.learn.difficulty, firstOk, c);
    }

    const childCount = childAnswers.length;
    const accuracyRatio = childCount > 0 ? firstCorrectCount / childCount : 0;
    const accuracyPct = Math.round(accuracyRatio * 100);
    const isValidGame = mode === 'normal' && childCount > 0 && accuracyRatio >= c.validAccuracy - 1e-9;

    let rewardUnits = 0, cappedUnits = 0;
    if (isValidGame) {
      for (const a of childAnswers) {
        const kp = String(a.knowledgeId || a.word || ('unit:' + unitId));
        const used = next.coin.rewardCount.byKnowledge[kp] || 0;
        if (used < c.dailyRewardCap) {
          next.coin.rewardCount.byKnowledge[kp] = used + 1;
          rewardUnits++;
        } else cappedUnits++;
      }
    }
    const coinsDelta = isValidGame ? rewardUnits * c.coinsPerUnit : 0;
    const expDelta = isValidGame ? rewardUnits * c.expPerUnit : 0;

    let reason = '';
    if (mode === 'review') reason = '错题复习不占每日收益次数、不发放金币经验，仅更新复习状态（X06）';
    else if (mode === 'exam') reason = '考试仅生成成绩与学习记录、错题入错题本，不发闯关奖励（X13）';
    else if (childCount === 0) reason = '本局没有儿童计分题，不除零也不发放奖励（G14）';
    else if (!isValidGame) reason = '首次正确率不足 80%，本次不发奖励，继续加油！';
    else if (rewardUnits === 0) reason = '这些知识点今天的 5 次计收益次数已用完，仅记录学情（S05）';
    else if (cappedUnits > 0) reason = '有效闯关！部分知识点今日收益已达 5 次上限，其余正常发奖';
    else reason = '有效闯关（正确率 ≥80%），奖励已发放';

    next.coin.coinBalance += coinsDelta;
    next.pet.exp += expDelta;
    next.pet.level = Math.floor(next.pet.exp / c.xpPerLevel) + 1;
    if (isValidGame) next.pet.happiness = Math.min(100, (Number(next.pet.happiness) || 85) + 5);
    next.pet.updatedAt = now;
    next.coin.updatedAt = now;
    next.profile.updatedAt = now;
    next.profile.parentTimeLimit = Number(p.parentTimeLimit) || next.profile.parentTimeLimit;

    ds.dailyDuration += duration;
    ds.learnedWords += newLearned;
    ds.sessionCount += 1;
    ds.totalQuestions += childCount;
    ds.totalCorrect += firstCorrectCount;
    ds.avgAccuracy = ds.totalQuestions > 0 ? Math.round(100 * ds.totalCorrect / ds.totalQuestions) : 0;
    ds.coinsEarned = (ds.coinsEarned || 0) + coinsDelta;
    ds.expEarned = (ds.expEarned || 0) + expDelta;
    ds.weakPoints = next.learn.reviewQueue.slice(0, 5).concat(
      Object.keys(next.wrong).filter(k => !next.wrong[k].reviewed && next.learn.reviewQueue.indexOf(k) < 0).slice(0, 5 - Math.min(5, next.learn.reviewQueue.length))
    );

    refreshDerived(next, vocabData, today, now);

    const settlement = {
      sessionId, status: 'settled', completed: true, gameType, unitId, mode,
      scoredCount: childCount, firstCorrectCount,
      finalCorrectCount: childAnswers.filter(a => a.finalCorrect !== undefined ? !!a.finalCorrect : !!a.firstCorrect).length,
      accuracy: accuracyPct, rate: accuracyPct,
      valid: isValidGame, rewardGranted: coinsDelta > 0 || expDelta > 0,
      rewardUnits, knowledgeRewardCounts: clone(next.coin.rewardCount.byKnowledge),
      coinsDelta, expDelta, duration,
      reason, masteryChanges, wrongStatus,
      difficulty: clone(next.learn.difficulty),
      parentAnswerCount: parentAnswers.length,
      parentTrace: parentAnswers.map(a => ({ questionId: a.questionId, actor: 'parent', answer: a.answer || '', firstCorrect: !!a.firstCorrect, finalCorrect: !!a.finalCorrect })),
      startedAt: p.startedAt || null, settledAt: now
    };
    next.records.unshift(settlement);
    next.records = next.records.slice(0, c.recordLimit);
    if (!next.meta.settledIds.includes(sessionId)) next.meta.settledIds.push(sessionId);
    next.meta.settledIds = next.meta.settledIds.slice(-c.settledIdLimit);
    next.meta.revision = (next.meta.revision || 1) + 1;
    next.meta.updatedAt = now;

    return { state: next, settlement: clone(settlement), duplicate: false };
  }

  function applySignin(state, dateStr, config, nowMs) {
    const c = cfgOf(config);
    const now = nowMs || Date.now();
    const next = normalizeState(state);
    const today = dateStr || dateKey(new Date(now));
    const sr = next.coin.signRecords;
    if (sr.lastDate === today || (sr.dates || []).includes(today)) {
      return { state: next, signin: { date: today, count: sr.count || 1, coinsDelta: 0, duplicate: true } };
    }
    const count = sr.lastDate === yesterdayOf(today) ? (sr.count || 0) + 1 : 1;
    sr.lastDate = today;
    sr.count = count;
    sr.dates = Array.from(new Set([...(sr.dates || []), today])).slice(-365);
    next.coin.coinBalance += c.signCoins;
    next.pet.happiness = Math.min(100, (next.pet.happiness || 85) + 3);
    next.meta.revision = (next.meta.revision || 1) + 1;
    next.meta.updatedAt = now;
    return { state: next, signin: { date: today, count, coinsDelta: c.signCoins, duplicate: false } };
  }

  function computeWeeklyReport(state, refDateStr) {
    const s = normalizeState(state);
    const base = refDateStr ? new Date(refDateStr + 'T12:00:00') : new Date();
    const dow = base.getDay();
    const offsetToMon = dow === 0 ? -6 : 1 - dow;
    const mon = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offsetToMon, 12);
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i, 12);
      days.push(dateKey(d));
    }
    let dailyDuration = 0, learnedWords = 0, sessionCount = 0, totalQuestions = 0, totalCorrect = 0;
    for (const k of days) {
      const d = s.statsDaily[k];
      if (!d) continue;
      dailyDuration += d.dailyDuration || 0;
      learnedWords += d.learnedWords || 0;
      sessionCount += d.sessionCount || 0;
      totalQuestions += d.totalQuestions || 0;
      totalCorrect += d.totalCorrect || 0;
    }
    const weakPoints = s.learn.reviewQueue.slice(0, 5);
    return {
      version: 1,
      startDate: days[0], endDate: days[6],
      dailyDuration, learnedWords, sessionCount, totalQuestions, totalCorrect,
      accuracy: totalQuestions > 0 ? Math.round(100 * totalCorrect / totalQuestions) : null,
      weakPoints
    };
  }

  function toLocalStorageBundle(state) {
    const s = normalizeState(state);
    return {
      'user.profile': { version: 1, nickname: s.profile.nickname, grade: s.profile.grade, parentTimeLimit: s.profile.parentTimeLimit, createdAt: s.profile.createdAt, updatedAt: s.profile.updatedAt },
      'pet.profile': { version: 1, petType: s.pet.petType, activePet: s.pet.activePet, level: s.pet.level, exp: s.pet.exp, happiness: s.pet.happiness, satiety: s.pet.satiety, intimacy: s.pet.intimacy, ownedItems: s.pet.ownedItems, ownedPets: s.pet.ownedPets },
      'learn.progress': { version: 1, mastery: s.learn.mastery, letterMastery: s.learn.letterMastery, learnedSet: s.learn.learnedSet, unlockedUnits: s.learn.unlockedUnits, unitProgress: s.learn.unitProgress, reviewQueue: s.learn.reviewQueue, restricted: s.learn.restricted, correctFacts: s.learn.correctFacts, wrongFacts: s.learn.wrongFacts, difficulty: s.learn.difficulty },
      'learn.records': { version: 1, items: s.records },
      'wrong.book': { version: 1, items: s.wrong },
      'coin.task': { version: 1, coinBalance: s.coin.coinBalance, dailyTaskStatus: s.coin.dailyTaskStatus, signRecords: s.coin.signRecords, rewardCount: s.coin.rewardCount },
      'stats.daily': { version: 1, days: s.statsDaily },
      'meta.version': Object.assign({ version: 1 }, s.meta),
      'stats.weekly': computeWeeklyReport(s)
    };
  }

  function fromLocalStorageBundle(bundle) {
    const get = k => {
      let v = bundle && bundle[k];
      if (typeof v === 'string') { try { v = JSON.parse(v); } catch (e) { v = null; } }
      return v && typeof v === 'object' ? v : null;
    };
    const up = get('user.profile'), pp = get('pet.profile'), lp = get('learn.progress');
    const lr = get('learn.records'), wb = get('wrong.book'), ct = get('coin.task');
    const sd = get('stats.daily'), mv = get('meta.version');
    if (!up && !lp && !mv) return null;
    return normalizeState({
      profile: up || {}, pet: pp || {}, learn: lp || {},
      records: (lr && (lr.items || lr.records)) || [],
      wrong: (wb && (wb.items || wb)) || {},
      coin: ct || {}, statsDaily: (sd && (sd.days || sd)) || {}, meta: mv || {}
    });
  }

  function migrateFromLegacy(appState, gameState, vocabData) {
    const a = appState || {}, g = gameState || {};
    const s = createInitialState({
      nickname: (a.child && a.child.name) || '',
      grade: (a.child && a.child.grade) || (g.grade) || 1,
      coins: a.coins, xp: a.xp, petType: a.activePet || 'cat',
      now: Date.now()
    });
    s.profile.parentTimeLimit = (a.parent && a.parent.limit) || 20;
    s.pet.happiness = a.mood === undefined ? 85 : a.mood;
    s.pet.satiety = a.hunger === undefined ? 70 : a.hunger;
    s.pet.intimacy = a.intimacy === undefined ? 60 : a.intimacy;
    s.pet.ownedPets = Array.isArray(a.ownedPets) ? a.ownedPets.slice() : s.pet.ownedPets;
    s.pet.ownedItems = Object.keys(a.inventory || {});
    s.pet.exp = Number(a.xp) || 0;
    s.pet.level = Math.floor(s.pet.exp / 500) + 1;
    s.coin.coinBalance = Number(a.coins) || 0;
    if (a.signin) s.coin.signRecords = { lastDate: a.signin.lastDate || '', count: a.signin.count || 0, dates: [] };
    if (a.tasks && a.tasks.claimed) s.coin.dailyTaskStatus = clone(a.tasks.claimed);
    if (a.parent) s.profile.parentTimeLimit = a.parent.limit || 20;

    s.learn.mastery = Object.assign({}, g.master || {});
    for (const k in s.learn.mastery) if (k.length > 1 && (Number(s.learn.mastery[k]) || 0) !== 0) s.learn.learnedSet.push(k);
    const wrongMap = g.wrong || {};
    for (const k in wrongMap) {
      const item = wrongMap[k] || {};
      const q = item.q || item || {};
      s.wrong[k] = {
        wrongId: 'WB-' + k, word: k, knowledgePoint: 'unit:' + (item.unit !== undefined ? item.unit : 0),
        sourceGame: String(item.m !== undefined ? item.m : 0), wrongCount: 1, lastWrongTime: Date.now(),
        reviewed: false, reviewResult: null, c: item.c || q.c || k, e: item.e || q.e || '📘',
        unit: item.unit !== undefined ? item.unit : 0, letter: !!(item.letter || q.letter)
      };
      if (!q.letter) s.learn.restricted[k] = true;
    }
    if (Array.isArray(a.studyDays ? Object.keys(a.studyDays) : null)) {
      for (const dk in a.studyDays) {
        const d = a.studyDays[dk] || {};
        s.statsDaily[dk] = {
          studyDate: dk, dailyDuration: d.seconds || 0, learnedWords: 0, sessionCount: 0,
          totalQuestions: d.questions || 0, totalCorrect: d.correct || 0,
          avgAccuracy: d.questions ? Math.round(100 * (d.correct || 0) / d.questions) : 0,
          weakPoints: [], coinsEarned: 0, expEarned: 0
        };
      }
    }
    refreshDerived(s, vocabData, dateKey(new Date()), Date.now());
    s.meta.migratedAt = Date.now();
    return s;
  }

  return {
    DEFAULT_CONFIG, STORAGE_KEYS, dateKey, createInitialState, normalizeState,
    settleSession, applySignin, stepDifficulty, computeWeeklyReport,
    toLocalStorageBundle, fromLocalStorageBundle, migrateFromLegacy
  };
});
