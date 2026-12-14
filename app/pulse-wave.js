/* ══════════════════════════════════════════════════════════════
   脈波圖組件（pulse-wave.js）
   ──────────────────────────────────────────────────────────────
   在播放鈕旁畫出各脈的示意脈波曲線。

   ★ 為何改用 SVG 示意曲線而非音檔包絡
     先前版本取自實際音檔的振幅包絡（data/pulse-waves.json），
     圖音一致，但有兩個致命問題：
       1. 波形靠 audio.currentTime 驅動 → 音檔若載不到
          （平台分享版未帶 sharecode 會回 403），動畫就完全不會出現，
          使用者看到的是一片靜態灰線。
       2. 包絡線是「聽覺能量輪廓」，帶大量顫動雜訊，
          與古籍的「脈形」對不上（洪脈該是來盛去衰的鼓包，
          不是一團毛刺）。

     現在改採 data/pulse-svg.json：依各脈的觸覺三軸
     （深淺／力弱／速率）與聲學參數生成的乾淨示意曲線——
     與《中醫二十八脈》圖版的畫法一致。

   ★ 動畫不依賴音檔
     曲線本身帶 CSS 動畫：①沿路徑行進的掃描光點（stroke-dashoffset）
     ②波峰的呼吸縮放。播放時另外疊上「已播／未播」的高亮與游標。

   用法：<div class="pwave" data-pulse="洪"></div>
   ────────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  const SVG = window.PULSE_SVG || null;   // 由 pulse-svg.js 注入
  if (!SVG) { console.warn('[pulse-wave] 缺少 window.PULSE_SVG'); return; }

  const VB = (SVG._viewBox || '0 0 200 80').split(/\s+/).map(Number);
  const VW = VB[2] || 200, VH = VB[3] || 80;

  const REG = new Map();   // container → { raf, playing, name, audio }

  function el(tag, attrs) {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  /* ── 脈位軸（寸／關／尺 與 浮中沉標示）────────────────── */
  function axisFor(p) {
    // 寸／關／尺：脈診三部位置（依「不及本位／過本位」調整涵蓋範圍）
    let lo = 26, hi = 174;
    if (p.depth === '不足本位') { lo = 62; hi = 138; }
    else if (p.depth === '過本位') { lo = 10; hi = 190; }
    const marks = [
      { x: lo, label: '寸' },
      { x: (lo + hi) / 2, label: '關' },
      { x: hi, label: '尺' }
    ];
    return { marks, lo, hi };
  }

  /* ── 依脈位決定浮中沉三線（虛線）─────────────────────── */
  function depthGuides(p) {
    const out = [];
    // 依該脈所屬深度組，畫出「浮／中／沉」參考線
    const d = p.depth || '';
    const isFu = d.indexOf('浮') >= 0;
    const isChen = d.indexOf('沉') >= 0;
    if (!isFu && !isChen) return out;
    const yFu = 16, yMid = 48, yChen = 74;
    out.push({ y: yFu, label: '浮' });
    out.push({ y: yMid, label: '中' });
    out.push({ y: yChen, label: '沉' });
    return out;
  }

  /* ── 建立 SVG 結構 ────────────────────────────────────── */
  function build(container, name) {
    const p = (SVG.pulses || {})[name];
    container.innerHTML = '';
    if (!p) {
      const d = document.createElement('div');
      d.className = 'pwave-empty';
      d.textContent = '（無波形資料）';
      container.appendChild(d);
      return null;
    }

    const svg = el('svg', {
      viewBox: SVG._viewBox || '0 0 200 80',
      class: 'pwave-svg',
      preserveAspectRatio: 'none',
      role: 'img',
      'aria-label': name + '脈示意波形：' + (p.shape || '')
    });

    const css = getComputedStyle(document.documentElement);
    const lineCol = (css.getPropertyValue('--line-2') || '#D3D1C7').trim();
    const sealCol = (css.getPropertyValue('--seal') || '#993C1D').trim();
    const ink3 = (css.getPropertyValue('--ink-3') || '#888780').trim();

    // 參考線（浮／中／沉）
    const guides = depthGuides(p);
    guides.forEach(function (g) {
      svg.appendChild(el('line', {
        x1: 4, y1: g.y, x2: VW - 4, y2: g.y,
        class: 'pw-guide'
      }));
    });

    // 寸關尺軸（置於畫布底部）
    const ax = axisFor(p);
    svg.appendChild(el('line', {
      x1: ax.lo, y1: 82, x2: ax.hi, y2: 82, class: 'pw-axis'
    }));
    ax.marks.forEach(function (m) {
      svg.appendChild(el('line', {
        x1: m.x, y1: 78, x2: m.x, y2: 86, class: 'pw-tick'
      }));
      const t = el('text', {
        x: m.x, y: 90, class: 'pw-tick-label', 'text-anchor': 'middle'
      });
      t.textContent = m.label;
      svg.appendChild(t);
    });

    // 脈位基線（該脈所在的深淺位置）
    svg.appendChild(el('line', {
      x1: 4, y1: p.baseY, x2: VW - 4, y2: p.baseY, class: 'pw-base'
    }));

    // 曲線底線（淡）
    svg.appendChild(el('path', { d: p.path, class: 'pw-path-bg' }));

    // 曲線主線（帶行進動畫）
    const main = el('path', { d: p.path, class: 'pw-path' });
    svg.appendChild(main);

    // 播放時的「已播」高亮層
    const played = el('path', { d: p.path, class: 'pw-path-played' });
    svg.appendChild(played);

    // 波峰呼吸點（沿曲線行進的光點）
    const dot = el('circle', { cx: 0, cy: 0, r: 2.6, class: 'pw-dot' });
    svg.appendChild(dot);

    // 播放游標
    const cursor = el('line', {
      x1: 0, y1: 6, x2: 0, y2: VH - 12, class: 'pw-cursor'
    });
    cursor.style.opacity = '0';
    svg.appendChild(cursor);

    container.appendChild(svg);
    return { svg: svg, main: main, played: played, dot: dot, cursor: cursor,
             path: p, len: 0, colors: { lineCol: lineCol, sealCol: sealCol, ink3: ink3 } };
  }

  /* ── 依 path 長度設定 dasharray（行進動畫的基礎）───────── */
  function prepareLen(st) {
    if (!st || !st.main) return;
    try {
      const L = st.main.getTotalLength();
      st.len = L || 200;
      st.main.style.strokeDasharray = st.len + ' ' + st.len;
      st.played.style.strokeDasharray = st.len + ' ' + st.len;
    } catch (e) {
      st.len = 200;
    }
  }

  /* ── 讓光點沿曲線行進（CSS 動畫用 offset-distance 需 path()，
        故以 JS 逐幀計算，取 path 上的點）────────────────────── */
  function moveDot(st, phase) {
    if (!st || !st.dot || !st.len) return;
    try {
      const pt = st.main.getPointAtLength((phase % 1) * st.len);
      st.dot.setAttribute('cx', pt.x);
      st.dot.setAttribute('cy', pt.y);
    } catch (e) { /* 忽略 */ }
  }

  /* ── 動畫迴圈：即使未播放也持續走動 ────────────────────── */
  function loop(container, st) {
    const reg = REG.get(container);
    if (!reg || !reg.rafActive) return;

    function frame(now) {
      const reg2 = REG.get(container);
      if (!reg2 || !reg2.rafActive) return;
      // ★ st 取自登錄資料，不可直接閉包引用（初始化順序可能早於 st 賦值）
      const st2 = reg2.st;
      if (!st2 || !st2.played) { reg2.rafActive = false; return; }
      const elapsed = (now - reg2.t0) / 1000;

      // 光點行進：速度對應該脈的 bpm（一拍走完一條曲線）
      const bpm = (st2.path && st2.path.bpm) || 72;
      const dur = 60 / bpm;
      const phase = (elapsed % dur) / dur;
      moveDot(st2, phase);

      // 播放中：同步「已播」高亮與游標
      if (reg2.playing && reg2.audio) {
        const a = reg2.audio;
        const total = a.duration || 4;
        const p = Math.max(0, Math.min(1, (a.currentTime || 0) / total));
        if (st2.len) {
          st2.played.style.strokeDashoffset = String(st2.len * (1 - p));
        }
        // 游標位置：沿曲線長度比例換算 x
        st2.cursor.style.opacity = '1';
        try {
          const pt = st2.main.getPointAtLength(p * st2.len);
          st2.cursor.setAttribute('x1', pt.x);
          st2.cursor.setAttribute('x2', pt.x);
        } catch (e) { /* 忽略 */ }
      } else {
        st2.played.style.strokeDashoffset = String(st2.len || 200);
        st2.cursor.style.opacity = '0';
      }

      reg2.raf = requestAnimationFrame(frame);
    }
    reg.raf = requestAnimationFrame(frame);
  }

  function start(container, name, audio) {
    const reg = REG.get(container);
    if (!reg) return;
    reg.playing = true;
    reg.audio = audio || null;
    if (!reg.rafActive) {
      reg.rafActive = true;
      reg.t0 = performance.now();
      loop(container, reg.st);
    }
  }

  function stop(container) {
    const reg = REG.get(container);
    if (!reg) return;
    reg.playing = false;
    reg.audio = null;
    if (reg.st) {
      reg.st.played.style.strokeDashoffset = String(reg.st.len || 200);
      reg.st.cursor.style.opacity = '0';
    }
  }

  /* ── 初始化 ───────────────────────────────────────────── */
  function init() {
    document.querySelectorAll('.pwave[data-pulse]').forEach(function (container) {
      const name = container.dataset.pulse;
      const st = build(container, name);
      REG.set(container, {
        raf: null, rafActive: false, playing: false,
        audio: null, name: name, st: st, t0: performance.now()
      });
      // 量測 path 長度須在 SVG 進入版面後，故延後一幀
      requestAnimationFrame(function () {
        prepareLen(st);
        if (st) {
          st.main.style.strokeDashoffset = String(st.len);
          st.played.style.strokeDashoffset = String(st.len);
          // 以 CSS 變數把長度交給行進動畫使用
          st.main.style.setProperty('--pw-len', String(st.len));
          st.played.style.setProperty('--pw-len', String(st.len));
        }
      });
      // 啟動持續動畫（不依賴音檔）
      const reg = REG.get(container);
      reg.rafActive = true;
      reg.t0 = performance.now();
      loop(container, reg);


      const p = (SVG.pulses || {})[name];
      if (p) {
        container.title = name + '脈波形：' + (p.shape || '') +
          (p.depth ? '｜深淺：' + p.depth : '') +
          (p.force ? '｜力度：' + p.force : '') +
          (p.rate ? '｜速率：' + p.rate : '');
      }
    });
  }

  /* ── 對外 API ─────────────────────────────────────────── */
  window.PulseWave = {
    init: init,
    start: start,
    stop: stop,
    redraw: init,
    waveFor: function (n) { return (SVG.pulses || {})[n]; },
    viewBox: function () { return SVG._viewBox || '0 0 200 80'; }
  };

  window.__pulseWaveStart = function (container, name, audio) { start(container, name, audio); };
  window.__pulseWaveStop = function (container) { stop(container); };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
