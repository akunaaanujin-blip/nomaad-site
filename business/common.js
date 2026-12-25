// ── Нийтлэг туслах функцүүд (ажилтан + удирдагч) ──

// Захиалгын хүргэлтийн төлбөр — борлуулалтын тусдаа мөр (орлого), бараа биш тул үлдэгдэл/өртөгт орохгүй
var FEE_ITEM = 'Хүргэлтийн төлбөр', FEE_DEFAULT = 7000;
// Захиалгын төлвийн нэр: буухиад өгөөгүй (өөрсдөө / бусад хүргэлтээр) гаргасныг «Буухиад өгсөн» гэж харуулахгүй
function ordStLabel(o) { return o && o.status === 'Буухиад өгсөн' && o.ebCode === 'бусад' ? 'Бусад хүргэлтэд' : (o && o.status) || ''; }
function isFee(name) { return String(name || '').replace(/ \(буцаалт\)$/, '') === FEE_ITEM; }
// Баримтын тусгай мөрүүд: хөнгөлөлт (хасах дүн) ба төлбөр хуваалт (нэг хэлбэрээс нөгөө рүү) — бараа биш, тайлангийн «бараа»-нд орохгүй
var DISC_ITEM = 'Хөнгөлөлт', SPLIT_ITEM = 'Төлбөр хуваалт';
function baseItem(name) { return String(name || '').replace(/ \(буцаалт\)$/, ''); }
function isAdj(name) { var b = baseItem(name); return b === DISC_ITEM || b === SPLIT_ITEM; }
// Үйлчилгээ (Барааны бүртгэлд ангилал «Үйлчилгээ»), хүргэлтийн төлбөр, хөнгөлөлт — бараа биш: үлдэгдэл, тооллого, хөдөлгөөн, өртөгт орохгүй
var _svc = null, _svcN = -1;
function isService(name) {
  var n = 0, B = typeof BUSINESSES !== 'undefined' ? BUSINESSES : {}; Object.keys(B).forEach(function (k) { n += (B[k].products || []).length; });
  if (_svcN !== n) { _svc = {}; _svcN = n; Object.keys(B).forEach(function (k) { (B[k].products || []).forEach(function (p) { if (/^үйлчилгээ$/i.test(String(p.cat || '').trim())) _svc[p.name] = 1; }); }); }
  return !!_svc[baseItem(name)];
}
function isNonGoods(name) { return isFee(name) || isAdj(name) || isService(name); }   // үлдэгдэл, өртөгт орохгүй
// Баримтын түлхүүр: bill → ДДТД → мөрийн ID
function billKey(x) { return x.bill || (String(x.note || '').match(/ДДТД (\d+)/) || [])[1] || x.id; }
// Цуцалсан (буухиад өгөхөөс өмнө) ба Буцаасан (хүргэлтээс буцсан) — аль аль нь идэвхгүй захиалга
function ordDead(o) { return o.status === 'Цуцалсан' || o.status === 'Буцаасан'; }
// Буухиа цуцалсан/буцаасан (сервер тэмдэглэлд «буухиа цуцалсан YYYY-MM-DD: шалтгаан») → { date, why } эсвэл null
function ordEbCancel(o) {
  if (!o || !ordDead(o)) return null;
  var m = String(o.note || '').match(/буухиа (цуцалсан|буцаасан) (\d{4}-\d{2}-\d{2})(?:: ([^(·]*))?/);
  return m ? { date: m[2], kind: m[1], why: (m[3] || '').trim() } : null;
}

// Ажилтны «Бизнес»: 'cozy' · 'cozy,meat' (нэг эрхээр хэд хэдэн дэлгүүрт) · 'all' (бүх дэлгүүр)
var STAFF_BIZ = ['meat', 'cozy', 'travel'];
function staffBizes(b) { b = String(b || '').trim(); return b === 'all' ? STAFF_BIZ.slice() : b.split(',').map(function (x) { return x.trim(); }).filter(function (x) { return STAFF_BIZ.indexOf(x) >= 0; }); }
function staffIn(s, b) { return staffBizes(s.biz).indexOf(b) >= 0; }

function fmt(n) {
  n = Math.round(Number(n) || 0);
  return (n < 0 ? '−₮' + (-n).toLocaleString('en-US') : '₮' + n.toLocaleString('en-US'));   // сөрөг: «−₮12,000»
}
function pad(n) { return (n < 10 ? '0' : '') + n; }
function todayStr(d) {
  d = d || new Date();
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}
function timeStr(d) {
  d = d || new Date();
  return pad(d.getHours()) + ':' + pad(d.getMinutes());
}
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function $(id) { return document.getElementById(id); }

function load(key, def) {
  try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch (e) { return def; }
}
function save(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
}

var toastTimer;
function toast(msg) {
  var t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
}

// Apps Script-ээс унших: эхлээд fetch (CORS), бүтэлгүйтвэл JSONP-оор дахин оролдоно.
// (Зарим компьютерт реклам хаагч / хамгаалалт JSONP <script>-ийг хаадаг)
function jsonp(params, cb) {
  var q = Object.keys(params).map(function (k) {
    return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]);
  }).join('&');
  var done = false;
  var finish = function (err, data) { if (!done) { done = true; cb(err, data); } };
  var ctrl = window.AbortController ? new AbortController() : null;
  var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);
  fetch(API_URL + '?' + q, { signal: ctrl ? ctrl.signal : undefined })
    .then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); return res.json(); })
    .then(function (data) { clearTimeout(timer); finish(null, data); })
    .catch(function () { clearTimeout(timer); jsonpScript(q, finish); });
}
// ТТД / регистр → байгууллагын нэр (сервер ebarimt.mn-ээс лавлана). cb(err, { found, tin, name, vatPayer })
// ebarimt.mn нь Google-ийн серверийг хаадаг, хөтчөөс шууд дуудахыг CORS хаадаг — тиймээс одоохондоо гараар шалгах холбоос гаргана
var TIN_REMOTE = false;
function tinLookup(q, cb) {
  q = String(q || '').trim().replace(/\s/g, '');
  if (!TIN_REMOTE) { cb('blocked'); return; }
  if (!API_URL) { cb('demo'); return; }
  jsonp({ action: 'tin', q: q }, function (err, d) {
    if (err || !d) { cb('network'); return; }
    if (d.status !== 'ok') { cb(d.error || 'error'); return; }
    if (d.found === undefined) { cb('notready'); return; }   // сервер хараахан шинэчлэгдээгүй
    cb(null, d);
  });
}
// ebarimt.mn-ийн албан лавлагааг шинэ таб-д нээнэ (нэр, НӨАТ төлөгч эсэх; регистрээс ТТД)
function tinLinks(q) {
  q = String(q || '').replace(/\D/g, '');
  var name = /^\d{7}$/.test(q) ? 'https://info.ebarimt.mn/rest/merchant/info?regno=' + q : 'https://api.ebarimt.mn/api/info/check/getInfo?tin=' + q;
  return '<a href="' + name + '" target="_blank" rel="noopener">Нэрийг ebarimt.mn-ээс шалгах ↗</a>' +
    (/^\d{7}$/.test(q) ? ' · <a href="https://api.ebarimt.mn/api/info/check/getTinInfo?regNo=' + q + '" target="_blank" rel="noopener">ТТД-г олох ↗</a>' : '');
}
function tinErrText(err) {
  return err === 'demo' ? 'Туршилтын горимд шалгахгүй' : err === 'perm' ? 'Удирдлага ТТД шалгах зөвшөөрлийг (Apps Script) хараахан өгөөгүй байна' :
    err === 'format' ? 'Регистр 7 оронтой эсвэл ТТД 11–12 оронтой' : err === 'notready' ? 'ТТД шалгах үйлчилгээ хараахан идэвхжээгүй' : 'Шалгаж чадсангүй — интернэтээ шалгана уу';
}
// POST (нэвтрэх код зэрэг нууц мэдээлэл URL-д гарахгүй)
function postJSON(body, cb) {
  fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body) })
    .then(function (r) { return r.json(); }).then(function (d) { cb(null, d); }).catch(function (e) { cb(e || new Error('network')); });
}
function jsonpScript(q, cb) {
  var name = 'cb_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
  var s = document.createElement('script');
  var done = false;
  window[name] = function (data) { done = true; cb(null, data); cleanup(); };
  function cleanup() { delete window[name]; s.remove(); }
  s.onerror = function () { if (!done) { cb(new Error('network')); cleanup(); } };
  s.src = API_URL + '?' + q + '&callback=' + name;
  document.body.appendChild(s);
  setTimeout(function () { if (!done) { cb(new Error('timeout')); cleanup(); } }, 20000);
}

