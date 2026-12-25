// ── КАЛЕНДАРЬ, САНУУЛГА ──
// Өөрийн сануулга (зээл төлөх, өглөг, авлага, түрээс…) + татварын хугацаа + гэрээ дуусах өдрийг нэг календарьт.
// Утсандаа дуугаргах бол сануулга бүрийн «Google Календарьт нэмэх» — Google Calendar-ын мэдэгдлээр сэрүүлэг өгнө.

var reminders = [];
var calMonth = todayStr().slice(0, 7);
var REM_KINDS = ['Зээл төлөх', 'Өглөг төлөх', 'Авлага авах', 'Татвар, НДШ төлөх', 'Түрээс төлөх', 'Цалин олгох', 'Бусад'];

function calEvents() {
  var ev = [];
  reminders.forEach(function (r) { if (r.status !== 'Цуцалсан' && r.kind !== 'Тайлан илгээсэн') ev.push({ date: r.date, kind: 'rem', done: r.status === 'Хийгдсэн', r: r, text: r.title + (r.amount ? ' · ' + fmt(r.amount) : '') }); });
  var only = state.biz && BUSINESSES[state.biz] && !BUSINESSES[state.biz].finOnly ? entOf(state.biz) : '';   // компанийн дотор — зөвхөн тэр хуулийн этгээдийн татвар
  if (isOwner()) Object.keys(ENTITIES).filter(function (k) { return !only || k === only; }).forEach(function (k) { taxDeadlines(k).forEach(function (x) { ev.push({ date: x.date, kind: 'tax', text: x.name + ' (' + ENTITIES[k].name + ')', k: k, go: x.go, key: x.key }); }); });
  (typeof tasks !== 'undefined' ? tasks : []).forEach(function (t) { if (t.due && t.status === 'Шинэ') ev.push({ date: t.due, kind: 'task', text: 'Даалгавар: ' + t.title + ' (' + t.staffName + ')' }); });
  staff.forEach(function (s) { if (s.status === 'Тийм' && s.contractEnd) ev.push({ date: s.contractEnd, kind: 'contract', text: 'Гэрээ дуусна: ' + s.name, id: s.id }); });
  loanEvents().forEach(function (e) { ev.push(e); });
  return ev;
}
// Зээлийн хуваарийн төлөлтүүд (бүх компани) — төлөгдсөн нь «хийгдсэн», төлөгдөөгүй өнгөрсөн нь хоцорсон
function loanEvents() {
  var EJ = {}, ev = [];
  (window.loans || []).filter(function (L) { return L.status === 'Идэвхтэй' && (L.schedule || []).length; }).forEach(function (L) {
    var E = EJ[L.biz] || (EJ[L.biz] = buildJournal(L.biz, R())), sc = loanSched(L, E), taken = L.kind === 'Авсан';
    sc.rows.forEach(function (r) {
      ev.push({ date: r.d, kind: 'loan', done: r.st === 'paid', loan: L, amt: r.st === 'paid' ? r.t : r.left,
                text: (taken ? 'Зээл төлөх · ' : 'Зээлийн төлбөр авах · ') + L.partner + ' · ' + fmt(r.st === 'paid' ? r.t : r.left) + (r.st === 'part' ? ' (үлдсэн)' : '') });
    });
  });
  return ev;
}
function loanAlerts() {   // хоцорсон эсвэл 3 хоногийн дотор төлөх зээл
  var t = todayStr(), lim = todayStr(new Date(Date.now() + 3 * 864e5));
  return loanEvents().filter(function (e) { return !e.done && e.date <= lim; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }).map(function (e) {
    var late = e.date < t;
    return '<div class="alert' + (late || e.date === t ? ' bad' : '') + '"><div><b>' + esc(e.text) + '</b> — ' + e.date + (late ? ' (хоцорсон)' : e.date === t ? ' (өнөөдөр)' : '') +
      ' · ' + esc(BUSINESSES[e.loan.biz].name) + '</div><div class="pg-act"><button class="b-btn primary" onclick="state.view=\'company\';state.biz=\'' + e.loan.biz + '\';state.module=\'finance\';setSub(\'loans\')">Зээл</button></div></div>';
  }).join('');
}
function remAlerts() {   // хугацаа хэтэрсэн эсвэл 3 хоногийн дотор болох сануулга (+ зээлийн хуваарь)
  var t = todayStr(), lim = todayStr(new Date(Date.now() + 3 * 864e5));
  return loanAlerts() + reminders.filter(function (r) { return r.status === 'Хүлээгдэж' && r.date <= lim; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }).map(function (r) {
    var late = r.date < t;
    return '<div class="alert' + (late || r.date === t ? ' bad' : '') + '"><div><b>' + esc(r.title) + '</b>' + (r.amount ? ' · ' + fmt(r.amount) : '') + (r.partner ? ' · ' + esc(r.partner) : '') +
      ' — ' + r.date + (late ? ' (хугацаа хэтэрсэн)' : r.date === t ? ' (өнөөдөр)' : '') + '</div><div class="pg-act"><button class="b-btn primary" onclick="remDone(\'' + r.id + '\')">Хийгдсэн</button>' +
      '<button class="b-btn" onclick="openCal()">Календарь</button></div></div>';
  }).join('');
}
function openCal(month) { state.view = 'cal'; if (month) calMonth = month; render(); window.scrollTo(0, 0); }
function calShift(n) { var d = new Date(calMonth + '-01T00:00:00'); d.setMonth(d.getMonth() + n); calMonth = todayStr(d).slice(0, 7); render(); }
function calView() {
  var ev = calEvents(), first = new Date(calMonth + '-01T00:00:00'), t = todayStr();
  var startDow = (first.getDay() + 6) % 7, days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  var MN = ['1-р сар', '2-р сар', '3-р сар', '4-р сар', '5-р сар', '6-р сар', '7-р сар', '8-р сар', '9-р сар', '10-р сар', '11-р сар', '12-р сар'];
  var cells = '';
  for (var i = 0; i < startDow; i++) cells += '<div class="cal-d empty"></div>';
  for (var d = 1; d <= days; d++) {
    var ds = calMonth + '-' + ('0' + d).slice(-2), list = ev.filter(function (e) { return e.date === ds; });
    cells += '<div class="cal-d' + (ds === t ? ' today' : '') + '" onclick="openRem(\'' + ds + '\')"><span class="n">' + d + '</span>' + list.slice(0, 3).map(function (e) {
      return '<i class="ev ' + e.kind + (e.done ? ' done' : '') + '" title="' + esc(e.text) + '">' + esc(e.text) + '</i>'; }).join('') + (list.length > 3 ? '<i class="ev more">+' + (list.length - 3) + '</i>' : '') + '</div>';
  }
  var up = ev.filter(function (e) { return e.date >= todayStr(new Date(Date.now() - 7 * 864e5)) && e.date <= todayStr(new Date(Date.now() + 45 * 864e5)) && !e.done; })
    .sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  return pageHead('Календарь', '<button class="b-btn primary" onclick="openRem()">+ Сануулга</button>') +
    '<p class="hint">Зээл төлөх, нийлүүлэгчид төлөх, авлага авах өдрөө тэмдэглэ. Хугацаа нь 3 хоногийн дотор болох сануулга «Миний компаниуд» болон Хянах самбарын дээд талд гарна. ' +
    'Утсандаа дуудлага/мэдэгдэл авах бол «Google Календарь» товчоор нэмээрэй.</p>' +
    '<div class="card"><div class="bar-row"><button class="b-btn" onclick="calShift(-1)">‹</button><h2 style="margin:0">' + first.getFullYear() + ' оны ' + MN[first.getMonth()] + '</h2><button class="b-btn" onclick="calShift(1)">›</button></div>' +
    '<div class="cal-g">' + ['Да', 'Мя', 'Лх', 'Пү', 'Ба', 'Бя', 'Ня'].map(function (w) { return '<div class="cal-h">' + w + '</div>'; }).join('') + cells + '</div>' +
    '<div class="cal-legend"><i class="ev rem">Миний сануулга</i><i class="ev loan">Зээлийн төлөлт</i><i class="ev tax">Татвар, тайлан</i><i class="ev contract">Гэрээ дуусах</i><i class="ev task">Ажилчдын даалгавар</i></div></div>' +
    '<div class="card rep"><div class="rep-cap"><b>Ойрын 45 хоног</b></div><div class="scroll"><table class="rep-t"><tr><th>Огноо</th><th>Юу</th><th class="n">Дүн</th><th></th></tr>' +
    (up.length ? up.map(function (e) {
      var r = e.r, late = e.date < todayStr();
      var acts = e.kind === 'rem' ? '<button class="mini" onclick="editRem(\'' + r.id + '\')">Засах</button> <button class="mini" style="color:var(--green)" onclick="remDone(\'' + r.id + '\')">Хийгдсэн</button> <a class="mini" target="_blank" rel="noopener" href="' + gcalLink(r) + '">Google Календарь</a> <button class="mini" onclick="remCancel(\'' + r.id + '\')">Устгах</button>'
        : e.kind === 'loan' ? '<button class="mini" style="color:var(--accent)" onclick="state.view=\'company\';state.biz=\'' + e.loan.biz + '\';state.module=\'finance\';setSub(\'loans\')">Зээл</button>'
        : e.kind === 'task' ? '<button class="mini" onclick="go(\'staff\')">Ажилчид</button>' : e.kind === 'tax' ? '<button class="mini" style="color:var(--accent)" onclick="openTax(\'' + e.k + '\',\'' + e.go + '\')">Бэлтгэх</button> <button class="mini" style="color:var(--green)" onclick="markTaxSent(\'' + e.k + '\',' + esc(JSON.stringify(e.key)) + ',\'' + e.date + '\')">Илгээсэн</button>' : '<button class="mini" onclick="openContract(\'' + e.id + '\')">Гэрээ</button>';
      return '<tr' + (late ? ' class="b"' : '') + '><td>' + e.date + (late ? ' <span class="tag r">хэтэрсэн</span>' : '') + '</td><td><i class="dot-k ' + e.kind + '"></i>' + esc(e.kind === 'rem' ? r.kind + ': ' + r.title : e.text) +
        (r && r.partner ? ' · ' + esc(r.partner) : '') + (r && r.repeat === 'Сар бүр' ? ' <span class="tag b">сар бүр</span>' : '') + '</td><td class="n">' + (r && r.amount ? fmt(r.amount) : '') + '</td><td class="n">' + acts + '</td></tr>';
    }).join('') : '<tr><td colspan="4" class="muted">Ойрын хугацаанд юу ч алга</td></tr>') + '</table></div></div>';
}
function gcalLink(r) {
  var d = r.date.replace(/-/g, ''), n = new Date(r.date + 'T00:00:00'); n.setDate(n.getDate() + 1);
  var p = { action: 'TEMPLATE', text: r.title + (r.amount ? ' — ' + fmt(r.amount) : ''), dates: d + '/' + todayStr(n).replace(/-/g, ''),
            details: [r.kind, r.partner, r.note, 'NOMAAD удирдлагын самбар'].filter(Boolean).join('\n') };
  if (r.repeat === 'Сар бүр') p.recur = 'RRULE:FREQ=MONTHLY';
  return 'https://calendar.google.com/calendar/render?' + Object.keys(p).map(function (k) { return k + '=' + encodeURIComponent(p[k]); }).join('&');
}
var remEditId = '';
function editRem(id) { var r = reminders.filter(function (x) { return x.id === id; })[0]; if (!r) return; openRem(r.date, { kind: r.kind, title: r.title, amount: r.amount, partner: r.partner, biz: r.co, repeat: r.repeat, note: r.note }); remEditId = id; }
function openRem(date, preset) {
  preset = preset || {}; remEditId = '';
  $('rmDate').value = date || todayStr(new Date(Date.now() + 864e5));
  $('rmKind').innerHTML = REM_KINDS.map(function (k) { return '<option' + (preset.kind === k ? ' selected' : '') + '>' + k + '</option>'; }).join('');
  $('rmTitle').value = preset.title || ''; $('rmAmount').value = preset.amount || ''; $('rmPartner').value = preset.partner || ''; $('rmNote').value = '';
  $('rmRepeat').value = preset.repeat || 'Нэг удаа'; if (preset.note) $('rmNote').value = preset.note;
  $('rmCo').innerHTML = ALL_KEYS.map(function (k) { return '<option value="' + k + '"' + (k === (preset.biz || state.biz) ? ' selected' : '') + '>' + esc(BUSINESSES[k].name) + '</option>'; }).join('');
  $('rmPartners').innerHTML = partners.map(function (p) { return '<option value="' + esc(p.name) + '">'; }).join('');
  openSheet('remSheet');
}
function saveRem() {
  var r = { date: $('rmDate').value, kind: $('rmKind').value, title: $('rmTitle').value.trim() || $('rmKind').value, amount: Number($('rmAmount').value) || 0,
            partner: $('rmPartner').value.trim(), co: $('rmCo').value, repeat: $('rmRepeat').value, note: $('rmNote').value.trim() };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.date)) { toast('Огноо сонгоно уу'); return; }
  var done = function () { closeSheet('remSheet'); toast('Сануулга нэмэгдлээ'); ptConfirm('Утсандаа мэдэгдэл авахын тулд Google Календарьт нэмэх үү?', function () { window.open(gcalLink(r), '_blank'); }, { danger: false, ok: 'Нэмэх' }); };
  if (remEditId) {
    var id = remEditId; remEditId = '';
    if (!API_URL) { reminders = reminders.map(function (x) { return x.id === id ? Object.assign(x, r) : x; }); save('nb_demo_rem', reminders); closeSheet('remSheet'); render(); return; }
    post({ type: 'admin_reminder', updateId: id, reminder: r }, function (err) { if (err) { toast('Алдаа: ' + err); return; } closeSheet('remSheet'); toast('Засагдлаа'); refresh(); });
    return;
  }
  if (!API_URL) { r.id = 'R' + Date.now(); r.status = 'Хүлээгдэж'; reminders.push(r); save('nb_demo_rem', reminders); render(); done(); return; }
  post({ type: 'admin_reminder', reminder: r }, function (err) { if (err) { toast('Алдаа: ' + err); return; } refresh(); done(); });
}
function remDone(id) {
  var r = reminders.filter(function (x) { return x.id === id; })[0]; if (!r) return;
  ptConfirm('«' + r.title + '» хийгдсэн гэж тэмдэглэх үү?' + (r.repeat === 'Сар бүр' ? '\nДараа сарын сануулга автоматаар үүснэ.' : '') +
    (/төлөх|олгох/.test(r.kind) ? '\n\nТөлбөрөө «Санхүү → Кассын баримт»-аар бүртгэхээ мартуузай.' : ''), function () {
  if (!API_URL) {
    r.status = 'Хийгдсэн';
    if (r.repeat === 'Сар бүр') { var d = new Date(r.date + 'T00:00:00'); d.setMonth(d.getMonth() + 1); reminders.push(Object.assign({}, r, { id: 'R' + Date.now(), date: todayStr(d), status: 'Хүлээгдэж' })); }
    save('nb_demo_rem', reminders); render(); return;
  }
  post({ type: 'admin_reminder', doneId: id }, function (err) { if (err) { toast('Алдаа: ' + err); return; } toast('Тэмдэглэгдлээ'); refresh(); });
});
}
function remCancel(id) {
  ptConfirm('Энэ сануулгыг устгах уу?', function () {
  if (!API_URL) { reminders = reminders.filter(function (x) { return x.id !== id; }); save('nb_demo_rem', reminders); render(); return; }
  post({ type: 'admin_reminder', cancelId: id }, function (err) { if (err) { toast('Алдаа: ' + err); return; } refresh(); });
});
}

