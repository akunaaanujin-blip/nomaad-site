// ═══════════ AI НЯГТЛАН (AI_CENTER, Ш1) — нэгдсэн тойм, тайлан, асуудлын бүртгэл, зөвшөөрөл, ажлын төлөв, архив ═══════════
// Зарчим: тоог ЗӨВХӨН одоогийн тайлангийн функцээр бодно (buildJournal, plData, balances, cashCodes, mrepDebt, costEngine, alertsOf, blRows) — шинэ томьёо байхгүй.
// Тоо бүр: утга + төлөв (✓ баталгаажсан / ◐ урьдчилсан / ? тодорхойгүй) + шалтгаан + эх хуудас (дарахад задарна).
// Сервер: admin_aic (зөвхөн Эзэн). Унтраалттай үед цэсэнд зөвхөн «Ажлын төлөв» (асаах товч) харагдана.
// Хараахан хийгдээгүй (цэсэнд гаргахгүй, ажиллаж байгаа мэт харуулахгүй): Ш2 засварын ноорог (Дт/Кт, нөлөө, багц), Ш3 автомат хуваарь + серверийн тооцоо, Ш4 AI чат.
// nav.js-ийн дараа ачаална (MNAV, navOk, navItemOn, navGo, subnavHtml, companiesView-ийг өргөтгөнө).

var AICS = { sub: 'overview', on: null, ping: false, biz: 'all', st: null, reports: null, issues: null, cur: null, kind: 'daily', busy: '', open: '', hist: {}, flt: { st: 'open', biz: '', sev: '' } };
ICONS.aic = '<path d="M12 3l1.7 4.3L18 9l-4.3 1.7L12 15l-1.7-4.3L6 9l4.3-1.7z"/><path d="M5 18h14M8 21.5h8"/>';
var AIC_PAGES = [['overview', 'Нэгдсэн тойм'], ['report', 'Тайлан'], ['issues', 'Илэрсэн асуудлууд'], ['approvals', 'Миний зөвшөөрөл'], ['jobs', 'Ажлын төлөв'], ['archive', 'Тайлангийн архив']];
MNAV.splice(1, 0, ['AI нягтлан', 'aic', AIC_PAGES.map(function (p) { return ['v:aic:' + p[0], p[1]]; })]);
var AIC_KIND = { daily: 'Өдрийн', weekly: '7 хоногийн', monthly: 'Сарын', close: 'Сар хаахын өмнөх', adhoc: 'Нэмэлт' };
var AIC_STL = { confirmed: ['✓', 'Баталгаажсан'], provisional: ['◐', 'Урьдчилсан'], unknown: ['?', 'Тодорхойгүй'] };
var AIC_RANK = { confirmed: 0, provisional: 1, unknown: 2 };
var AIC_SEVS = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
var AIC_STS = ['Шинээр илэрсэн', 'Шалгаж байна', 'Нэмэлт мэдээлэл хүлээж буй', 'Захирлын шийдвэр хүлээж буй', 'Засварын зөвшөөрөл хүлээж буй', 'Зөвшөөрсөн', 'Хэрэгжсэн', 'Шийдвэрлэгдсэн'];
var AIC_RESS = ['Засагдсан', 'Эрсдэлийг хүлээн зөвшөөрсөн', 'Хамааралгүй', 'Давхардсан'];
var AIC_SECT = [['s1_summary', 'Товч дүгнэлт'], ['s2_companies', 'Компани бүрийн төлөв'], ['s3_completeness', 'Мэдээллийн бүрэн байдал'], ['s4_issues', 'Илэрсэн асуудал'], ['s5_risks', 'Эрсдэл'],
  ['s6_recommendations', 'Зөвлөмж'], ['s7_work_plan', 'Ажлын төлөвлөгөө'], ['s8_need_from_owner', 'Захирлаас хэрэгтэй'], ['s9_approvals', 'Зөвшөөрөл шаардах засвар'], ['s10_changes_since_prev', 'Өмнөхөөс өөрчлөгдсөн'], ['s11_boost', 'Boost — маркетингийн төсөв (санал)']];
// [түлхүүр, нэр, эх хуудас, тоо (₮ биш) эсэх]
var AIC_MET = [['sales_today', 'Өнөөдрийн борлуулалт', 'sales/item'], ['sales_month', 'Борлуулалт', 'sales/item'], ['cogs', 'Өртөг', 'finance/profit'], ['gross_profit', 'Нийт ашиг', 'finance/pl'],
  ['net_profit', 'Цэвэр ашиг', 'finance/pl'], ['bank', 'Банк', 'finance/cashacc'], ['cash', 'Касс', 'finance/vouchers'], ['stock', 'Бараа', 'products/stock'], ['in_transit', 'Замд бараа', 'products/po'],
  ['receivable', 'Авлага', 'finance/recv'], ['payable', 'Өглөг', 'finance/payb'], ['due_7', '7 хоногт төлөх', 'v:cal'], ['due_14', '14 хоногт төлөх', 'v:cal'], ['due_30', '30 хоногт төлөх', 'v:cal'],
  ['boost_budget', 'Boost төсөв', 'sales/boostbud'], ['boost_spent', 'Boost зарцуулалт', 'sales/ads'], ['profit_before_boost', 'Boost-оос өмнөх ашиг', 'finance/pl'], ['profit_after_boost', 'Boost хийсний дараах ашиг', 'finance/pl'],
  ['unreconciled_bank', 'Тулгаагүй гүйлгээ', 'finance/bank', 1], ['no_sales_days', 'Борлуулалтгүй өдөр (7 хоногт)', 'sales/item', 1]];
var AIC_SHOP_ONLY = { sales_today: 1, sales_month: 1, cogs: 1, gross_profit: 1, stock: 1, in_transit: 1, boost_budget: 1, boost_spent: 1, profit_before_boost: 1, no_sales_days: 1 };

// ── цэс, харагдац ──
var _aicNavOk = navOk;
navOk = function (biz, k) { if (String(k).indexOf('v:aic:') === 0) return isOwner() && (AICS.on === true || k === 'v:aic:jobs'); return _aicNavOk(biz, k); };
var _aicNavOn = navItemOn;
navItemOn = function (k) { if (String(k).indexOf('v:aic:') === 0) return state.view === 'aic' && AICS.sub === k.slice(6); return _aicNavOn(k); };
var _aicNavGo = navGo;
navGo = function (k) { if (String(k).indexOf('v:aic:') === 0) return aicOpen(k.slice(6)); return _aicNavGo(k); };
var _aicCV = companiesView;
companiesView = function () { return state.view === 'aic' ? aicView() : _aicCV(); };
var _aicSN = subnavHtml;
subnavHtml = function () {   // компани сонгоогүй үеийн цэсэнд ч «AI нягтлан» (зөвхөн эзэнд)
  var h = _aicSN();
  if (isOwner() && (!state.biz || !BUSINESSES[state.biz] || state.view === 'companies'))
    h = h.replace('</ul></div>', '<li><button onclick="aicOpen(\'' + (AICS.on ? 'overview' : 'jobs') + '\')"><span class="fn-i">' + ico('aic') + '</span><span>AI нягтлан</span></button></li></ul></div>');
  return h;
};
var _aicRender = render;
render = function () { _aicRender(); if (!AICS.ping && AICS.on === null && isOwner() && API_URL && typeof token !== 'undefined' && token) aicPing(); };
function aicOpen(sub) {
  if (!isOwner()) { toast('Зөвхөн эзэн харна'); return; }
  state.view = 'aic'; AICS.sub = sub || 'overview';
  if (!state.biz || !BUSINESSES[state.biz]) state.biz = KEYS[0] || 'mgmt';   // зүүн цэс харагдахын тулд
  state.navG = null; render(); window.scrollTo(0, 0);
}
var AIC_RD = { state: 1, report_list: 1, report_get: 1, report_verify: 1, issue_list: 1, issue_history: 1 };
function aicPost(body, cb) {   // уншилт — чимээгүй (secPost шиг), бичилт — post() (давхар илгээлт, «Хадгалж байна», дахин баталгаажуулалт)
  body.type = 'admin_aic';
  var fin = function (err, d) { if (err === 'off') AICS.on = false; if (err === 'auth') authLost(); cb(err, d); };
  if (!AIC_RD[body.op]) return post(body, fin);
  body.token = token; body.v = JS_VER;
  fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body) }).then(function (r) { return r.json(); })
    .then(function (d) { fin(d && d.status === 'ok' ? null : (d && d.error) || 'error', d); }).catch(function () { fin('network'); });
}
function aicPing() {
  AICS.ping = true;
  aicPost({ op: 'state' }, function (err, d) { AICS.ping = false; if (err) { AICS.st = { err: err }; if (AICS.on === null) AICS.on = false; render(); return; } AICS.on = !!d.on; AICS.st = d; render(); });
}
function aicErr(e) { return ({ off: 'AI нягтлан унтраалттай', role: 'Эрх хүрэлцэхгүй', auth: 'Дахин нэвтэрнэ үү', network: 'Сүлжээ алга', too_big: 'Тайлан хэт том', not_found: 'Олдсонгүй', resolution: 'Шийдвэрлэлтийн төрлийг сонгоно уу', system_only: 'Энэ төлөвийг зөвхөн зөвшөөрлийн систем тавина', nochange: 'Өөрчлөлт алга' })[e] || ('Алдаа: ' + e); }

