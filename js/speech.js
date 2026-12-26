/* 萌宠英语乐园 · 语音集成（码工 C 刘云）
 * TTS：Web Speech API（en-US 音色优先），首次用户手势解锁自动播放策略。
 * ASR：SpeechRecognition / webkitSpeechRecognition（加分能力）。
 * 权限拒绝 / 不支持 / 网络异常 / 超时均自动回退文本输入，绝不阻塞主流程；初始化看门狗 1 秒。
 */
(function () {
  'use strict';

  var speechSynth = typeof window !== 'undefined' ? window.speechSynthesis : null;
  var unlocked = false;
  var cachedVoices = [];
  var speakSeq = 0;

  function refreshVoices() {
    if (!speechSynth) return [];
    try {
      var list = speechSynth.getVoices() || [];
      if (list.length) cachedVoices = list;
    } catch (e) { /* 部分 WebView 未加载 voices */ }
    return cachedVoices;
  }

  if (speechSynth) {
    refreshVoices();
    if (typeof speechSynth.addEventListener === 'function') {
      speechSynth.addEventListener('voiceschanged', refreshVoices);
    } else if ('onvoiceschanged' in speechSynth) {
      speechSynth.onvoiceschanged = refreshVoices;
    }
  }

  function unlock() {
    if (unlocked || !speechSynth) return;
    unlocked = true;
    try {
      var u = new SpeechSynthesisUtterance(' ');
      u.volume = 0; u.lang = 'en-US';
      speechSynth.speak(u);
    } catch (e) { /* 忽略 */ }
  }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    ['pointerdown', 'touchend', 'click', 'keydown'].forEach(function (evt) {
      window.addEventListener(evt, unlock, { once: true, passive: true });
    });
  }

  function pickVoice(lang) {
    var voices = refreshVoices();
    var prefix = String(lang || 'en-US').slice(0, 2).toLowerCase();
    return voices.find(function (v) { return String(v.lang).replace('_', '-').toLowerCase().indexOf(prefix) === 0; }) || null;
  }

  function speak(text, opts) {
    opts = opts || {};
    if (!text) return false;
    if (!speechSynth || typeof window.SpeechSynthesisUtterance !== 'function') {
      if (opts.onUnavailable) { try { opts.onUnavailable('当前浏览器不支持朗读，可直接阅读文本'); } catch (e) {} }
      return false;
    }
    try {
      var u = new SpeechSynthesisUtterance(String(text).slice(0, 300));
      var lang = opts.lang || (/[\u4e00-\u9fa5]/.test(text) ? 'zh-CN' : 'en-US');
      u.lang = lang;
      u.rate = typeof opts.rate === 'number' ? opts.rate : (lang === 'en-US' ? 0.85 : 1);
      u.pitch = 1.05;
      var v = pickVoice(lang);
      if (v) { try { u.voice = v; } catch (e) {} }
      if (opts.onEnd) u.onend = opts.onEnd;
      u.onerror = function () { if (opts.onEnd) { try { opts.onEnd(); } catch (e) {} } };
      var seq = ++speakSeq;
      var run = function () {
        if (seq !== speakSeq) return;
        try { speechSynth.speak(u); } catch (e) {}
      };
      if (speechSynth.speaking || speechSynth.pending) {
        try { speechSynth.cancel(); } catch (e) {}
        setTimeout(run, 100);
      } else {
        run();
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function stopSpeak() {
    speakSeq++;
    try { if (speechSynth) speechSynth.cancel(); } catch (e) {}
  }

  function asrSupported() {
    return typeof window !== 'undefined' && !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  var activeSession = null;

  function stopActive() {
    if (activeSession) activeSession.stop();
  }

  // 聊天语音输入（识别结果填入输入框，可随时手动修改或发送）
  function startChatInput(options) {
    options = options || {};
    var input = document.getElementById(options.inputId || 'chatInput');
    var hint = document.getElementById(options.hintId || 'micHint');
    var btn = document.querySelector('[data-act="micTap"]');
    var lang = options.lang || 'en-US';
    var baseValue = input ? input.value.trim() : '';

    function setHint(msg) { if (hint) hint.textContent = msg; }
    function setBtnState(on) {
      if (!btn) return;
      btn.classList.toggle('recording', !!on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (activeSession) btn.classList.toggle('recording', !!on);
    }

    if (activeSession) {
      activeSession.stop();
      activeSession = null;
      setBtnState(false);
      setHint('已停止语音输入，确认文字后点发送，也可以直接打字。');
      return { ok: true, stopped: true };
    }

    if (!asrSupported()) {
      setHint('当前浏览器（或内置 WebView）不支持语音识别，已切换为文字输入，请直接打字～');
      if (input) input.focus();
      return { ok: false, fallback: 'unsupported' };
    }

    var Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    var rec;
    try {
      rec = new Recognition();
    } catch (e) {
      setHint('语音识别启动失败，已切换为文字输入，请直接打字～');
      return { ok: false, fallback: 'init_failed' };
    }

    var gotResult = false;
    var finished = false;
    var finalizedTranscript = '';
    var initWatchdog = null;
    var maxTimer = null;
    var initDone = false;

    function cleanup() {
      clearTimeout(initWatchdog);
      clearTimeout(maxTimer);
      activeSession = null;
      setBtnState(false);
    }

    function fallbackToText(msg) {
      if (finished) return;
      finished = true;
      cleanup();
      setHint(msg);
      if (input && !gotResult) input.focus();
    }

    var session = {
      stop: function () {
        try { rec.stop(); } catch (e) {}
        setTimeout(function () {
          if (!finished) {
            finished = true; cleanup();
            if (!gotResult) setHint('已结束录音，可直接打字或再次点击麦克风。');
          }
        }, 400);
      },
      abort: function () {
        try { rec.abort(); } catch (e) {}
        finished = true; cleanup();
      }
    };
    activeSession = session;

    try {
      rec.lang = lang;
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;
    } catch (e) {}

    rec.onstart = function () {
      initDone = true;
      clearTimeout(initWatchdog);
      setBtnState(true);
      setHint(lang === 'zh-CN' ? '🎙️ 请说话（中文查词也可以）…再点一次麦克风停止' : '🎙️ 请用英语说话…再点一次麦克风停止');
      maxTimer = setTimeout(function () { session.stop(); }, 10000);
    };
    rec.onaudiostart = function () { initDone = true; clearTimeout(initWatchdog); };
    rec.onspeechstart = function () { initDone = true; clearTimeout(initWatchdog); };

    rec.onresult = function (e) {
      initDone = true;
      clearTimeout(initWatchdog);
      var interim = '', finalText = finalizedTranscript;
      try {
        for (var i = e.resultIndex || 0; i < e.results.length; i++) {
          var r = e.results[i];
          var txt = (r[0] && r[0].transcript) || '';
          if (r.isFinal) finalText += (finalText ? ' ' : '') + txt.trim();
          else interim += txt;
        }
      } catch (err) { return; }
      finalizedTranscript = finalText;
      var combined = (baseValue ? baseValue + ' ' : '') + finalText;
      if (interim) combined += (combined ? ' ' : '') + interim;
      if (input) input.value = combined.trim();
      if (finalText || interim) gotResult = true;
      if (gotResult) setHint('识别完成！可以点发送，或直接修改文字。');
    };

    rec.onerror = function (e) {
      var code = (e && e.error) || '';
      var msg;
      if (code === 'not-allowed' || code === 'service-not-allowed') msg = '麦克风权限被拒绝，已切换为文字输入（可在浏览器地址栏权限中开启后重试）';
      else if (code === 'audio-capture') msg = '没有找到麦克风设备，已切换为文字输入';
      else if (code === 'no-speech') msg = '没听清声音，已切换为文字输入，请直接打字～';
      else if (code === 'network') msg = '语音识别服务网络不可用，已自动切换为文字输入';
      else if (code === 'aborted') msg = '已取消语音输入，可直接打字';
      else msg = '语音识别暂不可用（' + (code || '未知原因') + '），已切换为文字输入';
      fallbackToText(msg);
    };

    rec.onend = function () {
      if (finished) return;
      finished = true;
      cleanup();
      if (gotResult) setHint('识别完成！点右侧发送按钮发送，或继续打字。');
      else setHint('本次未识别到内容，已保留文字输入，请直接打字～');
    };

    setBtnState(true);
    setHint('正在启动麦克风…');
    initWatchdog = setTimeout(function () {
      if (!initDone && !finished) {
        try { rec.abort(); } catch (e) {}
        fallbackToText('麦克风启动超过 1 秒未响应，已自动回退为文字输入，请直接打字～');
      }
    }, 1000);

    try {
      rec.start();
    } catch (e) {
      fallbackToText('麦克风调用异常，已切换为文字输入，请直接打字～');
      return { ok: false, fallback: 'start_failed' };
    }
    return { ok: true, started: true };
  }

  window.PetSpeech = {
    speak: speak,
    stopSpeak: stopSpeak,
    unlock: unlock,
    asrSupported: asrSupported,
    startChatInput: startChatInput,
    stopActive: stopActive,
    version: '1.0.0'
  };
})();
