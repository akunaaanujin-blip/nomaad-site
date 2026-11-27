// ═══════════ 7 хоногийн Boost (удирдлага → Борлуулалт → «7 хоногийн Boost», «Boost-ийн ашиг») ═══════════
// Сервер: admin_boostwk (Sheet «Boost төсөв», «Boost кампанит ажил»). Энэ модуль журнал БИЧИХГҮЙ:
// зардал зөвхөн банкаар төлөхөд нэг удаа Дт 7120 (бэлэн мөнгөний суурь). Төсөв, бүртгэл, бодит зарцуулалт = удирдлагын тайлан.
var BWK = { mon: '', biz: '', d: null, key: '', err: '', busy: '', L: null, Lkey: '', Lerr: '', Lbusy: '', gran: 'week' };
var BWK_GEN = 'Ерөнхий реклам', BWK_AD_RE = /fbclid|utm_source=(facebook|fb|ig|instagram)|facebook рекламаас|#fbad\b/i;   // рекламаас ирсэн нь баталгаатай борлуулалтын тэмдэг
function bwkMon(ds) { var t = new Date(ds + 'T00:00:00'), w = (t.getDay() + 6) % 7; return addDays(ds, -w); }
function bwkCos() { var cos = bstCos(); if (cos.indexOf(BWK.biz) < 0) BWK.biz = BST.biz !== 'all' && cos.indexOf(BST.biz) >= 0 ? BST.biz : cos[0] || ''; return cos; }
function bwkGo(n) { BWK.mon = n ? addDays(BWK.mon, 7 * n) : bwkMon(todayStr()); render(); }
function bwkSetBiz(k) { BWK.biz = k; render(); }
function bwkLoad(force) {
  var key = BWK.mon + '|' + BWK.biz; if (!API_URL || BWK.busy === key || (!force && BWK.key === key)) return;
  BWK.busy = key;
  post({ type: 'admin_boostwk', op: 'state', mon: BWK.mon, biz: BWK.biz }, function (err, d) { BWK.busy = ''; BWK.key = key; BWK.err = err || ''; BWK.d = err ? null : d; render(); });
}
function bwkOp(body, msg, after) {
  body.type = 'admin_boostwk';
  post(body, function (err, d) {
    if (err) { toast({ past_week: 'Дууссан долоо хоногийн төсвийг өөрчлөхгүй', not_ended: 'Долоо хоног дуусаагүй байна', done: 'Аль хэдийн шийдсэн', nothing: 'Хуваарилаагүй үлдэгдэл алга',
      exists: 'Энэ долоо хоногт төсөв гаргасан байна', empty: 'Өмнөх долоо хоногт төсөв алга', fields: 'Талбараа шалгана уу', amount: 'Дутсан дүнгээс багагүй', verified: 'Баталгаажсан boost-ийг цуцлахгүй',
      kind: 'Энэ мөрийг цуцлахгүй', locked: 'Хугацаа түгжигдсэн', role: 'Эрх хүрэхгүй', page: 'Пэйж буруу' }[err] || 'Алдаа: ' + err); return; }
    if (after) after(d); toast(msg); BWK.L = null; bwkLoad(1);
  });
}
function bwkRate(d) {   // долоо хоногийн ханш: энэ долоо хоногийн эхний $ «Үндсэн» мөр → өмнөх долоо хоногийн
  var f = function (wk) { var l = d.lines.filter(function (x) { return x.week === wk && x.cur === 'USD' && x.rate > 0; }).sort(function (a, b) { return a.kind === 'Үндсэн' ? -1 : b.kind === 'Үндсэн' ? 1 : 0; })[0]; return l ? l.rate : 0; };
  return f(d.week.week) || f(d.prev.week) || 0;
}
function bwkJ7120(biz, from, to) {   // банкаар төлсөн сурталчилгааны зардал (журналын 7120), тулгалтын лавлагаа
  return r0((window.journal || []).reduce(function (a, e) { if (e.biz !== biz || e.date < from || e.date > to) return a; return a + (e.dr === '7120' ? Number(e.amount) || 0 : e.cr === '7120' ? -(Number(e.amount) || 0) : 0); }, 0));
}
function bwkStaffOf(d) { return (d.staff || []).filter(function (s) { var b = String(s.biz || ''); return b === 'all' || b.split(',').map(function (x) { return x.trim(); }).indexOf(BWK.biz) >= 0; }); }