// ── тооцоо (одоогийн функцээр) ──
function aicBizList() { return ALL_KEYS.filter(function (k) { return BUSINESSES[k]; }); }
function aicWithBiz(biz, fn) {   // state.biz-ээс хамаардаг функцууд (alertsOf, navCount, mrepDebt) тухайн компанид ажиллана
  var b0 = state.biz; state.biz = biz; _debtCache = null; _jCache = null;
  try { return fn(); } finally { state.biz = b0; _debtCache = null; _jCache = null; }
}
function aicM(v, st, why, go) { return { value: v == null ? null : Math.round(Number(v) * 100) / 100, status: st, why: (why || []).filter(Boolean), src: go ? [{ type: 'page', ids: [], go: go }] : [] }; }
function aicWorst() { var s = 'confirmed'; for (var i = 0; i < arguments.length; i++) if (AIC_RANK[arguments[i]] > AIC_RANK[s]) s = arguments[i]; return s; }
function aicDue(biz, days) {   // тогтмол төлбөр (төлөгдөөгүй) + төлөх сануулга, өнөөдрөөс N хоногт
  var t = todayStr(), lim = todayStr(new Date(Date.now() + days * 864e5)), sum = 0, n = 0, seen = {};
  if (typeof blRows === 'function' && typeof pfMonAdd === 'function') {
    var m = t.slice(0, 7); [m, pfMonAdd(m, 1)].forEach(function (mm) { blRows(biz, mm).forEach(function (r) { var k = r.b.id + r.m; if (seen[k] || r.paid || r.due > lim) return; seen[k] = 1; sum += r.exp; n++; }); });
  }
  (typeof reminders !== 'undefined' ? reminders : []).forEach(function (r) { if (r.status === 'Хүлээгдэж' && r.co === biz && r.kind !== 'Авлага авах' && r.date <= lim && Number(r.amount) > 0) { sum += Number(r.amount); n++; } });
  return { sum: sum, n: n };
}
function aicCalc(biz, from, to) {
  return aicWithBiz(biz, function () {
    var B = BUSINESSES[biz], shop = !B.finOnly, Rr = R(), E = buildJournal(biz, Rr), td = todayStr(), lock = String(meta.lock || ''), locked = !!lock && to <= lock;
    var p = plData(E, from, to), pT = plData(E, td, td), b = balances(E, to), g = function (k) { return b[k] || 0; };
    var money = cashCodes().reduce(function (a, k) { return a + g(k); }, 0), kassa = g('10003');
    var BL = (typeof bankLines !== 'undefined' ? bankLines : []).filter(function (l) { return l.biz === biz; });
    var unrec = BL.filter(function (l) { return l.status === 'Шинэ'; }).length, lastBk = BL.filter(function (l) { return !bankProv(l); }).map(function (l) { return String(l.date).slice(0, 10); }).sort().pop() || '';
    var stale = !lastBk || lastBk < todayStr(new Date(Date.now() - 7 * 864e5));
    var bankSt = locked ? 'confirmed' : stale ? 'unknown' : unrec ? 'provisional' : 'confirmed';
    var bankWhy = locked ? [] : [stale ? (lastBk ? 'Банкны хуулга сүүлд ' + lastBk : 'Банкны хуулга оруулаагүй') : '', unrec ? unrec + ' гүйлгээ тулгаагүй' : ''];
    var M = {}, open = locked ? [] : ['Хугацаа түгжээгүй (' + (lock ? lock + '-ээс хойш' : 'түгжээ алга') + ')'];
    var bankV = money - kassa; if (bankV < -0.5) { bankSt = 'unknown'; bankWhy = ['Банкны үлдэгдэл хасах — бүртгэл дутуу байж болзошгүй'].concat(bankWhy); }
    M.bank = aicM(bankV, bankSt, bankWhy, 'finance/cashacc');
    var sold = records.some(function (x) { return x.biz === biz && x.type === 'sale' && x.date === td && x.pay === 'Бэлэн'; }), closed = records.some(function (x) { return x.biz === biz && x.type === 'close' && x.date === td; });
    var cashOpen = shop && sold && !closed && to >= td;
    M.cash = aicM(kassa, kassa < -0.5 ? 'unknown' : cashOpen ? 'provisional' : 'confirmed', [kassa < -0.5 ? 'Касс хасах — орлого бүртгэгдээгүй эсвэл зарлага давхардсан байж болзошгүй' : '', cashOpen ? 'Өнөөдөр касс хаагаагүй' : ''], 'finance/vouchers');
    var debtSt = aicWorst(bankSt, locked ? 'confirmed' : 'provisional');
    M.receivable = aicM(mrepDebt(E, 'r', to).left, debtSt, open, 'finance/recv');
    M.payable = aicM(mrepDebt(E, 'p', to).left, debtSt, open, 'finance/payb');
    [7, 14, 30].forEach(function (n) { var d = aicDue(biz, n); M['due_' + n] = aicM(d.sum, 'provisional', [d.n + ' төлбөр', 'Тогтмол төлбөр, сануулгаас (зээлийн хуваарь орохгүй)'], 'v:cal'); });
    M.unreconciled_bank = aicM(unrec, 'confirmed', [], 'finance/bank');
    if (shop) {
      var ce = costEngine(biz, Rr), noCost = Object.keys(ce.noCost || {}).length, pc = pendCounts(biz).length, pin = typeof poInPend === 'function' ? poInPend(biz).length : 0;
      var noRec = 0; for (var i = 1; i <= 7; i++) { var d0 = todayStr(new Date(Date.now() - i * 864e5)); if (!records.some(function (x) { return x.biz === biz && x.type === 'sale' && x.date === d0; })) noRec++; }
      var salesSt = locked ? 'confirmed' : noRec >= 3 ? 'unknown' : 'provisional', salesWhy = locked ? [] : [noRec >= 3 ? '7 хоногт ' + noRec + ' өдөр борлуулалтын бичлэггүй' : open[0]];
      var zeroCogs = p.goods > 0.5 && Math.abs(p.cogs) < 0.5;   // бараа зарагдсан ч өртөг 0 — өртөг бүртгэгдээгүй байж болзошгүй
      var cogsSt = noCost || zeroCogs ? 'unknown' : p.cogsEst > 0.5 ? 'provisional' : locked ? 'confirmed' : 'provisional';
      var cogsWhy = [noCost ? noCost + ' бараа өртөггүй зарагдсан' : '', zeroCogs ? 'Бараа зарагдсан ч өртөг 0 — өртөг бүртгэгдээгүй байж болзошгүй' : '', p.cogsEst > 0.5 ? 'Өртгийн нэг хэсэг тооцоолсон (' + fmt(p.cogsEst) + ')' : '', !locked && !noCost && !zeroCogs && !(p.cogsEst > 0.5) ? open[0] : ''];
      M.sales_today = aicM(pT.net, to >= td ? (noRec >= 3 ? 'unknown' : 'provisional') : 'confirmed', [to >= td && noRec >= 3 ? salesWhy[0] : '', to >= td ? 'Өдөр дуусаагүй' : ''], 'sales/item');
      M.sales_month = aicM(p.net, salesSt, salesWhy, 'sales/item');
      M.cogs = aicM(p.cogs, cogsSt, cogsWhy, 'finance/profit');
      var profSt = aicWorst(salesSt, cogsSt, bankSt), profWhy = salesWhy.concat(cogsWhy, bankWhy);
      M.gross_profit = aicM(p.gross, aicWorst(salesSt, cogsSt), salesWhy.concat(cogsWhy), 'finance/pl');
      M.net_profit = aicM(p.profit, profSt, profWhy, 'finance/pl');
      M.stock = aicM(g('1404'), noCost || pc ? 'provisional' : 'confirmed', [pc ? pc + ' тооллого батлаагүй' : '', noCost ? 'Өртөггүй бараа бий' : ''], 'products/stock');
      M.in_transit = aicM(g('1505'), pin ? 'provisional' : 'confirmed', [pin ? pin + ' ирэлт/карго батлаагүй' : ''], 'products/po');
      var spent = (p.exps.filter(function (x) { return x.code === '7120'; })[0] || {}).v || 0, bud = 0;
      (typeof bbAll === 'function' ? bbAll() : []).forEach(function (x) { if (x.biz === biz && x.from <= to && bbTo(x) >= from) bud += Number(x.mnt) || 0; });
      M.boost_budget = aicM(bud, 'confirmed', ['Төсвийн ₮ дүн (долларын төсөв орохгүй)'], 'sales/boostbud');
      M.boost_spent = aicM(spent, bankSt, bankWhy, 'sales/ads');
      M.profit_before_boost = aicM(p.profit + spent, profSt, ['Цэвэр ашиг + Boost-ийн зардал'].concat(profWhy), 'finance/pl');
      M.profit_after_boost = aicM(p.profit, profSt, ['Цэвэр ашиг — Boost-ийн зардлыг хассан'].concat(profWhy), 'finance/pl');
      M.no_sales_days = aicM(noRec, noRec ? 'unknown' : 'confirmed', [noRec ? 'Бүртгэгдээгүй борлуулалт байж болзошгүй — шалгана уу' : ''], 'sales/item');
    } else {
      M.net_profit = aicM(p.profit, aicWorst(bankSt, locked ? 'confirmed' : 'provisional'), open.concat(bankWhy), 'finance/expcat');
    }
    return M;
  });
}
function aicPeriod(kind) {
  var t = todayStr();
  if (kind === 'daily') return { from: t, to: t };
  if (kind === 'weekly') return { from: todayStr(new Date(Date.now() - 6 * 864e5)), to: t };
  return { from: t.slice(0, 8) + '01', to: t };
}
function aicAll(P) { return aicBizList().map(function (b) { return { biz: b, name: BUSINESSES[b].name, metrics: aicCalc(b, P.from, P.to) }; }); }
function aicSumCo(co) {   // «Бүгд» — дүнгүүдийн нийлбэр, төлөв = хамгийн муу
  var o = {};
  AIC_MET.forEach(function (m) {
    var L = co.map(function (c) { return c.metrics[m[0]]; }).filter(Boolean); if (!L.length) return;
    o[m[0]] = { value: L.reduce(function (a, x) { return a + (Number(x.value) || 0); }, 0), status: aicWorst.apply(null, L.map(function (x) { return x.status; })),
      why: L.filter(function (x) { return x.status !== 'confirmed'; }).length ? [L.filter(function (x) { return x.status !== 'confirmed'; }).length + ' компанид баталгаажаагүй'] : [], src: [] };
  });
  return o;
}

