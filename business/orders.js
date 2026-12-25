// ── ЗАХИАЛГА (Cozy: Facebook-ээр ирсэн захиалга → буухиа хүргэлт) ──
// Ажилтан захиалгаа шивнэ → өдөр бүр «Буухиа Excel» товчоор буухиа.mn-ийн импортын загвараар файл гарна →
// «Буухиад өгсөн» болгоход борлуулалт санхүүд бичигдэнэ (баталгаажаагүй бол авлага).
// Ажилтны «Төлбөр орсон/ороогүй» нь зөвхөн тэмдэглэл — санхүүд бичигдэхгүй. Удирдлага банкны хуулгаар тулгаж баталгаажуулахад л санхүүд орно.

var ORD_STATUS = ['Шинэ', 'Буухиад өгсөн', 'Хүргэгдсэн', 'Буцаасан', 'Цуцалсан'];
var ORD_PAYTYPE = ['Шилжүүлэг', 'StorePay', 'Pocket', 'Хүргэлтээр бэлэн', 'Дансаар дараа'];
var LS_ORD = 'nb_orders_' + (typeof BIZ_KEY !== 'undefined' ? BIZ_KEY : 'cozy');
var orders = load(LS_ORD, []), ordTab = 'new', ordEdit = null, ordCart = [];

// Хаягаас дүүрэг, хороо таних (буухиа «Дүүрэг / сум *» баганад)
var DISTRICTS = [
  ['Баянзүрх', /(^|[^а-яөү])(бзд|баянзүрх|bzd|bayanzurh|baynzurh)(?![а-яөүa-z])/i], ['Баянгол', /(^|[^а-яөү])(бгд|баянгол|bgd|bayangol)(?![а-яөүa-z])/i],
  ['Сүхбаатар', /(^|[^а-яөү])(сбд|sbd|сүхбаатар дүүрэг)(?![а-яөүa-z])/i], ['Чингэлтэй', /(^|[^а-яөү])(чд|чингэлтэй|chd|chingeltei)(?![а-яөүa-z])/i],
  ['Хан-Уул', /(^|[^а-яөү])(худ|хан-уул|хан уул|hud|khan-uul|han uul)(?![а-яөүa-z])/i], ['Сонгинохайрхан', /(^|[^а-яөү])(схд|сонгинохайрхан|shd|sxd|songino[a-z]*)(?![а-яөүa-z])/i],
  ['Налайх', /налайх|nalaikh/i], ['Багануур', /багануур|баганур|baganuur/i], ['Багахангай', /багахангай/i],
];
function guessDistrict(t) { var d = DISTRICTS.filter(function (x) { return x[1].test(t || ''); })[0]; return d ? d[0] : ''; }
function guessKhoroo(t) { return khorooOf(t); }   // зөвхөн дугаар («15»); «10р хороолол» хороо биш
function isProvince(t) { return /унаанд|машинд|автобус|unaand|mashind/i.test(t || ''); }
function ordItems(o) { try { return typeof o.items === 'string' ? JSON.parse(o.items || '[]') : (o.items || []); } catch (e) { return [{ name: String(o.items), qty: 1, price: o.amount }]; } }
function ordOpen(o) { return o.status === 'Шинэ' || o.status === 'Буухиад өгсөн'; }   // хаагдаагүй (хүргэгдээгүй, цуцлаагүй)
function ordGoods(o) { return ordItems(o).filter(function (i) { return !isNonGoods(i.name); }); }   // хүргэлтийн төлбөргүй бараанууд
function ordDiscLines(o) { return o && o.items ? ordItems(o).filter(function (i) { return baseItem(i.name) === DISC_ITEM; }) : []; }   // засварт хөнгөлөлт хадгалагдана
function ordCourier(o) { return o && (o.courier === 'Бусад' || o.ebCode === 'бусад') ? 'Бусад' : 'Буухиа'; }   // захиалга дээр сонгосон хүргэлтийн компани (хоосон = Буухиа)
function ordFee(o) { return ordItems(o).filter(function (i) { return isFee(i.name); }).reduce(function (a, i) { return a + (Number(i.price) || 0) * (Number(i.qty) || 1); }, 0); }
function ordItemsText(o) { return ordGoods(o).map(function (i) { return i.name + (i.opt ? ' (' + i.opt + ')' : '') + (i.qty > 1 ? ' x' + i.qty : ''); }).join(', '); }   // opt — вэбээс сонгосон өнгө

// ── Сервертэй ──
function ordPost(body, cb) {
  if (!API_URL) { cb(null, { status: 'ok' }); return; }
  body.token = session ? session.token : '';
  fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body) })
    .then(function (r) { return r.json(); }).then(function (d) { cb(d && d.status === 'ok' ? null : (d && d.error) || 'error', d); })
    .catch(function () { cb('network'); });
}
function loadOrders() {
  renderOrders();   // төхөөрөмж дээр хадгалсан хуулбарыг шууд харуулна — сервер (~3с) ард нь шинэчилнэ
  if (!API_URL) return;
  ordPost({ type: 'orders' }, function (err, d) {
    if (!err) {
      var keep = orders.filter(function (x) { return (x.pending || x.failed) && !(x.rid && d.orders.some(function (y) { return y.id === x.rid; })); });   // хадгалагдаж байгаа шинэ захиалгыг алдахгүй; серверт орсныг дахин харуулахгүй
      orders = d.orders.concat(keep); save(LS_ORD, orders.filter(function (x) { return !x.pending; }));
    }
    renderOrders(); ordWebCheck(); ordHomeRedraw();
    if (typeof syncToday === 'function') syncToday();
    if (typeof syncPast === 'function' && Date.now() - ordPastAt > 10 * 60000) { ordPastAt = Date.now(); syncPast(); }   // өмнөх баримт (зөвхөн унших) — удирдлага StorePay болгосон захиалгыг «хэрэглэгч төлөөгүй» гэж харуулахгүй
  });
}
// Шинэ вэб захиалга: 2 минут тутам шалгаж (хуудас харагдаж байхад), шинэ ирвэл мэдэгдэнэ; цонхны гарчигт тоо
var ordWebSeen = null;
function ordWebCheck() {
  if (!ordWebOn()) return;
  var ids = orders.filter(function (o) { return ordIsWeb(o) && o.status === 'Шинэ'; }).map(function (o) { return o.id; });
  if (ordWebSeen) { var nw = ids.filter(function (id) { return ordWebSeen.indexOf(id) < 0; }); if (nw.length) toast('🌐 ' + nw.length + ' шинэ вэб захиалга ирлээ — Захиалга → «Вэбээс ирсэн»'); }
  ordWebSeen = ids;
  document.title = (ids.length ? '(' + ids.length + ') ' : '') + document.title.replace(/^\(\d+\) /, '');
}
setInterval(function () {
  if (document.hidden || !API_URL || typeof session === 'undefined' || !session || !session.token || !ordWebOn()) return;
  loadOrders();
}, 120000);
function saveOrder(o, done) {
  if (!o.id && !o.rid) o.rid = 'O' + Date.now();   // «Дахин хадгалах» ижил rid-ээр очно → сервер давхар захиалга үүсгэхгүй
  var body = { type: 'order_save', order: Object.assign({}, o, { biz: BIZ_KEY, items: typeof o.items === 'string' ? o.items : JSON.stringify(o.items || []) }) };
  if (!API_URL) {
    o.biz = BIZ_KEY;
    if (!o.id) { o.id = 'O' + Date.now(); o.date = todayStr(); o.time = timeStr(); o.staff = staffName; orders.push(o); }
    else orders = orders.map(function (x) { return x.id === o.id ? Object.assign(x, o) : x; });
    save(LS_ORD, orders); done && done(o); renderOrders(); return;
  }
  // Шинэ захиалга: түр мөрөөр шууд жагсаалтад гаргаж, цонхыг хаана; серверийн ID ирэхэд солино
  if (!o.id) {
    var tmp = Object.assign({}, o, { id: 'tmp' + Date.now(), date: todayStr(), time: timeStr(), staff: staffName, pending: true, items: ordItems(o) });
    orders.push(tmp); renderOrders(); done && done(tmp);
    ordPost(body, function (err, d) {
      var i = orders.findIndex(function (x) { return x.id === tmp.id; });
      if (err) { if (i >= 0) { orders[i].pending = false; orders[i].failed = true; } renderOrders();
        toast('Захиалга ' + o.phone + ' хадгалагдсангүй — жагсаалтаас «Дахин хадгалах» дарна уу'); return; }
      var saved = d.order; saved.items = ordItems(saved);
      if (i >= 0) orders[i] = saved; else orders.push(saved);
      orders = orders.filter(function (x) { return x === saved || x.id !== saved.id; });   // жагсаалт шинэчлэгдэхэд серверээс аль хэдийн ирсэн байж болно
      save(LS_ORD, orders.filter(function (x) { return !x.pending; })); renderOrders();
      if (d.dup) toast('Энэ захиалга аль хэдийн хадгалагдсан байна — давхар бүртгэсэнгүй');
      if (o._after) o._after(saved.id);
    });
    return;
  }
  // Байгаа захиалгыг шууд дэлгэцэнд шинэчилнэ (сервер 2–5 секунд хариулдаг) — алдаа гарвал серверээс дахин татна
  if (o.id) {
    var k = orders.findIndex(function (x) { return x.id === o.id; });
    if (k >= 0) { orders[k] = Object.assign({}, orders[k], o, { items: ordItems(o) }); save(LS_ORD, orders); renderOrders(); }
  }
  ordPost(body, function (err, d) {
    if (err) { toast(err === 'phone' ? 'Утасны дугаар 8 оронтой байна' : err === 'network' ? 'Интернэт холболтоо шалгана уу — хадгалагдсангүй' : 'Алдаа: ' + err); if (o.id) loadOrders(); return; }
    var saved = d.order; saved.items = ordItems(saved);
    var i = orders.findIndex(function (x) { return x.id === saved.id; });
    if (i >= 0) orders[i] = saved; else orders.push(saved);
    save(LS_ORD, orders); done && done(saved); renderOrders();
  });
}

