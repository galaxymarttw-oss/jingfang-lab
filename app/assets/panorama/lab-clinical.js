/* ═══ 練習室・第四單元「臨床實戰」（原總覽臨床題庫，2026-11-25 併入）═══════
   獨立 IIFE，不碰 app.js 與 lab.js 的全域。
   資料：window.CLINICAL_QUIZ（已逐題對齊故宮藏趙開美本宋本 398 條）
   顯示：#view-lab.active + #lab-clinical-view（相鄰兄弟，故 lab.js 重設
         innerHTML 時不會覆蓋本面板）                                          */
(function () {
  'use strict';
  var D = window.CLINICAL_QUIZ;
  var host = document.getElementById('lab-clinical-view');
  if (!D || !D.items || !host) return;

  var lang = 'tw';
  try { lang = localStorage.getItem('jfl_lang_v1') === 'cn' ? 'cn' : 'tw'; } catch (e) {}
  var t2s = (window.LANG && window.LANG.map && window.LANG.map.tw2cn) || {};
  function cv(s) {
    if (lang !== 'cn' || !s) return s;
    return String(s).split('').map(function (c) { return t2s[c] || c; }).join('');
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function T(s) { return esc(cv(s)); }

  var CSS = [
    '.lbc-view{display:none}',
    '#view-lab.active + #lab-clinical-view{display:block}',
    '.lbc-wrap{max-width:900px;margin:0 auto;padding:6px 2px 56px}',
    '.lbc-head{background:linear-gradient(180deg,#fbf7ee,#f6f0e2);border:1px solid rgba(90,70,45,.18);border-radius:12px;padding:18px 20px;margin-bottom:18px}',
    '.lbc-head h2{margin:0 0 6px;font-size:20px;color:#8a3b2e;font-weight:600;letter-spacing:.04em}',
    '.lbc-head p{margin:5px 0;font-size:13px;line-height:1.8;color:#4a453d}',
    '.lbc-route{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:12px 0 4px;font-size:13px}',
    '.lbc-route b{background:#8a3b2e;color:#fff;padding:3px 10px;border-radius:20px;font-weight:600}',
    '.lbc-route span{color:#8a8275}',
    '.lbc-route i{font-style:normal;color:#b9863b}',
    '.lbc-boundary{margin-top:10px;padding:9px 12px;background:#f6efe0;border-left:3px solid #b99a5b;font-size:12px;line-height:1.75;color:#6b5a38;border-radius:0 6px 6px 0}',
    '.lbc-filters{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 16px}',
    '.lbc-filter{font:inherit;font-size:12.5px;padding:6px 13px;border-radius:20px;border:1px solid rgba(90,70,45,.22);background:#fbf7ee;color:#4a453d;cursor:pointer;transition:background .2s,border-color .2s}',
    '.lbc-filter:hover{border-color:#b9863b}',
    '.lbc-filter.active{background:#8a3b2e;color:#fff;border-color:#8a3b2e}',
    '.lbc-stat{font-size:12.5px;color:#8a8275;margin:0 0 12px}',
    '.lbc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:14px}',
    '.lbc-card{background:#fbf7ee;border:1px solid rgba(90,70,45,.16);border-radius:10px;padding:15px 16px;box-shadow:0 1px 3px rgba(60,45,25,.05);content-visibility:auto;contain-intrinsic-size:auto 320px}',
    '.lbc-card.done{border-color:rgba(107,143,180,.45)}',
    '.lbc-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:9px}',
    '.lbc-type{font-size:11px;padding:2px 8px;border-radius:20px;background:#eef2f4;color:#4a6572;white-space:nowrap}',
    '.lbc-jing{font-size:11px;color:#8a8275}',
    '.lbc-no{margin-left:auto;font-size:11px;color:#8a8275}',
    '.lbc-q{margin:0 0 11px;font-size:13.5px;line-height:1.8;color:#2c2822;font-weight:500}',
    '.lbc-opts{display:grid;gap:7px}',
    '.lbc-opt{font:inherit;text-align:left;font-size:13px;line-height:1.6;padding:8px 11px;border-radius:7px;border:1px solid rgba(90,70,45,.2);background:#fff;color:#4a453d;cursor:pointer;transition:background .18s,border-color .18s,transform .18s}',
    '.lbc-opt:hover{border-color:#6B8FB4;background:#f4f8fb}',
    '.lbc-opt:disabled{cursor:default;opacity:.9}',
    '.lbc-opt.ok{background:#eaf3ea;border-color:#7fa07f;color:#2f5b32}',
    '.lbc-opt.no{background:#fbeee6;border-color:#C97F3D;color:#8a4a20}',
    '.lbc-opt.dim{opacity:.55}',
    '.lbc-fb{margin-top:10px;padding:10px 12px;border-radius:7px;font-size:12.5px;line-height:1.8}',
    '.lbc-fb.good{background:#eef5ee;border-left:3px solid #7fa07f;color:#35583a}',
    '.lbc-fb.bad{background:#fdf2e9;border-left:3px solid #C97F3D;color:#7a4622}',
    '.lbc-fb b{display:block;margin-bottom:4px;font-size:13px}',
    '.lbc-fb p{margin:4px 0}',
    '.lbc-fb .lbc-tip{color:#6b5a38}',
    '.lbc-sb{margin-top:9px;border-top:1px dashed rgba(90,70,45,.22);padding-top:8px;font-size:12px}',
    '.lbc-sb summary{cursor:pointer;color:#8a3b2e;font-weight:600;font-size:12.5px}',
    '.lbc-sb p{margin:6px 0;line-height:1.8;color:#4a453d}',
    '.lbc-sb .lbc-old{color:#6b5a38;font-family:var(--font-serif,serif);word-break:break-all}',
    '.lbc-sb .lbc-note{color:#6b5a38;font-size:11.5px;line-height:1.75}',
    '.lbc-empty{padding:30px;text-align:center;color:#8a8275}',
    '@media(max-width:620px){.lbc-grid{grid-template-columns:1fr}.lbc-head{padding:15px}}'
  ].join('');

  var st = document.createElement('style');
  st.id = 'lbc-style';
  st.textContent = CSS;
  document.head.appendChild(st);

  var TYPES = ['全部', '用方', '禁方', '原文', '白話'];
  var state = { filter: '全部', picked: {} };
  try {
    var saved = JSON.parse(localStorage.getItem('jfl_lbc_progress_v1') || '{}');
    if (saved && saved.picked) state.picked = saved.picked;
  } catch (e) {}
  function save() {
    try { localStorage.setItem('jfl_lbc_progress_v1', JSON.stringify({ picked: state.picked })); } catch (e) {}
  }

  function card(x, idx) {
    var picked = state.picked[x.id];
    var answered = !!picked;
    var isRight = answered && picked === x.answer;
    var sb = x.songben || {};
    var opts = (x.options || []).map(function (o, i) {
      var cls = 'lbc-opt';
      if (answered) {
        if (o === x.answer) cls += ' ok';
        else if (o === picked) cls += ' no';
        else cls += ' dim';
      }
      return '<button type="button" class="' + cls + '" data-lbc-opt="' + esc(x.id) +
        '" data-lbc-val="' + esc(o) + '"' + (answered ? ' disabled' : '') + '>' +
        String.fromCharCode(65 + i) + '. ' + T(o) + '</button>';
    }).join('');

    var fb = '';
    if (answered) {
      fb = '<div class="lbc-fb ' + (isRight ? 'good' : 'bad') + '">' +
        '<b>' + (isRight ? '✓ 答對了' : '✗ 這題選錯了') + '　正解：' + T(x.answer) + '</b>' +
        (x.explain ? '<p>' + T(x.explain) + '</p>' : '') +
        (x.method ? '<p>治法：' + T(x.method) + '</p>' : '') +
        (x.tip ? '<p class="lbc-tip">💡 ' + T(x.tip) + '</p>' : '') +
        '</div>';
    }

    var sbHtml = '<details class="lbc-sb"' + (answered ? ' open' : '') + '>' +
      '<summary>故宮善本依據 · ' + (sb.label ? T('宋本第 ' + sb.no + ' 條') : '展開') + '</summary>' +
      '<p><b>' + T(sb.label || '') + '</b></p>' +
      (sb.modern ? '<p>宋本逐字：' + T(sb.modern) + '</p>' : '') +
      (sb.old ? '<p class="lbc-old">刻本古字：' + esc(sb.old) + '</p>' : '') +
      (x.songben_note ? '<p class="lbc-note">證據邊界：' + T(x.songben_note) + '</p>' : '') +
      '<p class="lbc-note">' + T((D.basis && D.basis.boundary) || '') + '</p>' +
      '</details>';

    return '<article class="lbc-card' + (answered ? ' done' : '') + '" data-lbc-card="' + esc(x.id) + '">' +
      '<div class="lbc-top"><span class="lbc-type">' + T(x.type) + '</span>' +
      '<span class="lbc-jing">' + T(x.jing || '') + '</span>' +
      '<span class="lbc-no">#' + (idx + 1) + '</span></div>' +
      '<p class="lbc-q">' + T(x.q) + '</p>' +
      '<div class="lbc-opts">' + opts + '</div>' + fb + sbHtml + '</article>';
  }

  /* 2026-12-02：校正進度・補充資訊（金匱 200 方逐字對校）*/
  function collatNote() {
    return '<details class="jf-collat-note" id="jf-collat-note-clinical">' +
      '<summary>' + T('校正進度・補充資訊（2026-12-02）') + '</summary>' +
      '<div class="jf-collat-body">' +
      '<p>' + T('《金匱要略》前 242 首方（含同名重出共 247 張方卡）已與國立故宮博物院藏趙開美本《金匱要略方論》冊 5 原件影像逐字對校（第一至二十五章，PDF p9–117，含瘧病至肺癰病 23 方）：方名、藥物組成、劑量、煎服法與刻本異文照刻本登錄，見「天一居 → 典籍庫 → 金匱方」各卡「故宮逐字已核對」徽章；全庫 259 方卡中其餘 12 張仍為中醫笈成第三方轉錄、未逐字對校，不作善本宣稱。') + '</p>' +
      '<p>' + T('本單元（求是齋 C 臨床實戰 68 題）答案、方名用字與原文依據對齊《傷寒論》宋本 398 條（T0-1 逐字對校），另含 8 則《金匱》引文題；與上述《金匱》242 首方逐字對校成果分屬不同典籍、不同證據層級，不因本次對校而升級，兩者不混用。') + '</p>' +
      '</div></details>';
  }

  function render() {
    var fs = D.items.filter(function (x) {
      return state.filter === '全部' || x.type === state.filter;
    });
    var done = D.items.filter(function (x) { return state.picked[x.id]; }).length;
    var right = D.items.filter(function (x) { return state.picked[x.id] === x.answer; }).length;
    var filters = TYPES.map(function (t) {
      var n = t === '全部' ? D.items.length : D.items.filter(function (x) { return x.type === t; }).length;
      return '<button type="button" class="lbc-filter' + (state.filter === t ? ' active' : '') +
        '" data-lbc-filter="' + t + '">' + T(t) + ' ' + n + '</button>';
    }).join('');
    var head = '<div class="lbc-head">' +
      '<h2>④ 臨床實戰 · 68 題</h2>' +
      '<p>原「總覽・臨床題庫」已併入練習室，作為 P → Q → O 之後的實戰驗收。' +
      '<b>本版答案、方名用字與原文依據已逐題對齊國立故宮博物院藏趙開美本《傷寒論》宋本 398 條（T0-1 逐字對校）</b>；原「教材庫條號」全數改為宋本條號。</p>' +
      '<div class="lbc-route"><span>建議路線</span><i>→</i><span>P 症狀拼圖</span><i>→</i>' +
      '<span>Q 證候演變</span><i>→</i><span>O 方劑時光機</span><i>→</i><b>C 臨床實戰</b></div>' +
      '<div class="lbc-boundary">' + T((D.basis && D.basis.status ? '對校狀態：' + D.basis.status + '（398/398 條，original_checked=true）。' : '')) +
      '文字載體仍為中醫笈成第三方轉錄，升級不等於零風險；「已掃描」≠「已調閱」≠「已逐字核對」。' +
      '異文與教學歸納處皆於各題「證據邊界」標註，本站《傷寒論》本文不據此改字。館藏影像僅線上調閱，未刊載。僅供經典教學，非用藥建議。</div>' +
      collatNote() +
      '</div>';

    host.innerHTML = '<div class="lbc-wrap">' + head +
      '<div class="lbc-filters">' + filters + '</div>' +
      '<p class="lbc-stat">已作答 ' + done + ' / ' + D.items.length + ' 題　・　答對 ' + right + ' 題　・　目前顯示 ' + fs.length + ' 題</p>' +
      (fs.length ? '<div class="lbc-grid">' + fs.map(function (x, i) { return card(x, i); }).join('') + '</div>'
                 : '<div class="lbc-empty">沒有符合的題目。</div>') +
      '<p class="lab-disclaimer">ⓘ ' + T(D.note || '') + '</p></div>';
  }

  host.addEventListener('click', function (e) {
    var f = e.target.closest && e.target.closest('[data-lbc-filter]');
    if (f) { state.filter = f.getAttribute('data-lbc-filter'); render(); host.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    var o = e.target.closest && e.target.closest('[data-lbc-opt]');
    if (!o) return;
    var id = o.getAttribute('data-lbc-opt');
    var val = o.getAttribute('data-lbc-val');
    if (state.picked[id]) return;
    var item = D.items.filter(function (x) { return x.id === id; })[0];
    if (!item) return;
    state.picked[id] = val;
    save();
    if (val !== item.answer && window.addWrong) {
      try {
        window.addWrong('clinical', item.q, item.answer, {
          jing: '練習室 C · 臨床實戰',
          source: item.songben ? item.songben.label : ''
        });
      } catch (err) {}
    }
    render();
  });

  render();
  window.LabClinical = { render: render, progress: function () { return state.picked; } };
})();