function boostWkView() {
  if (!BWK.mon) BWK.mon = bwkMon(todayStr());
  var cos = bwkCos(); if (!cos.length) return '<div class="card muted">Boost хийдэг компани алга.</div>';
  if (!API_URL) return '<div class="card muted">Серверийн холболт шаардлагатай.</div>';
  bwkLoad();
  var t = todayStr(), sun = addDays(BWK.mon, 6), ended = sun < t, isCur = BWK.mon === bwkMon(t), key = BWK.mon + '|' + BWK.biz, d = BWK.key === key ? BWK.d : null;
  var seg = cos.length > 1 ? '<div class="fn-seg">' + cos.map(function (k) { return '<button class="' + (BWK.biz === k ? 'on' : '') + '" onclick="bwkSetBiz(\'' + k + '\')">' + esc(bstName(k)) + '</button>'; }).join('') + '</div>' : '';
  var nav = '<div class="ord-bar" style="gap:8px;flex-wrap:wrap;align-items:center"><button class="mini" onclick="bwkGo(-1)">‹</button><b>' + (d ? esc(d.week.week) + ' · ' : '') + BWK.mon.slice(5) + ' – ' + sun.slice(5) + '</b>' +
    '<button class="mini" onclick="bwkGo(1)">›</button>' + (isCur ? '<small class="muted">энэ долоо хоног</small>' : '<button class="mini" onclick="bwkGo(0)">Энэ долоо хоног</button>') +
    '<span style="flex:1"></span>' + seg + '<button class="mini" onclick="bwkLoad(1)">Шинэчлэх</button></div>';
  if (!d) return '<div class="card">' + nav + '<p class="muted">' + (BWK.key === key && BWK.err ? 'Ачаалж чадсангүй (' + esc(BWK.err) + '). <button class="mini" onclick="bwkLoad(1)">Дахин</button>' : 'Ачаалж байна…') + '</p></div>';
  var m = d.metrics[0] || {}, pm = d.prevMetrics[0] || {}, wk = d.week.week, rate = bwkRate(d);
  var usd = function (v) { return rate && v ? ' <span class="muted" style="font-size:.7em">· $' + Math.round(v / rate * 100) / 100 + '</span>' : ''; };
  var prev = function (k) { return '<small class="muted" style="display:block">өмнөх 7 хоног: ' + fmt(pm[k] || 0) + '</small>'; };
  var kpi = function (label, val, extra, neg) { return '<div class="fn-kpi"><small>' + label + '</small><b' + (neg ? ' class="neg"' : '') + '>' + val + '</b>' + (extra || '') + '</div>'; };
  var paid = bwkJ7120(BWK.biz, BWK.mon, sun);
  // MASTER 2026 (§22): долоо хоногийн төсөв нэг progress bar-аар — бодит (нил ягаан) · хуваарилсан ч зарцуулаагүй (цайвар нил) · хуваарилаагүй (саарал) · хэтэрсэн (улаан)
  var T = Math.max(m.total || 0, (m.actual || 0)), pc = function (v) { return T ? Math.max(0, Math.min(100, v / T * 100)) : 0; };
  var spent = Math.min(m.actual || 0, m.total || 0), allocUn = Math.max(0, (m.allocated || 0) - (m.actual || 0) - (m.unverified || 0)), near = m.total && (m.actual || 0) >= 0.9 * m.total && !(m.overrun > 0);
  var BAR = '<div class="card pt-bst"><div class="pt-bst-h"><b>Долоо хоногийн төсөв</b><span class="' + (m.overrun > 0 ? 'v-loss' : near ? 'v-opex' : '') + '">' + (m.overrun > 0 ? 'Төсөв хэтэрсэн ' + fmt(m.overrun) : near ? 'Төсөв дуусах дөхсөн' : !(m.total || m.actual || m.allocated) ? '<span class="v-unknown">Энэ долоо хоногт төсөв батлаагүй</span>' : fmt(m.actual || 0) + ' / ' + fmt(m.total || 0)) + '</span></div>' +
    '<div class="pt-bar" role="img" aria-label="Бодит ' + fmt(m.actual || 0) + ', хуваарилсан ч зарцуулаагүй ' + fmt(allocUn) + ', баталгаажаагүй ' + fmt(m.unverified || 0) + ', хуваарилаагүй ' + fmt(m.unallocated || 0) + '">' +
    '<i class="spent" style="width:' + pc(spent) + '%"></i><i class="unver" style="width:' + pc(m.unverified || 0) + '%"></i><i class="unspent" style="width:' + pc(allocUn) + '%"></i>' + (m.overrun > 0 ? '<i class="over" style="width:' + pc(m.overrun) + '%"></i>' : '') + '</div>' +
    '<div class="pt-leg"><span><i class="spent"></i>Бодит ' + fmt(m.actual || 0) + '</span><span><i class="unver"></i>Баталгаажаагүй ' + fmt(m.unverified || 0) + '</span><span><i class="unspent"></i>Хуваарилсан ч зарцуулаагүй ' + fmt(allocUn) + '</span><span><i class="un"></i>Хуваарилаагүй ' + fmt(m.unallocated || 0) + '</span></div></div>';
  var K = BAR + '<div class="fn-kpis">' +
    kpi('1. Батлагдсан төсөв', fmt(m.approved || 0) + usd(m.approved), prev('approved')) +
    kpi('2. Нэмэлт төсөв', fmt(m.additional || 0), (m.pending ? '<small class="neg" style="display:block">' + m.pending + ' хүсэлт хүлээгдэж байна</small>' : prev('additional'))) +
    kpi('3. Шилжүүлсэн', '+' + fmt(m.carriedIn || 0) + ' / −' + fmt(m.carriedOut || 0), m.voided ? '<small class="muted" style="display:block">Хүчингүй: ' + fmt(m.voided) + '</small>' : '<small class="muted" style="display:block">орсон / гарсан</small>') +
    kpi('4. Нийт төсөв', fmt(m.total || 0) + usd(m.total), prev('total')) +
    kpi('5. Хуваарилсан (boost)', fmt(m.allocated || 0), '<small class="muted" style="display:block">Хуваарилаагүй: ' + fmt(m.unallocated || 0) + '</small>') +
    kpi('6. Бодит зарцуулалт', fmt(m.actual || 0) + usd(m.actual), '<small class="' + (m.unverified ? 'neg' : 'muted') + '" style="display:block">Баталгаажаагүй: ' + fmt(m.unverified || 0) + '</small>') +
    kpi('7. Ашиглаагүй', fmt((m.unallocated || 0) + (m.unspent || 0)), '<small class="muted" style="display:block">хуваарилаагүй ' + fmt(m.unallocated || 0) + ' · boost-ийн хэмнэлт ' + fmt(m.unspent || 0) + '</small>') +
    kpi('8. Хэтэрсэн', fmt(m.overrun || 0), (m.overBoosts || []).length ? '<small class="neg" style="display:block">' + m.overBoosts.length + ' boost төсвөөсөө хэтэрсэн</small>' : '', m.overrun > 0) + '</div>' +
    '<p class="muted" style="margin:6px 0 0">Банкаар төлсөн сурталчилгаа (журнал Дт 7120, ' + BWK.mon.slice(5) + ' – ' + sun.slice(5) + '): <b>' + fmt(paid) + '</b> · баталгаажсан бодит зарцуулалт ' + fmt(m.actual || 0) +
    (paid || m.actual ? ' · зөрүү ' + fmt(r0(paid - (m.actual || 0))) : '') + '. Meta сарын нэхэмжлэхээр төлдөг тул долоо хоногоор зөрөх нь хэвийн — сарын эцэст тулгана.' + (rate ? ' Ханш: ' + fmt(rate) + ' ₮/$.' : '') + '</p>';
  // ── Төсвийн мөрүүд ──
  var L = d.lines.filter(function (l) { return l.week === wk; }), pages = (d.pages || {})[BWK.biz] || [], staff = bwkStaffOf(d);
  var lrows = L.map(function (l) {
    var canX = !ended && (l.kind === 'Үндсэн' || (l.kind === 'Нэмэлт' && !l.ref));   // boost-д батласан нэмэлт төсвийг цуцлахгүй
    return '<tr><td class="nw">' + esc(l.kind) + '</td><td>' + esc(l.page || '—') + '</td><td>' + esc(l.staff || 'Бүх ажилтан') + '</td><td class="n nw">' + (l.cur === 'USD' ? '$' + l.amount + ' <small class="muted">× ' + fmt(l.rate) + '</small>' : '') + '</td>' +
      '<td class="n nw' + (l.mnt < 0 ? ' neg' : '') + '">' + fmt(l.mnt) + '</td><td><small>' + esc(l.note) + '</small></td><td class="nw"><small class="muted">' + esc(l.by) + ' ' + esc(String(l.at).slice(5)) + '</small></td>' +
      '<td>' + (canX ? '<button class="mini" onclick="bwkCancelLine(' + esc(JSON.stringify(l.id)) + ')">Цуцлах</button>' : '') + '</td></tr>';
  }).join('');
  var hasBase = L.some(function (l) { return l.kind === 'Үндсэн'; }), prevBase = d.lines.some(function (l) { return l.week === d.prev.week && l.kind === 'Үндсэн'; });
  var form = ended ? '' : '<div class="fn-flt" style="flex-wrap:wrap;gap:6px;margin-top:10px">' +
    '<select id="bwkKind"><option>Үндсэн</option><option>Нэмэлт</option></select>' +
    '<select id="bwkCur" onchange="$(\'bwkRate\').style.display=this.value===\'USD\'?\'\':\'none\'"><option value="USD">$</option><option value="MNT">₮</option></select>' +
    '<input id="bwkAmt" type="number" min="0" step="0.01" placeholder="Дүн" style="width:110px">' +
    '<input id="bwkRate" type="number" min="0" step="0.01" placeholder="Ханш ₮/$" value="' + (rate || '') + '" style="width:110px">' +
    '<select id="bwkPage"><option value="">Бүх пэйж</option>' + pages.map(function (p) { return '<option>' + esc(p) + '</option>'; }).join('') + '</select>' +
    '<select id="bwkStaff"><option value="">Бүх ажилтан</option>' + staff.map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(s.name) + '</option>'; }).join('') + '</select>' +
    '<input id="bwkNote" placeholder="Тайлбар" style="flex:1;min-width:120px"><button class="b-btn" onclick="bwkAddLine()">＋ Төсөв нэмэх</button>' +
    (!hasBase && prevBase ? '<button class="mini" onclick="bwkOp({op:\'copyPrev\',mon:BWK.mon,biz:BWK.biz},\'Өмнөх долоо хоногийн төсвийг хуулав\')">Өмнөх долоо хоногийнхыг хуулах</button>' : '') + '</div>';
  var done = L.some(function (l) { return l.kind === 'Хүчингүй' || (l.kind === 'Шилжүүлсэн' && l.mnt < 0); });
  var roll = !ended ? '' : done ? '<p class="muted">Хуваарилаагүй үлдэгдлийг шийдсэн.</p>' : (m.unallocated > 0 ? '<div class="ord-bar" style="margin-top:10px;gap:6px;flex-wrap:wrap"><span>Долоо хоног дууссан — хуваарилаагүй <b>' + fmt(m.unallocated) + '</b>:</span>' +
    '<button class="b-btn" onclick="bwkRoll(\'carry\')">Дараагийн долоо хоног руу шилжүүлэх</button><button class="mini" onclick="bwkRoll(\'void\')">Хүчингүй болгох</button></div>' : '');
  var linesCard = '<div class="card rep"><h3 style="margin:0 0 6px">Долоо хоногийн төсөв</h3><div class="scroll"><table class="rep-t"><tr><th>Төрөл</th><th>Пэйж</th><th>Ажилтан</th><th class="n">$</th><th class="n">₮</th><th>Тайлбар</th><th>Хэн</th><th></th></tr>' +
    (lrows || '<tr><td colspan="8" class="muted">Энэ долоо хоногт төсөв гаргаагүй.</td></tr>') + '</table></div>' + form + roll + '</div>';
  // ── Ажилтны бүртгэсэн boost ──
  var B = d.boosts.filter(function (b) { return b.week === wk || (b.start <= sun && b.end >= BWK.mon && b.status === 'Идэвхтэй'); }).sort(function (a, b) { return a.reg < b.reg ? 1 : -1; });
  var brows = B.map(function (b) {
    var amt = b.cur === 'USD' ? '$' + b.budget + '<br><small class="muted">' + fmt(b.mnt) + '</small>' : fmt(b.mnt), ver = b.actualSt === 'Баталгаажсан', run = b.end < t ? 'Дууссан' : b.start > t ? 'Эхлээгүй' : 'Явж байна';
    var st = b.status === 'Хүлээгдэж' ? '<span class="st r">Нэмэлт ' + fmt(b.short) + ' хүссэн</span>' : b.status === 'Идэвхтэй' ? '<span class="st g">' + run + '</span>' : '<span class="st">' + esc(b.status) + '</span>';
    var act = ver ? (b.cur === 'USD' ? '$' + b.actual + '<br><small class="muted">' + fmt(b.actualMnt) + '</small>' : fmt(b.actualMnt)) + (b.actualMnt > b.mnt + 0.5 ? '<br><small class="neg">хэтэрсэн ' + fmt(b.actualMnt - b.mnt) + '</small>' : '') : '<small class="muted">баталгаажаагүй</small>';
    var id = esc(JSON.stringify(b.id)), btn = '';
    if (b.status === 'Хүлээгдэж') btn = '<button class="mini" onclick="bwkApprove(' + id + ')">Батлах</button> <button class="mini" onclick="bwkOp({op:\'reject\',id:' + id + '},\'Татгалзав\')">Татгалзах</button>';
    else if (b.status === 'Идэвхтэй' && !ver) btn = '<button class="mini" onclick="bwkVerify(' + id + ')">Бодит зардал</button> <button class="mini" onclick="bwkCancelBoost(' + id + ')">Цуцлах</button>';
    var lk = /^https?:\/\//.test(b.link) ? '<a href="' + esc(b.link) + '" target="_blank" rel="noopener noreferrer">пост</a>' : '';
    return '<tr><td class="nw"><small>' + esc(String(b.reg).slice(5, 16)) + '</small>' + (b.week !== wk ? '<br><small class="muted">' + esc(b.week) + '-ийн төсвөөс</small>' : '') + '</td><td>' + esc(b.staff) + '</td><td style="min-width:140px">' + esc(b.items.join(', ')) + '</td>' +
      '<td><small>' + esc(b.page || '') + (b.page && (lk || b.img) ? '<br>' : '') + lk + (b.img ? ' <a href="#" onclick="bwkImg(' + id + ');return false">зураг</a>' : '') + '</small></td>' +
      '<td class="nw">' + b.start.slice(5) + ' – ' + b.end.slice(5) + '<br><small class="muted">' + b.days + ' хоног</small></td><td class="n nw">' + amt + '</td><td>' + st + '</td><td class="n nw">' + act + '</td><td class="nw">' + btn + '</td></tr>';
  }).join('');
  var boostCard = '<div class="card rep"><h3 style="margin:0 0 6px">Ажилтны бүртгэсэн Boost</h3><div class="scroll"><table class="rep-t"><tr><th>Бүртгэсэн</th><th>Ажилтан</th><th>Бараа</th><th>Пэйж</th><th>Хугацаа</th><th class="n">Төсөв</th><th>Төлөв</th><th class="n">Бодит</th><th></th></tr>' +
    (brows || '<tr><td colspan="9" class="muted">Boost бүртгэгдээгүй.</td></tr>') + '</table></div><p class="muted" style="margin:6px 0 0">«Бодит зардал» = Meta Ads Manager-ийн Amount spent (boost-ийн валютаар). Баталгаажуулахад журнал бичигдэхгүй; зардал банкаар төлөхөд Дт 7120.</p></div>';
  var pageCard = '<div class="card"><h3 style="margin:0 0 6px">Facebook пэйжүүд — ' + esc(bstName(BWK.biz)) + '</h3><div class="fn-flt" style="gap:6px"><input id="bwkPages" value="' + esc(pages.join(', ')) + '" placeholder="Пэйжийн нэр, таслалаар" style="flex:1">' +
    '<button class="mini" onclick="bwkSavePages()">Хадгалах</button></div><small class="muted">Ажилтан boost бүртгэхдээ эндээс сонгоно (заавал биш).</small></div>';
  return '<div class="card">' + nav + K + '</div>' + linesCard + boostCard + pageCard;
}
function bwkAddLine() {
  var cur = $('bwkCur').value, amt = Number($('bwkAmt').value), rate = Number($('bwkRate').value);
  if (!(amt > 0)) return toast('Дүнгээ бичнэ үү'); if (cur === 'USD' && !(rate > 0)) return toast('Ханш (₮/$) бичнэ үү');
  bwkOp({ op: 'addLine', mon: BWK.mon, biz: BWK.biz, kind: $('bwkKind').value, cur: cur, amount: amt, rate: cur === 'USD' ? rate : 1, page: $('bwkPage').value, staffId: $('bwkStaff').value, note: $('bwkNote').value.trim() }, 'Төсөв нэмэгдлээ');
}
function bwkCancelLine(id) {
  gOpen('<h2>Төсвийн мөр цуцлах уу?</h2><p class="muted">Мөр «Цуцалсан» болж тооцоонд орохгүй (устгахгүй, түүхэнд үлдэнэ).</p><div style="display:flex;gap:6px"><button class="b-btn" onclick="gClose();bwkOp({op:\'cancelLine\',id:' + esc(JSON.stringify(id)) + '},\'Цуцлав\')">Цуцлах</button><button class="mini" onclick="gClose()">Болих</button></div>');
}
function bwkCancelBoost(id) {
  gOpen('<h2>Boost цуцлах уу?</h2><p class="muted">Ажилтан алдаатай бүртгэсэн эсвэл boost явуулаагүй үед. Төсөв нь буцаж чөлөөлөгдөнө.</p><div style="display:flex;gap:6px"><button class="b-btn" onclick="gClose();bwkOp({op:\'cancelBoost\',id:' + esc(JSON.stringify(id)) + '},\'Boost цуцлагдлаа\')">Цуцлах</button><button class="mini" onclick="gClose()">Болих</button></div>');
}
function bwkRoll(mode) {
  var m = (BWK.d.metrics[0] || {}), nx = addDays(BWK.mon, 7);
  gOpen('<h2>' + (mode === 'carry' ? 'Дараагийн долоо хоног руу шилжүүлэх' : 'Хүчингүй болгох') + '</h2><p>Хуваарилаагүй үлдэгдэл <b>' + fmt(m.unallocated || 0) + '</b> ' +
    (mode === 'carry' ? nx.slice(5) + '-ээс эхлэх долоо хоногийн төсөвт нэмэгдэнэ.' : 'ашиглагдахгүй болж хаагдана.') + '</p><p class="muted">Нэг л удаа шийднэ. Журнал бичигдэхгүй.</p>' +
    '<div style="display:flex;gap:6px"><button class="b-btn" onclick="gClose();bwkOp({op:\'rollover\',mon:BWK.mon,biz:BWK.biz,mode:\'' + mode + '\'},\'' + (mode === 'carry' ? 'Шилжүүлэв' : 'Хүчингүй болгов') + '\')">Тийм</button><button class="mini" onclick="gClose()">Болих</button></div>');
}
function bwkFind(id) { return ((BWK.d || {}).boosts || []).filter(function (b) { return b.id === id; })[0]; }
function bwkApprove(id) {
  var b = bwkFind(id); if (!b) return;
  gOpen('<h2>Нэмэлт төсөв батлах</h2><p>' + esc(b.staff) + ' · ' + esc(b.items.join(', ')) + ' · ' + (b.cur === 'USD' ? '$' + b.budget + ' · ' : '') + fmt(b.mnt) + '</p>' +
    '<label>Нэмэлт төсөв (₮, хамгийн багадаа ' + fmt(b.short) + ')</label><input id="bwkApAmt" type="number" min="' + b.short + '" value="' + b.short + '">' +
    '<label>Тайлбар</label><input id="bwkApNote"><div style="display:flex;gap:6px;margin-top:10px"><button class="b-btn" onclick="bwkApproveGo(' + esc(JSON.stringify(id)) + ')">Батлах</button><button class="mini" onclick="gClose()">Болих</button></div>');
}
function bwkApproveGo(id) { var a = Number($('bwkApAmt').value), n = $('bwkApNote').value.trim(); gClose(); bwkOp({ op: 'approve', id: id, amount: a, note: n }, 'Нэмэлт төсөв батлагдлаа'); }
function bwkVerify(id) {
  var b = bwkFind(id); if (!b) return;
  gOpen('<h2>Бодит зарцуулалт</h2><p>' + esc(b.staff) + ' · ' + esc(b.items.join(', ')) + ' · ' + b.start.slice(5) + ' – ' + b.end.slice(5) + ' · төсөв ' + (b.cur === 'USD' ? '$' + b.budget : fmt(b.mnt)) + '</p>' +
    '<label>Meta Ads Manager — Amount spent (' + (b.cur === 'USD' ? '$' : '₮') + ')</label><input id="bwkVa" type="number" min="0" step="0.01">' +
    (b.cur === 'USD' ? '<label>₮ дүн (заавал биш — хоосон бол ' + fmt(b.rate) + ' ₮/$ ханшаар)</label><input id="bwkVm" type="number" min="0">' : '') +
    '<p class="muted">Журнал бичигдэхгүй — зөвхөн тайланд бодит зардлаар тооцогдоно.</p><div style="display:flex;gap:6px"><button class="b-btn" onclick="bwkVerifyGo(' + esc(JSON.stringify(id)) + ')">Баталгаажуулах</button><button class="mini" onclick="gClose()">Болих</button></div>');
}
function bwkVerifyGo(id) {
  var a = $('bwkVa').value, vm = $('bwkVm') ? Number($('bwkVm').value) || 0 : 0; if (a === '' || !(Number(a) >= 0)) return toast('Дүнгээ бичнэ үү');
  gClose(); bwkOp({ op: 'verify', id: id, actual: Number(a), actualMnt: vm || undefined }, 'Бодит зарцуулалт баталгаажлаа');
}
function bwkImg(id) {
  post({ type: 'admin_boostwk', op: 'img', id: id }, function (err, d) {
    if (err || !/^data:image\/jpeg;base64,/.test(d.img || '')) return toast('Зураг олдсонгүй');
    gOpen('<h2>Screenshot</h2><img src="' + esc(d.img) + '" alt="" style="max-width:100%;border-radius:8px"><div style="margin-top:10px"><button class="b-btn" onclick="gClose()">Хаах</button></div>');
  });
}
function bwkSavePages() {
  var L = $('bwkPages').value.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
  bwkOp({ op: 'pages', biz: BWK.biz, pages: L }, 'Пэйжүүд хадгалагдлаа');
}