// ── Хурд: том сангуудыг хуудас нээгдсэний дараа ард нь ачаална; файлуудыг төхөөрөмжид хадгална (service worker) ──
var XLSX_SRC = 'lib/xlsx-0.20.3.full.min.js';   // Phase 1A (M-3): хуучин хувилбарын эмзэг байдал засагдсан 0.20.3, өөрийн хостонд
var LIB_SRI = { 'lib/xlsx-0.20.3.full.min.js': 'sha384-EnyY0/GSHQGSxSgMwaIPzSESbqoOLSexfnSMN2AP+39Ckmn92stwABZynq1JyzdT',
  'https://cdn.jsdelivr.net/npm/@mmote/niimbluelib@0.47.0/dist/umd/niimbluelib.min.js': 'sha384-T79lasRhcgGO8HZZPdNYDunbbjtXm7znPradIUjDs6L6harJkLJp19B9AaK/Rg/P' };   // Phase 1: шошгоны принтерийн сан SRI-тэй
function loadLib(src, cb) {
  if (loadLib.done[src]) { cb && cb(); return; }
  (loadLib.wait[src] = loadLib.wait[src] || []).push(cb || function () {});
  if (loadLib.wait[src].length > 1) return;
  var s = document.createElement('script'); s.src = src; s.async = true; if (LIB_SRI[src]) { s.integrity = LIB_SRI[src]; s.crossOrigin = 'anonymous'; }
  s.onload = function () { loadLib.done[src] = 1; loadLib.wait[src].forEach(function (f) { f(); }); loadLib.wait[src] = []; };
  s.onerror = function () { loadLib.wait[src] = []; };
  document.head.appendChild(s);
}
loadLib.done = {}; loadLib.wait = {};
function ensureXlsx(cb) { if (window.XLSX) cb(); else loadLib(XLSX_SRC, cb); }
(function () {
  var needX = /(admin|cozy)\.html$/.test(location.pathname);
  window.addEventListener('load', function () {
    if (needX) (window.requestIdleCallback || function (f) { setTimeout(f, 800); })(function () { loadLib(XLSX_SRC); });
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {});
  });
})();

// Хайлт, бичих талбарт хөтчийн хуучин бичсэн үгийн жагсаалт гаргахгүй (нууц үг, нэвтрэх талбараас бусад)
document.addEventListener('focusin', function (e) {
  var t = e.target;
  if (t && t.tagName === 'INPUT' && !t.hasAttribute('autocomplete') && !/password|email|tel/.test(t.type) && !/user|login|name/i.test(t.id || '')) t.setAttribute('autocomplete', 'off');
}, true);

// ═══ Буухиа (ebuuhia) — хүргэлтийн жагсаалт: ажилтны «Хүргэлт», удирдлагын «Буухиа» хуудас хоёулаа ашиглана ═══
// list — серверийн ebNorm хэлбэр. ebF — шүүлтүүр (төлөв, хайлт, нээсэн мөр). Дахин зурахдаа window.ebRedraw()-г дуудна.
// Захиалга, Хүргэлт хоёр хуудсанд нэг нэр томьёо: Шинэ → Буухиад өгсөн → Жолоочид → Хүргэгдсэн / Цуцалсан / Буцаасан
var EB_UNI = { 1: 'Буухиад өгсөн', 2: 'Буухиад өгсөн', 3: 'Жолоочид', 5: 'Жолоочид', 10: 'Хүргэгдсэн', 11: 'Цуцалсан', 12: 'Буцаасан' };
var EB_TABS = [['all', 'Бүгд'], ['sent', 'Буухиад өгсөн'], ['drv', 'Жолоочид'], ['other', 'Бусад хүргэлтээр гарсан'], [10, 'Хүргэгдсэн'], ['mg', 'Мөнгө ороогүй'], ['back', 'Цуцалсан, буцаасан']];
function ebIn(x, t) { return t === 'all' || (t === 'mg' ? !!x._mg : t === 'back' ? x.st === 11 || x.st === 12 : t === 'sent' ? x.st === 1 || x.st === 2 : t === 'drv' ? x.st === 3 || x.st === 5 : String(x.st) === String(t)); }
// Буцаасан/цуцалсан хүргэлтийн бараа: буухиад өгөхөд борлуулалт бичигдэж үлдэгдлээс хасагдсан тул гарт ирэхэд «Хүлээн авсан» дарж л үлдэгдэлд буцаана.
// window.ebRecv байвал (ажилтны хуудас) товч, үгүй бол (удирдлага) зөвхөн төлөв.
function ebBack(x) {
  if (x.st === 1 && window.ebDel) return '<br><button class="mini" onclick="event.stopPropagation();ebDel(\'' + esc(x.code) + '\')">Устгах</button>';   // буухиа зөвхөн «Бүртгэгдсэн»-ийг устгана
  if (x.st !== 11 && x.st !== 12) return '';
  if (!x.id) return '<br><small class="muted">захиалга холбогдоогүй</small>';
  if (x.sd === 'returned') return '<br><small style="color:#15803D">Бараа хүлээн авсан</small>';
  if (!/^yes:/.test(x.sd || '')) return '<br><small class="muted">үлдэгдлээс хасаагүй</small>';
  return window.ebRecv ? '<br><button class="mini" onclick="event.stopPropagation();ebRecv(\'' + esc(x.id) + '\')">Хүлээн авсан</button>' : '<br><small style="color:#B45309">Бараа ирээгүй</small>';
}
// Буухиагийн сайтаас устгасан хүргэлт: манай захиалга кодтой хэвээр тул дахин илгээгдэхгүй — кодыг арилгаж илгээх жагсаалтад оруулна
function ebGoneHtml(L, cls) {
  if (!L || !L.length) return '';
  return '<div class="' + cls + '"><div><b>Буухиа дээр олдсонгүй ' + L.length + '</b> — буухиагийн сайтаас устгагдсан.<br>' + L.map(function (x) {
    return esc((x.cust ? x.cust + ' ' : '') + x.phone + ' · ' + x.date + ' · ' + fmt(x.amount) + ' · ' + x.code) + ' <button class="mini" onclick="ebUnlink(\'' + esc(x.id) + '\')">Дахин илгээх</button>';
  }).join('<br>') + '</div></div>';
}
function ebUnlinkAsk(x, cb) { ptConfirm('Захиалга ' + x.phone + ' буухиа дээр олдсонгүй (' + x.code + ').\n\nДахин илгээх жагсаалтад оруулах уу? Борлуулалт, үлдэгдэл өөрчлөгдөхгүй.', cb, { danger: false }); }   // U-22: async
function ebUnlinkErr(err) { return err === 'still_there' ? 'Энэ хүргэлт буухиа дээр байна — «Шинэчлэх» дарна уу' : err === 'state' ? 'Энэ захиалгыг дахин илгээх боломжгүй' : 'Алдаа: ' + err; }
var EB_CLS = { 1: 'n', 2: 'b', 3: 'b', 5: 'y', 10: 'g', 11: 'c', 12: 'r' };
var EB_LBL = { code: 'Код', external_order_id: 'Манай захиалгын №', status: 'Төлөв', status_name: 'Төлөвийн нэр', created_at: 'Бүртгэсэн', updated_at: 'Шинэчилсэн', delivered_at: 'Хүргэсэн',
  'customer.name': 'Хүлээн авагч', 'customer.phone': 'Утас', 'customer.phone2': 'Утас 2', 'address.city': 'Хот', 'address.district': 'Дүүрэг', 'address.committee': 'Хороо', 'address.addition': 'Дэлгэрэнгүй хаяг',
  'delivery.item_name': 'Бараа', 'delivery.quantity': 'Тоо', 'delivery.description': 'Тайлбар', 'delivery.total_price': 'Авах дүн', 'delivery.item_type': 'Барааны төрөл', received_money: 'Авсан мөнгө',
  item_name: 'Бараа', quantity: 'Тоо', total_price: 'Авах дүн', verified: 'Баталгаажсан', driver_desc: 'Жолоочийн тайлбар', closed_at: 'Хаагдсан', delivery_fee: 'Хүргэлтийн хөлс', delivery_price: 'Хүргэлтийн хөлс', 'driver.name': 'Жолооч', 'driver.phone': 'Жолоочийн утас', driver_name: 'Жолооч', driver_phone: 'Жолоочийн утас', return_reason: 'Буцаасан шалтгаан', cancel_reason: 'Цуцалсан шалтгаан', comment: 'Тэмдэглэл' };
