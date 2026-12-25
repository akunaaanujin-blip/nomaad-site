// ═══════════ Өдөр бүрийн автомат шалгалт + цэгцтэй нүүр (эзэн 2026-12-23) ═══════════
// Зөвхөн уншиж шалгана — өгөгдөлд юу ч бичихгүй. ХАМГИЙН СҮҮЛД ачаална (companiesView, render-ийг давхарлана).
var HEALTH_CO = ['travel', 'cozy'];

// Өгөгдөл ачаалагдаагүй үед шалгахгүй, ₮0 харуулахгүй
function healthReady() { return !API_URL || (records.length > 0 && journal.length > 0); }

// Компанийн банкны дансууд: сүүлийн үлдэгдэл, бүртгэлийн үлдэгдэл, тулгаагүй дүн
function healthBank(biz) {
  var accts = {}, out = { has: false, bank: 0, books: 0, newNet: 0, newN: 0, last: '' };
  (bankLines || []).forEach(function (l) {
    if (l.biz !== biz || l.status === 'Устгасан') return;
    var a = accts[l.acct] || (accts[l.acct] = { last: null });
    if (String(l.bal) !== '' && l.bal != null && (!a.last || l.date >= a.last.date)) a.last = l;
    if (l.status === 'Шинэ') { out.newN++; out.newNet += (Number(l.credit) || 0) - (Number(l.debit) || 0); }
  });
  var codes = {};
  Object.keys(accts).forEach(function (no) {
    var l = accts[no].last; if (!l) return;
    var acc = (bankAcctInfo(no) || {}).acc || '1101', d = String(l.date).slice(0, 10);
    out.has = true; out.bank += Number(l.bal) || 0;
    if (l.date > out.last) out.last = l.date;
    if (!codes[acc] || d > codes[acc]) codes[acc] = d;
  });
  if (out.has) {
    var E = buildJournal(biz, R());
    Object.keys(codes).forEach(function (acc) {
      E.forEach(function (e) { if (e.date > codes[acc]) return; if (e.dr === acc) out.books += e.amount; if (e.cr === acc) out.books -= e.amount; });
    });
  }
  // бүртгэл + тулгаагүй гүйлгээ = банк байх ёстой
  out.gap = out.has ? Math.round(out.books + out.newNet - out.bank) : 0;
  return out;
}

