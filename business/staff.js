// ── АЖИЛТНЫ ХУУДАС ──
// HTML файл бүр `var BIZ_KEY = 'meat' | 'cozy' | 'travel'` гэж зааж өгөөд энэ файлыг ачаална.

var BIZ = BUSINESSES[BIZ_KEY];
var LS_REC = 'nb_records';     // энэ төхөөрөмж дээрх бүх бичлэг (өнөөдрийн жагсаалт + туршилтын горим)
var LS_QUEUE = 'nb_queue';     // интернэт тасарсан үед илгээгдээгүй бичлэг
var LS_SESSION = 'nb_session_' + BIZ_KEY;   // { name, role, date, token, bizes } — зөвхөн энэ цонхонд (хаавал дахин код асууна)
function sesSave(v, biz) {
  var k = 'nb_session_' + (biz || BIZ_KEY);
  try { if (v) sessionStorage.setItem(k, JSON.stringify(v)); else sessionStorage.removeItem(k); } catch (e) {} try { localStorage.removeItem(k); } catch (e) {}
}
function sesLoad() { try { return JSON.parse(sessionStorage.getItem(LS_SESSION) || 'null'); } catch (e) { return null; } }
var LS_PROD = 'nb_products_' + BIZ_KEY;

var session = sesLoad();
if (!session || session.date !== todayStr()) session = null;
if (session && API_URL && !session.token) session = null;   // v2.6-аас өмнөх (токенгүй) нэвтрэлт — дахин нэвтэрнэ
if (session && API_URL && !session.bizes) session = null;   // 2026-10-23-аас өмнөх нэвтрэлт — дэлгүүрүүдийн жагсаалтгүй тул нэг удаа дахин нэвтэрнэ
var staffName = session ? session.name : '';
var isManager = !!(session && session.role === 'manager');
var sheetProducts = load(LS_PROD, []);   // Sheet-ийн "Бараа" хуудасны мөрүүд (үнэ давхарлах)
var products = mergeProducts(BIZ.products, sheetProducts);
var stock = load('nb_stock_' + BIZ_KEY, null);   // { item: { shop, wh } } — дэлгүүрийн үлдэгдэл (null = бүртгэлгүй)
var sale = {};
var expense = {};

document.title = BIZ.name + ' · Ажилтан';
document.documentElement.style.setProperty('--accent', BIZ.color); document.documentElement.style.setProperty('--co', BIZ.color);   // MASTER 2026 (§14): компанийн өнгө зөвхөн тэмдэгт; үндсэн үйлдэл цэнхэр (platinum.css)

function init() {
  $('bizIcon').textContent = BIZ.icon;
  $('bizName').textContent = BIZ.name;
  $('loginIcon').textContent = BIZ.icon;
  $('loginBiz').textContent = BIZ.name;
  if (!API_URL) $('demo').style.display = 'block';
  if (session) showMain(); else showLogin();
  loadProducts();
  loadStock();
  flushQueue();
  setInterval(flushQueue, 60000);
  window.addEventListener('online', flushQueue);
}

// ── Нэвтрэх (4 оронтой код, Sheet-ийн "Ажилтан" хуудсаар шалгана) ──
var LS_USER = 'nb_user_' + BIZ_KEY;   // энэ төхөөрөмж дээр сүүлд нэвтэрсэн нэр (тав тухтай байлгах)
function showLogin() {
  $('login').style.display = 'block';
  $('userInput').value = load(LS_USER, '') || '';
  $('codeInput').value = '';
  ($('userInput').value ? $('codeInput') : $('userInput')).focus();
}
function onCodeInput() {
  var v = $('codeInput').value.replace(/\D/g, '').slice(0, 8);
  $('codeInput').value = v;   // автоматаар нэвтрүүлэхгүй — хөтчийн хадгалсан кодоор өөрөө орохоос сэргийлнэ
}
function doLogin() {
  var user = $('userInput').value.trim().toLowerCase();
  var code = $('codeInput').value.trim();
  if (!user) { loginFail('Нэвтрэх нэрээ бичнэ үү'); $('userInput').focus(); return; }
  if (!/^\d{4,8}$/.test(code)) { loginFail('Кодоо оруулна уу'); return; }
  if (!API_URL) {   // туршилтын горим
    if (code !== '0000') { loginFail('Туршилтын горимд код: 0000'); return; }
    return loginOk({ name: user, role: 'manager' });
  }
  $('codeInput').disabled = true;
  $('loginMsg').textContent = 'Шалгаж байна...';
  window.__oldCode = code;   // Phase 1B: сул PIN бол шууд солиулахад (санах ойд л)
  postJSON({ type: 'staff_login', biz: BIZ_KEY, user: user, code: code, multi: 1 }, function (err, data) {   // Phase 1A (M-1): код URL-д гарахгүй
    $('codeInput').disabled = false;
    if (err) { loginFail('Интернэт холболтоо шалгана уу'); return; }
    if (!data || data.status !== 'ok') {
      loginFail(data && data.error === 'locked' ? 'Олон удаа буруу оруулсан — 10 минутын дараа оролдоно уу'
        : data && data.error === 'pending' ? 'Таны бүртгэл менежерийн баталгаажуулалт хүлээж байна'
        : 'Нэвтрэх нэр эсвэл код буруу байна');
      return;
    }
    loginOk(data);
  });
}
function loginOk(d) {
  var user = $('userInput').value.trim().toLowerCase();
  save(LS_USER, user);
  // Хэд хэдэн дэлгүүрт эрхтэй бол бүгдэд нь нэг дор нэвтэрнэ — хуудас хооронд дахин код асуухгүй шилжинэ
  var bizes = d.tokens ? Object.keys(d.tokens).filter(function (b) { return BUSINESSES[b] && (!BUSINESSES[b].hidden || b === BIZ_KEY); }) : [BIZ_KEY];
  bizes.forEach(function (b) {
    if (b === BIZ_KEY) return;
    sesSave({ name: d.name, role: d.role, date: todayStr(), token: d.tokens[b], bizes: bizes }, b);
    save('nb_user_' + b, user);
  });
  if (bizes.indexOf(BIZ_KEY) < 0) { location.replace(bizes[0] + '.html'); return; }   // энэ дэлгүүрт эрхгүй — өөрийн дэлгүүр рүү
  session = { name: d.name, role: d.role, date: todayStr(), token: (d.tokens && d.tokens[BIZ_KEY]) || d.token || '', bizes: bizes };
  sesSave(session);
  staffName = session.name;
  isManager = session.role === 'manager';
  $('loginMsg').textContent = '';
  showMain();
  flushQueue();
  if (d.pinWeak) setTimeout(pinChangePrompt, 400); else window.__oldCode = '';   // Phase 1B
}
// Phase 1B: 6 оронтой PIN руу шилжих (хуучин 4 оронтой эсвэл амархан код)
function pinChangePrompt() {
  var o = document.createElement('div'); o.id = 'pinModal'; o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.5);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px';
  o.innerHTML = '<div class="card" style="max-width:380px;width:100%"><h2>Шинэ 6 оронтой код</h2><p class="muted">Аюулгүй байдлын үүднээс 6 оронтой шинэ код тохируулна уу (111111, 123456 гэх мэт амархан биш).</p>' +
    '<label>Шинэ код</label><input id="pinA" class="code-input" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"><label>Давтах</label><input id="pinB" class="code-input" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password">' +
    '<p id="pinMsg" class="muted" style="color:var(--red);min-height:18px"></p><div style="display:flex;gap:8px"><button class="btn" id="pinOk">Хадгалах</button><button class="btn ghost" id="pinLater">Дараа</button></div></div>';
  document.body.appendChild(o);
  var close = function () { o.remove(); window.__oldCode = ''; };
  $('pinLater').onclick = close;
  $('pinOk').onclick = function () {
    var a = $('pinA').value.trim(), b = $('pinB').value.trim();
    if (!/^\d{6}$/.test(a) || /^(\d)\1{5}$/.test(a) || ['123456', '654321', '012345', '123123'].indexOf(a) >= 0) { $('pinMsg').textContent = '6 оронтой, амархан биш тоо оруулна уу'; return; }
    if (a !== b) { $('pinMsg').textContent = 'Код таарахгүй байна'; return; }
    $('pinOk').disabled = true;
    postJSON({ type: 'staff_pin', token: session.token, old: window.__oldCode || '', pin: a }, function (err, d) {
      $('pinOk').disabled = false;
      if (!err && d && d.status === 'ok') { close(); toast('Шинэ код хадгалагдлаа'); return; }
      $('pinMsg').textContent = d && d.error === 'old' ? 'Хуучин код таарсангүй — дахин нэвтэрнэ үү' : d && d.error === 'pin' ? '6 оронтой, амархан биш тоо оруулна уу' : 'Хадгалж чадсангүй';
    });
  };
  setTimeout(function () { $('pinA').focus(); }, 50);
}
function loginFail(msg) {
  $('loginMsg').textContent = msg;
  $('codeInput').value = '';
  $('codeInput').focus();
}
function logout() {
  ptConfirm('Гарах уу? Дараагийн ажилтан өөрийн кодоор нэвтэрнэ.', function () {
  Object.keys(BUSINESSES).forEach(function (b) { sesSave(null, b); });   // бусад дэлгүүрийн нэвтрэлтийг ч хаана
  location.reload();
});
}
function showMain() {
  $('login').style.display = 'none';
  $('main').style.display = 'block';
  $('who').textContent = staffName + (isManager ? ' · менежер' : '');
  var L = (session && session.bizes || []).filter(function (b) { return BUSINESSES[b] && (!BUSINESSES[b].hidden || b === BIZ_KEY); });
  if (L.length > 1) $('bizName').innerHTML = '<select class="biz-pick" aria-label="Дэлгүүр солих" onchange="location.href=this.value+\'.html\'">' + L.map(function (b) {
    return '<option value="' + b + '"' + (b === BIZ_KEY ? ' selected' : '') + '>' + esc(BUSINESSES[b].name) + '</option>'; }).join('') + '</select>';
  $('today').textContent = todayStr();
  renderEbBadge();
  renderToday();
  syncToday(); if (!syncTimer) syncTimer = setInterval(syncToday, 2 * 60000);   // өнөөдрийн дүн серверээс
  syncPast();   // өмнөх өдрүүдийн бүх ажилтны борлуулалт
  if (typeof ebCheckInfo === 'function') { ebCheckInfo(); setInterval(ebCheckInfo, 30 * 60000); }
  if (BIZ.orders && typeof loadOrders === 'function') loadOrders();   // Cozy: захиалгууд
  loadTasks();
  buildShell();
}

// ── ebuuhia маягийн бүтэц: зүүн талын нил ягаан цэс (бүлэглэсэн) + цагаан толгой + саарал ажлын талбар ──
// Хуудас бүрийн одоогийн хэсгүүдийг view-ээр (dash / orders) ялгаж харуулна; утсан дээр цэс ☰ товчоор нээгдэнэ.
var shellView = 'dash';
// Борлуулалт = Дэлгүүр | Захиалга (2 таб) — тусдаа Захиалга, Хүргэлт цэсгүй (эзэн 2026-11-23: «захиалга, хүргэлт, борлуулалтыг нэгтгэ»)
function salesTabsSync(v) {
  [].forEach.call(document.querySelectorAll('.ord-bar [onclick="showView(\'dlv\')"]'), function (x) { x.style.display = 'none'; });
  [].forEach.call(document.querySelectorAll('.big-btns .big.sale, .ord-bar [onclick="openSale(\'dlv\')"]'), function (x) { x.style.display = 'none'; });   // давхардсан «＋ Борлуулалт», «＋ Захиалга» — зүүн цэсний «＋ Борлуулалт хийх»   // «Хүргэлт → илгээх» — одоо «Илгээх» таб
  var w = document.querySelector('#main .wrap'); if (!w || !BIZ.orders) return;
  var b = $('salesTabs');
  if (!b) { b = document.createElement('div'); b.id = 'salesTabs'; b.className = 'tabs'; b.style.margin = '0 0 10px'; var t = $('epTitle'); if (t && t.parentNode === w) t.insertAdjacentElement('afterend', b); else w.insertBefore(b, w.firstChild); }
  var nNew = typeof orders !== 'undefined' ? orders.filter(function (o) { return o.status === 'Шинэ'; }).length : 0;
  b.style.display = v === 'dash' || v === 'orders' ? '' : 'none';
  b.innerHTML = '<button class="' + (v === 'dash' ? 'on' : '') + '" onclick="showView(\'dash\')">Дэлгүүр</button><button class="' + (v === 'orders' ? 'on' : '') + '" onclick="showView(\'orders\')">Захиалга' + (nNew ? ' <small>' + nNew + ' шинэ</small>' : '') + '</button>';
}
function navMenu() {   // зөвхөн хуудсууд — үйлдлийн товчнууд хуудас дотроо нэг л удаа
  var g = [['home', 'Нүүр', function () { showView('home'); }], ['newsale', '＋ Борлуулалт хийх', function () { openSale(); }], ['dash', 'Борлуулалт', function () { showView('dash'); }]];   // борлуулалт үүсгэх тусдаа (дэлгүүрт / хүргэлтээр маягт дотроо), «Борлуулалт» — жагсаалт харах (эзэн 2026-11-23)
  // Захиалга, Хүргэлт — «Борлуулалт» дотор «Захиалга» таб (2026-11-23, salesTabsSync)
  g = g.concat([['stock', 'Барааны үлдэгдэл', function () { showView('stock'); }], ['recv', 'Бараа ирсэн, карго', function () { showView('recv'); }],
           ['count', 'Тооллого', function () { showView('count'); }], ['req', 'Зардал, хүсэлт', function () { showView('req'); }],
           ['research', 'Шинэ барааны судалгаа', function () { showView('research'); }]]);
  if (typeof qtOn === 'function' && qtOn(BIZ_KEY)) g.push(['quote', 'Үнийн санал', function () { showView('quote'); }]);   // харилцагчид PDF (quote.js, эзэн 2026-12-01)
  if (typeof shopStaffOn === 'function' && shopStaffOn()) g.push(['web', 'Вэб дэлгүүр', function () { showView('web'); }]);   // зураг, тайлбар (shopstaff.js)
  if (BIZ.boost && $('boostView')) g.push(['boost', 'Boost', function () { showView('boost'); }]);
  // «Заавар» зүүн цэснээс хассан (эзэн 12-01 «бүүст хэсгээс доош нуу») — нүүрний «Өнөөдрийн шалгах хуудас › Заавар», «Бусад»-аас нээгдэнэ   // ажлын заавар, шалгах хуудас (zaavar.js, эзэн 2026-11-28)
  return [{ t: '', items: g }];
}
function buildShell() {
  var main = $('main'); if (!main || main.classList.contains('ep-app')) { renderNav(); return; }
  main.classList.add('ep-app');
  if (navMenu()[0].items.length <= 1) main.classList.add('no-nav');   // ганц хуудас — зүүн цэсгүй
  var nav = document.createElement('nav'); nav.className = 'ep-nav'; nav.id = 'epNav';
  var body = document.createElement('div'); body.className = 'ep-body';
  while (main.firstChild) body.appendChild(main.firstChild);
  main.appendChild(nav); main.appendChild(body);
  var shade = document.createElement('div'); shade.className = 'ep-shade'; shade.onclick = function () { main.classList.remove('nav-open'); }; main.appendChild(shade);
  var top = body.querySelector('.top');
  if (top) top.insertAdjacentHTML('afterbegin', '<button class="ep-burger" onclick="$(\'main\').classList.toggle(\'nav-open\')" aria-label="Цэс">☰</button>');
  var wrap = body.querySelector('.wrap');
  if (wrap) {
    wrap.insertAdjacentHTML('afterbegin', '<h2 class="ep-title" id="epTitle"></h2><div data-view="home" id="homeView" style="display:none"><div id="homeMain"></div><div id="homeTasks"></div></div><div data-view="more" id="moreView" style="display:none"></div><div class="n-tabs" id="stockTabs" data-view="stock-tabs" style="display:none"></div>');   // Premium Phase 2
    var pend = $('pending');   // тооллого, мөнгөний хүсэлтийн хуудсууд (гурван дэлгүүрт ижил тул энд үүсгэнэ)
    var html = '<div data-view="recv" id="recvView" style="display:none"><div class="card"><h2>Хүлээгдэж буй бараа захиалга</h2><div id="piList"></div><button class="link" onclick="loadPoIn()">Шинэчлэх</button></div>' +
      '<div class="card"><h2>Илгээсэн бүртгэл</h2><ul class="list" id="piSent"></ul></div></div>' +
      '<div data-view="count" id="countView" style="display:none"><div class="card">' +
        (BIZ.warehouse ? '<input type="hidden" id="cntLoc" value="Дэлгүүр"><div class="seg" id="cntLocSeg" style="grid-template-columns:1fr 1fr;margin-bottom:10px">' +
          '<button class="on" onclick="cntLocSet(\'Дэлгүүр\')">Дэлгүүрт тоолох</button><button onclick="cntLocSet(\'Агуулах\')">Агуулахад тоолох</button></div>' : '') +
        '<div class="cnt-bar">' +
        '<input type="search" id="cntQ" placeholder="Бараагаар хайх…" oninput="renderCount()"></div>' +
        '<div id="cntList" style="margin-top:8px;overflow-x:auto"></div>' +
        '<div id="cntNewBox" style="margin-top:12px"><p style="margin:0 0 6px"><b>Шинэ бараа</b> <span class="muted">— жагсаалтад байхгүй бараа</span></p>' +   // эзэн 2026-12-03
        '<div id="cntNewList" style="overflow-x:auto"></div><button type="button" class="btn sm ghost" onclick="cntNewAdd()">＋ Шинэ бараа нэмэх</button></div>' +
        '<p class="muted" style="margin-top:8px">Бараа бүрийг тоолоод бодит тоог бичнэ. Тоолоогүй барааг хоосон үлдээнэ. Жагсаалтад байхгүй бараа олдвол «Шинэ бараа нэмэх»-ээр нэр, тоог нь бичнэ (захиалгаар ирсэн барааг «Бараа ирсэн»-ээр). Илгээсний дараа удирдлага системийн үлдэгдэлтэй тулгаж баталдаг.</p>' +
        '<button class="btn" onclick="submitCount()">Тооллого илгээх</button></div></div>' +
      '<div data-view="req" id="reqView" style="display:none"><div class="card"><div class="ord-bar"><button class="btn sm" onclick="openExpense(\'req\')">＋ Мөнгөний хүсэлт</button><button class="btn sm ghost" onclick="openExpense(\'cash\')">＋ Кассаас зардал</button>' +
        '<button class="link" onclick="loadRequests()">Шинэчлэх</button></div><ul class="list" id="reqList" style="margin-top:8px"></ul></div></div>' +
      '<div data-view="research" id="resView" style="display:none"><div class="card"><div class="ord-bar res-bar"><button class="btn sm" onclick="openResearch()">＋ Шинэ бараа</button>' +
        '<input type="search" id="resQ" placeholder="Хайх: нэр, нийлүүлэгч, тэмдэглэл…" oninput="resF.q=this.value;renderResearch()">' +
        '<select id="resBiz" onchange="resF.biz=this.value;renderResearch()"><option value="">Бүх дэлгүүр</option></select>' +
        '<select id="resSt" onchange="resF.st=this.value;renderResearch()"><option value="">Бүх төлөв</option><option>Шинэ</option><option>Судалж байна</option><option>Захиалах</option><option>Татгалзсан</option></select>' +
        '<button class="link" onclick="loadResearch()">Шинэчлэх</button></div>' +
        '<p class="muted" style="font-size:12.5px;margin:6px 0 0">Шинэ барааны санаа, судалгааг бүх дэлгүүрийн ажилтан харна. Удирдлага шийдвэрээ төлөвөөр өгнө. <span id="resCount"></span></p>' +
        '<div id="resList" style="margin-top:10px"></div></div></div>' +
      '<div data-view="web" id="webView" style="display:none"></div>' +
      '<div data-view="quote" id="quoteView" style="display:none"></div>' +   // «Үнийн санал» (quote.js)
      '<div data-view="guide" id="guideView" style="display:none"></div>';   // «Заавар» (zaavar.js)
    if (pend) pend.insertAdjacentHTML('beforebegin', html); else wrap.insertAdjacentHTML('beforeend', html);
  }
  main.insertAdjacentHTML('beforeend', '<nav class="bnav" id="bnav" aria-label="Үндсэн цэс"></nav>');   // Premium Phase 2: утас, tablet
  renderNav(); showView('home');
}
function renderNav() {
  var nav = $('epNav'); if (!nav) return;
  var cur = shellView;
  nav.innerHTML = '<div class="ep-brand"><span class="mono">' + esc((BIZ.name || '?').charAt(0)) + '</span><b>' + esc(BIZ.name || '') + '</b></div>' +
    navMenu().map(function (grp, gi) {
      return '<div class="ep-grp">' + (grp.t ? '<div class="ep-grp-t">' + esc(grp.t) + '</div>' : '') + grp.items.map(function (it, ii) {
        return '<a class="ep-it' + (it[0] === cur || (it[0] === 'dash' && (cur === 'orders' || cur === 'dlv')) || (it[0] === 'home' && cur === 'more') ? ' on' : '') + '" onclick="navGo(' + gi + ',' + ii + ')">' + esc(it[1]) + '</a>';
      }).join('') + '</div>';
    }).join('');   // «Өөр дэлгүүр», хөл бичгийг хассан (эзэн 12-01) — дэлгүүр солих: дээд талын сонгогч, «Бусад»
}
function bizSwitch() {   // нэг эрхээр хэд хэдэн дэлгүүрт ажилладаг бол бусад дэлгүүр рүү шилжих
  var L = (session && session.bizes || []).filter(function (b) { return b !== BIZ_KEY && BUSINESSES[b] && !BUSINESSES[b].hidden; });
  if (!L.length) return '';
  return '<div class="ep-grp"><div class="ep-grp-t">Өөр дэлгүүр</div>' + L.map(function (b) {
    return '<a class="ep-it" href="' + b + '.html">' + esc(BUSINESSES[b].name) + '</a>';
  }).join('') + '</div>';
}
function navGo(gi, ii) { $('main').classList.remove('nav-open'); navMenu()[gi].items[ii][2](); }
function showView(v, tab) {
  if (v === 'dlv' && BIZ.orders) { v = 'orders'; if (typeof ordTab !== 'undefined') ordTab = 'new'; }   // хуучин «Хүргэлт» → Захиалга › Илгээх
  shellView = v;
  if (v === 'orders' && tab && typeof ordTab !== 'undefined') { ordTab = tab; renderOrders(); }
  [].slice.call(document.querySelectorAll('#main .wrap > *')).forEach(function (el) {
    if (el.id === 'epTitle') return;
    var dv = el.getAttribute('data-view') || 'dash';
    el.style.display = dv === v || (dv === 'stock-tabs' && /^(stock|count|recv)$/.test(v)) ? '' : 'none';
  });
  var w = document.querySelector('#main .wrap'); if (w) w.classList.toggle('ep-wide', v === 'orders' || v === 'quote');
  salesTabsSync(v);
  if (v === 'orders' && typeof renderOrders === 'function') renderOrders();
  var t = $('epTitle'); if (t) t.style.display = v === 'home' ? 'none' : ''; if (t) t.textContent = v === 'more' ? 'Бусад' : v === 'orders' ? 'Захиалга' : v === 'stock' ? 'Барааны үлдэгдэл' : v === 'boost' ? 'Boost' : v === 'recv' ? 'Бараа ирсэн, карго' : v === 'count' ? 'Тооллого' : v === 'req' ? 'Зардал, хүсэлт' : v === 'dlv' ? 'Хүргэлт' : v === 'research' ? 'Шинэ барааны судалгаа' : v === 'web' ? 'Вэб дэлгүүр — зураг, тайлбар' : v === 'guide' ? 'Заавар' : v === 'quote' ? 'Үнийн санал' : 'Борлуулалт';
  if (v === 'stock') renderStockPage();
  if (v === 'guide' && typeof zvRender === 'function') zvRender();
  if (v === 'count') renderCount();
  if (v === 'recv') loadPoIn();
  if (v === 'req') loadRequests();
  if (v === 'research') loadResearch();
  if (v === 'web' && typeof shopStaffLoad === 'function') shopStaffLoad();
  if (v === 'boost') renderBoost();
  if (v === 'quote' && typeof qtRender === 'function') qtRender();
  if (v === 'dlv') renderDlv();
  if (v === 'home') renderHome();
  if (v === 'more') renderMore();
  stockTabsSync(v);
  renderNav(); renderBnav(); window.scrollTo(0, 0);
}