// ── харагдац ──
function aicCss() {
  if (document.getElementById('aicCss')) return;
  var s = document.createElement('style'); s.id = 'aicCss';
  s.textContent = '.aic-chips{display:flex;gap:8px;overflow-x:auto;padding:2px 0 6px;margin:4px 0 10px;-webkit-overflow-scrolling:touch}' +
    '.aic-chip{border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:999px;padding:8px 14px;font:inherit;font-size:14px;white-space:nowrap;cursor:pointer;min-height:40px}' +
    '.aic-chip.on{background:var(--primary);border-color:var(--primary);color:var(--on-primary,#fff)}' +
    '.aic-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}' +
    '.aic-m{border:1px solid var(--border);border-radius:12px;padding:12px 14px;background:var(--surface);text-align:left;font:inherit;color:inherit;cursor:pointer;min-height:44px}' +
    '.aic-m:hover{border-color:var(--border-strong,var(--border))}.aic-m small{display:block;color:var(--text-2);font-size:12.5px;margin-bottom:4px}' +
    '.aic-m b{display:block;font-size:19px;font-weight:600;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}' +
    '.aic-m em{display:block;font-style:normal;font-size:12px;color:var(--text-2);margin-top:4px;line-height:1.35}' +
    '.aic-st{display:inline-block;font-size:12px;border-radius:6px;padding:1px 7px;margin-top:6px;white-space:nowrap}' +
    '.aic-confirmed{background:var(--income-soft);color:var(--income)}.aic-provisional{background:var(--warning-soft);color:var(--warning)}.aic-unknown{background:var(--neutral-soft);color:var(--text-2)}' +
    '.aic-sev{display:inline-block;font-size:11.5px;font-weight:650;border-radius:6px;padding:2px 7px}' +
    '.aic-CRITICAL{background:var(--expense);color:#fff}.aic-HIGH{background:var(--expense-soft);color:var(--expense)}.aic-MEDIUM{background:var(--warning-soft);color:var(--warning)}.aic-LOW{background:var(--neutral-soft);color:var(--text-2)}' +
    '.aic-iss{border:1px solid var(--border);border-radius:12px;padding:12px 14px;margin-top:10px;background:var(--surface)}' +
    '.aic-iss-h{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;cursor:pointer}.aic-iss-h b{flex:1 1 220px;font-weight:600}' +
    '.aic-meta{font-size:12.5px;color:var(--text-2);margin-top:4px}' +
    '.aic-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin-top:10px}' +
    '.aic-form label{display:flex;flex-direction:column;font-size:13px;color:var(--text-2);gap:4px}' +
    '.aic-form input,.aic-form select,.aic-form textarea{font:inherit;font-size:15px;padding:9px 10px;border:1px solid var(--border);border-radius:8px;background:var(--surface);color:var(--text);min-height:42px}' +
    '.aic-act{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.aic-act .b-btn{min-height:44px}' +
    '.aic-sec{margin-top:16px;break-inside:avoid}.aic-sec h3{font-size:16px;margin:0 0 8px}.aic-sec ul{margin:0;padding-left:20px}.aic-sec li{margin:3px 0}' +
    '.aic-doc{max-width:920px}.aic-dh{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:13px;color:var(--text-2)}' +
    '.aic-pdf{background:#fff;color:#111;padding:4mm}.aic-pdf .aic-m,.aic-pdf .aic-iss{border-color:#ccc}' +
    '.aic-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 12px}' +
    '.aic-scroll{overflow-x:auto;max-width:100%;margin:0;-webkit-overflow-scrolling:touch}' +
    '@media (max-width:760px){.aic-grid{grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px}.aic-m{padding:10px 11px}.aic-m b{font-size:17px}}';
  document.head.appendChild(s);
}
function aicSt(st, why) { var s = AIC_STL[st] || AIC_STL.unknown; return '<span class="aic-st aic-' + (AIC_STL[st] ? st : 'unknown') + '" title="' + esc((why || []).join(' · ')) + '">' + s[0] + ' ' + s[1] + '</span>'; }
function aicVal(m, def) { return m.value == null ? '—' : def[3] ? String(Math.round(m.value)) : fmt(m.value); }
function aicCard(biz, M, compact) {
  return '<div class="aic-grid">' + AIC_MET.filter(function (d) { return M[d[0]] && (!compact || /^(sales_month|net_profit|bank|cash|receivable|payable|unreconciled_bank|no_sales_days)$/.test(d[0])); }).map(function (d) {
    var m = M[d[0]], go = biz && biz !== 'all' ? "aicDrill('" + biz + "','" + d[2] + "')" : "toast('Компани сонгоод задлана уу')";
    return '<button class="aic-m" onclick="' + go + '"><small>' + d[1] + '</small><b>' + aicVal(m, d) + '</b>' + aicSt(m.status, m.why) + (m.why && m.why[0] && m.status !== 'confirmed' ? '<em>' + esc(m.why[0]) + '</em>' : '') + '</button>';
  }).join('') + '</div>';
}
function aicDrill(biz, go) {   // тоо → эх бүртгэлийн хуудас
  state.biz = biz;
  if (go.indexOf('v:') === 0) { navGo(go); return; }
  var m = go.split('/'); state.view = 'company'; state.module = m[0]; state.sub[m[0]] = m[1]; state.navG = null; render(); window.scrollTo(0, 0);
}
function aicHead(title, sub) { return '<div class="pg-head"><div><h1>' + title + '</h1>' + (sub ? '<p class="muted" style="margin:4px 0 0">' + sub + '</p>' : '') + '</div></div>'; }
function aicView() {
  aicCss();
  if (AICS.on !== true && AICS.sub !== 'jobs') AICS.sub = 'jobs';
  var f = { overview: aicOverview, report: aicReportPage, issues: aicIssuesPage, approvals: aicApprovals, jobs: aicJobs, archive: aicArchive }[AICS.sub] || aicOverview;
  return f();
}
function aicOverview() {
  var P = aicPeriod('monthly'), co = aicAll(P), cur = AICS.biz, list = [['all', 'Бүгд']].concat(co.map(function (c) { return [c.biz, c.name]; }));
  if (!list.some(function (x) { return x[0] === cur; })) cur = AICS.biz = 'all';
  var chips = '<div class="aic-chips" role="tablist">' + list.map(function (x) { return '<button class="aic-chip' + (x[0] === cur ? ' on' : '') + '" role="tab" aria-selected="' + (x[0] === cur) + '" onclick="AICS.biz=\'' + x[0] + '\';render()">' + esc(x[1]) + '</button>'; }).join('') + '</div>';
  var body;
  if (cur === 'all') {
    body = '<div class="card"><h2>Бүх компани</h2>' + aicCard('all', aicSumCo(co)) + '</div>' + co.map(function (c) {
      return '<div class="card"><h2 style="display:flex;justify-content:space-between;gap:8px"><span>' + esc(c.name) + '</span><button class="link" onclick="AICS.biz=\'' + c.biz + '\';render()">Дэлгэрэнгүй →</button></h2>' + aicCard(c.biz, c.metrics, true) + '</div>';
    }).join('');
  } else {
    var c = co.filter(function (x) { return x.biz === cur; })[0];
    body = '<div class="card"><h2>' + esc(c.name) + '</h2>' + aicCard(c.biz, c.metrics) + '</div>';
  }
  var cnt = { confirmed: 0, provisional: 0, unknown: 0 }; co.forEach(function (c) { Object.keys(c.metrics).forEach(function (k) { cnt[c.metrics[k].status]++; }); });
  if (AICS.boost === undefined) { AICS.boost = null; aicBoostLoad(); }
  var bl = AICS.boost ? aicBoostLines({ stores: (AICS.boost.stores || []).filter(function (s) { return cur === 'all' || s.biz === cur; }) }) : null;
  body += '<div class="card"><h2 style="display:flex;justify-content:space-between;gap:8px"><span>Boost — долоо хоногийн төсвийн гүйцэтгэл</span><button class="link" onclick="go(\'company\',\'' + (cur === 'all' ? 'cozy' : cur) + '\');setModule(\'sales\');setSub(\'boostwk\')">Boost удирдлага →</button></h2>' +
    (bl ? aicList(bl) : '<p class="muted">' + (AICS.boostErr ? 'Уншигдсангүй (' + esc(AICS.boostErr) + ')' : 'Ачаалж байна…') + '</p>') + '<p class="muted" style="font-size:12.5px;margin:6px 0 0">Тооцоо сервер дээр. AI нягтлан зөвхөн санал гаргана — төсөв, төлбөр, зарцуулалтыг удирдлагын зөвшөөрөлгүй өөрчлөхгүй.</p></div>';
  return aicHead('Нэгдсэн тойм', P.from + ' – ' + P.to + ' · тоо: ✓ ' + cnt.confirmed + ' · ◐ ' + cnt.provisional + ' · ? ' + cnt.unknown + ' · тоо дээр дарвал эх бүртгэл нээгдэнэ') + chips + body +
    '<p class="muted" style="font-size:12.5px;margin-top:12px">Тоо одоогийн тайлангийн функцээр бодогдсон (хөтөч дээр). «Урьдчилсан» — хугацаа түгжээгүй эсвэл тулгаагүй зүйл бий; «Тодорхойгүй» — мэдээлэл дутуу.</p>';
}

