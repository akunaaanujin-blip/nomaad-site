// ═══════════ Boost удирдлага — Boost Control Center (v2, эзэн 2026-11-30) · «Boost-ийн ашиг» (хуучин тайлан) ═══════════
// Сервер: admin_boostwk (state · perf · recon · ai · metaStatus; бичилт: addLine · approve · reject · verify · cancelBoost · metaLink · rollover · pages).
// Энэ модуль журнал БИЧИХГҮЙ: төсөв батлах/хуваарилах нь зардал биш. Зардлыг нягтлан банкаар төлөхөд нэг удаа (Дт 7120; ажилтанд шилжүүлсэн бол Дт 1207 → тайлагнахад 7120).
// Бүх тооцоо (төсөв, хуваарилалт, бодит, борлуулалт, өртөг, ашиг, тулгалт) СЕРВЕР дээр — энд зөвхөн харуулна.
var BWK = { mon: '', biz: '', cbiz: '', d: null, key: '', err: '', busy: '', L: null, Lkey: '', Lerr: '', Lbusy: '', gran: 'week', f: { staff: '', item: '', st: '' }, rng: 'week', X: {}, Xkey: '', Xbusy: '' };
var BWK_GEN = 'Ерөнхий реклам', BWK_AD_RE = /fbclid|utm_source=(facebook|fb|ig|instagram)|facebook рекламаас|#fbad\b/i;   // рекламаас ирсэн нь баталгаатай борлуулалтын тэмдэг
function bwkMon(ds) { var t = new Date(ds + 'T00:00:00'), w = (t.getDay() + 6) % 7; return addDays(ds, -w); }
function bwkCos() { var cos = bstCos(); if (cos.indexOf(BWK.biz) < 0) BWK.biz = BST.biz !== 'all' && cos.indexOf(BST.biz) >= 0 ? BST.biz : cos[0] || ''; return cos; }
function bwkScope() { var cos = bstCos(); if (BWK.cbiz && cos.indexOf(BWK.cbiz) < 0) BWK.cbiz = ''; return BWK.cbiz ? [BWK.cbiz] : cos; }
function bwkGo(n) { BWK.mon = n ? addDays(BWK.mon, 7 * n) : bwkMon(todayStr()); render(); }
function bwkSetBiz(k) { BWK.biz = k; render(); }
function bwkSetC(k) { BWK.cbiz = k; render(); }
function bwkF(k, v) { BWK.f[k] = v; render(); }
function bwkRng(v) { BWK.rng = v; render(); }
function bwkRange() {   // борлуулалт/тулгалтын хугацаа
  var mon = BWK.mon, sun = addDays(mon, 6);
  if (BWK.rng === '4w') return [addDays(mon, -21), sun];
  if (BWK.rng === 'month') { var m = mon.slice(0, 7), nx = new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0); return [m + '-01', m + '-' + String(nx.getDate()).padStart(2, '0')]; }
  return [mon, sun];
}
function bwkLoad(force) {
  var key = BWK.mon + '|' + BWK.cbiz; if (!API_URL || BWK.busy === key || (!force && BWK.key === key)) return;
  BWK.busy = key;
  post({ type: 'admin_boostwk', op: 'state', mon: BWK.mon, biz: BWK.cbiz }, function (err, d) { BWK.busy = ''; BWK.key = key; BWK.err = err || ''; BWK.d = err ? null : d; render(); });
}
function bwkLoadX(force) {   // perf + recon дэлгүүр бүрээр (сервер тооцно)
  var rg = bwkRange(), sc = bwkScope(), key = rg.join('|') + '|' + sc.join(',');
  if (!API_URL || BWK.Xbusy === key || (!force && BWK.Xkey === key)) return;
  BWK.Xbusy = key; var X = {}, n = sc.length * 2, done = function () { if (--n > 0) return; BWK.Xbusy = ''; BWK.Xkey = key; BWK.X = X; render(); };
  if (!n) { BWK.Xbusy = ''; BWK.Xkey = key; BWK.X = {}; return; }
  sc.forEach(function (b) {
    X[b] = {};
    post({ type: 'admin_boostwk', op: 'perf', biz: b, from: rg[0], to: rg[1] }, function (err, d) { X[b].perf = err ? { err: err } : d; done(); });
    post({ type: 'admin_boostwk', op: 'recon', biz: b, from: rg[0], to: rg[1] }, function (err, d) { X[b].recon = err ? { err: err } : d; done(); });
  });
}
function bwkOp(body, msg, after) {
  body.type = 'admin_boostwk';
  post(body, function (err, d) {
    if (err) { toast({ past_week: 'Дууссан долоо хоногийн төсвийг өөрчлөхгүй', not_ended: 'Долоо хоног дуусаагүй байна', done: 'Аль хэдийн шийдсэн', nothing: 'Хуваарилаагүй үлдэгдэл алга',
      exists: 'Энэ долоо хоногт төсөв гаргасан байна', empty: 'Өмнөх долоо хоногт төсөв алга', fields: 'Талбараа шалгана уу', amount: 'Дутсан дүнгээс багагүй', verified: 'Баталгаажсан boost-ийг цуцлахгүй',
      kind: 'Энэ мөрийг цуцлахгүй', locked: 'Хугацаа хаагдсан (санхүүгийн тайлан)', role: 'Эрх хүрэхгүй', page: 'Пэйж буруу', state: 'Төлөв өөрчлөгдсөн — шинэчилнэ үү', not_started: 'Эхлээгүй Boost-д бодит зарцуулалт бичихгүй',
      meta_not_connected: 'Meta API холбогдоогүй — бодит зарцуулалтыг гараар баталгаажуулна', meta_verified: 'Meta API-аар баталгаажсан — зөвхөн эзэн засна' }[err] || 'Алдаа: ' + err); return; }
    if (after) after(d); toast(msg); BWK.L = null; BWK.Xkey = ''; bwkLoad(1);
  });
}
function bwkRate(d) {   // долоо хоногийн ханш: энэ долоо хоногийн эхний $ «Үндсэн» мөр → өмнөх долоо хоногийн
  var f = function (wk) { var l = d.lines.filter(function (x) { return x.week === wk && x.cur === 'USD' && x.rate > 0; }).sort(function (a, b) { return a.kind === 'Үндсэн' ? -1 : b.kind === 'Үндсэн' ? 1 : 0; })[0]; return l ? l.rate : 0; };
  return f(d.week.week) || f(d.prev.week) || 0;
}
function bwkJ7120(biz, from, to) {   // банкаар төлсөн сурталчилгааны зардал (журналын 7120), тулгалтын лавлагаа
  return r0((window.journal || []).reduce(function (a, e) { if (e.biz !== biz || e.date < from || e.date > to) return a; return a + (e.dr === '7120' ? Number(e.amount) || 0 : e.cr === '7120' ? -(Number(e.amount) || 0) : 0); }, 0));
}
function bwkStaffOf(d, biz) { return (d.staff || []).filter(function (s) { var b = String(s.biz || ''); return b === 'all' || b.split(',').map(function (x) { return x.trim(); }).indexOf(biz || BWK.biz) >= 0; }); }
// Олон дэлгүүрийн үзүүлэлтийг нэгтгэнэ (₮ үргэлж; $ — бүх дэлгүүрт ханш байвал)
function bwkAgg(ms) {
  var K = ['total', 'approved', 'allocated', 'actual', 'unverified', 'allocUnspent', 'available', 'unallocated', 'overrun', 'requested', 'short', 'paid', 'pending', 'boosts'], o = { usd: {} }, allU = ms.length && ms.every(function (m) { return m.usd; });
  K.forEach(function (k) { o[k] = ms.reduce(function (s, m) { return s + (Number(m[k]) || 0); }, 0); if (allU) o.usd[k] = Math.round(ms.reduce(function (s, m) { return s + (Number(m.usd[k]) || 0); }, 0) * 100) / 100; });
  if (!allU) o.usd = null; o.over = ms.reduce(function (s, m) { return s + (m.overBoosts || []).length; }, 0); o.states = ms.map(function (m) { return m.state; }); return o;
}
function bwkM(o, k) { return bxMoney(o.usd ? o.usd[k] : null, o[k], true); }
function bwkDelta(cur, prev) { if (!prev && !cur) return ''; var d = cur - prev; if (Math.abs(d) < 0.5) return '<span class="d">өмнөх 7 хоногтой ижил</span>'; return '<span class="d ' + (d > 0 ? 'up' : 'dn') + '">' + (d > 0 ? '▲ ' : '▼ ') + fmt(Math.abs(Math.round(d))) + ' өмнөх 7 хоногоос</span>'; }

