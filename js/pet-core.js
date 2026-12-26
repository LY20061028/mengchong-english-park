/* 萌宠英语乐园 · 前端公共核心桥接（码工 C 刘云）
 * 统一对接：PetRules（公共规则与9键存储）、PetAICore（前端本地受控兜底）、Node 后端 API、PetSpeech（语音）、埋点。
 * 原则：后端离线或加分能力关闭时，必做游戏/养成/聊天全部走本地共享规则，绝不阻断。
 */
(function () {
  'use strict';

  var PetRules = window.PetRules;
  var PetAI = window.PetAICore;
  var VOCAB = window.PET_VOCAB_DATA || { words: [], units: [], version: '1.0.0' };
  if (!PetRules) { console.error('[PetCore] PetRules 未加载'); return; }

  var API_BASE = (function () {
    try {
      if (localStorage.getItem('petApiBase')) return localStorage.getItem('petApiBase').replace(/\/$/, '');
    } catch (e) {}
    if (location.protocol === 'file:') return 'http://localhost:3000';
    return '';
  })();

  function uid(prefix) {
    try { if (crypto.randomUUID) return (prefix || '') + crypto.randomUUID(); } catch (e) {}
    return (prefix || '') + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  function lsGet(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function lsSet(key, val) {
    try { localStorage.setItem(key, val); return true; }
    catch (e) { return false; }
  }
  function safeParse(s, fallback) {
    try { return s ? JSON.parse(s) : fallback; } catch (e) { return fallback; }
  }

  var guestId = (function () {
    var g = lsGet('petGuestId');
    if (g && /^[a-zA-Z0-9_-]{1,64}$/.test(g)) return g;
    g = uid('g-').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
    lsSet('petGuestId', g);
    return g;
  })();

  // 载入或迁移权威公共状态
  function loadCanonical() {
    var bundle = {};
    PetRules.STORAGE_KEYS.forEach(function (k) {
      var v = lsGet(k);
      if (v) bundle[k] = safeParse(v, null);
    });
    var fromNine = PetRules.fromLocalStorageBundle(bundle);
    if (fromNine) return fromNine;
    var appV2 = safeParse(lsGet('petAppV2'), {});
    var gameV1 = safeParse(lsGet('petGamesV1'), {});
    return PetRules.migrateFromLegacy(appV2, gameV1, VOCAB);
  }

  var state = loadCanonical();
  var stateListeners = [];
  var saveTimer = null;
  var syncTimer = null;

  function persistLocal() {
    var bundle = PetRules.toLocalStorageBundle(state);
    var okAll = true;
    Object.keys(bundle).forEach(function (k) {
      if (!lsSet(k, JSON.stringify(bundle[k]))) okAll = false;
    });
    if (!okAll) {
      try {
        if (window.dispatchEvent) window.dispatchEvent(new CustomEvent('petcore:storage-full'));
      } catch (e) {}
    }
    return okAll;
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { persistLocal(); }, 200);
    if (cloudSyncEnabled()) scheduleCloudPush();
  }

  function flushSave() {
    clearTimeout(saveTimer);
    saveTimer = null;
    persistLocal();
    var legacy = safeParse(lsGet('petAppV2'), null);
    if (legacy) legacySaveLegacySnapshot(legacy);
  }

  function legacySaveLegacySnapshot(appState) {
    state.profile.nickname = (appState.child && appState.child.name) || state.profile.nickname;
    state.profile.grade = (appState.child && appState.child.grade) || state.profile.grade;
    state.coin.coinBalance = Number(appState.coins) || 0;
    state.pet.exp = Number(appState.xp) || 0;
    state.pet.level = Math.floor(state.pet.exp / 500) + 1;
    state.pet.happiness = appState.mood === undefined ? state.pet.happiness : appState.mood;
    state.pet.satiety = appState.hunger === undefined ? state.pet.satiety : appState.hunger;
    persistLocal();
  }

  function emitChange(reason) {
    stateListeners.forEach(function (fn) { try { fn(state, reason); } catch (e) {} });
  }

  // ---------- 网络请求 ----------
  function apiFetch(path, options) {
    options = options || {};
    var headers = Object.assign({ 'X-Guest-Id': guestId }, options.headers || {});
    if (options.body && typeof options.body !== 'string') {
      headers['Content-Type'] = 'application/json';
      options = Object.assign({}, options, { body: JSON.stringify(options.body) });
    }
    var timeoutMs = options.timeoutMs || 8000;
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, timeoutMs) : null;
    if (controller) options.signal = controller.signal;
    options.headers = headers;
    var cleanOpts = Object.assign({}, options);
    delete cleanOpts.timeoutMs;
    delete cleanOpts.headers;
    cleanOpts.headers = headers;
    if (controller) cleanOpts.signal = controller.signal;
    return fetch(API_BASE + path, cleanOpts).then(function (res) {
      clearTimeout(timer);
      return res.json().catch(function () { throw new Error('BAD_JSON_RESPONSE'); }).then(function (data) {
        if (!res.ok) {
          var err = new Error((data && data.message) || ('HTTP ' + res.status));
          err.status = res.status; err.data = data;
          throw err;
        }
        return data;
      });
    }).catch(function (err) {
      clearTimeout(timer);
      if (err && err.name === 'AbortError') {
        var t = new Error('请求超时'); t.code = 'TIMEOUT'; throw t;
      }
      throw err;
    });
  }

  var backend = { online: false, checked: false, aiConfigured: false, model: null, aiLabel: '检测中…', serverInfo: null };
  var outbox = safeParse(lsGet('petOutboxV1'), []) || [];
  if (!Array.isArray(outbox)) outbox = [];

  function saveOutbox() {
    if (outbox.length > 100) outbox = outbox.slice(-100);
    lsSet('petOutboxV1', JSON.stringify(outbox));
  }

  function flushOutbox() {
    if (!backend.online || !outbox.length) return Promise.resolve();
    var next = [];
    var chain = Promise.resolve();
    outbox.forEach(function (item) {
      chain = chain.then(function () {
        return apiFetch(item.url, { method: 'POST', body: item.body, timeoutMs: 8000 })
          .catch(function () { next.push(item); });
      });
    });
    return chain.then(function () { outbox = next; saveOutbox(); });
  }

  function isStaticOnlyHost() {
    var hn = (typeof location !== 'undefined' && location.hostname) || '';
    return location.protocol === 'file:' || /(^|\.)github\.io$/.test(hn);
  }

  function checkBackend() {
    if (isStaticOnlyHost()) {
      backend.online = false; backend.checked = true;
      backend.aiLabel = '在线演示版 · 本地受控语伴模式';
      emitChange('backend');
      return Promise.resolve(backend);
    }
    return apiFetch('/api/health', { timeoutMs: 3500 })
      .then(function (h) {
        backend.online = true; backend.checked = true;
        backend.aiConfigured = !!h.aiConfigured;
        backend.aiLabel = h.ai && h.ai.provider ? h.ai.provider : (h.aiConfigured ? '已接入大模型' : '内置受控语伴');
        backend.model = h.ai && h.ai.model;
        flushOutbox();
        emitChange('backend');
        if (cloudSyncEnabled()) scheduleCloudPush();
        return backend;
      })
      .catch(function () {
        backend.online = false; backend.checked = true;
        backend.aiLabel = '后端未连接 · 已启用本地受控模式';
        emitChange('backend');
        return backend;
      });
  }

  function apiBaseInfo() {
    if (isStaticOnlyHost()) return Promise.resolve(null);
    return apiFetch('/api/server-info', { timeoutMs: 3000 })
      .then(function (info) { backend.serverInfo = info; return info; })
      .catch(function () { return null; });
  }

  // ---------- 云同步与备份恢复 ----------
  function cloudSyncEnabled() { return lsGet('petCloudSync') !== 'off'; }
  function setCloudSync(on) { lsSet('petCloudSync', on ? 'on' : 'off'); if (on && backend.online) scheduleCloudPush(); }

  function scheduleCloudPush() {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(function () { cloudPush(false); }, 1500);
  }

  var syncBusy = false;
  function cloudPush(manual) {
    if (!cloudSyncEnabled() && !manual) return Promise.resolve({ skipped: true });
    if (!backend.online || syncBusy) return Promise.resolve({ skipped: true });
    syncBusy = true;
    flushSave();
    return apiFetch('/api/sync', { method: 'GET', timeoutMs: 6000 })
      .then(function (snap) {
        return apiFetch('/api/sync', {
          method: 'PUT', timeoutMs: 8000,
          body: { baseRevision: snap.revision || 0, state: state, rawSnapshot: { petAppV2: safeParse(lsGet('petAppV2'), null), petGamesV1: safeParse(lsGet('petGamesV1'), null) } }
        });
      })
      .then(function (r) { syncBusy = false; return { ok: true, revision: r.revision, manual: manual }; })
      .catch(function (err) { syncBusy = false; return { ok: false, message: err.message, status: err.status }; });
  }

  function cloudPull() {
    if (!backend.online) return Promise.resolve({ ok: false, message: '后端服务未连接，暂无法从云端恢复' });
    return apiFetch('/api/sync', { timeoutMs: 8000 }).then(function (snap) {
      if (!snap || (!snap.state && !snap.rawSnapshot)) return { ok: false, message: '云端还没有这台设备的备份，可先点「立即同步到云端」' };
      if (snap.state) state = PetRules.normalizeState(snap.state);
      persistLocal();
      if (snap.rawSnapshot) {
        if (snap.rawSnapshot.petAppV2) lsSet('petAppV2', JSON.stringify(snap.rawSnapshot.petAppV2));
        if (snap.rawSnapshot.petGamesV1) lsSet('petGamesV1', JSON.stringify(snap.rawSnapshot.petGamesV1));
      }
      emitChange('cloudPull');
      return { ok: true };
    }).catch(function (e) { return { ok: false, message: e.message }; });
  }

  function buildBackupObject() {
    flushSave();
    return {
      format: 'pet-english-park-backup',
      version: 1,
      exportedAt: new Date().toISOString(),
      guestId: guestId,
      canonical: state,
      state: state,
      appState: safeParse(lsGet('petAppV2'), null),
      gameData: safeParse(lsGet('petGamesV1'), null)
    };
  }

  function exportLocalFile() {
    var data = buildBackupObject();
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = '萌宠英语乐园备份-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { try { URL.revokeObjectURL(url); a.remove(); } catch (e) {} }, 1000);
    track('data_export', { count: Object.keys(state.wrong || {}).length });
    return data;
  }

  function importLocalObject(obj) {
    if (!obj || typeof obj !== 'object' || obj.format !== 'pet-english-park-backup') {
      return { ok: false, message: '文件格式不正确，未修改任何现有数据' };
    }
    var canonical = obj.canonical || obj.state;
    if (!canonical || (!canonical.learn && !canonical.coin)) {
      return { ok: false, message: '备份缺少学习数据，未修改任何现有数据' };
    }
    try {
      state = PetRules.normalizeState(canonical);
      persistLocal();
      if (obj.appState && typeof obj.appState === 'object') lsSet('petAppV2', JSON.stringify(obj.appState));
      if (obj.gameData && typeof obj.gameData === 'object') lsSet('petGamesV1', JSON.stringify(obj.gameData));
      track('data_import', {});
      if (backend.online) {
        apiFetch('/api/import', { method: 'POST', body: { format: obj.format, state: state, rawSnapshot: { petAppV2: obj.appState, petGamesV1: obj.gameData } } }).catch(function () {});
      }
      return { ok: true };
    } catch (e) {
      return { ok: false, message: '备份内容校验失败，未修改数据' };
    }
  }

  // ---------- AI 对话 ----------
  function learnedSet() {
    var s = new Set((state.learn && state.learn.learnedSet) || []);
    // 加上已玩过的掌握值不为 0 的词
    Object.keys(state.learn.mastery || {}).forEach(function (w) {
      if (Math.abs(Number(state.learn.mastery[w])) >= 1) s.add(w);
    });
    return Array.from(s);
  }

  function localAIReply(role, text, extraOpts) {
    var history = PetAI.normalizeHistory(extraOpts && extraOpts.history);
    var opts = { vocabData: VOCAB, learnedWords: learnedSet(), grade: state.profile.grade || 1, unit: 0, history: history };
    var vi = PetAI.validateInput(text, role, opts);
    var out;
    var isFb = false, reason = null;
    if (!vi.ok) {
      out = PetAI.presetFallback(vi.category, role, { ctx: vi.ctx });
      isFb = true; reason = vi.reason || vi.category;
    } else {
      out = PetAI.localControlledReply(role, text, { ctx: vi.ctx });
    }
    // 二次输出词库校验兜底（本地规则输出亦须受控）
    var vo = PetAI.validateOutput(out, role, { vocabData: VOCAB, learnedWords: learnedSet(), grade: state.profile.grade || 1, unit: 0, extraAllowed: Array.from(vi.ctx ? vi.ctx.extraAllowed : []) });
    if (!vo.ok) {
      var fb = PetAI.presetFallback('invalid_output', role, { ctx: vi.ctx });
      out = fb; isFb = true; reason = 'output_blocked';
    } else { out = { en: vo.en, zh: vo.zh }; }
    var pattern = PetAI.detectPattern(text);
    localAIStats.dialogueCount += 1;
    if (isFb) localAIStats.fallbackCount += 1;
    if (pattern) localAIStats.patterns[pattern] = (localAIStats.patterns[pattern] || 0) + 1;
    lsSet('petLocalAIStats', JSON.stringify(localAIStats));
    return {
      ok: true, role: role, reply: { en: out.en, zh: out.zh }, en: out.en, zh: out.zh,
      source: 'local-rules', isFallback: isFb, fallbackReason: reason,
      patternMatched: pattern,
      stats: { dialogueCount: localAIStats.dialogueCount, fallbackCount: localAIStats.fallbackCount, patterns: Object.assign({}, localAIStats.patterns) }
    };
  }

  var localAIStats = safeParse(lsGet('petLocalAIStats'), null) || { dialogueCount: 0, fallbackCount: 0, patterns: {} };
  localAIStats.patterns = localAIStats.patterns || {};

  function chat(opts) {
    opts = opts || {};
    var role = opts.role || 'pet';
    var text = String(opts.text || '').slice(0, 300);
    var requestId = opts.requestId || uid('rq-');
    var history = PetAI.normalizeHistory(opts.history);
    if (!backend.checked) {
      return checkBackend().then(function () { return chat(Object.assign({}, opts, { requestId: requestId })); });
    }
    if (backend.online) {
      return apiFetch('/api/ai/chat', {
        method: 'POST', timeoutMs: 9000,
        body: {
          requestId: requestId, role: role, text: text, guestId: guestId,
          grade: state.profile.grade || 1, unit: 0, learnedWords: learnedSet(), history: history
        }
      }).then(function (res) {
        track('ai_dialog', { role: role, isFallback: !!res.isFallback, source: res.source, pattern: res.patternMatched || '' });
        return Object.assign(res, { usedRemote: true });
      }).catch(function () {
        backend.online = false;
        return localAIReply(role, text, { history: history });
      });
    }
    return Promise.resolve(localAIReply(role, text, { history: history }));
  }

  function chatStats() {
    if (!backend.online) {
      return Promise.resolve({ dialogueCount: localAIStats.dialogueCount, fallbackCount: localAIStats.fallbackCount, patterns: Object.assign({}, localAIStats.patterns) });
    }
    return apiFetch('/api/progress', { timeoutMs: 4000 })
      .then(function (p) { return p.aiStats || localAIStats; })
      .catch(function () { return localAIStats; });
  }

  // ---------- 掌握度 / 游戏结算桥接 ----------
  function buildGameAnswers(detail) {
    var list = Array.isArray(detail.answers) ? detail.answers : [];
    var mode = Number(detail.mode);
    return list.map(function (a, idx) {
      var kw = a.w || null;
      var isLetter = mode === 1;
      return {
        questionId: String(kw || a.key || a.text || ('q' + idx)),
        knowledgeId: kw || (isLetter ? a.w : null),
        word: kw || (isLetter ? a.w : ''),
        letter: isLetter,
        c: a.c || '', e: a.e || '',
        unit: detail.unit || 0,
        actor: a.child === false ? 'parent' : 'child',
        firstCorrect: !!a.first,
        finalCorrect: a.ok !== undefined ? !!a.ok : !!a.first,
        answer: a.v || a.answer || '',
        attemptIndex: a.tries || 1,
        mode: detail.review ? 'review' : 'normal'
      };
    });
  }

  function syncCanonicalToGameDB(lastDetail) {
    try {
      var gd = safeParse(lsGet('petGamesV1'), {}) || {};
      gd.master = gd.master || {};
      gd.wrong = gd.wrong || {};
      // 掌握值以公共规则为准（词）
      var vocabWords = VOCAB.words || [];
      vocabWords.forEach(function (w) {
        var val = Number(state.learn.mastery[w.word]);
        if (!isNaN(val)) gd.master[w.word] = val;
      });
      // 错题本以公共规则 reviewed 状态为准：已复习答对的移除，未复习的补齐
      Object.keys(gd.wrong).forEach(function (k) {
        var wb = state.wrong[k];
        if (wb && wb.reviewed) delete gd.wrong[k];
      });
      Object.keys(state.wrong).forEach(function (k) {
        var wb = state.wrong[k];
        if (!wb.reviewed && !gd.wrong[k]) {
          gd.wrong[k] = { w: k, c: wb.c || k, e: wb.e || '📘', letter: !!wb.letter, unit: wb.unit || 0, mode: Number(wb.sourceGame) || 0, m: Number(wb.sourceGame) || 0, u: wb.unit || 0, kind: wb.letter ? 'letter' : 'word' };
        }
      });
      if (lastDetail && Array.isArray(gd.history)) {
        for (var hi = 0; hi < gd.history.length; hi++) {
          if (gd.history[hi] && String(gd.history[hi].session) === String(lastDetail.session)) {
            gd.history[hi].coins = lastDetail.coins;
            gd.history[hi].xp = lastDetail.xp;
            gd.history[hi].rate = lastDetail.rate;
          }
        }
      }
      lsSet('petGamesV1', JSON.stringify(gd));
      // 同步内存中的 game.js db（顶层 let 变量）
      if (typeof window !== 'undefined' && typeof window.petSyncGameDB === 'function') {
        try { window.petSyncGameDB(state); } catch (e) {}
      }
      return gd;
    } catch (e) { return null; }
  }

  function settleGameDetail(detail) {
    if (!detail || detail.__petCoreSettled) return detail;
    detail.__petCoreSettled = true;
    var payload = {
      sessionId: String(detail.session || uid('gs-')),
      gameType: detail.mode,
      unitId: detail.unit || 0,
      duration: detail.seconds || 0,
      mode: detail.review ? 'review' : 'normal',
      answers: buildGameAnswers(detail)
    };
    var r = PetRules.settleSession(state, payload, VOCAB);
    if (!r.duplicate) state = r.state;
    // 游戏结果展示与 B 加币加经验统一读取公共规则结果（只结算一次）
    detail.coins = r.settlement.coinsDelta || 0;
    detail.xp = r.settlement.expDelta || 0;
    detail.rate = r.settlement.accuracy !== undefined ? r.settlement.accuracy : detail.rate;
    detail.valid = !!r.settlement.valid;
    detail.coinReason = r.settlement.reason || '';
    syncCanonicalToGameDB(detail);
    persistLocal();

    if (backend.online) {
      apiFetch('/api/learn/settle', { method: 'POST', timeoutMs: 8000, body: Object.assign({ unitId: detail.unit || 0 }, payload) })
        .catch(function () {
          outbox.push({ url: '/api/learn/settle', body: Object.assign({ unitId: detail.unit || 0 }, payload) });
          saveOutbox();
        });
    } else {
      outbox.push({ url: '/api/learn/settle', body: Object.assign({ unitId: detail.unit || 0 }, payload) });
      saveOutbox();
    }
    track('game_end', { sessionId: payload.sessionId, gameType: payload.gameType, rate: detail.rate, coins: detail.coins, valid: detail.valid, mode: detail.review ? 'review' : 'normal' });
    return detail;
  }

  // 在 app.js 的 onGameResult 之前注册，保证 detail.coins/xp 已是公共规则结果
  window.addEventListener('petgames:result', function (e) {
    try { settleGameDetail(e.detail || {}); } catch (err) { console.error('[PetCore] 游戏结算异常', err); }
  });

  function settleReview(answers, durationSec) {
    var payload = {
      sessionId: uid('review-'), gameType: 'review', unitId: 0,
      duration: durationSec || 0, mode: 'review', answers: answers || []
    };
    var r = PetRules.settleSession(state, payload, VOCAB);
    state = r.state;
    syncCanonicalToGameDB();
    persistLocal();
    emitChange('settle');
    if (backend.online) apiFetch('/api/learn/settle', { method: 'POST', timeoutMs: 6000, body: payload }).catch(function () {});
    track('review_complete', { total: (answers || []).length });
    return r.settlement;
  }

  function settleExam(answers, durationSec) {
    var payload = {
      sessionId: uid('exam-'), gameType: 'exam', unitId: 0,
      duration: durationSec || 0, mode: 'exam', answers: answers || []
    };
    var r = PetRules.settleSession(state, payload, VOCAB);
    state = r.state;
    syncCanonicalToGameDB();
    persistLocal();
    emitChange('settle');
    if (backend.online) apiFetch('/api/learn/settle', { method: 'POST', timeoutMs: 6000, body: payload }).catch(function () {});
    track('exam_submit', { total: (answers || []).length });
    return r.settlement;
  }

  function signinOnServer() {
    if (!backend.online) return Promise.resolve(null);
    return apiFetch('/api/sign', { method: 'POST', body: {} }).then(function (r) {
      if (r.signin && state.coin && r.signin.signin) {
        state.coin.signRecords = Object.assign(state.coin.signRecords || {}, { lastDate: r.signin.signin.lastDate || '', count: r.signin.signin.count || 0 });
      }
      return r.signin;
    }).catch(function () { return null; });
  }

  function learnUnitWords(unit) {
    var list = (VOCAB.words || []).filter(function (w) { return w.unit === Number(unit); });
    var added = 0;
    list.forEach(function (w) {
      if (state.learn.learnedSet.indexOf(w.word) < 0) { state.learn.learnedSet.push(w.word); added++; }
    });
    persistLocal();
    scheduleSave();
    emitChange('learnUnit');
    track('vocab_learn_unit', { unit: Number(unit), count: list.length });
    return { total: list.length, added: added, words: list };
  }

  // ---------- 语音封装 ----------
  function speakText(text, opts) {
    if (!window.PetSpeech) return false;
    return window.PetSpeech.speak(text, opts || {});
  }

  function handleMicTap() {
    if (!window.PetSpeech) return { ok: false };
    var role = lsGet('petCurrentChatRole') || 'pet';
    try {
      var inp = document.getElementById('chatInput');
      if (inp && inp.dataset && inp.dataset.role) role = inp.dataset.role;
    } catch (e) {}
    // 从聊天页标题或全局读取当前角色（app.js 在视图渲染时写入）
    role = window.PetCore._currentChatRole || role || 'pet';
    var lang = role === 'assistant' ? 'zh-CN' : 'en-US';
    var out = window.PetSpeech.startChatInput({ inputId: 'chatInput', hintId: 'micHint', lang: lang });
    track('voice_input', { supported: !!out.ok, role: role });
    return out;
  }

  // ---------- 埋点（S10） ----------
  var events = safeParse(lsGet('petTrackV1'), []) || [];
  if (!Array.isArray(events)) events = [];
  var pendingEvents = [];

  function track(event, props) {
    if (!event) return null;
    var ev = {
      eventId: uid('ev-'),
      event: String(event),
      ts: Date.now(),
      source: (props && props.source === 'demo') ? 'demo' : 'real',
      props: props || {}
    };
    events.push(ev);
    if (events.length > 300) events = events.slice(-300);
    pendingEvents.push(ev);
    lsSet('petTrackV1', JSON.stringify(events));
    if (pendingEvents.length >= 10) flushEvents();
    return ev;
  }

  function flushEvents() {
    if (!pendingEvents.length || !backend.online) return;
    var batch = pendingEvents.splice(0, 80);
    apiFetch('/api/events', { method: 'POST', body: { events: batch } })
      .catch(function () {
        batch.forEach(function (ev) {
          if (!pendingEvents.some(function (x) { return x.eventId === ev.eventId; })) pendingEvents.push(ev);
        });
      });
  }

  setInterval(flushEvents, 8000);
  setInterval(function () { if (!document.hidden) track('study_duration', { seconds: 30 }); }, 30000);

  // 通用点击埋点（捕捉阶段，覆盖所有 data-act / data-go / data-tab）
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-act],[data-go],[data-tab]') : null;
    if (!el) return;
    var act = el.dataset.act || ('go:' + el.dataset.go) || ('tab:' + el.dataset.tab);
    track('click_event', { action: act, page: location.hash || 'app' });
    if (/buyItem|feedItem|toggleEquip/.test(act)) track('shop_action', { action: act, item: el.dataset.arg || '' });
    if (/petTouch|eggTap/.test(act)) track('pet_interact', { action: act });
    if (/signinOk/.test(act)) track('sign_in', { action: act });
    if (/taskAction/.test(act)) track('reward_get', { action: act });
  }, true);

  window.addEventListener('online', function () { setTimeout(checkBackend, 500); });
  window.addEventListener('beforeunload', function () { flushSave(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) flushSave(); });
  window.addEventListener('pagehide', function () { flushSave(); });

  // 配额异常提示
  window.addEventListener('petcore:storage-full', function () {
    var t = document.getElementById('toast');
    if (t) { t.textContent = '本机存储空间不足，请及时在家长设置中导出 JSON 备份'; t.classList.add('show'); }
  });

  // 启动初始化
  persistLocal();
  track('page_view', { page: 'boot' });
  checkBackend();
  setTimeout(flushSave, 500);

  window.PetCore = {
    version: '1.0.0',
    guestId: guestId,
    get state() { return state; },
    get backend() { return backend; },
    _currentChatRole: 'pet',
    apiFetch: apiFetch,
    checkBackend: checkBackend,
    apiBaseInfo: apiBaseInfo,
    persistLocal: persistLocal,
    flushSave: flushSave,
    syncLegacySnapshot: legacySaveLegacySnapshot,
    onChange: function (fn) { stateListeners.push(fn); },
    chat: chat,
    chatStats: chatStats,
    localAIReply: localAIReply,
    settleGameDetail: settleGameDetail,
    settleReview: settleReview,
    settleExam: settleExam,
    signinOnServer: signinOnServer,
    learnUnitWords: learnUnitWords,
    syncCanonicalToGameDB: syncCanonicalToGameDB,
    cloudSyncEnabled: cloudSyncEnabled,
    setCloudSync: setCloudSync,
    cloudPush: cloudPush,
    cloudPull: cloudPull,
    exportLocalFile: exportLocalFile,
    importLocalObject: importLocalObject,
    speakText: speakText,
    handleMicTap: handleMicTap,
    track: track,
    flushEvents: flushEvents,
    getEvents: function () { return events.slice(); },
    vocab: VOCAB
  };
})();