// ═══ Boost-ийн ашиг: өдөр-бараа түвшинд (давхцсан boost-ийн борлуулалт НЭГ л удаа) ═══
function bwkFee(x) {   // төлбөрийн шимтгэл (журналын хувьтай ижил): StorePay 8%, пос/карт 1%
  var p = String(x.pay || ''), a = Number(x.amount) || 0;
  return p === 'StorePay' ? a * SP_FEE : /пос|карт|card|pos/i.test(p) ? a * POS_SHARE.fee : 0;
}
// boosts: серверийн «list» (Идэвхтэй). Зардал = баталгаажсан бол бодит ₮, үгүй бол төлөвлөсөн ₮ (баталгаажаагүй гэж тэмдэглэнэ), өдөрт тэнцүү, бараанд тэнцүү хуваана
function bwkProfit(Rr, biz, boosts, from, to) {
  var ce = costEngine(biz, Rr), ID = {}, gen = { cost: 0, u: 0 }, GD = {}, today = todayStr();
  boosts.forEach(function (b) {
    if (b.biz !== biz || b.status !== 'Идэвхтэй') return;
    var ver = b.actualSt === 'Баталгаажсан' && b.actualMnt != null, amt = ver ? Number(b.actualMnt) || 0 : Number(b.mnt) || 0, n = Math.max(1, Number(b.days) || 1), per = amt / n;
    var its = (b.items || []).filter(function (i) { return i && i !== BWK_GEN; });
    for (var i = 0; i < n; i++) {
      var day = addDays(b.start, i);
      if (!its.length) { if (day >= from && day <= to) { gen.cost += per; if (!ver) gen.u += per; var gd = GD[day] = GD[day] || { cost: 0, u: 0 }; gd.cost += per; if (!ver) gd.u += per; } continue; }   // ерөнхий реклам: бараанд хуваахгүй
      its.forEach(function (it) { var o = (ID[it] = ID[it] || {})[day] = ID[it][day] || { cost: 0, u: 0, n: 0 }; o.cost += per / its.length; if (!ver) o.u += per / its.length; o.n++; });
    }
  });
  var S = {}, AD = {};
  Rr.records.forEach(function (y) {
    if (y.biz !== biz || y.type !== 'sale' || y.status === 'Устгасан') return;
    var it = baseItem(y.item); if (!ID[it] || isAdj(it) || isNonGoods(it)) return;
    var o = (S[it] = S[it] || {})[y.date] = S[it][y.date] || { q: 0, sa: 0, gp: 0, fee: 0, nc: 0 }, a = Number(y.amount) || 0, cs = ce.rec[y.id];
    o.q += Number(y.qty) || 0; o.sa += a; o.gp += a - (Number(cs) || 0); o.fee += bwkFee(y); if (cs === undefined || (!cs && Number(y.qty) > 0)) o.nc = 1;
    if (BWK_AD_RE.test(String(y.note || ''))) AD[it + '|' + y.date] = (AD[it + '|' + y.date] || 0) + a;
  });
  var rows = [], B = {};
  Object.keys(ID).forEach(function (it) {
    var days = Object.keys(ID[it]).sort(), D = days.filter(function (x) { return x >= from && x <= to; }); if (!D.length) return;
    var r = { item: it, days: D.length, cost: 0, u: 0, q: 0, sa: 0, gp: 0, fee: 0, nc: 0, ad: 0, bq: 0, bgp: 0, bd: 0, run: D[D.length - 1] >= today, multi: 0 }, P = {};
    D.forEach(function (x) {
      var c = ID[it][x], s = (S[it] || {})[x]; r.cost += c.cost; r.u += c.u; if (c.n > 1) r.multi++;
      if (s) { r.q += s.q; r.sa += s.sa; r.gp += s.gp; r.fee += s.fee; if (s.nc) r.nc = 1; }
      r.ad += AD[it + '|' + x] || 0;
      var gk = BWK.gran === 'day' ? x : BWK.gran === 'month' ? x.slice(0, 7) : bwkMon(x), g = B[gk] = B[gk] || { k: gk, cost: 0, u: 0, sa: 0, gp: 0, fee: 0 };
      g.cost += c.cost; g.u += c.u; if (s) { g.sa += s.sa; g.gp += s.gp; g.fee += s.fee; }
    });
    // өмнөх ижил урттай үе: үргэлжилсэн boost-той өдрүүдийн (run) өмнөх ижил тооны өдөр, boost-гүй өдрүүд л
    var runs = [], st = null, pv = null; days.forEach(function (x) { if (pv && addDays(pv, 1) === x) { pv = x; return; } if (st) runs.push([st, pv]); st = pv = x; }); if (st) runs.push([st, pv]);
    runs.forEach(function (ru) { if (ru[1] < from || ru[0] > to) return; var len = Math.round((new Date(ru[1] + 'T00:00:00') - new Date(ru[0] + 'T00:00:00')) / 864e5) + 1; for (var k = 1; k <= len; k++) { var x = addDays(ru[0], -k); if (!ID[it][x]) P[x] = 1; } });
    Object.keys(P).forEach(function (x) { var s = (S[it] || {})[x]; r.bd++; if (s) { r.bq += s.q; r.bgp += s.gp - s.fee; } });
    r.contrib = r.gp - r.fee - r.cost;   // хувь нэмрийн ашиг (бүх boost-той өдрийн)
    r.base = r.bd ? r.bgp / r.bd * r.days : 0;   // өмнөх үеийн өдрийн дунджаар boost-той өдрийн тоонд
    r.uplift = (r.gp - r.fee) - r.base; r.net = r.uplift - r.cost;
    r.roas = r.ad > 0 && r.cost > 0 ? Math.round(r.ad / r.cost * 10) / 10 : null;
    r.stock = ce.items && ce.items[it] ? Number(ce.items[it].q) || 0 : null;
    rows.push(r);
  });
  rows.sort(function (a, b) { return b.cost - a.cost; });
  var tot = rows.reduce(function (t, r) { ['cost', 'u', 'q', 'sa', 'gp', 'fee', 'contrib', 'uplift', 'net', 'ad'].forEach(function (k) { t[k] += r[k]; }); return t; }, { cost: gen.cost, u: gen.u, q: 0, sa: 0, gp: 0, fee: 0, contrib: -gen.cost, uplift: 0, net: -gen.cost, ad: 0 });
  Object.keys(GD).forEach(function (x) { var gk = BWK.gran === 'day' ? x : BWK.gran === 'month' ? x.slice(0, 7) : bwkMon(x), g = B[gk] = B[gk] || { k: gk, cost: 0, u: 0, sa: 0, gp: 0, fee: 0 }; g.cost += GD[x].cost; g.u += GD[x].u; });   // ерөнхий реклам — хугацааны зардалд
  return { rows: rows, gen: gen, tot: tot, buckets: Object.keys(B).sort().map(function (k) { return B[k]; }) };
}
// Дараагийн долоо хоногийн санал (тодорхой тооцоо, AI биш): сүүлийн 4 долоо хоног
function bwkSuggest(Rr, biz, boosts) {
  var t = todayStr(), P = bwkProfit(Rr, biz, boosts, addDays(t, -28), addDays(t, -1));
  return P.rows.map(function (r) {
    var why, k;
    if (r.u > 0.5) { k = 'wait'; why = 'Бодит зарцуулалт баталгаажаагүй (' + fmt(Math.round(r.u)) + ') — эхлээд баталгаажуулна'; }
    else if (r.nc) { k = 'wait'; why = 'Өртөг дутуу — ашгийг тооцох боломжгүй'; }
    else if (r.stock != null && r.stock <= Math.max(2, r.q)) { k = 'stop'; why = 'Үлдэгдэл бага (' + r.stock + ') — boost хийвэл бараа дутна'; }
    else if (r.net > 0) { k = 'go'; why = 'Boost-ийн нэмэлт ашиг ' + fmt(Math.round(r.net)) + ' (зардлаа нөхсөн) — үргэлжлүүлэх'; }
    else { k = 'stop'; why = 'Нэмэлт ашиг зардлаа нөхөөгүй (' + fmt(Math.round(r.net)) + ') — зогсоох эсвэл пост, үзэгчээ солих'; }
    return { item: r.item, k: k, why: why, cost: r.cost, net: r.net };
  }).sort(function (a, b) { return (a.k === 'go' ? 0 : a.k === 'wait' ? 1 : 2) - (b.k === 'go' ? 0 : b.k === 'wait' ? 1 : 2) || b.net - a.net; });
}
function bwkLoadList(from, to) {
  var key = from + '|' + to + '|' + BWK.biz; if (!API_URL || BWK.Lbusy === key || BWK.Lkey === key) return;
  BWK.Lbusy = key;
  post({ type: 'admin_boostwk', op: 'list', from: from, to: to, biz: BWK.biz }, function (err, d) { BWK.Lbusy = ''; BWK.Lkey = key; BWK.Lerr = err || ''; BWK.L = err ? null : d.boosts || []; render(); });
}
function bwkGran(g) { BWK.gran = g; render(); }
function boostProfitView() {
  var cos = bwkCos(); if (!cos.length) return '<div class="card muted">Boost хийдэг компани алга.</div>';
  if (!API_URL) return '<div class="card muted">Серверийн холболт шаардлагатай.</div>';
  var rg = range(), from = rg[0], to = rg[1], t = todayStr(), lf = from < addDays(t, -35) ? from : addDays(t, -35), lt = to > t ? to : t, key = lf + '|' + lt + '|' + BWK.biz;
  bwkLoadList(lf, lt);
  var seg = function (cur, opts, fn) { return '<div class="fn-seg">' + opts.map(function (o) { return '<button class="' + (cur === o[0] ? 'on' : '') + '" onclick="' + fn + '(\'' + o[0] + '\')">' + o[1] + '</button>'; }).join('') + '</div>'; };
  var head = '<div class="card"><div class="ord-bar" style="gap:8px;flex-wrap:wrap">' + (cos.length > 1 ? seg(BWK.biz, cos.map(function (k) { return [k, bstName(k)]; }), 'bwkSetBiz') : '') +
    seg(BWK.gran, [['day', 'Өдрөөр'], ['week', 'Долоо хоногоор'], ['month', 'Сараар']], 'bwkGran') + '<span style="flex:1"></span><small class="muted">' + from + ' – ' + to + '</small></div>';
  if (BWK.Lkey !== key || !BWK.L) return head + '<p class="muted">' + (BWK.Lkey === key && BWK.Lerr ? 'Ачаалж чадсангүй (' + esc(BWK.Lerr) + ')' : 'Ачаалж байна…') + '</p></div>';
  var Rr = R(), P = bwkProfit(Rr, BWK.biz, BWK.L, from, to), T = P.tot, f0 = function (v) { return fmt(Math.round(v)); };
  var roasT = T.ad > 0 && T.cost > 0 ? Math.round(T.ad / T.cost * 10) / 10 + '×' : 'тооцох боломжгүй';
  var K = '<div class="fn-kpis"><div class="fn-kpi"><small>Boost зардал</small><b>' + f0(T.cost) + '</b><small class="' + (T.u > 0.5 ? 'neg' : 'muted') + '" style="display:block">баталгаажаагүй ' + f0(T.u) + '</small></div>' +
    '<div class="fn-kpi"><small>Boost-той барааны борлуулалт</small><b>' + f0(T.sa) + '</b><small class="muted" style="display:block">boost явсан өдрүүдэд</small></div>' +
    '<div class="fn-kpi"><small>Нийт ашиг − шимтгэл</small><b>' + f0(T.gp - T.fee) + '</b></div>' +
    '<div class="fn-kpi"><small>Хувь нэмрийн ашиг</small><b' + (T.contrib < 0 ? ' class="neg"' : '') + '>' + f0(T.contrib) + '</b><small class="muted" style="display:block">ашиг − шимтгэл − boost</small></div>' +
    '<div class="fn-kpi"><small>Нэмэлт ашиг − boost</small><b' + (T.net < 0 ? ' class="neg"' : '') + '>' + f0(T.net) + '</b><small class="muted" style="display:block">өмнөх ижил үетэй харьцуулсан</small></div>' +
    '<div class="fn-kpi"><small>ROAS</small><b>' + roasT + '</b><small class="muted" style="display:block">зөвхөн рекламаас ирсэн нь баталгаатай борлуулалтаар</small></div></div>';
  var vd = function (r) { return r.run ? 'Явж байна' : (r.net >= 0 ? 'Ашигтай' : 'Ашиггүй') + (r.nc ? ' (өртөг дутуу)' : '') + (r.u > 0.5 ? ' (баталгаажаагүй)' : ''); };
  var rows = P.rows.map(function (r) {
    return '<tr><td>' + esc(r.item) + (r.multi ? '<br><small class="muted">' + r.multi + ' өдөр давхцсан boost — борлуулалт 1 удаа</small>' : '') + '</td><td class="n">' + r.days + '</td><td class="n nw">' + f0(r.cost) + (r.u > 0.5 ? '<br><small class="neg">баталг.үй ' + f0(r.u) + '</small>' : '') + '</td>' +
      '<td class="n">' + r0(r.q) + '</td><td class="n">' + r0(r.bd ? r.bq / r.bd * r.days : 0) + '</td><td class="n nw">' + f0(r.sa) + '</td><td class="n nw">' + f0(r.gp) + '</td><td class="n nw">' + f0(r.fee) + '</td>' +
      '<td class="n nw' + (r.contrib < 0 ? ' neg' : '') + '">' + f0(r.contrib) + '</td><td class="n nw' + (r.net < 0 ? ' neg' : '') + '">' + f0(r.net) + '</td><td class="n">' + (r.roas != null ? r.roas + '×' : '—') + '</td><td class="nw">' + vd(r) + '</td></tr>';
  }).join('') + (P.gen.cost ? '<tr><td>' + BWK_GEN + '<br><small class="muted">бараанд хуваагдаагүй</small></td><td></td><td class="n">' + f0(P.gen.cost) + '</td><td colspan="5"></td><td class="n neg">' + f0(-P.gen.cost) + '</td><td class="n neg">' + f0(-P.gen.cost) + '</td><td></td><td></td></tr>' : '');
  var tbl = '<div class="card rep"><h3 style="margin:0 0 6px">Бараа тус бүрээр</h3><div class="scroll"><table class="rep-t"><tr><th>Бараа</th><th class="n">Boost өдөр</th><th class="n">Зардал</th><th class="n">Зарсан</th><th class="n">Өмнөх үе (өдрийн дунджаар)</th>' +
    '<th class="n">Борлуулалт</th><th class="n">Нийт ашиг</th><th class="n">Шимтгэл</th><th class="n">Хувь нэмрийн ашиг</th><th class="n">Нэмэлт ашиг − boost</th><th class="n">ROAS</th><th>Дүгнэлт</th></tr>' +
    (rows || '<tr><td colspan="12" class="muted">Энэ хугацаанд boost алга.</td></tr>') +
    (P.rows.length ? '<tr class="tot"><td>Нийт</td><td></td><td class="n">' + f0(T.cost) + '</td><td class="n">' + r0(T.q) + '</td><td></td><td class="n">' + f0(T.sa) + '</td><td class="n">' + f0(T.gp) + '</td><td class="n">' + f0(T.fee) + '</td><td class="n">' + f0(T.contrib) + '</td><td class="n">' + f0(T.net) + '</td><td class="n">' + (T.ad > 0 && T.cost > 0 ? roasT : '—') + '</td><td></td></tr>' : '') + '</table></div>' +
    '<p class="muted" style="margin:6px 0 0">Борлуулалт = зөвхөн boost явсан өдрүүдэд тухайн барааны борлуулалт (бүх борлуулалтыг boost-ийн үр дүн гэж үзэхгүй). Нэг бараанд хэд хэдэн boost давхцвал өдөр-бараа түвшинд нэг л удаа тоологдож, тэр өдрийн зардал нийлнэ. ' +
    'Зардал = баталгаажсан бол Meta-ийн бодит, үгүй бол төлөвлөсөн (өдөр, бараанд тэнцүү хуваасан). Нийт ашиг = борлуулалт − өртөг (хөдөлгөөнт дундаж). Шимтгэл: StorePay 8%, пос 1%. Нэмэлт ашиг = boost-той өдрүүдийн ашиг − өмнөх ижил урттай boost-гүй үеийн өдрийн дундаж ашиг × өдөр. ' +
    'ROAS-ыг зөвхөн «fbclid / utm_source=facebook / Facebook рекламаас» тэмдэгтэй борлуулалтаар тооцно — одоогоор ийм тэмдэг ' + (T.ad > 0 ? 'бий' : 'алга') + '.</p></div>';
  var bk = P.buckets.map(function (g) {
    var lbl = BWK.gran === 'week' ? g.k.slice(5) + ' – ' + addDays(g.k, 6).slice(5) : g.k;
    return '<tr><td class="nw">' + lbl + '</td><td class="n">' + f0(g.cost) + (g.u > 0.5 ? ' <small class="neg">(' + f0(g.u) + ')</small>' : '') + '</td><td class="n">' + f0(g.sa) + '</td><td class="n">' + f0(g.gp - g.fee) + '</td><td class="n' + (g.gp - g.fee - g.cost < 0 ? ' neg' : '') + '">' + f0(g.gp - g.fee - g.cost) + '</td></tr>';
  }).join('');
  var per = '<div class="card rep"><h3 style="margin:0 0 6px">' + (BWK.gran === 'day' ? 'Өдрөөр' : BWK.gran === 'month' ? 'Сараар' : 'Долоо хоногоор') + ' (ерөнхий реклам орсон)</h3><div class="scroll"><table class="rep-t"><tr><th>Хугацаа</th><th class="n">Зардал (баталгаажаагүй)</th><th class="n">Борлуулалт</th><th class="n">Ашиг − шимтгэл</th><th class="n">Хувь нэмрийн ашиг</th></tr>' +
    (bk || '<tr><td colspan="5" class="muted">—</td></tr>') + '</table></div></div>';
  var sg = bwkSuggest(Rr, BWK.biz, BWK.L), ico = { go: '✅', wait: '⏳', stop: '⛔' };
  var sug = '<div class="card"><h3 style="margin:0 0 6px">Дараагийн долоо хоногийн санал</h3><small class="muted">Сүүлийн 4 долоо хоногийн тооцоогоор (AI биш). Шийдвэрийг удирдлага гаргана.</small>' +
    (sg.length ? '<ul style="margin:8px 0 0;padding-left:18px">' + sg.map(function (s) { return '<li>' + ico[s.k] + ' <b>' + esc(s.item) + '</b> — ' + esc(s.why) + '</li>'; }).join('') + '</ul>' : '<p class="muted">Сүүлийн 4 долоо хоногт бараатай boost алга.</p>') + '</div>';
  return head + K + '</div>' + tbl + per + sug;
}
