// ── И-БАРИМТ (PosAPI 3.0) ──
// Борлуулалт бүрийг дэлгүүрийн компьютер дээрх PosAPI руу илгээж, баримтын QR + сугалааг харуулж хэвлэнэ.
// АНХААР: PosAPI-ийн дүрмээр lottery, qrData-г хэвлэхээс өөрөөр ХАДГАЛАХЫГ ХОРИГЛОНО.
// Тиймээс зөвхөн ДДТД (id)-г бичлэгт хадгална, сугалаа/QR зөвхөн дэлгэц + хэвлэлтэд.

var LS_EB = 'nb_ebarimt_' + BIZ_KEY;   // энэ компьютерийн тохиргоо

function ebSettings() {
  // Анхдагчаар унтраалттай — PosAPI суусан компьютер дээр тохиргооноос асаана
  return load(LS_EB, { url: 'http://localhost:7080', test: false, on: false });
}
function ebConfig() {
  var s = ebSettings();
  return s.test ? EBARIMT_TEST : EBARIMT[BIZ_KEY];
}
function ebEnabled() {
  var s = ebSettings();
  var c = ebConfig();
  return !!(s.on && c && c.merchantTin);
}

// PosAPI руу явах барааны мөрүүд. Хүсэлт, дэлгэцийн баримт, хэвлэх баримт ГУРАВ эндээс авна — зөрөхгүй.
// Хөнгөлөлт, төлбөр хуваалтын мөр баримтад бараа болж орохгүй — хөнгөлөлтийг бараануудад хувь тэнцүүлэн шингээнэ.
function ebItems(lines) {
  var goods = lines.filter(function (r) { return !isAdj(r.item); });
  var paid = lines.reduce(function (a, r) { return a + Math.round(r.amount); }, 0), gross = goods.reduce(function (a, r) { return a + Math.round(r.amount); }, 0);
  var left = paid;
  return goods.map(function (r, i) {
    var amount = i === goods.length - 1 ? left : Math.round(Math.round(r.amount) * (gross ? paid / gross : 1)); left -= amount;
    return { row: r, name: r.item, unit: r.unit, qty: r.qty, unitPrice: Math.round(amount / (Number(r.qty) || 1) * 100) / 100, amount: amount };
  });
}
// Бараанд шингэсэн хөнгөлөлтийн дүн (баримт дээр мэдээлэл болгож харуулна)
function ebDiscount(lines) {
  return lines.reduce(function (a, r) { return a + (isAdj(r.item) ? 0 : Math.round(r.amount)); }, 0) - lines.reduce(function (a, r) { return a + Math.round(r.amount); }, 0);
}
// Төлбөрийн хэлбэр тус бүрийн цэвэр дүн — хуваан төлсөн бол баримт дээр хэлбэр бүрийг харуулна
function ebPayRows(lines) {
  var by = {}, order = [];
  lines.forEach(function (r) { var k = r.pay || 'Бэлэн'; if (!(k in by)) { by[k] = 0; order.push(k); } by[k] += Math.round(r.amount); });
  return order.filter(function (k) { return by[k] > 0; }).map(function (k) { return { name: k, amount: by[k] }; });
}
// Баримтын дүнг илгээсэн хэвээр нь: бутархайтай бол 2 орон (fmt бүхэлчилдэг)
function ebMoney(n) {
  n = Number(n) || 0;
  return n === Math.round(n) ? fmt(n) : '₮' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
// БҮНА код сервер дээр хадгалагддаггүй — захиалгаас / өөр төхөөрөмжөөс ирсэн мөрд барааны жагсаалтаас нэрээр нь олно
// (Sheet-ийн «Бараа» үндсэн жагсаалтыг дарна; идэвхгүй болгосон бараа ч олдоно)
function ebClsOf(name) {
  var n = baseItem(name).toLowerCase(), cls = '';
  (BIZ.products || []).concat((typeof sheetProducts !== 'undefined' && sheetProducts) || []).forEach(function (p) {
    if (p.cls && String(p.name).toLowerCase() === n) cls = String(p.cls);
  });
  return cls;
}

// Сагсны мөрүүдээс (нэг баримт) PosAPI-ийн хүсэлт үүсгэнэ
function ebBuildRequest(lines, buyer) {
  var c = ebConfig();
  var vatOf = function (amt) { return c.taxType === 'VAT_ABLE' ? Math.round(amt / 11 * 100) / 100 : 0; };
  var items = ebItems(lines).map(function (x) {
    var r = x.row, amount = x.amount;
    var cls = r.classificationCode || ebClsOf(r.item) || c.classificationCode || '';
    return {
      name: x.name,
      barCode: r.barCode || cls,
      barCodeType: r.barCode ? 'GS1' : 'UNDEFINED',
      classificationCode: cls,
      measureUnit: x.unit,
      qty: x.qty,
      unitPrice: x.unitPrice,
      totalVAT: vatOf(amount),
      totalCityTax: 0,
      totalAmount: amount,
    };
  });
  var total = items.reduce(function (a, it) { return a + it.totalAmount; }, 0);
  var vat = Math.round(items.reduce(function (a, it) { return a + it.totalVAT; }, 0) * 100) / 100;
  var req = {
    branchNo: c.branchNo || '001',
    totalAmount: total,
    totalVAT: vat,
    totalCityTax: 0,
    merchantTin: c.merchantTin,
    posNo: c.posNo || '',
    type: buyer && buyer.tin ? 'B2B_RECEIPT' : 'B2C_RECEIPT',
    billIdSuffix: String(Date.now()).slice(-6),
    receipts: [{
      totalAmount: total,
      totalVAT: vat,
      totalCityTax: 0,
      taxType: c.taxType,
      merchantTin: c.merchantTin,
      items: items,
    }],
    payments: ebPayments(lines, total),
  };
  var dc = ebSettings().district || c.districtCode || (ebSettings().test ? '2501' : '');
  if (dc) req.districtCode = dc;
  if (buyer && buyer.tin) req.customerTin = buyer.tin;
  return req;
}

// Төлбөрийн хэлбэр тус бүрийн дүн (хуваан төлсөн бол хэд хэдэн) — нийлбэр нь баримтын дүнтэй яг тэнцүү
function ebPayments(lines, total) {
  var by = {};
  lines.forEach(function (r) { var code = EBARIMT_PAY[r.pay] || 'CASH'; by[code] = (by[code] || 0) + Math.round(r.amount); });
  var out = Object.keys(by).filter(function (k) { return by[k] > 0; }).map(function (k) { return { code: k, status: 'PAID', paidAmount: by[k] }; });
  var sumP = out.reduce(function (a, p) { return a + p.paidAmount; }, 0);
  if (!out.length) out = [{ code: 'CASH', status: 'PAID', paidAmount: total }]; else if (sumP !== total) out[0].paidAmount += total - sumP;
  return out;
}
// PosAPI руу илгээнэ. cb(err, res)
function ebSend(req, cb) {
  var url = ebSettings().url.replace(/\/+$/, '') + '/rest/receipt';
  var ctrl = window.AbortController ? new AbortController() : null;
  var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 30000);
  fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
    signal: ctrl ? ctrl.signal : undefined,
  })
    .then(function (res) { return res.text().then(function (t) { return { ok: res.ok, text: t }; }); })
    .then(function (x) {
      clearTimeout(timer);
      var data;
      try { data = JSON.parse(x.text); } catch (e) { data = null; }
      if (x.ok && data && data.status === 'SUCCESS' && data.id) cb(null, data);
      else cb(new Error((data && (data.message || data.msg)) || x.text.slice(0, 200) || 'PosAPI алдаа'));
    })
    .catch(function (e) {
      clearTimeout(timer);
      cb(new Error('PosAPI-д холбогдож чадсангүй. Энэ компьютер дээр PosAPI асаалттай эсэхийг шалгана уу. (' + e.message + ')'));
    });
}

