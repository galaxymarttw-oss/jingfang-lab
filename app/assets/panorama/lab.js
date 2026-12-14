/* 完整練習室 P/Q/O —— 渲染、作答、白兔串接、徽章進度
   依賴：window.LAB_DATA（題庫）、window.lingEr（靈兒白兔，選用）、window.LANG.map（繁簡）
   完全獨立 IIFE，不碰 app.js 的全域。2026-11-24 */
(function () {
  'use strict';
  var DATA = window.LAB_DATA;
  var host = document.getElementById('view-lab');
  if (!DATA || !host) return;

  var PROG_KEY = 'jfl_lab_progress_v1';
  var lang = 'tw';
  try { lang = localStorage.getItem('jfl_lang_v1') === 'cn' ? 'cn' : 'tw'; } catch (e) {}
  var t2s = (window.LANG && window.LANG.map && window.LANG.map.tw2cn) || {};

  function cv(text) {
    if (lang !== 'cn' || !text) return text;
    return String(text).split('').map(function (c) { return t2s[c] || c; }).join('');
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function T(s) { return esc(cv(s)); }

  /* 術語小辭典：Q 題幹中的關鍵詞可點，讓靈兒用一句白話解釋 */
  var GLOSS = (DATA.Q && DATA.Q.glossary) || {};
  var GLOSS_KEYS = Object.keys(GLOSS).map(function (k) {
    return { k: cv(k), def: cv(GLOSS[k]) };
  }).sort(function (a, b) { return b.k.length - a.k.length; });
  function termify(html) {
    if (!GLOSS_KEYS.length) return html;
    var store = [];
    var out = html;
    GLOSS_KEYS.forEach(function (g) {
      if (out.indexOf(g.k) < 0) return;
      var token = '\u0001' + store.length + '\u0001';
      store.push('<span class="lab-term" role="button" tabindex="0" data-term-def="' +
        esc(g.def) + '">' + g.k + '</span>');
      out = out.split(g.k).join(token);
    });
    return out.replace(/\u0001(\d+)\u0001/g, function (_, i) { return store[+i]; });
  }
  var isNarrow = !!(window.matchMedia && window.matchMedia('(max-width: 620px)').matches);

  function loadProg() {
    try { return JSON.parse(localStorage.getItem(PROG_KEY)) || {}; } catch (e) { return {}; }
  }
  function saveProg() {
    try { localStorage.setItem(PROG_KEY, JSON.stringify(prog)); } catch (e) {}
  }
  var prog = loadProg();
  if (!prog.done) prog.done = {};        // { 'P-1': true, ... }
  if (!prog.badges) prog.badges = {};    // { P: true, Q: true, O: true, final: true }
  if (typeof prog.coins !== 'number') prog.coins = 5;   // 靈兒提示幣（答對 +1）
  var state = {
    tab: 'P', pShown: {}, qPicked: {}, qHint: {}, qWrong: {}, oPicked: {},
    animEntry: true, pJust: null, qJust: null, qNope: null, qDrop: null, oJust: null, newBadges: {}
  };

  /* ═══ 360° 書房底層：被動背景，不改變任何題目邏輯 ═════════════
     背景在最底層；內容動畫永遠優先，練習中鏡頭靜止、不攔截點擊。 */
  var roomEl = document.getElementById('lab-room');
  var fxEl = document.getElementById('lab-room-fx');
  var introEl = document.getElementById('lab-room-intro');
  var soundEl = document.getElementById('lab-room-sound');
  var panoEl = document.getElementById('lab-pano');
  var scrollEl = document.getElementById('lr-scroll');
  var scrollText = scrollEl ? scrollEl.querySelector('span') : null;
  var roomViewer = null, roomReady = false;
  var introTimers = [], ritualTimers = [], lastCandle = 0;
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var share = '';
  try { share = new URLSearchParams(location.search).get('sharecode') || ''; } catch (e) {}
  function withShare(u) {
    return share ? u + (u.indexOf('?') >= 0 ? '&' : '?') + 'sharecode=' + encodeURIComponent(share) : u;
  }
  function initRoom() {
    if (roomReady) return;
    roomReady = true;
    if (roomEl) roomEl.classList.add('ready');
    // 靜態全景圖兜底：無 WebGL / 全景庫載入失敗時，書房仍能看見（不影響內容）
    if (panoEl) {
      panoEl.style.backgroundImage = 'url("' + withShare('assets/panorama/study_room_360.jpg') + '")';
      panoEl.style.backgroundSize = 'cover';
      panoEl.style.backgroundPosition = 'center';
    }
    if (!window.pannellum || !panoEl) return;
    try {
      roomViewer = window.pannellum.viewer(panoEl, {
        type: 'equirectangular',
        panorama: withShare('assets/panorama/study_room_360.jpg'),
        autoLoad: true, showControls: false, showZoomCtrl: false, showFullscreenCtrl: false,
        mouseZoom: false, touchZoom: false, draggable: false, keyboardZoom: false,
        autoRotate: false, compass: false, hfov: 96, pitch: -14, yaw: 59
      });
    } catch (e) { roomViewer = null; }
  }
  function look(p, y, d) {
    if (!roomViewer) return;
    try { roomViewer.lookAt(p, y, undefined, d == null ? 0 : d); } catch (e) {}
  }
  function endIntro(mark) {
    introTimers.forEach(clearTimeout); introTimers = [];
    if (introEl) introEl.classList.remove('show');
    if (mark) { try { localStorage.setItem('jfl_room_intro_v1', '1'); } catch (e) {} }
    look(-22, 95, 600);   // 輕柔停在研習桌視角
  }
  function playIntro() {
    if (!roomEl) return;
    initRoom();
    var seen = false;
    try { seen = localStorage.getItem('jfl_room_intro_v1') === '1'; } catch (e) {}
    if (seen || reduceMotion) { endIntro(false); return; }
    if (introEl) introEl.classList.add('show');
    look(-14, -53, 0);
    // 3 秒平稳环视一圈；每段 500ms，不闪、不跳
    for (var i = 1; i <= 6; i++) {
      (function (step) {
        introTimers.push(setTimeout(function () { look(-14, -53 + step * 60, 500); }, (step - 1) * 500));
      })(i);
    }
    introTimers.push(setTimeout(function () { look(-22, 95, 96, 800); }, 3000));
    introTimers.push(setTimeout(function () { endIntro(true); }, 3900));
  }
  function pulse(kind) {
    if (!roomEl || reduceMotion) return;
    var c = kind === 'candle' ? 'candle-flare' : 'shelf-flash';
    roomEl.classList.remove(c);
    void roomEl.offsetWidth;
    roomEl.classList.add(c);
    setTimeout(function () { roomEl.classList.remove(c); }, kind === 'candle' ? 380 : 720);
  }
  function candleMaybe() {
    var n = Date.now();
    if (n - lastCandle > 800) { lastCandle = n; pulse('candle'); }
  }
  function clearRitual() {
    ritualTimers.forEach(clearTimeout); ritualTimers = [];
    if (roomEl) roomEl.classList.remove('ritual-light', 'graduation-light', 'candle-flare', 'shelf-flash');
    if (fxEl) fxEl.classList.remove('scroll-in', 'scroll-out', 'graduation');
    host.classList.remove('ceremony-dim');
  }
  function ritual(kind) {
    if (!fxEl || !roomEl || reduceMotion) return;
    var names = { P: '傷寒論', Q: '金匱要略', O: '神農本草經' };
    if (scrollText && names[kind]) scrollText.textContent = cv(names[kind]);
    roomEl.classList.add('ritual-light');
    fxEl.classList.remove('scroll-out');
    fxEl.classList.add('scroll-in');
    ritualTimers.push(setTimeout(function () {
      fxEl.classList.remove('scroll-in');
      fxEl.classList.add('scroll-out');
      roomEl.classList.remove('ritual-light');
      ritualTimers.push(setTimeout(function () { fxEl.classList.remove('scroll-out'); }, 650));
    }, 3000));
  }
  function graduation() {
    if (!fxEl || !roomEl || reduceMotion) return;
    fxEl.classList.add('graduation');
    roomEl.classList.add('graduation-light');
    host.classList.add('ceremony-dim');   // 4 秒內內容退居背景，儀式文字不被遮蔽
    ritualTimers.push(setTimeout(function () {
      roomEl.classList.remove('graduation-light');
      host.classList.remove('ceremony-dim');
    }, 4000));
  }
  function setRoomVisible(on) {
    if (roomEl) roomEl.classList.toggle('on', on);
    if (fxEl) fxEl.classList.toggle('on', on);
    if (soundEl) soundEl.classList.toggle('on', on);
    if (!on) {
      introTimers.forEach(clearTimeout); introTimers = [];
      if (introEl) introEl.classList.remove('show');
      clearRitual();
      if (soundTimer) { clearInterval(soundTimer); soundTimer = null; }
    }
  }

  /* 琴音：合成五聲音階意象音，非真實古琴錄音；預設關閉、可隨時關閉 */
  var audioCtx = null, soundTimer = null, soundOn = false, noteIdx = 0;
  var NOTES = [293.66, 349.23, 392.00, 440.00, 523.25];
  function pluck(freq) {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) { try { audioCtx = new AC(); } catch (e) { return; } }
    if (audioCtx.state === 'suspended') { try { audioCtx.resume(); } catch (e) {} }
    var now = audioCtx.currentTime;
    var g = audioCtx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.042, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);
    g.connect(audioCtx.destination);
    [[1, 'triangle', 1], [2, 'sine', .34], [3, 'sine', .1]].forEach(function (a) {
      var o = audioCtx.createOscillator(), og = audioCtx.createGain();
      o.type = a[1]; o.frequency.value = freq * a[0]; og.gain.value = a[2];
      o.connect(og); og.connect(g); o.start(now); o.stop(now + 2);
    });
  }
  function tickSound() {
    if (!soundOn || !host.classList.contains('active') || document.hidden) return;
    pluck(NOTES[noteIdx++ % NOTES.length]);
  }
  function toggleSound() {
    soundOn = !soundOn;
    if (soundEl) {
      soundEl.classList.toggle('on-play', soundOn);
      var sp = soundEl.querySelector('span');
      if (sp) sp.textContent = soundOn ? '琴音：開' : '琴音：關';
    }
    if (soundOn) { tickSound(); soundTimer = setInterval(tickSound, 4200); }
    else if (soundTimer) { clearInterval(soundTimer); soundTimer = null; }
  }
  if (introEl) {
    introEl.addEventListener('click', function () { endIntro(true); });
    introEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); endIntro(true); }
    });
  }
  function backToOverview() {
    // 實測：360° 全景畫布仍在 DOM 時切換 .view class 會讓 Chromium 無窮重繪而假死。
    // 最穩做法是整頁回到首頁（保留 sharecode），避開 WebGL 容器殘留。
    try { history.replaceState(null, '', withShare('index.html') + '#home'); }
    catch (e) { location.hash = 'home'; }
    location.reload(); // 必須強制重載：只改 hash 不會清掉 WebGL 畫布
  }
  host.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-lab-back-overview]') : null;
    if (b) { backToOverview(); }
  });
  var contBtn = document.getElementById('lrc-continue');
  if (contBtn) contBtn.addEventListener('click', function () {
    if (fxEl) fxEl.classList.remove('graduation');
    host.classList.remove('ceremony-dim');
  });
  var backBtn = document.getElementById('lrc-back');
  if (backBtn) backBtn.addEventListener('click', function () { location.href = withShare('panorama.html'); });
  if (soundEl) soundEl.addEventListener('click', toggleSound);
  host.addEventListener('mouseover', function (e) {
    if (e.target && e.target.closest && e.target.closest('button')) candleMaybe();
  });

  /* 輕動畫工具：只加 class 與 delay，不改動任何題目文字 */
  function cls(base, on, i, step) {
    return 'class="' + base + (on ? ' anim-in' : '') + '"' +
      (on ? ' style="animation-delay:' + ((i || 0) * (step || 150)) + 'ms"' : '');
  }
  var KW = ['往來寒熱', '心中疼熱', '手足厥寒', '按之軟', '按之硬',
            '有汗', '無汗', '汗出', '惡寒', '惡熱', '口渴', '脈浮', '脈緊',
            '項背', '潮熱', '腹滿', '下利清穀', '上熱', '下寒'];
  function kw(text) {
    var out = T(text);
    KW.forEach(function (k) {
      var kk = esc(cv(k));
      if (kk) out = out.split(kk).join('<span class="lab-kw">' + kk + '</span>');
    });
    return out;
  }
  function herbIn(text, on) {
    if (!on) return T(text);
    var parts = String(text).split(/([、，,；;｜|（）()])/);
    var n = 0;
    return parts.map(function (p) {
      if (!p) return '';
      if (/^[、，,；;｜|（）()]$/.test(p)) return esc(cv(p));
      var role = /^(解肌|溫中|清熱|和解|溫裡|峻下|養胃|調和|宣肺|酸收)/.test(p);
      return '<span class="' + (role ? 'lab-role-in' : 'lab-herb-in') +
        '" style="animation-delay:' + (n++ * 70) + 'ms">' + esc(cv(p)) + '</span>';
    }).join('');
  }
  function changeIn(text) {
    var out = T(text);
    var arrow = '<span class="lab-arrow-line">────→</span><span class="lab-arrow-note"> ' +
      T('方向在改變……') + '</span>';
    return out.indexOf('→') >= 0 ? out.replace('→', arrow) : out + ' ' + arrow;
  }

  function mascot(kind, text) {
    if (kind === 'good') pulse('shelf');   // 答對：背景書架輕亮一下；答錯：場景不變
    var L = window.lingEr;
    if (!L) return;
    try {
      if (kind === 'good' && L.good) L.good();
      else if (kind === 'bad' && L.bad) L.bad();
      else if (text && L.say) L.say(cv(text));
    } catch (e) {}
  }

  function pageDone(key) {
    var qs = DATA[key].questions;
    return qs.every(function (q) { return !!prog.done[q.id]; });
  }
  function solvedCount(key) {
    return DATA[key].questions.filter(function (q) { return !!prog.done[q.id]; }).length;
  }
  function refreshBadges() {
    var out = [];
    ['P', 'Q', 'O'].forEach(function (k) {
      if (!prog.badges[k] && pageDone(k)) { prog.badges[k] = true; out.push(DATA[k].complete.badge); }
    });
    if (!prog.badges.final && prog.badges.P && prog.badges.Q && prog.badges.O) {
      prog.badges.final = true;
      out.push(DATA.final.badge);
    }
    if (out.length) { saveProg(); return out; }
    return null;
  }

  function badgeBar() {
    var items = [
      { k: 'P', n: '明察秋毫' }, { k: 'Q', n: '傳變脈絡' },
      { k: 'O', n: '配伍達人' }, { k: 'final', n: '經方思維者' }
    ];
    return '<div class="lab-badges">' + items.map(function (b) {
      var on = !!prog.badges[b.k];
      var fresh = !!(on && state.newBadges[b.n]);
      return '<span class="lab-badge' + (on ? ' on' : '') + (fresh ? ' new-badge' : '') + '">' +
        '<span class="lb-ico">' + (on ? '✨' : '○') + '</span>' + T(b.n) + '</span>';
    }).join('') + '</div>';
  }

  function tabBar() {
    var firstUndone = ['P', 'Q', 'O'].filter(function (k) { return !pageDone(k); })[0];
    return '<div class="lab-tabs" role="tablist">' + ['P', 'Q', 'O'].map(function (k, i) {
      var d = DATA[k];
      var on = state.tab === k ? ' active' : '';
      var done = pageDone(k) ? ' done' : '';
      var check = done ? '<span class="lt-check">✓</span>' : '';
      var rec = (k === firstUndone) ? '<span class="lt-rec">' + T('開始這裡') + ' ↓</span>' : '';
      return '<button type="button" ' + cls('lab-tab' + on + done, state.animEntry, i, 200) +
        ' data-labtab="' + k + '" role="tab">' +
        '<span class="lt-key">' + k + '</span><span class="lt-name">' + T(d.name) + check + rec + '</span>' +
        '<span class="lt-count">' + solvedCount(k) + '/' + d.questions.length + '</span></button>';
    }).join('') + '</div>';
  }

  var MISSIONS = { P: '太陽病密室', Q: '傳變密室', O: '配伍密室' };
  function missionBlock(total, totalQ) {
    var pct = totalQ ? Math.round(total / totalQ * 100) : 0;
    var name = MISSIONS[state.tab] || '密室';
    return '<div class="le-mission">' +
      '<div class="le-mission-t">🔐 ' + T('靈兒被困在「' + name + '」，解開謎題才能救她出來！') + '</div>' +
      '<div class="le-progress"><div class="le-bar"><i style="width:' + pct + '%"></i></div>' +
      '<span class="le-pct">' + T('已營救進度：') + total + ' / ' + totalQ + ' ' + T('關') + '</span>' +
      '<span class="le-coins">🪙 ' + T('金幣') + ' ' + (prog.coins || 0) + '</span></div></div>';
  }

  /* 2026-12-02：校正進度・補充資訊（金匱 200 方逐字對校）*/
  function collatNote() {
    return '<details class="jf-collat-note" id="jf-collat-note-lab">' +
      '<summary>' + T('校正進度・補充資訊（2026-12-02）') + '</summary>' +
      '<div class="jf-collat-body">' +
      '<p>' + T('《金匱要略》前 242 首方（含同名重出共 247 張方卡）已與國立故宮博物院藏趙開美本《金匱要略方論》冊 5 原件影像逐字對校（第一至二十五章，PDF p9–117，含瘧病至肺癰病 23 方）：方名、藥物組成、劑量、煎服法與刻本異文照刻本登錄，見「天一居 → 典籍庫 → 金匱方」各卡「故宮逐字已核對」徽章；全庫 259 方卡中其餘 12 張仍為中醫笈成第三方轉錄、未逐字對校，不作善本宣稱。') + '</p>' +
      '<p>' + T('本區（求是齋 P 症狀拼圖／Q 證候演變／O 方劑時光機）題庫以《傷寒論》宋本 398 條為判準，文字載體為中醫笈成第三方轉錄，證據層級為 T0-1 逐字對校；與上述《金匱》242 首方逐字對校成果分屬不同典籍、不同證據層級，兩者不混用。館藏影像僅線上調閱、未留存、未刊載。') + '</p>' +
      '</div></details>';
  }

  function headBlock() {
    var d = DATA[state.tab];
    var total = solvedCount('P') + solvedCount('Q') + solvedCount('O');
    var totalQ = DATA.P.questions.length + DATA.Q.questions.length + DATA.O.questions.length;
    var songNote = state.tab === 'Q'
      ? '<p class="lab-source-note">📜 ' + T('宋本依據：每題完成後可展開條號與原文；題幹為教學改寫處與異文，皆在該題 note 中如實標註。') + '</p>'
      : (state.tab === 'P' || state.tab === 'O'
        ? '<p class="lab-source-note">📜 ' + T('宋本依據：本頁方證與加減以宋本《傷寒論》398 條為判準；方名異文與逐字原文見典籍庫「善本對照」。Q 頁逐題列出條號。') + '</p>'
        : '');
    return '<div ' + cls('lab-head', state.animEntry) + '>' +
      '<div class="lab-head-row"><span class="lab-icon">' + d.icon + '</span>' +
      '<div><h3 class="lab-title">' + T(d.name) + '</h3>' +
      '<p class="lab-fit">' + T(d.fit) + '</p></div></div>' +
      '<p class="lab-how"><b>' + T('玩法說明') + '</b>　' + T(d.how) + '</p>' +
      '<p class="lab-core">💡 ' + T('核心：') + T(d.core) + '</p>' +
      '<p class="lab-progress-line">' + T('目前進度：') + total + ' / ' + totalQ +
      '　·　' + T('完成一個單元會亮起徽章') + '</p>' +
      missionBlock(total, totalQ) + songNote + '</div>';
  }

  function renderP() {
    return DATA.P.questions.map(function (q, qi) {
      var rows = q.rows.map(function (r, ri) {
        var shown = !!(state.pShown[q.id] && state.pShown[q.id][ri]);
        var just = !!(state.pJust && state.pJust.qid === q.id && state.pJust.ri === ri);
        return '<button type="button" class="lab-p-row' + (shown ? ' shown' : '') + (just ? ' just-ok' : '') +
          '" data-pq="' + q.id + '" data-pr="' + ri + '">' +
          '<span class="lpr-q">' + kw(r.q) + ' →</span>' +
          '<span class="lpr-a">' + (shown ? T(r.a) + (just ? '<span class="lpr-check">✓</span>' : '') : '？') + '</span></button>';
      }).join('');
      var done = !!prog.done[q.id];
      var tip = q.rows[0].tip;
      return '<article ' + cls('lab-q' + (done ? ' done' : ''), state.animEntry, qi) +
        ' id="q-' + q.id + '">' +
        '<div class="lab-q-head"><span class="lab-qid">' + q.id + '</span>' +
        '<h4 class="lab-qtitle">' + T(q.title) + '</h4>' + (done ? '<span class="lab-ok">✓</span>' : '') + '</div>' +
        '<p ' + cls('lab-sym', state.animEntry, qi, 120) + '>' + T('症狀：') + kw(q.symptoms) + '</p>' +
        '<div class="lab-p-rows">' + rows + '</div>' +
        '<p class="lab-tip' + (done ? ' show' : '') + '">💡 ' + T('小啟：') + T(tip) + '</p>' +
        '</article>';
    }).join('');
  }

  function renderQ() {
    var hints = DATA.Q.hints || {};
    return DATA.Q.questions.map(function (q, qi) {
      var picked = state.qPicked[q.id] || [];
      var done = !!prog.done[q.id];
      var timeline = !!(done && state.qJust === q.id);
      var nope = state.qNope === q.id;
      var hl = state.qHint[q.id] || 0;
      var hintText = hints[q.id] || '';
      var slots = picked.map(function (n, idx) {
        var st = q.steps[n - 1];
        var dropped = !!(state.qDrop && state.qDrop.qid === q.id && state.qDrop.n === n);
        return '<span class="lqs-item' + (dropped ? ' lab-drop-in' : '') + '"' +
          (timeline ? ' style="animation-delay:' + (idx * 120) + 'ms"' : '') +
          '>' + T(st.n) + ' ' + termify(T(st.t)) + (timeline ? ' <span class="lqs-ok">✓</span>' : '') + '</span>';
      }).join('');
      if (!slots) slots = '<span class="lqs-empty">' +
        T('點下方條文加入順序（手機可直接點；桌面也可拖曳）') + '</span>';
      var steps = q.steps.map(function (st, idx) {
        var n = idx + 1;
        var used = picked.indexOf(n) >= 0;
        return '<button type="button" class="lab-q-step' + (used ? ' used' : '') +
          '" data-qq="' + q.id + '" data-qn="' + n + '" draggable="' +
          (!isNarrow && !used ? 'true' : 'false') + '"' +
          (used ? ' disabled' : '') + '>' +
          '<span class="lqs-n">' + T(st.n) + '</span> ' + T(st.t) + '</button>';
      }).join('');
      var explain = (q.explain && q.explain.length) ? '<details class="lab-explain">' +
        '<summary class="le-title">📖 ' + T('答案解析（點開）') + '</summary>' +
        q.explain.map(function (p) { return '<p class="le-p">' + T(p) + '</p>'; }).join('') +
        '</details>' : '';
      var src = DATA.Q.sources && DATA.Q.sources[q.id];
      var sourceBlock = src ? '<details class="lab-source">' +
        '<summary>📜 ' + T('宋本依據') + ' · ' + T('故宮藏趙開美本（T0-1 逐字對校；引文為節錄）') + '</summary>' +
        '<p class="ls-clauses">' + T('條號：') + T(src.clauses) + '</p>' +
        '<p class="ls-quote">「' + T(src.quote) + '」<span>— ' + T('宋本第 ') + T(src.quoteNo) + T(' 條') + '</span></p>' +
        '<p class="ls-note">' + T(src.note) + '</p></details>' : '';
      var revealed = done ? '<div class="lab-reveal' + (timeline ? ' anim-in' : '') + '">' +
        '<p>✅ ' + T('正確順序：') + '<b>' + T(q.answer) + '</b></p>' +
        explain + sourceBlock +
        '<p class="hint-blue">💡 ' + T('時間軸：') + T(q.axis) + '</p>' +
        '<p class="lab-fb">🎉 ' + T(q.feedback) + '</p></div>' : '';
      var tools = done ? '' : '<div class="lab-q-tools">' +
        '<button type="button" class="lab-q-hintbtn" data-qhint="' + q.id + '">🕊 ' +
        T('靈兒提示') + (hl ? ' ' + hl + '/2' : '') + '</button>' +
        '<span class="lab-q-count">' + T('已排 ') + picked.length + ' / ' + q.steps.length + '</span></div>';
      var hintBlock = (!done && hl >= 1 && hintText) ? '<div class="lab-hint">' +
        '<p class="lh-1">💡 ' + T('方向：') + T(hintText) + '</p>' +
        (hl >= 2 ? '<p class="lh-2">👉 ' + T('第一步先放 ') +
          T(q.steps[q.order[0] - 1].n) + ' ' + termify(T(q.steps[q.order[0] - 1].t)) + '</p>' : '') +
        '</div>' : '';
      var wrongBlock = (!done && state.qWrong[q.id]) ?
        '<p class="lab-q-wrong">✗ ' + T(state.qWrong[q.id]) + '</p>' : '';
      return '<article ' + cls('lab-q' + (done ? ' done' : ''), state.animEntry, qi) +
        ' id="q-' + q.id + '">' +
        '<div class="lab-q-head"><span class="lab-qid">' + q.id + '</span>' +
        '<h4 class="lab-qtitle">' + T(q.title) + '</h4>' + (done ? '<span class="lab-ok">✓</span>' : '') + '</div>' +
        '<p ' + cls('lab-sym', state.animEntry, qi, 120) + '>' + T('事件：') + termify(T(q.event)) + '</p>' +
        '<div ' + cls('lab-q-slots' + (timeline ? ' timeline' : '') + (nope ? ' lab-nope' : ''),
          state.animEntry, qi, 120) + ' id="slots-' + q.id + '">' + slots + '</div>' +
        tools + hintBlock + wrongBlock +
        (done ? '' : '<div class="lab-q-steps">' + steps + '</div>' +
          '<div class="lab-q-actions">' +
          '<button type="button" class="lab-act primary" data-qsubmit="' + q.id + '">' + T('提交排序') + '</button>' +
          '<button type="button" class="lab-act" data-qreset="' + q.id + '">' + T('重排') + '</button></div>') +
        revealed + '</article>';
    }).join('');
  }

  function renderO() {
    return DATA.O.questions.map(function (q, qi) {
      var pick = state.oPicked[q.id];
      var done = !!prog.done[q.id];
      var just = state.oJust && state.oJust.id === q.id ? state.oJust : null;
      var choices = q.choices.map(function (c, idx) {
        var right = !!c.correct;
        var cc = '';
        if (done || pick != null) {
          if (right) cc = ' right';
          else if (pick === idx && !right) cc = ' wrong';
        }
        if (just && just.oi === idx) cc += right ? ' just-ok' : ' just-wrong';
        return '<button type="button" ' + cls('lab-o-choice' + cc, state.animEntry, idx, 100) +
          ' data-oq="' + q.id + '" data-oi="' + idx + '"' +
          ((done || pick != null) ? ' disabled' : '') + '>' +
          '<span class="loc-k">' + c.k + '</span><span class="loc-t">' + T(c.t) + '</span>' +
          (right && (done || pick != null) ? '<span class="loc-mark">✓</span>' : '') + '</button>';
      }).join('');
      var revealed = (done || pick != null) ? '<div class="lab-reveal' + (just ? ' anim-in' : '') + '">' +
        '<p class="hint-blue">💡 ' + T('配伍原理：') + T(q.principle) + '</p>' +
        '<p class="lab-fb">🎉 ' + T(q.feedback) + '</p></div>' : '';
      return '<article ' + cls('lab-q' + (done ? ' done' : ''), state.animEntry, qi) +
        ' id="q-' + q.id + '">' +
        '<div class="lab-q-head"><span class="lab-qid">' + q.id + '</span>' +
        '<h4 class="lab-qtitle">' + T(q.title) + '</h4>' + (done ? '<span class="lab-ok">✓</span>' : '') + '</div>' +
        '<p ' + cls('lab-origin', state.animEntry, qi, 120) + '><b>' + T('原方：') + '</b>' +
          herbIn(q.origin, state.animEntry) + '</p>' +
        '<p ' + cls('lab-change', state.animEntry, qi, 140) + '>' + T('改動：') + changeIn(q.change) + '</p>' +
        '<div class="lab-o-choices">' + choices + '</div>' + revealed + '</article>';
    }).join('');
  }

  function completeBlock() {
    var d = DATA[state.tab];
    var n = solvedCount(state.tab), total = d.questions.length;
    if (n < total) return '<p class="lab-progress">' + T('已完成 ') + n + ' / ' + total + ' ' + T('題，繼續加油！') + '</p>';
    var next = d.complete.next
      ? '<p class="lab-next">👉 <button type="button" class="lab-link" data-goto-lab="' + d.complete.nextKey + '">' + T(d.complete.next) + '</button></p>' : '';
    var fresh = !!(state.newBadges && state.newBadges[d.complete.badge]);
    return '<' + 'div ' + cls('lab-complete', state.animEntry || fresh) + '>🎉 ' + T('完成 ' + total + ' 題') +
      ' → ' + T('徽章解鎖：') + '<b>' + T(d.complete.badge) + '</b> ✨' + next + '</div>';
  }

  function finalBlock() {
    if (!prog.badges.final) return '';
    var fresh = !!(state.newBadges && state.newBadges[DATA.final.badge]);
    return '<' + 'div ' + cls('lab-final', state.animEntry || fresh) + '>🏆 ' + T('P+Q+O 全部完成') + ' → ' + T('終極成就：') +
      '<b>' + T(DATA.final.badge) + '</b> 🏆✨<p>🎊 ' + T(DATA.final.text) + '</p>' +
      '<div class="le-egg"><img class="le-dance" src="' + withShare('rabbit.png') + '" alt="靈兒跳舞">' +
      '<div><b>靈兒的感謝彩蛋</b><p>' + T('口訣卡：太陽開表桂枝湯，誤下變證先救裡；少陽柴胡和解法，太陰理中溫中陽。') + '</p></div></div></div>';
  }

  function render() {
    var body = state.tab === 'P' ? renderP() : state.tab === 'Q' ? renderQ() : renderO();
    host.innerHTML = '<div class="lab-wrap">' +
      '<button type="button" class="lab-back-overview" data-lab-back-overview>← 返回總覽</button>' +
      '<div class="lab-intro"><h2 ' + cls('', state.animEntry) + '>' + T(DATA.meta.title) + '</h2>' +
      '<p class="lab-sub">' + T(DATA.meta.subtitle) + '</p>' +
      '<p class="lab-route">💡 ' + T('建議路線') + '：' + DATA.meta.route.map(function (k, i) {
        return (i ? '<span class="lr-arrow">→</span>' : '') +
          '<button type="button" class="lr-step" data-goto-lab="' + k + '">' + k + '</button>';
      }).join('') + '</p>' + badgeBar() + '</div>' + collatNote() +
      tabBar() + headBlock() + '<div class="lab-list">' + body + '</div>' +
      completeBlock() + finalBlock() +
      '<p class="lab-disclaimer">ⓘ ' + T(DATA.meta.disclaimer) + '</p></div>';
    // 一次性動畫狀態用完即清，避免下一次重新渲染時重播
    state.animEntry = false;
    state.pJust = null; state.qJust = null; state.qNope = null; state.qDrop = null; state.oJust = null;
  }

  function announceBadges() {
    var got = refreshBadges();
    if (got && got.length) {
      state.newBadges = {};
      got.forEach(function (n) { state.newBadges[n] = true; });
      render();
      // 場景同步：各單元完成一次書卷；三徽章齊聚再辦畢業儀式
      ['P', 'Q', 'O'].forEach(function (k) {
        if (got.indexOf(DATA[k].complete.badge) >= 0) ritual(k);
      });
      if (got.indexOf(DATA.final.badge) >= 0) graduation();
      mascot('say', T('徽章解鎖：') + got.map(cv).join('、') + '！');
      setTimeout(function () { state.newBadges = {}; }, 900);
    } else render();
  }

  host.addEventListener('click', function (e) {
    var t = e.target;
    var goto = t.closest('[data-goto-lab]');
    if (goto) {
      state.tab = goto.getAttribute('data-goto-lab'); state.animEntry = true;
      render(); host.scrollIntoView({ behavior: 'smooth', block: 'start' }); return;
    }
    var tab = t.closest('[data-labtab]');
    if (tab) { state.tab = tab.getAttribute('data-labtab'); state.animEntry = true; render(); return; }

    // P：逐行展開答案
    var prow = t.closest('[data-pq]');
    if (prow) {
      var qid = prow.getAttribute('data-pq'), ri = +prow.getAttribute('data-pr');
      if (!state.pShown[qid]) state.pShown[qid] = {};
      var was = !!state.pShown[qid][ri];
      state.pShown[qid][ri] = !was;
      if (!was) {
        state.pJust = { qid: qid, ri: ri };
        mascot('say', cv(DATA.P.questions.filter(function (x) { return x.id === qid; })[0].rows[ri].a));
      }
      var q = DATA.P.questions.filter(function (x) { return x.id === qid; })[0];
      var all = q.rows.every(function (_, i) { return state.pShown[qid] && state.pShown[qid][i]; });
      if (all && !prog.done[qid]) { prog.done[qid] = true; saveProg(); mascot('good'); announceBadges(); }
      else render();
      return;
    }

    // Q：術語小辭典 —— 點關鍵詞，靈兒用一句白話解釋
    var term = t.closest('[data-term-def]');
    if (term) {
      mascot('say', term.getAttribute('data-term-def'));
      return;
    }

    // Q：排序
    var step = t.closest('[data-qn]');
    if (step) {
      var qid2 = step.getAttribute('data-qq'), n = +step.getAttribute('data-qn');
      if (!state.qPicked[qid2]) state.qPicked[qid2] = [];
      if (state.qPicked[qid2].indexOf(n) < 0) state.qPicked[qid2].push(n);
      delete state.qWrong[qid2];
      render(); return;
    }
    var hintBtn = t.closest('[data-qhint]');
    if (hintBtn) {
      var hq = hintBtn.getAttribute('data-qhint');
      if ((prog.coins || 0) <= 0) {
        mascot('say', '金幣不夠了⋯⋯答對一題就能賺回 1 枚金幣。');
        return;
      }
      prog.coins = (prog.coins || 0) - 1; saveProg();
      state.qHint[hq] = Math.min(2, (state.qHint[hq] || 0) + 1);
      var hm = (DATA.Q.hints && DATA.Q.hints[hq]) || '';
      if (state.qHint[hq] === 2) {
        var hobj = DATA.Q.questions.filter(function (x) { return x.id === hq; })[0];
        hm = hm + ' 第一步先放 ' + hobj.steps[hobj.order[0] - 1].n + '。';
      }
      if (hm) mascot('say', hm);
      render(); return;
    }
    var reset = t.closest('[data-qreset]');
    if (reset) {
      var rq = reset.getAttribute('data-qreset');
      state.qPicked[rq] = [];
      delete state.qWrong[rq];
      state.qNope = null;
      render(); return;
    }
    var submit = t.closest('[data-qsubmit]');
    if (submit) {
      var id = submit.getAttribute('data-qsubmit');
      var q2 = DATA.Q.questions.filter(function (x) { return x.id === id; })[0];
      var pk = state.qPicked[id] || [];
      var ok = pk.length === q2.order.length && pk.every(function (v, i) { return v === q2.order[i]; });
      if (ok) {
        prog.done[id] = true;
        prog.coins = (prog.coins || 0) + 1; saveProg();
        state.qJust = id;
        delete state.qWrong[id]; state.qNope = null;
        mascot('good'); mascot('say', '太棒了！這道鎖開了——破關獎勵：宋本依據已解鎖，往下點開就能看。');
        announceBadges();
      }
      else {
        var msg = '';
        if (pk.length < q2.order.length) {
          msg = '還差 ' + (q2.order.length - pk.length) + ' 步：把下方條文補進時間軸。';
        } else {
          for (var wi = 0; wi < q2.order.length; wi++) {
            if (pk[wi] !== q2.order[wi]) {
              msg = '第 ' + (wi + 1) + ' 步應是 ' + q2.steps[q2.order[wi] - 1].n +
                '，你先放了 ' + q2.steps[pk[wi] - 1].n + '。再試一次。';
              break;
            }
          }
        }
        state.qWrong[id] = msg || '順序還沒對，再檢查一次。';
        state.qNope = id;
        var src2 = DATA.Q.sources && DATA.Q.sources[id];
        if (window.addWrong) {
          window.addWrong('qorder', q2.title + '｜' + q2.event, q2.answer, {
            jing: '求是齋 Q',
            source: src2 ? '宋本第 ' + src2.clauses + ' 條（故宮藏趙開美本，T0-1 逐字對校）' : ''
          });
        }
        mascot('bad'); mascot('say', '哎呀，你排錯了！' + (msg || '再檢查一次順序。')); render();
        var el = document.getElementById('slots-' + id);
        if (el) { el.classList.add('lab-nope'); setTimeout(function () { el.classList.remove('lab-nope'); }, 600); }
      }
      return;
    }

    // O：单选
    var oc = t.closest('[data-oi]');
    if (oc) {
      var oid = oc.getAttribute('data-oq'), oi = +oc.getAttribute('data-oi');
      if (prog.done[oid] || state.oPicked[oid] != null) return;
      state.oPicked[oid] = oi;
      state.oJust = { id: oid, oi: oi };
      var oq = DATA.O.questions.filter(function (x) { return x.id === oid; })[0];
      if (oq.choices[oi].correct) { prog.done[oid] = true; prog.coins = (prog.coins || 0) + 1; saveProg(); mascot('good'); mascot('say', '答對了！靈兒又靠近出口一步，金幣 +1。'); announceBadges(); }
      else { mascot('bad'); render(); }
      return;
    }
  });

  /* Q 頁拖曳排序：與原有點擊排序並存，拖入 slot 即加入順序 */
  host.addEventListener('dragstart', function (e) {
    var st = e.target.closest && e.target.closest('[data-qn]');
    if (!st || st.disabled) return;
    if (e.dataTransfer) {
      e.dataTransfer.setData('text/plain', st.getAttribute('data-qn'));
      e.dataTransfer.effectAllowed = 'move';
    }
    st.classList.add('lab-dragging');
  });
  host.addEventListener('dragover', function (e) {
    var slots = e.target.closest && e.target.closest('.lab-q-slots');
    if (!slots) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
    slots.classList.add('drop-over');
  });
  host.addEventListener('dragleave', function (e) {
    var slots = e.target.closest && e.target.closest('.lab-q-slots');
    if (slots && (!e.relatedTarget || !slots.contains(e.relatedTarget))) slots.classList.remove('drop-over');
  });
  host.addEventListener('drop', function (e) {
    var slots = e.target.closest && e.target.closest('.lab-q-slots');
    if (!slots) return;
    e.preventDefault();
    slots.classList.remove('drop-over');
    var n = +(e.dataTransfer ? e.dataTransfer.getData('text/plain') : 0);
    var qid = slots.id.replace('slots-', '');
    if (!n || !DATA.Q.questions.some(function (q) { return q.id === qid; })) return;
    if (!state.qPicked[qid]) state.qPicked[qid] = [];
    if (state.qPicked[qid].indexOf(n) < 0) {
      state.qPicked[qid].push(n);
      state.qDrop = { qid: qid, n: n };
    }
    render();
  });
  host.addEventListener('dragend', function () {
    var dragging = host.querySelector('.lab-dragging');
    if (dragging) dragging.classList.remove('lab-dragging');
    var over = host.querySelector('.drop-over');
    if (over) over.classList.remove('drop-over');
  });

  render();

  /* 與 app.js 視圖切換同步：只有練習室可見時才顯示書房底層 */
  var syncing = false;
  function syncRoom() {
    if (syncing) return;             // 防止 class 變動回饋造成重入
    syncing = true;
    try {
      var active = host.classList.contains('active');
      setRoomVisible(active);
      if (!active) return;
      var seen = false;
      try { seen = localStorage.getItem('jfl_room_intro_v1') === '1'; } catch (e) {}
      initRoom();
      if (!seen) playIntro();        // 首次進入才播開場，跳過後永不再播
      else look(-22, 95, 0);         // 其餘時刻鏡頭停在研習桌，不移動
    } finally { syncing = false; }
  }
  if (window.MutationObserver) {
    new MutationObserver(syncRoom).observe(host, { attributes: true, attributeFilter: ['class'] });
  }
  // 延後到 DOM 與其他模組就緒後再同步，避免與 app.js 初始化互相干擾
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncRoom);
  else setTimeout(syncRoom, 0);

  window.LabRoom = {
    go: function (k) { state.tab = k; state.animEntry = true; render(); },
    progress: function () { return prog; },
    roomState: function () {
      return {
        ready: roomReady, viewer: !!roomViewer,
        on: !!(roomEl && roomEl.classList.contains('on')),
        intro: !!(introEl && introEl.classList.contains('show')),
        ritualLight: !!(roomEl && roomEl.classList.contains('ritual-light')),
        graduation: !!(fxEl && fxEl.classList.contains('graduation')),
        sound: soundOn
      };
    },
    skipIntro: function () { endIntro(true); }
  };
})();