// ── Санхүү: төлөв өөрчлөгдөхөд борлуулалт / төлбөр / буцаалт бичих ──
function ordCustomer(o) { return (o.customer ? o.customer + ' ' : '') + o.phone; }
// Буухиагаар хүргэсэн мөнгө (бэлнээр авсан ч) дансанд шилжиж ирдэг тул «Шилжүүлэг» (харилцах) гэж бичнэ — дэлгүүрийн кассыг хөндөхгүй
// Удирдлага баталгаажуулсан (o.confirmed) бол мөнгө нь урьдчилгаа (3802)-д байгаа → бараа өгөхөд орлого болно;
// бусад үед дансаар (1101) — хэрэглэгчийн шийдвэр: Cozy-гийн бүх захиалга дансаар төлөгддөг, авлагаар бичихгүй.
// StorePay-ээр төлсөн захиалга (payType «StorePay», 2026-11-30) — борлуулалт «StorePay» (журнал: Дт 1201 StorePay 92% + 8% шимтгэл 7201), Буухиа дүнгүй
function ordSalePay(o) { return o.confirmed ? 'Урьдчилгаа' : /^(StorePay|Pocket)$/.test(o.payType) ? o.payType : 'Шилжүүлэг'; }
function ordBook(o, prev) {
  var sold = /^yes:/.test(o.saleDone || ''), salePay = sold ? o.saleDone.slice(4) : '';
  var lines = function (sign, pay) {
    return ordItems(o).map(function (i) {
      return { type: 'sale', item: i.name + (sign < 0 ? ' (буцаалт)' : ''), qty: sign * (Number(i.qty) || 1), unit: 'ш', price: Number(i.price) || 0,
               amount: sign * Math.round((Number(i.qty) || 1) * (Number(i.price) || 0)), pay: pay, bill: o.id, customer: pay === 'Зээлээр' || pay === 'Урьдчилгаа' ? ordCustomer(o) : '', note: 'Захиалга ' + o.phone };
    }).filter(function (r) { return r.amount; });
  };
  // 1) Буухиад өгсөн / Хүргэгдсэн болмогц борлуулалт (хуучин хүснэгтээс орж ирсэнд — төлбөр ормогц л)
  if (!sold && !ordDead(o) && /Буухиад өгсөн|Хүргэгдсэн/.test(o.status) && o.saleDone !== 'imported') {
    var short = ordShort(o);   // үлдэгдэл хасах руу орохгүй — хүрэлцэхгүй бол хүргэлтэд гаргахгүй
    if (short.length) { o.status = prev.status || 'Шинэ'; return 'Захиалга ' + o.phone + ': ' + short.join('; '); }
    var pay = ordSalePay(o); var ls = lines(1, pay); addRecords(ls); ls.forEach(function (r) { stockTake(r.item, r.qty); }); o.saleDone = 'yes:' + pay; return;
  }
  // 2) Төлбөр орсныг удирдлага (банкны хуулга / «Төлбөр орсон») бүртгэнэ — энд юу ч бичихгүй
  // 3) Буухиад өгсний дараа цуцалсан / буцаасан бол бараа буухиа дээр байна — «Буцаалт хүлээн авсан» дарахад л (ordReceive) буцаалт бичигдэж үлдэгдэлд нэмэгдэнэ
  if (sold && ordDead(o) && !o.receive && !ordEbCancel(o)) {   // бараа буухиад — орлого энэ өдөр буцна, бараа «Бараа хүлээн авсан» дарахад үлдэгдэлд (1209 авлага хаагдана)
    o.note = ((o.note ? o.note + ' · ' : '') + 'буухиа ' + (o.status === 'Буцаасан' ? 'буцаасан ' : 'цуцалсан ') + todayStr()).slice(0, 300);
    return;
  }
  if (sold && ordDead(o) && o.receive) {
    var rl = lines(-1, salePay); addRecords(rl); rl.forEach(function (r) { stockTake(r.item, r.qty); });
    o.saleDone = 'returned'; o.note = ((o.note ? o.note + ' · ' : '') + 'Буцаалт хүлээн авсан ' + todayStr() + ' ' + timeStr() + ' ' + (typeof staffName !== 'undefined' ? staffName : '')).slice(0, 300);
    delete o.receive;
  }
}
function ordEbRet(o) { return ordDead(o) && (/^yes:/.test(o.saleDone || '') || o.saleDone === 'returned'); }   // хүргэлтэд гарсан ба буцсан — бараа ирэх эсвэл ирсэн
function ordAwaitReturn(o) { return ordDead(o) && /^yes:/.test(o.saleDone || ''); }   // бараа буухиа дээр, буцааж аваагүй
function ordReceive(id) { (function (cb) { cb(); })(function () {
  var o = orders.filter(function (x) { return x.id === id; })[0]; if (!o || !ordAwaitReturn(o)) { renderOrders(); return; }
  ptConfirm('Захиалга ' + o.phone + '-ийн бараа буцаж ирсэн үү?\n\n' + ordItemsText(o) + '\n\nБорлуулалт буцаагдаж, бараа үлдэгдэлд нэмэгдэнэ.', function () {
  var n = Object.assign({}, o, { receive: true }); ordBook(n, o); saveOrder(n); toast('Буцаалт бүртгэгдлээ — бараа үлдэгдэлд нэмэгдлээ');
});
}); }

function ordShort(o) { return typeof stockShort === 'function' ? stockShort(ordGoods(o).map(function (i) { return { item: i.name, qty: Number(i.qty) || 1 }; })) : []; }

