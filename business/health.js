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
  var out = [], name = BUSINESSES[biz].name, open = function (page) { return "healthGo('" + biz + "','" + page + "')"; };
  var add = function (bad, title, sub, page) { out.push({ bad: bad, biz: biz, title: name + ': ' + title, sub: sub, go: open(page) }); };
  var b = healthBank(biz);
  if (b.has && Math.abs(b.gap) >= 1000) add(true, 'бүртгэл банктай ' + mny(Math.abs(b.gap)) + ' зөрж байна',
    'Бүртгэл банкнаас ' + (b.gap > 0 ? 'их' : 'бага') + ' · гүйлгээ дутуу эсвэл илүү орсон · хуулга оруулж шалгана', 'finance/bank');
  if (b.newN) add(true, b.newN + ' гүйлгээ тулгаагүй', 'сүүлийн гүйлгээ ' + String(b.last).slice(0, 10), 'finance/bank');

  var live = {}; (journal || []).forEach(function (j) { if (j.status !== 'Устгасан') live[j.id] = 1; });
  var half = 0, prov = 0, old = todayStr(new Date(Date.now() - 2 * 864e5));
  (bankLines || []).forEach(function (l) {
    if (l.biz !== biz || l.status === 'Устгасан') return;
    if (l.status === 'Шинэ' && bankLineJ(l).some(function (id) { return live[id]; })) half++;
    if (bankProv(l) && String(l.date).slice(0, 10) < old) prov++;
  });
  if (half) add(true, half + ' тулгалт хагас хадгалагдсан', 'мөнгө бүртгэгдсэн ч банкны мөр «Шинэ» хэвээр', 'finance/bank');
  if (prov) add(false, prov + ' гүйлгээ хуулгаар баталгаажаагүй', 'мессежээр орсон мөр дутуу, давхар байж болно', 'finance/bank');

  // «Мөнгө орсон» гэсэн ч мөнгөний бичилтгүй захиалга
  var paid = {}; (journal || []).forEach(function (j) {
    if (j.status === 'Устгасан' || !/^(1201|3802|5101)$/.test(j.cr)) return;
    (String(j.desc).match(/#O\d+/g) || []).forEach(function (t) { paid[t.slice(1)] = 1; });
  });
  var noPay = (window.adminOrders || []).filter(function (o) { return o.biz === biz && !/^(Цуцалсан|Буцаасан)$/.test(o.status) && (o.paid === 'Орсон' || o.confirmed) && !paid[o.id]; });
  if (noPay.length) add(true, noPay.length + ' захиалга «мөнгө орсон» ч гүйлгээ холбогдоогүй',
    noPay.slice(0, 3).map(function (o) { return o.phone; }).join(', ') + (noPay.length > 3 ? ' …' : ''), 'sales/orders');

  var st = (stockData || {})[biz] || {}, noCost = Object.keys(st).filter(function (n) { var x = st[n]; return (Number(x.shop) || 0) + (Number(x.wh) || 0) > 0 && !(Number(x.cost) > 0); });
  if (noCost.length) add(false, noCost.length + ' барааны өртөг алга', noCost.slice(0, 3).join(', ') + (noCost.length > 3 ? ' …' : ''), 'products/stock');
  return out;
}
function healthGo(biz, page) { state.module = 'home'; go('company', biz); navGo(page); }

function healthList(rows) {
  if (!rows.length) return '<div class="hl-ok">Шалгалтаар асуудал илрээгүй.</div>';
  return '<ul class="hl-list">' + rows.map(function (r) {
    return '<li><i class="' + (r.bad ? 'bad' : 'wait') + '"></i><div><b>' + esc(r.title) + '</b><small>' + esc(r.sub) + '</small></div><button onclick="' + r.go + '">Харах</button></li>';
  }).join('') + '</ul>';
}

function healthCard(k, rows) {
  var t = todayStr(), m = t.slice(0, 8) + '01', pm = plData(buildJournal(k, R()), m, t), b = healthBank(k);
  var bad = rows.filter(function (r) { return r.biz === k && r.bad; }).length;
  return '<button type="button" class="hl-co" data-co="' + k + '" onclick="state.module=\'home\';go(\'company\',\'' + k + '\')">' +
    '<span class="hl-h"><i></i><b>' + esc(BUSINESSES[k].name) + '</b><em class="' + (bad ? 'bad' : '') + '">' + (bad ? bad + ' асуудал' : 'Хэвийн') + '</em></span>' +
    '<span class="hl-big">' + (b.has ? mny(b.bank) : '—') + '<small>банкинд байгаа мөнгө' + (b.last ? ' · ' + String(b.last).slice(5, 10) : '') + '</small></span>' +
    '<span class="hl-two"><span><small>Энэ сарын цэвэр борлуулалт</small>' + mny(pm.net) + '</span><span><small>Ашиг' + (pm.provisional ? ' (урьдчилсан)' : '') + '</small>' + mny(pm.profit) + '</span></span></button>';
}

function healthHome() {
  if (!healthReady()) return '<div class="hl"><div class="hl-ok">Өгөгдөл ачаалж байна…</div></div>';
  var cos = HEALTH_CO.filter(function (k) { return KEYS.indexOf(k) >= 0; }), rows = [];
  cos.forEach(function (k) { rows = rows.concat(healthChecks(k)); });
  rows.sort(function (a, b) { return (b.bad ? 1 : 0) - (a.bad ? 1 : 0); });
  var rem = remAlerts() + taxAlerts() + archiveAlerts(), n = (rem.match(/class="alert/g) || []).length;
  var others = KEYS.filter(function (k) { return cos.indexOf(k) < 0; });
  return '<div class="hl"><h2>Анхаарах зүйл</h2>' + healthList(rows) +
    '<h2>Компаниуд</h2><div class="hl-cos">' + cos.map(function (k) { return healthCard(k, rows); }).join('') + '</div>' +
    (n ? '<details class="hl-rem"><summary>Сануулга, зээлийн төлбөр: ' + n + '</summary>' + rem + '</details>' : '') +
    '<div class="hl-more">' + others.map(function (k) { return '<button onclick="state.module=\'home\';go(\'company\',\'' + k + '\')">' + esc(BUSINESSES[k].name) + '</button>'; }).join('') +
    '<button onclick="openMgmt()">Удирдлагын санхүү</button></div></div>';
}

var _hlCompanies = companiesView;
companiesView = function () { return state.view === 'companies' && isOwner() ? healthHome() : _hlCompanies(); };

// Компани бүр өөрийн өнгөтэй (аяллын дэлгүүр ногоон, Cozy хөх)
var _hlRender = render;
render = function () {
  _hlRender();
  var co = (state.view === 'company' && state.biz) || '';
  if (co) document.body.setAttribute('data-co', co); else document.body.removeAttribute('data-co');
};