var ebF = { st: 'all', q: '', open: '' };
function ebHay(x) { return [x.code, x.ext, x.cust, x.phone, x.phone2, x.addr, x.item, x.driver, x.dphone, x.name, x.created, x.at, x.note, x.our, x._pw && EB_PAY[x._pw] ? EB_PAY[x._pw][1] : '', x._note || ''].join(' ').toLowerCase(); }
function ebOtherTable(L) {
  L = L.slice().sort(function (a, b) { return (b.date + (b.time || '')) < (a.date + (a.time || '')) ? -1 : 1; });
  if (!L.length) return '<p class="muted" style="margin:14px 0">Бусад хүргэлтээр гарсан захиалга алга.</p>';
  var dead = function (o) { return o.status === 'Цуцалсан' || o.status === 'Буцаасан'; };
  var st = function (o) { return o.status === 'Буухиад өгсөн' ? ['Бусад хүргэлтэд', 'y'] : o.status === 'Хүргэгдсэн' ? ['Хүргэгдсэн', 'g'] : [o.status, dead(o) ? 'r' : 'n']; };
  var items = function (o) { return typeof ordItemsText === 'function' ? ordItemsText(o) : typeof admOrdItems === 'function' ? admOrdItems(o) : ''; };
  return '<div class="eb-wrap"><table class="tbl eb-t"><tr><th>Огноо</th><th>Хүлээн авагч</th><th>Бараа</th><th class="n">Дүн</th><th>Төлөв</th><th></th></tr>' + L.map(function (o) {
    var s2 = st(o), act = o.status === 'Буухиад өгсөн' && typeof quickOrd === 'function' ? '<button class="mini" onclick="quickOrd(\'' + o.id + '\',\'status\',\'Хүргэгдсэн\')">Хүргэгдсэн</button> <button class="mini" onclick="quickOrd(\'' + o.id + '\',\'status\',\'Буцаасан\')">Буцаасан</button>' : '';
    return '<tr><td>' + esc(o.date) + '</td><td><b>' + esc(o.phone) + '</b>' + (o.customer ? '<br><small class="muted">' + esc(o.customer) + '</small>' : '') + '</td><td>' + esc(items(o)) + '</td><td class="n">' + fmt(o.amount) + '</td>' +
      '<td><span class="st ' + s2[1] + '">' + esc(s2[0]) + '</span></td><td>' + act + '</td></tr>';
  }).join('') + '</table></div>';
}
// Cozy-ийн өөрийн утас: Буухиа буцаалтын барааг авчрахдаа дүнгүй «хүргэлт» үүсгэж хөлс авдаг (захиалгагүй хүргэлтийн хөлс) —
// хэрэглэгчийн хүргэлттэй андуурахгүйн тулд Буухиагийн жагсаалт, тооцоонд шаргал дэвсгэр + «Өөрийн утас · буцаалт» шошготой (эзэн 2026-11-23)
// Сервер (google_apps_script.js) ижил жагсаалттай — Буухиаг утсаар холбохдоо эдгээрийг хасна. Нэгийг өөрчилбөл нөгөөг нь.
var EB_OWN_PHONES = ['85001780'];
function ebOwnPh(p) { return EB_OWN_PHONES.indexOf(String(p || '').replace(/\D/g, '').slice(-8)) >= 0; }
// Захиалга бичихэд (orders.js, staff.js) утас нь өөрийн дугаар бол САНУУЛНА — хаахгүй (2026-12-03: 85001780-аар оруулсан захиалга
// Буухиагийн буцаалтын хүргэлттэй холбогдож, мөнгө хураагаагүй ч «Хүргэгдсэн» болсон)
var EB_OWN_MSG = 'Энэ Cozy-ийн өөрийн дугаар — худалдан авагчийн дугаарыг бич';
function ebOwnHint(p) { return ebOwnPh(p) ? '<b style="color:var(--warning,#9A5B13)">⚠ ' + EB_OWN_MSG + '</b>' : ''; }
function ebOwnAsk(p) {
  return ebOwnPh(p) ? String(p).replace(/\D/g, '').slice(-8) + ': ' + EB_OWN_MSG + '.\n\nЭнэ дугаар руу Буухиа буцаалтын бараа авчирдаг тул захиалга тэр хүргэлттэй андуурагдаж болно.\n\nЭнэ дугаараар нь хадгалах уу?' : '';
}
var EB_OWN_ROW = ' style="background:var(--warning-soft,#FBF1E2)"';
// Буухиад үүсээгүй (2026-12-03, O1795858745378): сервер eb_send амжилтгүй бол тэмдэглэлд «⚠ Буухиад үүсээгүй YYYY-MM-DD HH:mm: шалтгаан» бичнэ
// (энэ дуудлагаар «Шинэ»-ээс гарсан бол «Шинэ»-д буцаана). «Буухиад өгсөн» боловч кодгүй = Буухиад хүргэлт үүсээгүй, жолооч ирэхгүй.
function ebFailWhy(o) { var m = String(o && o.note || '').match(/⚠ Буухиад үүсээгүй ([^·]*)/); return m ? m[1].trim() : ''; }
function ebNoCode(o) { return !!o && o.status === 'Буухиад өгсөн' && !o.ebCode && !o.pending && !o.failed; }
function ebFailMsg(L) {   // илгээсний дараах alert-ийн «үүсээгүй» хэсэг (ажилтан, удирдлага)
  if (!L || !L.length) return '';
  var back = L.filter(function (x) { return x.back; }).length;
  return '\n\nБуухиад үүсээгүй ' + L.length + ':\n' + L.map(function (x) { return (x.phone || '') + ': ' + x.why + (x.back ? ' → «Шинэ» хэвээр' : ' → кодгүй'); }).join('\n') +
    (back ? '\n\n«Шинэ» хэвээр ' + back + ': борлуулалт бичигдээгүй, үлдэгдэл хөдлөөгүй — шалтгааныг засаад дахин илгээнэ үү.' : '') +
    (L.length > back ? '\n\nКодгүй ' + (L.length - back) + ': «Буухиад өгсөн» хэвээр боловч Буухиа ирэхгүй — дахин илгээнэ үү.' : '');
}
function ebOwnTag() { return '<br><small style="display:inline-block;margin-top:2px;padding:0 6px;border-radius:8px;border:1px solid var(--warning,#9A5B13);color:var(--warning,#9A5B13);font-weight:600;white-space:nowrap">Өөрийн утас · буцаалт</small>'; }
// Хүргэлтийн мөнгө ХААНА орсон (эзэн 2026-11-23: «Буухиа руу орсон, шууд манай дансанд орсон нь ялгагдахгүй»):
// eb — Буухиа хураасан (сайтын «авсан» > 0) · bank — захиалга банкны гүйлгээгээр баталгаажсан · paid — захиалга «Төлбөр орсон» боловч банкаар тулгаагүй ·
// none — хүргэгдсэн ч Буухиа хураагаагүй, манай дансанд ч ороогүй (хэрэглэгчээс авах). Өөрийн утас (буцаалт) — тооцохгүй.
// sp/card/cash — борлуулалтын баримтын төлбөрийн хэлбэр (StorePay, пос карт, бэлэн): мөнгө Буухиа, манай данс аль алинаар ороогүй ч төлөгдсөн
// Дараа төлбөрийн апп: мөнгийг апп нь шимтгэлээ суутгаад дараа шилжүүлнэ
// Захиалгын мөнгө орсон уу: баталгаа, «Орсон», эсвэл (удирдлагад) утасны дугаар бичигдсэн банкны орлого
function ordMoneyIn(o) {
  if (o.confirmed || o.paid === 'Орсон') return 'Энэ захиалгын мөнгө орсон гэж бүртгэгдсэн.';
  var ph = String(o.phone || '').replace(/\D/g, '').slice(-8); if (ph.length !== 8 || typeof bankLines === 'undefined') return '';
  var from = String(o.date || '');
  var l = bankLines.filter(function (b) { return b.biz === o.biz && b.credit > 0 && String(b.date).slice(0, 10) >= from && String(b.desc || '').replace(/\D/g, ' ').split(' ').indexOf(ph) >= 0; })[0];
  return l ? 'Банкинд ' + ph + ' утгатай ' + Math.round(l.credit) + '₮ орсон (' + String(l.date).slice(0, 10) + ').' : '';
}
function isLater(p) { return p === 'StorePay' || p === 'Pocket'; }
var EB_PAY = { eb: ['g', 'Буухиа хураасан'], bank: ['b', 'Манай дансанд'], paid: ['b', 'Манай дансанд · банкаар шалгаагүй'], sp: ['sp', 'StorePay'], pk: ['sp', 'Pocket'], card: ['card', 'Карт (пос)'], cash: ['n', 'Бэлэн'], none: ['r', 'Төлбөр олдоогүй'] };
var EB_PAY_REC = { StorePay: 'sp', Pocket: 'pk', 'Карт': 'card', 'Бэлэн': 'cash' };
// StorePay (нил ягаан), карт (ногоон-цэнхэр) — «Манай дансанд» (цэнхэр)-аас ялгарах өнгө; хуудас бүрт CSS-гүйгээр, гэрэл/хар горимд (эзэн 2026-11-23: «storepay ялгагдахгүй»)
(function () {
  if (typeof document === 'undefined' || document.getElementById('ebPayCss')) return;
  var L = '{background:#F1ECFE;color:#6D28D9}', LC = '{background:#E3F4F1;color:#0F766E}', D = '{background:#2A2140;color:#C4B5FD}', DC = '{background:#14302D;color:#5EEAD4}';
  var sel = function (c, pre) { return [pre + '.st.' + c, pre + 'body.pos10 .eb-t .st.' + c].join(','); };
  var st = document.createElement('style'); st.id = 'ebPayCss';
  st.textContent = sel('sp', '') + L + sel('card', '') + LC +
    '@media (prefers-color-scheme:dark){' + sel('sp', ':root:not([data-theme="light"]) ') + D + sel('card', ':root:not([data-theme="light"]) ') + DC + '}' +
    sel('sp', ':root[data-theme="dark"] ') + D + sel('card', ':root[data-theme="dark"] ') + DC;
  (document.head || document.documentElement).appendChild(st);
})();
function ebPayWhere(x, o, rp) {
  if (ebOwnPh(x.phone)) return '';
  if (Number(x.got) > 0) return 'eb';
  if (x.st !== 10 || !o) return '';
  if (/^(Цуцалсан|Буцаасан)$/.test(o.status)) return '';   // цуцалсан/буцаасан захиалгаас төлбөр хүлээхгүй (эзэн 2026-11-23: 99126632)
  if (EB_PAY_REC[rp]) return EB_PAY_REC[rp];
  var cf = String(o.confirmed || '');
  if (/буухиа/i.test(cf) && o.paid === 'Орсон') return 'eb';   // удирдлага «Буухиа хураасан» гэж баталгаажуулсан
  if (/банк/i.test(cf)) return 'bank';
  if (o.paid === 'Орсон' && !/буухиа/i.test(cf)) return 'paid';
  return 'none';
}
// Мөнгө хаана орсны нийт (хүргэгдсэн): товшвол тэр төрлөөр шүүнэ
function ebPaySum(L) {
  var out = ['eb', 'bank', 'paid', 'sp', 'card', 'cash', 'none'].map(function (k) {
    var a = L.filter(function (x) { return x._pw === k; }); if (!a.length) return '';
    var v = a.reduce(function (s, x) { return s + (Number(k === 'eb' ? x.got : x._amt) || 0); }, 0);   // бусад төрөлд захиалгын дүн (Буухиа руу дүнгүй илгээсэн ч)
    return '<button type="button" class="st ' + EB_PAY[k][0] + '" style="border:0;cursor:pointer;font-size:12px;padding:2px 8px;border-radius:8px" title="Зөвхөн эдгээрийг харах" onclick="ebF.q=\'' + EB_PAY[k][1].toLowerCase() + '\';ebRedraw()">' + EB_PAY[k][1] + ' · ' + a.length + ' · ' + fmt(v) + '</button>';
  }).filter(Boolean);
  return out.length ? '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;width:100%">' + out.join('') + '</div>' : '';
}
// ═══ МӨНГӨ ОРООГҮЙ захиалга (эзэн 2026-11-28: «төлбөр нь ороогүй барааны мөнгө ажилтан, удирдлагын хуудсанд ялгарахгүй, Буухиа хураасан гэсэн ч ороогүй») ═══
// ЗӨВХӨН ХАРУУЛНА — журнал, захиалга, Sheet-д юу ч бичихгүй. Удирдлагын (admin) ба ажилтны (cozy) хуудас хоёулаа ашиглана.
//   none — хүргэгдсэн, хэрэглэгч төлөөгүй (баталгаагүй, ажилтан «орсон» гэж ч тэмдэглээгүй) — хугацаа харгалзахгүй улаан
//   part — төлбөр баталгаажсан ч үлдэгдэлтэй (зөвхөн удирдлага — журналаас)
//   eb   — мөнгө Буухиа дээр (хураасан), манай дансанд MG_WAIT хоногоос удаан ороогүй (удирдлага — журналын 1201 Буухиа);
//          ask — Буухиагийн тайланд «авсан» хоосон/0 боловч манайд «Буухиа хураасан» → «Буухиа шилжүүлээгүй — Буухиагаас лавла» (хугацаа харгалзахгүй)
//   sp   — StorePay-аас авах мөнгө MG_WAIT хоногоос удаан ороогүй (зөвхөн удирдлага — журналын 1201 StorePay)
// J — удирдлагын журналаас тухайн захиалгын нээлттэй авлага { c: хэрэглэгч, eb: Буухиа, sp: StorePay } (finance.js mgJMap); ажилтны хуудсанд null.
// x — Буухиагийн мөр (ebNorm), rp — захиалгын борлуулалтын баримтын төлбөрийн хэлбэр (StorePay, Карт, Бэлэн).
var MG_WAIT = 3;   // Буухиа, StorePay-аас авах мөнгө 3 хоногоос удвал
function mgDay(s) { s = String(s || '').slice(0, 10).replace(/\//g, '-'); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ''; }
function mgDays(d) { d = mgDay(d); return d ? Math.max(0, Math.round((new Date(todayStr() + 'T00:00:00') - new Date(d + 'T00:00:00')) / 864e5)) : 0; }
// Хүргэгдсэн өдөр: Буухиагийн «хүргэсэн» огноо → хүргэх огноо (өнгөрсөн бол) → захиалгын огноо
function mgSince(o, x) {
  var t = todayStr(), a = x && x.st === 10 ? mgDay(x.at) : '', dd = mgDay(o.deliverDate), od = mgDay(o.date);
  if (a && a <= t) return a;
  if (dd && dd <= t && (!od || dd >= od)) return dd;
  return od || t;
}
// Эзэн «шийдсэн / мэдэж байгаа» гэж далдалсан (2026-11-28): захиалгын «📝 Тайлбар» «шийдсэн …»-ээр эхэлбэл жагсаалт, шошгонд гарахгүй (эзэн өөрөө дарж бичнэ)
function mgDone(o) { return /^шийдсэн/i.test(typeof ordUserNote === 'function' ? ordUserNote(o) : ''); }
function mgOf(o, x, J, rp) { var m = mgCalc(o, x, J, rp); return m && !mgDone(o) ? m : null; }
function mgCalc(o, x, J, rp) {
  if (!o || ordDead(o) || o.saleDone === 'returned' || ebOwnPh(o.phone) || !(Number(o.amount) > 0.5)) return null;
  var cf = String(o.confirmed || ''), ebc = /буухиа/i.test(cf), since = mgSince(o, x), n = mgDays(since);
  var ask = !!x && x.st === 10 && !(Number(x.got) > 0);   // Буухиагийн тайланд «авсан» хоосон / 0
  var r = function (k, amt, d, who, a, sn) { return { k: k, amt: Math.round(Number(amt) || 0), days: d, since: sn || since, who: who || '', ask: !!a, id: o.id, phone: o.phone }; };
  if (J) {
    if (J.eb && J.eb.left > 0.5) { var ne = mgDays(J.eb.d || since); return ask || ne > MG_WAIT ? r('eb', J.eb.left, ne, 'Буухиа', ask, J.eb.d) : null; }
    if (J.sp && J.sp.left > 0.5) { var ns = mgDays(J.sp.d || since); return ns > MG_WAIT ? r('sp', J.sp.left, ns, J.sp.who || 'StorePay', false, J.sp.d) : null; }
  }
  if (o.status !== 'Хүргэгдсэн') return null;
  if (!J && isLater(o.payType)) return null;   // ажилтан: StorePay-ээр төлсөн — мөнгийг StorePay шилжүүлнэ (удирдлага журналаар «StorePay-ээс авах»)
  if (ebc) return !J && ask ? r('eb', o.amount, n, 'Буухиа', true) : null;   // удирдлага: журналаар (дээр); ажилтан: Буухиагийн тайланд «авсан» хоосон
  if (cf) { if (!J) return null; var due = typeof ordDue === 'function' ? ordDue(o) - (J.sp ? J.sp.left : 0) : J.c ? J.c.left : 0; return due > 0.5 ? r('part', due, n) : null; }
  if (o.paid === 'Орсон') return null;   // ажилтан «орсон» гэж тэмдэглэсэн — удирдлага банкаар шалгана («Шалгах»)
  if (x && x.st === 10 && Number(x.got) > 0) return null;   // Буухиа хураасан — удирдлага журналд бичнэ
  if (EB_PAY_REC[rp]) return null;   // StorePay, карт, бэлнээр төлсөн баримттай (StorePay — удирдлага журналаар «StorePay-ээс авах»)
  if (J) {
    if (typeof ordEbDone === 'function' && ordEbDone(o)) return null;
    if (J.sp) return null;
    if (J.c && J.c.had && J.c.left < 0.5) return null;   // авлага өөр замаар (жишээ нь харилцагчийн тулгалтаар) хаагдсан
    return r('none', J.c && J.c.left > 0.5 ? J.c.left : o.amount, n);
  }
  return r('none', o.amount, n);
}
// StorePay — хэрэглэгч төлсөн, мөнгө StorePay-д: «Мөнгө ороогүй (хэрэглэгч)»-ээс тусад нь ягаанаар (эзэн 2026-11-28)
function mgTxt(m) { return !m ? '' : (m.k === 'sp' ? (m.who === 'Pocket' ? 'Pocket-оос' : 'StorePay-ээс') + ' авах · ' : 'Мөнгө ороогүй · ') + m.days + ' хоног'; }
function mgSub(m) { return !m ? '' : m.k === 'eb' ? 'Буухиагаас ' + fmt(m.amt) + ' ирээгүй' : m.k === 'sp' ? 'Хэрэглэгч ' + (m.who === 'Pocket' ? 'Pocket-оор' : 'StorePay-ээр') + ' төлсөн · ' + fmt(m.amt) + ' манай дансанд ирээгүй' : m.k === 'part' ? 'Үлдэгдэл ' + fmt(m.amt) + ' ороогүй' : 'Хэрэглэгчээс ' + fmt(m.amt) + ' ороогүй'; }
var MG_ASK = 'Буухиа шилжүүлээгүй — Буухиагаас лавла';
var MG_RED = 'color:var(--st-bad,#C93636);background:var(--st-bad-bg,#FFF0F0)', MG_SP = 'color:var(--st-approve,#6941C6);background:var(--st-approve-bg,#F2EDFC)', MG_SPF = 'color:var(--st-approve,#6941C6)';
// Шошго (хоёр хуудсанд ижил): улаан «Мөнгө ороогүй · N хоног» (+ «Буухиа шилжүүлээгүй — Буухиагаас лавла»), ягаан «StorePay-ээс авах · N хоног» + хаанаас хэд ороогүй
function mgTag(m, noSub) {
  if (!m) return '';
  var sp = m.k === 'sp', s = 'display:inline-block;margin:3px 4px 0 0;white-space:nowrap;font-weight:700;' + (sp ? MG_SP : MG_RED);   // өнгө inline: удирдлагын бараан сэдэвт .st.r → --expense шар болдог
  return '<small class="mg-tags" style="display:block"><span class="st ' + (sp ? 'sp' : 'r') + ' mg-tag" style="' + s + '" title="' + esc(mgSub(m) + ' · ' + m.since + '-наас хойш') + '">' + esc(mgTxt(m)) + '</span>' +
    (m.ask ? '<span class="st r mg-tag" style="' + s + '">' + MG_ASK + '</span>' : '') + '</small>' + (noSub ? '' : '<small class="mg-sub" style="display:block;' + (sp ? MG_SPF : 'color:var(--st-bad,#C93636)') + '">' + esc(mgSub(m)) + '</small>');
}
function mgSpTag(t) { return '<small style="display:block"><span class="st sp" style="display:inline-block;margin-top:3px;font-weight:600;' + MG_SP + '">' + esc(t || 'StorePay-ээр төлсөн') + '</span></small>'; }
function mgSum(L) { return L.reduce(function (a, m) { return a + (m.amt || 0); }, 0); }
function mgFor(o, x, rp) { return typeof mgAdm === 'function' ? mgAdm(o, x) : mgOf(o, x, null, rp); }   // удирдлага — журналтай (finance.js), ажилтан — журналгүй
// «Бүгд» табад бусад хүргэлтээр гарсан захиалгыг Буухиагийн мөртэй хамт, огноогоор нь харуулна (эзэн 2026-11-23: «бүгд хэсэгт бусад хүргэлт гарахгүй байна»)
function ebOthSt(o) { var dead = o.status === 'Цуцалсан' || o.status === 'Буцаасан'; return o.status === 'Буухиад өгсөн' ? ['Бусад хүргэлтэд', 'y'] : o.status === 'Хүргэгдсэн' ? ['Хүргэгдсэн', 'g'] : [o.status, dead ? 'r' : 'n']; }
function ebOthRow(o, rp) {
  var items = typeof ordItemsText === 'function' ? ordItemsText(o) : typeof admOrdItems === 'function' ? admOrdItems(o) : '';
  var s = ebOthSt(o), x = { _oth: o, code: '', created: String(o.date || '').replace(/-/g, '/') + (o.time ? ' ' + o.time : ''), phone: o.phone, cust: o.customer || '', item: items,
    addr: [o.city, o.district, o.khoroo ? o.khoroo + '-р хороо' : '', o.address].filter(function (v) { return v !== '' && v != null; }).join(', '),
    price: Number(o.amount) || 0, got: 0, st: o.status === 'Хүргэгдсэн' ? 10 : 0, id: o.id, name: s[0], our: o.status,
    driver: 'Бусад хүргэлт' + (o.courier && o.courier !== 'Бусад' && o.courier !== 'Буухиа' ? ' · ' + o.courier : '') };
  x._pw = ebPayWhere(x, o, rp); x._amt = x.price; x._mg = mgFor(o, null, rp); return x;
}
function ebOthTr(x) {
  var o = x._oth, s = ebOthSt(o), act = o.status === 'Буухиад өгсөн' && typeof quickOrd === 'function' ? '<br><button class="mini" onclick="quickOrd(\'' + o.id + '\',\'status\',\'Хүргэгдсэн\')">Хүргэгдсэн</button> <button class="mini" onclick="quickOrd(\'' + o.id + '\',\'status\',\'Буцаасан\')">Буцаасан</button>' : '';
  return '<tr class="eb-r eb-oth"><td><small class="st n" style="white-space:nowrap">Бусад хүргэлт</small><br><small class="muted">' + esc(x.created) + '</small></td>' +
    '<td><b>' + esc(x.phone) + '</b>' + (x.cust ? '<br><small class="muted">' + esc(x.cust) + '</small>' : '') + (ordUserNote(o) ? '<br><small style="color:#B45309">📝 ' + esc(ordUserNote(o)) + '</small>' : '') + '</td><td class="eb-addr">' + esc(x.addr) + '</td><td>' + esc(x.item) + '</td>' +
    '<td class="n">' + fmt(x.price) + '</td><td class="n">' + (x._pw ? '<small class="st ' + EB_PAY[x._pw][0] + '" style="white-space:nowrap">' + EB_PAY[x._pw][1] + '</small>' : '') + '</td>' +
    '<td><span class="st ' + s[1] + '">' + esc(s[0]) + '</span>' + act + mgTag(x._mg) + '</td><td>' + esc(x.driver) + '</td><td></td></tr>';
}
// Захиалгын тайлбар (эзэн 2026-11-23: «асуудал гарсан захиалга дээр тайлбар бичих»): тэмдэглэлийн «Тайлбар: …» хэсэг — системийн бичсэнээс тусдаа
function ordUserNote(o) { var m = String(o && o.note || '').match(/Тайлбар: ([^·]*)/); return m ? m[1].trim() : ''; }
function ordNoteSet(o, t) { var base = String(o && o.note || '').replace(/\s*·?\s*Тайлбар: [^·]*/, '').trim(); t = String(t || '').replace(/·/g, ',').trim().slice(0, 150); return (base + (t ? (base ? ' · ' : '') + 'Тайлбар: ' + t : '')).slice(0, 300); }
function ebBoard(list, at) {
  var OM = {}; (window.adminOrders || (typeof orders !== 'undefined' && Array.isArray(orders) ? orders : [])).forEach(function (o) { OM[o.id] = o; });
  list = (list || []).filter(function (x) { return x.id || (x.st !== 11 && x.st !== 12); })   // захиалгатай холбогдоогүй буцаасан/цуцалсныг харуулахгүй
    .sort(function (a, b) { return (b.created || '') < (a.created || '') ? -1 : 1; });
  var recSrc = typeof records !== 'undefined' && Array.isArray(records) ? records : typeof LS_REC !== 'undefined' && typeof load === 'function' ? load(LS_REC, []) : [];   // ажилтны хуудас: төхөөрөмжийн бичлэг (StorePay г.м танина)
  var RP = {}; recSrc.forEach(function (r) { if (r.type === 'sale' && r.bill && OM[r.bill] && r.pay && !RP[r.bill]) RP[r.bill] = r.pay; });   // захиалгын борлуулалтын төлбөрийн хэлбэр
  list.forEach(function (x) { var o = x.id ? OM[x.id] : null; x._pw = ebPayWhere(x, o, x.id ? RP[x.id] : ''); x._amt = o && Number(o.amount) ? Number(o.amount) : Number(x.price) || 0; x._note = o ? ordUserNote(o) : '';
    x._mg = o && x.st === 10 ? mgFor(o, x, RP[x.id] || '') : null; });   // _note — захиалгын тайлбар (📝); _mg — мөнгө ороогүй (2026-11-28)
  var cnt = {}; list.forEach(function (x) { cnt[x.st] = (cnt[x.st] || 0) + 1; ['back', 'sent', 'drv', 'mg'].forEach(function (t) { if (ebIn(x, t)) cnt[t] = (cnt[t] || 0) + 1; }); });
  if (ebF.st === '11' || ebF.st === '12') ebF.st = 'back'; if (ebF.st === '1' || ebF.st === '2') ebF.st = 'sent'; if (ebF.st === '3' || ebF.st === '5') ebF.st = 'drv';
  if (ebF.st === 'rec' && !window.ebRecPanel) ebF.st = 'all';
  var oth = typeof window.ebOtherSrc === 'function' ? window.ebOtherSrc() : []; cnt.other = oth.length;   // буухиагүй, бусад хүргэлтээр гарсан захиалга
  var othA = oth.map(function (o) { return ebOthRow(o, RP[o.id] || ''); }), othX = ebF.st === 'all' ? othA : ebF.st === 'mg' ? othA.filter(function (x) { return x._mg; }) : [];
  cnt.mg = (cnt.mg || 0) + othA.filter(function (x) { return x._mg; }).length;   // бусад хүргэлтээр гарсан захиалгын мөнгө ороогүй ч
  var q = ebF.q.toLowerCase().trim();
  var L = list.filter(function (x) { return ebIn(x, ebF.st) && (!q || ebHay(x).indexOf(q) >= 0); })
    .concat(othX.filter(function (x) { return !q || ebHay(x).indexOf(q) >= 0; }));
  if (othX.length) L.sort(function (a, b) { return (b.created || '') < (a.created || '') ? -1 : 1; });
  var sum = function (k) { return L.reduce(function (a, x) { return a + (Number(x[k]) || 0); }, 0); };
  var tabs = '<div class="eb-tabs">' + EB_TABS.map(function (t) {
    var n = t[0] === 'all' ? list.length + oth.length : cnt[t[0]] || 0;
    if (t[0] !== 'all' && !n && String(ebF.st) !== String(t[0])) return '';
    var wait = t[0] === 'back' ? list.filter(function (x) { return (x.st === 11 || x.st === 12) && x.id && /^yes:/.test(x.sd || ''); }).length : 0;   // буцсан ч бараа нь хүлээн аваагүй
    return '<button class="' + (String(ebF.st) === String(t[0]) ? 'on' : '') + '" onclick="ebF.st=\'' + t[0] + '\';ebF.open=\'\';ebRedraw()"' + (t[0] === 'mg' ? ' title="Хүргэгдсэн боловч мөнгө нь ороогүй — хэрэглэгч төлөөгүй, эсвэл Буухиа / StorePay ' + MG_WAIT + ' хоногоос удаан шилжүүлээгүй"' : '') + '>' + (t[0] === 'mg' ? '<b style="color:var(--st-bad,#C93636)">' + t[1] + '</b>' : t[1]) + ' <small>' + n + '</small>' + (wait ? ' <b class="eb-wait">' + wait + ' бараа ирээгүй</b>' : '') + '</button>';
  }).join('') + (window.ebRecPanel ? '<button class="' + (ebF.st === 'rec' ? 'on' : '') + '" title="Манай захиалгатай холбогдоогүй, эсвэл мөнгө нь буухиатай тооцоо нийлээгүй хүргэлт" onclick="ebF.st=\'rec\';ebF.open=\'\';ebRedraw()">Нийлээгүй' + (window.ebRecCount ? ' <small>' + window.ebRecCount() + '</small>' : '') + '</button>' : '') + '</div>';
  if (ebF.st === 'rec') return tabs + window.ebRecPanel();
  if (ebF.st === 'other') return tabs + ebOtherTable(oth);
  var tool = '<div class="eb-tool"><input type="search" id="ebQ" placeholder="Код, утас, нэр, хаяг, бараа, огноогоор хайх…" value="' + esc(ebF.q) + '" oninput="ebF.q=this.value;ebRedraw(1)">' +
    '<small class="muted">' + L.length + ' хүргэлт · авах ' + fmt(sum('price')) + ' · авсан ' + fmt(sum('got')) + (at ? ' · ' + esc(at) + '-д шинэчилсэн' : '') + '</small>' + ebPaySum(L) + '</div>';
  if (!L.length) return tabs + tool + '<p class="muted" style="margin:14px 0">' + (list.length ? 'Илэрц алга.' : 'Сүүлийн 31 хоногт буухиад хүргэлт алга.') + '</p>';
  var rows = L.map(function (x) {
    if (x._oth) return ebOthTr(x);
    var k = x.code || x.ext, open = ebF.open === k, own = ebOwnPh(x.phone);
    var tr = '<tr class="eb-r' + (open ? ' on' : '') + (own ? ' eb-own' : '') + '"' + (own ? EB_OWN_ROW : '') + ' onclick="ebF.open=ebF.open===\'' + esc(k) + '\'?\'\':\'' + esc(k) + '\';ebRedraw()">' +
      '<td><b class="mono2">' + esc(x.code || '—') + '</b><br><small class="muted">' + esc(x.created || '') + '</small></td>' +
      '<td><b>' + esc(x.phone) + '</b>' + (own ? ebOwnTag() : x.cust && x.cust !== x.phone ? '<br><small class="muted">' + esc(x.cust) + '</small>' : '') + (x._note ? '<br><small style="color:#B45309">📝 ' + esc(x._note) + '</small>' : '') + '</td>' +
      '<td class="eb-addr">' + esc(x.addr) + '</td><td>' + esc(x.item) + (x.qty ? ' <small class="muted">· ' + x.qty + 'ш</small>' : '') + '</td>' +
      '<td class="n">' + (x.price ? fmt(x.price) : '<small class="muted">0</small>') + '</td><td class="n">' + (x.got ? fmt(x.got) : '') + (x._pw ? (x.got ? '<br>' : '') + '<small class="st ' + EB_PAY[x._pw][0] + '" style="white-space:nowrap">' + EB_PAY[x._pw][1] + '</small>' : '') + '</td>' +
      '<td><span class="st ' + (EB_CLS[x.st] || 'y') + '" title="Буухиа: ' + esc(x.name || '') + '">' + esc(EB_UNI[x.st] || x.name || '—') + '</span>' + (x.at && x.at !== x.created ? '<br><small class="muted">' + esc(x.at) + '</small>' : '') + ebBack(x) + mgTag(x._mg) + '</td>' +
      '<td>' + esc(x.driver) + (x.dphone ? '<br><small style="color:#b45309">💬 ' + esc(x.dphone) + '</small>' : '') + '</td><td>' + (x.ok === 'Тийм' ? 'Тийм' : x.ok ? '<small class="muted">' + esc(x.ok) + '</small>' : '') + '</td></tr>';
    if (open) tr += '<tr class="eb-d"><td colspan="9"><div class="eb-kv">' + (x.raw || []).map(function (p) {
      return '<div><small>' + esc(EB_LBL[p[0]] || p[0]) + '</small><span>' + esc(p[0] === 'status' ? x.name : p[1]) + '</span></div>';
    }).join('') + (x.id ? '<div><small>Манай систем</small><span>' + esc(x.our || '') + '</span></div>' : '<div><small>Манай систем</small><span class="muted">захиалгатай холбогдоогүй</span></div>') + '</div></td></tr>';
    return tr;
  }).join('');
  return tabs + tool + '<div class="eb-wrap"><table class="tbl eb-t"><tr><th>Код · огноо</th><th>Хүлээн авагч</th><th>Хаяг</th><th>Бараа</th><th class="n">Авах</th><th class="n">Авсан</th><th>Төлөв</th><th>Жолооч</th><th>Баталгаажсан</th></tr>' + rows + '</table></div>';
}

// ═══════════ ХАЯГ: хот/аймаг, дүүрэг/сум, хороо (Буухиа руу явах эцсийн хаяг) ═══════════
// Хороо — зөвхөн дугаар («15»), харуулахдаа нэг удаа «-р хороо». «10р хороолол» нь хороо биш.
// Хот/аймаг хоосон бол хаягаас аймаг/сумыг хайна; олдохгүй бол Улаанбаатар гэж АВТОМАТААР тавихгүй (илгээхийг хориглоно).
var UB_DISTRICTS = ['Баянзүрх', 'Баянгол', 'Сүхбаатар', 'Чингэлтэй', 'Хан-Уул', 'Сонгинохайрхан', 'Налайх', 'Багануур', 'Багахангай'];
// аймаг: [төв, ...сумд] — олон аймагт давхардах сумын нэрийг (Жаргалант, Эрдэнэ, Баянгол г.м) оруулаагүй
var AIMAGS = {
  'Архангай': ['Цэцэрлэг', 'Батцэнгэл', 'Тариат', 'Хашаат', 'Өгийнуур', 'Хотонт', 'Эрдэнэбулган'],
  'Баян-Өлгий': ['Өлгий', 'Цэнгэл', 'Сагсай', 'Толбо', 'Улаанхус', 'Буянт'],
  'Баянхонгор': ['Баянхонгор', 'Бууцагаан', 'Галуут', 'Эрдэнэцогт', 'Баянлиг'],
  'Булган': ['Булган', 'Хутаг-Өндөр', 'Тэшиг', 'Рашаант'],
  'Говь-Алтай': ['Алтай', 'Есөнбулаг', 'Тайшир', 'Халиун', 'Бигэр'],
  'Говьсүмбэр': ['Чойр', 'Сүмбэр', 'Шивээговь'],
  'Дархан-Уул': ['Дархан', 'Шарын гол', 'Хонгор'],
  'Дорноговь': ['Сайншанд', 'Замын-Үүд', 'Хатанбулаг', 'Даланжаргалан'],
  'Дорнод': ['Чойбалсан', 'Баяндун', 'Матад', 'Халхгол'],
  'Дундговь': ['Мандалговь', 'Сайнцагаан', 'Гурвансайхан', 'Дэлгэрцогт', 'Луус'],
  'Завхан': ['Улиастай', 'Тэлмэн', 'Их-Уул', 'Отгон'],
  'Орхон': ['Эрдэнэт', 'Баян-Өндөр'],
  'Өвөрхангай': ['Арвайхээр', 'Хархорин', 'Хужирт', 'Бат-Өлзий', 'Уянга'],
  'Өмнөговь': ['Даланзадгад', 'Ханбогд', 'Цогтцэций', 'Гурвантэс', 'Ханхонгор', 'Баяндалай'],
  'Сүхбаатар': ['Баруун-Урт', 'Эрдэнэцагаан', 'Онгон', 'Мөнххаан'],
  'Сэлэнгэ': ['Мандал', 'Зүүнхараа', 'Ерөө', 'Шаамар', 'Алтанбулаг'],
  'Төв': ['Зуунмод', 'Баянчандмань', 'Борнуур', 'Батсүмбэр', 'Сэргэлэн', 'Эрдэнэсант', 'Лүн'],
  'Увс': ['Улаангом', 'Тэс', 'Наранбулаг', 'Малчин'],
  'Ховд': ['Ховд', 'Мөст', 'Мянгад'],
  'Хөвсгөл': ['Мөрөн', 'Хатгал', 'Ханх', 'Тариалан', 'Цагаан-Үүр'],
  'Хэнтий': ['Чингис', 'Өндөрхаан', 'Бэрх', 'Баян-Адарга', 'Дадал'],
};
var CITIES = ['Улаанбаатар'].concat(Object.keys(AIMAGS));
function addrWord(t, w) { return new RegExp('(^|[^а-яёөүa-z])' + w.replace(/[-\s]/g, '[-\\s]?') + '([^а-яёөүa-z]|$)', 'i').test(String(t || '')); }
// Хаягаас аймаг / сум: { city, sum } (сум олдвол аймаг нь). «Сүхбаатар» ганцаараа бол УБ-ын дүүрэг байж болох тул «аймаг» үгтэй үед л
function provinceOf(t) {
  t = String(t || '');
  for (var a in AIMAGS) { var s = AIMAGS[a].filter(function (x) { return addrWord(t, x); })[0]; if (s && !(a === 'Сүхбаатар' && s === 'Сүхбаатар')) return { city: a, sum: s }; }
  for (var b in AIMAGS) if (b === 'Сүхбаатар' ? /сүхбаатар\s*аймаг/i.test(t) : addrWord(t, b)) return { city: b, sum: '' };
  if (/[a-z]/i.test(t)) {   // латинаар бичсэн хаяг: «Umnugovi», «Omnogobi aimag», «Dalanzadgad»
    var T = ' ' + addrSkel(t) + ' ', hit = function (w) { return T.indexOf(' ' + addrSkel(w) + ' ') >= 0; };
    for (var c in AIMAGS) { var s2 = AIMAGS[c].filter(hit)[0]; if (s2 && !(c === 'Сүхбаатар' && s2 === 'Сүхбаатар')) return { city: c, sum: s2 }; }
    for (var d in AIMAGS) if (d === 'Сүхбаатар' ? / suhvaatar a/.test(T) : hit(d)) return { city: d, sum: '' };
  }
  return { city: '', sum: '' };
}
// Кирилл/латин хаягийг нэг хэлбэрт: «Өмнөговь» ≈ «Umnugovi» ≈ «Omnogobi» → «umnuguvi»
function addrSkel(t) {
  var M = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', ө: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ү: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'i', ь: 'i', э: 'e', ю: 'yu', я: 'ya' };
  return String(t || '').toLowerCase().replace(/[а-яёөү]/g, function (ch) { return M[ch] != null ? M[ch] : ch; })
    .replace(/kh/g, 'h').replace(/w/g, 'v').replace(/b/g, 'v').replace(/[ou]/g, 'u').replace(/(ii|iy|y)(?=[^aeiu]|$)/g, 'i').replace(/i+$/g, 'i').replace(/[^a-z]+/g, ' ').replace(/i\b/g, 'i').trim();
}
// Шинэ захиалгын хаяг бичихэд: эхлээд аймаг/сумын нэр (олдвол хот = тэр аймаг), олдохгүй бол л УБ-ын дүүрэг
function addrGuess(t) {
  var p = provinceOf(t); if (p.city) return { city: p.city, district: p.sum, khoroo: '' };
  var d = typeof guessDistrict === 'function' ? guessDistrict(t) : '';
  return { city: d ? 'Улаанбаатар' : '', district: d, khoroo: khorooOf(t) };
}
function khorooNum(k) {   // «15», «15-р хороо», «15 р хороо» → «15»; «10р хороолол» → ''
  k = String(k || ''); if (/хороолол|horoolol/i.test(k)) return '';
  var m = k.match(/(\d{1,2})/); return m ? String(Number(m[1])) : '';
}
function khorooOf(t) { var m = String(t || '').match(/(\d{1,2})\s*-?\s*(р|r|дүгээр|дугаар)?\s*(хороо|horoo)(?!лол|lol)/i); return m ? String(Number(m[1])) : ''; }
function khorooTxt(k) { k = khorooNum(k); return k ? k + '-р хороо' : ''; }
function addrClean(t) { return String(t || '').replace(/\s*дүүрэг хоосон\s*/gi, ' ').replace(/\s{2,}/g, ' ').trim(); }
// Буухиа руу явах эцсийн хаяг: { city, district, khoroo, address, ok, why, auto }
function addrFinal(o) {
  var addr = addrClean(o.address), city = String(o.city || '').trim(), dist = String(o.district || '').trim(), kh = khorooNum(o.khoroo) || khorooOf(addr), auto = {};
  if (!city && UB_DISTRICTS.indexOf(dist) < 0) { var p0 = provinceOf(addr + ' ' + dist); if (p0.city) { city = p0.city; auto.city = 1; if (!dist && p0.sum) { dist = p0.sum; auto.district = 1; } } }   // эхлээд аймаг/сум
  if (!dist && (!city || city === 'Улаанбаатар') && typeof guessDistrict === 'function') { var g = guessDistrict(addr); if (g) { dist = g; auto.district = 1; } }
  if (!city && UB_DISTRICTS.indexOf(dist) >= 0) { city = 'Улаанбаатар'; auto.city = 1; }
  if (!city || (city !== 'Улаанбаатар' && !dist)) { var p = provinceOf(addr + ' ' + dist + ' ' + city); if (!city && p.city) { city = p.city; auto.city = 1; } if (!dist && p.sum && p.city === city) { dist = p.sum; auto.district = 1; } }
  var why = !city ? 'Хот/аймаг сонгоно уу' : '';   // дүүрэг/сум заавал биш — буухиа хоосон дүүрэгтэй ч хүлээж авдаг (2026-11-02)
  return { city: city, district: dist, khoroo: city === 'Улаанбаатар' ? kh : '', address: addr, ok: !why, why: why, auto: auto };
}
function addrText(f) { return [f.city, f.district, khorooTxt(f.khoroo), f.address].filter(Boolean).join(', '); }
function citySelect(id, v, extra) {
  return '<select id="' + id + '"' + (extra || '') + '><option value="">Хот / аймаг сонгох</option>' + CITIES.map(function (c) { return '<option' + (c === v ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select>';
}
// Дүүрэг / сумын санал (datalist) — нэг удаа
function distListEnsure() {
  if (document.getElementById('distList')) return;
  var d = document.createElement('datalist'); d.id = 'distList';
  d.innerHTML = UB_DISTRICTS.concat([].concat.apply([], Object.keys(AIMAGS).map(function (a) { return AIMAGS[a]; }))).map(function (x) { return '<option value="' + x + '">'; }).join('');
  document.body.appendChild(d);
}

// Жижиг товчны доор гарах цэс: items = [[нэр, js]] — дэлгэцийн баруун ирмэгээс хэтрэхгүй, гадуур дарах / Esc хаана
function ddMenu(btn, items) {
  var old = document.getElementById('ddMenu'); if (old) { old.remove(); if (old._btn === btn) return; }
  var m = document.createElement('div'); m.id = 'ddMenu'; m.className = 'dd-menu'; m.setAttribute('role', 'menu'); m._btn = btn;
  m.innerHTML = items.map(function (it) { return '<button role="menuitem" onclick="document.getElementById(\'ddMenu\').remove();' + esc(it[1]) + '">' + esc(it[0]) + '</button>'; }).join('');
  document.body.appendChild(m);
  var r = btn.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight;
  var left = Math.max(8, Math.min(r.right - w, window.innerWidth - w - 8)), top = r.bottom + 4 + h > window.innerHeight ? r.top - h - 4 : r.bottom + 4;
  m.style.left = left + 'px'; m.style.top = Math.max(8, top) + 'px';
  var b = m.querySelector('button'); if (b) b.focus();
}
document.addEventListener('mousedown', function (e) { var m = document.getElementById('ddMenu'); if (m && !m.contains(e.target) && e.target !== m._btn) m.remove(); });
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var m = document.getElementById('ddMenu'); if (m) { m.remove(); if (m._btn) m._btn.focus(); } } });
window.addEventListener('scroll', function () { var m = document.getElementById('ddMenu'); if (m) m.remove(); }, true);

// Нэгж: «ширхэг» → «ш» (бүх хуудсанд ижил); кг, литр г.м хэвээр
function unitShort(u) { u = String(u || '').trim(); return !u || /^(ширхэг|ширх\.?|шир\.?|ш\.?|pcs)$/i.test(u) ? 'ш' : u; }
// Буухиа руу илгээхэд: Үнийн дүнтэй (буухиа хэрэглэгчээс мөнгө авна) эсвэл Үнийн дүнгүй (мөнгийг өөрсдөө авна). Төлбөр орсон захиалгаас аль ч үед авахгүй.
function ebAmtAsk(n, cod, list, cb) {
  var w = document.createElement('div');
  w.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px';
  w.innerHTML = '<div style="background:#fff;color:#111;border-radius:10px;padding:20px;max-width:420px;width:100%;max-height:85vh;overflow:auto"><h3 style="margin:0 0 8px">' + n + ' захиалгыг буухиа руу илгээх</h3>' +
    '<p style="margin:0 0 6px;font-size:14px"><b>Үнийн дүнтэй</b> — буухиа хэрэглэгчээс ' + fmt(cod) + ' авна.</p><p style="margin:0 0 10px;font-size:14px"><b>Үнийн дүнгүй</b> — буухиа мөнгө авахгүй, хүргэгдмэгц захиалагчийн авлага үүснэ.</p>' +
    (list ? '<p style="margin:0 0 10px;font-size:12.5px;color:#555;white-space:pre-line">' + esc(list) + '</p>' : '') +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end"><button type="button" data-a="x" style="padding:8px 12px">Болих</button><button type="button" data-a="0" style="padding:8px 12px">Үнийн дүнгүй</button><button type="button" data-a="1" style="padding:8px 12px;font-weight:600">Үнийн дүнтэй</button></div></div>';
  w.addEventListener('click', function (e) { var a = e.target.getAttribute && e.target.getAttribute('data-a'); if (!a) return; document.body.removeChild(w); if (a !== 'x') cb(a === '0'); });
  document.body.appendChild(w);
}

// ═══ MASTER 2026 (U-22): хөтчийн alert()-ийг Platinum цонхоор (блоклохгүй; дараалсан мессежийг нэг нэгээр) ═══
var PT_ALERTS = [];
function ptAlert(msg) {
  try {
    if (!document.body) { return window.__nativeAlert ? window.__nativeAlert(msg) : undefined; }
    PT_ALERTS.push(String(msg == null ? '' : msg)); if (PT_ALERTS.length > 1) return;
    var show = function () {
      var m = PT_ALERTS[0], prev = document.activeElement, ov = document.createElement('div');
      ov.className = 'pt-dlg-ov'; ov.innerHTML = '<div class="pt-dlg" role="alertdialog" aria-modal="true" aria-labelledby="ptDlgT"><p id="ptDlgT"></p><div class="pt-dlg-a"><button type="button" class="btn primary b-btn">Ойлголоо</button></div></div>';
      ov.querySelector('p').textContent = m; document.body.appendChild(ov);
      var btn = ov.querySelector('button'), close = function () { ov.remove(); document.removeEventListener('keydown', key, true); PT_ALERTS.shift(); try { prev && prev.focus && prev.focus(); } catch (e) {} if (PT_ALERTS.length) show(); };
      var key = function (e) { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); close(); } else if (e.key === 'Tab') { e.preventDefault(); btn.focus(); } };
      btn.onclick = close; document.addEventListener('keydown', key, true); setTimeout(function () { btn.focus(); }, 0);
    };
    show();
  } catch (e) { if (window.__nativeAlert) window.__nativeAlert(msg); }
}
if (!window.__nativeAlert) { window.__nativeAlert = window.alert ? window.alert.bind(window) : null; window.alert = ptAlert; }