// ═══ Premium Phase 2 (2026-11-25): нүүр хуудас, доод навигаци, «Бусад», интернэтийн төлөв ═══
var NIC = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/>', bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  truck: '<path d="M3 6h11v10H3z"/><path d="M14 9h4l3 3v4h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>', box: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/>',
  dots: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>', out: '<path d="M12 4v12M7 11l5 5 5-5"/><path d="M5 20h14"/>', send: '<path d="M4 12 20 4l-6 16-3-7z"/>',
  mega: '<path d="M3 10v4h4l6 4V6L7 10z"/><path d="M17 9a4 4 0 0 1 0 6"/>', clip: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
  lock: '<rect x="4.5" y="10" width="15" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>', task: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  receipt: '<path d="M6 3h12v18l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3z"/><path d="M9 8h6M9 12h6M9 16h3"/>', in: '<path d="M12 20V8M7 13l5-5 5 5"/><path d="M5 4h14"/>', idea: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z"/>',
  web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>', exit: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>', store: '<path d="M4 9h16l-1-5H5z"/><path d="M5 9v11h14V9M10 20v-6h4v6"/>',
  chev: '<path d="m9 6 6 6-6 6"/>', book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5M8 7h8M8 11h6"/>'
};
function nic(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (NIC[k] || '') + '</svg>'; }
function bnavGroup(v) { return /^(stock|count|recv)$/.test(v) ? 'stock' : /^(orders|dlv)$/.test(v) ? 'orders' : v === 'home' || v === 'dash' ? 'home' : 'more'; }
function renderBnav() {
  var el = $('bnav'); if (!el) return;
  var nNew = typeof orders !== 'undefined' ? orders.filter(function (o) { return o.status === 'Шинэ'; }).length : 0, g = bnavGroup(shellView);
  var L = [['home', 'Нүүр', 'home'], ['sale', 'Зарах', 'bag']].concat(BIZ.orders ? [['orders', 'Захиалга', 'truck']] : []).concat([['stock', 'Бараа', 'box'], ['more', 'Бусад', 'dots']]);
  el.style.setProperty('--bn', L.length);
  el.innerHTML = L.map(function (x) { return '<button type="button" class="' + (g === x[0] ? 'on' : '') + '" onclick="bnavGo(\'' + x[0] + '\')"' + (g === x[0] ? ' aria-current="page"' : '') + '>' + nic(x[2]) + '<span>' + x[1] + '</span>' + (x[0] === 'orders' && nNew ? '<i>' + nNew + '</i>' : '') + '</button>'; }).join('');
}
function bnavGo(k) { if (k === 'sale') { openSale(); return; } showView(k); }
function myToday() {   // зөвхөн өөрийн өнөөдрийн борлуулалт (удирдлагын нууц мэдээлэл биш)
  var t = { sum: 0, cash: 0, card: 0, bank: 0, bills: {} };
  todayRecords().forEach(function (r) { if (r.type !== 'sale' || r.staff !== staffName) return; var a = Number(r.amount) || 0; t.sum += a; if (r.pay === 'Бэлэн') t.cash += a; else if (r.pay === 'Карт') t.card += a; else t.bank += a; if (a > 0) t.bills[billKey(r)] = 1; });
  t.n = Object.keys(t.bills).length; return t;
}
var homeBoost = null, homeBoostAt = 0;
try { var hb0 = load('nb_home_boost_' + BIZ_KEY, null); if (hb0 && hb0.d) { homeBoost = hb0.d; homeBoost._at = hb0.at; } } catch (e) {}   // MASTER 2026 (U-25): офлайнд сүүлийн мэдээ
function homeBoostLoad() {
  if (!BIZ.boost || !API_URL || !session || !session.token || Date.now() - homeBoostAt < 5 * 60000) return; homeBoostAt = Date.now();
  postJSON({ type: 'staff_boost', token: session.token, op: 'state' }, function (err, d) { if (!err && d && d.status === 'ok') { homeBoost = d; homeBoost.st = d.budget ? d.budget.state : ''; try { save('nb_home_boost_' + BIZ_KEY, { at: Date.now(), d: { left: d.left, leftUsd: d.leftUsd, st: homeBoost.st } }); } catch (e) {} if (shellView === 'home') renderHome(); } });
}
function homeTile(k, label, ic, badge) { return '<button type="button" class="home-tile" onclick="homeAct(\'' + k + '\')">' + nic(ic) + '<span>' + label + '</span>' + (badge ? '<i>' + badge + '</i>' : '') + '</button>'; }
function renderHome() {
  var el = $('homeMain'); if (!el) return;
  homeBoostLoad();
  var t = myToday(), closed = todayRecords().some(function (r) { return r.type === 'close'; }), q = load(LS_QUEUE, []).length;
  var newO = typeof orders !== 'undefined' ? orders.filter(function (o) { return o.status === 'Шинэ'; }) : [], web = newO.filter(function (o) { return o.staff === 'Вэб захиалга'; }).length;
  var tasksN = (typeof myTasks !== 'undefined' ? myTasks : []).filter(function (x) { return x.status === 'Шинэ' && x.kind !== 'Ажилтнаас' && !/\(AI\)/.test(String(x.from || '')); }).length;
  var tiles = (BIZ.orders ? homeTile('orders', 'Захиалга', 'truck', newO.length) : '') + homeTile('exp', 'Зарлага', 'out') + homeTile('req', 'Мөнгөний хүсэлт', 'send') + (BIZ.boost ? homeTile('boost', 'Boost', 'mega') : '') +
    homeTile('stock', 'Үлдэгдэл', 'box') + homeTile('count', 'Тооллого', 'clip') + homeTile('close', 'Касс хаах', 'lock') + homeTile('tasks', 'Даалгавар', 'task', tasksN);
  var bl = homeBoost && homeBoost.st && homeBoost.st !== 'open' ? ({ none: 'Төсөв батлагдаагүй', zero: '$0 баталсан', exhausted: 'Төсөв дууссан', over: 'Төсөв хэтэрсэн' }[homeBoost.st] || '') : homeBoost && homeBoost.left != null ? (homeBoost.leftUsd != null ? '$' + (Math.round(homeBoost.leftUsd * 100) / 100) + ' · ' : '') + fmt(homeBoost.left) : '';   // v2: батлагдаагүйг $0 гэж харуулахгүй
  var mgC = homeMgCard();
  el.innerHTML = '<div class="home"><div class="home-col">' +
    '<div class="home-hello"><small>Өнөөдөр · ' + esc(todayStr()) + '</small><b>Сайн байна уу, ' + esc(staffName) + '</b></div>' +
    '<button type="button" class="home-sell" onclick="openSale()"><span style="display:flex;align-items:center;gap:12px">' + nic('bag') + 'Борлуулалт хийх</span>' + nic('chev') + '</button>' +
    '<div class="home-tiles">' + tiles + '</div>' +
    (q ? '<div class="n-note"><b>' + q + ' бүртгэл илгээгдээгүй.</b> Утсанд хадгалагдсан, интернэт орохоор өөрөө илгээгдэнэ.</div>' : '') +
    '</div><div class="home-col">' + homeNoCodeCard() + mgC +
    '<div class="home-card"><h3>Миний өнөөдрийн борлуулалт <button type="button" class="home-link" onclick="showView(\'dash\')">' + t.n + ' баримт ›</button></h3><div class="home-amt">' + fmt(t.sum) + '</div>' +
    '<div class="home-split"><div><small>Бэлэн</small><span class="v">' + fmt(t.cash) + '</span></div><div><small>Карт</small><span class="v">' + fmt(t.card) + '</span></div><div><small>Данс, бусад</small><span class="v">' + fmt(t.bank) + '</span></div></div></div>' +
    '<div class="home-card" style="padding:4px 16px">' +
    '<button type="button" class="home-row" onclick="homeAct(\'close\')"><span class="ic">' + nic('lock') + '</span><span class="g">Ажлын төлөв<small>' + (closed ? 'Өнөөдрийн касс хаагдсан' : 'Касс хаагдаагүй') + '</small></span><span class="n-badge ' + (closed ? 'ok' : 'warn') + '">' + (closed ? 'Хаасан' : 'Нээлттэй') + '</span></button>' +
    (BIZ.orders ? '<button type="button" class="home-row" onclick="homeAct(\'orders\')"><span class="ic">' + nic('truck') + '</span><span class="g">Хүлээгдэж буй захиалга<small>' + newO.length + ' шинэ' + (web ? ' · ' + web + ' вэбээс' : '') + '</small></span>' + nic('chev') + '</button>' : '') +
    (BIZ.boost ? '<button type="button" class="home-row" onclick="homeAct(\'boost\')"><span class="ic">' + nic('mega') + '</span><span class="g">Boost төсвийн үлдэгдэл<small>' + (bl ? bl + (homeBoost && homeBoost._at && !navigator.onLine ? ' · офлайн (' + new Date(homeBoost._at).toTimeString().slice(0, 5) + '-ийн)' : '') : (navigator.onLine ? 'Ачаалж байна…' : 'Офлайн — интернэт орвол шинэчлэгдэнэ')) + '</small></span>' + nic('chev') + '</button>' : '') +
    (typeof qtOn === 'function' && qtOn(BIZ_KEY) ? '<button type="button" class="home-row" onclick="showView(\'quote\')"><span class="ic">' + nic('clip') + '</span><span class="g">Үнийн санал<small>Харилцагчид PDF бэлдэж илгээх</small></span>' + nic('chev') + '</button>' : '') +   // эзэн 12-01 «үнийн санал алга» — нүүрнээс шууд
    '</div>' + (typeof zvHomeCard === 'function' ? zvHomeCard() : '') + '</div></div>';   // «Өнөөдрийн шалгах хуудас» (zaavar.js) — чагт зөвхөн энэ төхөөрөмжид, өнөөдөр
}
// «Буухиад бүртгэгдээгүй захиалга (N)» (2026-12-03, O1795858745378): «Буухиад өгсөн» боловч Буухиагийн кодгүй — хүргэлт үүсээгүй, жолооч ирэхгүй. Юу ч бичихгүй.
function homeNoCodeCard() {
  if (!BIZ.orders || typeof ebNoCode !== 'function' || typeof orders === 'undefined') return '';
  var L = orders.filter(ebNoCode); if (!L.length) return '';
  return '<div class="home-card" style="border-left:4px solid var(--st-bad,#C93636)"><h3 style="color:var(--st-bad,#C93636)">⚠ Буухиад бүртгэгдээгүй захиалга (' + L.length + ')' +
    ' <button type="button" class="home-link" onclick="showView(\'orders\',\'new\')">Дахин илгээх ›</button></h3>' +
    '<p class="muted" style="margin:0 0 4px;font-size:12.5px">«Буухиад өгсөн» гэсэн боловч Буухиад хүргэлт үүсээгүй (кодгүй) — жолооч ирэхгүй. «Дахин илгээх» дарна уу.</p>' +
    L.slice(0, 6).map(function (o) { var w = ebFailWhy(o);
      return '<div style="padding:6px 0;border-top:1px solid var(--line,#E5E7EB)"><b>' + esc(o.phone) + '</b>' + (o.customer ? ' <small class="muted">' + esc(o.customer) + '</small>' : '') +
        '<small class="muted" style="display:block">' + esc((typeof ordItemsText === 'function' ? ordItemsText(o) + ' · ' : '') + fmt(o.amount)) + '</small>' + (w ? '<small style="display:block;color:var(--st-bad,#C93636)">' + esc(w) + '</small>' : '') + '</div>'; }).join('') +
    (L.length > 6 ? '<small class="muted">+' + (L.length - 6) + ' захиалга</small>' : '') + '</div>';
}
// «Мөнгө нь ороогүй захиалга (N)» (эзэн 2026-11-28): хүргэгдсэн ч мөнгө нь ороогүй — хэрэглэгч рүү залгах утас, хэд хоног болсон.
// Зөвхөн захиалгын мэдээлэл (утас, нэр, дүн) — банкны үлдэгдэл, ашиг харуулахгүй. Юу ч бичихгүй.
function homeMgCard() {
  if (!BIZ.orders || typeof ordMgList !== 'function') return '';
  var L = ordMgList(); if (!L.length) return '';   // Буухиагийн мэдээ — сүүлд татсан жагсаалт (нүүрээс шинээр татахгүй: татах үед сервер төлөв бичдэг)
  var O = {}; orders.forEach(function (o) { O[o.id] = o; });
  return '<div class="home-card mg-card" style="border-left:4px solid var(--st-bad,#C93636)"><h3 style="color:var(--st-bad,#C93636)">Мөнгө нь ороогүй захиалга (' + L.length + ')' +
    ' <button type="button" class="home-link" onclick="showView(\'orders\',\'mg\')">Бүгдийг харах ›</button></h3>' +
    '<p class="muted" style="margin:0 0 4px;font-size:12.5px">Хүргэгдсэн боловч мөнгө нь ороогүй. Хэрэглэгч рүү залгаж төлбөрийг асууна уу' + (L.some(function (m) { return m.ask; }) ? '; «Буухиагаас лавла» гэснийг удирдлагад хэлнэ үү' : '') + '.</p>' +
    L.slice(0, 8).map(function (m) {
      var o = O[m.id] || {}, x = typeof ordEbX === 'function' ? ordEbX(o) : null, ph = String(m.phone || '').replace(/\D/g, '');
      return '<div class="mg-row" style="display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-top:1px solid var(--line,#E5E7EB)">' +
        '<span style="flex:1;min-width:0">' + (ph ? '<a href="tel:' + esc(ph) + '" style="font-weight:700;font-size:15px;text-decoration:none;color:inherit" title="Залгах">📞 ' + esc(m.phone) + '</a>' : '<b>' + esc(m.phone || '—') + '</b>') +
        (o.customer ? ' <small class="muted">' + esc(o.customer) + '</small>' : '') + '<small class="muted" style="display:block">' + esc(typeof ordItemsText === 'function' ? ordItemsText(o) : '') + ' · ' + esc(String(m.since).slice(5).replace('-', '/')) + '</small>' +
        mgTag(m, true) + (m.ask && x && (x.driver || x.dphone) ? '<small class="muted" style="display:block">Жолооч: ' + esc([x.driver, x.dphone ? '💬 ' + x.dphone : ''].filter(Boolean).join(' · ')) + '</small>' : '') + '</span>' +
        '<b class="num" style="white-space:nowrap;color:var(--st-bad,#C93636)">' + fmt(m.amt) + '</b></div>';
    }).join('') + (L.length > 8 ? '<small class="muted">+' + (L.length - 8) + ' захиалга — «Бүгдийг харах»</small>' : '') + '</div>';
}
function homeAct(k) {
  if (k === 'orders') showView('orders'); else if (k === 'exp') openExpense('cash'); else if (k === 'req') openExpense('req'); else if (k === 'boost') showView('boost');
  else if (k === 'stock') showView('stock'); else if (k === 'count') showView('count'); else if (k === 'close') openClose();
  else if (k === 'tasks') { var b = $('homeTasks'); if (b && b.textContent.trim()) b.scrollIntoView({ behavior: 'smooth', block: 'start' }); else toast('Удирдлагаас ирсэн даалгавар алга'); }
}
function renderMore() {
  var el = $('moreView'); if (!el) return;
  var row = function (fn, ic, t, s) { return '<button type="button" class="home-row" onclick="' + fn + '"><span class="ic">' + nic(ic) + '</span><span class="g">' + t + (s ? '<small>' + s + '</small>' : '') + '</span>' + nic('chev') + '</button>'; };
  var others = (session && session.bizes || []).filter(function (b) { return b !== BIZ_KEY && BUSINESSES[b] && !BUSINESSES[b].hidden; });
  el.innerHTML = '<div class="more-list">' +
    (typeof zvRender === 'function' ? row("showView('guide')", 'book', 'Заавар', 'Өдөр бүрийн ажил, шалгах хуудас') : '') +   // хамгийн дээр (эзэн 2026-11-28)
    row("showView('dash')", 'receipt', 'Борлуулалтын баримт, түүх', 'Өнөөдрийн баримт, буцаалт, өмнөх өдрүүд') +
    row("showView('req')", 'send', 'Зардал, мөнгөний хүсэлт', 'Кассаас зардал, хүсэлтийн төлөв') +
    (BIZ.boost ? row("showView('boost')", 'mega', 'Boost', 'Долоо хоногийн төсөв') : '') +
    (typeof qtOn === 'function' && qtOn(BIZ_KEY) ? row("showView('quote')", 'clip', 'Үнийн санал', 'Харилцагчид PDF бэлдэж илгээх') : '') +
    row("openClose()", 'lock', 'Касс хаах', '') +
    row("showView('recv')", 'in', 'Бараа ирсэн, карго', '') +
    row("showView('research')", 'idea', 'Шинэ барааны судалгаа', '') +
    (typeof shopStaffOn === 'function' && shopStaffOn() ? row("showView('web')", 'web', 'Вэб дэлгүүр', 'Зураг, тайлбар') : '') +
    others.map(function (b) { return row("location.href='" + b + ".html'", 'store', esc(BUSINESSES[b].name), 'Өөр дэлгүүр рүү шилжих'); }).join('') +
    row('logout()', 'exit', 'Гарах', esc(staffName) + (isManager ? ' · менежер' : '')) + '</div>';
}
function stockTabsSync(v) {
  var el = $('stockTabs'); if (!el) return;
  if (!/^(stock|count|recv)$/.test(v)) { el.style.display = 'none'; return; }
  el.innerHTML = [['stock', 'Үлдэгдэл'], ['count', 'Тооллого'], ['recv', 'Бараа ирсэн']].map(function (x) { return '<button type="button" class="' + (v === x[0] ? 'on' : '') + '" onclick="showView(\'' + x[0] + '\')">' + x[1] + '</button>'; }).join('');
}
function netPill() {
  var tr = document.querySelector('#main .top .right'); if (!tr) return;
  var p = $('netPill'); if (!p) { p = document.createElement('button'); p.type = 'button'; p.id = 'netPill'; p.className = 'netp'; p.onclick = function () { var q = load(LS_QUEUE, []).length; if (q && navigator.onLine) flushQueue(); toast(navigator.onLine ? (q ? q + ' бүртгэл илгээж байна…' : 'Онлайн — бүх бүртгэл илгээгдсэн') : 'Интернэтгүй — бүртгэл утсанд хадгалагдаж, интернэт орохоор өөрөө илгээгдэнэ'); }; tr.insertBefore(p, tr.firstChild); }
  var q = load(LS_QUEUE, []).length, on = navigator.onLine;
  p.className = 'netp' + (on ? '' : ' off'); p.setAttribute('aria-label', (on ? 'Онлайн' : 'Офлайн') + (q ? ', ' + q + ' илгээгдээгүй' : ''));
  p.innerHTML = '<i class="d"></i><span class="t">' + (on ? 'Онлайн' : 'Офлайн') + '</span>' + (q ? ' <b>' + q + '</b>' : '');
}
window.addEventListener('online', netPill); window.addEventListener('offline', netPill);

// ── Boost төсөв: удирдлагаас ирсэн төсөв (BGT-…) дээр ямар бараа хэрхэн boost хийснээ бичнэ (зөвхөн бүртгэл — журналд бичигдэхгүй) ──
// Мөр бүр: нэг эсвэл олон бараа, $ дүн (олон бараатай бол тэнцүү хуваана), төрөл (poster / reel), эхэлсэн / дууссан огноо.
// Бичлэг бүр: biz = төсвийн компани, date = эхэлсэн өдөр, qty = хоног, price = $, unit = USD, amount = ≈₮ (төсвийн ₮ × $ хувь), note = төрөл, bill = төсвийн дугаар.
// Төсөв банкаар төлөгдөхөд удирдлага тулгана (Дт 7120 #BGT:…).
var bbData = { budgets: [], rows: [] }, bbLoaded = false, bbCur = null, bbOldOn = false, BOOST_KINDS = ['poster', 'reel'];   // bbOldOn — хуучин BGT дэлгэц нээлттэй (хоцорсон хариу шинэ дэлгэцийг дарахгүй)
function boostCoName(k) { return ({ cozy: 'Cozy', meat: 'Мах', travel: 'NOMAAD' })[k] || (BUSINESSES[k] || {}).name || k; }
function boostAddDays(s, n) { var d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return todayStr(d); }
function boostProds(biz) {   // тухайн компанийн барааны нэрс (өөрийн дэлгүүр — Sheet-ийн жагсаалт)
  return (biz === BIZ_KEY ? products : (BUSINESSES[biz].products || [])).filter(function (p) { return !isNonGoods(p.name); }).map(function (p) { return p.name; });
}
function bbTo(b) { return boostAddDays(b.from, Math.max(1, Number(b.days) || 1) - 1); }
function bbAmt(b) { return [b.mnt ? fmt(b.mnt) : '', b.usd ? '$' + b.usd : ''].filter(Boolean).join(' · '); }
function bbMine(id) {   // серверийн задаргаа + энэ төхөөрөмжөөс илгээгдээгүй мөр
  var L = bbData.rows.filter(function (r) { return r.bill === id; }), seen = {};
  L.forEach(function (r) { seen[r.id] = 1; });
  load(LS_REC, []).forEach(function (r) { if (r.type === 'boost' && r.bill === id && !seen[r.id]) L.push(r); });
  return L;
}
function loadBoostBud() {
  if (!API_URL || !session || !session.token) { bbLoaded = true; return; }
  fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ type: 'boost_bud', token: session.token }) })
    .then(function (r) { return r.json(); })
    .then(function (d) { bbLoaded = true; if (d && d.status === 'ok') bbData = { budgets: d.budgets || [], rows: d.rows || [] }; if (shellView === 'boost' && !bbCur && bbOldOn) bbDraw(); })
    .catch(function () { bbLoaded = true; if (shellView === 'boost' && !bbCur && bbOldOn) bbDraw(); });
}
function renderBoostOld() {   // хуучин BGT төсөв (түүх)
  if (load('nb_boost_reset', '') !== BOOST_RESET) { save(LS_REC, load(LS_REC, []).filter(function (r) { return r.type !== 'boost'; })); save('nb_boost_reset', BOOST_RESET); }   // шинээр эхэлсэн
  $('bbForm').style.display = 'none'; $('bbList').style.display = '';
  bbCur = null; bbOldOn = true; bbDraw(); loadBoostBud();
}
function bbDraw() {
  $('bbForm').style.display = 'none'; $('bbList').style.display = '';
  var t = todayStr(), L = bbData.budgets.slice().sort(function (a, b) { return a.from < b.from ? 1 : -1; });
  var top = '<div class="card"><small class="muted" style="display:block">Энд зөвхөн 2026-11 хүртэл удирдлагын гаргасан хуучин төсөвт задаргаа бичнэ. Шинэ Boost бол «＋ Шинэ Boost».</small><button class="btn" style="margin-top:8px" onclick="renderBoost()">‹ Boost руу буцах</button></div>';   // эзэн 2026-11-30: ажилтан хуучин задаргаа руу орж шинэ boost нэмж чадахгүй байсан
  $('bbList').innerHTML = top + (!bbLoaded && !L.length ? '<div class="card muted">Ачаалж байна…</div>' : L.length ? L.map(function (b) {
    var R0 = bbMine(b.id), usd = Math.round(R0.reduce(function (a, r) { return a + (Number(r.price) || 0); }, 0) * 100) / 100, to = bbTo(b);
    var per = to < t ? 'Дууссан' : b.from > t ? 'Эхлээгүй' : '<span style="color:var(--green)">Явж байна</span>';
    var left = b.usd ? Math.round((b.usd - usd) * 100) / 100 : null;
    return '<div class="card"><div style="display:flex;justify-content:space-between;align-items:baseline"><b>' + esc(b.id) + '</b><span class="amt">' + bbAmt(b) + '</span></div>' +
      '<small class="muted" style="display:block">' + b.from.slice(5) + ' – ' + to.slice(5) + ' · ' + b.days + ' хоног · ' + per + (b.note ? ' · ' + esc(b.note) : '') + '</small>' +
      (R0.length ? '<div style="margin-top:6px">' + R0.map(function (r) {
        return '<small style="display:block">' + esc(r.item) + ' · $' + r.price + (r.note ? ' · ' + esc(r.note) : '') + ' · ' + String(r.date).slice(5) + ' – ' + boostAddDays(r.date, Math.max(1, Number(r.qty) || 1) - 1).slice(5) + (r.staff && r.staff !== staffName ? ' · ' + esc(r.staff) : '') + '</small>'; }).join('') +
        '<small style="display:block;margin-top:4px"><b>Бичсэн $' + usd + '</b>' + (left !== null ? (left > 0.004 ? ' · үлдсэн $' + left : left < -0.004 ? ' · <span style="color:var(--red)">$' + (-left) + ' хэтэрсэн</span>' : ' · бүгдийг задалсан') : '') + '</small></div>' : '<p class="muted" style="margin:6px 0 0">Задаргаа бичээгүй байна</p>') +
      '<button class="btn" style="margin-top:8px" onclick="bbOpen(' + esc(JSON.stringify(b.id)) + ')">' + (R0.length ? '+ Задаргаа нэмэх' : 'Задаргаа бичих') + '</button></div>';
  }).join('') : '<div class="card muted">Хуучин төсөв алга.</div>');
}
function bbOpen(id) {
  var b = bbData.budgets.filter(function (x) { return x.id === id; })[0]; if (!b) return;
  bbCur = { b: b, rows: [] }; bbRowAdd();
}
function bbRowAdd() {
  var b = bbCur.b, last = bbCur.rows[bbCur.rows.length - 1];
  bbCur.rows.push({ items: [], usd: '', kind: last ? last.kind : 'poster', from: last ? last.from : b.from, to: last ? last.to : bbTo(b) });
  bbFormDraw();
}
function bbRowDel(i) { bbCur.rows.splice(i, 1); if (!bbCur.rows.length) bbRowAdd(); else bbFormDraw(); }
function bbSet(i, k, v) { var r = bbCur.rows[i]; if (!r) return; r[k] = v; if (k === 'kind') bbFormDraw(); else bbCalc(); }
function bbItemAdd(i, el) {   // жагсаалтаас сонгосон бараа чип болж нэмэгдэнэ — нэг мөрөнд олон бараа
  var v = el.value.trim(), r = bbCur.rows[i]; if (!r || !v) return;
  if (boostProds(bbCur.b.biz).indexOf(v) < 0) return;
  if (r.items.indexOf(v) < 0) r.items.push(v);
  bbFormDraw();
  var nx = document.getElementById('bbIn' + i); if (nx) nx.focus();
}
function bbItemDel(i, j) { bbCur.rows[i].items.splice(j, 1); bbFormDraw(); }
function bbFormDraw() {
  var b = bbCur.b;
  $('bbList').style.display = 'none'; $('bbForm').style.display = '';
  $('bbForm').innerHTML = '<div style="display:flex;justify-content:space-between;align-items:baseline"><b>' + esc(b.id) + ' задаргаа</b><span class="muted">' + bbAmt(b) + '</span></div>' +
    '<small class="muted" style="display:block">' + b.from + ' – ' + bbTo(b) + ' · ' + b.days + ' хоног</small>' +
    bbCur.rows.map(function (r, i) {
      return '<div class="card" style="margin:8px 0;padding:10px;background:var(--bg-2,#F9FAFB)">' +
        '<div style="display:flex;justify-content:space-between;align-items:center"><b>' + (i + 1) + '-р мөр</b><button class="chip" style="padding:4px 10px" onclick="bbRowDel(' + i + ')">×</button></div>' +
        '<label>Бараа (олныг сонгож болно)</label>' +
        (r.items.length ? '<div class="chips" style="margin-bottom:6px">' + r.items.map(function (n, j) { return '<button class="chip on" style="padding:6px 10px" onclick="bbItemDel(' + i + ',' + j + ')">' + esc(n) + ' ×</button>'; }).join('') + '</div>' : '') +
        '<input id="bbIn' + i + '" list="bbDl" placeholder="Бараа хайж сонгох…" autocomplete="off" onchange="bbItemAdd(' + i + ',this)">' +
        '<div style="display:flex;gap:6px"><div style="flex:1"><label>Зарцуулсан ($)</label><input type="number" inputmode="decimal" min="0" step="0.01" value="' + esc(r.usd) + '" oninput="bbSet(' + i + ',\'usd\',this.value)"></div>' +
        '<div style="flex:1"><label>Төрөл</label><div class="chips">' + BOOST_KINDS.map(function (k) { return '<button class="chip' + (r.kind === k ? ' on' : '') + '" style="padding:8px 12px" onclick="bbSet(' + i + ',\'kind\',\'' + k + '\')">' + k + '</button>'; }).join('') + '</div></div></div>' +
        '<div style="display:flex;gap:6px"><div style="flex:1"><label>Эхэлсэн</label><input type="date" value="' + esc(r.from) + '" onchange="bbSet(' + i + ',\'from\',this.value)"></div>' +
        '<div style="flex:1"><label>Дууссан</label><input type="date" value="' + esc(r.to) + '" onchange="bbSet(' + i + ',\'to\',this.value)"></div></div>' +
        (r.items.length > 1 ? '<small class="muted">$ дүнг ' + r.items.length + ' бараанд тэнцүү хуваана</small>' : '') + '</div>';
    }).join('') +
    '<datalist id="bbDl">' + boostProds(b.biz).map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>' +
    '<button class="btn ghost" onclick="bbRowAdd()">+ Мөр нэмэх</button>' +
    '<p class="muted" id="bbCalc" style="margin-top:8px"></p>' +
    '<div style="display:flex;gap:6px;margin-top:6px"><button class="btn" onclick="bbSaveRows()">Хадгалах</button><button class="btn ghost" onclick="renderBoostOld()">Буцах</button></div>';
  bbCalc();
}
function bbCalc() {
  var b = bbCur.b, done = bbMine(b.id).reduce(function (a, r) { return a + (Number(r.price) || 0); }, 0);
  var now = bbCur.rows.reduce(function (a, r) { return a + (parseFloat(r.usd) || 0); }, 0), f = function (v) { return '$' + Math.round(v * 100) / 100; };
  $('bbCalc').innerHTML = 'Энэ удаа ' + f(now) + (done ? ' · өмнө бичсэн ' + f(done) : '') + (b.usd ? ' · төсөв ' + f(b.usd) + (done + now > b.usd + 0.004 ? ' — <span style="color:var(--red)">' + f(done + now - b.usd) + ' хэтэрнэ</span>' : ' · үлдэх ' + f(b.usd - done - now)) : '');
}
function bbDays(r) { return Math.round((new Date(r.to + 'T00:00:00') - new Date(r.from + 'T00:00:00')) / 864e5) + 1; }
function bbSaveRows() {
  var b = bbCur.b, rows = bbCur.rows;
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i], n = (i + 1) + '-р мөр: ';
    if (!r.items.length) { toast(n + 'барааг жагсаалтаас сонгоно уу'); return; }
    if (!(parseFloat(r.usd) > 0)) { toast(n + '$ дүнгээ бичнэ үү'); return; }
    if (!r.from || !r.to) { toast(n + 'эхэлсэн, дууссан огноогоо сонгоно уу'); return; }
    if (r.to < r.from) { toast(n + 'дууссан огноо эхэлснээс өмнө байна'); return; }
  }
  if (!API_URL || !session) { toast('Сервертэй холбогдоогүй байна'); return; }
  var usd = rows.reduce(function (a, r) { return a + (parseFloat(r.usd) || 0); }, 0), done = bbMine(b.id).reduce(function (a, r) { return a + (Number(r.price) || 0); }, 0);
  var over = b.usd && done + usd > b.usd + 0.004 ? '\n\nАнхаар: төсвөөс $' + Math.round((done + usd - b.usd) * 100) / 100 + ' хэтэрч байна.' : '';
  ptConfirm('Төсөв ' + b.id + ' задаргаа\n' + rows.map(function (r) { return r.items.join(', ') + ' · $' + r.usd + ' · ' + r.kind; }).join('\n') + over + '\n\nХадгалах уу?', function () {
  var list = [];
  rows.forEach(function (r) {
    var cents = Math.round((parseFloat(r.usd) || 0) * 100), k = r.items.length, each = Math.floor(cents / k);
    r.items.forEach(function (it, j) {
      var u = (j === k - 1 ? cents - each * (k - 1) : each) / 100;
      list.push({ type: 'boost', biz: b.biz, start: r.from, item: it, amount: b.usd && b.mnt ? Math.round(b.mnt * u / b.usd) : 0, price: u, unit: 'USD', qty: bbDays(r), bill: b.id, note: r.kind });
    });
  });
  addRecords(list);
  toast('✓ ' + b.id + ' задаргаа бичигдлээ');
  renderBoostOld();
});
}

// ── Барааны үлдэгдэл (ажилтны хуудас): нөөц + хараахан борлуулалт болоогүй («Шинэ») захиалгад байгаа тоо ──
var stkQ = '';
function pendingGoods() {   // «Шинэ» захиалгын бараа — «Буухиад өгсөн» болтол нөөцөөс хасагдаагүй
  var m = {};
  if (typeof orders === 'undefined' || typeof ordItems !== 'function') return m;
  orders.forEach(function (o) {
    if (o.status !== 'Шинэ' || /^yes:/.test(o.saleDone || '')) return;   // «Буухиад өгсөн» болсон нь аль хэдийн борлуулагдаж нөөцөөс хасагдсан
    ordItems(o).forEach(function (i) { if (isNonGoods(i.name)) return; m[i.name] = (m[i.name] || 0) + (Number(i.qty) || 1); });
  });
  return m;
}
function renderStockPage() {
  var el = $('stockList'); if (!el) return;
  var pend = pendingGoods(), names = {};
  products.forEach(function (p) { names[p.name] = 1; });
  Object.keys(stock || {}).forEach(function (k) { names[k] = 1; });
  Object.keys(pend).forEach(function (k) { names[k] = 1; });
  var q = stkQ.toLowerCase().trim();
  var hasWh = Object.keys(stock || {}).some(function (k) { return Number((stock[k] || {}).wh) > 0; }), hasOrd = BIZ.orders;   // агуулахад огт бараагүй бол баганыг нууна
  var rows = Object.keys(names).filter(function (n) { return !isNonGoods(n) && (!q || n.toLowerCase().indexOf(q) >= 0); }).sort().map(function (n) {
    var s = (stock && stock[n]) || { shop: 0, wh: 0 }, p = pend[n] || 0, can = Math.round(((Number(s.shop) || 0) - p) * 1000) / 1000;
    return '<tr><td>' + esc(n) + '</td><td class="num">' + (s.shop || 0) + '</td>' + (hasOrd ? '<td class="num">' + (p || '<span class="muted">0</span>') + '</td>' : '') +
      '<td class="num"><b' + (can < 0 ? ' style="color:var(--red)"' : '') + '>' + can + '</b></td>' + (hasWh ? '<td class="num">' + (s.wh || 0) + '</td>' : '') + '</tr>';
  });
  el.innerHTML = npBlock() + (stock || Object.keys(pend).length
    ? '<table class="rep-t"><tr><th>Бараа</th><th class="num">Дэлгүүр</th>' + (hasOrd ? '<th class="num" title="«Шинэ» захиалгад байгаа">Захиалгад</th>' : '') + '<th class="num">Зарж болох</th>' + (hasWh ? '<th class="num">Агуулах</th>' : '') + '</tr>' + rows.join('') + '</table>'
    : '<p class="muted">Үлдэгдэл бүртгэгдээгүй байна.</p>');
}
// ── Шинэ барааны зарах үнэ (эзэн 2026-11-28: зөвхөн менежер — Батжаргал, Содхүү; ажилтны хуудаснаас, НЭГ удаа; солих бол эзэн) ──
// Ирсэн (үлдэгдэлд байгаа) боловч үнэгүй бараа. Сервер staff_newprice дахин шалгана: менежер, ₮0, үлдэгдэлд байгаа бараа л.
function npList() {
  if (!isManager || !stock) return [];
  var pr = {}; (BIZ.products || []).concat(sheetProducts || []).forEach(function (p) { var k = String(p.name || '').toLowerCase(); pr[k] = Math.max(pr[k] || 0, Number(p.price) || 0); });
  return Object.keys(stock).filter(function (n) { var x = stock[n] || {}; return !isNonGoods(n) && (Number(x.shop) || 0) + (Number(x.wh) || 0) > 0 && !(pr[n.toLowerCase()] > 0); }).sort();
}
function npBlock() {
  var L = npList(); if (!L.length) return '';
  return '<div style="border:1px solid var(--line, #ddd);border-radius:10px;padding:10px;margin-bottom:12px"><b>Үнэ оруулаагүй шинэ бараа (' + L.length + ')</b>' +
    '<p class="muted" style="font-size:12.5px;margin:4px 0 8px">Зарах үнийг Анужинтай тохироод НЭГ удаа бичнэ — дараа нь солих бол Анужин солино. Дараа нь «Вэб дэлгүүр»-т ангилал, 2–3 зураг, богино тайлбар нэмнэ.</p>' +
    L.map(function (n, i) { return '<div style="display:flex;gap:8px;align-items:center;margin:6px 0"><span style="flex:1">' + esc(n) + '</span>' +
      '<input id="npP' + i + '" type="number" min="1" inputmode="numeric" placeholder="Зарах үнэ ₮" style="width:120px;margin:0" oninput="npArm(-1)">' +
      '<button class="btn" id="npB' + i + '" style="width:auto;margin:0;padding:6px 12px" onclick="npSave(' + i + ')">Хадгалах</button></div>'; }).join('') + '</div>';
}
var npArmed = -1, npSending = false;
function npArm(i) { if (npArmed >= 0 && $('npB' + npArmed)) $('npB' + npArmed).textContent = 'Хадгалах'; npArmed = i; }
function npSave(i) {
  var n = npList()[i], v = Math.round(Number(($('npP' + i) || {}).value) || 0);
  if (!n) return;
  if (!(v > 0)) { toast('Зарах үнээ бичнэ үү'); return; }
  if (npArmed !== i) { npArm(i); $('npB' + i).textContent = fmt(v) + ' — тийм үү?'; return; }   // 2 дахь даралтаар хадгална (дараа нь солихгүй)
  if (npSending || !API_URL || !session) return;
  npSending = true; $('npB' + i).disabled = true;
  postJSON({ type: 'staff_newprice', token: session.token, name: n, price: v, unit: unitShort(BIZ.unit) }, function (err, d) {
    npSending = false; npArmed = -1;
    if (err || !d || d.status !== 'ok') { if ($('npB' + i)) { $('npB' + i).disabled = false; $('npB' + i).textContent = 'Хадгалах'; }
      toast(d && d.error === 'price_owner' ? 'Энэ бараа аль хэдийн үнэтэй — солих бол Анужин солино' : d && d.error === 'role' ? 'Зөвхөн менежер үнэ оруулна' : d && d.error === 'auth' ? 'Дахин нэвтэрнэ үү' : 'Хадгалж чадсангүй — дахин оролдоно уу'); return; }
    sheetProducts = (sheetProducts || []).filter(function (x) { return String(x.name).toLowerCase() !== n.toLowerCase(); }).concat([{ name: d.name || n, price: v, unit: unitShort(BIZ.unit) }]);
    save(LS_PROD, sheetProducts); products = mergeProducts(BIZ.products, sheetProducts);
    toast(n + ' — зарах үнэ ' + fmt(v) + ' хадгалагдлаа'); renderStockPage(); loadProducts();
  });
}
// ── Бараа ──
// Үндсэн жагсаалт config.js / products.js-д (БҮНА кодтой), Sheet-ийн "Бараа" хуудас үнэ/нэгжийг давхарлаж, шинэ бараа нэмнэ.
// Удирдлагаас засварласан үнэ, нэгж, ангилал, БҮНА давхарлана; «Идэвхгүй» болгосон бараа жагсаалтаас нуугдана.
function mergeProducts(base, extra) {
  var list = base.map(function (p) { return { name: p.name, unit: unitShort(p.unit), price: p.price, cls: p.cls, cat: p.cat || '' }; });
  var byName = {};
  list.forEach(function (p) { byName[p.name.toLowerCase()] = p; });
  (extra || []).forEach(function (x) {
    var p = byName[String(x.name).toLowerCase()];
    if (!p) { p = { name: x.name, unit: unitShort(BIZ.unit), price: 0, cls: '', cat: '' }; list.push(p); byName[String(x.name).toLowerCase()] = p; }
    if (x.price) p.price = x.price;
    if (x.unit) p.unit = unitShort(x.unit);
    if (x.cls) p.cls = x.cls;
    if (x.cat) p.cat = x.cat;
    p.off = !!x.off;
  });
  return list.filter(function (p) { return !p.off; });
}
function loadProducts() {
  if (!API_URL) return;
  jsonp({ action: 'products', biz: BIZ_KEY }, function (err, data) {
    if (err || !data || !data.products) return;
    sheetProducts = data.products;
    save(LS_PROD, sheetProducts);
    if (data.payInfo !== undefined) save('nb_payinfo_' + BIZ_KEY, data.payInfo);   // захиалгын төлбөрийн мессежид
    if (data.notices) { save('nb_notice_' + BIZ_KEY, data.notices); noticeShow(); }   // удирдлагын санамж
    if (data.mg) save('nb_mg_' + BIZ_KEY, data.mg);   // «Мөнгө ороогүй» — удирдлагын журналаас тооцоолсон жагсаалт (ажилтан удирдлагатай ижил харна)
    save('nb_sp_' + BIZ_KEY, !!data.storepay); spShowBtn();   // StorePay тохируулсан эсэх
    if (data.barcodes) save('nb_bc_' + BIZ_KEY, data.barcodes);   // баркод → барааны нэр
    products = mergeProducts(BIZ.products, sheetProducts);
  });
}

