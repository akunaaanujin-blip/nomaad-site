// ═══════════ ҮНИЙН САНАЛ (quotation) — NOMAAD аяллын дэлгүүр, ажилтан + удирдлага (эзэн 2026-12-01) ═══════════
// Эзэн 12-01: нэр «Номаад Аутдор ХХК», захирал Б.Дэлгэрбат + гарын үсэг, «Зориулалт» (жишээ: Бэсрэг наадам), Магнолиа оффисын хаяг (жишээ PDF «Үнийн санал (1)»).
// Гарын үсэг, лого — зураг: төхөөрөмж бүрт нэг удаа оруулна (localStorage); нийтийн сайтад файл болгож байршуулахгүй.
// Харилцагч, огноо, хүчинтэй хугацаа, бараа (нэрийн хэсгээр хайж товшино — Boost-ийн bxFind загвар), тоо, нэгж үнэ, хөнгөлөлт, нийт, НӨАТ-ын задаргаа.
// PDF = A4 хэвлэх загвар + хөтчийн «PDF болгон хадгалах» (window.print; гадны сан ачаалахгүй, бичиг сонгогдохуйц тод PDF).
// Хадгалалт: СЕРВЕР («Үнийн санал» sheet, quote / admin_quote — эзэн 12-01 «удирдлагын цэсний үнийн санал дотор хадгалагдах ёстой»). Дугаар серверээс.
// Удирдлагад тухайн дэлгүүрийн бүх санал, ажилтанд өөрийнх нь. Хэвлэхээс өмнө заавал хадгална (илгээсэн PDF бүр бүртгэлтэй). Сервергүй (demo) үед localStorage.
// travel.html (staff.js) болон admin.html (nav.js) хоёуланд ачаална. Тооцоо, журнал, үлдэгдэлд НӨЛӨӨЛӨХГҮЙ.
var QT_BIZ = { travel: 1 };
function qtOn(biz) { return !!QT_BIZ[biz]; }
var QT = null, QT_W = 794, QT_CFG = null, QT_CFGD = null;   // A4 өргөн (96dpi); QT_CFG — серверийн тохиргоо, QT_CFGD — эзний хадгалаагүй засвар
function qtCanCfg() { return !qtSrv() || (qtAdm() && typeof isOwner === 'function' && isOwner()); }   // компани, данс, гарын үсэг — зөвхөн эзэн
function qtAdm() { return typeof ROLE !== 'undefined' && typeof state !== 'undefined'; }
function qtBiz() { return qtAdm() ? state.biz : (typeof BIZ_KEY !== 'undefined' ? BIZ_KEY : 'travel'); }
function qtProds() {
  var L = qtAdm() ? ((BUSINESSES[qtBiz()] || {}).products || []) : (typeof products !== 'undefined' ? products : []);
  return L.filter(function (p) { return p && p.name && !p.off && !(typeof isNonGoods === 'function' && isNonGoods(p.name)); });
}
function qtAddDays(d, n) { var x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return todayStr(x); }
function qtN(v) { var n = Number(v); return isFinite(n) && n > 0 ? n : 0; }
function qtM(n) { return Math.round(n) ? fmt(n) : '—'; }   // Champagne: ₮0 биш «—»
// Эзэн 12-01: «НӨАТ-тай / НӨАТ-гүй» гэж асууна → НӨАТ-тай = Вайс бротерс ХХК (НӨАТ төлөгч), НӨАТ-гүй = Номаад Аутдор ХХК; захирал хоёуланд Б.Дэлгэрбат.
var QT_CO0 = { legal_vat: 'Вайс бротерс ХХК', reg_vat: ((window.EBARIMT || {}).travel || {}).regNo || '8330042', bank_vat: '', legal_novat: 'Номаад Аутдор ХХК', reg_novat: '', bank_novat: '', addr: 'Улаанбаатар хот, Хан-Уул дүүрэг, Говийн зам, Магнолиа оффис 502 тоот', phone: '+976 9917 9417',
  email: 'hello@nomaadglobal.com', web: 'www.nomaadglobal.com', boss: 'Б.Дэлгэрбат', bossT: 'Гүйцэтгэх захирал' };   // эзэн 2026-12-01 (жишээ PDF-ийн оффис)