// ═══ MASTER 2026 (U-22): confirm() / confirmTyped() → Platinum цонх. Хөтчийн цонх шиг блоклохгүй тул үргэлжлэлийг callback-аар ═══
// ptConfirm(msg, onYes, opt) — opt: { ok: 'Товчны нэр', danger: true|false, onNo: fn }. Устгах/цуцлах/хаах/буцаах үгтэй бол улаан хүрээтэй товч.
var PT_DANGER_RE = /устга|цуцл|хасах|хаах|татгалз|арилна|буцаах|хүчингүй|гаргах уу|зогсоох|солих уу|шинээр эхл/i;
function ptDialog(msg, opt, done) {
  try {
    if (!document.body) { done(window.__nativeConfirm ? window.__nativeConfirm(msg) : false); return; }
    opt = opt || {};
    var prev = document.activeElement, ov = document.createElement('div'), typed = opt.typed != null;
    ov.className = 'pt-dlg-ov';
    ov.innerHTML = '<div class="pt-dlg" role="alertdialog" aria-modal="true" aria-labelledby="ptDlgT"><p id="ptDlgT"></p>' +
      (typed ? '<label class="pt-dlg-typed"><span></span><input type="text" inputmode="numeric" autocomplete="off"></label>' : '') +
      '<div class="pt-dlg-a"><button type="button" class="btn ghost b-btn pt-no">Болих</button><button type="button" class="btn b-btn pt-yes"></button></div></div>';
    ov.querySelector('p').textContent = String(msg == null ? '' : msg);
    var yes = ov.querySelector('.pt-yes'), no = ov.querySelector('.pt-no'), inp = ov.querySelector('input');
    var danger = opt.danger != null ? opt.danger : PT_DANGER_RE.test(String(msg));
    yes.textContent = opt.ok || (danger ? 'Тийм, үргэлжлүүлэх' : 'Тийм'); yes.classList.add(danger ? 'danger' : 'primary');
    if (typed) { ov.querySelector('.pt-dlg-typed span').textContent = 'Буцаах боломжгүй. Баталгаажуулахын тулд «' + opt.typed + '» гэж бичнэ үү:'; yes.disabled = true;
      inp.oninput = function () { yes.disabled = String(inp.value).replace(/\D/g, '') !== String(opt.typed); }; }
    document.body.appendChild(ov);
    var fin = function (r) { ov.remove(); document.removeEventListener('keydown', key, true); try { prev && prev.focus && prev.focus(); } catch (e) {} done(r); };
    var key = function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fin(false); }
      else if (e.key === 'Enter' && !yes.disabled && (document.activeElement === yes || document.activeElement === inp)) { e.preventDefault(); e.stopPropagation(); fin(true); }
      else if (e.key === 'Tab') { var f = [inp, no, yes].filter(function (x) { return x && !x.disabled; }), i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus(); }
    };
    yes.onclick = function () { if (!yes.disabled) fin(true); }; no.onclick = function () { fin(false); };
    ov.addEventListener('mousedown', function (e) { if (e.target === ov) fin(false); });
    document.addEventListener('keydown', key, true);
    setTimeout(function () { (inp || (danger ? no : yes)).focus(); }, 0);   // аюултай үйлдэлд анхдагч нь «Болих»
  } catch (e) { done(window.__nativeConfirm ? window.__nativeConfirm(msg) : false); }
}
function ptConfirm(msg, onYes, opt) { ptDialog(msg, opt, function (r) { if (r) { if (onYes) onYes(); } else if (opt && opt.onNo) opt.onNo(); }); }
function ptConfirmTyped(n, msg, onYes) { ptDialog(msg, { typed: n, danger: true, ok: 'Баталгаажуулах' }, function (r) { if (r && onYes) onYes(); }); }
if (!window.__nativeConfirm) window.__nativeConfirm = window.confirm ? window.confirm.bind(window) : null;