function boostWkView() {
  if (!BWK.mon) BWK.mon = bwkMon(todayStr());
  var cos = bstCos(); if (!cos.length) return '<div class="bx"><div class="bx-empty">' + bxI('mega') + '<b>Boost хийдэг дэлгүүр алга</b></div></div>';
  if (!API_URL) return '<div class="bx"><div class="bx-empty">' + bxI('alert') + '<b>Серверийн холболт шаардлагатай</b></div></div>';
  bwkLoad(); var sc = bwkScope();
  var t = todayStr(), sun = addDays(BWK.mon, 6), ended = sun < t, isCur = BWK.mon === bwkMon(t), key = BWK.mon + '|' + BWK.cbiz, d = BWK.key === key ? BWK.d : null;
  var seg = '<div class="bx-seg">' + [['', 'Бүх дэлгүүр']].concat(cos.map(function (k) { return [k, bstName(k)]; })).map(function (o) { return '<button class="' + (BWK.cbiz === o[0] ? 'on' : '') + '" onclick="bwkSetC(\'' + o[0] + '\')">' + esc(o[1]) + '</button>'; }).join('') + '</div>';
  var nav = '<div class="bx-wk"><button class="bx-ib" onclick="bwkGo(-1)" aria-label="Өмнөх долоо хоног">' + bxI('left') + '</button><b>' + BWK.mon.slice(5) + ' – ' + sun.slice(5) + (d ? ' <small class="muted" style="font-weight:500">· ' + esc(d.week.week) + '</small>' : '') + '</b><button class="bx-ib" onclick="bwkGo(1)" aria-label="Дараагийн долоо хоног">' + bxI('right') + '</button></div>' +
    (isCur ? '<span class="bx-chip line">Энэ долоо хоног</span>' : '<button class="bx-btn ghost sm" onclick="bwkGo(0)">Энэ долоо хоног</button>');
  if (!d) return '<div class="bx"><div class="bx-head">' + nav + '<span class="sp"></span>' + seg + '</div><div class="bx-card muted">' + (BWK.key === key && BWK.err ? 'Ачаалж чадсангүй (' + esc(BWK.err) + '). <button class="bx-btn ghost sm" onclick="bwkLoad(1)">Дахин</button>' : 'Ачаалж байна…') + '</div></div>';
  bwkLoadX();
  var ms = d.metrics.filter(function (m) { return sc.indexOf(m.biz) >= 0; }), pms = d.prevMetrics.filter(function (m) { return sc.indexOf(m.biz) >= 0; }), A = bwkAgg(ms), P = bwkAgg(pms), wk = d.week.week;
  // ── Шүүлтүүр ──
  var allB = d.boosts.filter(function (b) { return sc.indexOf(b.biz) >= 0 && (b.week === wk || (b.start <= sun && b.end >= BWK.mon && b.status === 'Идэвхтэй')); });
  var staffL = {}, itemL = {}; allB.forEach(function (b) { staffL[b.staffId] = b.staff; b.items.forEach(function (i) { itemL[i] = 1; }); });
  var sel = function (k, label, opts) { return '<select aria-label="' + label + '" onchange="bwkF(\'' + k + '\', this.value)"><option value="">' + label + ': бүгд</option>' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (BWK.f[k] === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; };
  var filt = '<div class="bx-filters">' + bxI('filter') + sel('staff', 'Ажилтан', Object.keys(staffL).map(function (k) { return [k, staffL[k]]; })) + sel('item', 'Бараа', Object.keys(itemL).sort().map(function (k) { return [k, k]; })) +
    sel('st', 'Төлөв', [['active', 'Зөвшөөрсөн, явж буй'], ['pending', 'Батлах хүсэлт'], ['done', 'Төлөвлөсөн хугацаа дууссан'], ['cancelled', 'Цуцалсан, татгалзсан']]) +
    '<select aria-label="Борлуулалтын хугацаа" onchange="bwkRng(this.value)">' + [['week', 'Борлуулалт: энэ 7 хоног'], ['4w', 'Борлуулалт: сүүлийн 4 долоо хоног'], ['month', 'Борлуулалт: энэ сар']].map(function (o) { return '<option value="' + o[0] + '"' + (BWK.rng === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
    '<button class="bx-btn ghost sm" onclick="BWK.Xkey=\'\';bwkLoad(1)">' + bxI('refresh') + 'Шинэчлэх</button></div>';
  var B = allB.filter(function (b) { return (!BWK.f.staff || b.staffId === BWK.f.staff) && (!BWK.f.item || b.items.indexOf(BWK.f.item) >= 0) && (!BWK.f.st || b.group === BWK.f.st); }).sort(function (a, b) { return a.reg < b.reg ? 1 : -1; });
  // ── KPI ──
  var kp = function (lbl, v, extra, cls) { return '<div class="bx-kpi' + (cls ? ' ' + cls : '') + '"><small>' + lbl + '</small><b>' + v + '</b>' + (extra || '') + '</div>'; };
  var none = A.states.length && A.states.every(function (s) { return s === 'none'; });
  var K = '<div class="bx-kgrid">' +
    kp('Батлагдсан нийт төсөв', none ? '<span style="color:var(--bx-pend);font-size:16px">Төсөв батлагдаагүй</span>' : bwkM(A, 'total'), none ? '<em>' + sc.length + ' дэлгүүрт батлагдаагүй</em>' : bwkDelta(A.total, P.total)) +
    kp('Boost-д хуваарилсан', bwkM(A, 'allocated'), '<em>' + A.boosts + ' зөвшөөрсөн Boost</em>') +
    kp('Бодит зарцуулалт', bwkM(A, 'actual'), A.unverified ? '<em style="color:var(--bx-pend)">баталгаажаагүй ' + bwkM(A, 'unverified') + '</em>' : A.boosts ? '<em>бүгд баталгаажсан</em>' : '<em>Boost бүртгэгдээгүй</em>') +
    kp('Хуваарилсан, зарцуулаагүй', bwkM(A, 'allocUnspent'), '<em>хуваарилсан − бодит</em>') +
    kp('Хуваарилаагүй (боломжтой)', none ? '—' : bwkM(A, 'available'), none ? '<em>төсөв батлагдаагүй — ₮0 биш</em>' : bwkDelta(A.available, P.available)) +
    kp('Банкаар төлсөн', fmt(A.paid), '<em>журнал Дт 7120 · ' + BWK.mon.slice(5) + ' – ' + sun.slice(5) + '</em>') +
    kp('Батлах хүсэлт', A.pending ? A.pending + ' · ' + bwkM(A, 'requested') : '0', A.pending ? '<em style="color:var(--bx-pend)">дутуу ' + bwkM(A, 'short') + '</em>' : '<em>хүлээгдэж буй хүсэлт алга</em>', A.pending ? 'pend' : '') +
    kp('Төсөв хэтрэлт', A.overrun || A.over ? bwkM(A, 'overrun') : '0', A.over ? '<em style="color:var(--bx-bad)">' + A.over + ' Boost төсвөөсөө хэтэрсэн</em>' : '<em>хэтрэлт алга</em>', A.overrun || A.over ? 'warn' : '') + '</div>';
  // ── Дэлгүүр тус бүрийн төсөв + задаргааны график ──
  var srow = ms.map(function (m) {
    var u = m.usd, tot = u ? u.total : m.total, sp = u ? u.actual : m.actual, au = u ? u.allocUnspent : m.allocUnspent, ov = u ? u.overrun : m.overrun;
    return '<tr><td><b>' + esc(bstName(m.biz)) + '</b><br>' + bxStateChip(m.state) + (m.state !== 'none' && !m.rateOk && m.rate ? ' <span class="bx-chip wait" title="Энэ долоо хоногт $ ханш батлагдаагүй">ханш урьдчилсан</span>' : '') + '</td>' +
      '<td class="n">' + (m.state === 'none' ? '<span class="muted">—</span>' : bxMoney(u ? u.total : null, m.total, true)) + '</td><td class="n">' + bxMoney(u ? u.allocated : null, m.allocated, true) + '</td><td class="n">' + bxMoney(u ? u.actual : null, m.actual, true) + (m.unverified ? '<br><small style="color:var(--bx-pend)">баталг.үй ' + bxMoney(u ? u.unverified : null, m.unverified) + '</small>' : '') + '</td>' +
      '<td class="n">' + bxMoney(u ? u.allocUnspent : null, m.allocUnspent, true) + '</td><td class="n">' + bxMoney(u ? u.available : null, m.available, true) + '</td><td class="n">' + fmt(m.paid || 0) + '</td><td class="n">' + (m.pending ? '<span class="bx-chip wait">' + m.pending + '</span>' : '0') + '</td>' +
      '<td style="min-width:150px">' + (m.state === 'none' ? '<small class="muted">задаргаа алга</small>' : bxBar(tot, sp, au, ov, 1)) + '</td>' +
      '<td class="nw">' + (ended ? '' : '<button class="bx-btn sm" onclick="bwkBudgetDlg(\'' + m.biz + '\')">' + bxI('check') + (m.state === 'none' ? 'Төсөв батлах' : 'Төсөв нэмэх') + '</button>') + '</td></tr>';
  }).join('');
  var stores = '<div class="bx-card"><h3>' + bxI('wallet') + 'Дэлгүүр тус бүрийн долоо хоногийн төсөв <small>— Даваа гарагт удирдлага батална; дэлгүүр бүр тусдаа</small></h3><div class="bx-tw"><table class="bx-t"><tr><th>Дэлгүүр</th><th class="n">Батлагдсан</th><th class="n">Хуваарилсан</th><th class="n">Бодит</th><th class="n">Зарцуулаагүй</th><th class="n">Боломжтой</th><th class="n">Банкаар төлсөн</th><th class="n">Хүсэлт</th><th>Задаргаа</th><th></th></tr>' +
    (srow || '<tr><td colspan="10" class="muted">—</td></tr>') + '</table></div><div class="bx-leg" style="margin-top:8px"><span><i class="s"></i>Бодит</span><span><i class="a"></i>Хуваарилсан, зарцуулаагүй</span><span><i class="v"></i>Хуваарилаагүй</span><span><i class="o"></i>Хэтэрсэн</span></div></div>';
  // ── 6 долоо хоногийн чиг хандлага (SVG) ──
  var TW = {}; (d.trend || []).filter(function (x) { return sc.indexOf(x.biz) >= 0; }).forEach(function (x) { x.weeks.forEach(function (w) { var o = TW[w.week] = TW[w.week] || { week: w.week, mon: w.mon, total: 0, actual: 0, paid: 0 }; o.total += w.total; o.actual += w.actual; o.paid += w.paid; }); });
  var TL = Object.keys(TW).sort().map(function (k) { return TW[k]; }), mx = Math.max.apply(null, [1].concat(TL.map(function (w) { return Math.max(w.total, w.actual, w.paid); })));
  var W = 640, H = 190, pl = 56, pb = 26, cw = (W - pl - 10) / Math.max(1, TL.length), bw = Math.min(16, cw / 4.5), y = function (v) { return H - pb - (v / mx) * (H - pb - 12); };
  var svg = '<svg class="bx-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Сүүлийн 6 долоо хоногийн батлагдсан төсөв, бодит зарцуулалт, банкаар төлсөн дүн">' +
    [0, 0.5, 1].map(function (f) { var yy = y(mx * f); return '<line class="gl" x1="' + pl + '" x2="' + (W - 6) + '" y1="' + yy + '" y2="' + yy + '"/><text x="' + (pl - 6) + '" y="' + (yy + 4) + '" text-anchor="end">' + (mx * f >= 1e6 ? Math.round(mx * f / 1e5) / 10 + 'сая' : Math.round(mx * f / 1e3) + 'мян') + '</text>'; }).join('') +
    TL.map(function (w, i) { var x0 = pl + i * cw + cw / 2 - bw * 1.6; return [['total', 'var(--bx-alloc)'], ['actual', 'var(--bx-spent)'], ['paid', 'var(--bx-deco)']].map(function (s, j) { var v = w[s[0]], yy = y(v); return '<rect x="' + (x0 + j * (bw + 2)) + '" y="' + yy + '" width="' + bw + '" height="' + Math.max(0, H - pb - yy) + '" rx="2" style="fill:' + s[1] + '"><title>' + w.week + ' · ' + { total: 'Батлагдсан', actual: 'Бодит', paid: 'Банкаар төлсөн' }[s[0]] + ' ' + fmt(v) + '</title></rect>'; }).join('') +
      '<text x="' + (pl + i * cw + cw / 2) + '" y="' + (H - 8) + '" text-anchor="middle"' + (w.mon === BWK.mon ? ' style="font-weight:700;fill:var(--bx-text)"' : '') + '>' + w.mon.slice(5) + '</text>'; }).join('') + '</svg>';
  var trend = '<div class="bx-card"><h3>' + bxI('chart') + 'Сүүлийн 6 долоо хоног <small>₮</small></h3>' + svg + '<div class="bx-leg"><span><i class="a"></i>Батлагдсан төсөв</span><span><i class="s"></i>Бодит зарцуулалт</span><span><i style="background:var(--bx-deco)"></i>Банкаар төлсөн (Дт 7120)</span></div></div>';
  // ── Батлах хүсэлт ──
  var RQ = (d.requests || []).filter(function (b) { return sc.indexOf(b.biz) >= 0; });
  var reqs = '<div class="bx-card"><h3>' + bxI('clock') + 'Батлах хүсэлт <small>' + RQ.length + '</small></h3>' + (RQ.length ? RQ.map(function (b) {
    var id = esc(JSON.stringify(b.id));
    return '<div class="bx-req"><div class="bx-thumb">' + bxMono(b.items[0]) + '</div><div class="g"><b>' + esc(b.items.join(', ')) + '</b><small>' + esc(bstName(b.biz)) + ' · ' + esc(b.staff) + ' · ' + b.start.slice(5) + ' – ' + b.end.slice(5) + ' (' + b.days + ' хоног) · ' + esc(b.week) + '</small></div>' +
      '<div style="text-align:right"><b>' + bxMoney(b.usd, b.mnt) + '</b><small class="muted" style="display:block">дутуу ' + (b.cur === 'USD' && b.rate ? bxUsd(b.short / b.rate) + ' · ' : '') + fmt(b.short) + '</small></div>' +
      '<div class="bx-acts"><button class="bx-btn sm" onclick="bwkApprove(' + id + ')">' + bxI('check') + 'Батлах</button><button class="bx-btn ghost sm" onclick="bwkReject(' + id + ')">Татгалзах</button></div></div>';
  }).join('') : '<div class="bx-empty" style="padding:16px">' + bxI('check') + '<b>Хүлээгдэж буй хүсэлт алга</b>Ажилтны Boost төсөвт багтсан эсвэл шийдэгдсэн.</div>') + '</div>';
  // ── Boost бүртгэл ──
  var PR = {}; sc.forEach(function (b) { var p = (BWK.X[b] || {}).perf; (p && p.rows || []).forEach(function (r) { PR[r.id] = r; }); });
  var brows = B.map(function (b) {
    var id = esc(JSON.stringify(b.id)), pr = PR[b.id], ver = b.verifiedOk, acts = [];
    if (b.status === 'Хүлээгдэж') acts.push('<button class="bx-btn sm" onclick="bwkApprove(' + id + ')">Батлах</button>', '<button class="bx-btn ghost sm" onclick="bwkReject(' + id + ')">Татгалзах</button>');
    if (b.status === 'Идэвхтэй' && !ver && b.start <= t) acts.push('<button class="bx-btn sm" onclick="bwkVerify(' + id + ')">Бодит зарцуулалт</button>');
    if (b.status === 'Идэвхтэй') acts.push('<button class="bx-btn ghost sm" onclick="bwkMetaLink(' + id + ')">' + bxI('meta') + 'Meta ID</button>');
    if ((b.status === 'Идэвхтэй' || b.status === 'Хүлээгдэж') && !ver) acts.push('<button class="bx-btn danger sm" onclick="bwkCancelBoost(' + id + ')">Цуцлах</button>');
    var lk = (/^https?:\/\//.test(b.link) ? '<a href="' + esc(b.link) + '" target="_blank" rel="noopener noreferrer">' + bxI('link') + 'пост</a> ' : '') + (b.img ? '<a href="#" onclick="bwkImg(' + id + ');return false">' + bxI('image') + 'зураг</a>' : '');
    return '<tr><td class="nw"><small>' + esc(String(b.reg).slice(5, 16)) + '</small>' + (b.week !== wk ? '<br><small>' + esc(b.week) + '-ийн төсвөөс</small>' : '') + '</td><td>' + esc(b.staff) + '<br><small>' + esc(bstName(b.biz)) + '</small></td>' +
      '<td style="min-width:150px"><b>' + esc(b.items.join(', ')) + '</b>' + (b.productId ? '<br><small>' + esc(b.productId) + '</small>' : '') + (lk ? '<br><small>' + lk + '</small>' : '') + '</td>' +
      '<td class="nw">' + b.start.slice(5) + ' – ' + b.end.slice(5) + '<br><small>' + b.days + ' хоног · өдөрт ' + (b.usd != null ? bxUsd(b.daily) : fmt(b.dailyMnt)) + '</small></td>' +
      '<td class="n">' + bxMoney(b.usd, b.mnt) + (b.usd != null ? '<br><small>' + fmt(b.mnt) + '</small>' : '') + '</td>' +
      '<td class="n">' + (ver ? bxMoney(b.spentUsd, b.spentMnt) + '<br><small>' + esc(b.actualSrc) + '</small>' + (b.over ? '<br><small class="neg">хэтэрсэн</small>' : '<br><small>үлд. ' + (b.leftUsd != null ? bxUsd(b.leftUsd) : fmt(b.leftMnt)) + '</small>') : '<small style="color:var(--bx-pend)">баталгаажаагүй</small>') + '</td>' +
      '<td><div class="bx-chips">' + bxStatusChip(b) + bxPhaseChip(b) + (b.status === 'Идэвхтэй' ? bxMetaChip(b) : '') + '</div>' + (b.decision ? '<small>' + esc(b.decision) + '</small>' : '') + '</td>' +
      '<td class="n nw">' + (pr && pr.started ? pr.during.q + ' ш<br><small>' + fmt(pr.during.net) + '</small>' : '<small>—</small>') + '</td><td><div class="bx-acts">' + acts.join('') + '</div></td></tr>';
  }).join('');
  var boosts = '<div class="bx-card"><h3>' + bxI('mega') + 'Boost бүртгэл <small>' + B.length + (B.length !== allB.length ? ' / ' + allB.length : '') + ' · ' + esc(wk) + '</small></h3><div class="bx-tw"><table class="bx-t"><tr><th>Бүртгэсэн</th><th>Ажилтан</th><th>Бараа</th><th>Хугацаа</th><th class="n">Төсөв</th><th class="n">Бодит / үлдэгдэл</th><th>Төлөв</th><th class="n">Борлуулалт</th><th></th></tr>' +
    (brows || '<tr><td colspan="9"><div class="bx-empty" style="padding:16px;border:0">' + bxI('inbox') + '<b>Энэ шүүлтүүрээр Boost алга</b></div></td></tr>') + '</table></div>' +
    '<p class="muted" style="margin:8px 0 0;font-size:12.5px">«Зөвшөөрсөн» = дотоод системд төсөв хуваарилсан (Meta дээр эхэлсэн гэсэн үг биш). «Бодит зарцуулалт» = Meta Ads Manager-ийн Amount spent — Meta API холбогдоогүй үед нягтлан/удирдлага гараар оруулна. Төлөвлөсөн хоног дууссан ≠ Meta зар дууссан.</p></div>';
  // ── Ажилтан тус бүрээр ──
  var SG = {}; allB.forEach(function (b) { var o = SG[b.staffId] = SG[b.staffId] || { n: b.staff, c: 0, alloc: 0, act: 0, unv: 0, pend: 0, biz: {} }; o.biz[bstName(b.biz)] = 1; if (b.status === 'Идэвхтэй') { o.c++; o.alloc += b.mnt; if (b.verifiedOk) o.act += b.spentMnt; else o.unv += b.mnt; } if (b.status === 'Хүлээгдэж') o.pend++; });
  var staffT = '<div class="bx-card"><h3>' + bxI('user') + 'Ажилтан тус бүрийн Boost <small>' + esc(wk) + '</small></h3><div class="bx-tw"><table class="bx-t"><tr><th>Ажилтан</th><th>Дэлгүүр</th><th class="n">Зөвшөөрсөн</th><th class="n">Хуваарилсан</th><th class="n">Бодит</th><th class="n">Баталгаажаагүй</th><th class="n">Хүсэлт</th></tr>' +
    (Object.keys(SG).map(function (k) { var o = SG[k]; return '<tr><td>' + esc(o.n) + '</td><td><small>' + esc(Object.keys(o.biz).join(', ')) + '</small></td><td class="n">' + o.c + '</td><td class="n">' + fmt(o.alloc) + '</td><td class="n">' + fmt(o.act) + '</td><td class="n">' + (o.unv ? '<span style="color:var(--bx-pend)">' + fmt(o.unv) + '</span>' : '0') + '</td><td class="n">' + o.pend + '</td></tr>'; }).join('') ||
      '<tr><td colspan="7" class="muted">Энэ долоо хоногт Boost бүртгэгдээгүй.</td></tr>') + '</table></div></div>';
  return '<div class="bx"><div class="bx-head">' + nav + '<span class="sp"></span>' + seg + '</div><div class="bx-card" style="padding:12px 16px">' + filt + '</div>' + K +
    '<div style="height:12px"></div>' + reqs + stores + '<div class="bx-two">' + trend + bwkPerfCard(sc, true) + '</div>' + boosts + bwkPerfCard(sc) + bwkReconCard(sc) + '<div class="bx-two">' + staffT + bwkMetaCard(d) + '</div>' +
    bwkLinesCard(d, ended) + '</div>';
}
// ── Бараа тус бүрийн Boost — борлуулалт, ашиг (сервер: perf) ──
function bwkPerfCard(sc, summary) {
  var rg = bwkRange(), ld = BWK.Xkey !== rg.join('|') + '|' + sc.join(','), PRS = [], T = { net: 0, ret: 0, q: 0, gp: 0, spend: 0, spendUnv: 0, prov: false, unknown: 0, roasV: 0, roasS: 0, att: 0, roi: [] };
  sc.forEach(function (b) { var p = (BWK.X[b] || {}).perf; if (!p || p.err) return; (p.products || []).forEach(function (x) { x.biz = b; PRS.push(x); });
    var t = p.totals; if (!t) return; T.net += t.net; T.ret += t.ret; T.q += t.q; T.gp += t.gp; T.spend += t.spend; T.spendUnv += t.spendUnv; if (t.prov) T.prov = true; T.unknown += t.unknown;
    (p.rows || []).forEach(function (r) { if (r.roas != null) { T.roasV += r.metaValue; T.roasS += r.metaSpend; T.att++; } }); if (t.roi != null) T.roi.push(t.roi); });
  var roas = T.roasS > 0 ? Math.round(T.roasV / T.roasS * 100) / 100 + '×' : null, roi = T.roi.length === sc.length && T.roi.length ? T.roi.reduce(function (a, b) { return a + b; }, 0) / T.roi.length : null;
  var lbl = { week: 'энэ долоо хоног', '4w': 'сүүлийн 4 долоо хоног', month: 'энэ сар' }[BWK.rng];
  if (summary) {
    var kp = function (l, v, e, c) { return '<div class="bx-kpi"' + (c ? ' style="grid-column:span 2"' : '') + '><small>' + l + '</small><b>' + v + '</b>' + (e ? '<em>' + e + '</em>' : '') + '</div>'; };
    return '<div class="bx-card"><h3>' + bxI('trend') + 'Борлуулалт ба үр өгөөж <small>' + lbl + ' · ' + rg[0].slice(5) + ' – ' + rg[1].slice(5) + '</small></h3>' + (ld ? '<p class="muted">Тооцож байна…</p>' :
      '<div class="bx-kpis" style="grid-template-columns:repeat(2,minmax(0,1fr))">' + kp('Boost-той барааны борлуулалт', fmt(T.net), 'буцаалт ' + fmt(T.ret) + ' хассан · ' + T.q + ' ш') +
      kp('Нийт ашиг', fmt(T.gp) + (T.prov || T.unknown ? ' <span class="bx-chip wait">урьдчилсан</span>' : ''), T.unknown ? T.unknown + ' барааны өртөг тодорхойгүй — ашигт ороогүй' : T.prov ? 'зарим өртөг баталгаажаагүй' : 'баталгаатай өртгөөр') +
      kp('Маркетингийн зардал', fmt(T.spend), T.spendUnv ? 'үүнээс баталгаажаагүй (төлөвлөсөн) ' + fmt(T.spendUnv) : 'бүгд баталгаажсан бодит') +
      kp('Баталгаатай ROAS', roas || '<span style="font-size:14px;color:var(--bx-pend)">Баталгаажаагүй</span>', roas ? T.att + ' Boost-ийн Meta attribution' : 'Meta attribution алга — зохиомлоор тооцохгүй') +
      kp('Баталгаатай маркетингийн үр өгөөж', roi != null ? Math.round(roi * 10) / 10 + '%' : '<span style="font-size:14px;color:var(--bx-pend)">Баталгаажаагүй</span>', roi != null ? '(attribution × ашгийн хувь − зардал) ÷ зардал' : 'Meta attribution + баталгаатай өртөг шаардлагатай', 1) + '</div>' +
      '<p class="muted" style="margin:8px 0 0;font-size:12px">Boost явсан хугацааны бүх борлуулалтыг рекламын үр дүн гэж тооцохгүй — өмнөх ижил урттай үетэй харьцуулна.</p>') + '</div>';
  }
  var rows = PRS.filter(function (p) { return !BWK.f.item || p.item === BWK.f.item; }).map(function (p) {
    var cs = { confirmed: '<span class="bx-chip ok">баталгаатай</span>', provisional: '<span class="bx-chip wait">урьдчилсан</span>', unknown: '<span class="bx-chip bad">тодорхойгүй</span>', none: '—' }[p.costStatus];
    return '<tr><td><b>' + esc(p.item) + '</b>' + (p.productId ? '<br><small>' + esc(p.productId) + '</small>' : '') + '</td><td>' + esc(bstName(p.biz)) + '</td><td class="n">' + p.boosts + '</td><td class="n">' + p.boostDays + '</td>' +
      '<td class="n">' + fmt(p.pre) + '</td><td class="n">' + fmt(p.net) + '</td><td class="n">' + p.q + '</td><td class="n">' + (p.ret ? '<span class="neg">' + fmt(p.ret) + '</span>' : '0') + '</td>' +
      '<td class="n">' + (p.change == null ? '<small>—</small>' : '<span class="' + (p.change >= 0 ? 'pos' : 'neg') + '">' + (p.change > 0 ? '+' : '') + p.change + '%</span>') + '</td><td>' + cs + '</td>' +
      '<td class="n">' + (p.gp == null ? '<small>тооцоогүй</small>' : fmt(p.gp) + (p.gpProvisional ? '<br><small>урьдчилсан</small>' : '')) + '</td><td class="n">' + fmt(p.spend) + (p.spendUnv ? '<br><small style="color:var(--bx-pend)">баталг.үй ' + fmt(p.spendUnv) + '</small>' : '') + '</td>' +
      '<td class="n">' + (p.afterBoost == null ? '<small>—</small>' : '<span class="' + (p.afterBoost >= 0 ? 'pos' : 'neg') + '">' + fmt(p.afterBoost) + '</span>') + '</td></tr>';
  }).join('');
  return '<div class="bx-card"><h3>' + bxI('box') + 'Бараа тус бүрийн Boost — борлуулалт, ашиг <small>' + lbl + ' · сервер дээр тооцсон</small></h3>' + (ld ? '<p class="muted">Тооцож байна…</p>' :
    '<div class="bx-tw"><table class="bx-t"><tr><th>Бараа</th><th>Дэлгүүр</th><th class="n">Boost</th><th class="n">Boost өдөр</th><th class="n">Өмнөх үе</th><th class="n">Boost үе (цэвэр)</th><th class="n">Тоо</th><th class="n">Буцаалт</th><th class="n">Өөрчлөлт</th><th>Өртөг</th><th class="n">Нийт ашиг</th><th class="n">Boost зардал</th><th class="n">Ашиг − Boost</th></tr>' +
    (rows || '<tr><td colspan="13"><div class="bx-empty" style="padding:16px;border:0">' + bxI('box') + '<b>Энэ хугацаанд бараатай Boost алга</b></div></td></tr>') + '</table></div>' +
    '<p class="muted" style="margin:8px 0 0;font-size:12.5px">Өмнөх үе = Boost эхлэхээс өмнөх ижил тооны өдөр. Цэвэр = борлуулалт − буцаалт. Давхцсан Boost-той барааны борлуулалт өдөр бүр НЭГ л удаа тоологдоно. Өртөг = орлогын баримтын жигнэсэн дундаж; өртөггүй орлоготой бол ашиг «урьдчилсан», огт өртөггүй бол тооцохгүй (85% таамаглахгүй). Зардал = баталгаажсан бодит, үгүй бол төлөвлөсөн (тэмдэглэсэн).</p>') + '</div>';
}
// ── Санхүү: төсөв ≠ бодит зардал ≠ банкаар төлсөн; тулгалт ──
function bwkReconCard(sc) {
  var rg = bwkRange(), ld = BWK.Xkey !== rg.join('|') + '|' + sc.join(','), lbl = { week: 'энэ долоо хоног', '4w': 'сүүлийн 4 долоо хоног', month: 'энэ сар' }[BWK.rng], unv = [], lines = [];
  var rows = sc.map(function (b) {
    var r = (BWK.X[b] || {}).recon; if (!r || r.err) return '';
    (r.unverifiedEnded || []).forEach(function (u) { u.biz = b; unv.push(u); }); (r.lines || []).forEach(function (j) { j.biz = b; lines.push(j); });
    var chip = r.match === 'matched' ? '<span class="bx-chip ok">' + bxI('check') + 'Тулгагдсан</span>' : r.match === 'diff' ? '<span class="bx-chip wait">' + bxI('alert') + 'Зөрүүтэй</span>' : '<span class="bx-chip line">Мэдээлэл алга</span>';
    return '<tr><td><b>' + esc(bstName(b)) + '</b></td><td class="n">' + fmt(r.budget) + '</td><td class="n">' + fmt(r.verified) + '</td><td class="n">' + fmt(r.paid) + '</td><td class="n">' + fmt(r.advance) + '</td><td class="n' + (r.diff ? ' neg' : '') + '">' + fmt(r.diff) + '</td><td>' + chip + '</td></tr>';
  }).join('');
  return '<div class="bx-card"><h3>' + bxI('bank') + 'Санхүү ба банкны тулгалт <small>' + lbl + ' · ' + rg[0].slice(5) + ' – ' + rg[1].slice(5) + '</small></h3>' + (ld ? '<p class="muted">Тооцож байна…</p>' :
    '<div class="bx-tw"><table class="bx-t"><tr><th>Дэлгүүр</th><th class="n">Хуваарилсан төсөв</th><th class="n">Бодит (баталгаажсан)</th><th class="n">Банкаар төлсөн (Дт 7120)</th><th class="n">Ажилтанд шилжүүлсэн (Дт 1207)</th><th class="n">Зөрүү (төлсөн − бодит)</th><th>Төлөв</th></tr>' +
    (rows || '<tr><td colspan="7" class="muted">—</td></tr>') + '</table></div>' +
    (unv.length ? '<div class="bx-note warn">' + bxI('alert') + '<span><b>' + unv.length + ' дууссан Boost-ийн бодит зарцуулалт баталгаажаагүй:</b> ' + unv.slice(0, 8).map(function (u) { return esc(u.items.join(', ')) + ' (' + esc(u.staff) + ', ' + u.end.slice(5) + ')'; }).join(' · ') + '</span></div>' : '') +
    (lines.length ? '<details style="margin-top:8px"><summary class="muted" style="cursor:pointer;font-size:13px">Журналын мөрүүд (' + lines.length + ')</summary><div class="bx-tw"><table class="bx-t"><tr><th>Огноо</th><th>Дэлгүүр</th><th>Дт / Кт</th><th class="n">Дүн</th><th>Утга</th></tr>' +
      lines.map(function (j) { return '<tr><td class="nw">' + j.date + '</td><td>' + esc(bstName(j.biz)) + '</td><td class="nw">' + esc(j.dr) + ' / ' + esc(j.cr) + '</td><td class="n">' + fmt(j.amount) + '</td><td><small>' + esc(j.desc) + (j.partner ? ' · ' + esc(j.partner) : '') + '</small></td></tr>'; }).join('') + '</table></div></details>' : '') +
    '<div class="bx-note">' + bxI('info') + '<span>Төсөв батлах, Boost-д хуваарилах нь <b>зардал биш</b> — журнал бичигдэхгүй. Зардал зөвхөн бодит төлбөрөөр (нягтлангийн баталсан дүрэм A): Meta-д шууд төлсөн → Дт 7120; ажилтанд шилжүүлсэн → Дт 1207 (урьдчилгаа), тайлагнахад 7120. Meta сарын нэхэмжлэхээр суутгадаг тул долоо хоногоор зөрөх нь хэвийн — сарын эцэст тулгана. ₮ = батлах үеийн $ ханшаар.</span></div>') + '</div>';
}
function bwkMetaCard(d) {
  var c = d.meta && d.meta.connected;
  return '<div class="bx-card"><h3>' + bxI('meta') + 'Meta Marketing API ' + (c ? '<span class="bx-chip ok">Холбогдсон</span>' : '<span class="bx-chip line">Холбогдоогүй</span>') + '</h3>' +
    (c ? '<p style="margin:0 0 8px;font-size:13px">Boost-д Meta-ийн Campaign / Ad set / Ad ID холбосон бол зарцуулалт, төлөв, impressions, clicks, purchase-ийг татна. Зар дууссан үед л бодит гэж баталгаажина.</p><button class="bx-btn" onclick="bwkOp({op:\'metaSync\'},\'Meta-аас татлаа\')">' + bxI('refresh') + 'Meta-аас татах</button>'
      : '<p style="margin:0 0 6px;font-size:13px">Одоогоор бодит зарцуулалтыг <b>нягтлан/удирдлага гараар</b> баталгаажуулна (Boost бүртгэл → «Бодит зарцуулалт»). Ажилтанд нэмэлт бүртгэл үүсэхгүй. Meta дээр Boost эхэлсэн эсэхийг систем мэдэхгүй тул «эхэлсэн» гэж харуулахгүй.</p>' +
        '<p class="muted" style="margin:0;font-size:12.5px">Холбоход: Meta Business → системийн хэрэглэгч → <b>ads_read</b> эрхтэй токен; зарын данс <b>act_…</b>. Нууц түлхүүрийг зөвхөн серверийн Script Properties-д (META_TOKEN, META_AD_ACCOUNT) — вэбэд хадгалахгүй. Meta API үнэгүй; төлбөртэй үйлчилгээ асаахгүй.</p>') + '</div>';
}
function bwkLinesCard(d, ended) {   // долоо хоногийн төсвийн мөрүүд (батласан, нэмэлт, шилжүүлсэн), пэйж, үлдэгдэл шилжүүлэх
  var wk = d.week.week, sc = bwkScope(), L = d.lines.filter(function (l) { return l.week === wk && sc.indexOf(l.biz) >= 0; });
  var rows = L.map(function (l) {
    var canX = !ended && (l.kind === 'Үндсэн' || (l.kind === 'Нэмэлт' && !l.ref));
    return '<tr><td class="nw">' + esc(l.kind) + '</td><td>' + esc(bstName(l.biz)) + '</td><td>' + esc(l.page || '—') + '</td><td>' + esc(l.staff || 'Бүх ажилтан') + '</td><td class="n nw">' + (l.cur === 'USD' ? bxUsd(l.amount) + ' <small>× ' + fmt(l.rate) + '</small>' : '') + '</td>' +
      '<td class="n nw' + (l.mnt < 0 ? ' neg' : '') + '">' + fmt(l.mnt) + '</td><td><small>' + esc(l.note) + '</small></td><td class="nw"><small>' + esc(l.by) + ' ' + esc(String(l.at).slice(5)) + '</small></td>' +
      '<td>' + (canX ? '<button class="bx-btn ghost sm" onclick="bwkCancelLine(' + esc(JSON.stringify(l.id)) + ')">Цуцлах</button>' : '') + '</td></tr>';
  }).join('');
  var roll = '';
  if (ended && BWK.cbiz) {
    var m = (d.metrics.filter(function (x) { return x.biz === BWK.cbiz; })[0] || {}), done = L.some(function (l) { return l.biz === BWK.cbiz && (l.kind === 'Хүчингүй' || (l.kind === 'Шилжүүлсэн' && l.mnt < 0)); });
    roll = done ? '<p class="muted">Хуваарилаагүй үлдэгдлийг шийдсэн.</p>' : m.unallocated > 0 ? '<div class="bx-acts" style="margin-top:10px;align-items:center"><span>Долоо хоног дууссан — хуваарилаагүй <b>' + fmt(m.unallocated) + '</b>:</span><button class="bx-btn sm" onclick="bwkRoll(\'carry\')">Дараагийн долоо хоног руу шилжүүлэх</button><button class="bx-btn ghost sm" onclick="bwkRoll(\'void\')">Хүчингүй болгох</button></div>' : '';
  }
  var pages = BWK.cbiz ? '<div class="bx-filters" style="margin-top:12px"><span style="font-size:13px">Facebook пэйж — ' + esc(bstName(BWK.cbiz)) + ':</span><input id="bwkPages" value="' + esc(((d.pages || {})[BWK.cbiz] || []).join(', ')) + '" placeholder="Пэйжийн нэр, таслалаар" style="flex:1;max-width:none"><button class="bx-btn ghost sm" onclick="bwkSavePages()">Хадгалах</button></div>' : '';
  return '<div class="bx-card"><h3>' + bxI('wallet') + 'Төсвийн мөрүүд <small>' + esc(wk) + ' · батласан, нэмэлт, шилжүүлсэн</small></h3><div class="bx-tw"><table class="bx-t"><tr><th>Төрөл</th><th>Дэлгүүр</th><th>Пэйж</th><th>Ажилтан</th><th class="n">$</th><th class="n">₮</th><th>Тайлбар</th><th>Хэн</th><th></th></tr>' +
    (rows || '<tr><td colspan="9" class="muted">Энэ долоо хоногт төсөв батлагдаагүй.</td></tr>') + '</table></div>' + roll + pages + '</div>';
}
// ── Цонхнууд ──
function bwkBudgetDlg(biz) {
  var d = BWK.d, prev = d.lines.filter(function (l) { return l.week === d.prev.week && l.biz === biz && l.kind === 'Үндсэн'; }), pu = prev.reduce(function (s, l) { return s + (l.cur === 'USD' ? l.amount : 0); }, 0);
  var rate = bwkRate(d), m = d.metrics.filter(function (x) { return x.biz === biz; })[0] || {}, has = m.state && m.state !== 'none', staff = bwkStaffOf(d, biz), pages = (d.pages || {})[biz] || [];
  gOpen('<div class="bx bx-form"><h2 style="margin:0 0 4px">' + esc(bstName(biz)) + ' — ' + esc(d.week.week) + ' төсөв</h2><p class="muted" style="margin:0">' + d.week.mon + ' – ' + d.week.sun + ' · ' + (has ? 'одоо батлагдсан ' + bxMoney(m.usd ? m.usd.total : null, m.total, true) : 'батлагдаагүй') + '</p>' +
    '<label>Төрөл</label><select id="bwkKind"><option value="Үндсэн"' + (has ? '' : ' selected') + '>Үндсэн (Даваа гарагийн)</option><option value="Нэмэлт"' + (has ? ' selected' : '') + '>Нэмэлт</option></select>' +
    '<label>Төсөв (USD)</label><div class="bx-in"><span>$</span><input id="bwkAmt" type="number" min="0" step="0.01" value="' + (pu && !has ? pu : '') + '" placeholder="0"></div>' +
    '<label>Ханш (₮ / $1)</label><input id="bwkRate" type="number" min="0" step="0.01" value="' + (rate || '') + '">' +
    (staff.length ? '<label>Ажилтан <small>(заавал биш — хоосон бол дэлгүүрийн бүх ажилтан)</small></label><select id="bwkStaff"><option value="">Бүх ажилтан</option>' + staff.map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(s.name) + '</option>'; }).join('') + '</select>' : '') +
    (pages.length ? '<label>Пэйж <small>(заавал биш)</small></label><select id="bwkPage"><option value="">Бүх пэйж</option>' + pages.map(function (p) { return '<option>' + esc(p) + '</option>'; }).join('') + '</select>' : '') +
    '<label>Тайлбар</label><input id="bwkNote" placeholder="Жишээ: 12-р сарын эхний долоо хоног">' +
    '<div class="bx-note">' + bxI('info') + '<span>Төсөв батлах нь зардал биш — журнал бичигдэхгүй. $0 баталбал «$0 баталсан» гэж харагдана (батлагдаагүйгээс ялгаатай).</span></div>' +
    '<div class="bx-foot"><button class="bx-btn" onclick="bwkAddLine(\'' + biz + '\')">' + bxI('check') + 'Батлах</button>' + (!has ? '<button class="bx-btn ghost" onclick="bwkAddLine(\'' + biz + '\', 1)">$0 батлах</button>' : '') +
    (!has && prev.length ? '<button class="bx-btn ghost" onclick="gClose();bwkOp({op:\'copyPrev\',mon:BWK.mon,biz:\'' + biz + '\'},\'Өмнөх долоо хоногийн төсвийг хуулав\')">Өмнөх долоо хоногийнхыг хуулах (' + bxUsd(pu) + ')</button>' : '') +
    '<button class="bx-btn ghost" onclick="gClose()">Болих</button></div></div>');
}
function bwkAddLine(biz, zero) {
  var amt = zero ? 0 : Number($('bwkAmt').value), rate = Number($('bwkRate').value), kind = zero ? 'Үндсэн' : $('bwkKind').value;
  if (!zero && !(amt > 0)) return toast('Төсвөө ($) бичнэ үү'); if (amt > 0 && !(rate > 0)) return toast('Ханш (₮/$) бичнэ үү');
  gClose(); bwkOp({ op: 'addLine', mon: BWK.mon, biz: biz, kind: kind, cur: 'USD', amount: amt, rate: rate || 0, page: $('bwkPage') ? $('bwkPage').value : '', staffId: $('bwkStaff') ? $('bwkStaff').value : '', note: $('bwkNote') ? $('bwkNote').value.trim() : '' }, zero ? '$0 төсөв баталлаа' : 'Төсөв батлагдлаа');
}
function bwkCancelLine(id) { ptConfirm('Төсвийн мөрийг цуцлах уу? Мөр «Цуцалсан» болж тооцоонд орохгүй (устгахгүй, түүхэнд үлдэнэ).', function () { bwkOp({ op: 'cancelLine', id: id }, 'Цуцлав'); }, { danger: true, ok: 'Цуцлах' }); }
function bwkReasonDlg(title, txt, btn, fn) {
  gOpen('<div class="bx bx-form"><h2 style="margin:0 0 4px">' + title + '</h2><p class="muted" style="margin:0">' + txt + '</p><label>Шалтгаан <small>(заавал биш)</small></label><input id="bwkWhy" maxlength="80">' +
    '<div class="bx-foot"><button class="bx-btn danger" id="bwkWhyGo">' + btn + '</button><button class="bx-btn ghost" onclick="gClose()">Болих</button></div></div>');
  $('bwkWhyGo').onclick = function () { var r = $('bwkWhy').value.trim(); gClose(); fn(r); };
}
function bwkCancelBoost(id) { bwkReasonDlg('Boost цуцлах уу?', 'Ажилтан алдаатай бүртгэсэн эсвэл Boost явуулаагүй үед. Төсөв нь чөлөөлөгдөнө. Бодит зарцуулалт баталгаажсан бол цуцлахгүй.', 'Цуцлах', function (r) { bwkOp({ op: 'cancelBoost', id: id, reason: r }, 'Boost цуцлагдлаа'); }); }
function bwkReject(id) { bwkReasonDlg('Хүсэлтээс татгалзах уу?', 'Ажилтанд «Татгалзсан» гэж харагдана. Төсөв хуваарилагдахгүй.', 'Татгалзах', function (r) { bwkOp({ op: 'reject', id: id, reason: r }, 'Татгалзав'); }); }
function bwkRoll(mode) {
  var m = (BWK.d.metrics.filter(function (x) { return x.biz === BWK.cbiz; })[0] || {}), nx = addDays(BWK.mon, 7);
  ptConfirm((mode === 'carry' ? 'Хуваарилаагүй ' + fmt(m.unallocated || 0) + '-ийг ' + nx.slice(5) + '-ээс эхлэх долоо хоногийн төсөвт шилжүүлэх үү?' : 'Хуваарилаагүй ' + fmt(m.unallocated || 0) + '-ийг хүчингүй болгох уу?') + ' Нэг л удаа шийднэ. Журнал бичигдэхгүй.',
    function () { bwkOp({ op: 'rollover', mon: BWK.mon, biz: BWK.cbiz, mode: mode }, mode === 'carry' ? 'Шилжүүлэв' : 'Хүчингүй болгов'); });
}
function bwkFind(id) { var d = BWK.d || {}; return (d.boosts || []).concat(d.requests || []).filter(function (b) { return b.id === id; })[0]; }
function bwkApprove(id) {
  var b = bwkFind(id); if (!b) return;
  gOpen('<div class="bx bx-form"><h2 style="margin:0 0 4px">Батлах хүсэлт</h2><p style="margin:0">' + esc(bstName(b.biz)) + ' · ' + esc(b.staff) + ' · <b>' + esc(b.items.join(', ')) + '</b> · ' + bxMoney(b.usd, b.mnt) + ' · ' + b.start.slice(5) + ' – ' + b.end.slice(5) + '</p>' +
    '<label>Нэмэлт төсөв (₮) <small>— хамгийн багадаа дутуу ' + fmt(b.short) + ' (батлах үед дахин тооцно)</small></label><input id="bwkApAmt" type="number" min="0" value="' + b.short + '">' +
    '<label>Тайлбар</label><input id="bwkApNote"><div class="bx-note">' + bxI('info') + '<span>Батлахад дотоод системд «Зөвшөөрсөн» болно — Meta дээр эхэлсэн гэсэн үг биш, зардал ч биш.</span></div>' +
    '<div class="bx-foot"><button class="bx-btn" onclick="bwkApproveGo(' + esc(JSON.stringify(id)) + ')">' + bxI('check') + 'Батлах</button><button class="bx-btn ghost" onclick="gClose()">Болих</button></div></div>');
}
function bwkApproveGo(id) { var a = Number($('bwkApAmt').value), n = $('bwkApNote').value.trim(); gClose(); bwkOp({ op: 'approve', id: id, amount: a, note: n }, 'Батлагдлаа — Boost зөвшөөрөгдлөө'); }
function bwkVerify(id) {
  var b = bwkFind(id); if (!b) return;
  gOpen('<div class="bx bx-form"><h2 style="margin:0 0 4px">Бодит зарцуулалт баталгаажуулах</h2><p style="margin:0">' + esc(b.staff) + ' · <b>' + esc(b.items.join(', ')) + '</b> · ' + b.start.slice(5) + ' – ' + b.end.slice(5) + ' · төсөв ' + bxMoney(b.usd, b.mnt) + '</p>' +
    '<label>Meta Ads Manager — Amount spent (' + (b.cur === 'USD' ? '$' : '₮') + ')</label><input id="bwkVa" type="number" min="0" step="0.01">' +
    (b.cur === 'USD' ? '<label>₮ дүн <small>(заавал биш — хоосон бол $1 = ' + fmt(b.rate) + ' ханшаар)</small></label><input id="bwkVm" type="number" min="0">' : '') +
    '<div class="bx-note">' + bxI('info') + '<span>Журнал бичигдэхгүй — тайланд бодит зарцуулалтаар тооцогдоно. Зардал банкаар төлөхөд нэг удаа (Дт 7120).</span></div>' +
    '<div class="bx-foot"><button class="bx-btn" onclick="bwkVerifyGo(' + esc(JSON.stringify(id)) + ')">' + bxI('check') + 'Баталгаажуулах</button><button class="bx-btn ghost" onclick="gClose()">Болих</button></div></div>');
}
function bwkVerifyGo(id) {
  var a = $('bwkVa').value, vm = $('bwkVm') ? Number($('bwkVm').value) || 0 : 0; if (a === '' || !(Number(a) >= 0)) return toast('Дүнгээ бичнэ үү');
  gClose(); bwkOp({ op: 'verify', id: id, actual: Number(a), actualMnt: vm || undefined }, 'Бодит зарцуулалт баталгаажлаа');
}
function bwkMetaLink(id) {
  var b = bwkFind(id); if (!b) return; var m = b.meta || {};
  gOpen('<div class="bx bx-form"><h2 style="margin:0 0 4px">Meta ID холбох</h2><p class="muted" style="margin:0">' + esc(b.items.join(', ')) + ' · Ads Manager-ээс тоогоор хуулна. API холбогдсон үед энэ ID-аар зарцуулалт, төлөвийг татна.</p>' +
    '<label>Campaign ID</label><input id="bwkMc" inputmode="numeric" value="' + esc(m.campaign || '') + '"><label>Ad set ID</label><input id="bwkMs" inputmode="numeric" value="' + esc(m.adset || '') + '"><label>Ad ID</label><input id="bwkMa" inputmode="numeric" value="' + esc(m.ad || '') + '">' +
    '<div class="bx-foot"><button class="bx-btn" onclick="var c=$(\'bwkMc\').value,s=$(\'bwkMs\').value,a=$(\'bwkMa\').value;gClose();bwkOp({op:\'metaLink\',id:' + esc(JSON.stringify(id)) + ',campaign:c,adset:s,ad:a},\'Meta ID хадгалагдлаа\')">Хадгалах</button><button class="bx-btn ghost" onclick="gClose()">Болих</button></div></div>');
}
function bwkImg(id) {
  post({ type: 'admin_boostwk', op: 'img', id: id }, function (err, d) {
    if (err || !/^data:image\/jpeg;base64,/.test(d.img || '')) return toast('Зураг олдсонгүй');
    gOpen('<h2>Screenshot</h2><img src="' + esc(d.img) + '" alt="" style="max-width:100%;border-radius:8px"><div style="margin-top:10px"><button class="b-btn" onclick="gClose()">Хаах</button></div>');
  });
}
function bwkSavePages() {
  var L = $('bwkPages').value.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
  bwkOp({ op: 'pages', biz: BWK.cbiz, pages: L }, 'Пэйжүүд хадгалагдлаа');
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