// ── Баримт харуулах / хэвлэх ──
var ebLast = null;
function ebShowReceipt(res, lines) {
  ebLast = { res: res, lines: lines };
  var qr = '';
  if (res.qrData && window.qrcode) {
    var q = qrcode(0, 'M');
    q.addData(res.qrData);
    q.make();
    qr = q.createSvgTag({ cellSize: 3, margin: 2, scalable: true });
  }
  var first = lines[0];
  $('rcBody').innerHTML =
    '<div class="rc-biz">' + esc(ebConfig().legalName || BIZ.name) + '</div>' +
    '<div class="rc-sub">' + esc(BIZ.name) + '</div>' +
    '<div class="rc-row"><span>ТТД</span><span>' + esc(res.merchantTin || '') + '</span></div>' +
    '<div class="rc-row"><span>Огноо</span><span>' + esc(res.date || '') + '</span></div>' +
    '<div class="rc-row"><span>Худалдагч</span><span>' + esc(staffName) + '</span></div>' +
    (first.buyerName ? '<div class="rc-row"><span>Худалдан авагч</span><span>' + esc(first.buyerName) + '</span></div>' : '') +
    (first.buyerTin ? '<div class="rc-row"><span>Худалдан авагч ТТД</span><span>' + esc(first.buyerTin) + '</span></div>' : '') +
    '<div class="rc-line"></div>' +
    ebItems(lines).map(function (x) {
      return '<div class="rc-row"><span>' + esc(x.name) + '<br><small>' + x.qty + ' ' + esc(x.unit) + ' × ' + ebMoney(x.unitPrice) + '</small></span><span>' + ebMoney(x.amount) + '</span></div>';
    }).join('') +
    (ebDiscount(lines) > 0 ? '<div class="rc-row"><span><small>Үнэд орсон хөнгөлөлт</small></span><span><small>' + fmt(ebDiscount(lines)) + '</small></span></div>' : '') +
    '<div class="rc-line"></div>' +
    '<div class="rc-row rc-total"><span>НИЙТ</span><span>' + fmt(res.totalAmount) + '</span></div>' +
    (res.totalVAT ? '<div class="rc-row"><span>НӨАТ</span><span>' + ebMoney(res.totalVAT) + '</span></div>' : '') +
    (ebPayRows(lines).length > 1
      ? ebPayRows(lines).map(function (p) { return '<div class="rc-row"><span>Төлбөр · ' + esc(p.name) + '</span><span>' + fmt(p.amount) + '</span></div>'; }).join('')
      : '<div class="rc-row"><span>Төлбөр</span><span>' + esc(first.pay) + '</span></div>') +
    '<div class="rc-line"></div>' +
    (res.lottery ? '<div class="rc-lottery">Сугалаа: <b>' + esc(res.lottery) + '</b></div>' : '') +
    '<div class="rc-qr">' + qr + '</div>' +
    '<div class="rc-ddtd">ДДТД: ' + esc(res.id) + '</div>';
  openSheet('receiptSheet');
}
function ebPrint() {
  if (typeof lblPrintReceipt === 'function' && navigator.bluetooth && ebLast) return lblPrintReceipt(ebBlocks(ebLast.res, ebLast.lines));   // шошгоны принтертэй дэлгүүрт (Cozy) Niimbot-оор
  window.print();
}
function ebBlocks(res, lines) {
  var first = lines[0], L = [{ t: ebConfig().legalName || BIZ.name, px: 22, bold: 1, c: 1 }, { t: BIZ.name, px: 16, c: 1 },
    { l: 'ТТД', r: res.merchantTin || '', px: 16 }, { l: 'Огноо', r: res.date || '', px: 16 }, { l: 'Худалдагч', r: staffName, px: 16 }];
  if (first.buyerName) L.push({ l: 'Худалдан авагч', r: first.buyerName, px: 16 });
  if (first.buyerTin) L.push({ l: 'Худ. авагч ТТД', r: first.buyerTin, px: 16 });
  L.push({ line: 1 });
  ebItems(lines).forEach(function (x) { L.push({ t: x.name, px: 18, bold: 1 }, { l: x.qty + ' ' + x.unit + ' × ' + ebMoney(x.unitPrice), r: ebMoney(x.amount), px: 17 }); });
  if (ebDiscount(lines) > 0) L.push({ l: 'Үнэд орсон хөнгөлөлт', r: fmt(ebDiscount(lines)), px: 15 });
  L.push({ line: 1 }, { l: 'НИЙТ', r: fmt(res.totalAmount), px: 24, bold: 1 });
  if (res.totalVAT) L.push({ l: 'НӨАТ', r: ebMoney(res.totalVAT), px: 17 });
  var pays = ebPayRows(lines);
  if (pays.length > 1) pays.forEach(function (p) { L.push({ l: 'Төлбөр · ' + p.name, r: fmt(p.amount), px: 17 }); });
  else L.push({ l: 'Төлбөр', r: first.pay, px: 17 });
  L.push({ line: 1 });
  if (res.lottery) L.push({ t: 'Сугалаа: ' + res.lottery, px: 20, bold: 1, c: 1 });
  if (res.qrData && window.qrcode) { var q = qrcode(0, 'M'); q.addData(res.qrData); q.make(); L.push({ qr: q }); }
  L.push({ t: 'ДДТД: ' + res.id, px: 14, c: 1 });
  return L;
}
function ebCloseReceipt() {
  closeSheet('receiptSheet');
  $('rcBody').innerHTML = '';   // сугалаа/QR-ийг санах ойноос арилгана
}

