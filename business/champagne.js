/* NOMAAD FINANCE PRO · Champagne Design System — зөвхөн харагдац (2026-11-30, эзэн батласан).
   findash.js-ийн дараа ачаална. Графикийн өнгө (FD_LIGHT / FD_DARK) болон горимын товчны нэрийг Champagne Graphite / Mist болгоно.
   Тооцоолол, өгөгдөл, сервертэй холбоогүй. Буцаах бол энэ <script>, champagne.css-ийн <link>-ийг хасна. */
(function () {
  'use strict';
  var GRAPHITE = { in: '#DCC18C', out: '#9DB4CF', profit: '#8BD6B3', cash: '#F7F5F0', red: '#F6B3B3', pie: ['#DCC18C', '#9DB4CF', '#8BC7B0', '#C9A9BC', '#88929F', '#E7CFA2', '#6E747E', '#EAC18A'] };
  var MIST = { in: '#8C7142', out: '#6F8CAD', profit: '#1F6E52', cash: '#30343A', red: '#B42332', pie: ['#8C7142', '#6F8CAD', '#4E9C80', '#A57F95', '#8C939C', '#7E6638', '#B5B3AE', '#8A5915'] };
  function put(dst, src) { if (!dst) return; Object.keys(src).forEach(function (k) { dst[k] = Array.isArray(src[k]) ? src[k].slice() : src[k]; }); }
  try { if (typeof FD_DARK !== 'undefined') put(FD_DARK, GRAPHITE); if (typeof FD_LIGHT !== 'undefined') put(FD_LIGHT, MIST); if (typeof fdTheme === 'function') fdTheme(); } catch (e) {}
  // Горимын товч, мэдэгдлийн нэр (common.js ptThemeCycle / ptThemeBtn-ийг ажиллагааг нь өөрчлөхгүйгээр орлуулна)
  try {
    if (typeof ptThemeBtn === 'function') {
      window.ptThemeBtn = function () {
        var t = ptThemeEff(), ic = t === 'dark' ? '☾' : '☀', lb = t === 'dark' ? 'Champagne Graphite — дарж Champagne Mist (цайвар) болгох' : 'Champagne Mist — дарж Champagne Graphite (бараан) болгох';
        [].forEach.call(document.querySelectorAll('.pt-theme'), function (b) { b.textContent = ic; b.title = lb; b.setAttribute('aria-label', lb); });
      };
    }
    if (typeof ptThemeCycle === 'function') {
      window.ptThemeCycle = function () {
        var n = ptThemeEff() === 'dark' ? 'light' : 'dark';
        try { localStorage.setItem('nb_theme', n); } catch (e) {}
        ptThemeApply(n); window.ptThemeBtn(); if (typeof fdTheme === 'function') fdTheme();
        if (typeof toast === 'function') toast(n === 'dark' ? 'Champagne Graphite (бараан)' : 'Champagne Mist (цайвар) — сонголт хадгалагдлаа');
        if (typeof render === 'function' && document.body.classList.contains('bz-admin')) { try { render(); } catch (e) {} }   // графикийг шинэ өнгөөр дахин зурна
      };
    }
    document.addEventListener('DOMContentLoaded', function () { if (window.ptThemeBtn) window.ptThemeBtn(); });
  } catch (e) {}
  try { var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', document.documentElement.getAttribute('data-theme') === 'light' ? '#E9E7E2' : '#3E4249'); } catch (e) {}
})();
/* Утасны удирдлагын дээд мөр (4b, эзэн 12-01): хайлт, «бусад» цэсийг нэг мөрөнд — зөвхөн харагдах/нуух */
function cgToggle(c) { var b = document.body, on = !b.classList.contains(c); b.classList.remove('gs-open', 'bz-more-open'); if (on) b.classList.add(c); if (on && c === 'gs-open') setTimeout(function () { var q = document.getElementById('gsQ'); if (q) q.focus(); }, 50); }
document.addEventListener('click', function (e) { var b = document.body; if (!b.classList.contains('bz-more-open') && !b.classList.contains('gs-open')) return; if (e.target.closest && (e.target.closest('.bz-user') || e.target.closest('.bz-mbtn') || e.target.closest('.bz-sbtn') || e.target.closest('.gs') || e.target.closest('.gs-res'))) return; b.classList.remove('bz-more-open', 'gs-open'); });
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') document.body.classList.remove('bz-more-open', 'gs-open'); });
/* POS барааны зураг (4b #6, эзэн 12-01): вэб дэлгүүрт ажилтны оруулсан зургийг (одоо байгаа, зөвхөн унших staff_shop жагсаалт) хавтсанд харуулна.
   Шинэ API, өгөгдөл, борлуулалтын логик байхгүй — зураггүй / интернэтгүй бол хавтан өмнөх шигээ. */
(function () {
  var TH = null, busy = false;
  function fromList(L) { var m = {}; (L || []).forEach(function (p) { if (p && p.thumb) m[String(p.name).trim().toLowerCase()] = p.thumb; }); return m; }
  function load() {
    if (TH || busy) return;
    if (typeof wsList !== 'undefined' && wsList && wsList.length) { TH = fromList(wsList); return; }
    if (typeof wsPost !== 'function' || typeof shopStaffOn !== 'function' || !shopStaffOn() || typeof session === 'undefined' || !session || !session.token || navigator.onLine === false) return;
    busy = true;
    wsPost({ type: 'staff_shop', list: 1 }, function (err, d) { busy = false; if (err || !d) return; TH = fromList(d.products); paint(); });
  }
  function paint() {
    var g = document.getElementById('saleChips'); if (!g) return; if (!TH) { load(); if (!TH) return; }
    [].forEach.call(g.querySelectorAll('.ptile'), function (t) {
      if (t.querySelector('.pt-img')) return; var n = t.querySelector('.pt-n'); if (!n) return;
      var src = TH[n.textContent.trim().toLowerCase()]; if (!src) return;
      var s = document.createElement('span'); s.className = 'pt-img'; var im = document.createElement('img'); im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; im.src = src; s.appendChild(im);
      t.insertBefore(s, n); t.classList.add('has-img');
    });
  }
  window.cgPosImgPaint = paint;
  document.addEventListener('DOMContentLoaded', function () {
    var g = document.getElementById('saleChips'); if (!g || !window.MutationObserver) return;
    new MutationObserver(function () { paint(); }).observe(g, { childList: true });
  });
})();
/* Хүснэгтийн нэгдсэн стандарт (4b, эзэн 12-01 «хий»): хуудас зурагдсаны дараа зөвхөн харагдацыг тааруулна —
   мөнгөн дүн баруун тийш, «Нийт/Бүгд/Дүн» мөр ялгарна, өргөн хүснэгт өөрийн гүйлгэгчтэй. Тоо, өгөгдөл өөрчлөхгүй. */
(function () {
  var MONEY = /^[−\-+]?\s*₮?\s*\$?\d{1,3}(,\d{3})+(\.\d+)?\s*₮?$|^[−\-+]?₮\d+(\.\d+)?$/, TOT = /^(Нийт|Бүгд|Дүн|Нийлбэр)/;
  function tidy(root) {
    [].forEach.call(root.querySelectorAll('table'), function (t) {
      if (t.dataset.cg === '1') return; t.dataset.cg = '1';
      [].forEach.call(t.querySelectorAll('td'), function (td) { if (!td.classList.contains('n') && MONEY.test(td.textContent.trim())) td.classList.add('n', 'cg-n'); });
      [].forEach.call(t.rows, function (tr) { var f = tr.cells[0]; if (f && tr.cells.length > 1 && f.tagName === 'TD' && TOT.test(f.textContent.trim())) tr.classList.add('cg-tot'); });
      var par = t.parentElement; if (par && !/(auto|scroll)/.test(getComputedStyle(par).overflowX) && !par.classList.contains('cg-scroll') && t.scrollWidth > par.clientWidth + 2) {
        var w = document.createElement('div'); w.className = 'cg-scroll'; par.insertBefore(w, t); w.appendChild(t); }
    });
  }
  var q = 0; function run() { q = 0; var v = document.getElementById('view'); if (v) tidy(v); }
  document.addEventListener('DOMContentLoaded', function () {
    if (!document.body.classList.contains('bz-admin') || !window.MutationObserver) return;
    var v = document.getElementById('view'); if (!v) return;
    new MutationObserver(function () { if (!q) q = requestAnimationFrame(run); }).observe(v, { childList: true, subtree: true });
  });
})();