// ── Үлдэгдэл (удирдлагаас бүртгэсэн хөдөлгөөн − борлуулалт) ──
function loadStock() {
  if (!API_URL) return;
  jsonp({ action: 'stock', biz: BIZ_KEY }, function (err, d) {
    if (err || !d || d.status !== 'ok') return;
    if (d.stock) [FEE_ITEM, DISC_ITEM, SPLIT_ITEM].forEach(function (k) { delete d.stock[k]; });   // бараа биш мөрүүд
    stock = Object.keys(d.stock || {}).length ? d.stock : null;
    save('nb_stock_' + BIZ_KEY, stock);
    if ($('saleSheet').classList.contains('show')) renderChips();
  });
}
// Үлдэгдэл хөтөлдөг дэлгүүрт хасах руу оруулахгүй: дэлгүүр + агуулахад байгаагаас илүүг зарахгүй.
// Борлуулалт эхлээд дэлгүүрээс, хүрэхгүй бол агуулахаас хасагдана (сервер stockAll-тай адил).
function stockAvail(name) { if (!stock) return null; var s = stock[name]; return s ? Math.round(((s.shop || 0) + (s.wh || 0)) * 1000) / 1000 : 0; }
// Зарж болох = дэлгүүрийн үлдэгдэл − «Шинэ» захиалгад байгаа − сагсанд (агуулахынх тооцогдохгүй)
function shopLeft(name) {
  if (!stock) return null;
  var inCart = sale.cart ? sale.cart.filter(function (l) { return l.name === name; }).reduce(function (a, l) { return a + (Number(l.qty) || 0); }, 0) : 0;
  var s = stock[name] || {}, pend = pendingGoods()[name] || 0;
  return Math.round(((Number(s.shop) || 0) - pend - inCart) * 1000) / 1000;
}
function stockShort(lines) {   // [{ item, qty }] → хүрэлцэхгүй барааны тайлбар
  if (!stock) return [];
  var need = {};
  lines.forEach(function (r) { if (Number(r.qty) > 0 && !isNonGoods(r.item)) need[r.item] = (need[r.item] || 0) + Number(r.qty); });
  return Object.keys(need).filter(function (k) { return need[k] > stockAvail(k) + 1e-9; })
    .map(function (k) { return '«' + k + '» — хэрэгтэй ' + need[k] + ', үлдэгдэл ' + Math.max(0, stockAvail(k)); });
}
function stockTake(item, qty) {
  if (!stock || isNonGoods(item)) return;
  item = String(item).replace(/ \(буцаалт\)$/, '');   // буцаалт (сөрөг тоо) үлдэгдэлд нэмэгдэнэ
  var s = stock[item] = stock[item] || { shop: 0, wh: 0 };
  s.shop -= qty;
  if (s.shop < 0 && s.wh > 0) { var t = Math.min(s.wh, -s.shop); s.wh -= t; s.shop += t; }
}

// ── Байгууллагын ТТД: бичихэд нэрийг нь шалгаж харуулна ──
var tinLook = { q: '', res: null };
function saleTinInput() {
  var q = $('saleTin').value.trim().replace(/\s/g, ''), el = $('saleTinName');
  tinLook = { q: q, res: null };
  if ($('saleBuyer')) $('saleBuyer').style.display = q ? '' : 'none';
  if (!q) { el.textContent = ''; return; }
  if (!/^(\d{7}|\d{11,12})$/.test(q)) { el.textContent = q.length < 7 ? '' : tinErrText('format'); return; }
  el.textContent = 'Шалгаж байна…';
  tinLookup(q, function (err, d) {
    if (tinLook.q !== q) return;   // энэ хооронд өөрчилсөн
    if (err === 'blocked') {   // автомат лавлагаагүй — албан хуудсаар шалгана
      el.innerHTML = (/^\d{7}$/.test(q) ? 'Регистр — и-баримтад 11 оронтой <b>ТТД</b> хэрэгтэй. ' : '') + tinLinks(q);
      return;
    }
    if (err) { el.textContent = tinErrText(err); return; }
    tinLook.res = d;
    el.innerHTML = d.found ? '✓ <b>' + esc(d.name) + '</b> · ТТД ' + esc(d.tin) + (d.vatPayer ? ' · НӨАТ төлөгч' : '') : '✗ Бүртгэлгүй дугаар — шалгана уу';
  });
}