// ═══ MASTER 2026 (§16, §26): Light / Dark сонголт — header-ийн товч; «Автомат» = төхөөрөмжийн тохиргоо; сонголт хадгалагдана ═══
function ptThemeApply(t) { try { var d = document.documentElement; if (t === 'light' || t === 'dark') d.setAttribute('data-theme', t); else d.removeAttribute('data-theme'); } catch (e) {} }
function ptThemeGet() { try { return localStorage.getItem('nb_theme') || 'dark'; } catch (e) { return 'dark'; } }   // анхдагч = Graphite (эзэн 2026-11-28)
// Эзэн 11-28: «хар цагаан өнгө сонгох боломж олго» — товч Хар (Graphite) ⇄ Цагаан хоёрын хооронд; хуучин «auto» хадгалсан бол одоо харагдаж буйн эсрэгээр
function ptThemeEff() { var t = ptThemeGet(); if (t === 'light' || t === 'dark') return t; try { return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; } catch (e) { return 'dark'; } }
function ptThemeCycle() {
  var n = ptThemeEff() === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('nb_theme', n); } catch (e) {}
  ptThemeApply(n); ptThemeBtn(); if (typeof toast === 'function') toast(n === 'dark' ? 'Өнгө: хар (Graphite)' : 'Өнгө: цагаан');
}
function ptThemeBtn() {
  var t = ptThemeEff(), ic = t === 'dark' ? '☾' : '☀', lb = t === 'dark' ? 'Өнгө: хар — дарж цагаан болгох' : 'Өнгө: цагаан — дарж хар болгох';
  [].forEach.call(document.querySelectorAll('.pt-theme'), function (b) { b.textContent = ic; b.title = lb; b.setAttribute('aria-label', lb); });
}
ptThemeApply(ptThemeGet());
document.addEventListener('DOMContentLoaded', function () {
  var host = document.querySelector('.bz-user') || document.querySelector('body.pos10 .top .right') || document.querySelector('body.pos10 .top');
  if (host && !host.querySelector('.pt-theme')) { var b = document.createElement('button'); b.type = 'button'; b.className = 'pt-theme fn-ib'; b.onclick = ptThemeCycle; host.insertBefore(b, host.lastElementChild && host.classList.contains('bz-user') ? host.lastElementChild : null); }
  ptThemeBtn();
});