// ── Тохиргоо (компьютер бүрт) ──
function openEbSettings() {
  var s = ebSettings();
  $('ebUrl').value = s.url;
  $('ebOn').checked = !!s.on;
  $('ebTest').checked = !!s.test;
  var d = s.district || '';
  $('ebDistrict').value = d.slice(0, 2);
  $('ebKhoroo').value = d ? String(parseInt(d.slice(2), 10)) : '';
  var c = EBARIMT[BIZ_KEY];
  $('ebInfo').textContent = c && c.merchantTin
    ? 'ТТД: ' + c.merchantTin + ' · ' + c.taxType
    : 'Энэ бизнесийн ТТД config.js-д бүртгэгдээгүй байна (зөвхөн туршилтын горим ажиллана).';
  openSheet('ebSheet');
}
function saveEbSettings() {
  var dist = $('ebDistrict').value, kh = parseInt($('ebKhoroo').value, 10);
  if ($('ebOn').checked && !$('ebTest').checked && (!dist || !kh)) { toast('Дэлгүүрийн дүүрэг, хороог сонгоно уу'); return; }
  save(LS_EB, {
    url: $('ebUrl').value.trim() || 'http://localhost:7080', on: $('ebOn').checked, test: $('ebTest').checked,
    district: dist && kh ? dist + (kh < 10 ? '0' : '') + kh : '',
  });
  closeSheet('ebSheet');
  renderEbBadge();
  toast('✓ Хадгалагдлаа');
}
function testEbConnection() {
  var url = ($('ebUrl').value.trim() || 'http://localhost:7080').replace(/\/+$/, '') + '/rest/info';
  $('ebTestResult').textContent = 'Шалгаж байна...';
  fetch(url).then(function (res) { return res.text(); }).then(function (t) {
    $('ebTestResult').textContent = '✓ PosAPI холбогдлоо: ' + t.slice(0, 160);
  }).catch(function (e) {
    $('ebTestResult').textContent = '✗ Холбогдсонгүй: ' + e.message;
  });
}
function renderEbBadge() {
  var el = $('ebBadge');
  if (!el) return;
  if (BIZ.ebarimt === false) { el.style.display = 'none'; return; }   // И-баримтгүй бизнес (Cozy) — тэмдэг хэрэггүй
  var s = ebSettings();
  el.textContent = ebEnabled() ? (s.test ? 'И-баримт · туршилт' : 'И-баримт идэвхтэй') : 'И-баримт унтраалттай';
  el.className = 'eb-badge' + (ebEnabled() ? (s.test ? ' test' : ' on') : '');
}