// ── StorePay: хэрэглэгч хувааж төлнө — хүсэлт илгээж, апп дээрээ баталгаажуулахыг хүлээнэ (сервер дамжуулна, түлхүүр серверт) ──
var spTimer = null;
function spEnabled() { return !!load('nb_sp_' + BIZ_KEY, false) || !API_URL; }
function spShowBtn() { var b = document.querySelector('#paySeg [data-v="StorePay"]'); if (b) { b.style.display = ''; b.classList.remove('off'); } var g = $('paySeg'); if (g) g.classList.add('seg5'); }   // API тохируулаагүй ч гараар бүртгэнэ
function spErrText(e) {
  return e === 'storepay_off' ? 'StorePay тохируулаагүй — удирдлагад хэлнэ үү' : e === 'phone' ? 'Утасны дугаар 8 оронтой байна' : e === 'network' ? 'Интернэт холболтоо шалгана уу'
    : /storepay_auth/.test(e) ? 'StorePay-д нэвтэрч чадсангүй — удирдлага түлхүүрээ шалгана уу' : e === 'auth' ? 'Дахин нэвтэрнэ үү' : 'StorePay: ' + e;
}
function spPost(body, cb) {
  if (!API_URL) {   // туршилтын горим: 3 секундын дараа баталгаажсан мэт
    setTimeout(function () { cb(null, body.type === 'storepay_amount' ? { amount: 1500000 } : body.type === 'storepay_create' ? { id: 'T' + Date.now() } : { paid: Date.now() - spWaitStart > 3000 }); }, 600); return;
  }
  body.token = session ? session.token : '';
  fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body) })
    .then(function (r) { return r.json(); }).then(function (d) { cb(d && d.status === 'ok' ? null : (d && d.error) || 'error', d); }).catch(function () { cb('network'); });
}
function spPhone() { return String($('saleSpPhone').value || '').replace(/\D/g, '').slice(-8); }
function spLimit() {
  var ph = spPhone(); if (ph.length !== 8) { toast('Хэрэглэгчийн утасны дугаар (8 орон)'); return; }
  $('saleSpInfo').textContent = 'Шалгаж байна…';
  spPost({ type: 'storepay_amount', phone: ph }, function (err, d) {
    var el = $('saleSpInfo'); if (err) { el.textContent = spErrText(err); el.className = 'sp-info bad'; return; }
    var ok = d.amount >= cartTotal(); el.className = 'sp-info ' + (ok ? 'ok' : 'bad');
    el.textContent = 'Боломжит лимит ' + fmt(d.amount) + (cartTotal() ? (ok ? ' — хүрэлцэнэ' : ' — ' + fmt(cartTotal() - d.amount) + ' дутуу') : '');
  });
}
var spWaitStart = 0;
function spStart() {
  var ph = spPhone(); if (ph.length !== 8) { toast('StorePay: хэрэглэгчийн утасны дугаарыг бичнэ үү'); $('saleSpPhone').focus(); return; }
  var amt = cartTotal(), n = sale.cart.length;
  spOverlay('Хүсэлт илгээж байна…', '');
  spPost({ type: 'storepay_create', phone: ph, amount: amt, desc: BIZ.name + ' · ' + n + ' бараа', requestId: BIZ_KEY + '-' + Date.now() }, function (err, d) {
    if (err) { spOverlay(); alert('StorePay хүсэлт илгээгдсэнгүй:\n' + spErrText(err)); return; }
    sale.spId = d.id; sale.spPhone = ph; spWaitStart = Date.now();
    spOverlay('Хэрэглэгч StorePay апп дээрээ баталгаажуулна', fmt(amt) + ' · ' + ph + ' · хүсэлт #' + d.id);
    spPoll();
  });
}
function spPoll() {
  clearTimeout(spTimer); if (!sale.spId) return;
  if (Date.now() - spWaitStart > 15 * 60000) { spOverlay('Хугацаа дууслаа', 'Хэрэглэгч 15 минутад баталгаажуулсангүй. «Дахин шалгах» эсвэл «Болих» дарна уу.', true); return; }
  spPost({ type: 'storepay_check', id: sale.spId }, function (err, d) {
    if (!sale.spId) return;
    if (!err && d.paid) { sale.spPaid = sale.spId; sale.spId = null; spOverlay(); toast('StorePay баталгаажлаа'); submitSale(); sale.spPaid = null; return; }
    spTimer = setTimeout(spPoll, 4000);
  });
}
function spRecheck() { spWaitStart = Date.now(); spOverlay('Хэрэглэгч StorePay апп дээрээ баталгаажуулна', fmt(cartTotal()) + ' · ' + sale.spPhone + ' · хүсэлт #' + sale.spId); spPoll(); }
function spCancel() {
  var __ptK = function () {
  clearTimeout(spTimer); sale.spId = null; spOverlay();
}; if (sale.spId) ptConfirm('StorePay-ийн хүлээлтийг зогсоох уу?\nХэрэглэгч дараа нь баталгаажуулбал борлуулалт энд бүртгэгдэхгүй — StorePay merchant-аас шалгана уу.', __ptK); else __ptK();
}
function spOverlay(title, sub, stuck) {
  var el = $('spWait'); if (!el) return;
  if (!title) { el.style.display = 'none'; return; }
  el.style.display = 'flex';
  el.innerHTML = '<div class="sp-box">' + (stuck ? '' : '<div class="sp-spin"></div>') + '<b>' + esc(title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') +
    (sale.spId ? '<div class="sp-acts">' + (stuck ? '<button class="btn sm" onclick="spRecheck()">Дахин шалгах</button>' : '') + '<button class="btn sm ghost2" onclick="spCancel()">Болих</button></div>' : '') + '</div>';
}

// ── Нэг касс: «Дэлгүүрт» (шууд борлуулалт) эсвэл «Хүргэлтээр» (захиалга — буухиад өгөхөд борлуулалт болно) ──
function ensureDlv() {
  if ($('posMode')) return;
  var right = document.querySelector('#saleSheet .pos-right'), extra = document.querySelector('#saleSheet .pos-extra');
  if (!right || !extra) return;
  right.insertAdjacentHTML('afterbegin', '<div class="pos-mode" id="posMode"><button data-m="dlv" onclick="setMode(\'dlv\')">Хүргэлтээр</button><button data-m="shop" onclick="setMode(\'shop\')">Дэлгүүрт</button></div>');
  distListEnsure();
  extra.insertAdjacentHTML('afterend', '<div class="pos-dlv" id="posDlv" style="display:none">' +
    '<div class="pe-row"><label for="dPhone">Утас *</label><input id="dPhone" inputmode="tel" maxlength="12" placeholder="99112233" oninput="dlvHint()"></div><small id="dHint" class="pe-hint"></small>' +
    '<div class="pe-row"><label for="dName">Нэр</label><input id="dName" placeholder="Facebook нэр"></div>' +
    '<div class="pe-row"><label for="dPhone2">Нэмэлт утас</label><input id="dPhone2" inputmode="tel" maxlength="12"></div>' +
    '<label for="dAddr" class="d-lbl">Хаяг * <small class="muted">(хороолол, байр, тоот, орц, код)</small></label><textarea id="dAddr" rows="2" oninput="dlvAddr()"></textarea>' +
    '<div class="d-row3"><input id="dDist" list="distList" autocomplete="off" placeholder="Дүүрэг / сум"><input id="dKhoroo" inputmode="numeric" placeholder="Хороо №">' + citySelect('dCity', '') + '</div>' +
    '<div class="d-row3" style="grid-template-columns:1fr 1fr"><label>Хүргэх өдөр<input id="dDate" type="date"></label><label>Хүргэлт (₮)<input id="dFee" type="number" inputmode="numeric" min="0" oninput="calcSale()"><span class="or-print" style="display:flex;gap:4px;margin:4px 0 0;font-size:12px"><input type="checkbox" id="dFeeFree" onchange="dFeeFreeTog()">Хүргэлтгүй</span></label></div>' +
    // Төлбөр — 3 товч (эзэн 2026-11-30 «төлбөрийн сонголт муу байна, ердөө орсон ороогүй л гэж байна»); утга нь өмнөх шигээ dPaid-д (Ороогүй / Орсон / StorePay)
    '<div class="d-pay"><div class="pos-lbl">Төлбөр</div><div class="seg" id="dPaySeg">' +
      '<button type="button" data-v="Ороогүй" onclick="dPaySet(\'Ороогүй\')">Төлөөгүй</button>' +
      '<button type="button" data-v="Орсон" onclick="dPaySet(\'Орсон\')">Дансаар төлсөн</button>' +
      '<button type="button" data-v="StorePay" onclick="dPaySet(\'StorePay\')">StorePay</button></div>' +
      '<input type="hidden" id="dPaid" value="Ороогүй"><small id="dSpHint" class="pe-hint" style="display:block;margin-top:4px"></small></div>' +
    '<input id="dNote" placeholder="Хүргэлтийн тайлбар (заавал биш)">' +
    '<label class="or-print"><input type="checkbox" id="dPrint" onchange="lblWarn()"> Хадгалаад шошго хэвлэх <small class="muted lbl-warn"></small></label></div>');
  dPaySp();
}
function setMode(m) {
  if (!$('posMode')) return;
  sale.mode = m;
  [].forEach.call($('posMode').children, function (b) { b.classList.toggle('on', b.dataset.m === m); });
  var dlv = m === 'dlv';
  $('posDlv').style.display = dlv ? '' : 'none';
  document.querySelector('#saleSheet .pos-pay').style.display = dlv ? 'none' : '';
  var ph = $('salePhone'); if (ph) ph.closest('.pe-row').style.display = dlv ? 'none' : '';
  if ($('salePhoneHint')) $('salePhoneHint').style.display = dlv ? 'none' : '';
  document.querySelector('#saleSheet .pos-head h2').textContent = dlv ? 'Захиалга (хүргэлтээр)' : 'Борлуулалт';
  if (dlv && !$('dFee').value) {
    $('dFee').value = typeof FEE_DEFAULT !== 'undefined' ? FEE_DEFAULT : 7000;
    $('dDate').value = todayStr(new Date(Date.now() + 864e5));
    $('dPrint').checked = typeof lblAuto === 'function' && lblAuto();
  }
  if (typeof lblWarn === 'function') lblWarn();
  if (sale.cart) calcSale();
}
var D_PAY_HINT = { 'Ороогүй': 'Хэрэглэгч хараахан төлөөгүй — Буухиа хүргэхдээ мөнгийг нь авна (дансаар шилжүүлбэл дараа нь «Төлбөр орсон» болгоно).',
  'Орсон': 'Хэрэглэгч манай дансанд шилжүүлсэн — Буухиа мөнгө авахгүй. Удирдлага банкаар шалгана.',
  StorePay: 'Хэрэглэгч StorePay апп дээрээ баталгаажуулсныг шалгаад хадгална — Буухиа мөнгө авахгүй.' };
function dPaySet(v) { if ($('dPaid')) $('dPaid').value = D_PAY_HINT[v] ? v : 'Ороогүй'; dPaySp(); }
function dPaySp() {   // товчны тэмдэг + тайлбар (StorePay-ээр төлсөн захиалга 2026-11-30)
  var v = $('dPaid') ? $('dPaid').value : 'Ороогүй', s = $('dPaySeg'), h = $('dSpHint');
  if (s) [].forEach.call(s.children, function (b) { b.classList.toggle('on', b.dataset.v === v); });
  if (h) h.textContent = D_PAY_HINT[v] || '';
}
function dlvReset() { dPaySet('Ороогүй'); if ($('dFeeFree')) { $('dFeeFree').checked = false; $('dFee').disabled = false; } ['dPhone', 'dName', 'dPhone2', 'dAddr', 'dKhoroo', 'dNote', 'dFee'].forEach(function (k) { if ($(k)) $(k).value = ''; }); if ($('dDist')) $('dDist').value = ''; if ($('dCity')) $('dCity').value = ''; if ($('dHint')) $('dHint').textContent = ''; }
function dlvAddr() {
  var t = $('dAddr').value;
  var g = addrGuess(t);   // эхлээд аймаг/сум, олдохгүй бол л УБ-ын дүүрэг
  if (!$('dCity').value && g.city) $('dCity').value = g.city;
  if (!$('dDist').value && g.district && ($('dCity').value === g.city)) $('dDist').value = g.district;
  if (!$('dKhoroo').value && g.khoroo && $('dCity').value === 'Улаанбаатар') $('dKhoroo').value = g.khoroo;
}
function dlvHint() {   // өмнөх захиалга (энэ төхөөрөмж дээрх жагсаалтаас)
  var k = String($('dPhone').value).replace(/\D/g, '').slice(-8), el = $('dHint');
  if (k.length < 8 || typeof orders === 'undefined') { el.textContent = ''; return; }
  if (typeof ebOwnHint === 'function' && ebOwnPh(k)) { el.innerHTML = ebOwnHint(k); return; }   // өөрийн дугаар — «Өмнөх хаягаар» санал болгохгүй, сануулна (2026-12-03)
  var L = orders.filter(function (o) { return String(o.phone).replace(/\D/g, '').slice(-8) === k; }).sort(function (a, b) { return (a.date + a.time) < (b.date + b.time) ? -1 : 1; });
  if (!L.length) { el.textContent = 'Шинэ хэрэглэгч'; return; }
  var l = L[L.length - 1];
  el.innerHTML = 'Өмнө ' + L.length + ' захиалга · сүүлд ' + esc(l.date) + (l.address && !$('dAddr').value.trim() ? ' <button class="mini" onclick="dlvFill(\'' + l.id + '\')">Өмнөх хаягаар</button>' : '');
}
function dlvFill(id) {
  var l = orders.filter(function (o) { return o.id === id; })[0]; if (!l) return;
  if (!$('dName').value.trim()) $('dName').value = l.customer || '';
  $('dAddr').value = l.address || ''; $('dDist').value = l.district || ''; $('dKhoroo').value = khorooNum(l.khoroo); $('dCity').value = l.city || '';
  if (!$('dPhone2').value.trim()) $('dPhone2').value = l.phone2 || '';
}
function submitDelivery() {
  for (var i = 0; i < sale.cart.length; i++) { var l = sale.cart[i]; if (!(Number(l.qty) > 0) || !(Number(l.price) > 0)) { toast(l.name + ' — тоо, үнийг шалгана уу'); return; } }
  var phone = String($('dPhone').value).replace(/\D/g, '');
  if (!/^\d{8}$/.test(phone)) { toast('Утасны дугаар 8 оронтой байна'); $('dPhone').focus(); return; }
  if ($('dAddr').value.trim().length < 5) { toast('Хаягаа дэлгэрэнгүй бичнэ үү'); $('dAddr').focus(); return; }
  if (!$('dCity').value) { toast('Хот / аймаг сонгоно уу'); $('dCity').focus(); return; }
  var dsc = discAmt(); if (dsc && !isManager && dsc > cartGross() * 0.1 + 0.5) { toast('10%-иас их хөнгөлөлтийг менежер өгнө'); return; }
  if (dsc && !discWhy()) { toast('Хөнгөлөлтийн шалтгааныг сонгоно уу'); $('saleDiscWhy').focus(); return; }
  var items = sale.cart.map(function (l) { return { name: l.name, qty: Number(l.qty), price: Number(l.price) }; });
  if (dsc) items.push({ name: DISC_ITEM, qty: 1, price: -dsc, why: discWhy() });
  if (dlvFee()) items.push({ name: FEE_ITEM, qty: 1, price: dlvFee() });
  var o = { customer: $('dName').value.trim(), phone: phone, phone2: String($('dPhone2').value).replace(/\D/g, ''), city: $('dCity').value,
    district: $('dDist').value, khoroo: khorooNum($('dKhoroo').value), address: $('dAddr').value.trim(), items: items,
    amount: Math.round(items.reduce(function (a, x) { return a + x.qty * x.price; }, 0)), deliverDate: $('dDate').value,
    payType: $('dPaid').value === 'StorePay' ? 'StorePay' : 'Шилжүүлэг', paid: $('dPaid').value === 'Орсон' ? 'Орсон' : 'Ороогүй', status: 'Шинэ', note: $('dNote').value.trim() };   // StorePay — борлуулалт «StorePay», Буухиа дүнгүй
  var go = function () {
  if (typeof ordShort === 'function' && ordShort(o).length) toast('Анхаар: үлдэгдэл хүрэлцэхгүй — орлого ортол буухиад өгөх боломжгүй');
  var doPrint = $('dPrint').checked; save('nb_lbl_auto', doPrint);
  saveOrder(o, function (saved) {
    closeSheet('saleSheet'); dlvReset(); toast('Захиалга бүртгэгдлээ');
    if (typeof ordTab !== 'undefined') { ordTab = 'new'; renderOrders(); }
    if (doPrint && typeof lblQuick === 'function') lblQuick([saved.id]);
    else if (saved.paid !== 'Орсон' && saved.payType !== 'StorePay' && typeof copyPayMsg === 'function') copyPayMsg(saved.id);   // StorePay-д дансны мессеж хэрэггүй
  });
  };
  // Өөрийн дугаар (85001780) — сануулна, хаахгүй: «Болих» бол утсаа засна, «Тийм» бол хадгална (2026-12-03)
  var own = typeof ebOwnAsk === 'function' ? ebOwnAsk(phone) : '';
  if (own) { ptConfirm(own, go, { danger: false, ok: 'Тийм, хадгалах', onNo: function () { $('dPhone').focus(); } }); return; }
  go();
}

// ── Борлуулалт (сагс: олон бараа → нэг баримт) ──
function openSale(mode) {
  sale = { cart: [], pay: 'Бэлэн', cat: '', edit: null, discU: '%', mode: 'shop' };
  if (BIZ.orders) { ensureDlv(); setMode(mode === 'dlv' ? 'dlv' : 'shop'); }   // «+ Борлуулалт» → Дэлгүүрт, «+ Захиалга» → Хүргэлтээр
  salePop = popularity();
  if ($('saleEditNote')) $('saleEditNote').style.display = 'none';
  $('saleSearch').value = '';
  $('saleSearchWrap').style.display = products.length > 8 ? 'block' : 'none';
  if ($('saleCash')) $('saleCash').value = '';
  if (BIZ.barcode && $('saleSearchWrap') && !$('scanBtn')) $('saleSearchWrap').insertAdjacentHTML('beforeend', '<button class="btn sm ghost2 scan-btn" id="scanBtn" onclick="scanOpen()">Уншуулах</button>');
  scanClose();
  discWhyEnsure(); if ($('saleDiscWhy')) $('saleDiscWhy').value = '';
  extraEnsure(); if ($('saleExtra')) { $('saleExtra').value = ''; $('saleExtraWhy').value = ''; }
  if ($('saleDisc')) { $('saleDisc').value = ''; setDiscU('%'); $('salePhone').value = ''; $('salePhoneHint').textContent = ''; $('saleSplitOn').checked = false; $('saleSplitAmt').value = ''; $('saleSplitWrap').style.display = 'none'; }
  parkBtnUpd();
  if ($('saleSpPhone')) { $('saleSpPhone').value = ''; $('saleSpInfo').textContent = ''; }
  spShowBtn();
  renderCats();
  renderChips();
  if ($('saleItem')) { $('saleItem').value = ''; $('salePrice').value = ''; }
  $('saleTin').value = ''; tinLook = { q: '', res: null }; if ($('saleTinName')) $('saleTinName').textContent = '';
  if ($('saleBuyer')) { $('saleBuyer').value = ''; $('saleBuyer').style.display = 'none'; }
  $('saleCust').value = '';
  saleNoteEnsure(); $('saleNote').value = '';
  $('saleTinWrap').style.display = ebEnabled() ? 'block' : 'none';
  setPay('Бэлэн');
  renderCart();
  openSheet('saleSheet');
}
// Ангиллын товчнууд (Baaz-ийн ангиллаар) — ангилалгүй дэлгүүрт харагдахгүй
function renderCats() {
  var cats = [];
  products.forEach(function (p) { if (p.cat && cats.indexOf(p.cat) < 0) cats.push(p.cat); });
  $('saleCats').style.display = cats.length > 1 ? 'flex' : 'none';
  $('saleCats').innerHTML = ['Бүгд'].concat(cats).map(function (c) {
    var v = c === 'Бүгд' ? '' : c;
    return '<button class="pos-cat' + (sale.cat === v ? ' on' : '') + '" onclick="setCat(' + esc(JSON.stringify(v)) + ')">' + esc(c) + '</button>';
  }).join('');
}
function setCat(c) { sale.cat = c; renderCats(); renderChips(); }
// Хайлт + ангиллаар шүүж барааг хавтангаар харуулна (эхний 60) — сагсанд байгаа нь тоотой тодорно
function renderChips() {
  var q = $('saleSearch').value.trim().toLowerCase();
  var shown = [];
  products.forEach(function (p, i) {
    if (sale.cat && p.cat !== sale.cat) return;
    if (!q || p.name.toLowerCase().indexOf(q) >= 0) shown.push(i);
  });
  shown.sort(function (a, b) { return (salePop[products[b].name] || 0) - (salePop[products[a].name] || 0) || a - b; });   // их зарагддаг нь эхэнд
  var more = shown.length > 60 ? shown.length - 60 : 0;
  $('saleChips').innerHTML = shown.slice(0, 60).map(function (i) {
    var p = products[i], line = sale.cart.filter(function (l) { return l.name === p.name; })[0];
    var left = shopLeft(p.name), out = left !== null && left <= 0;
    var stockTxt = left === null ? '' : out ? 'Дууссан' : 'Үлд. ' + left;
    return '<button class="ptile' + (line ? ' on' : '') + (out ? ' out' : '') + '" onclick="pickProduct(' + i + ')">' +
      (line ? '<i class="pt-q">' + line.qty + '</i>' : '') +
      '<span class="pt-n">' + esc(p.name) + '</span>' +
      '<span class="pt-f"><b>' + (p.price ? fmt(p.price) : 'Үнэ оруулна') + '</b>' + (stockTxt ? '<small class="' + (out ? 'o' : left <= 2 ? 'l' : '') + '">' + stockTxt + '</small>' : '') + '</span></button>';
  }).join('') + (more ? '<p class="muted pos-more">+' + more + ' бараа — хайлтаар олно уу</p>' : '') +
    (!shown.length ? '<p class="muted pos-more">Олдсонгүй' + ($('saleItem') ? ' — «Жагсаалтад байхгүй бараа»-аар нэмнэ үү' : '') + '</p>' : '');
}
// Бараа дарахад сагсанд нэмнэ (байгаа бол тоог нь 1-ээр нэмнэ)
function pickProduct(i) {
  var p = products[i];
  var left = shopLeft(p.name);
  if (left !== null && left <= 0) { toast('«' + p.name + '» үлдэгдэлгүй — зарах боломжгүй. Удирдлагаар орлого бүртгүүлнэ үү'); loadStock(); return; }
  var line = sale.cart.filter(function (l) { return l.name === p.name; })[0];
  if (line) line.qty = Math.round((Number(line.qty) + 1) * 1000) / 1000;
  else sale.cart.push({ name: p.name, unit: p.unit || BIZ.unit, price: p.price || '', listPrice: p.price || 0, qty: 1, cls: p.cls || '' });
  renderChips();
  renderCart();
}
// Жагсаалтад байхгүй барааг нэрээр нь нэмнэ
function addCustom() {
  var name = $('saleItem').value.trim();
  var price = parseFloat($('salePrice').value) || 0;
  if (!name) { toast('Барааны нэрийг бичнэ үү'); return; }
  if (price <= 0) { toast('Үнийг бичнэ үү'); return; }
  sale.cart.push({ name: name, unit: BIZ.unit, price: price, listPrice: 0, qty: 1, cls: '' });
  $('saleItem').value = '';
  $('salePrice').value = '';
  renderCart();
}
function renderCart() {
  var el = $('cartList');
  if (!sale.cart.length) {
    el.innerHTML = '<li class="pos-empty">Сагс хоосон<small>Бараан дээр дарж нэмнэ үү</small></li>';
  } else {
    // Нэг мөр = нэг бараа: нэр | − тоо ＋ | үнэ | дүн | ✕ — бүх сагс нэг дор харагдана
    el.innerHTML = sale.cart.map(function (l, i) {
      var lock = l.listPrice > 0;   // худалдагч, менежер жагсаалтын үнийг сольж чадахгүй (2026-11-28 эзэн; хямдрал — «Хөнг. үнэ»)
      return '<li class="cart-line cl1"><span class="cl-name">' + esc(l.name) + '</span>' +
        '<input class="cl-dprice" type="number" inputmode="numeric" min="0" placeholder="Хөнг. үнэ" title="Хөнгөлөлттэй үнэ (нэгжийн)" value="' + (l.dprice || '') + '" oninput="setLine(' + i + ',\'dprice\',this.value)">' +
        '<span class="cl-qty"><button onclick="stepQty(' + i + ',-1)">−</button>' +
        '<input type="number" inputmode="decimal" step="any" min="0" value="' + l.qty + '" oninput="setLine(' + i + ',\'qty\',this.value)">' +
        '<button onclick="stepQty(' + i + ',1)">＋</button></span>' +
        '<input class="cl-price" type="number" inputmode="numeric" min="0" value="' + l.price + '"' + (lock ? ' readonly title="Үнийг эзэн л солино — хямдралыг «Хөнг. үнэ»-д"' : '') + ' oninput="setLine(' + i + ',\'price\',this.value)">' +
        '<b class="cl-sum" id="clSum' + i + '">' + fmt(lineNet(l)) + '</b>' +
        '<button class="cl-del" onclick="removeLine(' + i + ')" aria-label="Хасах">✕</button></li>';
    }).join('');
  }
  calcSale();
}
function setLine(i, f, v) {
  sale.cart[i][f] = v;
  var l = sale.cart[i];
  $('clSum' + i).textContent = fmt(lineNet(l));
  calcSale();
}
function stepQty(i, d) {
  var l = sale.cart[i];
  l.qty = Math.max(0, Math.round(((Number(l.qty) || 0) + d) * 1000) / 1000);
  if (l.qty === 0) sale.cart.splice(i, 1);
  renderChips();
  renderCart();
}
function removeLine(i) { sale.cart.splice(i, 1); renderChips(); renderCart(); }
function setPay(v) {
  sale.pay = v;
  if ($('saleSplitP1') && /^(Бэлэн|Карт|Шилжүүлэг)$/.test(v)) $('saleSplitP1').value = v;
  var b = $('paySeg').children;
  for (var k = 0; k < b.length; k++) b[k].classList.toggle('on', b[k].dataset.v === v);
  $('saleCustWrap').style.display = v === 'Зээлээр' ? 'block' : 'none';   // зээлээр бол хэнд өгснийг заавал бичнэ
  if ($('saleCashWrap')) $('saleCashWrap').style.display = v === 'Бэлэн' ? '' : 'none';   // бэлэн бол хариулт тооцно
  if ($('saleSpWrap')) { $('saleSpWrap').style.display = v === 'StorePay' ? '' : 'none';
    var lb = document.querySelector('#saleSpWrap .sp-row button'); if (lb) lb.style.display = spEnabled() ? '' : 'none';   // гар горимд лимит шалгахгүй
    if (v === 'StorePay' && !spEnabled()) { $('saleSpInfo').className = 'sp-info'; $('saleSpInfo').textContent = 'StorePay апп дээр хэрэглэгч баталгаажуулсныг шалгаад хадгална'; } }
  if ($('saleSplitLbl')) { var noSp = /Зээлээр|StorePay|Pocket/.test(v); $('saleSplitLbl').style.display = noSp ? 'none' : ''; if (noSp) { $('saleSplitOn').checked = false; $('saleSplitWrap').style.display = 'none'; } }
  if (sale.cart) calcSale();
  calcChange();
}
function calcChange() {
  var el = $('saleChange'); if (!el) return;
  var got = Number($('saleCash').value) || 0, d = got - cartTotal();
  el.textContent = got ? fmt(Math.max(0, d)) : '₮0';
  el.parentNode.classList.toggle('short', !!got && d < 0);
  if (got && d < 0) el.textContent = 'дутуу ' + fmt(-d);
}
function cartGross() {
  return sale.cart.reduce(function (a, l) { return a + Math.round((Number(l.qty) || 0) * (Number(l.price) || 0)); }, 0);
}
// Мөрийн хөнгөлөлттэй үнэ (нэгжийн): жагсаалтын үнээс бага бол зөрүү нь хөнгөлөлтөд орно
function lineDisc(l) { var p = Number(l.price) || 0, d = Number(l.dprice) || 0; return d > 0 && d < p ? Math.round((p - d) * (Number(l.qty) || 0)) : 0; }
function lineNet(l) { return Math.round((Number(l.qty) || 0) * (Number(l.price) || 0)) - lineDisc(l); }
function linesDisc() { return (sale.cart || []).reduce(function (a, l) { return a + lineDisc(l); }, 0); }
function discAmt() {
  var el = $('saleDisc'), ld = linesDisc(), g = cartGross() - ld;
  var v = el ? Number(el.value) || 0 : 0;
  var bd = v > 0 ? Math.min(g, Math.round(sale.discU === '%' ? g * Math.min(v, 100) / 100 : v)) : 0;
  return ld + bd;
}
function cartTotal() { return cartGross() - discAmt() + dlvFee() + extraAmt(); }   // төлөх дүн (хөнгөлөлтийн дараа, хүргэлттэй бол хүргэлтийн төлбөр нэмэгдэнэ)
function dFeeFreeTog() { var c = $('dFeeFree').checked; $('dFee').disabled = c; $('dFee').value = c ? 0 : (typeof FEE_DEFAULT !== 'undefined' ? FEE_DEFAULT : 7000); calcSale(); }
function dlvFee() { return sale && sale.mode === 'dlv' && sale.cart && sale.cart.length && $('dFee') ? Math.max(0, Math.round(Number($('dFee').value) || 0)) : 0; }   // хоосон сагсанд хүргэлтийн төлбөр нэмэхгүй
// Хөнгөлөлтийн шалтгаан (хөнгөлөлт > 0 бол заавал)
var DISC_WHY = ['Бөөний', 'Байнгын хэрэглэгч', 'Гэмтэлтэй', 'Бусад'];
function discWhyEnsure() {
  if ($('saleDiscWhy') || !$('saleDisc')) return;
  var row = $('saleDisc').closest('.pe-row') || $('saleDisc').parentNode;
  row.insertAdjacentHTML('afterend', '<div class="pe-row" id="saleDiscWhyRow" style="display:none"><label for="saleDiscWhy">Шалтгаан *</label><select id="saleDiscWhy" onchange="$(\'saleDiscWhyTxt\').style.display=this.value===\'Бусад\'?\'\':\'none\'"><option value="">— сонгох —</option>' +
    DISC_WHY.map(function (w) { return '<option>' + w + '</option>'; }).join('') + '</select><input id="saleDiscWhyTxt" placeholder="Тайлбар" style="display:none"></div>');
}
function discWhy() { var s = $('saleDiscWhy'); if (!s || !s.value) return ''; if (s.value !== 'Бусад') return s.value; var t = $('saleDiscWhyTxt').value.trim(); return t ? 'Бусад: ' + t : ''; }
// Нэмэлт төлбөр (+): хүргэлт гэх мэт бараанаас гадуурх дүн — нийт дүнд нэмэгдэж, «Хүргэлтийн төлбөр» мөр болж бичигдэнэ (эзэн 2026-12-18)
function extraEnsure() {
  if ($('saleExtra') || !$('saleDisc')) return;
  var row = $('saleDiscWhyRow') || $('saleDisc').closest('.pe-row') || $('saleDisc').parentNode;
  row.insertAdjacentHTML('afterend', '<div class="pe-row" id="saleExtraRow"><label for="saleExtra">Нэмэх (хүргэлт г.м) ₮</label><input id="saleExtra" type="number" inputmode="numeric" min="0" placeholder="0" oninput="calcSale()"></div>' +
    '<div class="pe-row" id="saleExtraWhyRow" style="display:none"><label for="saleExtraWhy">Шалтгаан *</label><input id="saleExtraWhy" placeholder="Жишээ: хүргэлт"></div>');
}
function extraAmt() { var el = $('saleExtra'); return el && sale && sale.mode !== 'dlv' && sale.cart && sale.cart.length ? Math.max(0, Math.round(Number(el.value) || 0)) : 0; }
function setDiscU(u) {
  sale.discU = u; var b = $('discU'); if (b) [].forEach.call(b.children, function (x) { x.classList.toggle('on', x.dataset.u === u); });
  if (sale.cart) calcSale();
  if (typeof pvDiscMark === 'function' && $('pvDChips')) pvDiscMark();
}
// Хуваан төлөх: үндсэн хэлбэр + өөр нэг хэлбэр (бэлэн, карт, шилжүүлэг хооронд)
function splitToggle() {
  var on = $('saleSplitOn').checked; $('saleSplitWrap').style.display = on ? '' : 'none';
  if (on) { if (!/^(Бэлэн|Карт|Шилжүүлэг)$/.test(sale.pay)) setPay('Бэлэн'); $('saleSplitP1').value = sale.pay; if ($('saleSplitPay').value === sale.pay) $('saleSplitPay').value = sale.pay === 'Карт' ? 'Бэлэн' : 'Карт'; }
  calcSale();
}
// 1-р хэлбэр + дүн гараар, 2-р хэлбэр нь үлдсэн дүнг автоматаар авна
function splitInfo() {   // { pay2, amt2, err }
  if (!$('saleSplitOn') || !$('saleSplitOn').checked) return null;
  var pay2 = $('saleSplitPay').value, amt1 = Math.round(Number($('saleSplitAmt').value) || 0), net = cartTotal(), amt2 = net - amt1;
  if ($('saleSplitA2')) $('saleSplitA2').textContent = fmt(Math.max(0, amt2));
  var err = /Зээлээр|StorePay|Pocket/.test(sale.pay) ? 'Зээлээр, StorePay, Pocket төлбөрийг хуваах боломжгүй' : pay2 === sale.pay ? 'Хоёр өөр төлбөрийн хэлбэр сонгоно уу'
    : !(amt1 > 0) ? sale.pay + '-аар төлөх дүнгээ бичнэ үү' : amt2 <= 0 ? 'Дүн нийт дүнгээс бага байх ёстой' : '';
  return { pay2: pay2, amt2: amt2, err: err };
}
// Хэрэглэгчийн утас: энэ төхөөрөмж дээрх өмнөх худалдан авалтыг харуулна
function salePhoneHint() {
  var ph = String($('salePhone').value).replace(/\D/g, '').slice(-8), el = $('salePhoneHint');
  if (ph.length < 8) { el.textContent = ''; return; }
  var bills = {}, tot = 0;
  load(LS_REC, []).forEach(function (r) { if (r.type === 'sale' && r.biz === BIZ_KEY && String(r.customer || '').replace(/\D/g, '').slice(-8) === ph) { bills[billKey(r)] = 1; tot += Number(r.amount) || 0; } });
  var n = Object.keys(bills).length;
  el.textContent = n ? 'Өмнө ' + n + ' удаа худалдан авсан · нийт ' + fmt(tot) : 'Шинэ хэрэглэгч';
}
// Их зарагддаг бараа (сүүлийн 60 хоног, энэ төхөөрөмж)
var salePop = {};
function popularity() {
  var o = {}; load(LS_REC, []).forEach(function (r) { if (r.type === 'sale' && r.biz === BIZ_KEY && r.qty > 0 && !isNonGoods(r.item)) o[r.item] = (o[r.item] || 0) + Number(r.qty); }); return o;
}
// ── Түр хадгалах: хэрэглэгч бодож байхад сагсыг хадгалаад дараагийн хүнд үйлчилнэ ──
var LS_PARK = 'nb_park_' + BIZ_KEY;
function parkBtnUpd() { var b = $('parkBtn'); if (!b) return; var n = load(LS_PARK, []).length; b.style.display = n ? '' : 'none'; b.textContent = 'Хадгалсан (' + n + ')'; }
function parkSale() {
  if (!sale.cart.length) { toast('Сагс хоосон байна'); return; }
  if (sale.edit) { toast('Засварыг түр хадгалах боломжгүй'); return; }
  var list = load(LS_PARK, []);
  list.push({ id: 'P' + Date.now(), time: timeStr(), cart: sale.cart, pay: sale.pay, disc: $('saleDisc').value, discU: sale.discU, phone: $('salePhone').value, total: cartTotal() });
  save(LS_PARK, list); openSale(); toast('Сагс түр хадгалагдлаа');
}
function openParked() {
  var list = load(LS_PARK, []), el = $('spWait'); if (!el) return;
  el.style.display = 'flex';
  el.innerHTML = '<div class="sp-box park-box"><b>Түр хадгалсан сагс</b>' + (list.length ? '<ul class="park-l">' + list.map(function (p) {
    return '<li><span><b>' + esc(p.time) + ' · ' + fmt(p.total) + '</b><small>' + esc(p.cart.map(function (l) { return l.name + (l.qty > 1 ? ' ×' + l.qty : ''); }).join(', ')).slice(0, 80) + (p.phone ? ' · ' + esc(p.phone) : '') + '</small></span>' +
      '<span class="park-a"><button class="btn sm" onclick="unpark(\'' + p.id + '\')">Сэргээх</button><button class="btn sm ghost2" onclick="dropPark(\'' + p.id + '\')">Устгах</button></span></li>';
  }).join('') + '</ul>' : '<small>Хоосон</small>') + '<div class="sp-acts"><button class="btn sm ghost2" onclick="$(\'spWait\').style.display=\'none\'">Хаах</button></div></div>';
}
function unpark(id) {
  var list = load(LS_PARK, []), p = list.filter(function (x) { return x.id === id; })[0]; if (!p) return;
  var __ptK = function () {
  save(LS_PARK, list.filter(function (x) { return x.id !== id; }));
  openSale(); sale.cart = p.cart; setPay(p.pay || 'Бэлэн'); $('saleDisc').value = p.disc || ''; setDiscU(p.discU || '%'); $('salePhone').value = p.phone || ''; salePhoneHint();
  $('spWait').style.display = 'none'; renderChips(); renderCart();
}; if (sale.cart.length) ptConfirm('Одоогийн сагсыг солих уу? (Одоогийн сагсыг түр хадгалах бол «Болих» дараад «Түр хадгалах»)', __ptK); else __ptK();
}
function dropPark(id) { save(LS_PARK, load(LS_PARK, []).filter(function (x) { return x.id !== id; })); parkBtnUpd(); openParked(); }
function calcSale() {
  $('saleTotal').textContent = fmt(cartTotal());
  var g = cartGross(), dsc = discAmt(), sp = splitInfo(), sub = $('saleSub');
  if (sub) sub.innerHTML = (dsc ? '<span>Дүн ' + fmt(g) + '</span><span class="neg">Хөнгөлөлт −' + fmt(dsc) + (sale.discU === '%' ? ' (' + ($('saleDisc').value) + '%)' : '') + '</span>' : '') +
    (sp && !sp.err ? '<span>' + esc(sale.pay) + ' ' + fmt(cartTotal() - sp.amt2) + ' + ' + esc(sp.pay2) + ' ' + fmt(sp.amt2) + '</span>' : '');
  if ($('saleSplitInfo')) $('saleSplitInfo').textContent = sp && sp.err ? sp.err : '';
  var n = sale.cart.reduce(function (a, l) { return a + (Number(l.qty) || 0); }, 0);
  $('saleCount').textContent = sale.cart.length ? sale.cart.length + ' төрөл · ' + Math.round(n * 1000) / 1000 + ' ш' : '';
  var sm = $('saleItems'); if (sm) sm.textContent = sale.cart.map(function (l) { return (l.qty > 1 ? l.qty + '× ' : '') + l.name; }).join(', ');
  var lbl = sale.mode === 'dlv' ? 'Захиалга бүртгэх' : 'Төлбөр авах';
  $('saleSubmit').textContent = sale.cart.length ? lbl + ' · ' + fmt(cartTotal()) : lbl; $('saleSubmit').disabled = !sale.cart.length;
  if ($('saleDiscWhyRow')) $('saleDiscWhyRow').style.display = dsc ? '' : 'none';
  if (sub && sale.mode === 'dlv' && dlvFee()) sub.innerHTML += '<span>Хүргэлт +' + fmt(dlvFee()) + '</span>';
  if (sub && extraAmt()) sub.innerHTML += '<span>Нэмэлт +' + fmt(extraAmt()) + '</span>';
  if ($('saleExtraWhyRow')) $('saleExtraWhyRow').style.display = extraAmt() ? '' : 'none';
  calcChange();
}
function submitSale() {
  if (!sale.cart.length) { toast('Сагсанд бараа нэмнэ үү'); return; }
  if (sale.mode === 'dlv') { submitDelivery(); return; }
  for (var i = 0; i < sale.cart.length; i++) {
    var l = sale.cart[i];
    if (!(Number(l.qty) > 0)) { toast(l.name + ' — тоо хэмжээ оруулна уу'); return; }
    if (!(Number(l.price) > 0)) { toast(l.name + ' — үнэ оруулна уу'); return; }
    if (Number(l.dprice) >= Number(l.price)) { toast(l.name + ' — хөнгөлөлттэй үнэ үндсэн үнээс бага байх ёстой'); return; }
  }
  var short = stockShort(sale.cart.map(function (l) {   // засвар бол хуучин баримтын тоо үлдэгдэлд буцна
    var back = sale.edit ? sale.edit.lines.filter(function (x) { return x.item === l.name; }).reduce(function (a, x) { return a + Number(x.qty); }, 0) : 0;
    return { item: l.name, qty: Number(l.qty) - back };
  }));
  if (short.length) { alert('Үлдэгдэл хүрэлцэхгүй — зарах боломжгүй:\n\n' + short.join('\n') + '\n\nУдирдлагаар орлого бүртгүүлсний дараа дахин оролдоно уу.'); loadStock(); return; }
  var dsc = discAmt(), sp = splitInfo();
  if (dsc && !isManager && dsc > cartGross() * 0.1 + 0.5) { toast('10%-иас их хөнгөлөлтийг менежер өгнө'); return; }
  if (dsc && !discWhy()) { toast('Хөнгөлөлтийн шалтгааныг сонгоно уу'); $('saleDiscWhy').focus(); return; }
  if (sp && sp.err) { toast(sp.err); return; }
  var ext = extraAmt();
  if (ext && !String($('saleExtraWhy').value).trim()) { toast('Нэмэлт төлбөрийн шалтгааныг бичнэ үү'); $('saleExtraWhy').focus(); return; }
  var phone = $('salePhone') ? String($('salePhone').value).replace(/\D/g, '') : '';
  if (phone && phone.length < 8) { toast('Хэрэглэгчийн утас 8 оронтой байна'); return; }
  var cust = $('saleCust').value.trim();
  if (sale.pay === 'Зээлээр' && cust.length < 2) { toast('Зээлээр авсан хүн / байгууллагын нэрийг бичнэ үү'); $('saleCust').focus(); return; }
  if (sale.pay === 'Зээлээр' && phone.length !== 8) { toast('Зээлээр авсан хүний утас (8 орон) заавал'); $('salePhone').focus(); return; }
  if (sale.pay === 'Pocket' && phone.length !== 8) { toast('Pocket: хэрэглэгчийн утас (8 орон) заавал'); $('salePhone').focus(); return; }
  var spMan = sale.pay === 'StorePay' && !spEnabled();   // API холбоогүй: хэрэглэгч StorePay-ээр төлснийг ажилтан гараар бүртгэнэ
  if (spMan && spPhone().length !== 8) { toast('StorePay: хэрэглэгчийн утасны дугаарыг бичнэ үү'); $('saleSpPhone').focus(); return; }
  if (spMan) sale.spPhone = spPhone();
  if (sale.pay === 'StorePay' && sale.edit && !spMan) { toast('Баримт засварт StorePay ашиглах боломжгүй'); return; }
  if (sale.pay === 'StorePay' && !spMan && !sale.spPaid) { spStart(); return; }   // эхлээд хэрэглэгч StorePay апп дээрээ батална
  var bill = BIZ_KEY + '-' + (sale.pay === 'StorePay' && !spMan ? 'SP' + sale.spPaid : Date.now());
  var nt = $('saleNote') ? $('saleNote').value.trim().slice(0, 120) : '';   // ажилтны тайлбар (заавал биш)
  var lines = sale.cart.map(function (l, li) {
    var r = {
      type: 'sale', item: l.name, qty: Number(l.qty), unit: l.unit, price: Number(l.price),
      amount: Math.round(Number(l.qty) * Number(l.price)), pay: sale.pay, bill: bill,
    };
    if (sale.pay === 'Зээлээр') r.customer = cust; else if (phone) r.customer = phone.slice(-8);
    if (sale.pay === 'StorePay') { r.customer = 'StorePay'; r.note = (spMan ? 'StorePay (гараар)' : 'StorePay #' + sale.spPaid) + ' · ' + sale.spPhone; }
    if (sale.pay === 'Pocket') { r.customer = 'Pocket'; r.note = 'Pocket · ' + phone.slice(-8); }
    if (nt && li === 0) r.note = (r.note ? r.note + ' · ' : '') + 'Тайлбар: ' + nt;   // баримтын эхний мөрөнд
    if (l.cls) r.classificationCode = l.cls;   // БҮНА код (И-баримтад)
    return r;
  });
  var cu = lines[0] && lines[0].customer;
  if (dsc) lines.push({ type: 'sale', item: DISC_ITEM, qty: 1, unit: '', price: -dsc, amount: -dsc, pay: sale.pay, bill: bill, customer: cu || '',
    note: 'Хөнгөлөлт ' + (linesDisc() ? 'мөрөөр ' + fmt(linesDisc()) + (dsc > linesDisc() ? ' + ' : '') : '') + (dsc > linesDisc() ? (sale.discU === '%' ? $('saleDisc').value + '%' : fmt(dsc - linesDisc())) : '') + ' · ' + discWhy() + ' · ' + staffName });
  if (ext) lines.push({ type: 'sale', item: FEE_ITEM, qty: 1, unit: '', price: ext, amount: ext, pay: sale.pay, bill: bill, customer: cu || '',
    note: 'Нэмэлт төлбөр · ' + String($('saleExtraWhy').value).trim().slice(0, 60) + ' · ' + staffName });
  if (sp) (sp.list || [sp]).forEach(function (x) {   // нэг хэлбэрээс нөгөө рүү: орлого өөрчлөгдөхгүй, касс/карт зөв хуваагдана
    lines.push({ type: 'sale', item: SPLIT_ITEM, qty: 1, unit: '', price: -x.amt2, amount: -x.amt2, pay: sale.pay, bill: bill, customer: cu || '' });
    lines.push({ type: 'sale', item: SPLIT_ITEM, qty: 1, unit: '', price: x.amt2, amount: x.amt2, pay: x.pay2, bill: bill, customer: cu || '' });
  });
  if (!ebEnabled()) { if (sale.edit) { toast('Засвар хийхэд И-баримт асаалттай байх ёстой'); return; } finishSale(lines); return; }
  var noCls = lines.filter(function (r) { return !isAdj(r.item) && !r.classificationCode && !ebConfig().classificationCode; });
  if (noCls.length) {
    toast('И-баримтад ангилал хэрэгтэй: «' + noCls[0].item + '» — жагсаалтаас сонгоно уу');
    return;
  }

  // И-баримт гаргаад дараа нь хадгална
  var tinIn = $('saleTin').value.trim().replace(/\s/g, ''), tin = tinIn, buyer = '';
  if (tinIn) {   // регистрээр бичсэн бол ТТД руу хөрвүүлнэ; нэрийг баримтад хэвлэнэ
    var lr = tinLook.q === tinIn ? tinLook.res : null;
    if (lr && !lr.found) { toast('Энэ ТТД / регистр бүртгэлгүй байна — шалгана уу'); return; }
    if (lr) { tin = lr.tin; buyer = lr.name; }
    if (!buyer && $('saleBuyer')) buyer = $('saleBuyer').value.trim();   // гараар бичсэн нэр
    else if (!/^\d{11,12}$/.test(tinIn)) { toast('И-баримтад 11 оронтой ТТД хэрэгтэй — «ТТД-г олох» холбоосоор олоод бичнэ үү'); return; }
  }
  var btn = $('saleSubmit');
  btn.disabled = true;
  btn.textContent = 'Баримт гаргаж байна...';
  var req = ebBuildRequest(lines, { tin: tin }), edit = sale.edit;
  if (edit) req.inactiveId = edit.ddtd;   // засвар: хуучин баримт хүчингүй болно
  ebSend(req, function (err, res) {
    btn.disabled = false;
    btn.textContent = 'Төлбөр авах';
    if (err && edit) { alert('Засварын баримт гарсангүй:\n' + err.message + '\n\nХуучин баримт хэвээр байна.'); return; }
    if (err) {
      ptConfirm('И-баримт гарсангүй:\n' + err.message + '\n\nБаримтгүйгээр борлуулалтаа хадгалах уу?', function () {
        lines.forEach(function (r) { r.note = 'И-баримт гараагүй'; });
        finishSale(lines);
      }, { danger: false, ok: 'Баримтгүй хадгалах' });   // U-22
      return;
    }
    lines.forEach(function (r) {
      r.ddtd = res.id;
      r.ebDate = res.date;
      if (tin) { r.buyerTin = tin; if (buyer) r.buyerName = buyer; if (!r.customer) r.customer = buyer || 'ТТД ' + tin; }
      r.note = 'ДДТД ' + res.id + (tin ? ' · ТТД ' + tin + (buyer ? ' · ' + buyer : '') : '') + (edit ? ' · засвар (хуучин ' + edit.ddtd + ')' : '');
    });
    if (edit) ebEditDone(edit);
    finishSale(lines);
    ebShowReceipt(res, lines);
  });
}
function finishSale(lines) {
  lines.forEach(function (r) { stockTake(r.item, r.qty); });
  addRecords(lines);
  if (!(typeof posDone === 'function' && posDone(lines))) closeSheet('saleSheet');
  parkBtnUpd();
  if (!window.pvShown) toast('✓ Борлуулалт бичигдлээ: ' + fmt(lines.reduce(function (a, r) { return a + r.amount; }, 0)));
}

// ── Кассаас зардал / Мөнгөний хүсэлт ──
// «Кассаас»: ажилтан касст байгаа бэлнээс төлсөн — type 'expense' → Дт зардлын данс / Кт касс, касс хаалтаас хасагдана.
// «Хүсэлт»: кассаас гарахгүй, удирдлага баталж шилжүүлнэ (type 'request').
function openExpense(mode) {
  expense = { category: '', mode: mode === 'req' ? 'req' : 'cash' };
  var t = todayTotals(), op = clOpening(), left = op.v + t.cash - t.exp;
  document.querySelector('#expSheet .panel').innerHTML = '<h2>Зардал</h2>' +
    '<div class="seg" id="expSeg" style="grid-template-columns:1fr 1fr;margin-bottom:6px">' +
      '<button onclick="expMode(\'cash\')">Кассаас төлсөн</button><button onclick="expMode(\'req\')">Мөнгөний хүсэлт</button></div>' +
    '<p class="muted" id="expHint" style="font-size:12.5px;margin:0"></p>' +
    '<label>Юунд?</label><div class="chips" id="expChips">' + BIZ.expenses.map(function (c, i) {
      return '<button class="chip" onclick="pickExp(' + i + ')">' + esc(c) + '</button>'; }).join('') + '</div>' +
    '<label for="expAmount">Дүн (₮)</label><input id="expAmount" type="number" inputmode="numeric" min="0">' +
    '<div id="expToBox"><label for="expTo">Хэнд шилжүүлэх (нэр, банк, дансны дугаар)</label><input id="expTo" placeholder="Жишээ: Бат-Эрдэнэ · Хаан банк 5000123456"></div>' +
    '<label for="expNote" id="expNoteL"></label><input id="expNote" placeholder="Жишээ: такси, 20кг мах, уут">' +
    '<p class="muted" id="expLeft" style="font-size:12.5px;margin-top:8px">Касст байх ёстой: ' + fmt(Math.max(0, left)) + '</p>' +
    '<button class="btn" id="expBtn" onclick="submitExpense()"></button><button class="btn ghost" onclick="closeSheet(\'expSheet\')">Болих</button>';
  expMode(expense.mode);
  openSheet('expSheet');
}
function expMode(m) {
  expense.mode = m; var cash = m === 'cash', b = $('expSeg').children;
  b[0].classList.toggle('on', cash); b[1].classList.toggle('on', !cash);
  $('expHint').textContent = cash ? 'Касст байгаа бэлэн мөнгөнөөс өөрөө төлсөн зардал. Касс хаалтаас хасагдана.' : 'Кассаас гаргахгүй — удирдлага баталж мөнгийг шилжүүлнэ.';
  $('expToBox').style.display = cash ? 'none' : '';
  $('expLeft').style.display = cash ? '' : 'none';
  $('expNoteL').textContent = cash ? 'Юунд зарцуулсан (тайлбар) *' : 'Тайлбар (заавал биш)';
  $('expBtn').textContent = cash ? 'Зардал бүртгэх' : 'Хүсэлт илгээх';
}
function pickExp(i) {
  expense.category = BIZ.expenses[i];
  var chips = $('expChips').children;
  for (var k = 0; k < chips.length; k++) chips[k].classList.toggle('on', k === i);
}
function submitExpense() {
  var amt = Math.round(parseFloat($('expAmount').value) || 0), note = $('expNote').value.trim();
  if (!expense.category) { toast('Юунд гэдгийг сонгоно уу'); return; }
  if (amt <= 0) { toast('Дүн оруулна уу'); $('expAmount').focus(); return; }
  if (expense.mode === 'cash') {
    if (!note) { toast('Юунд зарцуулсныг бичнэ үү'); $('expNote').focus(); return; }
    ptConfirm('Кассаас ' + fmt(amt) + ' гарсныг бүртгэх үү?\n\n' + expense.category + ' · ' + note, function () {
    addRecord({ type: 'expense', category: expense.category, amount: amt, note: note });
    closeSheet('expSheet');
    toast('✓ Кассын зардал бүртгэгдлээ: ' + fmt(amt));
    }, { danger: false, ok: 'Бүртгэх' });   // U-22
    return;
  }
  var to = $('expTo').value.trim();
  if (!to) { toast('Хэнд шилжүүлэхийг бичнэ үү'); $('expTo').focus(); return; }
  // Мөнгөний хүсэлт: кассаас гарахгүй, удирдлага баталж гүйлгээ хийнэ (санхүүд удирдлагын баримтаар орно)
  addRecord({ type: 'request', category: expense.category, amount: amt, customer: to, note: note });
  closeSheet('expSheet');
  toast('✓ Хүсэлт илгээгдлээ: ' + fmt(amt) + ' — удирдлага батална');
  if (shellView === 'req') setTimeout(loadRequests, 1500);
}
// ── Мөнгөний хүсэлтүүд (төлөвтэй) ──
var REQ_ST = { '': ['Хүлээгдэж', 'y'], 'Батлагдсан': ['Батлагдсан', 'b'], 'Төлсөн': ['Төлсөн', 'g'], 'Татгалзсан': ['Татгалзсан', 'r'] };
function renderRequests(list) {
  var el = $('reqList'); if (!el) return;
  list = (list || []).slice().sort(function (a, b) { return (b.date + b.time) < (a.date + a.time) ? -1 : 1; });
  el.innerHTML = list.length ? list.map(function (r) {
    var st = REQ_ST[r.status || ''] || [r.status, 'n'];
    return '<li><span>' + esc(r.category) + ' · ' + esc(r.customer || '') + '<small>' + esc(r.date.slice(5) + ' ' + (r.time || '')) + ' · ' + esc(r.staff || '') +
      (r.note ? ' · ' + esc(String(r.note).replace(/ \[.*\]$/, '')) : '') + '</small><span class="st ' + st[1] + '">' + st[0] + '</span></span><span class="amt">' + fmt(r.amount) + '</span></li>';
  }).join('') : '<li class="muted">Хүсэлт алга</li>';
}
function loadRequests() {
  var local = load(LS_REC, []).filter(function (r) { return r.type === 'request' && r.biz === BIZ_KEY; });
  renderRequests(local);   // эхлээд төхөөрөмж дээрхийг, дараа нь серверийн төлөвтэйг
  if (!API_URL || !session || !session.token) return;
  fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ type: 'requests', token: session.token }) })
    .then(function (r) { return r.json(); }).then(function (d) {
      if (!d || d.status !== 'ok') return;
      var ids = {}; d.requests.forEach(function (r) { ids[r.id] = 1; });
      renderRequests(d.requests.concat(local.filter(function (r) { return !ids[r.id]; })));   // илгээгдээгүй нь «Хүлээгдэж»
    }).catch(function () {});
}
// ── Тооллого: «Байх ёстой» (системийн үлдэгдэл, сонгосон байршлаар) ба бодит тоолсон тоо, зөрүү; удирдлага батална ──
var cntVals = {};
var cntBusy = false;   // илгээж байх үед дахин дарахыг үл тооно (2026-12-03: 6 удаа дарж 42 давхар мөр үүссэн)
function cntBusySet(on) {
  cntBusy = !!on;
  var b = $('cntSendBtn'); if (!b) return;
  b.disabled = cntBusy; b.textContent = cntBusy ? 'Илгээж байна…' : 'Илгээх';
}
function cntNames() {   // тоолох жагсаалт: идэвхтэй бараа + үлдэгдэлтэй нэр → нэгж
  var names = {};
  products.forEach(function (p) { if (!p.off) names[p.name] = p.unit || BIZ.unit || ''; });
  Object.keys(stock || {}).forEach(function (k) { if (!(k in names)) names[k] = BIZ.unit || ''; });
  return names;
}
function renderCount() {
  var el = $('cntList'); if (!el) return;
  var q = ($('cntQ') ? $('cntQ').value : '').toLowerCase().trim(), names = cntNames();
  var rows = Object.keys(names).filter(function (n) { return !isNonGoods(n) && (!q || n.toLowerCase().indexOf(q) >= 0); }).sort();
  var done = Object.keys(cntVals).filter(function (k) { return cntVals[k] !== ''; }).length;
  var k = $('cntLoc') && $('cntLoc').value === 'Агуулах' ? 'wh' : 'shop';
  // Сохор тооллого: «Байх ёстой», зөрүүг ажилтанд харуулахгүй — илгээсний дараа удирдлага харна
  el.innerHTML = '<p style="margin:0 0 6px"><b>' + (k === 'wh' ? 'Агуулах' : 'Дэлгүүр') + '</b> <span class="muted">— бодит тоог бичнэ</span></p><table class="rep-t cnt-t"><tr><th>Бараа</th><th class="num">Тоолсон</th></tr>' + rows.map(function (n) {
    return '<tr><td>' + esc(n) + ' <small class="muted">' + esc(unitShort(names[n])) + '</small></td><td class="num"><input class="cnt-in" type="number" inputmode="decimal" min="0" step="any" value="' + esc(cntVals[n] == null ? '' : cntVals[n]) +
      '" oninput="cntVals[' + esc(JSON.stringify(n)) + ']=this.value;cntNote()"></td></tr>'; }).join('') + '</table>' +
    '<p class="muted" id="cntN" style="margin-top:6px">' + (done ? done + ' бараа тоолсон' : '') + '</p>';
  cntNote();   // шинэ барааны тоог хамт
}
function cntLocSet(L) {   // байршил солиход тоолсон тоо цэвэрлэгдэнэ (өөр байршлын тоо холилдохгүй)
  if ($('cntLoc').value === L) return;
  var __ptK = function () {
  cntVals = {}; cntNew = []; $('cntLoc').value = L;
  [].forEach.call(document.querySelectorAll('#cntLocSeg button'), function (b) { b.classList.toggle('on', b.textContent.indexOf(L.slice(0, 5)) === 0); });
  renderCount(); cntNewRender();
}; if (Object.keys(cntVals).some(function (k) { return cntVals[k] !== ''; }) || cntNewItems().length) ptConfirm('Оруулсан тоо арилна. ' + L + ' руу шилжих үү?', __ptK); else __ptK();
}
function cntDiffTxt(v, sys) { if (v == null || v === '' || !isFinite(Number(v))) return ''; var d = Math.round((Number(v) - sys) * 1000) / 1000; return d ? '<b style="color:' + (d < 0 ? 'var(--red,#DC2626)' : 'var(--green,#16A34A)') + '">' + (d > 0 ? '+' : '') + d + '</b>' : '<span class="muted">0</span>'; }
function cntDiff(i, v, sys) { var c = $('cntD' + i); if (c) c.innerHTML = cntDiffTxt(v, sys); }
function cntNote() {
  var n = Object.keys(cntVals).filter(function (k) { return cntVals[k] !== ''; }).length, m = cntNewItems().length, el = $('cntN');
  if (el) el.textContent = n || m ? n + ' бараа тоолсон' + (m ? ' · ' + m + ' шинэ бараа' : '') : '';
}
// ── Шинэ бараа: жагсаалтад байхгүй бараа олдвол нэр, тоог бичнэ (эзэн 2026-12-03). Сервер түүнийг системд 0 гэж үзэж
//    «+тоо» зөрүүтэй тооллого болгоно → удирдлага «Тооллого батлах»-д «Шинэ бараа» гэж харж, «Бүртгэх»-ээр үнийг оруулна ──
var cntNew = [];
function cntNewAdd() { cntNew.push({ name: '', qty: '', price: '' }); cntNewRender(cntNew.length - 1); }
function cntNewDel(i) { cntNew.splice(i, 1); cntNewRender(); cntNote(); }
function cntNewRender(focus) {
  var el = $('cntNewList'); if (!el) return;
  el.innerHTML = cntNew.length ? '<table class="rep-t cnt-t" style="margin-bottom:8px"><tr><th>Барааны нэр</th><th class="num">Тоолсон</th><th class="num">Зарах үнэ ₮ *</th><th></th></tr>' + cntNew.map(function (x, i) {
    return '<tr><td><input id="cntNm' + i + '" maxlength="80" placeholder="Жишээ: Шилэн аяга 350мл" style="width:100%;min-width:150px;padding:7px 9px;font-size:15px" value="' + esc(x.name) +
      '" oninput="cntNew[' + i + '].name=this.value;cntNote()"></td><td class="num"><input class="cnt-in" type="number" inputmode="decimal" min="0" step="any" value="' + esc(x.qty) +
      '" oninput="cntNew[' + i + '].qty=this.value;cntNote()"></td><td class="num"><input class="cnt-in" type="number" inputmode="numeric" min="1" step="1" placeholder="₮" value="' + esc(x.price == null ? '' : x.price) +
      '" oninput="cntNew[' + i + '].price=this.value;cntNote()"></td><td><button type="button" class="link" onclick="cntNewDel(' + i + ')" aria-label="Хасах">✕</button></td></tr>'; }).join('') + '</table>' : '';
  if (focus != null && $('cntNm' + focus)) $('cntNm' + focus).focus();
}
function cntNewItems() {   // бөглөж эхэлсэн мөрүүд (хоосон мөрийг тооцохгүй)
  return cntNew.map(function (x) { return { item: String(x.name || '').replace(/\s+/g, ' ').trim(), raw: String(x.qty == null ? '' : x.qty).trim(), price: Math.round(Number(x.price) || 0) }; })
    .filter(function (x) { return x.item || x.raw || x.price; }).map(function (x) { return { item: x.item, raw: x.raw, counted: Number(x.raw), price: x.price }; });
}
function cntNewErr() {
  var known = {}, seen = {}, err = '';
  Object.keys(cntNames()).forEach(function (n) { known[n.trim().toLowerCase()] = n; });
  cntNewItems().some(function (x) {
    var key = x.item.toLowerCase();
    if (!x.item) err = 'Шинэ барааны нэрийг бичнэ үү';
    else if (!x.raw || !isFinite(x.counted) || x.counted <= 0) err = '«' + x.item + '»-ийн тоолсон тоог бичнэ үү';
    else if (!(x.price > 0)) err = '«' + x.item + '»-ийн зарах үнийг бичнэ үү (удирдлага батална)';
    else if (known[key]) err = '«' + known[key] + '» жагсаалтад байна — дээрээс хайж тоолно уу';
    else if (seen[key]) err = '«' + x.item + '» хоёр удаа бичигдсэн байна — нэг мөрөнд нийлүүлнэ үү';
    seen[key] = 1; return !!err;
  });
  return err;
}
function submitCount() {
  if (cntBusy) { openSheet('cntSheet'); toast('Илгээж байна — түр хүлээнэ үү'); return; }   // илгээж байхад тоо, огноог дахин бөглөхгүй
  var nErr = cntNewErr(); if (nErr) { toast(nErr); return; }
  var items = cntItems(), nNew = cntNewItems().length;
  if (!items.length) { toast('Тоолсон тоогоо оруулна уу'); return; }
  var loc = $('cntLoc') ? $('cntLoc').value : 'Дэлгүүр', now = new Date();
  if (!$('cntSheet')) document.body.insertAdjacentHTML('beforeend', '<div class="sheet" id="cntSheet" onclick="if(event.target===this)closeSheet(\'cntSheet\')"><div class="panel">' +
    '<h2>Тооллого илгээх</h2><p class="muted" id="cntSum"></p>' +
    '<label for="cntWho">Тоолсон хүний нэр *</label><input id="cntWho" placeholder="Жишээ: Болд, Сараа">' +
    '<label for="cntWhen">Тоолсон огноо, цаг *</label><input id="cntWhen" type="datetime-local">' +
    '<p class="muted" style="margin-top:8px;font-size:13px">Тоолсон цагаас хойших борлуулалтыг сервер тооцож зөрүүг гаргана.</p>' +
    '<button class="btn" id="cntSendBtn" onclick="sendCount()">Илгээх</button><button class="btn ghost" onclick="closeSheet(\'cntSheet\')">Болих</button></div></div>');
  $('cntSum').textContent = items.length + ' бараа' + (nNew ? ' (' + nNew + ' нь шинэ)' : '') + ' · ' + loc;
  if (!$('cntWho').value) $('cntWho').value = staffName || '';
  $('cntWhen').value = todayStr(now) + 'T' + timeStr(now);
  $('cntWhen').max = $('cntWhen').value;
  openSheet('cntSheet');
}
function cntItems() {
  return Object.keys(cntVals).filter(function (k) { return cntVals[k] !== '' && isFinite(Number(cntVals[k])) && Number(cntVals[k]) >= 0; })
    .map(function (k) { return { item: k, counted: Number(cntVals[k]) }; })
    .concat(cntNewItems().filter(function (x) { return x.item && isFinite(x.counted) && x.counted > 0; }).map(function (x) { return { item: x.item, counted: x.counted, newPrice: x.price }; }));
}
function sendCount() {
  if (cntBusy) return;   // хариу ирэх хүртэл дахин дарсныг үл тооно
  var items = cntItems(), loc = $('cntLoc') ? $('cntLoc').value : 'Дэлгүүр';
  var who = $('cntWho').value.trim(), when = String($('cntWhen').value || '').replace('T', ' ').slice(0, 16), now = todayStr() + ' ' + timeStr();
  if (!who) { toast('Тоолсон хүний нэрийг бичнэ үү'); $('cntWho').focus(); return; }
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(when)) { toast('Тоолсон огноо, цагаа оруулна уу'); return; }
  if (when > now) { toast('Ирээдүйн цаг байж болохгүй'); return; }
  if (when < todayStr(new Date(Date.now() - 7 * 864e5))) { toast('7 хоногоос өмнөх тооллогыг илгээх боломжгүй'); return; }
  var done = function (msg) { cntBusySet(false); cntVals = {}; cntNew = []; closeSheet('cntSheet'); renderCount(); cntNewRender(); toast(msg); };
  var fail = function (msg) { cntBusySet(false); toast(msg); };   // алдаа гарвал товч буцаж нээгдэнэ, тоо хэвээр
  if (!API_URL) {   // туршилтын горим: удирдлагын хуудсанд «Хүлээгдэж» болж харагдана
    var st = stock || {}, k = loc === 'Агуулах' ? 'wh' : 'shop', all = load('nb_demo_counts', []), diffN = 0;
    items.forEach(function (x, i) { var sys = (st[x.item] || {})[k] || 0, d = Math.round((x.counted - sys) * 1000) / 1000; if (!d) return; diffN++;
      all.push({ id: 'M' + Date.now() + '-c' + i, date: when, loc: loc, item: x.item, kind: 'Тооллого', qty: d, by: who, note: 'Тоолсон ' + x.counted + ', системд ' + sys + ' · илгээсэн ' + staffName, biz: BIZ_KEY, status: 'Хүлээгдэж' }); });
    save('nb_demo_counts', all); done(diffN ? 'Илгээгдлээ — ' + diffN + ' бараанд зөрүүтэй, удирдлага батална' : 'Зөрүүгүй — бүх тоо таарч байна'); return;
  }
  cntBusySet(true);
  fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ type: 'stock_count', token: session ? session.token : '', loc: loc, items: items, counter: who, at: when }) })
    .then(function (r) { return r.json(); }).then(function (d) {
      if (!d || d.status !== 'ok') { fail(d && d.error === 'auth' ? 'Дахин нэвтэрнэ үү' : d && d.error === 'time' ? 'Тоолсон цаг буруу байна' : 'Илгээж чадсангүй — дахин оролдоно уу'); return; }
      if (d.dup) { done('Аль хэдийн илгээгдсэн — дахин бичигдээгүй'); return; }   // сервер: ижил тооллого 10 минутын дотор
      done(d.diff ? 'Илгээгдлээ — ' + d.diff + ' бараанд зөрүүтэй, удирдлага батална' : 'Зөрүүгүй — бүх тоо таарч байна');
    }).catch(function () { fail('Интернэт холболтоо шалгана уу — илгээгдсэнгүй'); });
}