// ── Cozy захиалгын тойм (удирдлага) ──
// Хоёр тусдаа төлөв (өнгө зөвхөн утгаар): захиалга — Шинэ саарал, Хүргэлтэд цэнхэр, Хүргэгдсэн ногоон, Цуцалсан саарал, Буцаасан улаан;
// төлбөр — Төлөөгүй шар, Төлсөн (удирдлага баталгаажуулсан) ногоон, Буцаан олгосон улаан. Ажилтны «орсон» тэмдэглэл нь баталгаажтал шар.
function stTag(txt, cls) { return { __html: '<span class="st ' + cls + '">' + esc(txt) + '</span>', toString: function () { return txt; } }; }
function ordStTag(o) {
  if (ordEbCancel(o)) { var k = ordEbCancel(o); return stTag('Цуцалсан, буцаасан' + (k.why ? ' · ' + k.why : '') + (/^yes:/.test(o.saleDone || '') ? ' · бараа буухиад' : ''), 'r'); }
  var s = o.status, L = { 'Шинэ': ['Шинэ', 'n'], 'Буухиад өгсөн': [o.ebCode === 'бусад' ? 'Бусад хүргэлтэд' : 'Буухиад өгсөн', o.ebCode === 'бусад' ? 'y' : 'b'], 'Хүргэгдсэн': ['Хүргэгдсэн', 'g'], 'Цуцалсан': ['Цуцалсан', 'r'], 'Буцаасан': ['Буцаасан', 'r'] }[s] || [s || '—', 'n'];
  return stTag(L[0], L[1]);
}
function payStTag(o) {
  if (o.saleDone === 'returned' && o.confirmed) return stTag('Буцаан олгосон', 'r');
  if (o.confirmed && /буухиа хураасан/.test(o.confirmed)) return stTag('Буухиа хураасан', 'b');   // мөнгө буухиа дээр — шилжүүлэхэд хаагдана
  if (o.confirmed) return ordDue(o) > 0.5 ? stTag('Хэсэгчлэн төлсөн · үлдэгдэл ' + fmt(ordDue(o)), 'y') : stTag('Төлсөн', 'g');
  if (!ordDead(o) && typeof mgRP === 'function' && mgRP(o.id) === 'StorePay') { var spj = mgJMap()[o.id] || {}; return spj.sp && spj.sp.left > 0.5 ? stTag('StorePay · ' + fmt(spj.sp.left) + ' ирээгүй', 'sp') : stTag('Төлсөн · StorePay', 'g'); }   // 2026-11-28: StorePay ягаан («Төлөөгүй» биш)
  if (ordEbDone(o)) return stTag('Төлсөн · буухиа тооцоо', 'g');
  if (ordDead(o)) return stTag('—', 'n');
  return stTag(o.paid === 'Орсон' ? 'Төлөөгүй · ажилтан «орсон»' : 'Төлөөгүй', 'y');
}
// Захиалгын авлага: илгээгдсэн (Шинэ биш), цуцлаагүй, төлбөр нь баталгаажаагүй захиалгын дүн
function ordOpenAmt(list) { return list.filter(function (o) { return o.status !== 'Шинэ' && !o.confirmed && !ordDead(o) && !ordEbDone(o); }).reduce(function (a, o) { return a + (Number(o.amount) || 0); }, 0); }
// Ижил утас + ижил бараа 48 цагийн дотор өөр захиалга байвал давхар байж болзошгүй (⚠)
function dupOf(o) {
  if (ordDead(o)) return null;
  var ph = function (p) { return String(p || '').replace(/\D/g, '').slice(-8); }, t0 = new Date(o.date + 'T' + (o.time || '00:00')).getTime(), it = admOrdItems(o);
  return (window.adminOrders || []).filter(function (x) { return x.id !== o.id && x.biz === o.biz && !ordDead(x) && ph(x.phone) === ph(o.phone) && admOrdItems(x) === it && Math.abs(new Date(x.date + 'T' + (x.time || '00:00')).getTime() - t0) <= 48 * 3600e3; })[0] || null;
}
function repOrders(biz) {
  var all = (window.adminOrders || []).filter(function (o) { return o.biz === biz; }).sort(function (a, b) { return (b.date + b.time) < (a.date + a.time) ? -1 : 1; });
  var q = nz(state.oq || '').trim(), qd = q.replace(/\D/g, '');
  var list = q ? all.filter(function (o) {   // хайж байхад бүх төлөвөөс (цуцалсан, буцаасан ч)
    var t = nz([o.phone, o.phone2, o.customer, o.address, o.district, o.ebCode, o.id, o.status, typeof o.items === 'string' ? o.items : JSON.stringify(o.items || '')].join(' '));
    return q.split(/\s+/).every(function (w) { return t.indexOf(w) >= 0; }) || (qd.length >= 4 && qd.length === q.replace(/[\s-]/g, '').length && t.replace(/[\s-]/g, '').indexOf(qd) >= 0);
  }) : all.filter(ordFilt(state.ordF || 'wait'));
  var items = function (o) { try { var arr = typeof o.items === 'string' ? JSON.parse(o.items || '[]') : (o.items || []); return arr.filter(function (i) { return arr.length < 2 || (i.name !== FEE_ITEM && i.name !== DISC_ITEM); }).map(function (i) { return i.name + (i.qty > 1 ? ' x' + i.qty : ''); }).join(', '); } catch (e) { return String(o.items); } };
  var billed = {}; (window.records || []).forEach(function (x) { if (x.type === 'sale' && x.bill) billed[x.bill] = 1; });
  var cand = ordBankCands(biz);   // захиалга бүрт таарах банкны хуулгын гүйлгээ
  var rows = list.map(function (o) {
    var bc = cand[o.id], bk = o.confirmed ? '' : bc ? 'таарсан · ' + bc.l.date.slice(5, 10) + ' ' + fmt(bc.l.credit) + (bc.sure ? '' : ' (шалгах)') : 'хуулгад алга';
    var act = ordDead(o) ? '' : o.confirmed
      ? '<button class="mini" onclick="undoPayOrder(\'' + o.id + '\')">Буцаах</button>'
      : '<button class="mini" style="color:var(--green)" onclick="openPayOrder(\'' + o.id + '\')">Баталгаажуулах</button>' + (bc ? ' <button class="mini" title="Банкны хуулгын таарсан гүйлгээгээр шууд" onclick="ordBankMatch(\'' + o.id + '\')">Хуулгаар</button>' : '');
    if (billed[o.id]) act = '<button class="mini" onclick="openBillAdm(\'' + o.id + '\')">Баримт</button>' + act;
    if (ordDead(o) && /^yes:/.test(o.saleDone || '')) act += ' <button class="mini dd-btn" title="Бусад үйлдэл" aria-haspopup="menu" onclick="ddMenu(this,[[\'Бараа буцаж ирсэн\',\'ordRecvOpen(&quot;' + o.id + '&quot;)\']])">⋯</button>';
    act += ' <button class="mini" title="Асуудал, анхаарах зүйл бичих" onclick="admOrdNote(\'' + o.id + '\')">📝 Тайлбар</button>';
    if (!ordDead(o)) act += ' <button class="mini dd-btn" title="Бусад үйлдэл" aria-haspopup="menu" onclick="ddMenu(this,[[\'Засах\',\'ordEditOpen(&quot;' + o.id + '&quot;)\'],[\'Цуцлах\',\'ordCancelOpen(&quot;' + o.id + '&quot;)\']])">⋯</button>';
    var ebx = typeof ebOfOrder === 'function' ? ebOfOrder(o) : null, ebw = ebx && ebMismatch(o, ebx);   // буухиагийн төлөв манайхтай зөрвөл ⚠
    var mg = mgAdm(o, ebx); if (mg && !ordDead(o) && /^yes:/.test(o.saleDone || '')) act += ' <button class="mini" style="color:var(--red,#DC2626)" title="Хэрэглэгч буцаасан — борлуулалт буцна" onclick="ordReturnOpen(\'' + o.id + '\')">Буцаалт</button>';   // «Мөнгө ороогүй»-гээс шууд буцаалт (2026-12-18)
    var pt = payStTag(o), pay = mg ? { __html: pt.__html + mgTag(mg), toString: function () { return pt + ' · ' + mgTxt(mg) + (mg.ask ? ' · ' + MG_ASK : ''); } } : pt;   // 2026-11-28: мөнгө ороогүй — улаан
    return { _cls: o.status === 'Цуцалсан' ? 'ord-canc' : '', date: o.date + ' ' + o.time, phone: o.phone, customer: (dupOf(o) || ebw ? '⚠ ' : '') + (o.customer ? o.customer + ' (' + o.phone + ')' : o.phone) + (ebw ? ' · Буухиа: ' + ebw : '') + (ordUserNote(o) ? ' · 📝 ' + ordUserNote(o) : ''), items: items(o), status: ordStTag(o), pay: pay, payType: o.payType,
             bank: bk, amount: o.amount, staff: o.staff, _act: act };
  });
  // Дүрэм: захиалга «Буухиад өгсөн» (илгээгдсэн) болмогц борлуулалт, авлага үүснэ; «Шинэ» нь авлагад ороогүй
  all = all.filter(function (o) { return o.status !== 'Цуцалсан'; });   // дүн, тоонд цуцалсан орохгүй
  var unpaid = ordOpenAmt(all), fresh = all.filter(function (o) { return o.status === 'Шинэ'; }).reduce(function (a, o) { return a + o.amount; }, 0), nBank = all.filter(function (o) { return !o.confirmed && !ordDead(o) && cand[o.id]; }).length;
  return { title: 'Захиалга', rows: rows, actions: true,
    cols: [c('date', 'Огноо'), c('customer', 'Захиалагч'), c('items', 'Бараа'), c('status', 'Захиалгын төлөв'), c('pay', 'Төлбөрийн төлөв'), c('payType', 'Төлбөрийн хэлбэр'), c('bank', 'Банкны хуулга'), m('amount', 'Дүн'), c('staff', 'Ажилтан')],
    total: { date: rows.length + ' захиалга', amount: sum(rows, 'amount') },
    note: 'Баталгаажаагүй нийт (авлага): ' + fmt(unpaid) + (fresh ? ' · илгээгдээгүй «Шинэ» ' + fmt(fresh) + ' (авлага үүсээгүй)' : '') + (nBank ? ' · банкны хуулгаас таарсан ' + nBank + ' — «Хуулгаар» дарна' : '') +
      '. Захиалга илгээгдэхэд (Буухиад өгсөн) орлого, авлага бүртгэгдэнэ. Ажилтны «Төлбөр орсон» нь шалгах тэмдэглэл. Банкны хуулгаар тулгах эсвэл «Баталгаажуулах» дарах үед авлага хаагдаж, мөнгө дансанд орно.' };
}
// ── Харилцагчид (утасны дугаараар): хэдэн удаа, хэдийг захиалсан ──
function phoneKey(p) { return String(p || '').replace(/\D/g, '').slice(-8); }
// хүргэлт, хөнгөлөлтийг барааны жагсаалтад бичихгүй (ганц мөр бол хэвээр)
function admOrdItems(o) { try { var arr = typeof o.items === 'string' ? JSON.parse(o.items || '[]') : (o.items || []); return arr.filter(function (i) { return arr.length < 2 || (i.name !== FEE_ITEM && i.name !== DISC_ITEM); }).map(function (i) { return i.name + (i.qty > 1 ? ' x' + i.qty : ''); }).join(', '); } catch (e) { return String(o.items); } }
function custGroups(biz) {
  var g = {};
  (window.adminOrders || []).filter(function (o) { return o.biz === biz && phoneKey(o.phone).length === 8; }).forEach(function (o) {
    var k = phoneKey(o.phone), x = g[k] || (g[k] = { k: k, phone: o.phone, name: '', n: 0, canc: 0, total: 0, wait: 0, first: o.date, last: '', list: [] });
    x.list.push(o);
    if (o.date < x.first) x.first = o.date;
    if (o.date >= x.last) { x.last = o.date; x.phone = o.phone; if (o.customer) x.name = o.customer; }
    if (ordDead(o)) { x.canc++; return; }
    x.n++; x.total += Number(o.amount) || 0;
    if (!o.confirmed) x.wait += Number(o.amount) || 0;
  });
  return Object.keys(g).map(function (k) { return g[k]; });
}
function repCustomers(biz) {
  var q = String(state.cq || '').toLowerCase().trim(), qd = q.replace(/\D/g, '');
  var rows = custGroups(biz).filter(function (x) { return !q || (qd && x.k.indexOf(qd) >= 0) || String(x.name).toLowerCase().indexOf(q) >= 0; })
    .sort(function (a, b) { return b.total - a.total; }).map(function (x) {
      return { phone: x.phone, name: x.name, n: x.n, canc: x.canc || '', total: x.total, avg: x.n ? Math.round(x.total / x.n) : '', wait: x.wait || '', first: x.first, last: x.last,
               _act: '<button class="mini" onclick="openCust(\'' + x.k + '\')">Захиалгууд</button>' };
    });
  return { title: 'Харилцагчид (утасны дугаараар)', rows: rows, actions: true, noRange: true,
    cols: [c('phone', 'Утас'), c('name', 'Нэр (сүүлийн)'), m('n', 'Захиалга'), m('canc', 'Цуцалсан'), m('total', 'Нийт дүн'), m('avg', 'Дундаж'), m('wait', 'Баталгаажаагүй'), c('first', 'Анх'), c('last', 'Сүүлд')],
    total: { phone: rows.length + ' харилцагч', total: sum(rows, 'total'), wait: sum(rows, 'wait') },
    note: '2 ба түүнээс олон удаа захиалсан: ' + rows.filter(function (r) { return r.n >= 2; }).length + ' харилцагч. Цуцалсан захиалга нийт дүнд орохгүй.' };
}
function openCust(k) {
  var x = custGroups(state.biz).filter(function (g) { return g.k === k; })[0]; if (!x) return;
  gOpen('<h2>' + esc(x.name || x.phone) + '</h2><p class="muted">' + esc(x.phone) + ' · ' + x.n + ' захиалга · нийт ' + fmt(x.total) + (x.canc ? ' · ' + x.canc + ' цуцалсан' : '') + '</p>' +
    '<div class="scroll" style="max-height:60vh"><table class="rep-t"><tr><th>Огноо</th><th>Бараа</th><th>Хаяг</th><th>Төлөв</th><th class="n">Дүн</th></tr>' +
    x.list.slice().sort(function (a, b) { return (b.date + b.time) < (a.date + a.time) ? -1 : 1; }).map(function (o) {
      return '<tr><td>' + esc(o.date) + '</td><td>' + esc(admOrdItems(o)) + '</td><td>' + esc(((o.district ? o.district + ', ' : '') + (o.address || '')).slice(0, 70)) + '</td>' +
        '<td>' + esc(ordStLabel(o)) + (o.confirmed ? ' · баталгаажсан' : '') + '</td><td class="n">' + fmt(o.amount) + '</td></tr>';
    }).join('') + '</table></div><button class="btn ghost" onclick="gClose()">Хаах</button>');
}
// Баталгаажаагүй захиалга бүрт таарах банкны хуулгын гүйлгээ (утас, дүн, EB-кодоор) — «Банкны хуулга» хуудасны санал болгосонтой ижил
function ordBankCands(biz) {
  var out = {};
  (typeof bankLines !== 'undefined' ? bankLines : []).forEach(function (l) {
    if (l.biz !== biz || l.status !== 'Шинэ' || !(+l.credit > 0)) return;
    var m = bankMatch(l); if (!m || m.kind !== 'order' || !m.o) return;
    var cur = out[m.o.id]; if (!cur || (m.sure && !cur.sure)) out[m.o.id] = { l: l, sure: !!m.sure };
  });
  return out;
}
function ordBankMatch(id) {
  var c = ordBankCands(state.biz)[id]; if (!c) { toast('Таарах гүйлгээ олдсонгүй'); return; }
  bankPick[c.l.id] = 'O:' + id; bankApply([c.l.id]);
}
// Захиалгын шүүлтүүр: check — ажилтан «орсон» гэсэн ч баталгаажаагүй; wait — баталгаажаагүй бүгд; conf — баталгаажсан
// Захиалгын тайлбар (удирдлага) — ажилтны «📝 Тайлбар»-тай ижил хэсэг (common.js ordNoteSet)
function admOrdNote(id) {
  var o = (window.adminOrders || []).filter(function (x) { return x.id === id; })[0]; if (!o) return;
  var t = prompt('Захиалга ' + o.phone + ' — тайлбар (асуудал, анхаарах зүйл). Хоосон бол устгана:', ordUserNote(o)); if (t === null) return;
  var nn = ordNoteSet(o, t); o.note = nn; render();
  post({ type: 'admin_order', id: id, by: ownerName, fields: { edit: { note: nn } } }, function (err) { toast(err ? 'Алдаа: ' + err : 'Тайлбар хадгалагдлаа'); if (err) refresh(); });
}
function ordFilt(f) {
  return function (o) {
    if (f === 'check') return !o.confirmed && o.paid === 'Орсон' && !ordDead(o) && !ordEbDone(o);
    if (f === 'wait') return !o.confirmed && !ordDead(o) && !ordEbDone(o);
    if (f === 'conf') return (!!o.confirmed || ordEbDone(o)) && !ordDead(o);
    if (f === 'canc') return ordDead(o);   // цуцалсан + буухиа цуцалсан/буцаасан
    if (f === 'mg') return !!mgAdm(o);   // хүргэгдсэн ч мөнгө нь ороогүй (хэрэглэгч, Буухиа, StorePay) — 2026-11-28
    return !ordDead(o);   // «Бүгд» — цуцалсан, буцаасан орохгүй
  };
}
// ═══ АСУУДАЛТАЙ ЗАХИАЛГА (эзэн 2026-11-28: «99976592 мэт асуудал маш тодорхой байх, асуудал гарах бүрт хайх хэцүү») ═══
// Нэг жагсаалт: утас · Буухиа код · жолооч · дүн · огноо · хоног · асуудал · юу хийх. ЗӨВХӨН ХАРУУЛНА — эзэн «Шийдсэн» дарвал л захиалгын 📝 тайлбарт бичигдэнэ.
// а) Буухиа хураасан ч шилжүүлээгүй / тайланд 0 · б) хэрэглэгч төлөөгүй · в) StorePay-ээс авах · г) Буухиа цуцалсан, бараа ирснийг бүртгээгүй
var MG_CAT = [['eb', 'а', 'Буухиа хураасан ч шилжүүлээгүй'], ['none', 'б', 'Хэрэглэгч төлөөгүй'], ['sp', 'в', 'StorePay-ээс авах'], ['ret', 'г', 'Буухиа цуцалсан — бараа ирснийг бүртгээгүй']];
function mgRetOf(o) {   // г) цуцалсан/буцаасан, борлуулалт хийгдсэн бараа буцаж ирснийг бүртгээгүй
  if (!ordDead(o) || !/^yes:/.test(o.saleDone || '') || ebOwnPh(o.phone)) return null;
  var k = ordEbCancel(o), d = (k && k.date) || mgDay(o.updated) || o.date;
  return { k: 'ret', amt: Math.round(Number(o.amount) || 0), days: mgDays(d), since: d, id: o.id, phone: o.phone, why: k ? (k.kind === 'буцаасан' ? 'буцаасан' : 'цуцалсан') + (k.why ? ' — ' + k.why : '') : o.status.toLowerCase() };
}
function mgProblems() {
  var rows = [], hid = [], ord = { eb: 0, none: 1, part: 1, sp: 2, ret: 3 };
  (window.adminOrders || []).forEach(function (o) {
    if (o.biz !== state.biz) return;
    var x = typeof ebOfOrder === 'function' ? ebOfOrder(o) : null, m = mgRetOf(o) || mgAdmCalc(o, x);
    if (!m) return; m.o = o; m.x = x; (mgDone(o) ? hid : rows).push(m);
  });
  rows.sort(function (a, b) { return ord[a.k] - ord[b.k] || b.days - a.days; });
  return { rows: rows, hid: hid };
}
function mgFee(m) { var f = m.x && typeof ebXFee === 'function' ? ebXFee(m.x) : typeof ebFeeOf === 'function' ? ebFeeOf(m.o.biz, m.since) : 0; f = Number(f) || 0; return f > 0 && f < m.amt ? f : 0; }
function mgProbText(m) {   // [асуудал, юу хийх, Буухиа руу мессеж]
  var o = m.o, x = m.x, a = fmt(m.amt), dr = x && x.driver ? x.driver : '';
  if (m.k === 'eb') {
    var fee = mgFee(m), claim = m.amt - fee, code = o.ebCode && o.ebCode !== 'бусад' ? o.ebCode : x ? x.code : '';
    var msg = 'Сайн байна уу. ' + (BUSINESSES[o.biz] || {}).name + ' — хүргэлт ' + (code || o.phone) + ' (хүлээн авагч ' + o.phone + ', ' + m.since + '-нд хүргэгдсэн' + (dr ? ', жолооч ' + dr : '') + '). ' +
      (m.ask ? 'Жолооч ' + a + ' хураасан боловч таны тайланд «авсан мөнгө» 0 гэж харагдаж, манай дансанд шилжээгүй байна.' : a + ' хураасан, ' + m.days + ' хоног болсон ч манай дансанд шилжээгүй байна.') +
      ' Шалгаад ' + (fee ? 'хөлс ' + fmt(fee) + '-г хасаж ' : '') + fmt(claim) + '-г шилжүүлнэ үү. Баярлалаа.';
    return [m.ask ? 'Манайд «Буухиа хураасан», Буухиагийн тайланд авсан 0' : 'Буухиа ' + a + ' хураасан, ' + m.days + ' хоног шилжүүлээгүй', 'Буухиагаас ' + fmt(claim) + ' нэхэх' + (fee ? ' (' + a + ' − хөлс ' + fmt(fee) + ')' : ''), msg];
  }
  if (m.k === 'none') return ['Хэрэглэгч төлөөгүй' + (x && x.st === 10 && !(Number(x.got) > 0) ? ' (Буухиа хураасан 0)' : ''), 'Хэрэглэгч рүү залгаж ' + a + ' нэхэх', ''];
  if (m.k === 'part') return ['Дутуу төлсөн — үлдэгдэл ' + a, 'Хэрэглэгчээс үлдэгдэл ' + a + ' нэхэх', ''];
  if (m.k === 'sp') return ['Хэрэглэгч StorePay-ээр төлсөн, ' + a + ' Cozy-ийн дансанд ирээгүй', 'StorePay-ээс шалгах; Вайсын дансанд орсон бол Cozy руу шилжүүлэх', ''];
  return ['Буухиа ' + m.why + ', бараа буцаж ирснийг бүртгээгүй', 'Бараа ирсэн бол «Бараа буцаж ирсэн» дарах', ''];
}
function mgCopy(id) {
  var t = (window.__mgMsg || {})[id]; if (!t) return;
  var done = function () { toast('Мессеж хуулагдлаа — Буухиагийн чат руу буулгана уу'); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () { prompt('Хуулж аваарай:', t); }); else prompt('Хуулж аваарай:', t);
}
// «Шийдсэн» — эзэн өөрөө дарна: захиалгын 📝 тайлбарт «шийдсэн — …» (admOrdNote-тай ижил хадгалалт); «Буцаах» — тэмдэглэгээг арилгана
function mgDoneSet(id, undo) {
  var o = (window.adminOrders || []).filter(function (x) { return x.id === id; })[0]; if (!o) return;
  var cur = ordUserNote(o), t;
  if (undo) t = cur.replace(/^шийдсэн\s*[—-]?\s*/i, '');
  else { t = prompt('Захиалга ' + o.phone + ' — «Шийдсэн» гэж тэмдэглэх үү? Асуудалтай жагсаалт, «Мөнгө ороогүй»-ээс далдлагдана (захиалгын 📝 тайлбарт хадгалагдана).\nТайлбар:', cur || 'эзэн мэдэж байгаа'); if (t === null) return; t = 'шийдсэн — ' + (t.trim() || 'эзэн мэдэж байгаа'); }
  var nn = ordNoteSet(o, t); o.note = nn; render();
  post({ type: 'admin_order', id: id, by: ownerName, fields: { edit: { note: nn } } }, function (err) { toast(err ? 'Алдаа: ' + err : undo ? 'Жагсаалтад буцаалаа' : 'Шийдсэн гэж тэмдэглэлээ'); if (err) refresh(); });
}
function mgProbHtml() {
  var P = mgProblems(), n = P.rows.length; window.__mgMsg = {};
  if (!n && !P.hid.length) return '';
  var cnt = function (k) { return P.rows.filter(function (m) { return (k === 'none' ? m.k === 'none' || m.k === 'part' : m.k === k); }).length; };
  var tr = function (m, hidden) {
    var o = m.o, x = m.x, t = mgProbText(m), sp = m.k === 'sp', col = m.k === 'ret' ? 'var(--st-wait,#B45309)' : sp ? 'var(--st-approve,#6941C6)' : 'var(--st-bad,#C93636)';
    if (t[2]) window.__mgMsg[o.id] = t[2];
    var ph = String(o.phone || '').replace(/\D/g, ''), btn = hidden ? '<button class="mini" onclick="mgDoneSet(\'' + o.id + '\',1)">Буцаах</button>' :
      (t[2] ? '<button class="mini" onclick="mgCopy(\'' + o.id + '\')" title="Буухиа руу явуулах мессеж">Мессеж хуулах</button> ' : '') +
      (m.k === 'ret' && typeof ordRecvOpen === 'function' ? '<button class="mini" onclick="ordRecvOpen(\'' + o.id + '\')">Бараа буцаж ирсэн</button> ' : '') +
      '<button class="mini" onclick="mgDoneSet(\'' + o.id + '\')" title="Эзэн мэдэж байгаа / шийдсэн — жагсаалтаас далдлах">Шийдсэн</button>';
    var code = o.ebCode && o.ebCode !== 'бусад' ? o.ebCode : x ? x.code : o.ebCode === 'бусад' ? 'бусад хүргэлт' : '';
    return '<tr' + (hidden ? ' style="opacity:.6"' : '') + '><td>' + (ph ? '<a href="tel:' + esc(ph) + '" style="color:inherit;font-weight:700;text-decoration:none" title="Залгах">' + esc(o.phone) + '</a>' : '<b>' + esc(o.phone || '—') + '</b>') + (o.customer ? ' <small class="muted">' + esc(o.customer) + '</small>' : '') +
      '<small class="muted" style="display:block">' + esc([code ? 'Буухиа ' + code : '', x && x.driver ? 'жолооч ' + x.driver : '', x && x.dphone ? '💬 ' + x.dphone : ''].filter(Boolean).join(' · ') || '—') + '</small></td>' +
      '<td class="n nw"><b>' + fmt(m.amt) + '</b><small class="muted" style="display:block">' + esc(String(m.since || '').slice(5)) + ' · <b style="color:' + col + '">' + m.days + ' хоног</b></small></td>' +
      '<td><span style="color:' + col + ';font-weight:600">' + esc(t[0]) + '</span><small style="display:block;font-weight:700;margin-top:2px">→ ' + esc(t[1]) + '</small>' + (ordUserNote(o) ? '<small class="muted" style="display:block">📝 ' + esc(ordUserNote(o)) + '</small>' : '') + '</td>' +
      '<td style="text-align:right">' + btn.replace(/<\/button> /g, '</button><br>') + '</td></tr>';
  };
  var body = MG_CAT.map(function (c) {
    var L = P.rows.filter(function (m) { return c[0] === 'none' ? m.k === 'none' || m.k === 'part' : m.k === c[0]; }); if (!L.length) return '';
    return '<tr><th colspan="4" style="text-align:left">' + c[1] + ') ' + c[2] + ' · ' + L.length + '</th></tr>' + L.map(function (m) { return tr(m); }).join('');
  }).join('');
  return '<div class="card" style="border-left:4px solid var(--st-bad,#C93636)"><h2 style="color:var(--st-bad,#C93636);margin-bottom:4px">Асуудалтай захиалга (' + n + ')</h2>' +
    '<p class="muted" style="margin:0 0 8px;font-size:12.5px">' + MG_CAT.map(function (c) { var k = cnt(c[0]); return k ? c[2] + ' ' + k : ''; }).filter(Boolean).join(' · ') + '. «Шийдсэн» дарвал эндээс далдлагдана (захиалгын 📝 тайлбарт бичигдэнэ).</p>' +
    (n ? '<div class="scroll"><table class="rep-t"><tr><th>Захиалга · Буухиа · жолооч</th><th class="n">Дүн · огноо · хоног</th><th>Асуудал → юу хийх</th><th></th></tr>' + body + '</table></div>' : '<p class="muted">Асуудалтай захиалга алга.</p>') +
    (P.hid.length ? '<details style="margin-top:8px"><summary class="muted" style="cursor:pointer">Шийдсэн гэж далдалсан ' + P.hid.length + '</summary><div class="scroll"><table class="rep-t">' + P.hid.map(function (m) { return tr(m, true); }).join('') + '</table></div></details>' : '') + '</div>';
}
function importCozyOld() {
  if (!API_URL) { toast('Google Sheet-тэй холбогдсон үед ажиллана'); return; }
  post({ type: 'admin_import_cozy', dryRun: true }, function (err, d) {
    if (err) { toast('Алдаа: ' + err); return; }
    if (!d.count) { toast('Шилжүүлэх шинэ мөр алга (аль хэдийн шилжсэн)'); return; }
    ptConfirm('«Cozy хүргэлт» хүснэгтээс ' + d.count + ' захиалга шилжүүлэх үү?\n\nХуучин хүснэгт өөрчлөгдөхгүй. Төлбөр ороогүй захиалгын мөнгө ормогц борлуулалт болж санхүүд бичигдэнэ; аль хэдийн төлөгдсөн хуучин захиалга санхүүд орохгүй (өмнөх хугацааных).', function () {
    post({ type: 'admin_import_cozy' }, function (err2, d2) { if (err2) { toast('Алдаа: ' + err2); return; } toast(d2.count + ' захиалга шилжлээ'); refresh(); });
  });
  });
}