// ── Баримт буцаах (DELETE /rest/receipt) ──
// Зөвхөн иргэн баталгаажуулаагүй баримт шууд идэвхгүй болно; баталгаажсан бол иргэн аппаараа зөвшөөрнө.
function ebReturn(id) {
  var all = load(LS_REC, []);
  var r = all.filter(function (x) { return x.id === id; })[0];
  if (!r || !r.ddtd) return;
  var lines = all.filter(function (x) { return x.ddtd === r.ddtd && !x.returned && !/ \(буцаалт\)$/.test(x.item); });   // хөнгөлөлт, хуваалтын мөр хамт
  var total = lines.reduce(function (a, x) { return a + x.amount; }, 0);
  ptConfirm('Энэ баримтыг бүхэлд нь буцаах уу?\n\n' + lines.filter(function (x) { return !isAdj(x.item); }).map(function (x) { return '• ' + x.item + ' · ' + fmt(x.amount); }).join('\n') +
    '\nНийт: ' + fmt(total) + '\nДДТД ' + r.ddtd, function () {
  var url = ebSettings().url.replace(/\/+$/, '') + '/rest/receipt';
  fetch(url, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: r.ddtd, date: r.ebDate }),
  })
    .then(function (res) { return res.text().then(function (t) { return { ok: res.ok, status: res.status, text: t }; }); })
    .then(function (x) {
      var data; try { data = JSON.parse(x.text); } catch (e) { data = null; }
      var msg = data && (data.message || data.msg || data.error);
      if (!x.ok || msg || (data && data.status && data.status !== 'SUCCESS' && data.status !== 200)) {
        alert('Буцааж чадсангүй:\n' + (msg || x.text.slice(0, 300) || ('HTTP ' + x.status)));
        return;
      }
      // PosAPI-ийн хариуг ажилтанд харуулна (хоосон бол амжилттай)
      if (x.text && x.text.trim() && x.text.trim() !== '{}') alert('PosAPI хариу:\n' + x.text.slice(0, 300));
      // эх мөрүүдийг тэмдэглээд, хасах дүнтэй буцаалтын мөрүүд нэмнэ (тайланд цэвэр дүн зөв гарна)
      all = load(LS_REC, []);
      all.forEach(function (y) { if (y.ddtd === r.ddtd) y.returned = true; });
      save(LS_REC, all);
      addRecords(lines.map(function (y) {
        return {
          type: 'sale', item: y.item + ' (буцаалт)', qty: -y.qty, unit: y.unit, price: y.price,
          amount: -y.amount, pay: y.pay, customer: y.customer || '', bill: y.bill ? y.bill + '-r' : '', note: 'Буцаалт · ДДТД ' + r.ddtd,
        };
      }));
      toast('✓ Баримт буцаагдлаа');
    })
    .catch(function (e) { toast('PosAPI-д холбогдож чадсангүй: ' + e.message); });
});
}