// ── тайлан ──
function aicLoadReports(cb, force) {
  if (AICS.reports && !force) return cb && cb();
  aicPost({ op: 'report_list' }, function (err, d) { AICS.reports = err ? [] : d.items || []; AICS.repErr = err || ''; if (cb) cb(); else render(); });
}
function aicLoadIssues(cb, force) {
  if (AICS.issues && !force) return cb && cb();
  aicPost({ op: 'issue_list' }, function (err, d) { AICS.issues = err ? [] : d.items || []; AICS.issErr = err || ''; if (cb) cb(); else render(); });
}
function aicHash(s) { var h = 5381; s = String(s); for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); }
function aicSync(cb) {   // одоогийн «Хийх ажил» шалгалт (alertsOf) → асуудлын бүртгэл (давхардалгүй)
  var L = [];
  aicBizList().forEach(function (biz) {
    aicWithBiz(biz, function () {
      alertsOf(biz).forEach(function (a) {
        var tg = (String(a.fn).match(/'([^']+)'/) || [, String(a.fn).replace(/\W/g, '')])[1], key = String(a.txt).replace(/[\d₮,.\-:]+/g, '').replace(/\s+/g, ' ').trim();
        var grp = tg === 'finance/lock' || /posHelp/.test(String(a.fn));   // бүх компанид ижил харагддаг сануулга — нэг асуудал
        if (grp && L.some(function (x) { return x.biz === 'all' && x.title === a.txt; })) return;
        L.push({ biz: grp ? 'all' : biz, title: a.txt, severity: a.bad ? 'HIGH' : 'MEDIUM', rule: ('al_' + tg.replace(/[^A-Za-z0-9]/g, '_')).slice(0, 30) + '_' + aicHash(key), source: 'Систем',
          desc: 'Автомат шалгалт (компанийн «Хийх ажил»).', suggest: 'Шийдэх хуудас: ' + tg });
      });
    });
  });
  if (!L.length) return cb && cb(null, { created: 0, updated: 0 });
  aicPost({ op: 'issue_upsert', issues: L.slice(0, 100) }, function (err, d) { AICS.issues = null; if (cb) cb(err, d); });
}
function aicOpenIssues() { return (AICS.issues || []).filter(function (x) { return x.status !== 'Шийдвэрлэгдсэн'; }); }
function aicMetName(k) { var d = AIC_MET.filter(function (x) { return x[0] === k; })[0]; return d ? d[1] : k; }
// Boost (сервер admin_boostwk op=ai): долоо хоногийн гүйцэтгэл, хэтрэлт, баталгаажаагүй, банкны зөрүү, сайн/сул бараа, дараагийн долоо хоногийн САНАЛ. AI өөрчлөхгүй — зөвхөн санал.
function aicBoostLines(B) {
  if (!B) return ['Boost-ийн мэдээлэл уншигдсангүй'];
  if (!B.stores || !B.stores.length) return ['Boost бүртгэл алга'];
  var u = function (m, k) { return m.usd ? bxUsd(m.usd[k]) + ' (' + fmt(m[k]) + ')' : fmt(m[k]); }, L = [];
  B.stores.forEach(function (s) {
    var n = (BUSINESSES[s.biz] || {}).name || s.biz, c = s.cur, p = s.prev, stn = { none: 'төсөв батлагдаагүй', zero: '$0 баталсан', exhausted: 'төсөв дууссан', over: 'төсөв хэтэрсэн', open: 'батлагдсан' }[c.state];
    L.push(n + ' · ' + c.week + ': ' + stn + (c.state === 'none' ? '' : ' — батлагдсан ' + u(c, 'total') + ', хуваарилсан ' + u(c, 'allocated') + ', бодит ' + u(c, 'actual') + ', хуваарилсан ч зарцуулаагүй ' + u(c, 'allocUnspent') + ', боломжтой ' + u(c, 'available')) +
      (c.pending ? ', батлах хүсэлт ' + c.pending : '') + '. Өмнөх долоо хоног: бодит ' + u(p, 'actual') + ' / батлагдсан ' + u(p, 'total') + '.');
    if (s.overrun > 0 || s.overBoosts.length) L.push(n + ' · Хэтэрсэн төсөв: ' + fmt(s.overrun) + (s.overBoosts.length ? ' · төсвөөсөө хэтэрсэн Boost ' + s.overBoosts.length : ''));
    if (s.unverifiedEnded.length) L.push(n + ' · Баталгаажаагүй зарцуулалт: ' + s.unverifiedEnded.length + ' дууссан Boost (' + s.unverifiedEnded.slice(0, 5).map(function (x) { return x.items.join(', ') + ' ' + x.end.slice(5); }).join('; ') + ') — Meta-ийн Amount spent-ээр баталгаажуулна');
    if (s.recon.status === 'diff') L.push(n + ' · Банкны тулгалтын зөрүү (28 хоног): банкаар төлсөн ' + fmt(s.recon.paid) + ' − баталгаажсан бодит ' + fmt(s.recon.verified) + ' = ' + fmt(s.recon.diff) + (s.recon.advance ? ' · ажилтанд шилжүүлсэн (1207) ' + fmt(s.recon.advance) : '') + ' — Meta сарын нэхэмжлэхээр тулгана');
    if (s.good.length) L.push(n + ' · Үр дүн сайтай бараа: ' + s.good.map(function (g) { return g.item + ' (ашиг − Boost ' + fmt(g.afterBoost) + (g.provisional ? ', урьдчилсан' : '') + ')'; }).join('; '));
    if (s.weak.length) L.push(n + ' · Үр дүн сул бараа: ' + s.weak.map(function (g) { return g.item + ' (ашиг − Boost ' + fmt(g.afterBoost) + (g.change != null ? ', борлуулалт ' + (g.change > 0 ? '+' : '') + g.change + '%' : '') + ')'; }).join('; '));
    L.push(n + ' · Дараагийн долоо хоногийн төсвийн САНАЛ: ' + (s.suggestion.usd != null ? bxUsd(s.suggestion.usd) + (s.suggestion.mnt ? ' (≈ ' + fmt(s.suggestion.mnt) + ')' : '') : 'тооцох суурь алга') + ' — ' + s.suggestion.why.join('; ') + '. ' + s.suggestion.note + '.');
  });
  return L;
}
function aicBoostLoad(cb, force) { if (AICS.boost && !force) return cb && cb(); aicFetch({ type: 'admin_boostwk', op: 'ai' }, function (e, d) { AICS.boost = e ? null : d; AICS.boostErr = e || ''; if (cb) cb(); else render(); }); }
function aicSections(kind, P, co, prev, props, boost) {
  var all = aicSumCo(co), op = aicOpenIssues(), sev = {}, g = function (k) { return all[k] ? all[k].value : 0; };
  op.forEach(function (x) { sev[x.severity] = (sev[x.severity] || 0) + 1; });
  var cnt = { confirmed: 0, provisional: 0, unknown: 0 }; co.forEach(function (c) { Object.keys(c.metrics).forEach(function (k) { cnt[c.metrics[k].status]++; }); });
  var S = {};
  S.s1_summary = AIC_KIND[kind] + ' тайлан (' + P.from + (P.to !== P.from ? ' – ' + P.to : '') + '). Нийт борлуулалт ' + fmt(g('sales_month')) + ', цэвэр ашиг ' + fmt(g('net_profit')) + ', мөнгө (банк + касс) ' + fmt(g('bank') + g('cash')) +
    '. Нээлттэй асуудал ' + op.length + (op.length ? ' (CRITICAL ' + (sev.CRITICAL || 0) + ', HIGH ' + (sev.HIGH || 0) + ')' : '') + '. Тооны төлөв: ✓ ' + cnt.confirmed + ' · ◐ ' + cnt.provisional + ' · ? ' + cnt.unknown + '. Тоог систем бодсон; тайлбарыг Болормаа нэмнэ.';
  S.s2_companies = co.map(function (c) { var m = c.metrics, v = function (k) { return m[k] ? m[k].value : null; }; return { biz: c.biz, name: c.name, sales: v('sales_month'), net_profit: v('net_profit'), money: (v('bank') || 0) + (v('cash') || 0), receivable: v('receivable'), payable: v('payable'),
    status: aicWorst.apply(null, Object.keys(m).map(function (k) { return m[k].status; })) }; });
  S.s3_completeness = co.map(function (c) {
    var m = c.metrics, w = []; ['bank', 'cash', 'sales_month', 'cogs', 'stock', 'in_transit', 'no_sales_days'].forEach(function (k) { if (m[k] && m[k].status !== 'confirmed') (m[k].why || []).forEach(function (x) { if (x && w.indexOf(x) < 0 && !/^Хугацаа түгжээгүй|^Өдөр дуусаагүй/.test(x)) w.push(x); }); });
    if (!(m.bank && m.bank.status === 'confirmed') && String(meta.lock || '') < todayStr().slice(0, 8) + '01') w.push('Өмнөх сар түгжигдээгүй');
    return c.name + ': ' + (w.length ? w.slice(0, 6).join('; ') : 'дутуу зүйл илрээгүй');
  });
  S.s4_issues = op.slice(0, 60).map(function (x) { return { id: x.id, severity: x.severity, status: x.status, biz: x.biz, title: x.title }; });
  S.s5_risks = op.filter(function (x) { return x.severity === 'CRITICAL' || x.severity === 'HIGH'; }).slice(0, 30).map(function (x) { return x.id + ' · ' + x.severity + ' · ' + (BUSINESSES[x.biz] ? BUSINESSES[x.biz].name : x.biz) + ': ' + x.title; })
    .concat(co.filter(function (c) { return c.metrics.bank && c.metrics.bank.value < -0.5; }).map(function (c) { return c.name + ': банкны үлдэгдэл хасах (' + fmt(c.metrics.bank.value) + ') — бүртгэл шалгах'; }));
  S.s6_recommendations = op.filter(function (x) { return x.suggest; }).slice(0, 30).map(function (x) { return x.id + ': ' + x.suggest; });
  S.s7_work_plan = op.slice().sort(function (a, b) { return a.due < b.due ? -1 : a.due > b.due ? 1 : 0; }).slice(0, 30).map(function (x) { return (x.due || '—') + ' · ' + x.id + ' ' + x.title + (x.owner ? ' (' + x.owner + ')' : ''); });
  S.s8_need_from_owner = op.filter(function (x) { return /Нэмэлт мэдээлэл|Захирлын шийдвэр/.test(x.status); }).map(function (x) { return x.id + ' · ' + x.status + ': ' + x.title; });
  S.s9_approvals = props == null ? ['Ноорогийн жагсаалт уншигдсангүй'] : props.length ? props.slice(0, 30).map(function (x) { return x.id + ' · ' + x.risk + ' · ' + (BUSINESSES[x.biz] ? BUSINESSES[x.biz].name : x.biz) + ': ' + (x.reason || x.what) + (x.amount != null ? ' (' + fmt(x.amount) + ')' : ''); }) : ['Зөвшөөрөл хүлээж буй ноорог алга'];
  S.s10_changes_since_prev = [];
  if (prev) {
    var pc = {}; (prev.companies || []).forEach(function (c) { pc[c.biz] = c.metrics || {}; });
    co.forEach(function (c) { ['sales_month', 'net_profit', 'bank', 'cash', 'receivable', 'payable', 'stock'].forEach(function (k) {
      var a = ((pc[c.biz] || {})[k] || {}).value, b = (c.metrics[k] || {}).value;
      if (a != null && b != null && Math.abs(b - a) >= 1) S.s10_changes_since_prev.push(c.name + ' · ' + aicMetName(k) + ': ' + fmt(a) + ' → ' + fmt(b) + ' (' + (b > a ? '+' : '−') + fmt(Math.abs(b - a)) + ')');
    }); });
    if (!S.s10_changes_since_prev.length) S.s10_changes_since_prev.push('Гол тоо өөрчлөгдөөгүй (өмнөх: ' + prev.report_id + ')');
    else S.s10_changes_since_prev.unshift('Өмнөх тайлан: ' + prev.report_id);
  } else S.s10_changes_since_prev.push('Өмнөх ижил төрлийн тайлан алга');
  S.s11_boost = aicBoostLines(boost);
  return S;
}
function aicBuild(kind) {
  if (AICS.busy) return; AICS.busy = 'build'; toast('Тайлан бэлдэж байна…');
  var done = function (msg) { AICS.busy = ''; if (msg) toast(msg); render(); };
  aicSync(function () {
    aicLoadIssues(function () {
      aicLoadReports(function () {
        var P = aicPeriod(kind), prevIx = (AICS.reports || []).filter(function (r) { return r.kind === kind && r.to < P.from; })[0];
        var finish = function (prev) {
          aicFetch({ type: 'admin_proposal', op: 'list' }, function (e2, dp) {
            var props = e2 ? null : (dp.items || []).filter(function (x) { return AICP_DEC[x.status]; }), co = aicAll(P);
            var rep = { kind: kind, title: AIC_KIND[kind] + ' тайлан', period: P, companies: co.map(function (c) { return { biz: c.biz, metrics: c.metrics }; }),
              sources: { calc: 'browser', js_version: JS_VER, data_as_of: todayStr() + ' ' + new Date().toTimeString().slice(0, 5), lock_date: String(meta.lock || ''), closed_year: String(meta.closed || ''), note: 'Тоо — одоогийн тайлангийн функц (хөтөч)' },
              sections: aicSections(kind, P, co, prev, props, AICS.boost), narrative: { by: 'none', text: '' } };
            aicPost({ op: 'report_save', report: rep }, function (err, d) {
              if (err) return done(aicErr(err));
              AICS.reports = null; AICS.cur = null; AICS.verify = ''; AICS.kind = kind;
              aicLoadReports(function () { aicShow(d.id, function () { done('Хадгаллаа: ' + d.id); }); }, true);
            });
          });
        };
        aicBoostLoad(function () {   // Boost-ийн тойм (сервер) — тайлангийн 11-р хэсэг
          if (!prevIx) return finish(null);
          aicPost({ op: 'report_get', id: prevIx.id }, function (err, d) { finish(err ? null : d.report); });
        }, true);
      }, true);
    }, true);
  });
}
function aicShow(id, cb) {
  aicPost({ op: 'report_get', id: id }, function (err, d) { AICS.cur = err ? { err: err } : d; if (cb) cb(); else render(); });
}
function aicList(v) {
  if (!v || (Array.isArray(v) && !v.length)) return '<p class="muted">—</p>';
  if (!Array.isArray(v)) return '<p>' + esc(v) + '</p>';
  return '<ul>' + v.map(function (x) { return '<li>' + (typeof x === 'string' ? esc(x) : esc(x.id ? x.id + ' · ' + x.severity + ' · ' + x.status + ' — ' + x.title : JSON.stringify(x))) + '</li>'; }).join('') + '</ul>';
}
function aicRepHtml(d) {
  var r = d.report || {}, ix = d.index || {}, S = r.sections || {};
  var head = '<div class="aic-dh"><span><b>' + esc(ix.id || r.report_id) + '</b></span><span>Хувилбар ' + esc(String(r.version || ix.version || 1)) + '</span><span>Хугацаа ' + esc((r.period || {}).from + ' – ' + (r.period || {}).to) + '</span>' +
    '<span>Үүсгэсэн ' + esc(r.generated_at || ix.at) + ' · ' + esc(r.generated_by_name || ix.by) + '</span><span>Эх: ' + esc(ix.source || '') + ' (' + esc((r.sources || {}).calc || '') + ')</span><span>Өгөгдөл: ' + esc((r.sources || {}).data_as_of || '') + '</span>' +
    '<span>' + (d.intact ? '✓ Бүрэн бүтэн (hash таарсан)' : '⚠ Hash таараагүй — өөрчлөгдсөн байж болзошгүй') + '</span>' + (ix.check ? '<span>Тулгалт: ' + esc(ix.check) + '</span>' : '') + '</div>';
  var cos = (r.companies || []).map(function (c) { return '<div class="aic-sec"><h3 style="font-size:14px">' + esc(c.name || c.biz) + '</h3>' + aicCard(c.biz, c.metrics || {}, true) + '</div>'; }).join('') +
    '<p class="aic-meta">Бүх үзүүлэлтийг «Нэгдсэн тойм»-оос харна. ✓ ' + AIC_STL.confirmed[1] + ' · ◐ ' + AIC_STL.provisional[1] + ' · ? ' + AIC_STL.unknown[1] + '</p>';
  var sec = AIC_SECT.map(function (s, i) { var v = S[s[0]];
    if (s[0] === 's2_companies') return '<section class="aic-sec"><h3>2. ' + s[1] + '</h3>' + cos + '</section>';
    return '<section class="aic-sec"><h3>' + (i + 1) + '. ' + s[1] + '</h3>' + aicList(v) + '</section>'; }).join('');
  var chk = r.server_checks && r.server_checks.mismatch && r.server_checks.mismatch.length ? '<div class="card" style="border-left:4px solid var(--warning)"><b>Системийн тоотой зөрсөн</b>' + aicList(r.server_checks.mismatch.map(function (m) { return (BUSINESSES[m.biz] || {}).name + ' · ' + aicMetName(m.metric) + ': импорт ' + fmt(m.imported) + ' ≠ систем ' + fmt(m.system); })) + '</div>' : '';
  return '<div id="aicDoc" class="aic-doc"><h2 style="margin:0 0 6px">' + esc(r.title || 'Тайлан') + '</h2>' + head + chk + (r.narrative && r.narrative.text ? '<section class="aic-sec"><h3>Тайлбар (' + esc(r.narrative.by) + ')</h3><p>' + esc(r.narrative.text) + '</p></section>' : '') + sec + '</div>';
}
function aicPdf() {
  var el = $('aicDoc'); if (!el) return;
  var nm = (AICS.cur && AICS.cur.index ? AICS.cur.index.id : 'AI тайлан') + '.pdf';
  var go = function () {
    el.classList.add('aic-pdf');
    html2pdf().set({ margin: [11, 12, 11, 12], filename: nm, image: { type: 'jpeg', quality: 0.95 }, html2canvas: { scale: 2, useCORS: true }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }, pagebreak: { mode: ['css', 'legacy'], avoid: ['.aic-m', '.aic-sec h3', 'li'] } })
      .from(el).save().then(function () { el.classList.remove('aic-pdf'); }, function () { el.classList.remove('aic-pdf'); toast('PDF үүсгэж чадсангүй — «Хэвлэх»-ээр PDF болгоно уу'); });
  };
  if (window.html2pdf) go(); else { toast('PDF бэлдэж байна…'); loadLib('https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js', go); }
}
function aicReportPage() {
  if (!AICS.reports) { aicLoadReports(); return aicHead('Тайлан') + '<p class="muted">Ачаалж байна…</p>'; }
  var k = AICS.kind, tabs = '<div class="aic-tabs" role="tablist">' + [['daily', 'Өдөр'], ['weekly', '7 хоног'], ['monthly', 'Сар']].map(function (t) {
    return '<button class="aic-chip' + (t[0] === k ? ' on' : '') + '" role="tab" aria-selected="' + (t[0] === k) + '" onclick="AICS.kind=\'' + t[0] + '\';AICS.cur=null;render()">' + t[1] + '</button>'; }).join('') + '</div>';
  var last = AICS.reports.filter(function (r) { return r.kind === k; })[0];
  if (last && !(AICS.cur && (AICS.cur.loading || AICS.cur.err || (AICS.cur.index && AICS.cur.index.id === last.id)))) { AICS.cur = { loading: true }; AICS.arcOpen = 0; aicShow(last.id); }
  var P = aicPeriod(k), act = '<div class="aic-act no-print"><button class="b-btn primary" ' + (AICS.busy ? 'disabled' : '') + ' onclick="aicBuild(\'' + k + '\')">' + (AICS.busy ? 'Бэлдэж байна…' : 'Шинэ тайлан үүсгэх (' + P.from + (P.to !== P.from ? ' – ' + P.to : '') + ')') + '</button>' +
    (AICS.cur && AICS.cur.report ? '<button class="b-btn" onclick="aicPdf()">PDF татах (A4)</button><button class="b-btn" onclick="window.print()">Хэвлэх</button>' : '') + '</div>';
  var body = !last ? '<p class="muted">Энэ төрлийн тайлан хараахан алга. «Шинэ тайлан үүсгэх» дарна уу.</p>' : !AICS.cur || AICS.cur.loading ? '<p class="muted">Ачаалж байна…</p>' : AICS.cur.err ? '<p class="muted">' + esc(aicErr(AICS.cur.err)) + '</p>' : aicRepHtml(AICS.cur);
  return aicHead('Тайлан', 'Тайлан бүр хувилбартай хадгалагдана, өмнөхийг дарж бичихгүй. Тайланг энэ товчоор эсвэл Болормаа гаргана (автомат хуваарь — эзний шийдвэрээр хэрэггүй).') + tabs + act + '<div class="card">' + body + '</div>';
}