// ── Бараа ирсэн, карго: ажилтан зөвхөн ирсэн тоо, каргоны дүнг бичнэ (үнэ, өртөг харахгүй); үлдэгдэлд удирдлага баталмагц орно ──
var piPos = [], piSent = [], piSending = false;
function loadPoIn() {
  if (!API_URL) {
    piPos = load('nb_demo_pos', []).filter(function (p) { return p.biz === BIZ_KEY && p.status !== 'Цуцалсан'; }).map(function (p) {
      return { id: p.id, no: p.no, date: p.date, supplier: p.supplier, cargoCo: p.cargoCo, status: p.status, ships: [], items: (p.items || []).map(function (i) { return { name: i.name, qty: i.qty, got: 0 }; }) }; });
    piSent = load('nb_demo_poinbox', []).filter(function (x) { return x.biz === BIZ_KEY; }).reverse();
    renderPoIn(); return;
  }
  $('piList').innerHTML = '<p class="muted">Ачаалж байна…</p>';
  fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ type: 'staff_po', token: session ? session.token : '' }) })
    .then(function (r) { return r.json(); }).then(function (d) {
      if (!d || d.status !== 'ok') { $('piList').innerHTML = '<p class="muted">' + (d && d.error === 'auth' ? 'Дахин нэвтэрнэ үү' : 'Уншиж чадсангүй') + '</p>'; return; }
      piPos = d.pos || []; piSent = d.sent || []; renderPoIn();
    }).catch(function () { $('piList').innerHTML = '<p class="muted">Интернэт холболтоо шалгана уу</p>'; });
}
function piBusy(id) { return piSent.some(function (x) { return x.poId === id && x.kind === 'recv' && x.status === 'Хүлээгдэж'; }); }
function renderPoIn() {
  var el = $('piList'); if (!el) return;
  el.innerHTML = piPos.length ? '<ul class="list">' + piPos.map(function (p) {
    var its = (p.items || []).map(function (i) { return esc(i.name) + ' ' + i.got + '/' + i.qty; }).join(', '), open = p.status === 'Захиалсан';
    return '<li><div><b>' + esc(p.no) + '</b> · ' + esc(p.supplier) + (open ? '' : ' <span class="tag">Ирсэн</span>') + '<small>' + its + '</small></div>' +
      '<div style="display:flex;gap:6px;flex-shrink:0;align-items:flex-start">' +
      (open ? (piBusy(p.id) ? '<span class="tag b">Батлуулж байна</span>' : '<button class="btn sm" onclick="openPiRecv(\'' + p.id + '\')">Бараа ирсэн</button>') : '') +
      '<button class="btn sm ghost2" onclick="openPiCargo(\'' + p.id + '\')">Карго</button></div></li>';
  }).join('') + '</ul>' : '<p class="muted">Хүлээгдэж буй бараа захиалга алга.</p>';
  $('piSent').innerHTML = piSent.length ? piSent.map(function (x) {
    var d = x.data || {}, st = x.status === 'Хүлээгдэж' ? 'b' : x.status === 'Татгалзсан' ? 'r' : '';
    var what = x.kind === 'recv' ? (d.items || []).map(function (i) { return esc(i.name) + ' × ' + i.qty; }).join(', ') + (d.cargo ? ' · карго ' + fmt(d.cargo) : '') : 'Карго ' + fmt(d.amount) + ' · ' + esc(d.co || '');
    return '<li><div>' + esc(x.poNo) + ' · ' + esc(d.date || '') + '<small>' + what + ' · ' + esc(x.by) + '</small></div><span class="tag ' + st + '">' + esc(x.status) + '</span></li>';
  }).join('') : '<li class="muted">Илгээсэн бүртгэл алга.</li>';
}
function piPanel(html) {
  if (!$('piSheet')) document.body.insertAdjacentHTML('beforeend', '<div class="sheet" id="piSheet" onclick="if(event.target===this)closeSheet(\'piSheet\')"><div class="panel" id="piPanel"></div></div>');
  $('piPanel').innerHTML = html; openSheet('piSheet');
}
function piById(id) { return piPos.filter(function (p) { return p.id === id; })[0]; }
function openPiRecv(id) {
  var p = piById(id); if (!p) return;
  piPanel('<h2>' + esc(p.no) + ' · Бараа ирсэн</h2><p class="muted">' + esc(p.supplier) + '</p>' +
    '<div class="row2"><div><label for="piDate">Ирсэн огноо</label><input id="piDate" type="date" value="' + todayStr() + '" max="' + todayStr() + '"></div>' +
    (BIZ.warehouse ? '<div><label for="piLoc">Байршил</label><select id="piLoc"><option>Агуулах</option><option>Дэлгүүр</option></select></div>' : '<div></div>') + '</div>' +
    '<table style="width:100%;margin-top:10px;border-collapse:collapse"><tr><th style="text-align:left">Бараа</th><th style="text-align:right">Үлдсэн</th><th style="text-align:right">Ирсэн тоо</th></tr>' + p.items.map(function (i, k) {
      var left = Math.max(0, Math.round((i.qty - i.got) * 1000) / 1000);
      return '<tr><td style="padding:4px 0">' + esc(i.name) + '</td><td style="text-align:right">' + left + '</td><td style="text-align:right"><input id="piQ' + k + '" type="number" min="0" step="any" inputmode="decimal" value="' + left + '" style="width:80px;margin:0"></td></tr>'; }).join('') + '</table>' +
    '<div class="row2"><div><label for="piAmt">Каргоны дүн (₮)</label><input id="piAmt" type="number" min="0" inputmode="numeric"></div>' +
    '<div><label for="piCo">Карго компани</label><input id="piCo" value="' + esc(p.cargoCo || '') + '"></div></div>' +
    '<label for="piNote">Тэмдэглэл</label><input id="piNote" placeholder="Жишээ: 2 ширхэг гэмтэлтэй">' +
    '<p class="muted" style="font-size:12.5px;margin-top:8px">Бодит тоолсон тоогоо бичнэ. Илгээмэгц үлдэгдэлд шууд орно. Каргоны дүн мэдэгдээгүй бол хоосон орхиод дараа нь «Карго» товчоор бичнэ.</p>' +
    '<button class="btn" onclick="sendPiRecv(\'' + id + '\')">Илгээх</button><button class="btn ghost" onclick="closeSheet(\'piSheet\')">Болих</button>');
}
function sendPiRecv(id) {
  var p = piById(id), items = p.items.map(function (i, k) { return { name: i.name, qty: Number($('piQ' + k).value) || 0 }; }).filter(function (i) { return i.qty > 0; });
  var cargo = Number($('piAmt').value) || 0, co = $('piCo').value.trim();
  if (!items.length) { toast('Ирсэн тоогоо оруулна уу'); return; }
  if (cargo < 0) { toast('Каргоны дүнгээ шалгана уу'); return; }
  if (cargo > 0 && !co) { toast('Карго компанийн нэрийг бичнэ үү'); return; }
  piSend({ kind: 'recv', poId: id, date: $('piDate').value, loc: $('piLoc') ? $('piLoc').value : 'Дэлгүүр', items: items, cargo: cargo, co: co, note: $('piNote').value.trim() });
}
function openPiCargo(id) {
  var p = piById(id); if (!p) return;
  piPanel('<h2>' + esc(p.no) + ' · Каргоны төлбөр</h2><p class="muted">' + esc(p.supplier) + '</p>' +
    (p.ships.length ? '<label for="piShip">Аль ирэлтийн карго</label><select id="piShip">' + p.ships.map(function (s, k) {
      return '<option value="' + s.n + '"' + (k === p.ships.length - 1 ? ' selected' : '') + '>' + s.n + '-р ирэлт · ' + esc(s.date) + '</option>'; }).join('') + (p.status === 'Захиалсан' ? '<option value="0">Шинээр ирсэн бараа</option>' : '') + '</select>' : '') +
    '<div class="row2"><div><label for="piAmt">Каргоны дүн (₮)</label><input id="piAmt" type="number" min="0" inputmode="numeric"></div>' +
    '<div><label for="piDate">Огноо</label><input id="piDate" type="date" value="' + todayStr() + '" max="' + todayStr() + '"></div></div>' +
    '<label for="piCo">Карго компани</label><input id="piCo" value="' + esc(p.cargoCo || '') + '">' +
    '<label for="piNote">Тэмдэглэл</label><input id="piNote" placeholder="Жишээ: 3 хайрцаг, 45 кг">' +
    '<p class="muted" style="font-size:12.5px;margin-top:8px">Кассаас хасагдахгүй. Илгээмэгц барааны өртөгт нэмэгдэнэ.</p>' +
    '<button class="btn" onclick="sendPiCargo(\'' + id + '\')">Илгээх</button><button class="btn ghost" onclick="closeSheet(\'piSheet\')">Болих</button>');
}
function sendPiCargo(id) {
  var amt = Number($('piAmt').value) || 0, co = $('piCo').value.trim();
  if (!(amt > 0)) { toast('Каргоны дүнгээ оруулна уу'); return; }
  if (!co) { toast('Карго компанийн нэрийг бичнэ үү'); return; }
  piSend({ kind: 'cargo', poId: id, date: $('piDate').value, amount: amt, co: co, ship: $('piShip') ? Number($('piShip').value) : 0, note: $('piNote').value.trim() });
}
function piSend(b) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date) || b.date > todayStr()) { toast('Огноогоо шалгана уу'); return; }
  var done = function (d) { closeSheet('piSheet'); toast(d && d.direct ? (b.kind === 'recv' ? (d.noCost ? 'Үлдэгдэлд орлоо — төлбөр бүртгэгдээгүй тул өртөг 0, удирдлагад мэдэгдэнэ үү' : 'Үлдэгдэлд орлоо') : 'Карго бүртгэгдлээ') : 'Илгээгдлээ — удирдлага батална'); loadPoIn(); if (typeof loadStock === 'function') loadStock(); };
  if (!API_URL) {
    var p = piById(b.poId), all = load('nb_demo_poinbox', []), x = { date: b.date, note: b.note };
    if (b.kind === 'recv') { x.loc = b.loc; x.items = b.items; x.cargo = b.cargo; x.co = b.co; } else { x.amount = b.amount; x.co = b.co; x.ship = b.ship; }
    all.push({ id: 'PI' + Date.now(), at: todayStr() + ' ' + timeStr(), biz: BIZ_KEY, poId: b.poId, poNo: p.no, kind: b.kind, data: x, by: staffName, status: 'Хүлээгдэж' });
    save('nb_demo_poinbox', all); done(); return;
  }
  // Сервер 2–5 секунд хариулдаг: товчийг түгжинэ, давхар илгээхгүй
  if (piSending) return;
  piSending = true;
  var btn = document.querySelector('#piPanel .btn:not(.ghost)'), txt = btn ? btn.textContent : '';
  var unlock = function () { piSending = false; if (btn) { btn.disabled = false; btn.textContent = txt; } };
  if (btn) { btn.disabled = true; btn.textContent = 'Илгээж байна…'; }
  b.type = 'staff_po_in'; b.token = session ? session.token : '';
  fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(b) })
    .then(function (r) { return r.json(); }).then(function (d) {
      unlock();
      if (d && d.error === 'pending') { closeSheet('piSheet'); toast('Энэ бараа ирсэн бүртгэл аль хэдийн илгээгдсэн — удирдлага батлахыг хүлээнэ үү'); loadPoIn(); return; }
      if (!d || d.status !== 'ok') { toast(d && d.error === 'auth' ? 'Дахин нэвтэрнэ үү' : d && d.error === 'state' ? 'Захиалга хаагдсан байна' : d && d.error === 'locked' ? 'Энэ хугацаа түгжигдсэн байна' : 'Илгээж чадсангүй — дахин оролдоно уу'); return; }
      done(d);
    }).catch(function () { unlock(); closeSheet('piSheet'); toast('Хариу ирсэнгүй — «Илгээсэн бүртгэл»-ээс шалгаад, байхгүй бол дахин илгээнэ үү'); loadPoIn(); });   // сервер бичсэн байж болно
}