// ── Захиалга нэмэх / засах цонх ──
// ── Утасны дугаараар өмнөх захиалга (шинэ захиалга бичихэд) ──
var ordHistQ = '', ordHistLast = null;
function ordPhoneHint() {
  var el = $('orPhoneHint'); if (!el || ordEdit) return;
  var k = String($('orPhone').value).replace(/\D/g, '').slice(-8); ordHistQ = k; ordHistLast = null;
  if (k.length < 8) { el.innerHTML = ''; return; }
  if (typeof ebOwnHint === 'function' && ebOwnPh(k)) { el.innerHTML = ebOwnHint(k); return; }   // өөрийн дугаар — өмнөх нэр, хаягаар бөглөхгүй, сануулна (2026-12-03)
  var show = function (h) {
    if (ordHistQ !== k) return;
    if (!h || (!h.n && !h.canc)) { el.textContent = 'Шинэ харилцагч'; return; }
    ordHistLast = h.last;
    var auto = h.last && !$('orAddress').value.trim() && !$('orCustomer').value.trim() && (h.last.address || h.last.customer);   // өмнөх нэр, хаягаар автоматаар
    if (auto) { ordFillLast(); el.innerHTML = 'Өмнө ' + h.n + ' захиалга · нийт ' + fmt(h.total) + ' — өмнөх нэр, хаягаар бөглөлөө, шалгаад засаарай'; return; }
    el.innerHTML = 'Өмнө ' + h.n + ' захиалга · нийт ' + fmt(h.total) + (h.last ? ' · сүүлд ' + esc(h.last.date) : '') + (h.canc ? ' · ' + h.canc + ' удаа цуцалсан' : '') +
      (h.last && h.last.address && !$('orAddress').value.trim() ? ' <button class="mini" onclick="ordFillLast()">Өмнөх хаягаар бөглөх</button>' : '');
  };
  if (!API_URL) { show(ordLocalHist(k)); return; }
  el.textContent = 'Шалгаж байна…';
  ordPost({ type: 'order_hist', phone: k }, function (err, d) { show(err ? ordLocalHist(k) : d); });
}
function ordLocalHist(k) {   // сүүлийн 45 хоногийн (төхөөрөмж дээрх) захиалгаас
  var L = orders.filter(function (o) { return String(o.phone).replace(/\D/g, '').slice(-8) === k; }).sort(function (a, b) { return (a.date + a.time) < (b.date + b.time) ? -1 : 1; });
  var ok = L.filter(function (o) { return o.status !== 'Цуцалсан'; });
  return { n: ok.length, canc: L.length - ok.length, total: ok.reduce(function (a, o) { return a + (Number(o.amount) || 0); }, 0), last: L[L.length - 1] || null };
}
function ordFillLast() {
  var l = ordHistLast; if (!l) return;
  if (!$('orCustomer').value.trim()) $('orCustomer').value = l.customer || '';
  $('orAddress').value = l.address || ''; $('orDistrict').value = l.district || ''; $('orKhoroo').value = khorooNum(l.khoroo); $('orCity').value = l.city || '';
  if (!$('orPhone2').value.trim()) $('orPhone2').value = l.phone2 || '';
  $('orPhoneHint').textContent = 'Өмнөх хаягаар бөглөлөө — шалгаад засаарай';
}
function openOrder(id) {
  var o = id ? orders.filter(function (x) { return x.id === id; })[0] : null;
  ordEdit = o ? JSON.parse(JSON.stringify(o)) : null;
  ordCart = o ? ordGoods(o) : [];
  $('orFee').value = o ? ordFee(o) : FEE_DEFAULT;
  $('orFeeFree').checked = !!o && !ordFee(o); $('orFee').disabled = $('orFeeFree').checked;
  if ($('orCourier')) $('orCourier').value = ordCourier(o);
  $('orTitle').textContent = o ? 'Захиалга · ' + o.phone : '＋ Шинэ захиалга';
  if ($('orPhoneHint')) $('orPhoneHint').innerHTML = '';
  $('orCustomer').value = o ? o.customer || '' : ''; $('orPhone').value = o ? o.phone : ''; $('orPhone2').value = o ? o.phone2 || '' : '';
  $('orAddress').value = o ? o.address || '' : ''; $('orDistrict').value = o ? o.district || '' : ''; $('orKhoroo').value = o ? khorooNum(o.khoroo) : '';
  $('orCity').value = o ? o.city || '' : '';
  $('orDate').value = o ? o.deliverDate || '' : todayStr(new Date(Date.now() + 864e5));
  $('orPayType').value = o ? o.payType || 'Шилжүүлэг' : 'Шилжүүлэг'; $('orPaid').value = o ? o.paid || 'Ороогүй' : 'Ороогүй';
  $('orPaid').disabled = true; $('orPaidHint').textContent = o && o.confirmed ? '(баталгаажсан)' : '(банкны гүйлгээ эсвэл буухиагаар баталгаажна)';
  $('orStatus').value = o ? o.status || 'Шинэ' : 'Шинэ'; $('orNote').value = o ? o.note || '' : '';
  $('orStatusWrap').style.display = o ? 'block' : 'none';
  if ($('orSendBtn')) $('orSendBtn').style.display = !o || (o.status === 'Шинэ' && !o.ebCode) ? '' : 'none';
  if ($('orPrint')) $('orPrint').checked = typeof lblAuto === 'function' && lblAuto();
  if (typeof lblWarn === 'function') lblWarn();
  $('orChips').innerHTML = products.map(function (p, i) { return '<button class="chip" onclick="ordAdd(' + i + ')">' + esc(p.name) + (p.price ? ' <small>' + fmt(p.price) + '</small>' : '') + '</button>'; }).join('');
  renderOrdCart();
  openSheet('orderSheet');
}
function ordAdd(i) {
  var p = products[i], ex = ordCart.filter(function (l) { return l.name === p.name; })[0];
  if (ex) ex.qty++; else ordCart.push({ name: p.name, qty: 1, price: p.price || 0 });
  renderOrdCart();
}
function ordAddCustom() {
  var n = $('orItem').value.trim(), pr = Number($('orItemPrice').value) || 0;
  if (!n) { toast('Барааны нэрээ бичнэ үү'); return; }
  ordCart.push({ name: n, qty: 1, price: pr }); $('orItem').value = ''; $('orItemPrice').value = ''; renderOrdCart();
}
function renderOrdCart() {
  $('orCart').innerHTML = ordCart.length ? ordCart.map(function (l, i) {
    return '<li><span>' + esc(l.name) + '</span><span class="cart-ctl"><input type="number" min="1" value="' + l.qty + '" style="width:56px" onchange="ordCart[' + i + '].qty=Number(this.value)||1;renderOrdCart()">' +
      '<input type="number" min="0" value="' + l.price + '" style="width:96px" onchange="ordCart[' + i + '].price=Number(this.value)||0;renderOrdCart()">' +
      '<button class="mini" onclick="ordCart.splice(' + i + ',1);renderOrdCart()">✕</button></span></li>';
  }).join('') : '<li class="muted">Бараа сонгоно уу</li>';
  $('orTotal').textContent = fmt(ordCartTotal());
}
function ordFeeFree() { var c = $('orFeeFree').checked; $('orFee').disabled = c; $('orFee').value = c ? 0 : FEE_DEFAULT; renderOrdCart(); }
function ordFeeVal() { return Math.max(0, Math.round(Number($('orFee').value) || 0)); }
function ordCartTotal() { return ordCart.reduce(function (a, l) { return a + l.qty * l.price; }, 0) + ordFeeVal(); }
function ordAddrInput() {
  var t = $('orAddress').value;
  var g = addrGuess(t);   // эхлээд аймаг/сум, олдохгүй бол л УБ-ын дүүрэг (олдохгүй бол хоосон — ажилтан сонгоно)
  if (!$('orCity').value && g.city) $('orCity').value = g.city;
  if (!$('orDistrict').value && g.district && $('orCity').value === g.city) $('orDistrict').value = g.district;
  if (!$('orKhoroo').value && g.khoroo && $('orCity').value === 'Улаанбаатар') $('orKhoroo').value = g.khoroo;
  $('orProvince').style.display = isProvince(t) ? 'block' : 'none';
}
// Ижил утас, ижил бараатай (48 цагийн дотор) өөр захиалга / буухиагийн хүргэлт байвал тайлбар текст, үгүй бол ''
function ordDupOf(o) {
  var ph = function (p) { return String(p || '').replace(/\D/g, '').slice(-8); }, goods = ordItemsText(o), lim = Date.now() - 48 * 3600e3, tm = function (d, t) { return new Date(String(d || '').replace(/\//g, '-') + 'T' + (t || '00:00')).getTime(); };
  var d = orders.filter(function (x) { return x.id !== o.id && !ordDead(x) && ph(x.phone) === ph(o.phone) && ordItemsText(x) === goods && tm(x.date, x.time) >= lim; })[0];
  if (d) return ph(o.phone) + '-аас ' + d.date + '-нд ижил захиалга байна' + (d.ebCode && d.ebCode !== 'бусад' ? ' (' + d.ebCode + ')' : '') + ' — ' + goods + '.';
  var x = (typeof dlvAll !== 'undefined' && dlvAll || []).filter(function (y) { return y.id !== o.id && ph(y.phone) === ph(o.phone) && y.st !== 11 && y.st !== 12 && tm(String(y.created || '').slice(0, 10), String(y.created || '').slice(11, 16)) >= lim; })[0];
  return x ? ph(o.phone) + '-аас ' + String(x.created).slice(0, 10).replace(/\//g, '-') + '-нд буухиа дээр хүргэлт байна (' + x.code + ').' : '';
}
function ordIsDup(o) { return !ordDead(o) && !!ordDupOf(o); }
// Гараар «Хүргэгдсэн» / «Орсон» болгохын өмнө: Буухиа хүргээгүй эсвэл мөнгө аваагүй бол анхааруулах бичвэр, үгүй бол ''.
// Хаахгүй — хэрэглэгч шууд шилжүүлж болно. «Орсон» нь «Мөнгө ороогүй» жагсаалтаас нуудаг (2026-12-02: 94636469 Буухиа хүлээгдэж буй, авсан ₮0 байхад гараар Хүргэгдсэн+Орсон).
// Буухиагүй / «бусад» / Буухиагийн жагсаалт татаагүй бол шалгахгүй. Дүнгүй илгээсэн (price 0) эсвэл банкаар баталгаажсан бол «мөнгө аваагүй» гэж тооцохгүй.
function ordEbWarn(o, toDone, toPaid) {
  if (!toDone && !toPaid) return '';
  var x = ordEbX(o); if (!x) return '';
  var noDlv = x.st !== 10, noGot = !o.confirmed && Number(x.price) > 0 && !(Number(x.got) > 0);
  if (!noDlv && !noGot) return '';
  return (noDlv && noGot ? 'Буухиа хараахан хүргээгүй, мөнгө аваагүй байна.' : noDlv ? 'Буухиа хараахан хүргээгүй байна.' : 'Буухиа хүргэсэн ч мөнгө аваагүй байна.') +
    '\nБуухиа дээр: «' + (EB_UNI[x.st] || x.name || x.st) + '» · авсан мөнгө ' + fmt(Number(x.got) || 0) + (dlvSyncAt ? ' (Буухиагаас ' + dlvSyncAt + '-д татсан)' : '') +
    (toPaid ? '\n\n«Орсон» болговол энэ захиалга «Мөнгө ороогүй» жагсаалтаас алга болно.' : '') +
    (noDlv && Number(x.price) > 0 ? '\n\nХэрэглэгч танд шууд шилжүүлсэн бол Буухиад «мөнгө авахгүй» гэж хэлээрэй.' : noGot ? '\n\nМөнгөө Буухиагаас лавлана уу.' : '') +
    '\n\nҮргэлжлүүлэх үү?';
}
// «Хадгалаад Буухиад илгээх» (2026-12-25): сервер захиалгыг хадгалсны ДАРАА ердийн «Илгээх»-ийн шалгалт, баталгаажуулалтаар явна
var ordSendNow = false;
function submitOrderSend() {
  if ($('orCourier') && $('orCourier').value === 'Бусад') { toast('Хүргэлтийн компани «Бусад» байна — Буухиа сонгоно уу'); return; }
  ordSendNow = true; submitOrder();
}
function ordSendOne(id) {
  var o = orders.filter(function (x) { return x.id === id; })[0];
  if (!o || o.status !== 'Шинэ' || o.ebCode) return;
  if (dlvBusy) { toast('Буухиатай холбогдож байна — «Илгээх» табаас дахин илгээнэ үү'); return; }
  dlvSel = {}; dlvSel[id] = true; dlvSend();
}
function submitOrder() {
  if (ordEdit) { var cur = orders.filter(function (x) { return x.id === ordEdit.id; })[0]; withFresh(function () {
    var fresh = orders.filter(function (x) { return x.id === ordEdit.id; })[0];
    if (fresh && fresh.confirmed) $('orPaid').value = 'Орсон';   // удирдлага баталгаажуулсныг буцаахгүй
    if (fresh) { ordEdit.confirmed = fresh.confirmed; ordEdit.saleDone = fresh.saleDone; ordEdit.status = fresh.status; }
    submitOrder2();
  }); return; }
  submitOrder2();
}
function submitOrder2() {
  var send = typeof ordSendNow !== 'undefined' && ordSendNow; ordSendNow = false;   // шалгалтад унавал дараагийн «Хадгалах» илгээхгүй
  var phone = $('orPhone').value.replace(/\D/g, '');
  if (!/^\d{8}$/.test(phone)) { toast('Утасны дугаар 8 оронтой байна'); return; }
  if (!ordCart.length) { toast('Бараа сонгоно уу'); return; }
  if (ordCart.some(function (l) { return !(l.price > 0); })) { toast('Барааны үнийг бөглөнө үү'); return; }
  if ($('orAddress').value.trim().length < 5) { toast('Хаягаа дэлгэрэнгүй бичнэ үү'); return; }
  if (!$('orCity').value) { toast('Хот / аймаг сонгоно уу'); $('orCity').focus(); return; }
  var prev = ordEdit || {};
  var o = Object.assign({}, prev, {
    customer: $('orCustomer').value.trim(), phone: phone, phone2: $('orPhone2').value.replace(/\D/g, ''), city: $('orCity').value,
    district: $('orDistrict').value, khoroo: khorooNum($('orKhoroo').value), address: $('orAddress').value.trim(),
    items: ordCart.slice().concat(ordDiscLines(prev)).concat(ordFeeVal() ? [{ name: FEE_ITEM, qty: 1, price: ordFeeVal() }] : []),
    amount: Math.round(ordCartTotal() + ordDiscLines(prev).reduce(function (a, x) { return a + x.qty * x.price; }, 0)), deliverDate: $('orDate').value,
    payType: $('orPayType').value, courier: $('orCourier') ? $('orCourier').value : prev.courier || '', paid: $('orPaid').value, status: ordEdit ? $('orStatus').value : 'Шинэ', note: $('orNote').value.trim() });
  delete o._after; if (send) o._after = ordSendOne;
  var spChg = prev.id && /^yes:/.test(prev.saleDone || '') && (/^(StorePay|Pocket)$/.test(prev.payType) || /^(StorePay|Pocket)$/.test(o.payType)) && prev.payType !== o.payType;   // илгээгдсэн захиалгын борлуулалт аль хэдийн бичигдсэн
  var __ptK = function () {  var bad = ordBook(o, prev);
  if (bad) { alert('Үлдэгдэл хүрэлцэхгүй — хүргэлтэд гаргах боломжгүй:\n\n' + bad + '\n\nУдирдлагаар орлого бүртгүүлсний дараа дахин оролдоно уу.'); loadStock(); return; }
  if (!prev.id && ordShort(o).length) toast('Анхаар: үлдэгдэл хүрэлцэхгүй — орлого ортол буухиад өгөх боломжгүй');
  var doPrint = $('orPrint') && $('orPrint').checked;
  if ($('orPrint')) save('nb_lbl_auto', doPrint);
  saveOrder(o, function (saved) {
    closeSheet('orderSheet'); toast(prev.id ? 'Хадгалагдлаа' : 'Захиалга бүртгэгдлээ');
    if (prev.id && o._after) o._after(saved.id);   // шинэ захиалгыг saveOrder серверийн ID ирмэгц илгээнэ
    if (spChg) alert('Энэ захиалга Буухиад өгөгдсөн тул борлуулалт нь өмнөх төлбөрийн хэлбэрээр бичигдсэн хэвээр.\nТөлбөрийн хэлбэрийг удирдлагад хэлж солиулна уу.');
    if (doPrint && typeof lblQuick === 'function') lblQuick([saved.id]);   // «Хадгалаад шошго хэвлэх»
    else if (!prev.id && saved.paid !== 'Орсон') copyPayMsg(saved.id);
  });
    };
  var __ptO = function () {
  if (!prev.id) {   // давхар захиалга: ижил утас + ижил бараа сүүлийн 48 цагт (манайд эсвэл буухиа дээр)
    var dp = ordDupOf(o);
    if (dp) { ptConfirm(dp + '\n\nДавхар захиалга уу? «Тийм» — шинэ захиалга бүртгэнэ; «Болих» — болино.', __ptK, { danger: false, ok: 'Тийм, бүртгэх' }); return; }   // U-22
  }
  var ebW = prev.id ? ordEbWarn(o, o.status === 'Хүргэгдсэн' && prev.status !== 'Хүргэгдсэн', o.paid === 'Орсон' && prev.paid !== 'Орсон' && !prev.confirmed) : '';
  if (ebW) { ptConfirm(ebW, __ptK, { danger: true, ok: 'Тийм, хадгалах' }); return; }
  __ptK();
  };
  // Өөрийн дугаар (85001780): шинэ захиалга эсвэл утсаа өөрчилсөн үед нэг удаа сануулна — «Болих» бол утсаа засна, «Тийм» бол хадгална (2026-12-03)
  var own = typeof ebOwnAsk === 'function' && (!prev.id || String(prev.phone || '').replace(/\D/g, '').slice(-8) !== phone) ? ebOwnAsk(phone) : '';
  if (own) { ptConfirm(own, __ptO, { danger: false, ok: 'Тийм, хадгалах', onNo: function () { $('orPhone').focus(); } }); return; }
  __ptO();
}
// Төлөв солихын өмнө серверээс хамгийн сүүлийн захиалгыг татна — удирдлага банкаар «Төлбөр орсон» болгосныг давхар бичихгүй
function withFresh(cb) {
  if (!API_URL) { cb(); return; }
  ordPost({ type: 'orders' }, function (err, d) { if (!err) { orders = d.orders; save(LS_ORD, orders); } cb(); });
}
// Сервер баталгаажсан төлбөр, борлуулалтын тэмдгийг өөрөө хамгаалдаг тул урьдчилан татахгүй — шууд хийнэ
// Гараар (⋯ цэс, самбарын товч) «Хүргэгдсэн» / «Орсон» — Буухиа хүргээгүй/мөнгө аваагүй бол асууна. Автомат dlvMarkPaid нь quickOrd2-ыг шууд дуудна (асуухгүй).
function quickOrd(id, field, val) {
  var o = orders.filter(function (x) { return x.id === id; })[0];
  var w = o ? ordEbWarn(o, field === 'status' && val === 'Хүргэгдсэн' && o.status !== 'Хүргэгдсэн', field === 'paid' && val === 'Орсон' && o.paid !== 'Орсон' && !o.confirmed) : '';
  if (w) { ptConfirm(w, function () { quickOrd2(id, field, val); }, { danger: true, ok: 'Тийм, үргэлжлүүлэх' }); return; }
  quickOrd2(id, field, val);
}
function quickOrd2(id, field, val) {   // жагсаалтаас нэг товчоор төлөв солих
  var o = orders.filter(function (x) { return x.id === id; })[0]; if (!o) return;
  if (field === 'paid' && o.confirmed) { renderOrders(); toast('Удирдлага баталгаажуулсан — өөрчлөх боломжгүй'); return; }
  var prev = JSON.parse(JSON.stringify(o)), n = Object.assign({}, o); n[field] = val;
  var sentOut = /^yes:/.test(o.saleDone || '');
  var __ptK = function () {
  var __ptK = function () {
  if (API_URL && field === 'status' && (val === 'Буухиад өгсөн' || val === 'Хүргэгдсэн')) { shipOrders([id], val); return; }   // борлуулалт + төлөв серверт нэг дор
  var bad = ordBook(n, prev);
  if (bad) { alert('Үлдэгдэл хүрэлцэхгүй:\n\n' + bad); loadStock(); renderOrders(); return; }
  saveOrder(n);
}; if (field === 'status' && val === 'Буцаасан') ptConfirm((typeof ordMoneyIn === 'function' && ordMoneyIn(o) ? '⚠ ' + ordMoneyIn(o) + ' Мөнгийг буцааж өгөх эсэхийг удирдлагаас асууна уу.\n\n' : '') + 'Захиалга ' + o.phone + ' буцаагдсан уу?\nОрлого буцаагдана. Бараа буухиагаас ирэхэд «Буцаалт хүлээн авсан» дарахад үлдэгдэлд нэмэгдэнэ.', __ptK); else __ptK();
}; if (field === 'status' && val === 'Цуцалсан') ptConfirm((typeof ordMoneyIn === 'function' && ordMoneyIn(o) ? '⚠ ' + ordMoneyIn(o) + ' Мөнгийг буцааж өгөх эсэхийг удирдлагаас асууна уу.\n\n' : '') + 'Захиалга ' + o.phone + '-ийг цуцлах уу?' + (sentOut ? '\nОрлого буцаагдана. Бараа буухиагаас ирэхэд «Буцаалт хүлээн авсан» дарахад үлдэгдэлд нэмэгдэнэ.' : ''), __ptK); else __ptK();
}
// «Буухиад өгсөн» / «Хүргэгдсэн»: борлуулалт ба төлөвийг сервер нэг хүсэлтээр бичнэ — хагас хадгалагдах, давхардах боломжгүй
var shipping = false;
function shipOrders(ids, to, done) {
  if (!ids.length) return;
  if (shipping) { toast('Хадгалж байна — түр хүлээнэ үү'); return; }
  shipping = true; toast(ids.length + ' захиалгыг хадгалж байна…');
  ordPost({ type: 'orders_ship', ids: ids, to: to }, function (err, d) {
    shipping = false;
    if (err) { alert('Хадгалж чадсангүй (' + err + '). Жагсаалтыг шинэчилж төлөвийг шалгаад дахин оролдоно уу — давхар бичигдэхгүй.'); loadOrders(); return; }
    var m = {}; d.shipped.forEach(function (s) { m[s.id] = s; });
    orders = orders.map(function (o) { var s = m[o.id]; return s ? Object.assign({}, o, { status: d.to, saleDone: s.saleDone }) : o; });
    save(LS_ORD, orders.filter(function (x) { return !x.pending; }));
    renderOrders(); if (typeof syncToday === 'function') syncToday(); loadStock();
    if (d.skipped.length) alert(d.skipped.length + ' захиалга «Шинэ» хэвээр үлдлээ:\n\n' + d.skipped.map(function (x) { return (x.phone || '') + ': ' + x.why; }).join('\n'));
    toast(d.shipped.length + ' захиалга «' + d.to + '» боллоо');
    done && done(d);
  });
}

// ── Жагсаалт ──
var ORD_TABS = [['new', 'Илгээх'], ['sent', 'Хүргэлтэд'], ['done', 'Хүргэгдсэн'], ['mg', 'Мөнгө ороогүй'], ['back', 'Буцаасан, цуцалсан'], ['all', 'Бүгд']];   // 2026-11-23: Захиалга + Хүргэлт нэгдсэн — вэб захиалга «Илгээх»-д (🌐), буухиа буцаалт «Буцаасан»-д; 2026-11-28: «Мөнгө ороогүй»
var ordRPc = null;   // захиалгын борлуулалтын төлбөрийн хэлбэр (StorePay г.м) — нэг зурахад нэг удаа
function ordRP(id) { if (!ordRPc) { ordRPc = {}; load(LS_REC, []).forEach(function (r) { if (r.type === 'sale' && r.bill && r.pay && !ordRPc[r.bill]) ordRPc[r.bill] = r.pay; }); } return ordRPc[id] || ''; }
// Захиалгын Буухиагийн мөр (сүүлд татсан жагсаалтаас): захиалгын кодтой нь → хүргэгдсэн нь → эхнийх
function ordEbX(o) {
  if (!dlvAll || !o.ebCode || o.ebCode === 'бусад') return null;
  var L = dlvAll.filter(function (y) { return y.code === o.ebCode || y.id === o.id; });
  return L.filter(function (y) { return y.code === o.ebCode; })[0] || L.filter(function (y) { return y.st === 10; })[0] || L[0] || null;
}
// Мөнгө ороогүй (common.js mgOf, журналгүй — зөвхөн харуулна): хүргэгдсэн ч хэрэглэгч төлөөгүй, эсвэл «Буухиа хураасан» гэсэн ч Буухиагийн тайланд «авсан» хоосон
// Удирдлагын нийтэлсэн жагсаалт (журналаас) байвал ЯГ ТЭРИЙГ харуулна; шинэ (нийтэлсний дараах) эсвэл хуучирсан бол өмнөх төсөөлөл (2026-12-18)
function ordMgPub() {
  var p = load('nb_mg_' + BIZ_KEY, null); if (!p || !Array.isArray(p.list) || !p.at) return null;
  var t = new Date(String(p.at).replace(' ', 'T') + ':00').getTime(); if (!isFinite(t) || Date.now() - t > 72 * 36e5) return null;   // 3 хоногоос хуучин бол үл тооно
  return p;
}
function ordMg(o) {
  if (o.pending || o.failed) return null;
  var p = ordMgPub();
  if (p && String(o.deliverDate || o.date || '') < String(p.at).slice(0, 10)) {   // нийтлэхээс өмнөх захиалга — удирдлагын шийдвэрийг дагана
    var e = p.list.filter(function (x) { return x.id === o.id; })[0];
    return e ? { k: e.k, amt: e.amt, days: e.days, since: e.since, who: e.who || '', ask: !!e.ask, id: o.id, phone: o.phone } : null;
  }
  return mgOf(o, ordEbX(o), null, ordRP(o.id));
}
function ordMgList() { return orders.map(ordMg).filter(Boolean).sort(function (a, b) { return b.days - a.days; }); }
// Вэб дэлгүүрээс (wise.ub.mn/cozy/) үйлчлүүлэгч өөрөө өгсөн захиалга — сервер ажилтныг «Вэб захиалга» гэж бичнэ
function ordIsWeb(o) { return o.staff === 'Вэб захиалга'; }
function ordWebOn() { return (typeof BIZ_KEY !== 'undefined' && BIZ_KEY === 'cozy') || orders.some(ordIsWeb); }
function ordFilter(o) {
  if (ordTab === 'bills') return false;
  if (ordTab === 'new') return o.status === 'Шинэ' && !ordEbDone(o);   // Буухиад хүргэгдсэн нь илгээх биш — дээд талын «Буухиад хүргэгдсэн, манайд бүртгэгдээгүй» картад (табын тоо = илгээх захиалга)
  if (ordTab === 'sent') return o.status === 'Буухиад өгсөн';
  if (ordTab === 'done') return o.status === 'Хүргэгдсэн';
  if (ordTab === 'mg') return !!ordMg(o);
  if (ordTab === 'back') return ordDead(o);   // буухиа буцаалт (бараа ирээгүй) ч энд — дээр нь
  return true;
}
function ordRetry(id) {
  var i = orders.findIndex(function (x) { return x.id === id; }); if (i < 0) return;
  var o = orders.splice(i, 1)[0]; ['id', 'date', 'time', 'staff', 'failed', 'pending'].forEach(function (k) { delete o[k]; });
  saveOrder(o);
}
// Асуудалтай захиалгад тайлбар бичих/засах (хоосон бол устгана) — удирдлагад ч харагдана
function ordNoteEdit(id) {
  var o = orders.filter(function (x) { return x.id === id; })[0]; if (!o) return;
  var t = prompt('Захиалга ' + o.phone + ' — тайлбар (асуудал, анхаарах зүйл). Хоосон бол устгана:', ordUserNote(o)); if (t === null) return;
  saveOrder(Object.assign({}, o, { note: ordNoteSet(o, t) }), function () { toast('Тайлбар хадгалагдлаа'); });
}
function ordAct(id, v) {
  if (!v) return;
  if (v === 'r') ordReceive(id); else if (v === 'l') openLabels([id]); else if (v === 'm') copyPayMsg(id); else if (v === 'e') openOrder(id); else if (v === 'x') ordPurge(id); else if (v === 'n') ordNoteEdit(id);
  else quickOrd(id, v.charAt(0) === 's' ? 'status' : 'paid', v.slice(2));
}
// Цуцалсан захиалгыг бүр устгана — серверийн «устгах код»-оор баталгаажна
function ordPurge(id) {
  var code = prompt('Захиалгыг бүр устгах (сэргээгдэхгүй). Устгах кодоо оруулна уу:');
  if (!code) return;
  ordPost({ type: 'order_delete', ids: [id], code: code }, function (err, d) {
    if (err) { toast(err === 'code' ? 'Устгах код буруу байна' : err === 'locked' ? 'Олон удаа буруу оруулсан — 15 минутын дараа оролдоно уу' : err === 'nocode' ? 'Устгах код тохируулаагүй байна' : 'Устгаж чадсангүй'); return; }
    if (!d.deleted || !d.deleted.length) { toast('Устгах боломжгүй захиалга байна'); return; }
    orders = orders.filter(function (x) { return d.deleted.indexOf(x.id) < 0; }); save(LS_ORD, orders.filter(function (x) { return !x.pending; })); renderOrders(); toast('Захиалга устгагдлаа');
  });
}
var ordQ = '', ordDoneOpen = false;
function ordMatch(o) {
  var q = ordQ.toLowerCase().trim(); if (!q) return true;
  var t = [o.phone, o.phone2, o.customer, o.address, o.district, ordItemsText(o), o.status, o.ebCode, o.id].join(' ').toLowerCase(), d = q.replace(/\D/g, '');
  return t.indexOf(q) >= 0 || (d.length >= 4 && d.length === q.replace(/[\s-]/g, '').length && t.replace(/[\s-]/g, '').indexOf(d) >= 0);   // «9911 2233», «9911-2233» ч олдоно
}
// Захиалгын мөрийн ⋯ цэс — захиалгын жагсаалт ба «Илгээх» хүснэгтэд ижил
function ordActsHtml(o) {
  var opts = [];
  if (o.status === 'Шинэ') opts.push(['s:Буухиад өгсөн', 'Буухиад өгсөн'], ['s:Цуцалсан', 'Цуцлах']);
  if (o.status === 'Шинэ' && ordEbDone(o)) opts.unshift(['s:Хүргэгдсэн', 'Хүргэгдсэн болгох (Буухиад хүргэгдсэн)']);
  if (o.status === 'Буухиад өгсөн') opts.push(['s:Хүргэгдсэн', 'Хүргэгдсэн'], ['s:Буцаасан', 'Буцаасан'], ['s:Цуцалсан', 'Цуцалсан']);
  if (o.status === 'Хүргэгдсэн') opts.push(['s:Буцаасан', 'Буцаасан']);
  if (o.status === 'Цуцалсан') opts.push(['x', 'Бүр устгах']);
  if (ordAwaitReturn(o)) opts.push(['r', 'Буцаалт хүлээн авсан']);
  // төлбөрийг ажилтан тэмдэглэхгүй — банкны гүйлгээ эсвэл буухиа хураасанаар баталгаажна
  opts.push(['n', '📝 Тайлбар'], ['l', 'Шошго хэвлэх'], ['m', 'Төлбөрийн мессеж хуулах'], ['e', 'Засах']);
  var acts = o.pending ? '<small class="muted">Хадгалж байна…</small>' : o.failed ? '<button class="mini neg" onclick="ordRetry(\'' + o.id + '\')">Дахин хадгалах</button>' :   // ⋯ товч + цэс (удирдлагын хуудастай ижил)
    '<button class="mini dd-btn" title="Үйлдэл" aria-haspopup="menu" onclick="ddMenu(this,' + esc(JSON.stringify(opts.map(function (x) { return [x[1], 'ordAct(' + JSON.stringify(o.id) + ',' + JSON.stringify(x[0]) + ')']; }))) + ')">⋯</button>';
  return acts;
}
// Захиалгын мөрийн «Төлөв» нүд — НЭГ мөрөнд 2 шошго: хүргэлт (Илгээх → Хүргэлтэд → Хүргэгдсэн | Буцаасан, цуцалсан) + мөнгө (Мөнгө ирсэн / хүлээгдэж байна / ороогүй).
// Эзэн 2026-12-02: «төлөв ойлгомж тун муу» — өмнө нэг мөрөнд 3–5 шошго давхарлаж («Хүргэгдсэн · Буухиа: Хүргэгдсэн · Буухиа хураасан · Төлбөр баталгаажсан»), хүргэлтэд яваа захиалга зэрэг «Буухиа хураасан», «Төлбөр ороогүй» гэж зөрчилддөг байсан.
// Буухиад хүргэгдсэн (st 10) эсэх — манайд хараахан «Хүргэгдсэн» болоогүй үед зөрчил гэж үзнэ
function ordEbDone(o) { var x = ordEbX(o); return !!x && x.st === 10 && !o.pending && !o.failed && (o.status === 'Шинэ' || o.status === 'Буухиад өгсөн'); }
// Манай төлөв ↔ Буухиагийн төлөв зөрсөн бол нэг өгүүлбэр, үгүй бол ''
function ordSyncWarn(o) {
  if (typeof ebNoCode === 'function' && ebNoCode(o)) return 'Буухиад бүртгэгдээгүй (кодгүй) — «Илгээх» табаас дахин илгээнэ үү';   // 2026-12-03 (common.js)
  if (typeof ebFailWhy === 'function' && o.status === 'Шинэ' && !o.ebCode && ebFailWhy(o)) return 'Буухиад үүсээгүй ' + ebFailWhy(o);
  var x = ordEbX(o); if (!x || o.pending || o.failed) return '';
  if (ordEbDone(o)) return 'Буухиад хүргэгдсэн — манайд бүртгэгдээгүй';
  if (o.status === 'Хүргэгдсэн' && x.st !== 10 && x.st !== 11 && x.st !== 12) return 'Буухиад хараахан хүргэгдээгүй' + (EB_UNI[x.st] ? ' (' + EB_UNI[x.st] + ')' : '');
  if (ordDead(o) && x.st === 10) return 'Буухиад хүргэгдсэн — манайд ' + String(o.status).toLowerCase();
  return '';
}
// Жолоочийн нэр — зөвхөн замд яваа үед. Жолоочийн тайлбар (Буухиагийн driver_desc, талбарын нэр нь x.dphone) — үргэлж.
function ordEbInfo(o) {
  var x = ordEbX(o); if (!x) return '';
  var tel = /^[\d\s+-]{8,}$/.test(x.dphone || ''), going = !ordDead(o) && o.status !== 'Хүргэгдсэн';
  return (going && (x.driver || tel) ? '<small class="muted" style="display:block">Жолооч: ' + esc(x.driver || '') + (tel ? ' ' + esc(x.dphone) : '') + '</small>' : '') +
    (x.dphone && !tel ? '<small style="display:block;color:#b45309">💬 Жолооч: ' + esc(x.dphone) + '</small>' : '');
}
// Мөнгөний НЭГ шошго. Цуцалсан/буцаасан захиалгаас мөнгө хүлээхгүй тул шошгогүй. «Буухиа хураасан» гэх мэт хаана орсныг зөвхөн хүргэгдсэний дараа жижиг тайлбараар.
function ordMoney(o) {
  if (o.pending || o.failed || ordDead(o) || ordEbCancel(o)) return '';
  var m = ordMg(o); if (m) return mgTag(m);   // улаан «Мөнгө ороогүй · N хоног» / ягаан StorePay — яагаад гэдэг нь дотор
  var x = ordEbX(o), ap = /^(StorePay|Pocket)$/.test(ordRP(o.id)) ? ordRP(o.id) : /^(StorePay|Pocket)$/.test(o.payType) ? o.payType : '', cf = String(o.confirmed || '');
  if (o.confirmed || o.paid === 'Орсон') {
    var pw = x && x.st === 10 && typeof ebPayWhere === 'function' ? ebPayWhere(x, o, ordRP(o.id)) : '';
    var wh = pw && pw !== 'none' && EB_PAY[pw] ? EB_PAY[pw][1] : /буухиа/i.test(cf) ? 'Буухиа хураасан' : /банк/i.test(cf) ? 'Манай дансанд' : '';
    return '<small style="display:block"><span class="st g">Мөнгө ирсэн</span>' + (wh || !o.confirmed ? ' <span class="muted">· ' + esc([wh, o.confirmed ? '' : 'баталгаажаагүй'].filter(Boolean).join(' · ')) + '</span>' : '') + '</small>';
  }
  if (ap) return mgSpTag(ap + (ap === 'Pocket' ? '-оор' : '-ээр') + ' төлсөн');   // StorePay-ээр төлсөн, мөнгө StorePay-д
  return '<small style="display:block"><span class="st n">Мөнгө хүлээгдэж байна</span></small>';
}
// «Илгээх» таб — Буухиад аль хэдийн хүргэгдсэн ч манайд «Шинэ»/«Буухиад өгсөн» хэвээр үлдсэн захиалгууд
function ordSyncCard() {
  var L = orders.filter(ordEbDone); if (!L.length) return '';
  return '<div class="card" style="border-left:3px solid var(--st-bad,#C93636)"><h2 style="margin:0">Буухиад хүргэгдсэн, манайд бүртгэгдээгүй <small class="muted" style="font-weight:400">' + L.length + '</small></h2>' +
    '<p class="muted" style="font-size:12.5px;margin:4px 0 0">Буухиа «Хүргэгдсэн» гэсэн ч манай системд хараахан хүргэгдсэнээр бичигдээгүй (борлуулалт, үлдэгдэл хөдлөөгүй). «Хүргэгдсэн болгох» дарна.</p>' +
    L.map(function (o) { return '<div style="display:flex;align-items:center;gap:10px;margin-top:8px;flex-wrap:wrap"><span style="flex:1;min-width:200px">' + esc(o.date + ' · ' + (o.customer ? o.customer + ' ' : '') + o.phone + ' · ' + ordItemsText(o) + ' · ' + fmt(o.amount)) + '</span>' +
      '<button class="btn sm" onclick="quickOrd(\'' + o.id + '\',\'status\',\'Хүргэгдсэн\')">Хүргэгдсэн болгох</button></div>'; }).join('') + '</div>';
}
function renderOrders() {
  var el = $('orderList'); if (!el) return;
  var cnt = function (t) {
    if (t === 'bills') { var k = {}; (typeof todayRecords === 'function' ? todayRecords() : []).forEach(function (r) { if (r.type === 'sale') k[billKey(r)] = 1; }); return Object.keys(k).length; }
    var keep = ordTab; ordTab = t; var n = orders.filter(ordFilter).length; ordTab = keep; return n; };
  var bills = ordTab === 'bills';
  if (ordTab === 'web') ordTab = 'new'; if (ordTab === 'ret') ordTab = 'back';   // хуучин табууд нэгдсэн
  if (!dlvBusy && window.API_URL !== '' && Date.now() - dlvPulled > 5 * 60000) { dlvPulled = Date.now(); setTimeout(dlvPull, 0); }   // Буухиагийн төлөв (5 мин тутам)
  ordRPc = null;
  $('orderTabs').innerHTML = ORD_TABS.map(function (t) {
    var n = cnt(t[0]); if (t[0] === 'mg' && !n && ordTab !== 'mg') return '';   // «Мөнгө ороогүй» — байхгүй бол таб харагдахгүй
    if (t[0] === 'mg') return '<button class="' + (ordTab === 'mg' ? 'on' : '') + ' tab-alert" onclick="ordTab=\'mg\';renderOrders()" title="Хүргэгдсэн боловч мөнгө нь ороогүй — хэрэглэгч рүү залгах, эсвэл Буухиагаас лавлах"><b style="color:var(--st-bad,#C93636)">' + t[1] + '</b> <small>' + n + '</small></button>';
    var wait = t[0] === 'back' ? orders.filter(ordAwaitReturn).length : 0, wn = t[0] === 'new' ? orders.filter(function (o) { return ordIsWeb(o) && o.status === 'Шинэ'; }).length : 0;
    var nc = t[0] === 'new' ? orders.filter(ebNoCode).length : 0;   // Буухиад бүртгэгдээгүй — «Илгээх» табын улаан картаас дахин илгээнэ (2026-12-03)
    var tip = wait ? wait + ' захиалгын бараа хүлээн аваагүй' : nc ? nc + ' захиалга Буухиад бүртгэгдээгүй (кодгүй) — дахин илгээнэ үү' : wn ? wn + ' шинэ вэб захиалга — утсаар баталгаажуулна уу' : '';
    return '<button class="' + (ordTab === t[0] ? 'on' : '') + (tip ? ' tab-alert' : '') + '" onclick="ordTab=\'' + t[0] + '\';renderOrders()"' + (tip ? ' title="' + tip + '"' : '') + '>' + t[1] + ' <small>' + (nc ? '<b style="color:var(--st-bad,#C93636)">⚠ ' + nc + ' кодгүй</b> · ' : '') + (wait ? wait + ' ирээгүй · ' : wn ? wn + ' 🌐 · ' : '') + n + '</small></button>'; }).join('');
  if (typeof renderNav === 'function') renderNav();
  var list = (ordQ.trim() ? orders : orders.filter(ordFilter)).filter(ordMatch).sort(function (a, b) { var w = ordTab === 'back' ? (ordAwaitReturn(b) ? 1 : 0) - (ordAwaitReturn(a) ? 1 : 0) : 0; return w || ((b.date + b.time) < (a.date + a.time) ? -1 : 1); });   // буцаалт: ирээгүй нь дээр
  ordRPc = null;
  var ordPre = '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:2px 0 8px"><button class="btn sm ghost2" onclick="dlvPull(true)"' + (dlvBusy ? ' disabled' : '') + '>' + (dlvBusy ? 'Шинэчилж байна…' : 'Буухиагаас шинэчлэх') + '</button>' +
    (isManager ? '<a class="btn sm ghost2" href="https://ebuuhia.com/order/create" target="_blank" rel="noopener" title="Зөвхөн менежер: гараар үүсгэсэн хүргэлтийг удирдлага захиалгатай холбоно">Буухиа дуудах (гараар)</a>' : '') +
    '<small class="muted">' + (dlvSyncAt ? 'Буухиа: ' + esc(dlvSyncAt) : '') + '</small>' + (dlvErr ? ' <small style="color:#B91C1C">' + esc(dlvErr) + '</small>' : '') + '</div>';
  var hasPre = false;
  if (ordTab === 'new' && !ordQ.trim() && typeof renderDlv === 'function') {   // хуучин «Хүргэлт» хэсгийн илгээх хэсэг энд (сонгох, хаяг, шошго, илгээх, давхар, бусад хүргэлт, кодгүй)
    if (!window.__inDlv) { window.__inDlv = true; try { renderDlv(); } finally { window.__inDlv = false; } }
    var dP = window.__dlvP || { html: '', ids: {} }, sc = ordSyncCard(); ordPre += sc + dP.html;
    list = list.filter(function (o) { return !dP.ids[o.id] && !(sc && ordEbDone(o)); });   // Буухиад хүргэгдсэн нь дээд талын картад — хүснэгтэд давхардахгүй
    hasPre = !!(sc || dP.html);
  }
  var STC = { 'Шинэ': 'n', 'Буухиад өгсөн': 't', 'Хүргэгдсэн': 'g', 'Буцаасан': 'y', 'Цуцалсан': 'x' };   // MASTER 2026 (§20): шинэ цэнхэр · замд хөх саарал · хүргэгдсэн ногоон · буцаасан улбар шар · цуцалсан саарал   // бусад хүргэлтэд яваа — шар (y)   // удирдлагын хуудастай ижил өнгө
  var row = function (o, idx) {
    var fee = ordFee(o), acts = ordActsHtml(o);
    var kc = ordEbCancel(o), ret = ordAwaitReturn(o) ? '<small class="warn">Бараа хүргэлтэд байгаа' + (kc && kc.why ? ' · ' + esc(kc.why) : '') + '</small><button class="btn sm ret-btn" onclick="ordReceive(\'' + o.id + '\')">Бараа хүлээн авсан</button>'
      : o.saleDone === 'returned' ? '<small style="color:#15803D">Бараа буцаж ирсэн</small>' : ordDead(o) ? '<small class="muted">Хүргэлтэд гараагүй</small>' : '';
    return '<tr' + (ordAwaitReturn(o) ? ' class="tr-ret"' : '') + '>' +
      '<td class="c-d" data-l="Огноо">' + esc(String(o.date || '').slice(5).replace('-', '/')) + '<small>' + esc(o.time || '') + '</small></td>' +
      '<td class="c-p" data-l="Хэрэглэгч" onclick="openOrder(\'' + o.id + '\')"><b>' + (ordIsDup(o) ? '<span title="' + esc(ordDupOf(o)) + '" style="color:#B45309">⚠ </span>' : '') + esc(o.phone) + '</b><small>' + esc(o.customer || '') + '</small>' + (ordUserNote(o) ? '<small style="color:#B45309">📝 ' + esc(ordUserNote(o)) + '</small>' : '') +
        (ordIsWeb(o) ? '<small><span class="web-tag" title="Үйлчлүүлэгч вэб дэлгүүрээс өөрөө захиалсан — утсаар баталгаажуулна уу">🌐 Вэб</span> ' + esc(o.payType || '') + '</small>' + (String(o.note || '').indexOf('🌐 Вэб захиалга · ') === 0 ? '<small class="web-note">«' + esc(String(o.note).slice('🌐 Вэб захиалга · '.length)) + '»</small>' : '') : '') + '</td>' +
      '<td class="c-a" data-l="Хаяг">' + esc([o.city && o.city !== 'Улаанбаатар' ? o.city : '', o.district, o.address].filter(Boolean).join(' ')).slice(0, 80) + '</td>' +
      '<td class="c-i" data-l="Бараа">' + esc(ordItemsText(o)) + '</td>' +
      '<td class="c-m num" data-l="Дүн">' + fmt(o.amount) + (fee ? '<small>хүргэлт ' + fmt(fee) + '</small>' : '') + '</td>' +
      '<td class="c-s" data-l="Төлөв"><span class="st ' + (o.ebCode === 'бусад' && o.status === 'Буухиад өгсөн' ? 'y' : STC[o.status] || 'b') + '">' + esc(ordStName(o)) + '</span>' + (ordSyncWarn(o) ? '<small style="display:block;color:var(--st-bad,#C93636);font-weight:600">⚠ ' + esc(ordSyncWarn(o)) + '</small>' : '') + ret + ordEbInfo(o) + ordMoney(o) + '</td>' +   // нэг мөрөнд 2 шошго: хүргэлт + мөнгө (2026-12-02)
      '<td class="c-x" data-l="">' + (o.pending ? '' : '<button class="mini lbl-q" onclick="lblQuick([\'' + o.id + '\'])" title="Шошго хэвлэх">Хэвлэх</button>') + acts + '</td></tr>';
  };
  // Хүргэгдсэн захиалга доороо хураагдана (дарж дэлгэнэ); хайлт хийж байхад дэлгэгдсэн
  var fold = function (o) { return o.status === 'Хүргэгдсэн' && (ordTab === 'done' || !ordMg(o)); };   // мөнгө ороогүй нь хураагдахгүй (2026-11-28; «Хүргэгдсэн» таб бүгд дэлгэгдсэн)
  var doneL = list.filter(fold), openL = list.filter(function (o) { return !fold(o); });
  var doneOpen = ordDoneOpen || !!ordQ.trim() || !openL.length;
  var rows = openL.map(row).join('') + (doneL.length ? '<tr class="ord-fold" onclick="ordDoneOpen=!ordDoneOpen;renderOrders()" style="cursor:pointer"><td colspan="7" style="background:#F1F5F9;text-align:left"><b>' + (doneOpen ? '▾' : '▸') + ' Хүргэгдсэн ' + doneL.length + ' захиалга</b> <span class="muted">· ' +
    fmt(doneL.reduce(function (a, o) { return a + (Number(o.amount) || 0); }, 0)) + ' · ' + (doneOpen ? 'хураах' : 'дарж харах') + '</span></td></tr>' + (doneOpen ? doneL.map(row).join('') : '') : '');
  var live = list.filter(function (o) { return !ordDead(o); }), deadN = list.length - live.length;   // цуцалсан / буцаасан захиалгыг дүнд оруулахгүй
  var sum = live.reduce(function (a, o) { return a + (Number(o.amount) || 0); }, 0), fees = live.reduce(function (a, o) { return a + ordFee(o); }, 0);
  el.innerHTML = ordPre + (list.length ? (hasPre ? '<p class="muted" style="margin:12px 0 4px">Бусад шинэ захиалга</p>' : '') + '<div class="ep-tbl-wrap"><table class="ep-tbl"><thead><tr><th>Огноо</th><th>Хэрэглэгч</th><th>Хаяг</th><th>Бараа</th><th class="num">Дүн</th><th>Төлөв</th><th></th></tr></thead><tbody>' + rows +
    '</tbody></table></div><div class="ep-tbl-foot">Нийт ' + live.length + ' захиалга · ' + fmt(sum) + ' · хүргэлт ' + fmt(fees) + (deadN ? ' · цуцалсан/буцаасан ' + deadN + ' (дүнд ороогүй)' : '') + '</div>'
    : (hasPre ? '' : '<p class="muted" style="padding:14px">Захиалга алга</p>'));
}

// ── Сонгосон захиалгыг буухиа руу шилжүүлэх (API) ──
function openBuuhia() { ordTab = 'new'; showView('orders'); renderOrders(); }   // Буухиа руу илгээх — ганц зам: Хүргэлт › «Сонгосныг илгээх»
// Илгээх захиалгуудаа чагтлаж сонгоно (анхдагчаар бүгд сонгогдсон)
function openBuuhia2() { $('buDate').value = todayStr(); buRender(); openSheet('buuSheet'); }
// Сонгосон өдрийн бүх хүргэлт (цуцалсангүй) + өмнөх өдрүүдийн илгээгдээгүй «Шинэ» захиалга
function buList() {
  var d = $('buDate').value || todayStr();
  return orders.filter(function (o) { return !ordDead(o) && (o.date === d || (o.status === 'Шинэ' && o.date < d)); })
    .sort(function (a, b) { return (a.date + a.time) < (b.date + b.time) ? -1 : 1; });
}
function buRender() {
  var list = buList(), d = $('buDate').value;
  $('buList').innerHTML = list.length ? list.map(function (o) {
    return '<label class="bu-row"><input type="checkbox" value="' + o.id + '" checked onchange="buCount()">' +
      '<span><b>' + esc(o.phone) + (o.customer ? ' · ' + esc(o.customer) : '') + '</b><small>' + esc(ordItemsText(o)) + '</small>' +
      '<small>' + esc((o.district ? o.district + ', ' : '') + (o.address || '')).slice(0, 70) + '</small>' + (o.status !== 'Шинэ' ? '<small><span class="tag b">' + esc(o.status) + '</span>' + (o.date < d ? ' · ' + esc(o.date) : '') + '</small>' : (o.date < d ? '<small>' + esc(o.date) + ' · илгээгдээгүй</small>' : '')) + '</span><b class="n">' + fmt(o.amount) + '</b></label>';
  }).join('') : '<p class="muted" style="padding:14px">Энэ өдөр хүргэлт алга</p>';
  buCount();
}
function buChecked() { return [].slice.call(document.querySelectorAll('#buList input:checked')).map(function (c) { return c.value; }); }
function buCount() { var n = buChecked().length, all = document.querySelectorAll('#buList input').length; $('buN').textContent = n + ' / ' + all; $('buAll').checked = n === all; }
function buToggleAll(on) { [].slice.call(document.querySelectorAll('#buList input')).forEach(function (c) { c.checked = on; }); buCount(); }
function buSend() {
  var ids = buChecked(), ok = orders.filter(function (o) { return ids.indexOf(o.id) >= 0 && !o.ebCode && (o.status === 'Шинэ' || o.status === 'Буухиад өгсөн'); });
  if (!ids.length) { toast('Захиалгаа сонгоно уу'); return; }
  if (!ok.length) { toast('Сонгосон захиалгууд буухиад аль хэдийн байна'); return; }
  closeSheet('buuSheet'); dlvSend('', ok.map(function (o) { return o.id; }));
}

// ── Хэрэглэгчид илгээх төлбөрийн мессеж (гүйлгээний утгад утасны дугаар → банкны хуулгаар автоматаар таарна) ──
function payMsg(o) {
  var pay = load('nb_payinfo_' + BIZ_KEY, '') || '[данс тохируулаагүй — удирдлагад хэлнэ үү]';
  return 'Сайн байна уу! Таны захиалга:\n' + ordItems(o).map(function (i) { return '• ' + i.name + (i.qty > 1 ? ' x' + i.qty : '') + ' — ' + fmt(i.price * (i.qty || 1)); }).join('\n') +
    '\nНийт: ' + fmt(o.amount) + '\n\nТөлбөр: ' + pay + '\nГүйлгээний утга: ' + o.phone + '\n\nТөлбөр орсны дараа хүргэлтэд гаргана. Баярлалаа!';
}
function copyPayMsg(id) {
  var o = orders.filter(function (x) { return x.id === id; })[0]; if (!o) return;
  var t = payMsg(o);
  var done = function () { toast('Төлбөрийн мессеж хуулагдлаа — Facebook чатад буулгана уу'); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () { prompt('Хуулж аваарай:', t); });
  else prompt('Хуулж аваарай:', t);
}

// ═══════════ ХҮРГЭЛТ — Буухиа (ebuuhia API) ═══════════
// «Шинэ» захиалгыг сонгоод «Буухиа руу илгээх» → сервер буухиад өгсөн болгож (борлуулалт бичигдэнэ) ebuuhia-д хүргэлт үүсгэнэ, кодыг хадгална.
// «Буухиагаас төлөв татах» → ebuuhia-ийн төлөв, авсан мөнгө; хүргэгдсэн (10) захиалга автоматаар «Хүргэгдсэн» болно.
var dlvAddrEd = '', dlvNotDup = {}, dlvSel = {}, dlvSync = {}, dlvErr = '', dlvBusy = false, dlvPulled = 0, dlvGone = [];
// сүүлд татсан жагсаалтыг төхөөрөмжид хадгалж шууд харуулна — буухиагаас ард нь шинэчилнэ
var dlvMem = load('nb_eb_' + BIZ_KEY, null) || {}, dlvAll = dlvMem.list || null, dlvSyncAt = dlvMem.at || '';
function dlvWrap() {
  var w = document.getElementById('dlvView');
  if (!w) { var wrap = document.querySelector('#main .wrap'); if (!wrap) return null; w = document.createElement('div'); w.id = 'dlvView'; w.setAttribute('data-view', 'dlv'); w.style.display = 'none'; wrap.appendChild(w); }
  return w;
}
function dlvCod(o) { return o.paid === 'Орсон' || o.confirmed || /^(StorePay|Pocket)$/.test(o.payType) ? 0 : Number(o.amount) || 0; }
window.ebRedraw = function (keep) {
  renderDlv();
  if (keep) { var q = document.getElementById('ebQ'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }
};
function renderDlv() {
  var w = dlvWrap(); if (!w) return;
  if (!dlvBusy && Date.now() - dlvPulled > 5 * 60000 && window.API_URL !== '') { dlvPulled = Date.now(); setTimeout(dlvPull, 0); }   // нээхэд (5 мин тутам) буухиагаас автоматаар татна
  var maybe = function (o) { var ph = function (p) { return String(p || '').replace(/\D/g, '').slice(-8); }, d0 = new Date(o.date + 'T00:00:00');   // буухиа дээр аль хэдийн байгаа (холбогдоогүй)
    return (dlvAll || []).some(function (x) { return !x.id && ph(x.phone) === ph(o.phone) && x.st !== 11 && x.st !== 12 && x.created && Math.abs(new Date(String(x.created).slice(0, 10).replace(/\//g, '-') + 'T00:00:00') - d0) <= 864e5; }); };
  var dups = orders.filter(function (o) { return o.status === 'Шинэ' && !o.pending && !o.ebCode && !maybe(o) && ordIsDup(o) && !dlvNotDup[o.id]; });   // ⚠ — шийдэх хүртэл илгээхгүй
  var other = orders.filter(function (o) { return o.status === 'Шинэ' && !o.pending && !o.ebCode && ordCourier(o) === 'Бусад'; });   // захиалга дээр «Бусад» хүргэлт сонгосон — буухиа руу илгээхгүй
  var fresh = orders.filter(function (o) { return o.status === 'Шинэ' && !o.pending && !o.ebCode && ordCourier(o) !== 'Бусад' && !maybe(o) && (!ordIsDup(o) || dlvNotDup[o.id]); }).sort(function (a, b) { return (a.date + a.time) < (b.date + b.time) ? -1 : 1; });
  var retry = orders.filter(ebNoCode);
  var nSel = Object.keys(dlvSel).filter(function (k) { return dlvSel[k]; }).length;
  var row = function (o) {   // Буухиа руу явах эцсийн хаяг — засаж болно; хот/аймаг, дүүрэг/сум хоосон бол шар, илгээхгүй
    var f = addrFinal(o); if (!f.ok) dlvSel[o.id] = false;
    var ed = dlvAddrEd === o.id ? '<tr class="dlv-ed"><td></td><td colspan="6"><div class="d-row3">' + citySelect('aeCity', f.city) + '<input id="aeDist" list="distList" autocomplete="off" placeholder="Дүүрэг / сум" value="' + esc(f.district) + '"><input id="aeKh" inputmode="numeric" placeholder="Хороо №" value="' + esc(f.khoroo) + '"></div>' +
      '<textarea id="aeAddr" rows="2" style="width:100%;margin-top:6px">' + esc(f.address) + '</textarea><div style="margin-top:6px"><button class="btn sm" onclick="dlvAddrSave(\'' + o.id + '\')">Хадгалах</button> <button class="btn sm ghost2" onclick="dlvAddrEd=\'\';renderDlv()">Болих</button></div></td></tr>' : '';
    return '<tr' + (f.ok ? '' : ' style="background:#FEF9C3"') + '><td style="width:28px"><input type="checkbox"' + (dlvSel[o.id] ? ' checked' : '') + (f.ok ? '' : ' disabled title="' + esc(f.why) + '"') + ' onchange="dlvSel[\'' + o.id + '\']=this.checked;renderDlv()"></td>' +
      '<td style="cursor:pointer" onclick="openOrder(\'' + o.id + '\')" title="Захиалгыг нээх"><b>' + esc(o.phone) + '</b>' + (ordIsWeb(o) ? ' <span class="web-tag" title="Вэбээс ирсэн — утсаар баталгаажуулна уу">🌐</span>' : '') + (o.customer ? '<br><small class="muted">' + esc(o.customer) + '</small>' : '') + (ordUserNote(o) ? '<br><small style="color:#B45309">📝 ' + esc(ordUserNote(o)) + '</small>' : '') + (ebFailWhy(o) ? '<br><small style="color:var(--st-bad,#C93636)">⚠ Өмнө Буухиад үүсээгүй: ' + esc(ebFailWhy(o)) + '</small>' : '') + '</td><td class="dlv-addr">' + esc(addrText(f)) +
      (f.auto.city || f.auto.district ? ' <small class="muted">(хаягаас таньсан)</small>' : '') + (f.ok ? '' : '<br><small style="color:#B45309">' + esc(f.why) + '</small>') + ' <button class="mini" onclick="dlvAddrEd=\'' + o.id + '\';renderDlv()">Засах</button></td>' +
      '<td>' + esc(ordItemsText(o)) + '</td><td class="n">' + fmt(o.amount) + '</td><td class="n">' + (dlvCod(o) ? fmt(dlvCod(o)) : '<small class="muted">төлсөн</small>') + '</td><td>' + ordActsHtml(o) + '</td></tr>' + ed;
  };
  var dupHtml = dups.length ? '<div class="card" style="border-left:3px solid #B45309"><b>Шийдэх ' + dups.length + '</b> <small class="muted">— давхар байж болзошгүй (ижил утас, бараа 48 цагт)</small>' + dups.map(function (o) {
      return '<div style="margin-top:6px">⚠ ' + esc((o.customer ? o.customer + ' ' : '') + o.phone + ' · ' + ordItemsText(o) + ' · ' + fmt(o.amount)) + ' <button class="mini" onclick="quickOrd(\'' + o.id + '\',\'status\',\'Цуцалсан\')">Цуцлах</button> <button class="mini" onclick="dlvNotDup[\'' + o.id + '\']=1;renderDlv()">Давхар биш</button></div>'; }).join('') + '</div>' : '';
  var going = orders.filter(function (o) { return o.status === 'Буухиад өгсөн' && o.ebCode === 'бусад'; }).sort(function (a, b) { return (a.date + a.time) < (b.date + b.time) ? -1 : 1; });   // бусад хүргэлтээр гарсан, хүргэгдээгүй
  var goingHtml = going.length ? '<div class="card" style="border-left:3px solid #D97706"><h2 style="margin:0">Бусад хүргэлтэд яваа <small class="muted" style="font-weight:400">' + going.length + '</small></h2>' +
      going.map(function (o) { return '<div style="display:flex;align-items:center;gap:10px;margin-top:8px;flex-wrap:wrap"><span style="flex:1;min-width:200px">' + esc(o.date + ' · ' + (o.customer ? o.customer + ' ' : '') + o.phone + ' · ' + ordItemsText(o) + ' · ' + fmt(o.amount)) + '</span>' +
        '<button class="btn sm" onclick="quickOrd(\'' + o.id + '\',\'status\',\'Хүргэгдсэн\')">Хүргэгдсэн</button> <button class="btn sm ghost2" onclick="quickOrd(\'' + o.id + '\',\'status\',\'Буцаасан\')">Буцаасан</button></div>'; }).join('') + '</div>' : '';
  var otherHtml = other.length ? '<div class="card"><div class="ord-bar"><h2 style="margin:0;flex:1">Бусад хүргэлтээр <small class="muted" style="font-weight:400">«Шинэ» ' + other.length + '</small></h2>' +
      '<button class="btn sm" onclick="dlvOther(' + esc(JSON.stringify(other.map(function (o) { return o.id; }))) + ')"' + (dlvBusy ? ' disabled' : '') + '>Гаргах (' + other.length + ')</button></div>' +
      other.map(function (o) { return '<div style="margin-top:6px">' + esc((o.customer ? o.customer + ' ' : '') + o.phone + ' · ' + ordItemsText(o) + ' · ' + fmt(o.amount)) + '</div>'; }).join('') + '</div>' : '';
  var freshHtml = (fresh.length ? '<div class="card"><div class="ord-bar"><h2 style="margin:0;flex:1">Буухиа руу илгээх <small class="muted" style="font-weight:400">«Шинэ» захиалга ' + fresh.length + '</small></h2>' +
      '<button class="btn sm ghost2" onclick="dlvOther()"' + (nSel && !dlvBusy ? '' : ' disabled') + '>Бусад хүргэлтээр (' + nSel + ')</button>' +
      '<button class="btn sm ghost2" onclick="var ids=Object.keys(dlvSel).filter(function(k){return dlvSel[k]});if(ids.length)openLabels(ids)"' + (nSel ? '' : ' disabled') + '>Шошго хэвлэх</button>' +
      '<button class="btn sm" onclick="dlvSend()"' + (nSel && !dlvBusy ? '' : ' disabled') + '>Сонгосныг илгээх' + (nSel ? ' (' + nSel + ')' : '') + '</button></div>' +
      '<div style="overflow-x:auto;margin-top:8px"><table class="tbl dlv-t"><tr><th><input type="checkbox" onchange="fresh_all(this.checked)"></th><th>Хүлээн авагч</th><th>Хаяг</th><th>Бараа</th><th class="n">Дүн</th><th class="n">Буухиа авах</th><th></th></tr>' +
        fresh.map(row).join('') + '</table></div>' +
      '<p class="muted" style="font-size:12.5px;margin-top:8px">«Бусад хүргэлтээр» — буухиад өгөхгүй (өөрсдөө эсвэл өөр хүргэлтээр); буухиагийн хөлс бичигдэхгүй. Илгээхэд захиалга «Буухиад өгсөн» болж, борлуулалт бичигдэнэ. «Буухиа авах» — үнийн дүнтэй илгээвэл хэрэглэгчээс авах мөнгө (төлбөр орсон бол 0); илгээхэд үнийн дүнтэй эсэхийг асууна.</p></div>' : '');
  // 2026-12-03: тод улаан, жагсаалтын дээд талд — «Буухиад өгсөн» боловч Буухиад хүргэлт үүсээгүй (O1795858745378 кодгүй үлдэж, буруу хүргэлттэй холбогдсон)
  var retryHtml = (retry.length ? '<div class="card" style="border-left:4px solid var(--st-bad,#C93636)"><div class="ord-bar"><h2 style="margin:0;flex:1;color:var(--st-bad,#C93636)">⚠ Буухиад бүртгэгдээгүй (кодгүй) <small class="muted" style="font-weight:400">' + retry.length + '</small></h2>' +
      '<button class="btn sm" onclick="dlvSend(' + "'retry'" + ')"' + (dlvBusy ? ' disabled' : '') + '>Буухиад дахин илгээх (' + retry.length + ')</button></div>' +
      '<p class="muted" style="font-size:12.5px;margin:4px 0 0">«Буухиад өгсөн» гэсэн боловч Буухиагийн системд хүргэлт үүсээгүй — жолооч ирэхгүй, мөнгө хураагдахгүй. «Буухиад дахин илгээх» дарна уу. Буухиагийн сайтад гараар оруулсан бол «Буухиагаас шинэчлэх» дарахад холбогдоно.</p>' +
      retry.map(function (o) { var w = ebFailWhy(o); return '<div style="margin-top:8px;cursor:pointer" onclick="openOrder(\'' + o.id + '\')" title="Захиалгыг нээх">' + esc(o.date + ' · ' + (o.customer ? o.customer + ' ' : '') + o.phone + ' · ' + ordItemsText(o) + ' · ' + fmt(o.amount)) +
        (w ? '<small style="display:block;color:var(--st-bad,#C93636)">Шалтгаан: ' + esc(w) + '</small>' : '') + '</div>'; }).join('') + '</div>' : '');
  var boardHtml = '<div class="card"><div class="ord-bar"><h2 style="margin:0;flex:1">Буухиа</h2>' +
      (isManager ? '<a class="btn sm ghost2" href="https://ebuuhia.com/order/create" target="_blank" rel="noopener" title="Зөвхөн менежер: Буухиагийн сайтад гараар үүсгэсэн хүргэлтийг дараа нь удирдлагын «Хүргэлт» хуудсанд захиалгатай заавал «Холбох»">Буухиа дуудах (гараар)</a>' : '') +
      '<button class="btn sm ghost2" onclick="dlvPull(true)"' + (dlvBusy ? ' disabled' : '') + '>' + (dlvBusy ? 'Шинэчилж байна…' : 'Шинэчлэх') + '</button></div>' +
      (dlvErr ? '<p style="color:#B91C1C;margin:8px 0">' + esc(dlvErr) + '</p>' : '') + (dlvAll ? ebBoard(dlvAll, dlvSyncAt) : '<p class="muted" style="margin-top:8px">' + (dlvBusy ? 'Буухиагаас татаж байна…' : 'Шинэчлэх дарна уу.') + '</p>') + '</div>';
  var ids = {}; dups.concat(other, fresh, retry).forEach(function (o) { ids[o.id] = 1; });
  window.__dlvP = { html: ebGoneHtml(dlvGone, 'card') + retryHtml + dupHtml + otherHtml + freshHtml, ids: ids };   // «Захиалга → Илгээх» табд
  var inOrd = typeof shellView !== 'undefined' && shellView !== 'dlv';   // хуучин «Хүргэлт» цэс байхгүй — илгээх хэсэг зөвхөн захиалгын хуудсанд (хаяг засах талбарын ID давхардахгүй)
  w.innerHTML = inOrd ? '' : ebGoneHtml(dlvGone, 'card') + retryHtml + dupHtml + otherHtml + goingHtml + freshHtml + boardHtml;
  if (inOrd && !window.__inDlv && typeof renderOrders === 'function') renderOrders();
}
// Буухиа буцаасан/цуцалсан барааг гарт авмагц: захиалга «Буцаасан» болж, борлуулалт буцаагдан бараа үлдэгдэлд нэмэгдэнэ (ordBook receive)
window.ebRecv = function (id) {
  var o = orders.filter(function (x) { return x.id === id; })[0];
  if (!o) { toast('Захиалга олдсонгүй — «Шинэчлэх» дарна уу'); return; }
  if (!/^yes:/.test(o.saleDone || '')) { toast(o.saleDone === 'returned' ? 'Аль хэдийн хүлээн авсан' : 'Энэ захиалга үлдэгдлээс хасагдаагүй'); return; }
  ptConfirm('Захиалга ' + o.phone + '-ийн бараа буцаж ирсэн үү?\n\n' + ordItemsText(o) + '\n\nЗахиалга «Буцаасан» болж, бараа үлдэгдэлд нэмэгдэнэ.', function () {
  var n = Object.assign({}, o, { status: ordDead(o) ? o.status : 'Буцаасан', receive: true });
  ordBook(n, o);
  saveOrder(n, function (saved) {
    (dlvAll || []).forEach(function (x) { if (x.id === id) { x.sd = saved.saleDone; x.our = saved.status; } });
    toast('Хүлээн авлаа — бараа үлдэгдэлд нэмэгдлээ'); if (typeof loadStock === 'function') loadStock(); renderDlv();
  });
});
};
// Буухиа зөвхөн «Бүртгэгдсэн» (жолооч аваагүй) хүргэлтийг устгана — манай захиалга «Буухиад өгсөн» хэвээр, кодгүй болж дахин илгээж болно
window.ebDel = function (code) {
  if (dlvBusy) return; ptConfirm('Буухиагаас ' + code + ' хүргэлтийг устгах уу?', function () {
  dlvBusy = true; renderDlv();
  ordPost({ type: 'eb_del', code: code }, function (err) {
    dlvBusy = false;
    if (err) { alert('Устгаж чадсангүй: ' + err); renderDlv(); return; }
    toast('Буухиагаас устгагдлаа'); loadOrders(); dlvPull();
  });
});
};
// Буухиагийн сайтаас устгасан хүргэлт — кодыг арилгаж «Буухиад дахин илгээх» жагсаалтад оруулна
window.ebUnlink = function (id) {
  var x = dlvGone.filter(function (g) { return g.id === id; })[0];
  if (!x || dlvBusy) return; ebUnlinkAsk(x, function () {
  dlvBusy = true; renderDlv();
  ordPost({ type: 'eb_unlink', id: id, what: x.phone + ' · ' + x.code + ' · буухиа дээр устгагдсан' }, function (err) {
    dlvBusy = false;
    if (err) { alert(ebUnlinkErr(err)); renderDlv(); return; }
    dlvGone = dlvGone.filter(function (g) { return g.id !== id; });
    toast('Дахин илгээх жагсаалтад орлоо'); loadOrders(); dlvPull();
  });
});
};
// Буухиад өгөхгүй захиалга — өөрсдөө / бусад хүргэлтээр гаргана (борлуулалт бичигдэнэ, буухиагийн хөлс бичигдэхгүй)
function dlvOther(given) {
  var ids = given || Object.keys(dlvSel).filter(function (k) { return dlvSel[k]; });
  if (!ids.length || dlvBusy) return; ptConfirm(ids.length + ' захиалгыг бусад хүргэлтээр (буухиагүй) гаргах уу?\nБорлуулалт бичигдэнэ.', function () {
  dlvBusy = true; renderDlv();
  ordPost({ type: 'eb_other', ids: ids }, function (err, d) {
    dlvBusy = false;
    if (err) { alert('Хадгалж чадсангүй: ' + err); renderDlv(); return; }
    dlvSel = {};
    if (d.skipped.length) alert('Үлдэгдэл хүрэлцэхгүй тул «Шинэ» хэвээр ' + d.skipped.length + ':\n' + d.skipped.map(function (x) { return (x.phone || '') + ': ' + x.why; }).join('\n'));
    toast(d.shipped.length + ' захиалга бусад хүргэлтээр гарлаа'); loadOrders(); if (typeof syncToday === 'function') syncToday(); setTimeout(renderDlv, 3000);
  });
});
}
function dlvAddrSave(id) {
  var o = orders.filter(function (x) { return x.id === id; })[0]; if (!o) return;
  var n = Object.assign({}, o, { city: $('aeCity').value, district: $('aeDist').value.trim(), khoroo: khorooNum($('aeKh').value), address: addrClean($('aeAddr').value) });
  if (!n.city) { toast('Хот / аймаг сонгоно уу'); return; }
  dlvAddrEd = ''; saveOrder(n, function () { toast('Хаяг хадгалагдлаа'); renderDlv(); });
}
// Хүргэлтийн самбарын «Бусад хүргэлтээр гарсан» таб — бусад хүргэлтээр гарсан захиалгууд
window.ebOtherSrc = function () { return orders.filter(function (o) { return o.ebCode === 'бусад' && o.status !== 'Шинэ'; }); };
function ordStName(o) { return ordEbCancel(o) ? 'Буцаасан, цуцалсан' : o.ebCode === 'бусад' && o.status === 'Буухиад өгсөн' ? 'Бусад хүргэлтэд' : o.status === 'Шинэ' ? 'Илгээх' : o.status === 'Буухиад өгсөн' ? 'Хүргэлтэд' : o.status; }   // таб (Илгээх · Хүргэлтэд · Хүргэгдсэн)-тэй ижил нэр
function fresh_all(on) { orders.filter(function (o) { return o.status === 'Шинэ' && !o.pending; }).forEach(function (o) { dlvSel[o.id] = on && addrFinal(o).ok; }); renderDlv(); }
function dlvSend(mode, given, noAmt) {
  var ids = given || mode === 'retry' ? orders.filter(function (o) { return o.status === 'Буухиад өгсөн' && !o.ebCode; }).map(function (o) { return o.id; })
    : Object.keys(dlvSel).filter(function (k) { return dlvSel[k]; });
  if (!ids.length || dlvBusy) return;
  var L = orders.filter(function (o) { return ids.indexOf(o.id) >= 0; }), bad = L.filter(function (o) { return !addrFinal(o).ok; });
  if (bad.length) { alert('Хаяг дутуу ' + bad.length + ' захиалга:\n' + bad.map(function (o) { return o.phone + ': ' + addrFinal(o).why; }).join('\n') + '\n\n«Засах» дарж хот/аймаг, дүүрэг/сумыг бөглөнө үү.'); return; }
  var addr = {}; L.forEach(function (o) { var f = addrFinal(o); addr[o.id] = { city: f.city, district: f.district, khoroo: f.khoroo, address: f.address }; });   // хаягаас таньсныг серверт хадгална
  // Буухиа дээр аль хэдийн байж магадгүй: ижил утас, сүүлийн 24 цагт үүссэн, манай өөр захиалгатай холбогдоогүй хүргэлт
  var lim = new Date(Date.now() - 864e5), ph = function (p) { return String(p || '').replace(/\D/g, '').slice(-8); };
  var dup = L.map(function (o) {
    var x = (dlvAll || []).filter(function (x) { return ph(x.phone) === ph(o.phone) && (!x.id || x.id === o.id) && x.st !== 11 && x.st !== 12 && new Date(String(x.created || '').replace(/\//g, '-').replace(' ', 'T')) >= lim; })[0];
    return x ? o.phone + ' (' + x.code + ')' : '';
  }).filter(Boolean);
  var __ptK = function () {
  var cod = L.reduce(function (a, o) { return a + dlvCod(o); }, 0), lst = L.map(function (o) { return o.phone + ' → ' + addrText(addrFinal(o)); }).join('\n');
  if (noAmt === undefined) {
    if (cod > 0) { ebAmtAsk(ids.length, cod, lst, function (na) { dlvGo(ids, addr, na); }); return; }
    ptConfirm(ids.length + ' захиалгыг буухиа руу илгээх үү?\nБуухиа авах нийт: ' + fmt(cod) + '\n\n' + lst, function () { dlvGo(ids, addr, !!noAmt); }, { danger: false, ok: 'Илгээх' }); return;   // U-22
  }
  dlvGo(ids, addr, !!noAmt);
}; if (dup.length) ptConfirm('Энэ захиалга Буухиа дээр аль хэдийн байж магадгүй:\n' + dup.join('\n') + '\n\nДахин илгээх үү? (Үгүй бол «Шинэчлэх» дарахад автоматаар холбогдоно)', __ptK); else __ptK();
}
function dlvGo(ids, addr, noAmt) {
  dlvBusy = true; renderDlv(); toast('Буухиа руу илгээж байна…');
  ordPost({ type: 'eb_send', ids: ids, addr: addr, noAmt: !!noAmt }, function (err, d) {
    dlvBusy = false;
    if (err) { alert(err === 'eb_off' ? 'Буухиа API тохируулаагүй байна (удирдлага → Санхүү → «API холболт»).' : 'Илгээж чадсангүй: ' + err); loadOrders(); renderDlv(); return; }
    dlvSel = {};
    var msg = d.sent.length + ' хүргэлт буухиад үүслээ.' + ebFailMsg(d.failed) +   // 2026-12-03: «Шинэ»-д буцсан / кодгүй
      (d.skipped.length ? '\n\nҮлдэгдэл хүрэлцэхгүй тул «Шинэ» хэвээр ' + d.skipped.length + ':\n' + d.skipped.map(function (x) { return (x.phone || '') + ': ' + x.why; }).join('\n') : '');
    alert(msg); loadOrders(); if (typeof syncToday === 'function') syncToday(); dlvPulled = 0; setTimeout(renderDlv, 3500);
  });
}
function dlvPull(fresh) {
  if (dlvBusy) return; dlvBusy = true; renderDlv();
  ordPost({ type: 'eb_sync', fresh: !!fresh }, function (err, d) {
    dlvBusy = false;
    if (err) { dlvErr = err === 'eb_off' ? 'Буухиа API тохируулаагүй байна (удирдлага → Санхүү → «API холболт»).' : 'Татаж чадсангүй: ' + err; renderDlv(); return; }
    dlvErr = ''; dlvAll = d.list || []; dlvGone = d.gone || []; dlvSync = {}; dlvAll.forEach(function (x) { if (x.id) dlvSync[x.id] = x; }); dlvSyncAt = new Date().toTimeString().slice(0, 5); dlvPulled = Date.now(); save('nb_eb_' + BIZ_KEY, { list: dlvAll, at: dlvSyncAt });
    if (d.delivered) { toast(d.delivered + ' захиалга «Хүргэгдсэн» боллоо'); loadOrders(); if (typeof syncToday === 'function') syncToday(); }
    renderDlv(); ordHomeRedraw();
    dlvMarkPaid(function () { renderDlv(); ordHomeRedraw(); });
  });
}
var ordPastAt = 0;
function ordAfterPast() { ordRPc = null; if (typeof shellView !== 'undefined' && shellView === 'orders') renderOrders(); ordHomeRedraw(); }   // staff.js syncPast-ийн дараа
function ordHomeRedraw() { if (typeof shellView !== 'undefined' && shellView === 'home' && typeof renderHome === 'function') renderHome(); }   // нүүрний «Мөнгө нь ороогүй захиалга» карт
// Үнийн дүнтэй илгээсэн хүргэлт ХҮРГЭГДСЭН (10) бөгөөд буухиа мөнгө авсан бол (Авсан мөнгө > 0) манай захиалгад ажилтны «Төлбөр орсон» тэмдэглэгээ болно
// (зөвхөн тэмдэглэл — санхүүд буухиатай тооцоо нийлэхэд бичигдэнэ)
function dlvMarkPaid(after) {
  var got = {}; (dlvAll || []).forEach(function (x) { if (x.id && x.st === 10 && x.price > 0 && x.got > 0) got[x.id] = 1; });   // хүргэгдээгүй бол буухиагийн «авсан мөнгө» төлбөр биш
  var pick = function () { return orders.filter(function (o) { return got[o.id] && o.paid !== 'Орсон' && !o.confirmed && !o.pending && !ordDead(o); }); };
  if (!pick().length) { after && after(); return; }
  // Сервер Буухиагаас шинэчлэхдээ захиалгыг «Хүргэгдсэн» болгосон байж болно. ХУУЧИН хуулбараар (төлөв «Шинэ»/«Буухиад өгсөн») бүтнээр хадгалбал төлөв буцаж ухардаг байсан (2026-12-02: 91816867, 99156805),
  // тиймээс серверээс ШИНЭ хуулбар татаад л тэмдэглэнэ; татаж чадаагүй бол дараагийн шинэчлэлд (давхар бичигдэхгүй).
  ordPost({ type: 'orders' }, function (err, d) {
    if (!err && d && d.orders) { orders = d.orders; save(LS_ORD, orders); pick().forEach(function (o) { quickOrd2(o.id, 'paid', 'Орсон'); }); }
    after && after();
  });
}

// Захиалгын маягтын «Хот / аймаг» — сонголт (анхдагч хоосон)
(function () { var c = document.getElementById('orCity'); if (c && c.tagName === 'INPUT') c.outerHTML = citySelect('orCity', ''); distListEnsure(); })();