function qtCo(vat) {   // компанийн толгой: дээрх анхдагч + энэ төхөөрөмжид засварласан (талбар бүр); vat true/false → аль компани
  var L = qtSrv() ? (QT_CFGD || QT_CFG || load('nb_qt_cfg_' + qtBiz(), null) || {}) : load('nb_qt_co_' + qtBiz(), {}), c = {}, k = vat ? 'vat' : 'novat';   // сервертэй үед эзний тохиргоо (бүх төхөөрөмжид)
  Object.keys(QT_CO0).forEach(function (x) { c[x] = L[x] != null ? L[x] : QT_CO0[x]; });
  c.legal = c['legal_' + k]; c.reg = c['reg_' + k]; c.bank = c['bank_' + k]; c.picked = vat === true || vat === false;
  c.sign = qtSrv() ? L.sign || '' : load('nb_qt_sign_' + qtBiz(), ''); c.logo = qtSrv() ? L.logo || '' : load('nb_qt_logo_' + qtBiz(), '');
  c.ini = String(c.legal).replace(/(^|\s)(ХХК|ХК|ТББ|ХЗХ)(?=\s|$)/g, '$1').trim().split(/\s+/).map(function (w) { return w.charAt(0).toUpperCase(); }).join('').slice(0, 3) || 'ҮС';
  return c;
}
function qtNo(d) {   // НА/202612/01 — компанийн товчлол / он сар / сар бүр 01-ээс (энэ төхөөрөмж дээр; жишээ PDF «ЧХ/202606/18» хэлбэр)
  var k = 'nb_qt_seq_' + qtBiz() + (QT && QT.vat ? '_vat' : '_novat'), s = load(k, {}), y = d.replace(/-/g, '').slice(0, 6);
  s = s.d === y ? { d: y, n: (s.n || 0) + 1 } : { d: y, n: 1 }; save(k, s);
  return qtCo(QT && QT.vat).ini + '/' + y + '/' + (s.n < 10 ? '0' : '') + s.n;
}
function qtMe() {   // «Бэлтгэсэн» = нэвтэрсэн хүн (эзэн 12-01: ажилтны нэр байна) — ажилтан: staffName, удирдлага: ownerName
  return String(qtAdm() ? (typeof ownerName !== 'undefined' && ownerName || '') : (typeof staffName !== 'undefined' ? staffName : '')).trim();
}
function qtBlank() {
  var t = todayStr();
  return { id: 'QT' + Date.now(), no: '', date: t, valid: qtAddDays(t, 14), cust: '', phone: '', email: '', reg: '', 'for': '', items: [], note: '', vat: null,
    by: qtMe(), byPhone: load('nb_qt_byph', '') };
}
function qtNew() { QT = qtBlank(); qtRender(); }
function qtCalc(Q) {
  var g = 0, s = 0;
  (Q.items || []).forEach(function (it) { var a = qtN(it.q) * qtN(it.p); g += a; s += Math.round(a * (1 - Math.min(100, qtN(it.d)) / 100)); });
  var vat = Q.vat ? Math.round(s / 11) : 0;
  return { gross: Math.round(g), disc: Math.round(g) - s, total: s, vat: vat, net: s - vat };
}
function qtLine(it) { var a = qtN(it.q) * qtN(it.p); return Math.round(a * (1 - Math.min(100, qtN(it.d)) / 100)); }
function qtWords(n) {   // «нэг сая хоёр зуун мянган төгрөг» (admin.js numWords-ийн «төгрөг»-тэй хэлбэр)
  n = Math.round(Number(n) || 0); if (!n) return 'Тэг төгрөг';
  var uA = ['', 'нэгэн', 'хоёр', 'гурван', 'дөрвөн', 'таван', 'зургаан', 'долоон', 'найман', 'есөн'], tA = ['', 'арван', 'хорин', 'гучин', 'дөчин', 'тавин', 'жаран', 'далан', 'наян', 'ерэн'];
  var tri = function (x) { var h = Math.floor(x / 100), r = x % 100, w = []; if (h) w.push((h === 1 ? 'нэг' : uA[h]) + ' зуун'); if (Math.floor(r / 10)) w.push(tA[Math.floor(r / 10)]); if (r % 10) w.push(uA[r % 10]); return w.join(' '); };
  var p = [], b = Math.floor(n / 1e9), m = Math.floor(n / 1e6) % 1000, th = Math.floor(n / 1000) % 1000, r = n % 1000;
  if (b) p.push(tri(b) + ' тэрбум'); if (m) p.push(tri(m) + ' сая'); if (th) p.push(tri(th) + ' мянган'); if (r) p.push(tri(r));
  var s = p.join(' ').replace(/^нэгэн /, 'нэг ') + ' төгрөг'; return s.charAt(0).toUpperCase() + s.slice(1);
}
// ── A4 хуудас (дэлгэцэнд урьдчилан харах, хэвлэх хоёуланд ижил) ──
function qtPaper(Q, co) {
  var c = qtCalc(Q), I = Q.items || [], any = I.some(function (it) { return qtN(it.d) > 0; });
  var rows = I.map(function (it, i) {
    return '<tr><td class="c">' + (i + 1) + '</td><td>' + esc(it.n || '—') + '</td><td class="n">' + (qtN(it.q) || '—') + (it.u ? ' <small>' + esc(it.u) + '</small>' : '') + '</td><td class="n">' + qtM(qtN(it.p)) + '</td>' +
      (any ? '<td class="n">' + (qtN(it.d) ? Math.min(100, qtN(it.d)) + '%' : '—') + '</td>' : '') + '<td class="n">' + qtM(qtLine(it)) + '</td></tr>';
  }).join('') || '<tr><td colspan="' + (any ? 6 : 5) + '" class="qp-empty">Бараа нэмээгүй байна</td></tr>';
  var tr = function (k, v, cl) { return '<tr' + (cl ? ' class="' + cl + '"' : '') + '><th>' + k + '</th><td class="n">' + v + '</td></tr>'; };
  var sum = (c.disc ? tr('Дүн', qtM(c.gross)) + tr('Хөнгөлөлт', '−' + fmt(c.disc)) : '') +
    (Q.vat ? tr('НӨАТ-гүй дүн', qtM(c.net)) + tr('НӨАТ (10%)', qtM(c.vat)) : '') + tr('Нийт дүн', qtM(c.total), 'qp-grand');
  var cust = [Q.phone && 'Утас ' + esc(Q.phone), Q.email && esc(Q.email), Q.reg && 'Регистр ' + esc(Q.reg)].filter(Boolean).join(' · ');
  var ln = function (L) { L = L.filter(Boolean); return L.length ? '<span>' + L.map(esc).join(' · ') + '</span>' : ''; };
  return '<article class="qp" aria-label="Үнийн санал ' + esc(Q.no || '') + '">' +
    '<div class="qp-band"><i></i>' + (co.logo ? '<img class="qp-logo" src="' + esc(co.logo) + '" alt="NOMAAD">' : '<span class="qp-wm"><b>NOMAAD</b><small>Tested by nature</small></span>') + '</div>' +
    '<header class="qp-head"><div class="qp-co"><b' + (co.picked ? '' : ' class="qp-none"') + '>' + (co.picked ? esc(co.legal) : 'НӨАТ-тай эсвэл НӨАТ-гүйг сонгоно уу') + '</b>' + (co.reg ? '<span>Регистр ' + esc(co.reg) + '</span>' : '') +
      (co.addr ? '<span>' + esc(co.addr) + '</span>' : '') + ln([co.phone && 'Утас: ' + co.phone, co.email && 'И-мэйл: ' + co.email]) + ln([co.web && 'Вэб: ' + co.web]) +
      '<dl class="qp-meta"><dt>Огноо</dt><dd>' + esc(qtDateMn(Q.date)) + '</dd><dt>Дугаар</dt><dd>' + esc(Q.no || '—') + '</dd><dt>Хүчинтэй</dt><dd>' + esc(Q.valid) + ' хүртэл</dd></dl></div>' +
      (Q['for'] ? '<div class="qp-for"><span>' + esc(Q['for']) + '</span></div>' : '') + '</header>' +
    '<h1 class="qp-h1">Үнийн санал</h1>' +
    '<section class="qp-to"><span class="qp-lbl">Хэнд</span><b>' + (esc(Q.cust) || '—') + '</b>' + (cust ? '<span>' + cust + '</span>' : '') + '</section>' +
    '<table class="qp-tbl"><thead><tr><th class="c">№</th><th>Бараа, үйлчилгээ</th><th class="n">Тоо</th><th class="n">Нэгж үнэ</th>' + (any ? '<th class="n">Хөнгөлөлт</th>' : '') + '<th class="n">Дүн</th></tr></thead><tbody>' + rows + '</tbody></table>' +
    '<div class="qp-sum"><p class="qp-words"><span class="qp-lbl">Нийт дүн үсгээр</span>' + esc(qtWords(c.total)) + '</p><table class="qp-tt">' + sum + '</table></div>' +
    (Q.vat ? '<p class="qp-vat">Үнийн дүнд НӨАТ (10%) багтсан болно.</p>' : '') +
    (Q.note ? '<section class="qp-note"><span class="qp-lbl">Тэмдэглэл, нөхцөл</span><p>' + esc(Q.note).replace(/\n/g, '<br>') + '</p></section>' : '') +
    (co.bank ? '<section class="qp-note"><span class="qp-lbl">Төлбөр шилжүүлэх данс</span><p>' + esc(co.bank).replace(/\n/g, '<br>') + '</p></section>' : '') +
    '<footer class="qp-foot"><div class="qp-by"><span class="qp-lbl">Бэлтгэсэн</span><b>' + (esc(Q.by) || '—') + '</b>' + (Q.byPhone ? '<span>' + esc(Q.byPhone) + '</span>' : '') + '</div>' +
      '<div class="qp-sign">' + (co.sign ? '<img src="' + esc(co.sign) + '" alt="Гарын үсэг">' : '<i></i>') + '<b>' + esc(co.boss) + '</b><span>' + esc(co.bossT) + '</span></div></footer>' +
    '<p class="qp-fine">Энэхүү үнийн санал ' + esc(Q.valid) + '-ны өдөр хүртэл хүчинтэй. Барааны үлдэгдэл хязгаартай тул захиалахаасаа өмнө баталгаажуулна уу.</p>' +
    '<div class="qp-band qp-band-b"><i></i></div></article>';
}
function qtDateMn(d) { var m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? m[1] + ' оны ' + m[2] + ' сарын ' + m[3] : d; }   // «2026 оны 06 сарын 18» (жишээ PDF)
// ── Маягт ──
function qtHtml() {
  if (!QT) QT = qtBlank();
  var Q = QT, co = qtCo(), days = Math.round((new Date(Q.valid) - new Date(Q.date)) / 864e5);
  var f = function (id, lab, k, o) { o = o || {}; return '<label class="qt-f' + (o.cl ? ' ' + o.cl : '') + '"><span>' + lab + '</span><input id="' + id + '"' + (o.type ? ' type="' + o.type + '"' : '') + (o.im ? ' inputmode="' + o.im + '"' : '') + ' value="' + esc(Q[k] == null ? '' : Q[k]) + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + ' autocomplete="off" oninput="qtSetF(\'' + k + '\',this.value)"></label>'; };
  var cf = function (k, lab, ph) { return '<label class="qt-f"><span>' + lab + '</span><input value="' + esc(co[k]) + '" placeholder="' + esc(ph) + '" autocomplete="off" oninput="qtSetCo(\'' + k + '\',this.value)"></label>'; };
  var kb = function (v, t, sub) { return '<button type="button" role="radio" aria-checked="' + (Q.vat === v) + '" class="' + (Q.vat === v ? 'on' : '') + '" onclick="qtKind(' + v + ')"><b>' + t + '</b><small>' + esc(sub) + '</small></button>'; };
  return '<div class="qt" id="qtRoot"><div class="qt-grid"><div class="qt-form">' +
    '<section class="qt-card"><h3>Үнийн саналын төрөл</h3><div class="qt-kind" id="qtKind" role="radiogroup" aria-label="Үнийн саналын төрөл">' + kb(true, 'НӨАТ-тай', qtCo(true).legal) + kb(false, 'НӨАТ-гүй', qtCo(false).legal) + '</div>' +
      '<p class="qt-sub">НӨАТ-тай бол барааны үнэ = жагсаалтын үнэ + 10%, PDF-д НӨАТ-ыг задалж бичнэ. НӨАТ-гүй бол жагсаалтын үнээр. Компанийн нэр, регистр, данс сонголтоор солигдоно.</p></section>' +
    '<section class="qt-card"><div class="qt-ch"><h3>Харилцагч</h3>' + (Q.no ? '<span class="qt-no">' + esc(Q.no) + '</span>' : '<span class="qt-no muted">Дугаар хадгалахад өгөгдөнө</span>') + '</div>' +
      '<div class="qt-2">' + f('qtCust', 'Нэр / байгууллага *', 'cust', { ph: 'Жишээ: Хаан тур ХХК' }) + f('qtPhone', 'Утас', 'phone', { im: 'tel', ph: '99112233' }) + '</div>' +
      f('qtFor', 'Зориулалт — хаана, юунд', 'for', { ph: 'Жишээ: Бэсрэг наадам' }) +
      '<div class="qt-2">' + f('qtEmail', 'Имэйл', 'email', { type: 'email', ph: 'заавал биш' }) + f('qtReg', 'Регистр (байгууллага бол)', 'reg', { im: 'numeric', ph: 'заавал биш' }) + '</div>' +
      '<div class="qt-2"><label class="qt-f"><span>Огноо</span><input id="qtDate" type="date" value="' + esc(Q.date) + '" onchange="qtSetDate(this.value)"></label>' +
      '<label class="qt-f"><span>Хүчинтэй хугацаа</span><div class="qt-seg" id="qtDays">' + [7, 14, 30].map(function (n) { return '<button type="button" class="' + (days === n ? 'on' : '') + '" onclick="qtSetDays(' + n + ')">' + n + ' хоног</button>'; }).join('') + '</div></label></div>' +
      '<p class="qt-sub">Хүчинтэй: <b id="qtValidTxt">' + esc(Q.valid) + '</b> хүртэл</p></section>' +
    '<section class="qt-card"><div class="qt-ch"><h3>Бараа</h3><span class="qt-cnt" id="qtCnt">' + (Q.items.length ? Q.items.length + ' мөр' : '') + '</span></div>' +
      '<div class="qt-pick"><input id="qtQ" type="search" placeholder="Бараа хайх — нэрийн хэсгээ бичнэ үү" autocomplete="off" autocapitalize="off" spellcheck="false" role="combobox" aria-controls="qtSug" aria-autocomplete="list" aria-label="Бараа хайх" oninput="qtFind()" onfocus="qtFind()" onkeydown="qtKey(event)">' +
      '<div class="qt-sug" id="qtSug" role="listbox" aria-label="Бараа" style="display:none"></div></div>' +
      '<button type="button" class="qt-link" onclick="qtAddCustom()">＋ Жагсаалтад байхгүй мөр (хүргэлт, үйлчилгээ)</button>' +
      '<div id="qtItems">' + qtItemsHtml() + '</div><div class="qt-tot" id="qtTot">' + qtTotHtml() + '</div></section>' +
    '<section class="qt-card"><h3>Тэмдэглэл, нөхцөл</h3>' +
      '<label class="qt-f"><span>PDF-д харагдах тэмдэглэл</span><textarea id="qtNote" rows="3" placeholder="Жишээ: Төлбөр 100% урьдчилгаа. Хүргэлт Улаанбаатарт 1–2 хоногт, үнэгүй." oninput="qtSetF(\'note\',this.value)">' + esc(Q.note) + '</textarea></label>' +
      '<div class="qt-2"><label class="qt-f"><span>Бэлтгэсэн <small>(нэвтэрсэн нэрээр)</small></span><input id="qtBy" value="' + esc(Q.by || qtMe()) + '" readonly tabindex="-1" class="qt-ro"></label>' + f('qtByPh', 'Холбоо барих утас', 'byPhone', { im: 'tel', ph: 'Жишээ: 7700 1234' }) + '</div>' +
      (qtCanCfg() ? '<details class="qt-co"' + (co.sign ? '' : ' open') + '><summary>Компани, данс, захирал, гарын үсэг — PDF-ийн толгой, хөл</summary>' +
        '<p class="qt-sub">' + (qtSrv() ? 'Засаад «Тохиргоо хадгалах» дарахад бүх ажилтны үнийн саналд ийм болж гарна. Гарын үсгийн зураг зөвхөн нэвтэрсэн хүнд харагдана (нийтийн сайтад файл болж байршихгүй).' : 'Туршилтын горим — энэ төхөөрөмжид хадгалагдана.') + '</p>' +
        '<p class="qt-cot">НӨАТ-тай үнийн санал</p><div class="qt-2">' + cf('legal_vat', 'Компанийн нэр', 'Вайс бротерс ХХК') + cf('reg_vat', 'Регистр', '8330042') + '</div>' +
        '<label class="qt-f"><span>Төлбөр шилжүүлэх данс</span><textarea rows="2" placeholder="Жишээ: Хаан банк 5000 000 000 · Вайс бротерс ХХК" oninput="qtSetCo(\'bank_vat\',this.value)">' + esc(co.bank_vat) + '</textarea></label>' +
        '<p class="qt-cot">НӨАТ-гүй үнийн санал</p><div class="qt-2">' + cf('legal_novat', 'Компанийн нэр', 'Номаад Аутдор ХХК') + cf('reg_novat', 'Регистр', 'заавал биш') + '</div>' +
        '<label class="qt-f"><span>Төлбөр шилжүүлэх данс</span><textarea rows="2" placeholder="Жишээ: Хаан банк 5000 000 000 · Номаад Аутдор ХХК" oninput="qtSetCo(\'bank_novat\',this.value)">' + esc(co.bank_novat) + '</textarea></label>' +
        '<p class="qt-cot">Хоёуланд ижил</p>' +
        cf('addr', 'Хаяг', 'Хот, дүүрэг, гудамж, байр, тоот') + '<div class="qt-2">' + cf('phone', 'Утас', '+976 …') + cf('email', 'И-мэйл', 'заавал биш') + '</div>' +
        '<div class="qt-2">' + cf('web', 'Вэб', 'заавал биш') + '<div></div></div>' +
        '<div class="qt-2">' + cf('boss', 'Захирал', 'Б.Дэлгэрбат') + cf('bossT', 'Албан тушаал', 'Гүйцэтгэх захирал') + '</div>' +
        '<div class="qt-imgs">' + qtImgBox('sign', 'Захирлын гарын үсэг', co.sign, 'Цагаан цаасан дээрх гарын үсгийн зураг (PNG/JPG)') + qtImgBox('logo', 'Лого (заавал биш)', co.logo, 'Оруулахгүй бол «NOMAAD» бичгээр гарна') + '</div>' +
        (qtSrv() ? '<div class="qt-acts"><button type="button" class="qt-btn pri" onclick="qtCfgSave()"' + (QT_CFGD ? '' : ' disabled') + ' id="qtCfgBtn">Тохиргоо хадгалах</button></div>' : '') +
        '</details>' : '<p class="qt-sub qt-cfg-ro">Компанийн нэр, данс, захирлын гарын үсгийг удирдлага (эзэн) тохируулна' + (co.sign ? '' : ' — гарын үсэг хараахан ороогүй') + '.</p>') + '</section>' +
    '<p class="qt-err" id="qtMsg" role="alert"></p>' +
    '<div class="qt-acts"><button type="button" class="qt-btn pri" onclick="qtPrint()">' + qtI('pdf') + 'PDF хадгалах / хэвлэх</button><button type="button" class="qt-btn" onclick="qtSave()">Хадгалах</button><button type="button" class="qt-btn" onclick="qtNewAsk()">Шинэ санал</button></div>' +
    '<p class="qt-sub qt-how">«PDF хадгалах» дарахад хэвлэх цонх гарна → <b>Хэвлэгч / Destination</b>-оос <b>«Save as PDF» (PDF болгон хадгалах)</b> сонгоод хадгална → файлаа Messenger, имэйлээр илгээнэ. Утсан дээр хэвлэх цонхны <b>Хуваалцах</b> товчоор шууд илгээж болно.</p>' +
    '</div><div class="qt-prev"><div class="qt-prev-h"><span>Урьдчилан харах · A4</span><button type="button" class="qt-link" onclick="qtPrint()">PDF</button></div><div class="qt-fit" id="qtFit"><div class="qt-zoom" id="qtPaper">' + qtPaper(Q, qtCo(Q.vat)) + '</div></div></div></div>' +
    '<section class="qt-card qt-saved" id="qtSaved">' + qtSavedHtml() + '</section></div>';
}
function qtImgBox(k, lab, v, hint) {
  return '<div class="qt-img"><span>' + lab + '</span>' + (v ? '<div class="qt-img-v"><img src="' + esc(v) + '" alt=""><button type="button" class="qt-mini" onclick="qtImgDel(\'' + k + '\')">Арилгах</button></div>' : '') +
    '<label class="qt-btn qt-up">' + (v ? 'Солих' : 'Зураг оруулах') + '<input type="file" accept="image/png,image/jpeg,image/webp" onchange="qtImgPick(\'' + k + '\',this)"></label><small>' + hint + '</small></div>';
}
function qtImgPick(k, inp) {   // гарын үсэг / лого: 700px хүртэл жижигрүүлж PNG (тунгалаг дэвсгэр хадгална)
  var f = inp.files && inp.files[0]; if (!f) return;
  if (!/^image\//.test(f.type)) { toast('Зураг сонгоно уу'); return; }
  var r = new FileReader(); r.onload = function () { var im = new Image(); im.onload = function () {
    var w = Math.min(700, im.width), h = Math.round(im.height * w / im.width), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var g = cv.getContext('2d'); g.drawImage(im, 0, 0, w, h); if (k === 'sign') { var c2 = qtInk(cv); if (c2) cv = c2; }
    var d = cv.toDataURL('image/png');
    if (d.length > 900000) d = cv.toDataURL('image/jpeg', 0.85);
    if (!qtSetImg(k, d)) { toast('Зураг хэт том — жижиг зураг сонгоно уу'); return; }
    toast((k === 'sign' ? 'Гарын үсэг' : 'Лого') + (qtSrv() ? ' оруулагдлаа — «Тохиргоо хадгалах» дарна уу' : ' оруулагдлаа'));
  }; im.onerror = function () { toast('Зураг уншигдсангүй'); }; im.src = r.result; }; r.readAsDataURL(f);
}
function qtInk(cv) {   // гарын үсэг: цаасны (цагаан/саарал) дэвсгэрийг тунгалаг болгож, бэхний хэсгээр тайрна — утасны зураг ч цэвэр гарна
  try {
    var g = cv.getContext('2d'), W = cv.width, H = cv.height, D = g.getImageData(0, 0, W, H), p = D.data, L = [], i;
    for (i = 0; i < p.length; i += 16) L.push(0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]);
    L.sort(function (a, b) { return a - b; });
    var bg = L[Math.floor(L.length * 0.7)], thr = bg * 0.78, x0 = W, y0 = H, x1 = -1, y1 = -1;
    if (bg < 90) return null;   // бараан дэвсгэр — хөндөхгүй
    for (i = 0; i < p.length; i += 4) {
      var l = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2], a = l >= thr ? 0 : Math.min(255, Math.round((thr - l) / thr * 255 * 3));
      p[i + 3] = Math.min(p[i + 3], a);
      if (a > 40) { var px = (i / 4) % W, py = Math.floor(i / 4 / W); if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; }
    }
    if (x1 < 0) return null;
    g.putImageData(D, 0, 0);
    var m = 6; x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(W - 1, x1 + m); y1 = Math.min(H - 1, y1 + m);
    var o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(cv, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
    return o;
  } catch (e) { return null; }
}
function qtImgDel(k) { qtSetImg(k, ''); }
function qtSetImg(k, d) {
  if (qtSrv()) { QT_CFGD = QT_CFGD || JSON.parse(JSON.stringify(QT_CFG || {})); QT_CFGD[k] = d; }
  else { try { if (d) localStorage.setItem('nb_qt_' + k + '_' + qtBiz(), JSON.stringify(d)); else localStorage.removeItem('nb_qt_' + k + '_' + qtBiz()); } catch (e) { return false; } }
  qtRender(true); var c = document.querySelector('#qtRoot .qt-co'); if (c) c.open = true; return true;
}
function qtCfgSave() {
  if (!QT_CFGD) { toast('Өөрчлөлт алга'); return; }
  var b = $('qtCfgBtn'); if (b) b.disabled = true;
  qtApi('cfg', { cfg: QT_CFGD }, function (err, d) {
    if (b) b.disabled = false;
    if (err) { toast(err === 'role' ? 'Тохиргоог зөвхөн эзэн өөрчилнө' : err === 'img' || err === 'size' ? 'Зураг хэт том байна' : qtErr(err)); return; }
    QT_CFG = d.cfg; QT_CFGD = null; save('nb_qt_cfg_' + qtBiz(), QT_CFG); qtRender(true); toast('Тохиргоо хадгалагдлаа — бүх ажилтны үнийн саналд очно');
  });
}
function qtI(k) { return { pdf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h4"/></svg>' }[k] || ''; }
function qtItemsHtml() {
  var I = QT.items;
  if (!I.length) return '<p class="qt-sub qt-empty">Дээрх хайлтаар бараагаа олж товшино уу. Нэг бараа дахин товшвол тоо нэмэгдэнэ.</p>';
  return I.map(function (it, i) {
    var nm = it.x ? '<input class="qt-nm" value="' + esc(it.n) + '" placeholder="Мөрийн нэр (жишээ: Хүргэлт)" aria-label="Мөрийн нэр" oninput="qtSet(' + i + ',\'n\',this.value)">' : '<b>' + esc(it.n) + '</b>';
    var inp = function (k, lab, o) { return '<label class="qt-f"><span>' + lab + '</span><input type="number" inputmode="' + (k === 'd' ? 'decimal' : 'numeric') + '" min="0"' + (k === 'd' ? ' max="100"' : '') + ' value="' + (it[k] === '' || it[k] == null ? '' : esc(it[k])) + '" placeholder="' + (o || '0') + '" oninput="qtSet(' + i + ',\'' + k + '\',this.value)"></label>'; };
    return '<div class="qt-it"><div class="qt-it-h"><span class="qt-it-i">' + (i + 1) + '</span>' + nm + '<button type="button" class="qt-x" onclick="qtDelItem(' + i + ')" aria-label="' + esc(it.n || 'мөр') + ' хасах">✕</button></div>' +
      '<div class="qt-it-f">' + inp('q', 'Тоо' + (it.u ? ' (' + esc(it.u) + ')' : '')) + inp('p', 'Нэгж үнэ, ₮') + inp('d', 'Хөнгөлөлт, %') + '<div class="qt-it-s"><span>Дүн</span><b id="qtL' + i + '">' + qtM(qtLine(it)) + '</b></div></div></div>';
  }).join('');
}
function qtTotHtml() {
  var c = qtCalc(QT); if (!QT.items.length) return '';
  return (c.disc ? '<div><span>Хөнгөлөлт</span><b>−' + fmt(c.disc) + '</b></div>' : '') + (QT.vat ? '<div><span>Үүнээс НӨАТ (10%)</span><b>' + qtM(c.vat) + '</b></div>' : '') +
    '<div class="g"><span>Нийт дүн</span><b>' + qtM(c.total) + '</b></div>';
}
// ── Шинэчлэлт: маягтыг бүхэлд нь дахин зурахгүй (фокус алдагдахгүй) ──
function qtPrev() {
  if (QT) QT._dirty = true;
  var p = $('qtPaper'); if (p) p.innerHTML = qtPaper(QT, qtCo(QT.vat));
  var t = $('qtTot'); if (t) t.innerHTML = qtTotHtml();
  var n = $('qtCnt'); if (n) n.textContent = QT.items.length ? QT.items.length + ' мөр' : '';
  qtFit();
}
function qtFit() {   // A4 (794px)-ийг хайрцагт багтааж жижигрүүлнэ — утсан дээр ч бүтэн хуудас харагдана
  var w = $('qtFit'), p = $('qtPaper'); if (!w || !p) return;
  var z = Math.min(1, (w.clientWidth - 2) / QT_W); p.style.zoom = z > 0 ? z : 1;
}
function qtSetF(k, v) { QT[k] = typeof v === 'string' ? v.slice(0, k === 'note' ? 800 : 120) : v; if (k === 'byPhone') save('nb_qt_byph', v); if (k === 'vat') { var t = $('qtTot'); if (t) t.innerHTML = qtTotHtml(); } qtMsg(''); qtPrev(); }
function qtKind(v) {
  var prev = QT.vat; QT.vat = !!v; var el = $('qtKind');
  if (prev !== QT.vat) { var ch = 0; QT.items.forEach(function (it) { if (!it.x && it.lp && (it.p === '' || Number(it.p) === qtAutoP(it.lp, prev))) { it.p = qtAutoP(it.lp, QT.vat); ch++; } }); if (ch) { var ie = $('qtItems'); if (ie) ie.innerHTML = qtItemsHtml(); } }   // гараар засаагүй үнийг дагуулж солино
  if (el) [].forEach.call(el.querySelectorAll('button'), function (b, i) { var on = (i === 0) === QT.vat; b.className = on ? 'on' : ''; b.setAttribute('aria-checked', on); });
  if (QT.no && QT.no.indexOf(qtCo(QT.vat).ini + '/') !== 0) { QT.no = ''; var h = document.querySelector('#qtRoot .qt-no'); if (h) { h.textContent = 'Дугаар хадгалахад өгөгдөнө'; h.classList.add('muted'); } }   // компани солигдвол шинэ дугаар
  var t = $('qtTot'); if (t) t.innerHTML = qtTotHtml(); qtMsg(''); qtPrev();
}
function qtSetCo(k, v) {
  v = String(v).slice(0, 300);
  if (qtSrv()) { QT_CFGD = QT_CFGD || JSON.parse(JSON.stringify(QT_CFG || {})); QT_CFGD[k] = v; var b = $('qtCfgBtn'); if (b) b.disabled = false; }
  else { var key = 'nb_qt_co_' + qtBiz(), L = load(key, {}); L[k] = v; save(key, L); }
  qtPrev();
}
function qtSetDate(v) { if (!v) return; var d = Math.round((new Date(QT.valid) - new Date(QT.date)) / 864e5) || 14; QT.date = v; QT.valid = qtAddDays(v, d); qtValidSync(); }
function qtSetDays(n) { QT.valid = qtAddDays(QT.date, n); qtValidSync(); }
function qtValidSync() {
  var d = Math.round((new Date(QT.valid) - new Date(QT.date)) / 864e5), s = $('qtDays');
  if (s) [].forEach.call(s.querySelectorAll('button'), function (b) { b.className = parseInt(b.textContent, 10) === d ? 'on' : ''; });
  var t = $('qtValidTxt'); if (t) t.textContent = QT.valid; qtPrev();
}
function qtSet(i, k, v) {
  var it = QT.items[i]; if (!it) return;
  it[k] = k === 'n' ? String(v).slice(0, 120) : v === '' ? '' : Math.max(0, Number(v) || 0);
  var l = $('qtL' + i); if (l) l.textContent = qtM(qtLine(it)); qtMsg(''); qtPrev();
}
function qtItems() { var el = $('qtItems'); if (el) el.innerHTML = qtItemsHtml(); qtPrev(); }
function qtDelItem(i) { QT.items.splice(i, 1); qtItems(); }
function qtAddCustom() { QT.items.push({ n: '', u: '', q: 1, p: '', d: '', x: 1 }); qtItems(); var L = document.querySelectorAll('#qtItems .qt-nm'); if (L.length) L[L.length - 1].focus(); }
// ── Бараа хайх: нэрийн хэсгээр (том/жижиг үсэг хамаагүй), товшиж нэмнэ (staff.js bxFind/bxChoose загвар) ──
function qtNorm(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }
function qtFind() {
  var el = $('qtSug'), inp = $('qtQ'); if (!el || !inp) return;
  var q = qtNorm(inp.value), N = qtProds().filter(function (p) { return !q || qtNorm(p.name).indexOf(q) >= 0; }), S = N.slice(0, 40);
  el.innerHTML = S.map(function (p) { var has = QT.items.some(function (it) { return !it.x && it.n === p.name; });
    return '<button type="button" role="option" data-n="' + esc(p.name) + '" onclick="qtChoose(this.getAttribute(\'data-n\'))"><span>' + esc(p.name) + (has ? ' <small>· нэмсэн</small>' : '') + '</span><b>' + qtM(p.price) + '</b></button>'; }).join('') +
    (N.length > S.length ? '<p>Өөр ' + (N.length - S.length) + ' бараа бий — нэрээ үргэлжлүүлж бичнэ үү</p>' : '') +
    (!S.length ? '<p>' + (q ? '«' + esc(inp.value.trim()) + '» гэсэн бараа олдсонгүй — нэрийн өөр хэсгээр хайх, эсвэл «Жагсаалтад байхгүй мөр» нэмнэ үү' : 'Барааны жагсаалт хоосон байна') + '</p>' : '');
  el.style.display = '';
}
function qtSugHide() { var el = $('qtSug'); if (el) { el.style.display = 'none'; el.innerHTML = ''; } }
function qtKey(e) { if (e.key === 'Escape') { qtSugHide(); return; } if (e.key !== 'Enter') return; e.preventDefault(); var b = $('qtSug') && $('qtSug').querySelector('button'); if (b) b.click(); }
// Эзэн 12-01 (баталсан): жагсаалтын үнэ = НӨАТ-гүй (Номаад Аутдор) үнэ; Вайсын НӨАТ-тай үнэ = жагсаалтын үнэ + 10%
function qtAutoP(lp, vat) { return vat === true ? Math.round(lp * 1.1) : lp; }
function qtChoose(n) {
  var p = qtProds().filter(function (x) { return x.name === n; })[0]; if (!p) return;
  var it = QT.items.filter(function (x) { return !x.x && x.n === n; })[0];
  if (it) it.q = qtN(it.q) + 1; else QT.items.push({ n: p.name, u: p.unit || '', q: 1, lp: Number(p.price) || 0, p: qtAutoP(Number(p.price) || 0, QT.vat) || '', d: '' });
  var inp = $('qtQ'); if (inp) inp.value = ''; qtSugHide(); qtMsg(''); qtItems();
  toast(it ? '«' + n + '» — тоо ' + it.q + ' боллоо' : '«' + n + '» нэмэгдлээ');
}
document.addEventListener('click', function (e) { if (!e.target.closest || e.target.closest('.qt-pick')) return; qtSugHide(); });
window.addEventListener('resize', function () { if ($('qtFit')) qtFit(); });
// ── Хадгалах, нээх (энэ төхөөрөмжид) ──
function qtMsg(x) { var m = $('qtMsg'); if (m) m.textContent = x; }
function qtCheck() {
  if (QT.vat !== true && QT.vat !== false) { qtMsg('Эхлээд «НӨАТ-тай» эсвэл «НӨАТ-гүй» үнийн саналыг сонгоно уу'); var k = $('qtKind'); if (k && k.scrollIntoView) k.scrollIntoView({ block: 'center' }); return false; }
  if (!String(QT.cust).trim()) { qtMsg('Харилцагчийн нэрийг бичнэ үү'); var c = $('qtCust'); if (c) c.focus(); return false; }
  if (!QT.items.length) { qtMsg('Дор хаяж нэг бараа нэмнэ үү'); var q = $('qtQ'); if (q) q.focus(); return false; }
  for (var i = 0; i < QT.items.length; i++) { var it = QT.items[i];
    if (!String(it.n).trim()) { qtMsg((i + 1) + '-р мөрийн нэрийг бичнэ үү'); return false; }
    if (!(qtN(it.q) > 0)) { qtMsg('«' + it.n + '» — тоог бичнэ үү'); return false; }
    if (!(qtN(it.p) > 0)) { qtMsg('«' + it.n + '» — нэгж үнийг бичнэ үү'); return false; }
    if (qtN(it.d) > 100) { qtMsg('«' + it.n + '» — хөнгөлөлт 100%-аас их байж болохгүй'); return false; } }
  if (!(QT.valid >= QT.date)) { qtMsg('Хүчинтэй хугацаа огнооноос хойш байна'); return false; }
  return true;
}
// ── Сервер ──
var QT_LIST = null, QT_BUSY = false, QT_Q = '';
function qtSrv() { return typeof API_URL !== 'undefined' && !!API_URL; }
function qtCacheKey() { return 'nb_quotes_' + qtBiz(); }
function qtApi(op, extra, cb) {
  var b = qtAdm() ? { type: 'admin_quote', token: typeof token !== 'undefined' ? token : '', v: typeof JS_VER !== 'undefined' ? JS_VER : '', by: typeof ownerName !== 'undefined' ? ownerName : '', biz: qtBiz(), op: op }
                  : { type: 'quote', token: typeof session !== 'undefined' && session ? session.token : '', op: op };
  Object.keys(extra || {}).forEach(function (k) { b[k] = extra[k]; });
  fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(b) })
    .then(function (r) { return r.json(); }).then(function (d) { cb(d && d.status === 'ok' ? null : (d && d.error) || 'error', d); })
    .catch(function () { cb('network'); });
}
function qtErr(e) {
  return { network: 'Интернэт холболтоо шалгаад дахин дарна уу — үнийн санал хадгалагдаагүй', auth: 'Нэвтрэлт дууссан — дахин нэвтэрнэ үү', fields: 'Талбараа шалгана уу: харилцагч, бараа, тоо, үнэ, хугацаа',
    role: 'Өөр хүний үнийн саналыг засах эрхгүй — «Хуулах»-аар шинээр үүсгэнэ үү', cancelled: 'Энэ санал цуцлагдсан байна', reauth: 'Дахин баталгаажуулна уу', old: 'Хуудсаа шинэчилнэ үү (Ctrl+Shift+R)' }[e] || 'Хадгалж чадсангүй (' + e + ')';
}
function qtLoad() {   // жагсаалт: эхлээд кэш (офлайнд ч харагдана), дараа нь серверээс
  if (QT_LIST == null) QT_LIST = load(qtCacheKey(), []);
  if (QT_CFG == null && qtSrv()) QT_CFG = load('nb_qt_cfg_' + qtBiz(), null);
  if (!qtSrv()) return;
  qtApi('list', { cfgAt: (QT_CFG || {}).at || '' }, function (err, d) {
    if (err) { var el0 = $('qtSaved'); if (el0 && err !== 'auth') el0.setAttribute('data-off', '1'); return; }
    QT_LIST = d.items || []; save(qtCacheKey(), QT_LIST.slice(0, 100));
    if (d.cfg) { QT_CFG = d.cfg; save('nb_qt_cfg_' + qtBiz(), QT_CFG); if (!QT_CFGD) { qtRender(true); return; } }   // тохиргоо (гарын үсэг) шинэчлэгдсэн
    if (!d.cfgAt && QT_CFG && QT_CFG.at) { QT_CFG = null; save('nb_qt_cfg_' + qtBiz(), null); }
    qtSavedDraw();
  });
}
function qtSavedDraw() { var el = $('qtSaved'); if (el) el.innerHTML = qtSavedHtml(); }
function qtSavedHtml() {
  var L = QT_LIST || [], adm = qtAdm(), q = qtNorm(QT_Q);
  var F = q ? L.filter(function (s) { return qtNorm([s.no, s.cust, s['for'], s.by, s.phone].join(' ')).indexOf(q) >= 0; }) : L;
  return '<div class="qt-ch"><h3>' + (adm ? 'Бүх үнийн санал' : 'Миний үнийн санал') + '</h3><span class="qt-sub">' + (L.length ? L.length + ' санал' : '') + (qtSrv() ? '' : ' · туршилтын горим (энэ төхөөрөмжид)') + '</span></div>' +
    (L.length > 5 ? '<input class="qt-find" type="search" placeholder="Хайх: дугаар, харилцагч, зориулалт' + (adm ? ', ажилтан' : '') + '" value="' + esc(QT_Q) + '" oninput="QT_Q=this.value;qtSavedFilter()" aria-label="Үнийн санал хайх">' : '') +
    '<div id="qtSavedL">' + qtSavedRows(F) + '</div>';
}
function qtSavedFilter() { var el = $('qtSavedL'); if (!el) return; var q = qtNorm(QT_Q); el.innerHTML = qtSavedRows((QT_LIST || []).filter(function (s) { return !q || qtNorm([s.no, s.cust, s['for'], s.by, s.phone].join(' ')).indexOf(q) >= 0; })); }
function qtSavedRows(F) {
  if (!F.length) return '<p class="qt-sub">' + (QT_LIST && QT_LIST.length ? 'Хайлтад тохирох санал алга.' : 'Одоохондоо алга. «Хадгалах» эсвэл «PDF хадгалах» дарахад энд бүртгэгдэнэ' + (qtAdm() ? ' — ажилтнуудын бэлдсэн санал ч энд харагдана.' : '.')) + '</p>';
  return '<ul class="qt-list">' + F.map(function (s) {
    return '<li><button type="button" class="qt-li" onclick="qtOpen(\'' + esc(s.id) + '\')"><b>' + esc(s.no || '—') + ' · ' + esc(s.cust || '—') + (s['for'] ? ' · ' + esc(s['for']) : '') + '</b><small>' + (s.vat ? 'НӨАТ-тай' : 'НӨАТ-гүй') + ' · ' + esc(s.date) + ' · ' + (s.items || []).length + ' мөр' + (s.by ? ' · ' + esc(s.by) : '') + ' · хүчинтэй ' + esc(s.valid) + '</small></button>' +
      '<span class="qt-li-n">' + qtM(s.total != null ? s.total : qtCalc(s).total) + '</span><button type="button" class="qt-mini" onclick="qtCopy(\'' + esc(s.id) + '\')" title="Ижил бараатай шинэ санал">Хуулах</button><button type="button" class="qt-mini" onclick="qtDel(\'' + esc(s.id) + '\')" aria-label="' + esc(s.no) + ' цуцлах">Цуцлах</button></li>';
  }).join('') + '</ul>';
}
function qtPayload(Q) { return { id: Q.id, cust: Q.cust, phone: Q.phone, email: Q.email, reg: Q.reg, 'for': Q['for'], date: Q.date, valid: Q.valid, note: Q.note, byPhone: Q.byPhone, vat: Q.vat, items: Q.items }; }
function qtUpsert(o) { QT_LIST = (QT_LIST || []).filter(function (s) { return s.id !== o.id; }); QT_LIST.unshift(o); save(qtCacheKey(), QT_LIST.slice(0, 100)); }
function qtStore(cb) {   // серверт хадгална (дугаар, «Бэлтгэсэн» — серверээс); хэвлэхээс өмнө заавал
  var fin = function () { var h = document.querySelector('#qtRoot .qt-no'); if (h) { h.textContent = QT.no; h.classList.remove('muted'); } var b = $('qtBy'); if (b) b.value = QT.by; QT._dirty = false; qtUpsert(JSON.parse(JSON.stringify(QT))); qtPrev(); QT._dirty = false; qtSavedDraw(); cb(null); };
  if (!qtSrv()) { if (!QT.no) QT.no = qtNo(QT.date); QT.by = QT.by || qtMe(); QT.at = todayStr() + ' ' + new Date().toTimeString().slice(0, 5); QT.total = qtCalc(QT).total; fin(); return; }
  if (QT_BUSY) return; QT_BUSY = true; qtMsg('');
  var B = [].slice.call(document.querySelectorAll('#qtRoot .qt-acts button')); B.forEach(function (b) { b.disabled = true; });
  qtApi('save', { q: qtPayload(QT) }, function (err, d) {
    QT_BUSY = false; B.forEach(function (b) { b.disabled = false; });
    if (err) { qtMsg(qtErr(err)); cb(err); return; }
    QT.id = d.id; QT.no = d.no; QT.by = d.by; QT.at = d.at; QT.total = d.total; QT.biz = qtBiz(); fin();
  });
}
function qtSave() { if (!qtCheck()) return; qtStore(function (err) { if (!err) toast(QT.no + ' хадгалагдлаа' + (qtSrv() ? '' : ' (туршилт — энэ төхөөрөмжид)')); }); }
function qtFind1(id) { return (QT_LIST || []).filter(function (s) { return s.id === id; })[0]; }
function qtOpen(id) { var s = qtFind1(id); if (!s) return; QT = JSON.parse(JSON.stringify(s)); QT._dirty = false; qtRender(); var r = $('qtRoot'); if (r && r.scrollIntoView) r.scrollIntoView({ block: 'start' }); }
function qtCopy(id) {
  var s = qtFind1(id); if (!s) return; var t = todayStr(), keep = ['cust', 'phone', 'email', 'reg', 'for', 'note', 'vat', 'items'];
  QT = qtBlank(); keep.forEach(function (k) { if (s[k] != null) QT[k] = JSON.parse(JSON.stringify(s[k])); }); QT.valid = qtAddDays(t, Math.round((new Date(s.valid) - new Date(s.date)) / 864e5) || 14); QT._dirty = true;
  qtRender(); toast('Хуулбар үүслээ — харилцагчаа шалгаад хадгална уу');
}
function qtDel(id) {
  var go = function () {
    var ok = function () { QT_LIST = (QT_LIST || []).filter(function (s) { return s.id !== id; }); save(qtCacheKey(), QT_LIST.slice(0, 100)); if (QT && QT.id === id) QT = null; qtRender(); toast('Цуцлагдлаа'); };
    if (!qtSrv()) { ok(); return; }
    qtApi('cancel', { id: id }, function (err) { if (err) { toast(qtErr(err)); return; } ok(); });
  };
  if (typeof ptConfirm === 'function') ptConfirm('Энэ үнийн саналыг цуцлах уу? Жагсаалтаас хасагдана (бүртгэлд үлдэнэ).', go, { danger: true, ok: 'Цуцлах' }); else if (confirm('Цуцлах уу?')) go();
}
function qtNewAsk() {
  var dirty = QT && QT._dirty && (QT.cust || QT.items.length);
  if (!dirty) { qtNew(); return; }
  if (typeof ptConfirm === 'function') ptConfirm('Хадгалаагүй өөрчлөлт арилна. Шинэ санал эхлэх үү?', qtNew, { danger: true, ok: 'Шинэ санал' }); else if (confirm('Шинэ санал эхлэх үү?')) qtNew();
}
// ── PDF: зөвхөн A4 хуудсыг хэвлэнэ (хуудасны бусад хэсэг нуугдана). Файлын нэр = document.title ──
function qtPrint() {
  if (!qtCheck()) return;
  if (QT.no && !QT._dirty && QT.id && qtFind1(QT.id)) { qtPrintNow(); return; }   // өөрчлөгдөөгүй, хадгалсан — шууд
  qtStore(function (err) { if (!err) qtPrintNow(); });
}
function qtPrintNow() {
  var root = $('qtPrintRoot'); if (!root) { root = document.createElement('div'); root.id = 'qtPrintRoot'; document.body.appendChild(root); }
  root.innerHTML = qtPaper(QT, qtCo(QT.vat));
  var css = $('qtPageCss'); if (!css) { css = document.createElement('style'); css.id = 'qtPageCss'; document.head.appendChild(css); }
  css.textContent = '@page{size:A4 portrait;margin:0}@page :first{margin:0}';   // зөвхөн энэ хэвлэлтэд: ирмэг хүртэл ногоон зурвас, хөтчийн URL/огнооны мөргүй (бусад хэвлэлтэд нөлөөлөхгүй)
  var t0 = document.title; document.title = ('Үнийн санал ' + QT.no + ' ' + QT.cust).replace(/[\\/:*?"<>|]+/g, ' ').trim();
  document.body.classList.add('qt-printing');
  var done = function () { document.body.classList.remove('qt-printing'); document.title = t0; css.textContent = ''; window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  setTimeout(function () { try { window.print(); } catch (e) { done(); toast('Хэвлэх цонх нээгдсэнгүй'); } }, 60);
}
// ── Байршил: ажилтан (staff.js showView('quote')) → qtRender; удирдлага (nav.js) → qtView() ──
function qtRender(noLoad) {
  var el = $('quoteView'); if (!el) { if (qtAdm() && typeof render === 'function' && state.sub && state.sub.sales === 'quote') render(); return; }
  if (!qtOn(qtBiz())) { el.innerHTML = '<div class="card"><p class="muted">Үнийн санал энэ дэлгүүрт нээгдээгүй.</p></div>'; return; }
  el.innerHTML = qtHtml(); qtFit(); setTimeout(qtFit, 60); if (!noLoad) qtLoad();
}
function qtView() {   // удирдлага: render() HTML мөр буцаана
  if (QT && QT.biz && QT.biz !== qtBiz()) QT = null;
  if (!qtOn(qtBiz())) return '<div class="card"><p class="muted">Үнийн санал зөвхөн NOMAAD аяллын дэлгүүрт.</p></div>';
  if (qtView.biz !== qtBiz()) { QT_LIST = null; QT_CFG = null; QT_CFGD = null; qtView.biz = qtBiz(); qtView.at = 0; }
  var h = qtHtml(); QT.biz = qtBiz(); setTimeout(qtFit, 0); setTimeout(qtFit, 80);
  if (Date.now() - (qtView.at || 0) > 20000) { qtView.at = Date.now(); setTimeout(qtLoad, 0); }   // удирдлага: эхний удаа, дахин ороход 20 сек-ээс хуучин бол шинэчилнэ
  return '<div id="quoteAdm">' + h + '</div>';
}