// ── Касс хаах ──
// Касс хаах: 1) ажилтан бэлнээ тоолж бичнэ (системийн дүнг харахгүй) → 2) хүлээгдэж буй дүн, зөрүү. Зөрүүтэй бол тайлбар заавал.
// Касст байх ёстой = эхний бэлэн (өмнөх хаалтын тоолсон үлдэгдэл) + бэлэн борлуулалт − бэлэн зарлага − менежерт хүлээлгэсэн
var CL = {};
function clOpening() {
  var L = load(LS_REC, []).filter(function (r) { return r.type === 'close' && r.biz === BIZ_KEY && r.date < todayStr(); }).sort(function (a, b) { return (a.date + (a.time || '')) < (b.date + (b.time || '')) ? -1 : 1; });
  var l = L[L.length - 1]; return l ? { v: Number(l.counted) || 0, d: l.date } : { v: 0, d: '' };
}
function fmt0(v) { v = Math.round(Number(v) || 0); return v ? (v < 0 ? '−' + fmt(-v) : fmt(v)) : '<span class="muted">₮0</span>'; }
function openClose() {
  var keep = CL && CL.v1 ? CL.v1 : { counted: '', hand: '' };
  CL = { step: 1, v1: keep };
  var el = document.querySelector('#closeSheet .panel');
  el.innerHTML = '<h2>Өдрийн касс хаах</h2><p class="muted">1. Касст байгаа бэлэн мөнгийг тоолоод бичнэ үү.</p>' +
    '<label for="closeCash">Тоолсон бэлэн (касст үлдэж буй) ₮</label><input id="closeCash" type="number" inputmode="numeric" min="0" value="' + esc(keep.counted) + '">' +
    '<label for="closeHand">Менежерт хүлээлгэсэн бэлэн ₮</label><input id="closeHand" type="number" inputmode="numeric" min="0" placeholder="0" value="' + esc(keep.hand) + '">' +
    '<button class="btn" onclick="clNext()">Үргэлжлүүлэх</button><button class="btn ghost" onclick="closeSheet(\'closeSheet\')">Болих</button>';
  openSheet('closeSheet'); setTimeout(function () { $('closeCash').focus(); }, 50);
}
// Phase 1 (design, 2026-11-25): «Касст байх ёстой»-г СЕРВЕР тооцно (staff_close_calc) — эхний бэлэн нь аль ч төхөөрөмжийн сүүлийн хаалт.
// Утасны localStorage-ийг эх сурвалж болгохгүй. Интернэтгүй эсвэл илгээгдээгүй бичлэгтэй үед зөрүүг таамгаар гаргахгүй.
function clPanel(html) { document.querySelector('#closeSheet .panel').innerHTML = '<h2>Өдрийн касс хаах</h2>' + html; }
function clNext() {
  var vc = $('closeCash') ? $('closeCash').value : CL.v1.counted, vh = $('closeHand') ? $('closeHand').value : CL.v1.hand;
  if (vc === '' || !(Number(vc) >= 0)) { toast('Тоолсон бэлэн мөнгөө бичнэ үү'); if ($('closeCash')) $('closeCash').focus(); return; }
  CL.v1 = { counted: vc, hand: vh };
  var hand = Math.max(0, Number(vh) || 0), counted = Number(vc) || 0;
  if (!API_URL) { var op = clOpening(), t0 = todayTotals(); return clStep2({ open: op.v, openAt: op.d, openBy: '', cash: t0.cash, cashN: 0, exp: t0.exp, local: true }, hand, counted); }   // туршилтын горим (сервергүй)
  var q = load(LS_QUEUE, []).length;
  if (!navigator.onLine || q) {
    if (q && navigator.onLine) flushQueue();
    clPanel('<div class="pending" style="display:block">' + (!navigator.onLine ? 'Интернэт алга. ' : '') + (q ? q + ' бичлэг сервер рүү илгээгдээгүй байна. ' : '') +
      'Кассын үлдэгдлийг таамгаар баталгаажуулахгүй — бүх бүртгэл серверт орсны дараа дахин оролдоно уу.</div>' +
      '<button class="btn" onclick="clNext()">Дахин оролдох</button><button class="btn ghost" onclick="openClose()">Буцах</button>');
    return;
  }
  clPanel('<p class="muted">Серверээс тооцоолж байна…</p>');
  var fail = function (why) { clPanel('<div class="pending" style="display:block">Серверийн тооцоо авч чадсангүй' + (why ? ' (' + esc(why) + ')' : '') + '. Таамгаар хаахгүй — интернэтээ шалгаад дахин оролдоно уу.</div>' +
    '<button class="btn" onclick="clNext()">Дахин оролдох</button><button class="btn ghost" onclick="openClose()">Буцах</button>'); };
  fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ type: 'staff_close_calc', token: session ? session.token : '' }) })
    .then(function (r) { return r.json(); })
    .then(function (d) { if (!d || d.status !== 'ok') { fail(d && d.error === 'auth' ? 'дахин нэвтэрнэ үү' : ''); return; } if (d.date !== todayStr()) { fail('огноо таарахгүй'); return; } clStep2(d, hand, counted); })
    .catch(function () { fail(''); });
}
function clStep2(c, hand, counted) {
  var t = todayTotals(), expect = c.open + c.cash - c.exp - hand, diff = Math.round(counted - expect);
  CL = { step: 2, v1: CL.v1, c: c, t: t, open: c.open, hand: hand, counted: counted, expect: expect, diff: diff };
  var row = function (k, v, b) { return '<li><span>' + (b ? '<b>' + k + '</b>' : k) + '</span><span class="amt">' + (b ? '<b>' + fmt0(v) + '</b>' : fmt0(v)) + '</span></li>'; };
  var opl = c.openAt ? ' <small class="muted">(' + esc(String(c.openAt).slice(5)) + ' хаалт' + (c.openBy ? ' · ' + esc(c.openBy) : '') + ')</small>' : ' <small class="muted">(өмнөх хаалт ' + (c.local ? 'энэ төхөөрөмжид' : 'серверт') + ' алга)</small>';
  clPanel('<p class="muted">2. ' + (c.local ? 'Туршилтын горим — энэ төхөөрөмжийн тооцоо' : 'Серверийн тооцоо · ' + esc(c.at || '')) + '</p><ul class="list card" style="margin-top:8px">' +
    row('Эхний бэлэн' + opl, c.open) + row('+ Бэлэн борлуулалт' + (c.cashN ? ' <small class="muted">(' + c.cashN + ' баримт)</small>' : ''), c.cash) + row('− Бэлэн зарлага', -c.exp) + row('− Менежерт хүлээлгэсэн', -hand) + row('= Касст байх ёстой', expect, 1) +
    row('Тоолсон', counted) + '</ul>' +
    '<div class="total" style="font-size:20px;color:' + (diff ? 'var(--red)' : 'var(--green)') + '">' + (diff ? (diff > 0 ? 'Илүү: ' : 'Дутуу: ') + fmt(Math.abs(diff)) : '✓ Зөрүүгүй') + '</div>' +
    '<p class="muted" style="font-size:12.5px">Карт ' + fmt0(t.card) + ' · Шилжүүлэг ' + fmt0(t.transfer) + ' — кассанд орохгүй</p>' +
    '<label for="closeNote">Тайлбар' + (diff ? ' * <small class="muted">(зөрүүний шалтгаан)</small>' : ' (заавал биш)') + '</label><input id="closeNote">' +
    '<button class="btn" onclick="submitClose()">Касс хаах</button><button class="btn ghost" onclick="openClose()">Буцах</button>');
}
function calcClose() {}
function submitClose() {
  if (CL.step !== 2) return;
  var note = $('closeNote').value.trim();
  if (CL.diff && !note) { toast('Зөрүүний шалтгааныг бичнэ үү'); $('closeNote').focus(); return; }
  var t = CL.t, c = CL.c;
  addRecord({
    type: 'close', cash: c.cash, card: t.card, transfer: t.transfer, expense: c.exp,
    amount: c.cash + t.card + t.transfer, counted: CL.counted, open: CL.open, handed: CL.hand,
    diff: CL.diff, note: (CL.hand ? 'Менежерт ' + fmt(CL.hand) + (note ? ' · ' : '') : '') + note,
  });
  CL = {};
  closeSheet('closeSheet');
  toast('✓ Касс хаагдлаа');
}

// ── Бичлэг хадгалах + илгээх ──
function addRecord(r) { addRecords([r]); }
// Олон бичлэгийг нэг дор хадгална — ID бүр давтагдашгүй (сагсны мөрүүд нэг мс-д үүсдэг)
var recSeq = 0;
function addRecords(list) {
  var now = new Date();
  var all = load(LS_REC, []);
  var q = load(LS_QUEUE, []);
  list.forEach(function (r, i) {
    // ID давтагдашгүй байх ёстой (сервер ижил ID-тайг давхар гэж үзээд хаядаг): цаг + дараалал + санамсаргүй
    r.id = BIZ_KEY + '-' + now.getTime() + '-' + (recSeq++) + '-' + Math.random().toString(36).slice(2, 7);
    r.biz = r.type === 'boost' && BUSINESSES[r.biz] ? r.biz : BIZ_KEY;   // Boost төсвийн компани
    r.date = r.type === 'boost' && r.start ? r.start : todayStr(now);   // Boost: эхэлсэн өдөр
    delete r.start;
    r.time = timeStr(now);
    r.staff = staffName;
    if (session && session.token) r.tok = session.token;   // бичлэг бүр бичсэн ажилтныхаа токентой явна
    all.push(r);
    q.push(r);
  });
  // зөвхөн сүүлийн 60 хоногийг төхөөрөмжид үлдээнэ
  var cutoff = todayStr(new Date(Date.now() - 60 * 864e5));
  all = all.filter(function (x) { return x.date >= cutoff; });
  save(LS_REC, all);
  if (API_URL) { save(LS_QUEUE, q); flushQueue(); }
  renderToday();
}

var flushing = false;
function flushQueue() {
  if (!API_URL || flushing) return;
  var q = load(LS_QUEUE, []);
  updatePending(q.length);
  if (!q.length) return;
  flushing = true;
  fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ records: q, token: session ? session.token : '' }) })
    .then(function (res) { return res.json(); })
    .then(function (data) {
      if (data && data.error === 'auth' && data.saved) {   // зарим нь (өөрийн токентой) хадгалагдсан
        var ok = {}, rj = {}; (data.rejected || []).forEach(function (id) { rj[id] = 1; }); q.forEach(function (r) { if (!rj[r.id]) ok[r.id] = 1; });
        save(LS_QUEUE, load(LS_QUEUE, []).filter(function (r) { return !ok[r.id]; }));
      }
      if (data && data.error === 'auth') {   // токен дууссан / ажилтан идэвхгүй — бичлэгүүд хадгалагдсан хэвээр, нэвтэрмэгц илгээгдэнэ
        if (session) { session = null; sesSave(null); toast('Дахин нэвтэрнэ үү — илгээгдээгүй бичлэг хадгалагдсан байгаа'); $('main').style.display = 'none'; showLogin(); }
        return;
      }
      invalidDrop(data);   // Phase 1C: серверийн шалгалтад тэнцээгүй бичлэг — дахин илгээхгүй
      if (data && data.status === 'ok') {
        var sent = {}, rej = {};
        (data.rejected || []).forEach(function (id) { rej[id] = 1; });
        q.forEach(function (r) { if (!rej[r.id]) sent[r.id] = 1; });
        var rest = load(LS_QUEUE, []).filter(function (r) { return !sent[r.id]; });
        save(LS_QUEUE, rest);
        updatePending(rest.length);
        syncToday();
      }
    })
    .catch(function () {})
    .then(function () { flushing = false; });
}
function invalidDrop(data) {
  var inv = (data && data.invalid) || []; if (!inv.length) return;
  var ids = {}, why = {}; inv.forEach(function (x) { ids[x.id] = 1; why[x.why] = 1; });
  save(LS_QUEUE, load(LS_QUEUE, []).filter(function (r) { return !ids[r.id]; }));
  save(LS_REC, load(LS_REC, []).filter(function (r) { return !ids[r.id]; }));
  var T = { split: 'төлбөр хуваалт тэнцээгүй', price: 'үнэ жагсаалтынхаас өөр (менежер засна)', amount: 'дүн тоо × үнэтэй таарахгүй', discount: 'хөнгөлөлт 10%-иас их (менежер өгнө)', locked: 'тэр өдөр түгжигдсэн/хаагдсан', date: 'огноо буруу' };
  toast(inv.length + ' бичлэг хадгалагдсангүй: ' + Object.keys(why).map(function (k) { return T[k] || k; }).join(', '));
  if (typeof render === 'function') try { render(); } catch (e) {}
}
// Өнөөдрийн бичлэгийг серверээс авч төхөөрөмжийн хуулбарыг солино (цуцалсан, давхар мөр арилна); илгээгдээгүй бичлэг хэвээр
var syncTimer = null;
function syncToday() {
  if (!API_URL || !session || !session.token) return;
  fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ type: 'staff_today', token: session.token }) })
    .then(function (res) { return res.json(); })
    .then(function (d) {
      if (!d || d.status !== 'ok') return;
      var d0 = todayStr(), q = {}, byId = {}, all = load(LS_REC, []);
      load(LS_QUEUE, []).forEach(function (r) { q[r.id] = 1; });
      all.forEach(function (r) { byId[r.id] = r; });
      var keep = all.filter(function (r) { return !(r.biz === BIZ_KEY && r.date === d0) || q[r.id]; });
      d.records.forEach(function (s) { if (q[s.id]) return; var l = byId[s.id]; keep.push(l ? Object.assign({}, l, s, { ddtd: l.ddtd || s.ddtd }) : s); });
      save(LS_REC, keep); renderToday();
    })
    .catch(function () {});
}
// Өмнөх өдрүүдийн (60 хоног) бүх ажилтны борлуулалт серверээс — энэ дэлгүүрийн өмнөх өдрийн борлуулалтыг солино (илгээгдээгүйг үлдээнэ)
var pastLoading = false, pastErr = false;
function syncPast() {
  if (!API_URL || !session || !session.token || pastLoading) return;
  pastLoading = true; pastErr = false; renderPast();
  fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ type: 'staff_today', token: session.token, past: 1, days: 60 }) })
    .then(function (res) { return res.json(); })
    .then(function (d) {
      pastLoading = false;
      if (!d || d.status !== 'ok') { pastErr = true; renderPast(); return; }
      var d0 = todayStr(), q = {}, byId = {}, all = load(LS_REC, []);
      load(LS_QUEUE, []).forEach(function (r) { q[r.id] = 1; });
      all.forEach(function (r) { byId[r.id] = r; });
      var keep = all.filter(function (r) { return !(r.biz === BIZ_KEY && r.type === 'sale' && r.date < d0) || q[r.id]; });
      d.records.forEach(function (s) { if (q[s.id] || s.type !== 'sale' || !(s.date < d0)) return; var l = byId[s.id]; keep.push(l ? Object.assign({}, l, s, { ddtd: l.ddtd || s.ddtd }) : s); });
      save(LS_REC, keep); renderPast();
      if (typeof ordAfterPast === 'function') ordAfterPast();   // захиалгын StorePay төлбөр (2026-11-28)
    })
    .catch(function () { pastLoading = false; pastErr = true; renderPast(); });
}
function updatePending(n) {
  netPill(); if (shellView === 'home') renderHome();
  var el = $('pending');
  if (!el) return;
  el.style.display = n ? 'block' : 'none';
  el.textContent = n + ' бичлэг илгээгдээгүй байна. Интернэт орохоор автоматаар илгээгдэнэ.';
}