// ── Гараар илгээх + анхааруулга (сугалаа дуусах, 3 хоногийн хугацаа) ──
// PosAPI-д цугласан баримтыг нэгдсэн системд илгээнэ; амжилттай бол цагийг тэмдэглэнэ
function ebSentKey() { return 'nb_ebsent_' + BIZ_KEY + (ebSettings().test ? '_test' : ''); }
function ebSendData() {
  var key = ebSentKey(), ctrl = window.AbortController ? new AbortController() : null;
  var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 60000);
  return fetch(ebSettings().url.replace(/\/+$/, '') + '/rest/sendData', { signal: ctrl ? ctrl.signal : undefined }).then(function (res) {
    clearTimeout(timer);
    if (res.ok) save(key, Date.now());
    return res;
  }, function (e) { clearTimeout(timer); throw e; });
}
// Автоматаар: ажилтны хуудас нээлттэй үед 6 цаг тутам (шаардлага: өдөрт нэгээс доошгүй удаа).
// Амжилтгүй бол дараагийн шалгалтаар (30 минутын дараа) дахин оролдоно.
var EB_AUTO_MS = 6 * 3600e3, ebAutoBusy = false;
function ebAutoSend() {
  if (!ebEnabled() || ebAutoBusy) return;
  var age = Date.now() - (Number(load(ebSentKey(), 0)) || 0);
  if (age >= 0 && age < EB_AUTO_MS) return;
  ebAutoBusy = true;
  ebSendData().then(function (res) { ebAutoBusy = false; if (res.ok) ebWarnInfo(); }, function () { ebAutoBusy = false; });
}
function ebCheckInfo() { ebAutoSend(); ebWarnInfo(); }
function ebSendNow() {
  $('ebTestResult').textContent = 'Илгээж байна...';
  ebSendData().then(function (res) {
    $('ebTestResult').textContent = res.ok ? '✓ Нэгдсэн системд илгээлээ' : '✗ Илгээж чадсангүй (' + res.status + ')';
    ebCheckInfo();
  }).catch(function (e) { $('ebTestResult').textContent = '✗ ' + e.message; });
}
function ebWarnInfo() {
  var el = $('ebWarn');
  if (!el || !ebEnabled()) { if (el) el.style.display = 'none'; return; }
  fetch(ebSettings().url.replace(/\/+$/, '') + '/rest/info')
    .then(function (res) { return res.json(); })
    .then(function (info) {
      var w = [];
      if (typeof info.leftLotteries === 'number' && info.leftLotteries < 1000) {
        w.push(info.leftLotteries <= 0
          ? 'Сугалаа дууссан — баримт сугалаагүй хэвлэгдэнэ. → "Одоо илгээх" дарна уу.'
          : 'Сугалаа дуусах дөхлөө (' + info.leftLotteries + ' үлдсэн). → "Одоо илгээх" дарна уу.');
      }
      var last = info.lastSentDate ? new Date(String(info.lastSentDate).replace(' ', 'T')) : null;
      if (last && last.getFullYear() > 2000) {
        var days = (Date.now() - last.getTime()) / 864e5;
        if (days >= 2) w.push('Борлуулалтын мэдээг ' + Math.floor(days) + ' хоног илгээгээгүй (хуулиар 3 хоногт). → "Одоо илгээх" дарна уу.');
      }
      el.innerHTML = w.map(esc).join('<br>');
      el.style.display = w.length ? 'block' : 'none';
    })
    .catch(function () {
      el.textContent = 'PosAPI-д холбогдохгүй байна. Энэ компьютер дээр PosAPI асаалттай эсэхийг шалгана уу.';
      el.style.display = 'block';
    });
}