// [{ bad, title, sub, go }] — зөвхөн асуудалтай зүйл
function healthChecks(biz) {
  var out = [];
  var add = function (bad, big, title, why, btn, page) { out.push({ bad: bad, biz: biz, big: big, title: title, why: why, btn: btn, go: "healthGo('" + biz + "','" + page + "')" }); };
  var b = healthBank(biz);
  if (b.has && Math.abs(b.gap) >= 1000) add(true, mny(Math.abs(b.gap)), 'банктай зөрж байна',
    'Бүртгэл банкнаас ' + (b.gap > 0 ? 'их' : 'бага') + '. Гүйлгээ дутуу эсвэл илүү орсон.', 'Зөрүүг харах', 'finance/bank');
  if (b.newN) add(true, b.newN, 'гүйлгээ тулгаагүй', 'Сүүлийн гүйлгээ ' + String(b.last).slice(5, 10) + '. Цэвэр дүн ' + mny(b.newNet) + ' бүртгэлд ороогүй.', 'Тулгах', 'finance/bank');

  var live = {}; (journal || []).forEach(function (j) { if (j.status !== 'Устгасан') live[j.id] = 1; });
  var half = 0, prov = 0, old = todayStr(new Date(Date.now() - 2 * 864e5));
  (bankLines || []).forEach(function (l) {
    if (l.biz !== biz || l.status === 'Устгасан') return;
    if (l.status === 'Шинэ' && bankLineJ(l).some(function (id) { return live[id]; })) half++;
    if (bankProv(l) && String(l.date).slice(0, 10) < old) prov++;
  });
  if (half) add(true, half, 'тулгалт хагас хадгалагдсан', 'Мөнгө бүртгэгдсэн ч банкны мөр «Шинэ» хэвээр.', 'Шалгах', 'finance/bank');
  if (prov) add(false, prov, 'гүйлгээ баталгаажаагүй', 'Мессежээр орсон, хуулгаар шалгаагүй.', 'Хуулга оруулах', 'finance/bank');

  // «Мөнгө орсон» гэсэн ч мөнгөний бичилтгүй захиалга
  var paid = {}; (journal || []).forEach(function (j) {
    if (j.status === 'Устгасан' || !/^(1201|3802|5101)$/.test(j.cr)) return;
    (String(j.desc).match(/#O\d+/g) || []).forEach(function (t) { paid[t.slice(1)] = 1; });
  });
  var noPay = (window.adminOrders || []).filter(function (o) { return o.biz === biz && !/^(Цуцалсан|Буцаасан)$/.test(o.status) && (o.paid === 'Орсон' || o.confirmed) && !paid[o.id]; });
  if (noPay.length) add(true, noPay.length, 'захиалгын мөнгө нотлогдоогүй', noPay.slice(0, 3).map(function (o) { return o.phone; }).join(', ') + ': «орсон» гэсэн ч гүйлгээ холбогдоогүй.', 'Захиалгыг нээх', 'sales/orders');

  var st = (stockData || {})[biz] || {}, noCost = Object.keys(st).filter(function (n) { var x = st[n]; return (Number(x.shop) || 0) + (Number(x.wh) || 0) > 0 && !(Number(x.cost) > 0); });
  if (noCost.length) add(false, noCost.length, 'барааны өртөг алга', noCost.slice(0, 2).join(', ') + ' …: ашиг бодит бус гарч байна.', 'Өртөг оруулах', 'products/stock');
  return out;
}
function healthGo(biz, page) { state.module = 'home'; go('company', biz); navGo(page); }

var HL_NAME = { travel: 'NOMAAD аяллын дэлгүүр', cozy: 'Cozy Home' };
function hlName(k) { return HL_NAME[k] || BUSINESSES[k].name; }
// Өмнөх сар: n=0 энэ сар. { from, to, label }
function hlMonth(n) {
  var d = new Date(todayStr().slice(0, 8) + '01T00:00:00'); d.setMonth(d.getMonth() - n);
  var end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
  return { from: todayStr(d), to: n ? todayStr(end) : todayStr(), days: end.getDate(), label: (d.getMonth() + 1) + '-р сар' };
}
function hlBars(vals, labels) {
  var mx = Math.max.apply(null, vals.concat(1));
  return '<div class="hl-bars">' + vals.map(function (v, i) {
    return '<div><span>' + (v ? (v / 1e6).toFixed(1) + ' сая' : '0') + '</span><i style="height:' + Math.max(4, Math.round(Math.max(0, v) / mx * 92)) + 'px"></i><small>' + labels[i] + '</small></div>';
  }).join('') + '</div>';
}

function healthCard(k) {
  var E = buildJournal(k, R()), M = [hlMonth(2), hlMonth(1), hlMonth(0)], P = M.map(function (m) { return plData(E, m.from, m.to); });
  var now = P[2], day = Number(todayStr().slice(8)), prevTo = M[1].from.slice(0, 8) + ('0' + Math.min(day, M[1].days)).slice(-2);
  var prev = plData(E, M[1].from, prevTo), b = healthBank(k), chip = '';
  if (prev.net > 0) {
    var r = now.net / prev.net, txt = r >= 2 ? r.toFixed(1) + ' дахин их' : Math.abs(Math.round((r - 1) * 100)) + '% ' + (r >= 1 ? 'их' : 'бага');
    chip = '<span class="hl-chip">' + (r >= 1 ? '▲ ' : '▼ ') + M[1].label + 'ын мөн үеэс ' + txt + '</span>';
  }
  var days = []; for (var i = 1; i <= day; i++) { var d = M[2].from.slice(0, 8) + ('0' + i).slice(-2); days.push({ d: d.slice(5), v: plData(E, d, d).net }); }
  var mx = Math.max.apply(null, days.map(function (x) { return x.v; }).concat(1));
  return '<section class="hl-co" data-co="' + k + '"><button type="button" class="hl-top" onclick="state.module=\'home\';go(\'company\',\'' + k + '\')">' +
    '<b>' + esc(hlName(k)) + ' →</b><small>' + M[2].label + 'ын 1–' + day + '</small><strong>' + mny(now.net) + '</strong><small>борлуулалт</small>' + chip + '</button>' +
    '<div class="hl-body"><div class="hl-kp">' +
    '<div class="' + (now.profit < 0 ? 'neg' : 'pos') + '"><small>' + (now.profit < 0 ? 'Алдагдал' : 'Ашиг') + (now.provisional ? ' (урьдчилсан)' : '') + '</small><b>' + mny(now.profit) + '</b><small>өмнө нь ' + mny(prev.profit) + '</small></div>' +
    '<div><small>Өртөг, зардал</small><b>' + mny(now.net - now.profit) + '</b></div>' +
    '<div><small>Банкинд' + (b.last ? ' · ' + String(b.last).slice(5, 10) : '') + '</small><b>' + (b.has ? mny(b.bank) : '—') + '</b></div></div>' +
    '<h3>Сараар</h3>' + hlBars(P.map(function (p) { return p.net; }), [M[0].label, M[1].label, M[2].label + ' (' + day + ' хоног)']) +
    '<div class="hl-days">' + days.map(function (x) { return '<i title="' + x.d + ': ' + mny(x.v) + '" style="height:' + Math.max(3, Math.round(Math.max(0, x.v) / mx * 44)) + 'px"></i>'; }).join('') + '</div>' +
    '<div class="hl-dl"><span>' + M[2].from.slice(5) + '</span><span>Өдөр бүрийн борлуулалт</span><span>' + todayStr().slice(5) + '</span></div></div></section>';
}

function healthErrors(rows) {
  if (!rows.length) return '<div class="hl-ok">Шалгалтаар алдаа, зөрүү илрээгүй.</div>';
  return '<div class="hl-errs">' + rows.map(function (r) {
    return '<article class="' + (r.bad ? 'bad' : 'wait') + '"><em>' + esc(hlName(r.biz)) + '</em><strong>' + r.big + '</strong><h4>' + esc(r.title) + '</h4><p>' + esc(r.why) + '</p><button onclick="' + r.go + '">' + r.btn + '</button></article>';
  }).join('') + '</div>';
}

function healthHome() {
  if (!healthReady()) return '<div class="hl"><div class="hl-ok">Өгөгдөл ачаалж байна…</div></div>';
  var cos = HEALTH_CO.filter(function (k) { return KEYS.indexOf(k) >= 0; }), rows = [];
  cos.forEach(function (k) { rows = rows.concat(healthChecks(k)); });
  rows.sort(function (a, b) { return (b.bad ? 1 : 0) - (a.bad ? 1 : 0); });
  var rem = remAlerts() + taxAlerts() + archiveAlerts(), n = (rem.match(/class="alert/g) || []).length;
  var others = KEYS.filter(function (k) { return cos.indexOf(k) < 0; });
  var d = new Date(), wd = ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба'][d.getDay()];
  return '<div class="hl"><h1>Сайн байна уу</h1><div class="hl-sub">' + d.getFullYear() + ' оны ' + (d.getMonth() + 1) + '-р сарын ' + d.getDate() + ', ' + wd + '</div>' +
    '<div class="hl-cos">' + cos.map(healthCard).join('') + '</div>' +
    '<h2>Алдаа, зөрүү' + (rows.length ? ' · ' + rows.length : '') + '</h2>' + healthErrors(rows) +
    (n ? '<details class="hl-rem"><summary>Сануулга, зээлийн төлбөр: ' + n + '</summary>' + rem + '</details>' : '') +
    '<div class="hl-more">' + others.map(function (k) { return '<button onclick="state.module=\'home\';go(\'company\',\'' + k + '\')">' + esc(BUSINESSES[k].name) + '</button>'; }).join('') +
    '<button onclick="openMgmt()">Удирдлагын санхүү</button></div></div>';
}

var _hlCompanies = companiesView;
companiesView = function () { return state.view === 'companies' && isOwner() ? healthHome() : _hlCompanies(); };

// Компани бүр өөрийн өнгөтэй (аяллын дэлгүүр ногоон, Cozy хөх)
var _hlRender = render;
// Ажилтны «Мөнгө ороогүй» жагсаалт: өмнө нь зөвхөн нүүр нээхэд шинэчлэгддэг байсан — одоо тулгалт г.м. ямар ч өөрчлөлтийн дараа (mgPublish өөрөө давхардлаас хамгаална)
var _hlMgT = null;
function hlMgSync() {
  clearTimeout(_hlMgT);
  _hlMgT = setTimeout(function () {
    var B = state.view === 'company' && BUSINESSES[state.biz];
    if (B && B.orders && typeof mgAdmList === 'function' && typeof mgPublish === 'function') try { mgPublish(state.biz, mgAdmList(state.biz)); } catch (e) {}
  }, 3000);
}
render = function () {
  _hlRender();
  hlMgSync();
  var co = (state.view === 'company' && state.biz) || '';
  if (co) document.body.setAttribute('data-co', co); else document.body.removeAttribute('data-co');
  document.body.classList.toggle('hl-warm', isOwner());
  if (isOwner()) ptThemeApply('light');   // дулаан загвар зөвхөн цайвар горимд уншигдана (эзэн 2026-12-23)
  // Компанийн дотор хажуугийн цэсний дээд талд компаниудын нэр (эзэн 2026-12-23)
  var side = document.getElementById('subnav');
  var at = side && (side.querySelector('nav') || side.firstElementChild);
  if (at && co && isOwner()) at.insertAdjacentHTML('beforebegin', '<div class="hl-sw">' + HEALTH_CO.concat(['mgmt']).filter(function (k) { return k === 'mgmt' || KEYS.indexOf(k) >= 0; }).map(function (k) {
    return '<button type="button" data-co="' + k + '" class="' + (k === co ? 'cur' : '') + '" onclick="' + (k === 'mgmt' ? 'openMgmt()' : "state.module='home';go('company','" + k + "')") + '">' + (k === 'mgmt' ? 'Хувийн санхүү' : esc(hlName(k))) + '</button>';
  }).join('') + '</div>');
};