// ── Өнөөдрийн жагсаалт ──
function todayRecords() {
  var d = todayStr();
  return load(LS_REC, []).filter(function (r) { return r.biz === BIZ_KEY && r.date === d; });
}
function todayTotals() {
  var t = { cash: 0, card: 0, transfer: 0, credit: 0, exp: 0, sales: 0 };
  todayRecords().forEach(function (r) {
    if (r.type === 'sale') {
      t.sales += r.amount;
      if (r.pay === 'Карт') t.card += r.amount;
      else if (r.pay === 'Шилжүүлэг') t.transfer += r.amount;
      else if (r.pay === 'Зээлээр' || r.pay === 'Урьдчилгаа' || isLater(r.pay)) t.credit += r.amount;   // кассанд мөнгө ороогүй
      else t.cash += r.amount;
    } else if (r.type === 'expense') t.exp += r.amount;
  });
  return t;
}
// ── Ирц: «Ирлээ» / «Явлаа» — ажилласан цаг удирдлагад харагдана ──
var SHOW_ATTEND = false;   // ирцийн мөрийг ажилтны хуудаснаас хассан (хэрэглэгчийн шийдвэр 2026-10-22)
function renderAttend() {
  if (!SHOW_ATTEND) { var ab = $('attBar'); if (ab) ab.remove(); return; }
  var bb = document.querySelector('.big-btns'); if (!bb || !staffName) return;
  if (!$('attBar')) bb.insertAdjacentHTML('beforebegin', '<div class="card att-bar" id="attBar"></div>');
  var a = todayRecords().filter(function (r) { return r.type === 'attend' && r.staff === staffName; });
  var inn = a.filter(function (r) { return r.item === 'Ирлээ'; })[0], out = a.filter(function (r) { return r.item === 'Явлаа'; }).pop();
  $('attBar').innerHTML = '<span>' + (inn ? 'Ирсэн <b>' + esc(inn.time) + '</b>' + (out ? ' · Явсан <b>' + esc(out.time) + '</b>' : '') : 'Ирцээ бүртгэнэ үү') + '</span>' +
    (!inn ? '<button class="btn sm" onclick="attend(\'Ирлээ\')">Ирлээ</button>' : !out ? '<button class="btn sm ghost" onclick="attend(\'Явлаа\')">Явлаа</button>' : '');
}
function attend(kind) {
  var __ptK = function () {
  addRecord({ type: 'attend', item: kind, amount: 0 });
  toast(kind === 'Ирлээ' ? 'Ирц бүртгэгдлээ' : 'Явсан цаг бүртгэгдлээ');
}; if (kind === 'Явлаа') ptConfirm('Ажлаа дуусгаж явж байна уу?', __ptK); else __ptK();
}
function renderToday() {
  if (typeof renderHome === 'function' && shellView === 'home') setTimeout(renderHome, 0);
  renderAttend();
  renderPast();
  if (BIZ.orders && typeof renderOrders === 'function') setTimeout(renderOrders, 0);   // табын тоо шинэчлэгдэнэ
  var t = todayTotals();
  // Захиалгаас үүссэн борлуулалт (баримтын дугаар = захиалгын ID) — дэлгүүрийн борлуулалтаас тусад нь
  var isOrd = function (r) { return r.type === 'sale' && typeof orders !== 'undefined' && orders.some(function (o) { return o.id === r.bill; }); };
  var oR = todayRecords().filter(isOrd), ordSum = oR.reduce(function (a, r) { return a + (Number(r.amount) || 0); }, 0);
  // Захиалга бүрээр өнөөдрийн цэвэр дүн (эзэн 2026-11-23): + бол өнөөдөр илгээсэн; − бол хуучин захиалгын бараа буцаж ирсэн; 0 бол өнөөдөр илгээгээд цуцалсан — тооцохгүй
  var byB = {}; oR.forEach(function (r) { byB[r.bill] = (byB[r.bill] || 0) + (Number(r.amount) || 0); });
  var ordOut = 0, ordOutN = 0, ordRet = 0, ordRetN = 0;
  Object.keys(byB).forEach(function (k) { var v = Math.round(byB[k]); if (v > 0) { ordOut += v; ordOutN++; } else if (v < 0) { ordRet += -v; ordRetN++; } });
  if ($('sumNew') && typeof orders !== 'undefined') { var nw = orders.filter(function (o) { return o.date === todayStr() && !ordDead(o); }); $('sumNew').innerHTML = fmt(nw.reduce(function (a, o) { return a + (Number(o.amount) || 0); }, 0)) + '<small class="sum-sub">' + nw.length + ' захиалга</small>'; }
  if ($('sumShop')) { $('sumShop').textContent = fmt(t.sales - ordSum); $('sumOrd').innerHTML = fmt(ordOut) + '<small class="sum-sub">' + ordOutN + ' захиалга</small>' + (ordRet ? '<small class="sum-sub" style="color:#B45309">Буцаж ирсэн бараа ' + fmt(ordRet) + ' (' + ordRetN + ')</small>' : ''); $('sumNet').textContent = fmt(t.sales - ordSum - t.exp); }
  else { $('sumSales').textContent = fmt(t.sales); $('sumNet').textContent = fmt(t.sales - t.exp); }
  $('sumExp').textContent = fmt(t.exp);
  document.querySelectorAll('.sum b').forEach(function (b) { b.classList.toggle('z', !!b.firstChild && b.firstChild.textContent === '₮0'); });   // тэг дүн саарал
  var recs = todayRecords().filter(function (r) { return r.type !== 'attend' && r.type !== 'boost' && !isOrd(r); }).slice().reverse();
  var hb = $('histBtn');
  if (!hb && $('todayList')) { $('todayList').insertAdjacentHTML('afterend', '<button class="btn ghost" id="histBtn" style="margin-top:8px" onclick="openEbHist()">Баримтын түүх (өмнөх өдрүүд)</button>'); hb = $('histBtn'); }
  if (hb) hb.style.display = ebEnabled() || load(LS_REC, []).some(function (r) { return r.ddtd; }) ? '' : 'none';
  if (!recs.length) {
    $('todayList').innerHTML = '<li class="muted">Өнөөдөр бичлэг алга байна</li>';
    return;
  }
  // Борлуулалтыг баримтаар бүлэглэнэ (нэг баримт = нэг мөр), бусад бичлэг (зарлага, касс хаалт) хэвээр
  var seen = {}, rows = [];
  recs.forEach(function (r) {
    if (r.type !== 'sale') { rows.push({ r: r }); return; }
    var k = billKey(r); if (seen[k]) return; seen[k] = 1; rows.push({ bill: k });
  });
  $('todayList').innerHTML = rows.map(function (row) {
    if (row.bill) {
      var b = billInfo(row.bill);
      return '<li class="bill-row" onclick="openBill(\'' + jsqS(row.bill) + '\')"><span><b>' + esc(b.items.slice(0, 3).join(', ') + (b.items.length > 3 ? ' +' + (b.items.length - 3) : '')) + '</b>' +
        '<small>' + esc(b.time) + ' · ' + esc(b.pays.join(' + ')) + (b.customer ? ' · ' + esc(b.customer) : '') + (b.note ? ' · 📝 ' + esc(b.note) : '') + (b.disc ? ' · хөнгөлөлт ' + fmt(b.disc) : '') +
        (b.ddtd ? ' · баримттай' : '') + (b.retAll ? ' · <b>буцаагдсан</b>' : b.ret ? ' · хэсэгчлэн буцаасан' : '') + '</small></span>' +
        '<span class="amt ' + (b.net < 0 ? 'r' : 'g') + '">' + (b.net < 0 ? '−' + fmt(-b.net) : fmt(b.net)) + '</span>' +
        (b.retAll || b.net <= 0 ? '' : '<button class="mini neg bill-x" onclick="event.stopPropagation();billCancel(\'' + jsqS(row.bill) + '\')">Цуцлах</button>') + '</li>';
    }
    var r = row.r;
    if (r.type === 'collect') {
      return '<li><span>Төлбөр орсон · ' + esc(r.customer || '') + '<small>' + r.time + ' · ' + esc(r.pay) + '</small></span><span class="amt g">+' + fmt(r.amount) + '</span></li>';
    }
    if (r.type === 'request') {
      return '<li><span>' + esc(r.category) + ' · ' + esc(r.customer || '') + '<small>' + r.time + ' · Мөнгөний хүсэлт</small></span><span class="amt">' + fmt(r.amount) + '</span></li>';
    }
    if (r.type === 'expense') {
      return '<li><span>' + esc(r.category) + (r.note ? ' · ' + esc(r.note) : '') +
        '<small>' + r.time + ' · Зарлага</small></span><span class="amt r">−' + fmt(r.amount) + '</span></li>';
    }
    return '<li><span>Касс хаасан<small>' + r.time + ' · Тоолсон ' + fmt(r.counted) +
      '</small></span><span class="amt">' + (r.diff ? (r.diff > 0 ? '+' : '−') + fmt(Math.abs(r.diff)) : '✓') + '</span></li>';
  }).join('');
}
// ── Өмнөх борлуулалт: сүүлийн 60 хоногийн бүх ажилтны дэлгүүрийн борлуулалт (серверээс, syncPast), өдрөөр ──
var pastDay = '';
function renderPast() {
  var tl = $('todayList'); if (!tl) return;
  if (!$('pastCard')) tl.parentNode.insertAdjacentHTML('afterend', '<div class="card" id="pastCard"><h2>Өмнөх борлуулалт ' + (API_URL ? '<button class="link" style="float:right;font-size:13px;font-weight:500" onclick="syncPast()">Шинэчлэх</button>' : '') + '</h2><div class="tabs" id="pastDays"></div><div id="pastSum" class="muted" style="margin:8px 0"></div><ul class="list" id="pastList"></ul></div>');
  if ($('pastCard') && typeof shellView !== 'undefined' && shellView && shellView !== 'dash') $('pastCard').style.display = 'none';
  var td = todayStr(), isOrd = function (r) { return typeof orders !== 'undefined' && orders.some(function (o) { return o.id === r.bill; }); };
  var recs = load(LS_REC, []).filter(function (r) { return r.biz === BIZ_KEY && r.type === 'sale' && r.date < td && !isOrd(r); });
  var days = []; recs.forEach(function (r) { if (days.indexOf(r.date) < 0) days.push(r.date); });
  days.sort().reverse();
  var st = pastLoading ? 'Серверээс татаж байна…' : pastErr ? 'Серверээс татаж чадсангүй — энэ төхөөрөмж дээрх бичлэгийг харуулж байна' : '';
  if (!days.length) { $('pastDays').innerHTML = ''; $('pastSum').textContent = st; $('pastList').innerHTML = pastLoading ? '' : '<li class="muted">Өмнөх өдрүүдэд борлуулалт алга</li>'; return; }
  if (days.indexOf(pastDay) < 0) pastDay = days[0];
  var yd = todayStr(new Date(Date.now() - 864e5));
  $('pastDays').innerHTML = days.slice(0, 14).map(function (d) {
    return '<button class="' + (d === pastDay ? 'on' : '') + '" onclick="pastDay=\'' + d + '\';renderPast()">' + (d === yd ? 'Өчигдөр' : d.slice(5)) + '</button>';
  }).join('') + (days.length > 14 ? '<select style="width:auto" onchange="pastDay=this.value;renderPast()"><option value="">Бусад…</option>' + days.slice(14).map(function (d) { return '<option' + (d === pastDay ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select>' : '');
  var seen = {}, keys = [];
  recs.filter(function (r) { return r.date === pastDay; }).reverse().forEach(function (r) { var k = billKey(r); if (!seen[k]) { seen[k] = 1; keys.push(k); } });
  var bills = keys.map(billInfo), tot = bills.reduce(function (a, b) { return a + b.net; }, 0);
  $('pastSum').innerHTML = esc(pastDay) + ' · ' + bills.length + ' баримт · нийт <b>' + fmt(tot) + '</b>' + (st ? '<br><small>' + esc(st) + '</small>' : '');
  $('pastList').innerHTML = bills.map(function (b) {
    return '<li class="bill-row" onclick="openBill(\'' + jsqS(b.key) + '\')"><span><b>' + esc(b.items.slice(0, 3).join(', ') + (b.items.length > 3 ? ' +' + (b.items.length - 3) : '')) + '</b>' +
      '<small>' + esc(b.time) + ' · ' + esc(b.pays.join(' + ')) + (b.staff ? ' · ' + esc(b.staff) : '') + (b.customer ? ' · ' + esc(b.customer) : '') + (b.disc ? ' · хөнгөлөлт ' + fmt(b.disc) : '') +
      (b.retAll ? ' · <b>буцаагдсан</b>' : b.ret ? ' · хэсэгчлэн буцаасан' : '') + '</small></span>' +
      '<span class="amt ' + (b.net < 0 ? 'r' : 'g') + '">' + (b.net < 0 ? '−' + fmt(-b.net) : fmt(b.net)) + '</span></li>';
  }).join('');
}
function jsqS(v) { return String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'"); }
// ── Баримт: бүх мөр, хөнгөлөлт, төлбөр, буцаалт ──
function billLines(key) { return load(LS_REC, []).filter(function (r) { return r.type === 'sale' && r.biz === BIZ_KEY && billKey(r) === key; }); }
// Борлуулалтын тайлбар (эзэн 2026-11-23): маягтын «Тайлбар» талбар — баримтын эхний мөрийн note-д «Тайлбар: …»
function saleNoteEnsure() {
  if ($('saleNote')) return;
  if ($('salePhoneHint')) $('salePhoneHint').insertAdjacentHTML('afterend', '<div class="pe-row" id="saleNoteWrap"><label for="saleNote">Тайлбар</label><input id="saleNote" maxlength="120" placeholder="заавал биш — жишээ: маргааш ирж авна"></div>');   // «Хэрэглэгчийн утас»-ны доор, сагсны алхамд харагдана
  else if ($('saleCustWrap')) $('saleCustWrap').insertAdjacentHTML('afterend', '<div id="saleNoteWrap"><label for="saleNote">Тайлбар (заавал биш)</label><input id="saleNote" maxlength="120" placeholder="Жишээ: маргааш ирж авна"></div>');
}
function saleNoteOf(L) { for (var i = 0; i < L.length; i++) { var m = String(L[i].note || '').match(/Тайлбар: ([^·\[]+)/); if (m) return m[1].trim(); } return ''; }
function billInfo(key) {
  var L = billLines(key), goods = L.filter(function (x) { return !isAdj(x.item) && x.amount > 0 && !/ \(буцаалт\)$/.test(x.item); });
  var pays = {}, disc = 0, ret = 0, net = 0;
  L.forEach(function (x) {
    net += Number(x.amount) || 0;
    if (baseItem(x.item) === DISC_ITEM && x.amount < 0) disc += -x.amount;
    if (/ \(буцаалт\)$/.test(x.item) && !isAdj(x.item)) ret += -x.amount;
  });
  // төлбөрийн хэлбэр тус бүрийн цэвэр дүн
  L.forEach(function (x) { if (!/ \(буцаалт\)$/.test(x.item)) pays[x.pay || 'Бэлэн'] = (pays[x.pay || 'Бэлэн'] || 0) + (Number(x.amount) || 0); });
  var gross = goods.reduce(function (a, x) { return a + x.amount; }, 0), f = L[0] || {};
  return { key: key, lines: L, goods: goods, items: goods.map(function (x) { return x.item + (x.qty !== 1 ? ' ×' + x.qty : ''); }), time: f.time || '', date: f.date || '', staff: f.staff || '',
    customer: f.customer || '', ddtd: (L.filter(function (x) { return x.ddtd; })[0] || {}).ddtd || '', pays: Object.keys(pays).filter(function (k) { return pays[k] > 0; }),
    payAmt: pays, note: saleNoteOf(L), disc: disc, gross: gross, ret: ret, retAll: L.some(function (x) { return x.returned; }) || (gross > 0 && ret >= gross - disc - 0.5), net: net };
}
function returnedQty(L, item) { return -L.filter(function (x) { return x.item === item + ' (буцаалт)'; }).reduce(function (a, x) { return a + (Number(x.qty) || 0); }, 0); }
function ensureBillSheet() {
  if ($('billSheet')) return;
  document.body.insertAdjacentHTML('beforeend', '<div class="sheet" id="billSheet" onclick="if(event.target===this)closeSheet(\'billSheet\')"><div class="panel bill-panel" id="billPanel"></div></div>');
}
function openBill(key) {
  ensureBillSheet();
  var b = billInfo(key), canRet = !b.retAll && b.goods.length;
  var rows = b.goods.map(function (x) {
    var back = returnedQty(b.lines, x.item);
    return '<tr><td>' + esc(x.item) + (back ? '<small>буцаасан ' + back + '</small>' : '') + '</td><td class="n">' + x.qty + ' × ' + fmt(x.price) + '</td><td class="n">' + fmt(x.amount) + '</td></tr>';
  }).join('');
  $('billPanel').innerHTML = '<div class="bill-h"><h2>Баримт</h2><button class="pos-x" onclick="closeSheet(\'billSheet\')">✕</button></div>' +
    '<p class="muted bill-meta">' + esc(b.date + ' ' + b.time) + ' · ' + esc(b.staff) + (b.customer ? ' · ' + esc(b.customer) : '') + (b.ddtd ? '<br>ДДТД ' + esc(b.ddtd) : '') + '</p>' +
    '<table class="bill-t">' + rows +
    (b.disc ? '<tr class="sub"><td>Хөнгөлөлт</td><td></td><td class="n neg">−' + fmt(b.disc) + '</td></tr>' : '') +
    (b.ret ? '<tr class="sub"><td>Буцаалт</td><td></td><td class="n neg">−' + fmt(b.ret) + '</td></tr>' : '') +
    '<tr class="tot"><td>Нийт</td><td></td><td class="n">' + fmt(b.net) + '</td></tr></table>' +
    '<p class="muted bill-pay">Төлбөр: ' + b.pays.map(function (k) { return esc(k) + ' ' + fmt(b.payAmt[k]); }).join(' + ') + '</p>' +
    '<div id="billRet"></div>' +
    '<div class="bill-acts"><button class="btn sm ghost2" onclick="printBill(\'' + jsqS(key) + '\')">Хэвлэх</button>' +
    (canRet ? '<button class="btn sm ghost2 neg" onclick="billCancel(\'' + jsqS(key) + '\')">Бүтнээр цуцлах</button>' : '') + (canRet ? (b.ddtd ? (typeof ebEnabled === 'function' && ebEnabled() ? '<button class="btn sm ghost2" onclick="closeSheet(\'billSheet\');ebReturn(\'' + b.goods[0].id + '\')">Бүтэн буцаах (И-баримт)</button>' : '') :
      '<button class="btn sm" onclick="billReturnForm(\'' + jsqS(key) + '\')">Буцаах</button>') : '') + '</div>' +
    (b.ddtd && canRet ? '<p class="muted" style="font-size:12px;margin-top:8px">И-баримттай баримтыг хэсэгчлэн буцаахдаа «Баримтын түүх» → «Засах»-аар шинэ баримт гаргана.</p>' : '');
  openSheet('billSheet');
}
// Буцаалт: мөр бүрээр тоо сонгож, шалтгаан бичнэ. Хөнгөлөлттэй баримт бол хөнгөлөлтийн хувиар бууруулж буцаана.
var RET_REASONS = ['Гэмтэлтэй, чанаргүй', 'Солих (өөр бараа авна)', 'Таалагдаагүй', 'Буруу бараа өгсөн', 'Бусад'];
function billReturnForm(key) {
  var b = billInfo(key);
  $('billRet').innerHTML = '<div class="ret-box"><b>Юуг буцаах вэ?</b>' + b.goods.map(function (x, i) {
    var left = Math.round((x.qty - returnedQty(b.lines, x.item)) * 1000) / 1000;
    return left > 0 ? '<label class="ret-l"><input type="checkbox" id="rtc' + i + '" checked> <span>' + esc(x.item) + '</span><input type="number" id="rtq' + i + '" min="0" max="' + left + '" step="any" value="' + left + '"><small>/ ' + left + '</small></label>' : '';
  }).join('') + '<label>Шалтгаан</label><select id="rtWhy">' + RET_REASONS.map(function (r) { return '<option>' + r + '</option>'; }).join('') + '</select>' +
    '<input id="rtNote" placeholder="Нэмэлт тайлбар (заавал биш)" style="margin-top:6px">' +
    '<button class="btn" onclick="billReturnSave(\'' + jsqS(key) + '\')">Буцаалт бүртгэх</button></div>';
}
function billReturnSave(key) {
  var b = billInfo(key), ratio = b.gross ? b.disc / b.gross : 0, out = [];
  var why = $('rtWhy').value + ($('rtNote').value.trim() ? ' · ' + $('rtNote').value.trim() : '');
  var mainPay = (b.goods[0] || {}).pay || 'Бэлэн';
  b.goods.forEach(function (x, i) {
    var cb = $('rtc' + i); if (!cb || !cb.checked) return;
    var left = x.qty - returnedQty(b.lines, x.item), q = Math.min(left, Number($('rtq' + i).value) || 0);
    if (!(q > 0)) return;
    var unit = Math.round(x.price * (1 - ratio) * 100) / 100;
    out.push({ type: 'sale', item: x.item + ' (буцаалт)', qty: -q, unit: x.unit, price: unit, amount: -Math.round(q * unit), pay: mainPay, bill: key, customer: x.customer || '', note: 'Буцаалт: ' + why });
  });
  if (!out.length) { toast('Буцаах бараа, тоогоо сонгоно уу'); return; }
  var tot = -out.reduce(function (a, r) { return a + r.amount; }, 0);
  ptConfirm('Буцаалт: ' + out.map(function (r) { return baseItem(r.item) + ' ×' + (-r.qty); }).join(', ') + '\nХэрэглэгчид буцаах: ' + fmt(tot) + ' (' + mainPay + ')\nШалтгаан: ' + why, function () {
  out.forEach(function (r) { stockTake(r.item, r.qty); });
  addRecords(out); toast('Буцаалт бүртгэгдлээ — бараа үлдэгдэлд нэмэгдлээ'); openBill(key);
});
}
// Баримтыг бүтнээр цуцлах: И-баримттай бол PosAPI-аар буцаана, үгүй бол буцаалтын мөр бичиж бараа үлдэгдэлд нэмнэ
function billCancel(key) {
  var b = billInfo(key); if (!b.goods.length || b.retAll) return;
  if (b.ddtd) { if (typeof ebEnabled === 'function' && ebEnabled()) { closeSheet('billSheet'); ebReturn(b.goods[0].id); } else toast('И-баримттай баримтыг цуцлахад PosAPI асаалттай байх ёстой'); return; }
  var ratio = b.gross ? b.disc / b.gross : 0, mainPay = b.goods[0].pay || 'Бэлэн', out = [];
  b.goods.forEach(function (x) {
    var q = x.qty - returnedQty(b.lines, x.item); if (!(q > 0)) return;
    var unit = Math.round(x.price * (1 - ratio) * 100) / 100;
    out.push({ type: 'sale', item: x.item + ' (буцаалт)', qty: -q, unit: x.unit, price: unit, amount: -Math.round(q * unit), pay: mainPay, bill: key, customer: x.customer || '', note: 'Буцаалт: Баримт цуцалсан' });
  });
  if (!out.length) return;
  var tot = -out.reduce(function (a, r) { return a + r.amount; }, 0);
  ptConfirm('Баримтыг бүтнээр цуцлах уу?\n' + b.items.join(', ') + '\nБуцаах: ' + fmt(tot) + ' (' + mainPay + ')' + (mainPay === 'StorePay' ? '\nStorePay-ийн мөнгийг StorePay-аас өөрөө буцаана уу.' : ''), function () {
  out.forEach(function (r) { stockTake(r.item, r.qty); });
  addRecords(out); closeSheet('billSheet'); toast('Баримт цуцлагдлаа — бараа үлдэгдэлд нэмэгдлээ');
});
}
// ── Баркод: утасны камераар уншуулж барааг сагсанд нэмнэ (Chrome Android / компьютер) ──
// Бүртгэлгүй баркод уншигдвал «аль бараа вэ?» гэж асууж холбоно — дараа нь автоматаар таньна.
var scan = { stream: null, timer: null, det: null, last: '', lastAt: 0, pending: '' };
function bcMap() { return load('nb_bc_' + BIZ_KEY, {}) || {}; }
function scanOpen() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { alert('Камер ашиглах боломжгүй — Chrome хөтөч, https хаяг дээр нээнэ үү.'); return; }
  var go = function () {
    ensureScanBox(); $('scanBox').style.display = 'flex'; $('scanMsg').textContent = 'Баркодоо камерт ойртуулна уу';
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(function (st) {
      scan.stream = st; var v = $('scanVideo'); v.srcObject = st; v.play();
      if ('BarcodeDetector' in window) { scan.det = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf', 'qr_code'] }); scan.timer = setInterval(scanTick, 350); }
      else $('scanMsg').textContent = 'Энэ хөтөч баркод уншихыг дэмжихгүй — Chrome ашиглана уу';
    }).catch(function (e) { $('scanMsg').textContent = 'Камер нээгдсэнгүй: ' + ((e && e.message) || e); });
  };
  go();
}
function scanClose() { clearInterval(scan.timer); if (scan.stream) scan.stream.getTracks().forEach(function (t) { t.stop(); }); scan.stream = null; var b = $('scanBox'); if (b) b.style.display = 'none'; scan.pending = ''; }
function ensureScanBox() {
  if ($('scanBox')) return;
  document.querySelector('#saleSheet .panel').insertAdjacentHTML('beforeend', '<div class="scan-box" id="scanBox" style="display:none"><div class="scan-in"><video id="scanVideo" playsinline muted></video><div class="scan-line"></div></div>' +
    '<div class="scan-msg" id="scanMsg"></div><div id="scanAsk"></div><button class="btn sm" onclick="scanClose()">Дуусгах</button></div>');
}
function scanTick() {
  var v = $('scanVideo'); if (!v || v.readyState < 2 || scan.pending) return;
  scan.det.detect(v).then(function (r) {
    if (!r.length) return; var code = r[0].rawValue, now = Date.now();
    if (code === scan.last && now - scan.lastAt < 2000) return; scan.last = code; scan.lastAt = now;
    scanHandle(code);
  }).catch(function () {});
}
function scanHandle(code) {
  var name = bcMap()[code], i = name ? products.findIndex(function (p) { return p.name === name; }) : -1;
  if (i >= 0) { pickProduct(i); $('scanMsg').textContent = '✓ ' + name; if (navigator.vibrate) navigator.vibrate(60); return; }
  scan.pending = code; var opts = products.map(function (p, k) { return '<option value="' + k + '">' + esc(p.name) + '</option>'; }).join('');
  $('scanMsg').textContent = 'Шинэ баркод ' + code + ' — аль бараа вэ?';
  $('scanAsk').innerHTML = '<select id="scanSel"><option value="">— Бараа сонгох —</option>' + opts + '</select><div class="sp-acts"><button class="btn sm" onclick="scanLink()">Холбох</button><button class="btn sm ghost2" onclick="scan.pending=\'\';$(\'scanAsk\').innerHTML=\'\'">Алгасах</button></div>';
}
function scanLink() {
  var k = $('scanSel').value, code = scan.pending; if (k === '' || !code) { toast('Бараагаа сонгоно уу'); return; }
  var p = products[Number(k)], m = bcMap(); m[code] = p.name; save('nb_bc_' + BIZ_KEY, m);
  if (API_URL) fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ type: 'barcode_set', token: session ? session.token : '', code: code, name: p.name }) }).catch(function () {});
  scan.pending = ''; $('scanAsk').innerHTML = ''; pickProduct(Number(k)); $('scanMsg').textContent = '✓ Холбогдлоо: ' + p.name;
}

// Энгийн баримт хэвлэх (И-баримтгүй дэлгүүрт ч)
function printBill(key) {
  if (typeof lblPrintReceipt === 'function' && navigator.bluetooth) return lblPrintReceipt(billBlocks(billInfo(key)));   // шошгоны принтертэй дэлгүүрт (Cozy) Niimbot-оор
  var b = billInfo(key), w = window.open('', '_blank', 'width=380,height=600'); if (!w) { toast('Цонх нээгдсэнгүй — хөтчийн popup-ыг зөвшөөрнө үү'); return; }
  w.document.write('<!doctype html><meta charset="utf-8"><title>Баримт</title><style>body{font-family:Arial,sans-serif;font-size:13px;padding:14px;max-width:300px}h3{text-align:center;margin:0 0 4px}p{margin:2px 0;text-align:center;color:#555}table{width:100%;border-collapse:collapse;margin-top:10px}td{padding:3px 0;border-bottom:1px dashed #ccc}td.n{text-align:right}tr.t td{font-weight:bold;border-bottom:0;padding-top:6px}</style>' +
    '<h3>' + esc(BIZ.name) + '</h3><p>' + esc(b.date + ' ' + b.time) + '</p><p>Ажилтан: ' + esc(b.staff) + '</p><table>' +
    b.goods.map(function (x) { return '<tr><td>' + esc(x.item) + '<br><small>' + x.qty + ' × ' + fmt(x.price) + '</small></td><td class="n">' + fmt(x.amount) + '</td></tr>'; }).join('') +
    (b.disc ? '<tr><td>Хөнгөлөлт</td><td class="n">−' + fmt(b.disc) + '</td></tr>' : '') + (b.ret ? '<tr><td>Буцаалт</td><td class="n">−' + fmt(b.ret) + '</td></tr>' : '') +
    '<tr class="t"><td>НИЙТ</td><td class="n">' + fmt(b.net) + '</td></tr></table><p style="margin-top:8px">' + b.pays.map(function (k) { return esc(k) + ' ' + fmt(b.payAmt[k]); }).join(' + ') + '</p>' +
    (b.ddtd ? '<p>ДДТД ' + esc(b.ddtd) + '</p>' : '') + '<p style="margin-top:10px">Баярлалаа!</p><script>window.print()<\/script>');
  w.document.close();
}

function billBlocks(b) {
  var L = [{ t: BIZ.name, px: 24, bold: 1, c: 1 }, { t: b.date + ' ' + b.time, px: 16, c: 1 }, { t: 'Ажилтан: ' + b.staff, px: 16, c: 1 }];
  if (b.customer) L.push({ t: 'Худалдан авагч: ' + b.customer, px: 16, c: 1 });
  L.push({ line: 1 });
  b.goods.forEach(function (x) { L.push({ t: x.item, px: 18, bold: 1 }, { l: x.qty + ' × ' + fmt(x.price), r: fmt(x.amount), px: 17 }); });
  if (b.disc) L.push({ l: 'Хөнгөлөлт', r: '−' + fmt(b.disc), px: 17 });
  if (b.ret) L.push({ l: 'Буцаалт', r: '−' + fmt(b.ret), px: 17 });
  L.push({ line: 1 }, { l: 'НИЙТ', r: fmt(b.net), px: 24, bold: 1 }, { t: b.pays.map(function (k) { return k + ' ' + fmt(b.payAmt[k]); }).join(' + '), px: 16 });
  if (b.ddtd) L.push({ t: 'ДДТД ' + b.ddtd, px: 14 });
  L.push({ t: 'Баярлалаа!', px: 18, c: 1 });
  return L;
}

// ── Modal ──
function sheetBodyCls() { document.body.classList.toggle('sheet-open', !!document.querySelector('.sheet.show')); }
function openSheet(id) { $(id).classList.add('show'); sheetBodyCls(); }
function closeSheet(id) { var e = $(id); if (e) e.classList.remove('show'); sheetBodyCls(); }

document.addEventListener('DOMContentLoaded', init);

// ── Удирдлагаас ирсэн даалгавар (нэвтрэхэд хуудасны дээд хэсэгт) ──
var myTasks = [];
function loadTasks() {
  if (!API_URL || !session || !session.token) return;
  fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ type: 'tasks', token: session.token }) })
    .then(function (r) { return r.json(); }).then(function (d) { if (d && d.status === 'ok') { myTasks = d.tasks; renderTasks(); } }).catch(function () {});
}
function renderTasks() {
  var box = $('taskBox');
  if (!box) { box = document.createElement('div'); box.id = 'taskBox'; var hT = $('homeTasks'); if (hT) hT.appendChild(box); else { var anchor = document.querySelector('#main .big-btns'); anchor.parentNode.insertBefore(box, anchor); } }
  var isAi = function (t) { return /\(AI\)/.test(String(t.from || '')) || t.kind === 'Ажилтнаас'; };
  var all = myTasks.filter(function (t) { return t.status === 'Шинэ'; }), open = all.filter(function (t) { return !isAi(t); });
  aiRender(myTasks.filter(function (t) { return t.kind === 'Ажилтнаас' ? (!session || t.staffId === session.staffId || t.from === session.name) : isAi(t) && t.status === 'Шинэ'; }));
  var nq = open.filter(function (t) { return t.kind === 'Асуулт'; }).length;
  box.innerHTML = open.length ? '<div class="card task-card"><h2>' + (nq === open.length ? 'Удирдлагаас ирсэн асуулт' : nq ? 'Удирдлагаас ирсэн даалгавар, асуулт' : 'Удирдлагаас ирсэн даалгавар') + ' (' + open.length + ')</h2><ul class="list">' + open.map(function (t) {
    var late = t.due && t.due < todayStr();
    return '<li><span>' + esc(t.title) + (t.note ? '<small>' + esc(t.note) + '</small>' : '') + '<small>' + (t.due ? 'Хугацаа: ' + t.due + (late ? ' · хэтэрсэн' : '') : '') + ' · ' + esc(t.from || '') + '</small></span>' +
      (t.kind === 'Асуулт' ? '<span class="tk-ans"><input id="tkA_' + t.id + '" placeholder="Хариултаа бичнэ үү"><button class="mini" style="color:var(--green)" onclick="taskDone(\'' + t.id + '\')">Хариулах</button></span>'
        : '<button class="mini" style="color:var(--green)" onclick="taskDone(\'' + t.id + '\')">Хийсэн</button>') + '</li>';
  }).join('') + '</ul></div>' : '';
}
// ── AI туслах (Болормаа) — асуултууд баруун доод буланд чат цонхоор ──
var aiOpen = false;
function aiRender(L) {
  var btn = $('aiFab'), pan = $('aiPanel');
  if (!btn) {
    btn = document.createElement('button'); btn.id = 'aiFab'; btn.className = 'ai-fab'; btn.setAttribute('aria-label', 'AI туслах — асуулт');
    btn.onclick = function () { aiOpen = !aiOpen; $('aiPanel').style.display = aiOpen ? 'flex' : 'none'; };
    pan = document.createElement('div'); pan.id = 'aiPanel'; pan.className = 'ai-panel';
    document.body.appendChild(pan); var tr = document.querySelector('#main .top .right'); if (tr) tr.insertBefore(btn, tr.firstChild); else document.body.appendChild(btn);   // Premium Phase 2: дээд мөрөнд
  }
  var Q = L.filter(function (t) { return t.kind !== 'Ажилтнаас'; }), Mine = L.filter(function (t) { return t.kind === 'Ажилтнаас'; });
  btn.innerHTML = '<span class="ai-av">AI</span>' + (Q.length ? '<b>' + Q.length + '</b>' : '<span style="padding-right:4px">Асуух</span>');
  pan.innerHTML = '<div class="ai-head"><span class="ai-av">AI</span><div><b>AI туслах</b><small>Асуулт</small></div><button class="ai-x" onclick="aiOpen=false;$(\'aiPanel\').style.display=\'none\'">✕</button></div>' +
    '<div class="ai-body">' + Mine.map(function (t) {
      return '<div class="ai-me">' + esc(t.title) + '</div>' + (t.answer ? '<div class="ai-msg" style="white-space:pre-line">' + esc(t.answer) + '</div>' : '<small class="muted" style="align-self:flex-end">' + (t.wait ? 'AI бодож байна…' : 'Хариу хүлээгдэж байна…') + '</small>');
    }).join('') + Q.map(function (t) {
      return '<div class="ai-msg">' + esc(t.title) + (t.note ? '<small>' + esc(String(t.note).replace(/\s*—\s*Болормаа.*$/, '')) + '</small>' : '') + '</div>' +
        '<div class="ai-ans"><input id="tkA_' + t.id + '" placeholder="Хариултаа бичнэ үү" onkeydown="if(event.key===\'Enter\')taskDone(\'' + t.id + '\')"><button onclick="taskDone(\'' + t.id + '\')">Илгээх</button></div>';
    }).join('') + (L.length ? '' : '<small class="muted">Бараа, захиалга, касс, бүртгэлийн талаар асуух зүйлээ бичээрэй. Хариулт энд ирнэ.</small>') + '</div>' +
    '<div class="ai-ask"><input id="aiAskIn" placeholder="AI туслахаас асуух…" maxlength="500" onkeydown="if(event.key===\'Enter\')aiAsk()"><button onclick="aiAsk()">Илгээх</button></div>';
  pan.style.display = aiOpen ? 'flex' : 'none';
  var bd = pan.querySelector('.ai-body'); if (bd) bd.scrollTop = bd.scrollHeight;
}
function aiAsk() {
  var i = $('aiAskIn'), q = i ? i.value.trim() : '';
  if (q.length < 2) { toast('Асуултаа бичнэ үү'); return; }
  if (!API_URL || !session || !session.token) { toast('Нэвтэрсэн байх шаардлагатай'); return; }
  var tmp = { id: 'tmp' + Date.now(), kind: 'Ажилтнаас', title: q, from: session.name, staffId: session.staffId || '', status: 'Шинэ', answer: '', wait: 1 };
  myTasks = (myTasks || []).concat([tmp]); aiOpen = true; renderTasks();   // асуулт шууд харагдана, хариуг хүлээх зуур «бодож байна»
  var j = $('aiAskIn'); if (j) { j.disabled = true; j.placeholder = 'AI бодож байна…'; }
  var drop = function () { myTasks = myTasks.filter(function (t) { return t !== tmp; }); };
  fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ type: 'staff_ask', text: q, token: session.token }) })
    .then(function (r) { return r.json(); }).then(function (d) {
      if (d && d.status === 'ok') { tmp.id = d.id || tmp.id; tmp.wait = 0; tmp.answer = d.answer || ''; if (!d.answer) toast('Асуулт илгээгдлээ — хариулт энд ирнэ'); renderTasks(); loadTasks(); }
      else { drop(); renderTasks(); var k = $('aiAskIn'); if (k) k.value = q; toast('Алдаа гарлаа'); }
    })
    .catch(function () { drop(); renderTasks(); var k = $('aiAskIn'); if (k) k.value = q; toast('Интернэт холболтоо шалгана уу'); });
}
function taskDone(id) {
  var a = $('tkA_' + id), ans = a ? a.value.trim() : '';
  if (a && !ans) { toast('Хариултаа бичнэ үү'); a.focus(); return; }
  fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ type: 'task_done', id: id, answer: ans, token: session.token }) })
    .then(function (r) { return r.json(); }).then(function (d) { if (d && d.status === 'ok') { toast(a ? 'Хариулт илгээгдлээ' : 'Тэмдэглэгдлээ'); loadTasks(); } else toast('Алдаа гарлаа'); })
    .catch(function () { toast('Интернэт холболтоо шалгана уу'); });
}

// ── Санамж: удирдлагын бичсэн (серверээс) + системийн шинэчлэлийн санамж — хуудасны дээд хэсэгт ──
var SYS_NOTICES = [
];
function noticeShow() {
  var wrap = document.querySelector('#main .wrap'); if (!wrap) return;
  var today = new Date().toISOString().slice(0, 10), L = (load('nb_notice_' + BIZ_KEY, []) || []).concat(SYS_NOTICES.filter(function (n) { return today <= n.until; }));
  var box = document.getElementById('noticeBox');
  if (!box) { box = document.createElement('div'); box.id = 'noticeBox'; box.setAttribute('data-view', 'home'); var hv = $('homeView'); if (hv) hv.insertBefore(box, hv.firstChild); else wrap.insertBefore(box, wrap.firstChild); }
  box.innerHTML = L.map(function (n) {
    return '<div style="border:1px solid var(--line,#ddd);border-left:3px solid var(--accent,#c9a227);border-radius:8px;padding:10px 12px;margin-bottom:10px;font-size:14px;white-space:pre-wrap;background:var(--card,#fff)">' +
      esc(n.text) + (n.at ? '<div style="font-size:12px;opacity:.6;margin-top:4px">Удирдлага · ' + esc(n.at) + '</div>' : '') + '</div>';
  }).join('');
}
document.addEventListener('DOMContentLoaded', noticeShow);

// ── Шинэ барааны судалгаа: аль ч ажилтан санаа оруулна, бүх дэлгүүрийн ажилтанд харагдана; эзэн самбараас төлөв өгнө ──
var resItems = null, resMe = '', resF = { q: '', biz: '', st: '' }, RES_CURS = [['MNT', '₮'], ['CNY', '¥'], ['USD', '$'], ['KRW', '₩']];
var RES_ST_C = { 'Шинэ': 'n', 'Судалж байна': 'b', 'Захиалах': 'g', 'Татгалзсан': 'r' };
function resCurSym(c) { var x = RES_CURS.filter(function (k) { return k[0] === c; })[0]; return x ? x[1] : ''; }
function resMoney(n, c) { return n ? (c && c !== 'MNT' ? resCurSym(c) + Number(n).toLocaleString('en-US') : fmt(n)) : ''; }
function loadResearch() {
  if (!API_URL || !session || !session.token) { renderResearch(); return; }
  if (!resItems) $('resList').innerHTML = '<p class="muted">Ачаалж байна…</p>';
  fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ type: 'research', token: session.token }) })
    .then(function (r) { return r.json(); }).then(function (d) {
      if (!d || d.status !== 'ok') { toast('Судалгаа ачаалсангүй'); return; }
      resItems = d.items || []; resMe = d.me || ''; renderResearch();
    }).catch(function () { toast('Интернэт холболтоо шалгана уу'); });
}
function renderResearch() {
  var el = $('resList'); if (!el) return;
  var L = resItems || [], bz = {}; L.forEach(function (r) { bz[r.biz] = r.bizName || r.biz; });
  var fb = $('resBiz'); if (fb) fb.innerHTML = '<option value="">Бүх дэлгүүр</option>' + Object.keys(bz).map(function (k) { return '<option value="' + esc(k) + '"' + (resF.biz === k ? ' selected' : '') + '>' + esc(bz[k]) + '</option>'; }).join('');
  var q = resF.q.toLowerCase().trim();
  var V = L.filter(function (r) {
    return (!resF.biz || r.biz === resF.biz) && (!resF.st || r.status === resF.st) &&
      (!q || [r.name, r.supplier, r.note, r.by, r.link].join(' ').toLowerCase().indexOf(q) >= 0);
  });
  $('resCount').textContent = L.length ? V.length + ' / ' + L.length : '';
  el.innerHTML = V.length ? V.map(function (r) {
    var mine = r.staffId === resMe, mnt = r.cur === 'MNT' || !r.cur, mg = mnt && r.buy && r.sell ? r.sell - r.buy : null;
    var host = ''; try { host = r.link ? new URL(r.link).hostname.replace(/^www\./, '') : ''; } catch (e) {}
    return '<div class="res-it">' +
      (r.thumb ? '<img class="res-th" src="' + esc(r.thumb) + '" alt="" onclick="resImgOpen(\'' + r.id + '\')">' : '<div class="res-th res-noimg">Зураггүй</div>') +
      '<div class="res-b"><div class="res-top"><b>' + esc(r.name) + '</b><span class="st ' + (RES_ST_C[r.status] || 'n') + '">' + esc(r.status) + '</span></div>' +
      '<div class="res-p">' + (r.buy ? '<span>Авах: <b>' + resMoney(r.buy, r.cur) + '</b></span>' : '') + (r.sell ? '<span>Зарах (таамаг): <b>' + fmt(r.sell) + '</b></span>' : '') +
        (mg != null ? '<span>Зөрүү: <b>' + fmt(mg) + '</b>' + (r.buy > 0 ? ' (' + Math.round(mg / r.buy * 100) + '%)' : '') + '</span>' : '') + '</div>' +
      (r.supplier || host ? '<div class="res-s">' + (r.supplier ? 'Нийлүүлэгч: ' + esc(r.supplier) : '') + (host ? (r.supplier ? ' · ' : '') + '<a href="' + esc(r.link) + '" target="_blank" rel="noopener">' + esc(host) + ' ↗</a>' : '') + '</div>' : '') +
      (r.note ? '<div class="res-n">' + esc(r.note) + '</div>' : '') +
      (r.reply ? '<div class="res-r">Удирдлага: ' + esc(r.reply) + '</div>' : '') +
      '<small class="muted">' + esc(r.by) + ' · ' + esc(r.bizName || r.biz) + ' · ' + esc(r.at) + '</small>' +
      (mine && r.status === 'Шинэ' ? ' <button class="link" onclick="resCancel(\'' + r.id + '\')">Цуцлах</button>' : '') + '</div></div>';
  }).join('') : '<p class="muted">' + (L.length ? 'Хайлтад тохирох бараа алга.' : 'Одоогоор судалгаа алга. «＋ Шинэ бараа» дарж эхний санаагаа оруулаарай.') + '</p>';
}
function resSheetEl() {
  var s = $('resSheet');
  if (!s) { s = document.createElement('div'); s.className = 'sheet'; s.id = 'resSheet'; s.onclick = function (e) { if (e.target === s) closeSheet('resSheet'); }; s.innerHTML = '<div class="panel"></div>'; document.body.appendChild(s); }
  return s.querySelector('.panel');
}
function openResearch() {
  resSheetEl().innerHTML = '<h2>Шинэ барааны судалгаа</h2>' +
    '<label for="rsName">Барааны нэр *</label><input id="rsName" maxlength="120" placeholder="Жишээ: Аяллын дэр, хийтэй">' +
    '<label for="rsImg">Зураг</label><input id="rsImg" type="file" accept="image/*">' +
    '<label for="rsLink">Холбоос (1688, Taobao, сайт)</label><input id="rsLink" type="url" inputmode="url" placeholder="https://…">' +
    '<label for="rsSup">Нийлүүлэгч</label><input id="rsSup" maxlength="120" placeholder="Дэлгүүр, хүний нэр, утас">' +
    '<div class="row2"><div><label for="rsBuy">Авах үнэ</label><input id="rsBuy" type="number" inputmode="decimal" min="0"></div>' +
    '<div><label for="rsCur">Валют</label><select id="rsCur">' + RES_CURS.map(function (c) { return '<option value="' + c[0] + '">' + c[1] + ' ' + c[0] + '</option>'; }).join('') + '</select></div></div>' +
    '<label for="rsSell">Зарах үнэ (таамаг, ₮)</label><input id="rsSell" type="number" inputmode="numeric" min="0">' +
    '<label for="rsNote">Тэмдэглэл</label><textarea id="rsNote" rows="3" maxlength="1000" placeholder="Яагаад зарагдах вэ, хэн авах вэ, өрсөлдөгчийн үнэ, тоо ширхэг…"></textarea>' +
    '<button class="btn" id="rsBtn" onclick="submitResearch()">Хадгалах</button><button class="btn ghost" onclick="closeSheet(\'resSheet\')">Болих</button>';
  openSheet('resSheet');
}
function resShrink(file, max, q, cb) {   // зургийг max px, JPEG болгоно
  var r = new FileReader();
  r.onload = function () {
    var im = new Image();
    im.onload = function () {
      var k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      cb(c.toDataURL('image/jpeg', q));
    };
    im.onerror = function () { cb(''); };
    im.src = r.result;
  };
  r.onerror = function () { cb(''); };
  r.readAsDataURL(file);
}
function submitResearch() {
  var a = { name: $('rsName').value.trim(), link: $('rsLink').value.trim(), supplier: $('rsSup').value.trim(), buy: $('rsBuy').value, cur: $('rsCur').value, sell: $('rsSell').value, note: $('rsNote').value.trim() };
  if (a.name.length < 2) { toast('Барааны нэрээ бичнэ үү'); $('rsName').focus(); return; }
  if (a.link && !/^https?:\/\//i.test(a.link)) a.link = 'https://' + a.link;
  if (!API_URL || !session || !session.token) { toast('Нэвтэрсэн байх шаардлагатай'); return; }
  var f = ($('rsImg').files || [])[0], btn = $('rsBtn');
  btn.disabled = true; btn.textContent = 'Хадгалж байна…';
  var send = function () {
    fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ type: 'research', add: a, token: session.token }) })
      .then(function (r) { return r.json(); }).then(function (d) {
        btn.disabled = false; btn.textContent = 'Хадгалах';
        if (!d || d.status !== 'ok') { toast(d && d.error === 'size' ? 'Зураг хэт том байна' : 'Хадгалж чадсангүй'); return; }
        closeSheet('resSheet'); toast('✓ Судалгаа хадгалагдлаа'); loadResearch();
      }).catch(function () { btn.disabled = false; btn.textContent = 'Хадгалах'; toast('Интернэт холболтоо шалгана уу'); });
  };
  if (!f) { send(); return; }
  resShrink(f, 200, 0.6, function (th) {
    resShrink(f, 1000, 0.72, function (big) { a.thumb = th; a.img = big; send(); });
  });
}
function resCancel(id) {
  ptConfirm('Энэ судалгааг цуцлах уу?', function () {
  fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ type: 'research', cancelId: id, token: session.token }) })
    .then(function (r) { return r.json(); }).then(function (d) { if (d && d.status === 'ok') { toast('Цуцаллаа'); loadResearch(); } else toast('Алдаа гарлаа'); })
    .catch(function () { toast('Интернэт холболтоо шалгана уу'); });
});
}
function resImgOpen(id) {
  var r = (resItems || []).filter(function (x) { return x.id === id; })[0]; if (!r) return;
  var p = resSheetEl();
  p.innerHTML = '<h2>' + esc(r.name) + '</h2><img id="rsBig" src="' + esc(r.thumb) + '" alt="" style="width:100%;border-radius:8px">' +
    (r.img ? '<p class="muted" id="rsBigMsg">Том зураг ачаалж байна…</p>' : '') + '<button class="btn ghost" onclick="closeSheet(\'resSheet\')">Хаах</button>';
  openSheet('resSheet');
  if (!r.img) return;
  fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ type: 'research', img: id, token: session.token }) })
    .then(function (x) { return x.json(); }).then(function (d) { var m = $('rsBigMsg'); if (d && d.status === 'ok' && $('rsBig')) { $('rsBig').src = d.img; if (m) m.remove(); } else if (m) m.textContent = 'Том зураг ачаалсангүй'; })
    .catch(function () {});
}