// ═══════════ БАРИМТЫН ТҮҮХ (#11) ═══════════
// Сүүлийн 45 хоногийн баримтууд: өмнөх өдрийн баримтыг ч буцаана, засварлана (шинэ баримт гарч хуучин нь «inactiveId»-аар хүчингүй болно),
// И-баримт гараагүй борлуулалтад дараа нь баримт гаргана (өмнөх сарынх бол «reportMonth»).
function ebHistGroups(days) {
  var cut = todayStr(new Date(Date.now() - (days || 45) * 864e5)), g = {}, order = [];
  load(LS_REC, []).filter(function (r) { return r.biz === BIZ_KEY && r.type === 'sale' && r.date >= cut && !/ \(буцаалт\)$/.test(r.item); }).forEach(function (r) {
    var k = r.ddtd ? 'D' + r.ddtd : r.bill ? 'B' + r.bill : 'R' + r.id;
    if (!g[k]) { g[k] = { key: k, ddtd: r.ddtd || '', ebDate: r.ebDate || '', date: r.date, time: r.time, pay: r.pay, lines: [], total: 0, returned: false, buyerTin: r.buyerTin || '', buyerName: r.buyerName || '', customer: '' }; order.push(k); }
    if (r.customer && !g[k].customer) g[k].customer = r.customer;
    g[k].lines.push(r); g[k].total += r.amount; if (r.returned) g[k].returned = true;
  });
  return order.map(function (k) { return g[k]; }).reverse();
}
function ensureHistSheet() {
  if ($('histSheet')) return;
  document.body.insertAdjacentHTML('beforeend', '<div class="sheet" id="histSheet" onclick="if(event.target===this)closeSheet(\'histSheet\')"><div class="panel">' +
    '<h2>Баримтын түүх</h2><p class="muted" style="font-size:12.5px">Сүүлийн 45 хоног. Өмнөх өдрийн баримтыг ч буцааж, засаж болно. И-баримт гараагүй борлуулалтад дараа нь баримт гаргана.</p>' +
    '<input class="search" type="search" id="histQ" placeholder="Бараа, хэрэглэгч, утас, ДДТД-аар хайх…" oninput="histSearch()" style="width:100%;max-width:none;margin-bottom:8px">' +
    '<ul class="list" id="histList"></ul><button class="btn ghost" onclick="closeSheet(\'histSheet\')">Хаах</button></div></div>');
}
function openEbHist() {
  ensureHistSheet();
  var on = ebEnabled(), list = ebHistGroups(45), lm = todayStr().slice(0, 7);
  $('histList').innerHTML = list.length ? list.map(function (g) {
    var items = g.lines.filter(function (l) { return !isAdj(l.item); }).map(function (l) { return esc(l.item) + (l.qty !== 1 ? ' × ' + l.qty : ''); }).join(', ');
    var old = g.date.slice(0, 7) < lm, tooOld = g.date < todayStr(new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1));
    var acts = '';
    if (g.ddtd && !g.returned && on) acts = '<button class="mini" onclick="ebReturn(\'' + g.lines[0].id + '\');closeSheet(\'histSheet\')">Буцаах</button>' +
      '<button class="mini" style="color:var(--accent)" onclick="ebEdit(\'' + g.key + '\')">Засах</button>';
    if (!g.ddtd && !g.returned && on) acts = tooOld ? '<small class="muted">өмнөх сараас хуучин — баримт гаргах боломжгүй</small>' :
      '<button class="mini" style="color:var(--accent)" onclick="ebIssueLate(\'' + g.key + '\')">Баримт гаргах' + (old ? ' (өмнөх сар)' : '') + '</button>';
    return '<li><span>' + items + '<small>' + esc(g.date) + ' ' + esc(g.time || '') + ' · ' + esc(g.pay || '') + (g.customer || g.buyerName ? ' · <b>' + esc(g.customer || g.buyerName) + '</b>' : '') +
      (g.returned ? ' · <b>буцаагдсан</b>' : g.ddtd ? ' · баримттай' : ' · <b style="color:var(--red)">баримтгүй</b>') + '</small>' +
      (g.ddtd ? '<small class="ddtd">ДДТД ' + esc(g.ddtd) + '</small>' : '') + (acts ? '<span style="display:flex;gap:6px;margin-top:4px;flex-wrap:wrap">' + acts + '</span>' : '') +
      '</span><span class="amt g">' + fmt(g.total) + '</span></li>';
  }).join('') : '<li class="muted">Сүүлийн 45 хоногт борлуулалт алга</li>';
  if (!on) $('histList').insertAdjacentHTML('afterbegin', '<li class="muted">И-баримт энэ компьютер дээр асаалттай биш — буцаах, засах, баримт гаргах боломжгүй.</li>');
  histSearch();
  openSheet('histSheet');
}
function histSearch() {   // мөрийг шууд шүүнэ (дахин зурахгүй)
  var q = String($('histQ').value).toLowerCase().trim();
  [].forEach.call($('histList').children, function (li) { if (li.querySelector('.amt')) li.style.display = !q || li.textContent.toLowerCase().indexOf(q) >= 0 ? '' : 'none'; });
}
// Засах: тухайн баримтын бараагаар сагс нээгдэнэ; шинэ баримт гарахад хуучин нь хүчингүй (inactiveId)
function ebEdit(key) {
  var g = ebHistGroups(45).filter(function (x) { return x.key === key; })[0]; if (!g) return;
  closeSheet('histSheet');
  openSale();
  sale.edit = { ddtd: g.ddtd, ebDate: g.ebDate, lines: g.lines };
  sale.cart = g.lines.filter(function (l) { return !isAdj(l.item); }).map(function (l) { return { name: l.item, unit: l.unit, price: l.price, listPrice: l.price, qty: l.qty, cls: l.classificationCode || ebClsOf(l.item) }; });
  var dsc = -g.lines.filter(function (l) { return baseItem(l.item) === DISC_ITEM; }).reduce(function (a, l) { return a + l.amount; }, 0);
  if (dsc > 0 && $('saleDisc')) { sale.discU = '₮'; $('saleDisc').value = dsc; setDiscU('₮'); }
  setPay(g.pay || 'Бэлэн');
  if (g.buyerTin) { $('saleTin').value = g.buyerTin; saleTinInput(); if ($('saleBuyer')) $('saleBuyer').value = g.buyerName || ''; }
  var note = $('saleEditNote');
  if (!note) { $('saleSheet').querySelector('.panel h2').insertAdjacentHTML('afterend', '<p id="saleEditNote" class="pending" style="display:block"></p>'); note = $('saleEditNote'); }
  note.style.display = 'block';
  note.textContent = 'Засвар: ' + g.date + '-ний баримт (ДДТД ' + g.ddtd + '). Шинэ баримт гарахад хуучин нь хүчингүй болно.';
  renderChips(); renderCart();
}
// Засварын дараа: хуучин мөрүүдийг буцаалт болгож, шинэ мөрүүдийг борлуулалт болгоно
function ebEditDone(edit) {
  var all = load(LS_REC, []);
  all.forEach(function (y) { if (y.ddtd === edit.ddtd) y.returned = true; });
  save(LS_REC, all);
  var neg = edit.lines.map(function (y) {
    return { type: 'sale', item: y.item + ' (буцаалт)', qty: -y.qty, unit: y.unit, price: y.price, amount: -y.amount, pay: y.pay, customer: y.customer || '',
             bill: y.bill ? y.bill + '-e' : '', note: 'Засвар · хуучин ДДТД ' + edit.ddtd };
  });
  addRecords(neg);
  neg.forEach(function (r) { stockTake(String(r.item).replace(/ \(буцаалт\)$/, ''), r.qty); });   // үлдэгдэлд буцаана
}
// Нөхөж олгох: баримт гараагүй борлуулалтад баримт гаргана; өмнөх сарынх бол reportMonth
function ebIssueLate(key) {
  var g = ebHistGroups(45).filter(function (x) { return x.key === key; })[0]; if (!g) return;
  var lm = todayStr().slice(0, 7), rm = g.date.slice(0, 7) < lm ? g.date.slice(0, 7) : '';
  // Буцаалттай борлуулалтыг бүтэн дүнгээр баримтжуулахгүй (буцаалтын мөр энэ жагсаалтад ордоггүй)
  var bill = g.lines[0].bill;
  if (bill && load(LS_REC, []).some(function (r) { return r.bill === bill && / \(буцаалт\)$/.test(r.item); })) {
    alert('Энэ борлуулалтад буцаалт бүртгэгдсэн тул баримтын дүн зөрнө. Эндээс баримт гаргахгүй — удирдлагад хэлнэ үү.'); return;
  }
  var noCls = g.lines.filter(function (l) { return !isAdj(l.item) && !(l.classificationCode || ebClsOf(l.item) || ebConfig().classificationCode); });
  if (noCls.length) {
    alert('БҮНА код олдсонгүй:\n' + noCls.map(function (l) { return '• ' + l.item; }).join('\n') + '\n\nБарааны бүртгэлд кодыг оруулсны дараа дахин оролдоно уу.'); return;
  }
  ptConfirm(g.date + '-ний борлуулалтад (' + fmt(g.total) + ') И-баримт гаргах уу?' + (rm ? '\n\nӨмнөх сарын (' + rm + ') баримт болж бүртгэгдэнэ.' : ''), function () {
  var req = ebBuildRequest(g.lines.map(function (l) { return { item: l.item, qty: l.qty, unit: l.unit, price: l.price, amount: l.amount, pay: l.pay, classificationCode: l.classificationCode }; }),
    g.buyerTin ? { tin: g.buyerTin } : null);
  if (rm) req.reportMonth = rm;
  ebSend(req, function (err, res) {
    if (err) { alert('И-баримт гарсангүй:\n' + err.message); return; }
    var ids = g.lines.map(function (l) { return l.id; }), all = load(LS_REC, []);
    all.forEach(function (y) { if (ids.indexOf(y.id) >= 0) { y.ddtd = res.id; y.ebDate = res.date; y.note = 'ДДТД ' + res.id + ' · нөхөж олгосон' + (rm ? ' (' + rm + ')' : ''); } });
    save(LS_REC, all);
    if (API_URL) fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({ type: 'record_receipt', token: session ? session.token : '', ids: ids, ddtd: res.id, note: rm ? 'нөхөж олгосон (' + rm + ')' : 'нөхөж олгосон' }) }).catch(function () {});
    closeSheet('histSheet');
    ebShowReceipt(res, g.lines);
    renderToday();
  });
});
}