// ── асуудлын бүртгэл ──
function aicIssuesPage() {
  if (!AICS.issues) { aicLoadIssues(); return aicHead('Илэрсэн асуудлууд') + '<p class="muted">Ачаалж байна…</p>'; }
  var F = AICS.flt, L = AICS.issues.filter(function (x) { return (F.st === 'all' || (F.st === 'open' ? x.status !== 'Шийдвэрлэгдсэн' : x.status === 'Шийдвэрлэгдсэн')) && (!F.biz || x.biz === F.biz) && (!F.sev || x.severity === F.sev); })
    .sort(function (a, b) { return AIC_SEVS.indexOf(a.severity) - AIC_SEVS.indexOf(b.severity) || (a.due < b.due ? -1 : a.due > b.due ? 1 : 0); });
  var sel = function (id, cur, opts, on) { return '<select id="' + id + '" onchange="' + on + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === cur ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; };
  var bz = [['', 'Бүх компани']].concat(aicBizList().map(function (b) { return [b, BUSINESSES[b].name]; }));
  var filt = '<div class="aic-chips">' + [['open', 'Нээлттэй'], ['done', 'Шийдвэрлэгдсэн'], ['all', 'Бүгд']].map(function (t) { return '<button class="aic-chip' + (F.st === t[0] ? ' on' : '') + '" onclick="AICS.flt.st=\'' + t[0] + '\';render()">' + t[1] + '</button>'; }).join('') + '</div>' +
    '<div class="aic-form" style="margin-top:0"><label>Компани' + sel('aicFb', F.biz, bz, "AICS.flt.biz=this.value;render()") + '</label><label>Түвшин' + sel('aicFs', F.sev, [['', 'Бүх түвшин']].concat(AIC_SEVS.map(function (s) { return [s, s]; })), "AICS.flt.sev=this.value;render()") + '</label></div>';
  var act = '<div class="aic-act"><button class="b-btn primary" ' + (AICS.busy ? 'disabled' : '') + ' onclick="aicRunCheck()">' + (AICS.busy === 'check' ? 'Шалгаж байна…' : 'Шалгалт ажиллуулах') + '</button><button class="b-btn" onclick="AICS.open=\'new\';render()">+ Асуудал нэмэх</button></div>';
  var nw = AICS.open === 'new' ? '<div class="aic-iss"><b>Шинэ асуудал</b><div class="aic-form"><label>Нэр<input id="aicNt" maxlength="200"></label><label>Компани' + sel('aicNb', '', bz.slice(1).concat([['all', 'Бүх компани']]), '') + '</label>' +
    '<label>Түвшин' + sel('aicNs', 'MEDIUM', AIC_SEVS.map(function (s) { return [s, s]; }), '') + '</label><label>Хугацаа<input id="aicNd" type="date"></label></div><div class="aic-form"><label>Тайлбар, нотолгоо<textarea id="aicNx" rows="3" maxlength="2000"></textarea></label><label>Санал<textarea id="aicNg" rows="3" maxlength="1000"></textarea></label></div>' +
    '<div class="aic-act"><button class="b-btn primary" onclick="aicNew()">Бүртгэх</button><button class="b-btn" onclick="AICS.open=\'\';render()">Болих</button></div></div>' : '';
  var cards = L.length ? L.map(aicIssueCard).join('') : '<p class="muted" style="margin-top:12px">' + (AICS.issErr ? esc(aicErr(AICS.issErr)) : 'Асуудал алга.') + '</p>';
  return aicHead('Илэрсэн асуудлууд', 'Нийт ' + AICS.issues.length + ' · нээлттэй ' + aicOpenIssues().length + '. Ижил асуудал дахин илэрвэл шинэ мөр үүсэхгүй — давтамж нэмэгдэнэ.') + filt + act + nw + cards;
}
function aicIssueCard(x) {
  var op = AICS.open === x.id, bn = BUSINESSES[x.biz] ? BUSINESSES[x.biz].name : x.biz === 'all' ? 'Бүх компани' : x.biz;
  var h = '<div class="aic-iss"><div class="aic-iss-h" onclick="aicToggle(\'' + esc(x.id) + '\')" role="button" tabindex="0" aria-expanded="' + op + '"><span class="aic-sev aic-' + esc(x.severity) + '">' + esc(x.severity) + '</span><b>' + esc(x.title) + '</b><span class="muted" style="font-size:12.5px">' + esc(x.status) + '</span></div>' +
    '<div class="aic-meta">' + esc(x.id) + ' · ' + esc(bn) + ' · илэрсэн ' + esc(x.found) + (x.count > 1 ? ' · ' + x.count + ' удаа (сүүлд ' + esc(x.seen) + ')' : '') + (x.due ? ' · хугацаа ' + esc(x.due) : '') + (x.owner ? ' · ' + esc(x.owner) : '') + ' · ' + esc(x.source) + '</div>';
  if (!op) return h + '</div>';
  var hist = AICS.hist[x.id], stOpts = AIC_STS.filter(function (s) { return s !== 'Зөвшөөрсөн' && s !== 'Хэрэгжсэн' || s === x.status; });
  h += (x.desc ? '<p style="margin:10px 0 4px">' + esc(x.desc) + '</p>' : '') + (x.evidence ? '<p class="aic-meta" style="white-space:pre-wrap">Нотолгоо: ' + esc(x.evidence) + '</p>' : '') +
    (x.txn.length ? '<p class="aic-meta">Гүйлгээ: ' + esc(x.txn.slice(0, 30).join(', ')) + (x.txn.length > 30 ? ' …' : '') + '</p>' : '') + (x.impact ? '<p class="aic-meta">Нөлөө: ' + esc(x.impact) + (x.impactAmt != null ? ' (' + fmt(x.impactAmt) + ')' : '') + '</p>' : '') +
    (x.suggest ? '<p class="aic-meta">Санал: ' + esc(x.suggest) + '</p>' : '') + (x.resolution ? '<p class="aic-meta">Шийдвэрлэлт: ' + esc(x.resolution) + '</p>' : '');
  h += '<div class="aic-form"><label>Төлөв<select id="aicSs">' + stOpts.map(function (s) { return '<option' + (s === x.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label>' +
    '<label>Шийдвэрлэлт (шийдвэрлэгдсэн бол)<select id="aicSr"><option value="">—</option>' + AIC_RESS.map(function (s) { return '<option' + (s === x.resolution ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label>' +
    '<label>Түвшин<select id="aicSv">' + AIC_SEVS.map(function (s) { return '<option' + (s === x.severity ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label>' +
    '<label>Хариуцагч<input id="aicSo" maxlength="40" value="' + esc(x.owner) + '" list="aicOwners"></label><label>Хугацаа<input id="aicSd" type="date" value="' + esc(x.due) + '"></label></div>' +
    '<datalist id="aicOwners"><option>Эзэн</option><option>Болормаа</option><option>Батаа</option><option>Менежер</option></datalist>' +
    '<div class="aic-form"><label>Тэмдэглэл<textarea id="aicSn" rows="2" maxlength="500"></textarea></label></div>' +
    '<div class="aic-act"><button class="b-btn primary" onclick="aicSaveSt(\'' + esc(x.id) + '\')">Хадгалах</button>' + (x.rule && /^al_/.test(x.rule) && BUSINESSES[x.biz] ? '<button class="b-btn" onclick="aicDrill(\'' + esc(x.biz) + '\',\'' + esc((x.suggest.match(/: (\S+)$/) || [, 'home'])[1]) + '\')">Шийдэх хуудас →</button>' : '') + '</div>' +
    '<div class="aic-meta" style="margin-top:10px"><b>Түүх</b>' + (!hist ? ' — ачаалж байна…' : !hist.length ? ' — алга' : '<ul style="margin:4px 0 0;padding-left:18px">' + hist.map(function (r) { return '<li>' + esc(r.at) + ' · ' + esc(r.who) + ': ' + esc(r.from ? r.from + ' → ' : '') + esc(r.to) + (r.note ? ' — ' + esc(r.note) : '') + '</li>'; }).join('') + '</ul>') + '</div>';
  return h + '</div>';
}
function aicToggle(id) { AICS.open = AICS.open === id ? '' : id; render(); if (AICS.open === id) aicHistLoad(id); }
function aicHistLoad(id) { aicPost({ op: 'issue_history', id: id }, function (err, d) { AICS.hist[id] = err ? [] : d.items; if (AICS.open === id) render(); }); }
function aicSaveSt(id) {
  var b = { op: 'issue_status', id: id, status: $('aicSs').value, resolution: $('aicSr').value, severity: $('aicSv').value, owner: $('aicSo').value.trim(), due: $('aicSd').value, note: $('aicSn').value.trim() };
  aicPost(b, function (err) { if (err) { toast(aicErr(err)); return; } toast('Хадгаллаа'); delete AICS.hist[id]; aicLoadIssues(function () { AICS.open = id; render(); aicHistLoad(id); }, true); });
}
function aicNew() {
  var t = $('aicNt').value.trim(); if (!t) { toast('Нэр бичнэ үү'); return; }
  aicPost({ op: 'issue_upsert', issues: [{ biz: $('aicNb').value, title: t, severity: $('aicNs').value, due: $('aicNd').value, desc: $('aicNx').value.trim(), suggest: $('aicNg').value.trim(), source: 'Эзэн' }] }, function (err, d) {
    if (err) { toast(aicErr(err)); return; } var r = (d.results || [])[0] || {};
    toast(r.created ? 'Бүртгэлээ: ' + r.id : r.updated ? 'Ижил асуудал бүртгэлтэй байсан: ' + r.id : 'Алдаа: ' + (r.error || '')); AICS.open = ''; AICS.issues = null; render();
  });
}
function aicRunCheck() {
  if (AICS.busy) return; AICS.busy = 'check'; render();
  aicSync(function (err, d) { AICS.busy = ''; toast(err ? aicErr(err) : 'Шалгалт: шинэ ' + (d.created || 0) + ', давтагдсан ' + (d.updated || 0)); aicLoadIssues(null, true); });
}

// ── зөвшөөрөл, ажлын төлөв, архив ──
// ── Миний зөвшөөрөл (Ш2): засварын ноорог — одоогийн/шинэ бүртгэл, Дт/Кт, нөлөө (системийн тооцоо), 4 үйлдэл, багцаар батлах ──
var AICP = { items: null, err: '', sel: {}, open: '', flt: 'pending' };
var AICP_DEC = { 'Зөвшөөрөл хүлээж буй': 1, 'Мэдээлэл хүлээж буй': 1 };
function aicFetch(body, cb) {   // чимээгүй уншилт (busy/toast-гүй)
  body.token = token; body.v = JS_VER;
  fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body) }).then(function (r) { return r.json(); })
    .then(function (d) { var e = d && d.status === 'ok' ? null : (d && d.error) || 'error'; if (e === 'auth') authLost(); cb(e, d); }).catch(function () { cb('network'); });
}
function aicLoadProps(cb, force) {
  if (AICP.items && !force) return cb && cb();
  aicFetch({ type: 'admin_proposal', op: 'list' }, function (err, d) { AICP.items = err ? [] : d.items || []; AICP.err = err || ''; if (cb) cb(); else render(); });
}
function aicAccNm(c) { c = String(c || ''); return c.split(',').map(function (k) { return ACC[k] ? k + ' ' + ACC[k].name : k; }).join(', '); }
function aicImpact(x) {   // ашиг, мөнгөнд үзүүлэх нөлөө — дансны төрлөөр (системийн тооцоо, AI биш)
  if (!x.dr || !x.cr || x.amount == null || /,/.test(x.dr + x.cr)) return '';
  var a = Number(x.amount) || 0, sg = x.detail && x.detail.cancelId ? -1 : 1, D = ACC[x.dr] || {}, C = ACC[x.cr] || {}, pr = 0, mo = 0;
  var revL = function (t) { return t === 'rev' || t === 'contra'; }, expL = function (t) { return t === 'exp' || t === 'cogs'; };
  if (revL(C.type)) pr += a; if (revL(D.type)) pr -= a; if (expL(D.type)) pr -= a; if (expL(C.type)) pr += a;
  if (D.cash) mo += a; if (C.cash) mo -= a;
  pr *= sg; mo *= sg;
  var s = function (v) { return v ? (v > 0 ? '+' : '−') + fmt(Math.abs(v)) : '0'; };
  return 'Ашигт ' + s(pr) + ' · Мөнгөнд ' + s(mo) + ' · Дт = Кт (баланс тэнцүү)' + (sg < 0 ? ' · цуцлах тул эсрэг нөлөөтэй' : '');
}
function aicCurHtml(cur) {
  if (!cur) return '';
  var L = Array.isArray(cur) ? cur : [cur];
  return '<div class="aic-meta"><b>Одоогийн бүртгэл</b><ul style="margin:4px 0 0;padding-left:18px">' + L.slice(0, 10).map(function (r) {
    return '<li>' + esc([r.id, r.date, r.dr ? aicAccNm(r.dr) + ' / ' + aicAccNm(r.cr) : (r.item || r.desc || r.type || ''), r.amount != null ? fmt(r.amount) : (r.credit || r.debit ? fmt((r.credit || 0) - (r.debit || 0)) : ''), r.pay || '', r.status || 'идэвхтэй']
      .filter(function (z) { return z !== '' && z != null; }).join(' · ')) + '</li>'; }).join('') + '</ul></div>';
}
function aicNewHtml(x) {
  var d = x.detail || {}, L = d.entries || (d.entry ? [d.entry] : []);
  if (d.cancelId) return '<div class="aic-meta"><b>Шинэ</b>: бүртгэл ' + esc(d.cancelId) + '-ийг цуцлах (устгахгүй — «Устгасан» төлөвтэй)</div>';
  if (L.length) return '<div class="aic-meta"><b>Шинэ бүртгэл</b><ul style="margin:4px 0 0;padding-left:18px">' + L.slice(0, 10).map(function (e) {
    return '<li>' + esc((e.date || '') + ' · Дт ' + aicAccNm(e.dr) + ' / Кт ' + aicAccNm(e.cr) + ' · ' + fmt(e.amount) + (e.desc ? ' · ' + e.desc : '') + (e.partner ? ' · ' + e.partner : '')) + '</li>'; }).join('') + '</ul></div>';
  if (d.payId) return '<div class="aic-meta"><b>Шинэ</b>: баримт ' + esc(d.payId) + '-ийн төлбөрийн хэлбэр → ' + esc(d.pay || '') + '</div>';
  return x.summary ? '<div class="aic-meta"><b>Шинэ</b>: <span style="overflow-wrap:anywhere">' + esc(x.summary) + '</span></div>' : '';
}
function aicPropCard(x) {
  var bn = BUSINESSES[x.biz] ? BUSINESSES[x.biz].name : x.biz, dec = !!AICP_DEC[x.status], op = AICP.open === x.id, sel = !!AICP.sel[x.id];
  var h = '<div class="aic-iss" id="ap_' + esc(x.id) + '"><div class="aic-iss-h">' + (dec && x.batchOk ? '<input type="checkbox" aria-label="Багцад сонгох" style="width:22px;height:22px" ' + (sel ? 'checked ' : '') + 'onclick="event.stopPropagation();aicSel(\'' + esc(x.id) + '\',this.checked)">' : '') +
    '<span class="aic-sev aic-' + esc(x.risk) + '">' + esc(x.risk) + '</span><b onclick="aicPOpen(\'' + esc(x.id) + '\')" style="cursor:pointer">' + esc(x.reason || x.what || x.type) + '</b><span class="muted" style="font-size:12.5px">' + esc(x.status) + '</span></div>' +
    '<div class="aic-meta">' + esc(x.id) + ' · ' + esc(bn) + ' · ' + esc(x.created) + ' · ' + esc(x.who) + (x.amount != null ? ' · ' + fmt(x.amount) : '') + (x.period ? ' · хугацаа ' + esc(x.period) : '') + (x.issue ? ' · ' + esc(x.issue) : '') + '</div>';
  if (!op && !(dec && AICP.flt === 'pending')) return h + '</div>';
  var imp = aicImpact(x);
  h += (x.dr ? '<div class="aic-meta">Дт <b>' + esc(aicAccNm(x.dr)) + '</b> · Кт <b>' + esc(aicAccNm(x.cr)) + '</b>' + (x.amount != null ? ' · дүн <b>' + fmt(x.amount) + '</b>' : '') + (x.date ? ' · ' + esc(x.date) : '') + '</div>' : '') +
    aicCurHtml(x.current) + aicNewHtml(x) + (imp ? '<div class="aic-meta">Нөлөө: ' + esc(imp) + '</div>' : '') +
    (x.evidence ? '<div class="aic-meta" style="white-space:pre-wrap">Нотолгоо: ' + esc(x.evidence) + '</div>' : '') +
    (x.period === 'Түгжсэн' ? '<div class="aic-meta" style="color:var(--expense)">Түгжсэн хугацаа — батлахад хэрэгжихгүй. Нээлттэй хугацаанд залруулга санал болгуулна уу.</div>' : '') +
    (x.notes ? '<div class="aic-meta" style="white-space:pre-wrap">Тэмдэглэл:\n' + esc(x.notes) + '</div>' : '') + (x.result && !dec ? '<div class="aic-meta">Үр дүн: ' + esc(x.result.slice(0, 200)) + '</div>' : '');
  if (dec) h += '<div class="aic-form"><label>Тайлбар (дахин шалгуулах, нэмэлт мэдээлэлд заавал)<textarea id="apN_' + esc(x.id) + '" rows="2" maxlength="500"></textarea></label></div>' +
    '<div class="aic-act"><button class="b-btn primary" onclick="aicPDo(\'' + esc(x.id) + '\',\'approve\')"' + (x.period === 'Түгжсэн' ? ' disabled' : '') + '>Зөвшөөрөх</button><button class="b-btn" onclick="aicPDo(\'' + esc(x.id) + '\',\'reject\')">Татгалзах</button>' +
    '<button class="b-btn" onclick="aicPDo(\'' + esc(x.id) + '\',\'recheck\')">Дахин шалгуулах</button><button class="b-btn" onclick="aicPDo(\'' + esc(x.id) + '\',\'info\')">Нэмэлт мэдээлэл</button>' +
    (x.issue ? '<button class="b-btn" onclick="AICS.flt.st=\'all\';AICS.open=\'' + esc(x.issue) + '\';aicOpen(\'issues\');aicHistLoad(\'' + esc(x.issue) + '\')">Асуудал →</button>' : '') + '</div>';
  return h + '</div>';
}
function aicSel(id, on) { if (on) AICP.sel[id] = 1; else delete AICP.sel[id]; render(); }
function aicPOpen(id) { AICP.open = AICP.open === id ? '' : id; render(); }
var AICP_MSG = { approve: 'Зөвшөөрлөө', reject: 'Татгалзлаа', recheck: 'Болормаад дахин шалгуулахаар буцаалаа', info: 'Нэмэлт мэдээлэл хүслээ' };
var AICP_WHY = { stale: 'Хэрэгжүүлсэнгүй — одоогийн бүртгэл ноорог гарснаас хойш өөрчлөгдсөн', locked: 'Хэрэгжүүлсэнгүй — түгжсэн хугацаа', already: 'Өмнө нь хэрэгжсэн байна — дахин бичээгүй', payload_changed: 'Хэрэгжүүлсэнгүй — ноорог өөрчлөгдсөн' };
function aicPDo(id, op) {
  var nEl = $('apN_' + id), note = nEl ? nEl.value.trim() : '';
  if ((op === 'recheck' || op === 'info') && !note) { toast('Тайлбар бичнэ үү'); if (nEl) nEl.focus(); return; }
  post({ type: 'admin_proposal', op: op, id: id, note: note }, function (err, d) {
    if (err) { toast(({ state: 'Энэ ноорог аль хэдийн шийдэгдсэн', note: 'Тайлбар бичнэ үү' })[err] || aicErr(err)); aicLoadProps(null, true); return; }
    var r = d.results && d.results[0];
    toast(op === 'approve' && r ? (r.status === 'Амжилттай' ? 'Зөвшөөрч хэрэгжүүллээ' : AICP_WHY[r.error] || 'Хэрэгжүүлэхэд алдаа: ' + r.error) : AICP_MSG[op]);
    delete AICP.sel[id]; AICS.issues = null; aicLoadProps(null, true);
    if (op === 'approve' && r && r.status === 'Амжилттай' && typeof refresh === 'function') refresh();
  });
}
function aicBatch() {
  var ids = Object.keys(AICP.sel); if (!ids.length) return;
  post({ type: 'admin_proposal', op: 'batch', ids: ids }, function (err, d) {
    if (err) { toast(({ batch_rule: 'Багцад зөвхөн LOW/MEDIUM, ₮500,000-аас бага, нээлттэй хугацааны ноорог орно', batch_biz: 'Багцад нэг компанийн ноорог л орно', batch_size: 'Багцад 20 хүртэл ноорог' })[err] || aicErr(err)); return; }
    var bad = (d.results || []).filter(function (r) { return r.status !== 'Амжилттай'; });
    toast('Багц: ' + d.done + ' хэрэгжсэн' + (bad.length ? ', ' + bad.length + ' хэрэгжээгүй (' + bad.map(function (r) { return AICP_WHY[r.error] || r.error; }).join('; ') + ')' : ''));
    AICP.sel = {}; AICS.issues = null; aicLoadProps(null, true); if (d.done && typeof refresh === 'function') refresh();
  });
}
function aicApprovalsBody() {
  aicCss();
  if (!AICP.items) { aicLoadProps(); return '<p class="muted">Ачаалж байна…</p>'; }
  var F = AICP.flt, L = AICP.items.filter(function (x) { return F === 'all' || (F === 'pending' ? AICP_DEC[x.status] : !AICP_DEC[x.status]); });
  Object.keys(AICP.sel).forEach(function (id) { if (!AICP.items.some(function (x) { return x.id === id && x.batchOk; })) delete AICP.sel[id]; });
  var n = Object.keys(AICP.sel).length, pend = AICP.items.filter(function (x) { return AICP_DEC[x.status]; }).length;
  var bar = '<div class="aic-chips">' + [['pending', 'Хүлээгдэж буй (' + pend + ')'], ['done', 'Шийдсэн'], ['all', 'Бүгд']].map(function (t) { return '<button class="aic-chip' + (F === t[0] ? ' on' : '') + '" onclick="AICP.flt=\'' + t[0] + '\';render()">' + t[1] + '</button>'; }).join('') + '</div>' +
    (F === 'pending' ? '<div class="aic-act" style="margin-top:0"><button class="b-btn primary" ' + (n ? '' : 'disabled ') + 'onclick="aicBatch()">Сонгосныг батлах (' + n + ')</button></div><p class="aic-meta">Багцад зөвхөн LOW/MEDIUM эрсдэлтэй, ₮500,000-аас бага, нээлттэй хугацааны, нэг компанийн ноорог (20 хүртэл). Батлах бүрт нууц үгээ дахин асууж болно (10 минутад нэг удаа).</p>' : '');
  return bar + (AICP.err ? '<p class="muted">' + esc(aicErr(AICP.err)) + '</p>' : '') + (L.length ? L.map(aicPropCard).join('') : '<p class="muted" style="margin-top:12px">' + (F === 'pending' ? 'Зөвшөөрөл хүлээж буй ноорог алга.' : 'Алга.') + '</p>');
}
function aicApprovals() {
  return aicHead('Миний зөвшөөрөл', 'AI шууд засахгүй — ноорог гаргана. Та «Зөвшөөрөх» дарахад систем тусдаа бүртгэлтэйгээр (таны нэрээр) хэрэгжүүлнэ; давхар бичихгүй, түгжсэн хугацааг өөрчлөхгүй.') + aicApprovalsBody();
}
// Хуучин «AI санал» хуудас (Санхүү → aiprop) ижил дэлгэцийг харуулна — хоёр өөр газар биш
if (typeof aipropView === 'function') aipropView = function () { return '<div class="card"><h2>AI санал</h2>' + aicApprovalsBody() + '</div>'; };
function aicFlag(on) {
  aicPost({ op: 'flag', on: on }, function (err, d) { if (err) { toast(aicErr(err)); return; } AICS.on = !!d.on; AICS.reports = AICS.issues = null; toast(d.on ? 'AI нягтлан асаалаа' : 'AI нягтлан унтраалаа'); aicPing(); render(); });
}
function aicJobs() {
  var s = AICS.st || {}, on = AICS.on === true;
  if (!AICS.st && !AICS.ping && API_URL) setTimeout(aicPing, 0);
  var last = s.last || {}, rows = Object.keys(AIC_KIND).map(function (k) { var r = last[k]; return '<tr><td>' + AIC_KIND[k] + '</td><td>' + (r ? esc(r.id) : '—') + '</td><td class="nw">' + (r ? esc(r.at) : '—') + '</td><td>' + (r ? esc(r.source) : '') + '</td></tr>'; }).join('');
  var sev = (s.issues || {}).bySev || {};
  return aicHead('Ажлын төлөв', 'AI нягтлангийн модуль: ' + (on ? 'асаалттай' : AICS.on === false ? 'унтраалттай' : 'шалгаж байна…') + (s.server ? ' · сервер ' + esc(s.server) : '')) +
    '<div class="card"><h2>Модуль</h2><p class="muted">Унтраавал цэс нуугдаж, тайлан/асуудлын бүртгэл зогсоно. Санхүүгийн бүртгэлд нөлөөгүй — өгөгдөл тусдаа хуудсанд хадгалагдана.</p><div class="aic-act">' +
    (on ? '<button class="b-btn" onclick="aicFlag(false)">Унтраах</button>' : '<button class="b-btn primary" onclick="aicFlag(true)">Асаах</button>') + '</div></div>' +
    (on ? '<div class="card"><h2>Сүүлийн тайлан</h2><div class="aic-scroll"><table class="rep-t"><tr><th>Төрөл</th><th>ID</th><th>Хэзээ</th><th>Эх</th></tr>' + rows + '</table></div>' +
      '<p class="muted" style="margin-top:8px">Нийт тайлан ' + (s.reports || 0) + ' · нээлттэй асуудал ' + ((s.issues || {}).open || 0) + ' (CRITICAL ' + (sev.CRITICAL || 0) + ', HIGH ' + (sev.HIGH || 0) + ', MEDIUM ' + (sev.MEDIUM || 0) + ', LOW ' + (sev.LOW || 0) + ')</p></div>' : '') +
    '<div class="card"><h2>Хийгдэж буй шатууд</h2><ul style="margin:0;padding-left:0;list-style:none">' +
    [['Нэгдсэн тойм, тайлан хадгалах, архив, PDF, асуудлын бүртгэл', '✓ Ажиллаж байна (1-р шат)'], ['Болормаагийн JSON тайлан импорт', '✓ Ажиллаж байна («Тайлангийн архив»)'],
      ['Автомат хуваарьт тайлан', '— Хийхгүй (эзний шийдвэр 2026-11-25): тайланг товчоор эсвэл Болормаа гаргана'], ['Засварын ноорог (Дт/Кт, нөлөө), 4 үйлдэл, багцаар батлах', '✓ Ажиллаж байна (2-р шат)'], ['Болормаатай ярилцах', '— Claude чатаар (эзний шийдвэр 2026-11-25); системд чат, асуултын дараалал байхгүй']]
      .map(function (r) { return '<li style="padding:8px 0;border-top:1px solid var(--border)">' + r[0] + '<div class="aic-meta">' + r[1] + '</div></li>'; }).join('') + '</ul></div>';
}
function aicArchive() {
  if (!AICS.reports) { aicLoadReports(); return aicHead('Тайлангийн архив') + '<p class="muted">Ачаалж байна…</p>'; }
  var L = AICS.reports, cur = AICS.cur && AICS.cur.index && AICS.sub === 'archive' && AICS.arcOpen ? AICS.cur : null;
  var act = '<div class="aic-act"><button class="b-btn" onclick="aicVerify()">Бүрэн бүтэн эсэхийг шалгах</button><label class="b-btn" style="display:inline-flex;align-items:center;cursor:pointer">JSON тайлан импортлох<input type="file" accept="application/json,.json" style="display:none" onchange="aicImport(this)"></label></div>';
  var t = L.length ? '<div class="aic-scroll"><table class="rep-t"><tr><th>ID</th><th>Төрөл</th><th>Хугацаа</th><th>Хувилбар</th><th>Эх</th><th>Үүсгэсэн</th><th>Тулгалт</th></tr>' + L.map(function (r) {
    return '<tr style="cursor:pointer" onclick="AICS.arcOpen=1;aicShow(\'' + esc(r.id) + '\')"><td class="nw">' + esc(r.id) + '</td><td>' + esc(AIC_KIND[r.kind] || r.kind) + '</td><td class="nw">' + esc(r.from + (r.to !== r.from ? ' – ' + r.to : '')) + '</td><td>' + r.version + '</td><td>' + esc(r.source) + '</td><td class="nw">' + esc(r.at) + ' · ' + esc(r.by) + '</td><td>' + esc(r.check || '') + '</td></tr>';
  }).join('') + '</table></div>' : '<p class="muted">Тайлан алга.</p>';
  return aicHead('Тайлангийн архив', 'Бүх хувилбар хадгалагдана. Мөр дээр дарж нээнэ.') + act + (AICS.verify ? '<p class="muted">' + esc(AICS.verify) + '</p>' : '') + '<div class="card">' + t + '</div>' +
    (cur ? '<div class="card"><div class="aic-act no-print"><button class="b-btn" onclick="aicPdf()">PDF татах (A4)</button><button class="b-btn" onclick="AICS.arcOpen=0;AICS.cur=null;render()">Хаах</button></div>' + aicRepHtml(cur) + '</div>' : '');
}
function aicVerify() {
  aicPost({ op: 'report_verify' }, function (err, d) { AICS.verify = err ? aicErr(err) : d.ok ? '✓ ' + d.checked + ' тайлан бүрэн бүтэн, гинж тасраагүй' : '⚠ Өөрчлөгдсөн байж болзошгүй: ' + d.broken.join(', '); render(); });
}
function aicImport(inp) {
  var f = inp.files && inp.files[0]; if (!f) return;
  if (f.size > 400000) { toast('Файл хэт том'); return; }
  var rd = new FileReader();
  rd.onload = function () {
    var r; try { r = JSON.parse(rd.result); } catch (e) { toast('JSON уншигдсангүй'); return; }
    aicPost({ op: 'report_import', report: r }, function (err, d) {
      if (err) { toast(aicErr(err)); return; }
      toast('Импортлолоо: ' + d.id + (d.checks && d.checks.mismatch && d.checks.mismatch.length ? ' · системтэй ' + d.checks.mismatch.length + ' зөрүү' : ''));
      AICS.reports = null; AICS.verify = ''; AICS.arcOpen = 1; aicLoadReports(function () { aicShow(d.id); }, true);
    });
  };
  rd.readAsText(f);
}
// Эхний зураглал энэ файл ачаалагдахаас өмнө болдог — нэвтэрсэн бол нэг удаа дахин зурж, цэсэнд «AI нягтлан» нэмнэ
(function () {
  var kick = function () { var sn = document.getElementById('subnav'); if (typeof token !== 'undefined' && token && isOwner() && sn && sn.innerHTML) render(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kick); else setTimeout(kick, 0);
})();