// ═══ Boost v2 (эзэн 2026-11-30 «BOOST MODULE COMPLETE REBUILD»): ажилтан НЭГ л удаа — бараа, нийт төсөв ($), хоног. Линк, screenshot, эхэлсэн өдөр — заавал биш.
// Өдөр бүр, дуусахад, долоо хоногийн эцэст юу ч бичихгүй. Бодит зарцуулалтыг Meta API эсвэл нягтлан баталгаажуулна (ажилтан биш).
// «Зөвшөөрсөн» = дотоод системд төсөв хуваарилсан; Meta дээр эхэлсэн гэсэн үг биш. Төсвийн дэлгэрэнгүй тооцоо сервер дээр (staff_boost).
var bxS = null, bxTabK = 'active', bxMon = '', bxImg = '', bxId = '', bxBusy = false, bxItems = [], BX_MAXI = 3;   // bxItems — нэг постод хамт boost хийх бараа (эзэн 2026-11-30: «2 3 бараа хамтад нь»)
function renderBoost() { bbOldOn = false; bbCur = null; bxMon = ''; bxTabK = 'active'; bxFormReset(); $('bbList').style.display = ''; bxSkel(); bxLoad(); }
function bxFormReset() { var f = $('bbForm'); f.className = 'card'; f.removeAttribute('style'); f.style.display = 'none'; f.innerHTML = ''; }   // хуучин төсвийн дэлгэц bbForm-ийг «card»-аар ашиглана
function bxSkel() { $('bbList').innerHTML = '<div class="bx"><div class="bx-card muted">Ачаалж байна…</div></div>'; }
function bxLoad() {
  postJSON({ type: 'staff_boost', token: session.token, op: 'state', mon: bxMon || undefined }, function (err, d) {
    if (bbOldOn || shellView !== 'boost' || $('bbForm').style.display !== 'none') return;   // хуучин төсөв / маягт / өөр хуудас руу шилжсэн
    if (err || !d || d.status !== 'ok') { $('bbList').innerHTML = '<div class="bx"><div class="bx-empty">' + bxI('alert') + '<b>Ачаалж чадсангүй</b>Интернэт холболтоо шалгаад дахин оролдоно уу.<div class="bx-foot" style="justify-content:center"><button class="bx-btn ghost" onclick="bxSkel();bxLoad()">' + bxI('refresh') + 'Дахин</button></div></div></div>'; return; }
    bxS = d; if (!bxMon) bxMon = d.week.mon; bxDraw();
  });
}
function bxWeek(n) { if (!bxS) return; bxMon = n === 0 ? bxS.cur.mon : boostAddDays(bxS.week.mon, 7 * n); bxSkel(); bxLoad(); }
function bxTab(k) { bxTabK = k; bxDraw(); }
function bxDraw() {
  var d = bxS, w = d.week, B = d.budget || {}, u = B.usd, isCur = w.mon === d.cur.mon, st = B.state || 'none';
  var M = function (usdK, mnt) { return bxMoney(u ? u[usdK] : null, mnt); };
  // ── Толгой: долоо хоног сонгох + шинэ Boost ──
  var head = '<div class="bx-head"><div class="bx-wk"><button class="bx-ib" onclick="bxWeek(-1)" aria-label="Өмнөх долоо хоног">' + bxI('left') + '</button><b>' + w.mon.slice(5) + ' – ' + w.sun.slice(5) + ' <small class="muted" style="font-weight:500">· ' + Number(w.week.slice(-2)) + '-р 7 хоног</small></b>' +
    '<button class="bx-ib" onclick="bxWeek(1)" aria-label="Дараагийн долоо хоног"' + (d.next ? '' : ' disabled') + '>' + bxI('right') + '</button></div>' + (isCur ? '' : '<button class="bx-btn ghost sm" onclick="bxWeek(0)">Энэ долоо хоног</button>') +
    '<span class="sp"></span><button class="bx-btn" onclick="bxForm()">' + bxI('plus') + 'Шинэ Boost</button></div>';
  // ── Төсөв ──
  var avail = isCur && d.leftUsd != null ? d.leftUsd : u ? u.available : null, availM = isCur ? d.left : B.available;
  var big = st === 'none' ? '<b class="na">Төсөв батлагдаагүй</b><div class="sub">Удирдлага Даваа гарагт батална. Boost бүртгэвэл батлах хүсэлт болж очно.</div>'
    : st === 'zero' ? '<b class="na">$0 баталсан</b><div class="sub">Энэ долоо хоногт Boost-д төсөв гаргаагүй. Бүртгэвэл нэмэлт төсвийн хүсэлт болно.</div>'
    : st === 'exhausted' ? '<b class="na">Төсөв дууссан</b><div class="sub">Батлагдсан төсөв бүгд хуваарилагдсан. Шинэ Boost → нэмэлт төсвийн хүсэлт.</div>'
    : st === 'over' ? '<b class="na" style="color:var(--bx-bad)">Хэтэрсэн ' + M('overrun', B.actual - B.total) + '</b><div class="sub">Бодит зарцуулалт батлагдсан төсвөөс их.</div>'
    : '<b>' + (avail != null ? bxUsd(avail) : fmt(availM)) + '</b><div class="sub">' + (avail != null && availM != null ? '≈ ' + fmt(availM) + ' · ' : '') + 'шинээр Boost-д хуваарилж болно</div>';
  var kp = function (lbl, v, em, cls) { return '<div class="bx-kpi' + (cls ? ' ' + cls : '') + '"><small>' + lbl + '</small><b>' + v + '</b>' + (em ? '<em>' + em + '</em>' : '') + '</div>'; };
  var na = st === 'none' ? '—' : null;
  var kpis = '<div class="bx-kpis">' + kp('Батлагдсан', na || M('total', B.total), st === 'none' ? 'батлагдаагүй' : '') + kp('Хуваарилсан', M('allocated', B.allocated), B.pending ? B.pending + ' хүсэлт хүлээгдэж' : '') +
    kp('Бодит зарцуулалт', M('actual', B.actual), B.unverified ? 'баталгаажаагүй ' + M('unverified', B.unverified) : B.actual > 0.5 ? 'баталгаажсан' : 'Boost бүртгэгдээгүй') + kp('Зарцуулаагүй', M('allocUnspent', B.allocUnspent), 'хуваарилсан боловч') + '</div>';
  var tot = u ? u.total : B.total, sp = u ? u.actual : B.actual, au = u ? u.allocUnspent : B.allocUnspent, ov = u ? u.overrun : B.total < B.actual ? B.actual - B.total : 0;
  var bar = st === 'none' ? '' : bxBar(tot, sp, au, ov) + '<div class="bx-leg"><span><i class="s"></i>Бодит</span><span><i class="a"></i>Хуваарилсан, зарцуулаагүй</span><span><i class="v"></i>Боломжтой</span>' + (ov > 0 ? '<span><i class="o"></i>Хэтэрсэн</span>' : '') + '</div>';
  var rateN = u && !d.rateOk && d.rate ? '<div class="bx-note warn">' + bxI('info') + '<span>Энэ долоо хоногийн $ ханш батлагдаагүй — ₮ дүн өмнөх ханшаар ($1 = ' + fmt(d.rate) + ') урьдчилсан.</span></div>' : '';
  var card = '<div class="bx-card"><div class="bx-head" style="margin:0 0 8px"><h3 style="margin:0">' + bxI('wallet') + 'Долоо хоногийн төсөв</h3>' + bxStateChip(st) + '</div>' +
    '<div class="bx-bud"><div class="bx-big"><small>Шинээр ашиглах боломжтой</small>' + big + '</div>' + kpis + '</div>' + bar + rateN + '</div>';
  // ── Boost-ууд: табаар ──
  var G = { active: [], pending: [], done: [], cancelled: [] };
  (d.boosts || []).forEach(function (b) { (G[b.group] || G.cancelled).push(b); });
  var tabs = [['active', 'Идэвхтэй', G.active.length], ['pending', 'Хүлээгдэж буй', G.pending.length], ['done', 'Дууссан', G.done.length], ['cancelled', 'Цуцлагдсан', G.cancelled.length], ['history', 'Өмнөх бүртгэл', (d.history || []).length]];
  var tb = '<div class="bx-tabs" role="tablist">' + tabs.map(function (t) { return '<button role="tab" class="' + (bxTabK === t[0] ? 'on' : '') + '" onclick="bxTab(\'' + t[0] + '\')">' + t[1] + '<span>' + t[2] + '</span></button>'; }).join('') + '</div>';
  var L = bxTabK === 'history' ? (d.history || []) : G[bxTabK] || [];
  var EMPTY = { active: ['Идэвхтэй Boost алга', isCur ? 'Шинэ Boost бүртгэхэд 3 зүйл л хэрэгтэй: бараа, нийт $ төсөв, хоног.' : 'Энэ долоо хоногт идэвхтэй Boost байгаагүй.'], pending: ['Хүлээгдэж буй хүсэлт алга', 'Төсөв хүрэлцэхгүй үед бүртгэсэн Boost энд удирдлагын шийдвэрийг хүлээнэ.'],
    done: ['Дууссан Boost алга', 'Төлөвлөсөн хоног нь дууссан Boost энд харагдана.'], cancelled: ['Цуцлагдсан Boost алга', ''], history: ['Өмнөх бүртгэл алга', 'Өмнөх долоо хоногуудын Boost энд харагдана.'] }[bxTabK];
  var list = L.length ? '<div class="bx-grid">' + L.map(bxCard).join('') + '</div>' : '<div class="bx-empty">' + bxI(bxTabK === 'pending' ? 'clock' : bxTabK === 'cancelled' ? 'ban' : 'inbox') + '<b>' + EMPTY[0] + '</b>' + EMPTY[1] +
    (bxTabK === 'active' && isCur ? '<div class="bx-foot" style="justify-content:center"><button class="bx-btn" onclick="bxForm()">' + bxI('plus') + 'Шинэ Boost</button></div>' : '') + '</div>';
  var old = '<p style="margin:14px 0 0;font-size:12.5px"><button class="bx-link" onclick="renderBoostOld()">Хуучин төсвийн задаргаа (2026-11 хүртэлх бүртгэл)</button></p>';
  $('bbList').innerHTML = '<div class="bx">' + head + card + tb + list + old + '</div>';
}
function bxCard(b) {
  var mine = !!b.mine, gen = b.items.length === 1 && b.items[0] === 'Ерөнхий реклам', usd = b.cur === 'USD';
  var money = function (v, m) { return usd && v != null ? bxUsd(v) : fmt(Math.round(m || 0)); };
  var spent = b.verifiedOk ? money(b.spentUsd, b.spentMnt) + (b.actualSrc ? '' : '') : '<b class="na">Бодит зарцуулалт баталгаажаагүй</b>';
  var left = b.verifiedOk ? (b.over ? '<span style="color:var(--bx-bad)">−' + money(usd ? b.spentUsd - b.usd : null, b.spentMnt - b.mnt) + '</span>' : money(b.leftUsd, b.leftMnt)) : '—';
  var can = mine && (b.status === 'Хүлээгдэж' || (b.status === 'Идэвхтэй' && !b.verifiedOk && !b.metaLinked));
  return '<div class="bx-item' + (mine ? ' mine' : '') + '"><div class="bx-it-h"><div class="bx-thumb">' + (gen ? bxI('mega') : bxMono(b.items[0]) + (b.items.length > 1 ? '<small style="font-size:10px;margin-left:1px">+' + (b.items.length - 1) + '</small>' : '')) + '</div><div class="bx-it-t"><b>' + esc(gen ? 'Ерөнхий реклам' : b.items.join(', ')) + '</b>' +
    '<small>' + bxI('user') + ' ' + esc(mine ? 'Та' : b.staff) + ' · ' + esc(String(b.reg).slice(5, 10)) + ' бүртгэсэн' + (b.productId ? ' · ' + esc(b.productId) : '') + '</small></div></div>' +
    '<div class="bx-chips">' + bxStatusChip(b) + bxPhaseChip(b) + (b.status === 'Идэвхтэй' ? bxMetaChip(b) : '') + '</div>' +
    '<small class="muted">' + bxI('cal') + ' ' + b.start.slice(5) + ' – ' + b.end.slice(5) + ' · ' + b.days + ' хоног · өдөрт ' + (usd ? bxUsd(b.daily) : fmt(b.dailyMnt)) + (b.week !== bxS.week.week ? ' · ' + esc(b.week) + '-ийн төсвөөс' : '') + '</small>' +
    '<div class="bx-nums"><div><small>Нийт төсөв</small><b>' + money(b.usd, b.mnt) + '</b></div><div><small>Бодит</small>' + (b.verifiedOk ? '<b>' + spent + '</b>' : spent) + '</div><div><small>Үлдэгдэл</small><b>' + left + '</b></div></div>' +
    (b.verifiedOk ? bxBar(b.mnt, Math.min(b.spentMnt, b.mnt), 0, b.over ? b.spentMnt - b.mnt : 0, 1) : '') +
    (b.sales ? '<div class="bx-sales">' + bxI('chart') + '<span>Boost-ийн хугацаанд (' + b.start.slice(5) + ' – ' + b.sales.to.slice(5) + '): <b>' + b.sales.q + ' ш</b> · ' + fmt(b.sales.net) + ' <span class="muted">(буцаалт хассан)</span></span></div>' : '') +
    (b.status === 'Татгалзсан' || b.status === 'Цуцалсан' ? (b.decision ? '<small class="muted">' + esc(b.decision) + '</small>' : '') : '') +
    ((can || b.link) ? '<div class="bx-acts">' + (b.link ? '<a class="bx-btn ghost sm" href="' + esc(b.link) + '" target="_blank" rel="noopener noreferrer">' + bxI('link') + 'Пост</a>' : '') + (can ? '<button class="bx-btn danger sm" onclick="bxCancel(' + esc(JSON.stringify(b.id)) + ')">' + bxI('x') + 'Цуцлах</button>' : '') + '</div>' : '') + '</div>';
}
function bxCancel(id) {
  ptConfirm('Энэ Boost-ийг цуцлах уу? Төсөв нь чөлөөлөгдөнө. Facebook дээр асаасан бол тэндээ зогсооно уу.', function () {
    postJSON({ type: 'staff_boost', token: session.token, op: 'cancel', id: id }, function (err, d) {
      if (err || !d || d.status !== 'ok') return toast({ state: 'Бодит зарцуулалт баталгаажсан тул цуцлахгүй — удирдлагад хандана уу', locked: 'Тэр хугацаа хаагдсан', not_found: 'Олдсонгүй' }[d && d.error] || 'Цуцалж чадсангүй');
      toast('Boost цуцлагдлаа'); bxSkel(); bxLoad();
    });
  }, { danger: true, ok: 'Цуцлах' });
}
// ── Маягт: 3 заавал талбар ──
function bxForm() {
  var d = bxS || {}, t = todayStr();
  bxImg = ''; bxId = 'BC' + Date.now() + '-' + Math.floor(Math.random() * 1e4); bxBusy = false; bxItems = [];
  $('bbList').style.display = 'none'; var f = $('bbForm'); f.style.display = ''; f.className = 'bx'; f.style.background = 'transparent'; f.style.border = '0'; f.style.padding = '0';
  f.innerHTML = '<div class="bx-card bx-form"><h3>' + bxI('mega') + 'Шинэ Boost</h3><p class="muted" style="margin:0;font-size:13px">Нэг л удаа бүртгэнэ — өдөр бүр, дуусахад юу ч бичихгүй.</p>' +
    '<label for="bxItem">1. Бараа <small>(нэрийн хэсгийг бичээд жагсаалтаас товшино; нэг постод 2–3 бараа бол дахин товшино)</small></label><div class="bx-pick" id="bxPicked"></div>' +
    '<div class="bx-pick-row" id="bxPickRow"><input id="bxItem" placeholder="Бараагаа хайж сонгоно уу" autocomplete="off" autocapitalize="off" spellcheck="false" role="combobox" aria-controls="bxSug" aria-autocomplete="list" oninput="bxFind()" onfocus="bxFind()" onkeydown="bxKey(event)"><button type="button" class="bx-btn ghost sm" id="bxAddBtn" onclick="bxAddItem()">' + bxI('plus') + 'Бараа нэмэх</button></div>' +
    '<div class="bx-sug" id="bxSug" role="listbox" aria-label="Бараа"></div>' +
    '<label for="bxAmt">2. Нийт Boost төсөв <small>(USD)</small></label><div class="bx-in"><span>$</span><input id="bxAmt" onfocus="bxSugHide()" type="number" inputmode="decimal" min="1" step="0.01" placeholder="0" oninput="bxSum()"></div>' +
    '<label>3. Хэдэн хоног</label><div class="bx-days" id="bxDaysC">' + [3, 5, 7, 10, 14].map(function (n) { return '<button type="button" data-n="' + n + '" onclick="bxDays(' + n + ')"' + (n === 7 ? ' class="on"' : '') + '>' + n + '</button>'; }).join('') +
    '<input id="bxDays" type="number" inputmode="numeric" min="1" max="31" value="7" aria-label="Хоног" oninput="bxDays()"></div>' +
    '<div class="bx-sum" id="bxSum"></div>' +
    '<details><summary>Нэмэлт (заавал биш): пост, screenshot, эхэлсэн өдөр</summary>' +
    '<label for="bxLink">Facebook постын холбоос</label><input id="bxLink" type="url" placeholder="https://facebook.com/…">' +
    '<label for="bxFile">Screenshot</label><input id="bxFile" type="file" accept="image/*" onchange="bxPick(this)"><small class="muted" id="bxImgOk"></small>' +
    '<label for="bxStart">Аль хэдийн эхэлсэн бол эхэлсэн өдөр</label><input id="bxStart" type="date" value="' + t + '" min="' + boostAddDays(t, -7) + '" max="' + boostAddDays(t, 7) + '" oninput="bxSum()">' +
    ((d.pages || []).length ? '<label for="bxPage">Facebook пэйж</label><select id="bxPage"><option value="">—</option>' + d.pages.map(function (p) { return '<option>' + esc(p) + '</option>'; }).join('') + '</select>' : '') +
    '<label for="bxNote">Тэмдэглэл</label><input id="bxNote" maxlength="120" placeholder="Жишээ: reel, шинэ ирсэн бараа"></details>' +
    '<p class="bx-err" id="bxMsg" role="alert"></p><div class="bx-foot"><button class="bx-btn" id="bxSave" onclick="bxSave()">' + bxI('check') + 'Бүртгэх</button><button class="bx-btn ghost" onclick="bxBack()">Болих</button></div></div>';
  bxPicked(); setTimeout(function () { var i = $('bxItem'); if (i && window.innerWidth > 760) i.focus(); }, 50);
}
// Олон бараа: нэг пост, НЭГ нийт төсөв, нэг Boost (сервер items[]). Ашиг тайланд «А + Б» нэг мөр — Facebook нэг постын зардлыг бараагаар хуваадаггүй
// Бараа сонгох жагсаалт (эзэн 2026-12-01 «засаад гарга»): хуучин datalist нэрийг ЯГ ТАГ бичихийг шаарддаг байсан тул ажилтан бүртгэж чаддаггүй байв →
// нэрийн хэсгээр (том/жижиг үсэг хамаагүй) хайж, жагсаалтаас товшиж сонгоно. Бичсэн нэр ганц бараатай таарвал түүнийг авна.
var BX_GEN = 'Ерөнхий реклам (бараагүй)';
function bxNames() { return products.filter(function (p) { return !isNonGoods(p.name) && !p.off; }).map(function (p) { return p.name; }); }
function bxNorm(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }
function bxMatch(v) {   // бичсэн нэрт таарах бараанууд: яг ижил нэр байвал зөвхөн түүнийг
  var q = bxNorm(v), N = bxNames(); if (!q) return [];
  var ex = N.filter(function (n) { return bxNorm(n) === q; });
  return ex.length ? ex : N.filter(function (n) { return bxNorm(n).indexOf(q) >= 0; });
}
function bxResolve(v) { var M = bxMatch(v); return bxNorm(v) === bxNorm(BX_GEN) ? BX_GEN : M.length === 1 ? M[0] : String(v || '').trim(); }
function bxFind() {
  var el = $('bxSug'), inp = $('bxItem'); if (!el || !inp) return;
  var q = bxNorm(inp.value), N = bxNames().filter(function (n) { return bxItems.indexOf(n) < 0 && (!q || bxNorm(n).indexOf(q) >= 0); }), S = N.slice(0, 40);
  var gen = !bxItems.length && (!q || bxNorm(BX_GEN).indexOf(q) >= 0);
  el.innerHTML = S.map(function (n) { return '<button type="button" role="option" data-n="' + esc(n) + '" onclick="bxChoose(this.getAttribute(\'data-n\'))">' + bxI('box') + '<span>' + esc(n) + '</span></button>'; }).join('') +
    (N.length > S.length ? '<p class="muted">Өөр ' + (N.length - S.length) + ' бараа бий — нэрээ үргэлжлүүлж бичнэ үү</p>' : '') +
    (!S.length && q && !gen ? '<p class="muted">«' + esc(inp.value.trim()) + '» гэсэн бараа олдсонгүй — нэрийн өөр хэсгээр хайна уу</p>' : '') +
    (gen ? '<button type="button" role="option" class="gen" onclick="bxChoose(BX_GEN)">' + bxI('mega') + '<span>' + BX_GEN + '</span></button>' : '');
  el.style.display = '';
  bxSum();
}
function bxSugHide() { var el = $('bxSug'); if (el) { el.style.display = 'none'; el.innerHTML = ''; } }
function bxKey(e) { if (e.key !== 'Enter') return; e.preventDefault(); var b = $('bxSug') && $('bxSug').querySelector('button'); if (b) b.click(); else bxAddItem(); }
function bxChoose(n) {
  var msg = function (x) { $('bxMsg').textContent = x; };
  bxSugHide(); msg('');
  if (n === BX_GEN) { if (bxItems.length) return msg('Ерөнхий рекламыг бараатай хамт сонгохгүй'); $('bxItem').value = BX_GEN; bxSum(); return; }
  if (bxItems.indexOf(n) < 0) { if (bxItems.length >= BX_MAXI) return msg('Нэг Boost-д ' + BX_MAXI + ' хүртэл бараа'); bxItems.push(n); }
  $('bxItem').value = ''; bxPicked();
}
function bxAddItem() {
  var v = bxResolve($('bxItem').value), msg = function (x) { $('bxMsg').textContent = x; };
  if (!v) return msg('Эхлээд бараагаа сонгоод «Бараа нэмэх» дарна уу');
  if (/^Ерөнхий реклам/.test(v)) return msg('Ерөнхий рекламд бараа нэмэхгүй — бараатай бол бараагаа сонгоно уу');
  if (products.every(function (p) { return p.name !== v; })) { bxFind(); return msg(bxMatch(v).length > 1 ? 'Хэд хэдэн бараа таарч байна — жагсаалтаас товшиж сонгоно уу' : 'Бараагаа жагсаалтаас товшиж сонгоно уу'); }
  bxSugHide();
  if (bxItems.indexOf(v) < 0) { if (bxItems.length >= BX_MAXI) return msg('Нэг Boost-д ' + BX_MAXI + ' хүртэл бараа'); bxItems.push(v); }
  $('bxItem').value = ''; msg(''); bxPicked(); var i = $('bxItem'); if (i && bxItems.length < BX_MAXI) i.focus();
}
function bxDelItem(k) { bxItems.splice(k, 1); bxPicked(); }
function bxPicked() {
  var el = $('bxPicked'); if (!el) return;
  el.innerHTML = bxItems.map(function (n, k) { return '<span class="bx-chip info">' + bxI('box') + esc(n) + '<button type="button" onclick="bxDelItem(' + k + ')" aria-label="' + esc(n) + ' хасах">' + bxI('x') + '</button></span>'; }).join('');
  $('bxPickRow').style.display = bxItems.length >= BX_MAXI ? 'none' : '';
  $('bxItem').placeholder = bxItems.length ? 'Дараагийн бараа (заавал биш)' : 'Бараагаа хайж сонгоно уу';
  bxSum();
}
function bxList() {   // сонгосон бараа + талбарт бичсэн (нэмэх дараагүй) бараа
  var L = bxItems.slice(), raw = $('bxItem') && $('bxPickRow').style.display !== 'none' ? bxResolve($('bxItem').value) : '';
  if (raw && L.indexOf(raw) < 0) L.push(raw);
  return L;
}
function bxBack() { bxFormReset(); $('bbList').style.display = ''; if (bxS) bxDraw(); else renderBoost(); }
function bxDays(n) {
  var inp = $('bxDays'); if (n) inp.value = n; var v = Math.round(Number(inp.value) || 0);
  Array.prototype.forEach.call($('bxDaysC').querySelectorAll('button'), function (b) { b.className = Number(b.getAttribute('data-n')) === v ? 'on' : ''; });
  bxSum();
}
function bxPick(inp) { var f = inp.files && inp.files[0]; bxImg = ''; if (!f) return; resShrink(f, 1000, 0.72, function (big) { bxImg = big || ''; $('bxImgOk').textContent = big ? 'Зураг сонгогдлоо' : 'Зураг уншигдсангүй'; }); }
function bxSum() {
  var el = $('bxSum'); if (!el) return;
  var d = bxS || {}, a = parseFloat($('bxAmt').value) || 0, n = Math.round(Number($('bxDays').value) || 0), st = $('bxStart') ? $('bxStart').value : todayStr(), B = d.budget || {};
  var curWk = d.cur && st >= d.cur.mon && st <= d.cur.sun, left = curWk ? d.leftUsd : null, rate = d.rate;
  var L = [], IL = bxList().filter(function (x) { return !/^Ерөнхий реклам/.test(x); });
  if (IL.length > 1) L.push(bxI('box') + ' <b>' + IL.length + ' бараа нэг Boost-д</b> — нэг нийт төсөв; тайланд хамт харагдана');
  L.push(n >= 1 && n <= 31 && st ? bxI('cal') + ' <b>' + st.slice(5) + ' – ' + boostAddDays(st, n - 1).slice(5) + '</b> · ' + n + ' хоног' + (a > 0 ? ' · өдөрт <b>' + bxUsd(a / n) + '</b>' : '') : '<span style="color:var(--bx-bad)">Хоног 1–31 байна</span>');
  if (a > 0 && rate) L.push('≈ ' + fmt(Math.round(a * rate)) + ' <span class="muted">($1 = ' + fmt(rate) + (d.rateOk ? '' : ', урьдчилсан ханш') + ')</span>');
  if (a > 0) {
    if (!curWk) L.push(bxI('info') + ' Тэр долоо хоногийн төсвөөс шалгагдана.');
    else if ((B.state || 'none') === 'none') L.push(bxI('clock') + ' Төсөв батлагдаагүй — бүртгэвэл <b>батлах хүсэлт</b> болж удирдлагад очно.');
    else if (left != null && a <= left + 0.004) L.push('<span style="color:var(--bx-ok)">' + bxI('check') + ' Төсөв хүрэлцэнэ (боломжтой ' + bxUsd(left) + ') — шууд зөвшөөрөгдөнө.</span>');
    else if (left != null) L.push('<span style="color:var(--bx-pend)">' + bxI('clock') + ' Боломжтой ' + bxUsd(left) + ' — дутуу <b>' + bxUsd(a - left) + '</b>-ын нэмэлт төсвийн батлах хүсэлт очно.</span>');
  }
  L.push('<span class="muted">Зөвшөөрсөн нь Meta дээр эхэлсэн гэсэн үг биш — Facebook дээр Boost-оо өөрөө асаана.</span>');
  el.innerHTML = L.join('<br>');
}
function bxSave() {
  if (bxBusy) return;
  var msg = function (x) { $('bxMsg').textContent = x; }, IL = bxList(), gen = IL.length === 1 && /^Ерөнхий реклам/.test(IL[0]), a = Math.round((parseFloat($('bxAmt').value) || 0) * 100) / 100, n = Math.round(Number($('bxDays').value) || 0), t = todayStr();
  var st = $('bxStart').value || t, link = $('bxLink').value.trim();
  if (!IL.length) return msg('Бараагаа сонгоно уу');
  if (!gen && IL.some(function (x) { return /^Ерөнхий реклам/.test(x); })) return msg('Ерөнхий рекламыг бараатай хамт сонгохгүй');
  if (IL.length > BX_MAXI) return msg('Нэг Boost-д ' + BX_MAXI + ' хүртэл бараа');
  if (!gen) for (var k = 0; k < IL.length; k++) if (products.every(function (p) { return p.name !== IL[k]; })) { bxFind(); return msg('«' + IL[k] + '» — бараагаа жагсаалтаас товшиж сонгоно уу'); }
  if (!(a > 0)) return msg('Нийт Boost төсвөө ($) бичнэ үү');
  if (!(n >= 1 && n <= 31)) return msg('Хоног 1–31 байна');
  if (st < boostAddDays(t, -7) || st > boostAddDays(t, 7)) return msg('Эхэлсэн өдөр өнөөдрөөс ±7 хоногийн дотор байна');
  if (link && !/^https?:\/\/\S{4,}/.test(link)) return msg('Холбоос https://… хэлбэртэй байна');
  bxBusy = true; $('bxSave').disabled = true; msg('');
  postJSON({ type: 'staff_boost', token: session.token, op: 'register', id: bxId, product: gen || IL.length > 1 ? '' : IL[0], items: gen ? [] : IL, general: gen, amount: a, cur: 'USD', days: n, start: st,
    link: link, img: bxImg, note: $('bxNote') ? $('bxNote').value.trim() : '', page: $('bxPage') ? $('bxPage').value : '' }, function (err, d) {
    bxBusy = false; $('bxSave').disabled = false;
    if (err) return msg('Интернэт холболтоо шалгаад дахин «Бүртгэх» дарна уу (давхар бүртгэгдэхгүй)');
    if (!d || d.status !== 'ok') return msg({ product: 'Энэ бараа танай дэлгүүрийн жагсаалтад алга', start: 'Эхэлсэн өдөр өнөөдрөөс ±7 хоногийн дотор байна', locked: 'Тэр хугацаа хаагдсан (санхүүгийн тайлан хаалттай)',
      no_budget: '$ ханш тодорхойгүй — удирдлага эхлээд долоо хоногийн төсвөө батлах хэрэгтэй', page: 'Пэйж буруу', fields: 'Талбараа шалгана уу' }[d && d.error] || 'Хадгалж чадсангүй');
    toast(d.dup ? 'Энэ Boost аль хэдийн бүртгэгдсэн байна — давхар бүртгэсэнгүй' : d.boostStatus === 'Хүлээгдэж' ? 'Бүртгэгдлээ — удирдлагад ' + (d.shortUsd != null ? bxUsd(d.shortUsd) : fmt(d.short)) + '-ын батлах хүсэлт очлоо' : 'Boost зөвшөөрөгдлөө (' + String(d.end).slice(5) + ' хүртэл)');
    bxTabK = d.boostStatus === 'Хүлээгдэж' ? 'pending' : 'active'; bxMon = ''; bxFormReset(); $('bbList').style.display = ''; bxSkel(); bxLoad();
  });
}
