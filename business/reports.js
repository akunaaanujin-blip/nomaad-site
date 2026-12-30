// ── САНХҮҮ / ТАЙЛАНГИЙН ХӨДӨЛГҮҮР ──
// Баримт бүрээс (борлуулалт, буцаалт, зарлага, касс хаалт, бараа орлого/тооллого/хасалт, цалин, гар журнал)
// давхар бичилтийн журналыг ДҮРМЭЭР тооцоолно. Журнал хадгалагддаггүй тул баримт бүр санхүүд заавал тусна.
// Тайлан бүр { title, cols:[{k,label,num,money}], rows:[{...}], total:{...}, note } хэлбэртэй — дэлгэц + Excel.

// Дансны төлөвлөгөө (Baaz-ийн стандарт кодтой нийцүүлсэн). type: asset | liab | equity | rev | contra | cogs | exp
var ACCOUNTS = [
  ['0000', 'Он нээлтийн нэгтгэл (үргэлж 0)', 'equity'],
  ['10003', 'Касс дахь мөнгө', 'asset', 'cash'],
  ['110106', 'Пос-н данс (карт)', 'asset', 'cash'],
  ['1101', 'Байгууллагын харилцах', 'asset', 'cash'],
  ['1201', 'Дансны авлага', 'asset'],
  ['1207', 'Ажилчдаас авах авлага', 'asset'],
  ['1208', 'Удирдлагын авлага', 'asset'],   // удирдлагын зарлага: компанийн ашигт нөлөөлөхгүй, авлага болж хуримтлагдана
  ['1209', 'Буухиад байгаа буцаалтын бараа', 'asset'],   // буухиа цуцалсан/буцаасан захиалгын бараа — «Бараа хүлээн авсан» дарахад 1404 руу
  ['1210', 'Олгосон зээл (бусдад өгсөн)', 'asset'],
  ['1290', 'Компани хоорондын тооцоо', 'asset'],
  ['1298', 'Баталгаажаагүй шилжүүлэг (банкны хуулгаар тулгана)', 'asset'],   // дэлгүүрт «Шилжүүлэг»-ээр зарсан — хуулгаар тулгахад харилцах руу шилжинэ
  ['1299', 'Түр данс (тооцооны дамжуулга)', 'asset'],   // буухиатай тооцоо: хэрэглэгчийн авлагыг «Буухиа» харилцагч руу шилжүүлэхэд (нэг бичилтэд нэг л харилцагч) — үлдэгдэл үргэлж 0
  ['1404', 'Бараа', 'asset'],
  ['1503', 'Нийлүүлэгчид төлсөн урьдчилгаа', 'asset'],
  ['1505', 'Захиалсан бараа (замд яваа)', 'asset'],
  ['2001', 'Үндсэн хөрөнгө', 'asset'],
  ['2002', 'Хуримтлагдсан элэгдэл (хасах)', 'asset'],
  ['3101', 'Дансны өглөг', 'liab'],
  ['3301', 'Цалингийн өглөг', 'liab'],
  ['3402', 'НӨАТ-ын өр', 'liab'],
  ['3403', 'Нийгмийн даатгалын шимтгэлийн өглөг', 'liab'],
  ['3404', 'ХХОАТ-ын өглөг (цалингаас суутгасан)', 'liab'],
  ['3501', 'Богино хугацаат зээл', 'liab'],
  ['3801', 'Бусад богино хугацаат өр төлбөр', 'liab'],
  ['3802', 'Хэрэглэгчээс авсан урьдчилгаа (захиалга)', 'liab'],
  ['4101', 'Өмч (эздийн оруулсан)', 'equity'],
  ['4102', 'Бусад компаниас авсан (удирдлагын зарлага)', 'equity'],   // удирдлага: компаниас төлсөн захирлын зарлагын эх үүсвэр — өр биш
  ['4201', 'Эздийн өмчийн бусад хэсэг (эхний үлдэгдэл)', 'equity'],
  ['4601', 'Хуримтлагдсан ашиг', 'equity'],
  ['5101', 'Бараа борлуулсны орлого', 'rev'],
  ['5102', 'Ажил үйлчилгээний орлого (хүргэлтийн орлого)', 'rev'],
  ['5201', 'Бусад орлого', 'rev'],
  ['5202', 'Хүүгийн орлого', 'rev'],
  ['8101', 'Бусад орлого (барааны илүүдэл)', 'rev'],   // тооллогын илүүдэл — борлуулалт биш, «Бусад орлого»
  ['6001', 'Борлуулалтын буцаалт', 'contra'],
  ['6002', 'Борлуулалтын хөнгөлөлт', 'contra'],
  ['6101', 'Борлуулсан барааны өртөг', 'cogs'],
  // ── Зардал: Baaz / стандарт дансны төлөвлөгөө (2026-10-23-нд шилжсэн, хуучин кодыг OLD_EXP-ээр хөрвүүлнэ) ──
  // Ерөнхий ба удирдлагын зардал (70xx)
  ['7001', 'Ажиллагчдын цалингийн зардал (удирдлага)', 'exp'], ['7002', 'НДШ-ийн зардал (удирдлага)', 'exp'], ['7003', 'Албан татвар, төлбөр хураамжийн зардал (удирдлага)', 'exp'],
  ['7004', 'Томилолтын зардал (удирдлага)', 'exp'], ['7005', 'Бичиг хэргийн зардал (удирдлага)', 'exp'], ['7006', 'Шуудан холбооны зардал (удирдлага)', 'exp'],
  ['7007', 'Мэргэжлийн үйлчилгээний зардал (удирдлага)', 'exp'], ['7008', 'Сургалтын зардал (удирдлага)', 'exp'], ['7009', 'Сонин сэтгүүл захиалгын зардал (удирдлага)', 'exp'],
  ['7010', 'Даатгалын зардал (удирдлага)', 'exp'], ['7011', 'Ашиглалтын зардал (удирдлага)', 'exp'], ['7012', 'Засварын зардал (удирдлага)', 'exp'],
  ['7013', 'Элэгдэл хорогдлын зардал (удирдлага)', 'exp'], ['7014', 'Түрээсийн зардал (удирдлага)', 'exp'], ['7015', 'Харуул хамгаалалтын зардал (удирдлага)', 'exp'],
  ['7016', 'Цэвэрлэгээ үйлчилгээний зардал (удирдлага)', 'exp'], ['7017', 'Тээврийн зардал (удирдлага)', 'exp'], ['7018', 'Шатахууны зардал (удирдлага)', 'exp'],
  ['7019', 'Хүлээн авалтын зардал (удирдлага)', 'exp'], ['7020', 'Зар сурталчилгааны зардал (удирдлага)', 'exp'], ['7021', 'Судалгаа хөгжүүлэлтийн зардал (удирдлага)', 'exp'],
  ['7022', 'Бусад зардал (удирдлага)', 'exp'], ['7023', 'Бусад компаниас авсан зарлага', 'exp'],
  // Борлуулалт, маркетингийн зардал (71xx)
  ['7101', 'Ажиллагчдын цалингийн зардал', 'exp'], ['7102', 'Аж ахуйн нэгжээс төлсөн НДШ-ийн зардал', 'exp'], ['7103', 'Албан татвар, төлбөр хураамжийн зардал', 'exp'],
  ['7104', 'Томилолтын зардал', 'exp'], ['7105', 'Бичиг хэргийн зардал', 'exp'], ['7106', 'Шуудан холбооны зардал (утас, интернет)', 'exp'],
  ['7107', 'Мэргэжлийн үйлчилгээний зардал', 'exp'], ['7108', 'Сургалтын зардал', 'exp'], ['7109', 'Сонин сэтгүүл захиалгын зардал', 'exp'],
  ['7110', 'Даатгалын зардал', 'exp'], ['7111', 'Ашиглалтын зардал (цахилгаан, ус, дулаан)', 'exp'], ['7112', 'Засварын зардал', 'exp'],
  ['7113', 'Элэгдэл хорогдлын зардал', 'exp'], ['7114', 'Түрээсийн зардал', 'exp'], ['7115', 'Харуул хамгаалалтын зардал', 'exp'],
  ['7116', 'Цэвэрлэгээ үйлчилгээний зардал', 'exp'], ['7117', 'Тээврийн зардал', 'exp'], ['7118', 'Шатахууны зардал', 'exp'],
  ['7119', 'Хүлээн авалтын зардал', 'exp'], ['7120', 'Зар сурталчилгааны зардал', 'exp'], ['7121', 'Судалгаа хөгжүүлэлтийн зардал', 'exp'],
  ['7122', 'Бусад зардал', 'exp'], ['7123', 'Сав, баглаа боодлын зардал', 'exp'], ['7124', 'Хүргэлтийн зардал (буухиа, Booklo)', 'exp'],
  // Бусад зардал
  ['7201', 'Санхүүгийн зардал (зээлийн хүү, банкны шимтгэл)', 'exp'], ['7401', 'Алданги, торгуулийн зардал', 'exp'], ['7402', 'Хандивын зардал', 'exp'],
  ['7403', 'Найдваргүй авлагын зардал', 'exp'], ['7404', 'Бусад зардал (кассын дутагдал г.м)', 'exp'], ['7411', 'Гадаад валютын ханшийн зөрүүний гарз', 'exp'],
  ['7412', 'Үндсэн хөрөнгө данснаас хассаны гарз', 'exp'], ['7413', 'Биет бус хөрөнгө данснаас хассаны гарз', 'exp'], ['7415', 'Хөрөнгө оруулалт борлуулснаас үүссэн гарз', 'exp'],
  ['7421', 'Бусад алдагдал (барааны дутагдал, хорогдол)', 'exp'], ['9101', 'Орлогын татварын зардал', 'exp'],
];
var ACC = {};
ACCOUNTS.forEach(function (a) { ACC[a[0]] = { code: a[0], name: a[1], type: a[2], cash: a[3] === 'cash' }; });
// Удирдагчийн нэмсэн данс (жишээ: өөр банкны харилцах, тодорхой зээл) — Дансны төлөвлөгөө → «+ Данс нэмэх»
var BASE_ACC_N = ACCOUNTS.length, BASE_ACC = ACCOUNTS.map(function (a) { return a.slice(); });   // анхны (системийн) данс
// list: [{code, name, type, cash, hide}] — шинэ данс, эсвэл системийн дансны нэрийг өөрчлөх / нуух (Санхүү → Дансны төлөвлөгөө)
function applyCustomAccounts(list) {
  ACCOUNTS.length = 0; BASE_ACC.forEach(function (a) { ACCOUNTS.push(a.slice()); });
  var base = {}; BASE_ACC.forEach(function (a) { base[a[0]] = 1; });
  (list || []).forEach(function (a) {
    if (base[a.code]) { ACCOUNTS.forEach(function (r) { if (r[0] === a.code && a.name) r[1] = a.name; }); return; }
    ACCOUNTS.push([a.code, a.name, a.type, a.cash ? 'cash' : '']);
  });
  ACCOUNTS.sort(function (x, y) { return x[0] === '0000' ? -1 : y[0] === '0000' ? 1 : x[0] < y[0] ? -1 : 1; });
  Object.keys(ACC).forEach(function (k) { if (!base[k]) delete ACC[k]; });
  ACCOUNTS.forEach(function (a) { ACC[a[0]] = { code: a[0], name: a[1], type: a[2], cash: a[3] === 'cash', custom: !base[a[0]], base: !!base[a[0]] }; });
  (list || []).forEach(function (a) { if (ACC[a.code]) { ACC[a.code].hide = !!a.hide; if (ACC[a.code].base && a.name) ACC[a.code].renamed = true; } });
}
function accHidden(code) { return !!(ACC[code] && ACC[code].hide); }
var BUUHIA = 'Буухиа', BUUHIA_G = 'Буухиа (буцаалтын бараа)', BUUHIA_T = 'Буухиад байгаа бараа';
// Захиалгын авлага хэн дээр: Буухиад илгээгдсэн бараа хүргэгдэх хүртэл «Буухиад байгаа бараа»; үнийн дүнтэй (ebCod 1) нь хүргэгдсэн ч
// хураасан мөнгө бичигдэх хүртэл тэнд, дараа нь Буухиа хураасан мөнгө; үнийн дүнгүй нь хүргэгдмэгц захиалагчийн авлага. Төлбөр баталгаажвал захиалагч дээр хаагдана.
// Буухиа хүргэсэн ч мөнгө хураагаагүй (received_money 0) хүргэлт — авлага буухиа дээр биш, захиалагч дээр (удирдлагын хуудсанд буухиагийн жагсаалт ачаалсан үед)
var _ebNoCod = { k: null, M: {} };
function ebNoCod(o) {
  var L = typeof ebAdm !== 'undefined' && ebAdm && ebAdm.biz === o.biz && ebAdm.list, raw = '';
  if (!L) { try { raw = sessionStorage.getItem('nb_ebadm_' + o.biz) || ''; } catch (e) {} }   // буухиа хуудсыг энэ удаад нээгээгүй бол кэшээс
  var k = L || o.biz + raw.length + raw.slice(-40);
  if (_ebNoCod.k !== k) {
    if (!L && raw) { try { L = (JSON.parse(raw) || {}).list; } catch (e) {} }
    var M = {}; (L || []).forEach(function (x) { if (Number(x.st) === 10 && !(Number(x.got) > 0)) { if (x.ext) M[x.ext] = 1; if (x.code) M['c:' + x.code] = 1; } });
    _ebNoCod = { k: k, M: M };
  }
  return !!(_ebNoCod.M[o.id] || (o.ebCode && _ebNoCod.M['c:' + o.ebCode]));
}
function ordParty(o) {
  if (!o.confirmed && !ebNoCod(o) && o.ebCode && o.ebCode !== 'бусад' && (o.status === 'Буухиад өгсөн' || (o.status === 'Хүргэгдсэн' && String(o.ebCod) === '1'))) return BUUHIA_T;
  return (o.customer ? o.customer + ' ' : '') + o.phone;
}
// Буухиагийн өглөг зөвхөн «Буухиа тооцоо» нийлэх үед үүснэ. Үүнээс өмнөх огноотой захиалгад хөлсийг хүргэх үед өглөгөөр бичдэг байсан (хуучин хаалтууд таарахын тулд хэвээр).
var EB_PAY_FROM = '2026-10-25';
function ebFeeAuto(d) { return !!d && String(d).slice(0, 10) < EB_PAY_FROM; }
var BOOST_JR_FROM = '2026-10-27', BOOST_PARTNER = 'Сурталчилгаа (Meta)';   // шинээр эхэлсэн өдрөөс — өмнөх нь банкаар 7120
var EB_FEE_DATE = {};   // захиалгын ID → хүргэлтийн хөлсний борлуулалт бичигдсэн (буухиад өгсөн) огноо; buildJournal дүүргэнэ
function ebOrdAuto(o) { return !!o && (ebFeeAuto(EB_FEE_DATE[o.id] || o.date) || ebAccrues(o)); }
// Шинэ дүрэм: буухиагаар хүргэгдсэн захиалга бүрт хөлсийг хүргэгдсэн мөчид зардал болгоно (Дт 7124 / Кт 3101 Буухиа), тооцоо нийлэхэд өглөг хаагдана
function ebAccrues(o) { return !!o && !!o.ebCode && o.ebCode !== 'бусад' && o.status === 'Хүргэгдсэн' && !ebFeeAuto(EB_FEE_DATE[o.id] || o.date); }
// Буухиагийн хөлс: 2026-11-01-нээс 8,000 (өмнө нь 7,000). d — хүргэлтийн огноо; байхгүй бол өнөөдрийн үнэ. Компанийн тохиргоо зөвхөн 8,000-аас дээш бол үйлчилнэ.
var EB_FEE_NEW_FROM = '2026-11-01';
function ebFeeOf(biz, d) { var c = (typeof window !== 'undefined' && window.companyInfo || {})[biz] || {}; if (d && String(d).slice(0, 10).replace(/\//g, '-') < EB_FEE_NEW_FROM) return 7000; return Math.max(8000, Number(c.ebFee) || 0); }
// Хуучин зардлын код → Baaz код. Шинэ төлөвлөгөөнд байхгүй хуучин код үргэлж хөрвүүлэгдэнэ; давхцах 7201, 7401 нь
// зөвхөн шилжүүлэлтийн мөчөөс (MIG_TS) өмнө бичигдсэн гараар бичилтэд хөрвүүлэгдэнэ (Sheet-ийн өгөгдлийг өөрчлөхгүй).
var OLD_EXP = { '7024': '1208', '7201': '7114', '7202': '7111', '7203': '7117', '7204': '7123', '7205': '7120', '7206': '7112', '7207': '7124', '7301': '7122',
  '7302': '7421', '7303': '7404', '7304': '7113', '7305': '7412', '7401': '7201' }, MIG_TS = 1792753755735;
// «Шинээр эхлэх»-ийн тэнцүүлэх мөрийг (2026-10-27) 4601 «Хуримтлагдсан ашиг»-т бичсэн байсан — энэ нь ашиг биш,
// эхний үлдэгдлийн зөрүү тул 4201 «Эздийн өмчийн бусад хэсэг (эхний үлдэгдэл)» болгож уншина (Sheet өөрчлөхгүй)
function isOpenBal(j) { return (j.dr === '4601' || j.cr === '4601') && /эхний үлдэгдлийн тэнцүүлэлт/.test(String(j.desc)); }
function accMig(code, id, desc) {
  if (code === '0') return '0000';
  if (code === '6001' && /^Хөнгөлөлт/.test(String(desc || ''))) return '6002';   // хөнгөлөлтийг 6001 «Буцаалт»-д бичдэг байсан → 6002 «Борлуулалтын хөнгөлөлт»   // Sheet «0000»-ийг тоо 0 болгон хадгалсан (он нээлтийн нэгтгэл)
  var n = OLD_EXP[code]; if (!n) return code;
  if (code !== '7201' && code !== '7401') return n;
  var ts = Number((String(id || '').match(/^J(\d{13})/) || [])[1]) || 0;   // журналын ID = үүсгэсэн мөч (мс)
  return ts && ts < MIG_TS ? n : code;
}   // хүргэлтийн компани — өглөгийн харилцагч
function accName(c) {   // мөнгөний данс — тухайн компанид холбосон банкны нэрээр (findash.js cashLinkName)
  if (ACC[c] && ACC[c].cash && typeof cashLinkName === 'function') { var n = cashLinkName(c); if (n) return n; }
  return ACC[c] ? ACC[c].name : c;
}
function debitNormal(c) { var t = ACC[c] && ACC[c].type; return t === 'asset' || t === 'contra' || t === 'cogs' || t === 'exp'; }

var PAY_ACC = { 'Бэлэн': '10003', 'Карт': '110106', 'Шилжүүлэг': '1101', 'Харилцах': '1101', 'Зээлээр': '3101', 'Захиалга': '1505' };   // бараа орлого (худалдан авалт); Захиалга — урьдчилж төлсөн бараа захиалгаас
// Урьдчилгаа: хүргэлтээс өмнө төлсөн захиалга — мөнгө ирэхэд 3802-т, бараа өгөхөд 3802 → орлого
var PAY_FEE = { StorePay: 0.08, Pocket: 0.065 };   // апп-ын суутгал (борлуулалтын дүнгээс)
var SP_FEE = PAY_FEE.StorePay;   // StorePay-ийн суутгал (борлуулалтын дүнгийн 8%)
var SALE_ACC = { 'Бэлэн': '10003', 'Карт': '110106', 'Шилжүүлэг': '1298', 'Зээлээр': '1201', 'Урьдчилгаа': '3802', 'StorePay': '1201', 'Pocket': '1201' };   // StorePay — мөнгийг StorePay дараа шилжүүлнэ (авлага)                       // борлуулалт: зээлээр = авлага
// Пос: банк 1% татдаг тул борлуулалт шууд 1% хассан дүнгээр бичигдэнэ. Cozy-ийн пос NOMAAD аяллын дэлгүүрийн дансанд ордог: Cozy-д авлага (1201), аяллын дэлгүүрт өглөг (3101).
// Харилцагч нь тусдаа нэртэй — бусад компани хоорондын өртэй холилдохгүй, хоёр тал банкны хуулгаар («Авлага хаах» / «Өглөг хаах») хаана.
var POS_SHARE = { from: 'cozy', to: 'travel', fee: 0.01, rec: 'Посын орлого авлага (NOMAAD аяллын дэлгүүр)', pay: 'Посын өглөг (Cozy Home Ulaanbaatar)' };
function posBiz(biz) { return biz === POS_SHARE.from || biz === POS_SHARE.to; }
function posNet(v) { return Math.round(v * (1 - POS_SHARE.fee) * 100) / 100; }
function salePayAcc(biz, pay) { return pay === 'Карт' && posBiz(biz) ? 'POS' : SALE_ACC[pay]; }   // 'POS' — buildJournal-ийн add 1% хасч, данс сонгоно
var VOUCHER_NAMES = { 'КО': 'Кассын орлого', 'КЗ': 'Кассын зарлага', 'ХО': 'Харилцахын орлого', 'ХЗ': 'Харилцахын зарлага' };
function expenseAcc(cat, biz, tracked) {
  var c = String(cat || '');
  // Үлдэгдэл хөтөлдөг бол бараа «Орлого»-оор (1404 / 3101 өглөг) орсон тул кассаас төлсөн нь өглөг хаана; үгүй бол шууд өртөгт
  if (/татан авалт/i.test(c)) return tracked ? '3101' : '6101';
  if (/^бусад/i.test(c)) return '7122';
  if (/цалин/i.test(c)) return '7101';
  if (/түрээс/i.test(c)) return '7114';
  if (/цахилгаан|дулаан|(^|\s)ус(\s|$)/i.test(c)) return '7111';   // «Бусад» доторх «ус»-тай андуурахгүй
  if (/шатахуун|бензин|benzin|түлш/i.test(c)) return '7118';
  if (/тээвэр|такси/i.test(c)) return '7117';
  if (/сав|баглаа/i.test(c)) return '7123';
  if (/(^|\s)зар(\s|$)|сурталчилгаа|boost/i.test(c)) return '7120';
  if (/засвар/i.test(c)) return '7112';
  if (/хүргэлт|буухиа/i.test(c)) return '7124';
  if (/бичиг хэрэг/i.test(c)) return '7105';
  if (/утас|интернет|нэгж|холбоо/i.test(c)) return '7106';
  if (/томилолт/i.test(c)) return '7104';
  if (/хүлээн авалт|хоол/i.test(c)) return '7119';
  if (/цэвэрлэгээ/i.test(c)) return '7116';
  return '7122';
}

// ── Өртгийн хөдөлгүүр: бараа тус бүрийн ХӨДӨЛГӨӨНТ ДУНДАЖ өртөг (Baaz-тай адил) ──
// Үйл явдлыг цаг хугацааны дарааллаар явуулж, борлуулалт/хасалт бүрийг тухайн үеийн дундаж өртгөөр үнэлнэ.
// Ингэснээр 1404 «Бараа» дансны үлдэгдэл = барааны үлдэгдлийн өртөг үргэлж таарна.
// until (заавал биш): тухайн өдрийн эцэс хүртэлх байдлыг тооцно (он хаахад)
var COST_FALLBACK = 0.85;
// ═══ Phase 2: шинэ нягтлан бодох дүрэм config.js FIN_V2_FROM огнооноос (хоосон = унтраалттай — түүх өөрчлөгдөхгүй) ═══
function finV2(d) { return typeof FIN_V2_FROM === 'string' && !!FIN_V2_FROM && String(d || '').slice(0, 10) >= FIN_V2_FROM; }
// F-4: зардлын ангилал → тогтмол данс (config.js EXPENSE_ACC); 'PURCHASE' = бараа татан авалт (үлдэгдэл хөтөлдөг бол өглөг хаана, үгүй бол өртөг)
function expenseAccV2(cat, tracked) {
  if (typeof EXPENSE_ACC === 'undefined') return '';
  var a = EXPENSE_ACC[String(cat || '').trim().toLowerCase()]; if (!a) return '';
  return a === 'PURCHASE' ? (tracked ? '3101' : '6101') : a;
}
// F-3: эхний үлдэгдэл (анхны хөдөлгөөн)-өөс ӨМНӨ зарагдсан бараа — өртөг 0 болж ашиг хэт өндөр харагдана
function preStockSales(biz, R) {
  var first = {}; (R.moves || []).forEach(function (m) { if (m.biz !== biz) return; var t = String(m.date).slice(0, 16); if (!first[m.item] || t < first[m.item]) first[m.item] = t; });
  var out = {}; (R.records || []).forEach(function (x) { if (x.biz !== biz || x.type !== 'sale' || !(Number(x.qty) > 0)) return; var it = baseItem(x.item), f = first[it]; if (f && (x.date + ' ' + (x.time || '00:00')) < f) out[it] = 1; });
  return Object.keys(out);
}
function costEngine(biz, R, until) {
  var key = biz + '|' + R.records.length + '|' + R.moves.length + '|' + (R.journal || []).length + '|' + (until || '');
  if (R._ce && R._ce[key]) return R._ce[key];
  var since = '';
  R.moves.forEach(function (m) { if (m.biz === biz) { var d = String(m.date).slice(0, 16); if (!since || d < since) since = d; } });
  var ev = [];
  R.moves.forEach(function (m) { if (m.biz === biz && m.kind !== 'Шилжүүлэг') ev.push({ t: String(m.date).slice(0, 16), m: m }); });
  var DUP = dupReturns(biz, R);
  if (since) R.records.forEach(function (x) {
    if (x.biz !== biz || x.type !== 'sale' || isNonGoods(x.item) || DUP[x.id]) return;
    var t = x.date + ' ' + (x.time || '00:00');
    if (t >= since) ev.push({ t: t, x: x });
  });
  // Бараа захиалгын ирсний дараах карго (журнал Дт 1404 «… ирэлт N · карго … #PO…») — тэр ирэлтийн бараанд үнийн жингээр өртөг нэмнэ
  var SHIP = {};
  R.moves.forEach(function (m) {
    if (m.biz !== biz || m.kind !== 'Орлого' || m.pay !== 'Захиалга') return;
    var tg = String(m.note || '').match(/#PO\d+/); if (!tg) return;
    var k = tg[0] + '|' + poShipNo(m.note); (SHIP[k] = SHIP[k] || []).push(m);
  });
  (R.journal || []).forEach(function (j) {
    if (j.biz !== biz || j.dr !== '1404' || !/карго/i.test(j.desc) || (R.closed && j.date <= R.closed)) return;
    var tg = String(j.desc || '').match(/#PO\d+/), L = tg && SHIP[tg[0] + '|' + poShipNo(j.desc)];
    if (L) ev.push({ t: j.date + ' 23:59', j: j, sm: L });
  });
  if (until) ev = ev.filter(function (e) { return e.t.slice(0, 10) <= until; });
  ev.sort(function (a, b) { return a.t < b.t ? -1 : a.t > b.t ? 1 : (a.m ? -1 : 1); });   // ижил минутад хөдөлгөөн түрүүлнэ
  var it = {}, rec = {}, mv = {}, noCost = {}, adj = [], est = {}, su = {};   // su — баримт+бараагаар зарсан нэгж өртөг
  var get = function (k) { return it[k] = it[k] || { q: 0, v: 0, avg: 0 }; };
  // Өртөг тодорхойгүй (орлого / тооллогын илүүдэлд өртөг бичээгүй, эсвэл үлдэгдэлгүй зарсан) бол өртөг = борлуулах үнэ × 0.85 (COST_FALLBACK)
  var PR = {}; ((typeof BUSINESSES !== 'undefined' && BUSINESSES[biz] && BUSINESSES[biz].products) || []).forEach(function (p) { if (Number(p.price) > 0) PR[p.name] = Number(p.price); });
  R.records.forEach(function (x) { if (x.biz === biz && x.type === 'sale' && Number(x.qty) > 0 && Number(x.amount) > 0 && !PR[baseItem(x.item)]) PR[baseItem(x.item)] = x.amount / x.qty; });
  var fb = function (name, d) { if (finV2(d)) return 0;   // MASTER 2026 (§6, F-05): FIN_V2_FROM-оос хойш дур мэдэн 85% оноохгүй — өртөг тодорхойгүй (урьдчилсан ашиг)
    var c = Math.round((PR[name] || 0) * COST_FALLBACK); if (c) est[name] = 1; return c; };
  var pend = {};   // F-06/U-10: эхний үлдэгдлээс өмнө өртөггүй зарсан борлуулалт — дараа нь эхний үлдэгдлийн БАРИМТТАЙ өртгөөр нөхнө (шинэ орлогын үнээр биш)
  var out = function (o, q) { var c = o.q > 0 ? o.v / o.q : o.avg; o.avg = c; o.q -= q; o.v -= q * c; if (Math.abs(o.q) < 1e-9) { o.q = 0; o.v = 0; } return q * c; };
  ev.forEach(function (e) {
    if (e.j) {   // ирсний дараах карго: бараа нь үлдэгдэлд байвал өртөгт нэмнэ, зарагдаад дууссан бол шууд борлуулсан барааны өртөгт (6101)
      var W = e.sm.map(function (m) { return (Number(m.qty) || 0) * (Number(m.buy) || Number(m.cost) || 0); }), tw = W.reduce(function (a, b) { return a + b; }, 0);
      if (!(tw > 0)) { W = e.sm.map(function (m) { return Number(m.qty) || 0; }); tw = W.reduce(function (a, b) { return a + b; }, 0); }
      var rest = e.j.amount;
      e.sm.forEach(function (m, k) {
        var a = k === e.sm.length - 1 ? rest : Math.round(e.j.amount * W[k] / (tw || 1) * 100) / 100, o = get(m.item);
        rest = Math.round((rest - a) * 100) / 100;
        if (o.q > 0) { o.v += a; o.avg = o.v / o.q; } else if (a) adj.push({ date: e.j.date, ref: e.j.id, item: m.item, amount: a });
      });
      return;
    }
    if (e.m) {
      var m = e.m, o = get(m.item), q = Number(m.qty) || 0;
      if (q > 0 && (m.kind === 'Орлого' || m.kind === 'Эхний үлдэгдэл' || m.kind === 'Он нээлт')) {
        var c = m.cost || (o.q > 0 ? o.v / o.q : o.avg) || fb(m.item, m.date);
        o.q += q; o.v += q * c; o.avg = o.q ? o.v / o.q : c; mv[m.id] = q * c;
        if (Number(m.cost) > 0 && (m.kind === 'Эхний үлдэгдэл' || m.kind === 'Он нээлт') && finV2(m.date) && pend[m.item]) {   // нөхөлт: тэр барааны үлдэгдэлгүй үеийн борлуулалт
          pend[m.item].forEach(function (p) { if (R.closed && p.d <= R.closed) return; var v = p.q * Number(m.cost); rec[p.id] = v; o.v -= v; if (noCost[m.item]) { noCost[m.item] -= p.q; if (noCost[m.item] <= 0) delete noCost[m.item]; } });
          delete pend[m.item]; o.avg = o.q > 0 ? o.v / o.q : o.avg;
        }
      } else if (q > 0) {   // тооллогын илүүдэл: тооллогын мөрөнд нэгж өртөг (cost) оруулсан бол түүгээр (орлоготой адил), үгүй бол тэр үеийн дундаж, тэр нь ч байхгүй бол таамаг (2026-11-25)
        var a = (m.kind === 'Тооллого' && Number(m.cost) > 0 ? Number(m.cost) : 0) || (o.q > 0 ? o.v / o.q : o.avg) || fb(m.item, m.date);
        o.q += q; o.v += q * a; mv[m.id] = q * a;
      }
      else mv[m.id] = -out(o, -q);
    } else {
      var x = e.x, name = String(x.item).replace(/ \(буцаалт\)$/, ''), o2 = get(name), q2 = Number(x.qty) || 0;
      if (q2 > 0) {
        if (!(o2.q > 0 ? o2.v : o2.avg)) { o2.avg = fb(name, x.date); if (o2.q > 0) o2.v = o2.q * o2.avg; }   // өртөггүй үлдэгдэл / үлдэгдэлгүй борлуулалт
        var cg = out(o2, q2); rec[x.id] = cg; if (!cg) { noCost[name] = (noCost[name] || 0) + q2; (pend[name] = pend[name] || []).push({ id: x.id, q: q2, d: String(x.date).slice(0, 10) }); }
        if (x.bill && cg) su[x.bill + '|' + name] = cg / q2;
      }
      else if (q2 < 0) { var a2 = su[x.bill + '|' + name] || (o2.q > 0 ? o2.v / o2.q : o2.avg); o2.q += -q2; o2.v += -q2 * a2; rec[x.id] = q2 * a2; }   // буцаалт — тэр баримтаар зарсан өртгөөр
    }
  });
  var res = { items: it, rec: rec, mv: mv, noCost: noCost, adj: adj, est: est, since: since.slice(0, 10) };
  R._ce = R._ce || {}; R._ce[key] = res;
  return res;
}
function avgCost(ce, item) { var o = ce.items[item]; return o ? (o.q > 0 ? o.v / o.q : o.avg) : 0; }

// Нэг захиалгын (bill = захиалгын ID) нэг барааг зарсан тооноос илүү буцаасан мөрүүд — давхар буцаалт (журнал, өртөг, үлдэгдэлд тооцохгүй)
function dupReturns(biz, R) {
  var ORD = {}, net = {}, dup = {}; (R.orders || []).forEach(function (o) { if (o.biz === biz) ORD[o.id] = 1; });
  R.records.filter(function (x) { return x.biz === biz && x.type === 'sale' && ORD[x.bill] && Number(x.qty); })
    .sort(function (a, b) { var p = a.date + (a.time || ''), q = b.date + (b.time || ''); return p < q ? -1 : p > q ? 1 : 0; })
    .forEach(function (x) {
      var k = x.bill + '|' + baseItem(String(x.item).replace(/ \(буцаалт\)$/, '')), q = Number(x.qty);
      if (q < 0 && (net[k] || 0) + q < -1e-9) { dup[x.id] = 1; return; }
      net[k] = (net[k] || 0) + q;
    });
  return dup;
}

// ── Журнал үүсгэх ── R = { records, moves, salary, journal, stock, staff }
function buildJournal(biz, R) {
  var E = [], rt = {};   // rt: борлуулалт, зарлагын бичлэгийн цаг (бичилтийн ref = бичлэгийн ID)
  R.records.forEach(function (x) { if (x.time) rt[x.id] = x.time; });
  var ce = costEngine(biz, R), tracked = !!ce.since;
  var add = function (date, doc, ref, dr, cr, amount, desc, partner, bill) {
    amount = Math.round((Number(amount) || 0) * 100) / 100;
    if (!amount) return;
    if (amount < 0) { var t = dr; dr = cr; cr = t; amount = -amount; }
    var pos = dr === 'POS' || cr === 'POS';
    var fee = 0, other = dr === 'POS' ? cr : dr;
    if (pos) {
      var pa = biz === POS_SHARE.from ? '1201' : '110106';
      if (finV2(date)) { fee = Math.round(amount * POS_SHARE.fee); amount = amount - fee; desc = (desc || '') + ' · шимтгэл тусдаа'; }   // Phase 2 (F-1, F-10): орлого нийт дүнгээр, шимтгэл зардал, бүхэл ₮
      else { amount = posNet(amount); desc = (desc || '') + ' · 1% хассан'; }
      if (biz === POS_SHARE.from) partner = POS_SHARE.rec;
      if (dr === 'POS') dr = pa; else cr = pa;
    }
    var o = { date: date, doc: doc, ref: ref || '', dr: dr, cr: cr, amount: amount, desc: desc || '', partner: partner || '', bill: bill || '', time: rt[ref] || '' };
    if (pos) o.pos = 1;
    E.push(o);
    if (fee) E.push({ date: date, doc: 'Посын шимтгэл', ref: (ref || '') + '-fee', dr: dr === other ? other : '7201', cr: dr === other ? '7201' : other, amount: fee, desc: 'Посын шимтгэл ' + POS_SHARE.fee * 100 + '% · ' + (desc || ''), partner: 'Банк (пос)', bill: bill || '', time: rt[ref] || '' });
  };
  // Захиалгын борлуулалт (Cozy) — хуримтлалын аргачлал: хүргэгдмэгц Дт 1201 Авлага / Кт 5101 (ажилтны «Шилжүүлэг» банк руу бичихгүй);
  // мөнгө орж удирдлага тулгахад (bank.js orderPayEntries) Дт банк / Кт 1201 — авлага хаагдана.
  var ORD = {}; (R.orders || []).forEach(function (o) { if (o.biz === biz) ORD[o.id] = o; });
  // Буухиа цуцалсан/буцаасан захиалга: цуцалсан өдөр орлого, авлагыг эсрэг бичнэ (Дт 5101/5102 / Кт 1201); бараа буухиад —
  // буцаж ирэхэд (сөрөг борлуулалтын мөр) зөвхөн Дт 1404 / Кт 6101 (орлогыг дахин буцаахгүй)
  // 8-р ээлж: цуцлалтын орлого 6001 «Борлуулалтын буцаалт»-д (Хасах: буцаалт). Бараа буцаж ирсэн (saleDone returned) бол буцаалтын мөр
  // ердийнхөөрөө Дт 6001 / Кт авлага + Дт 1404 / Кт 6101 бичнэ; буцаалтын мөр хараахан үүсээгүй (yes:) үед л цуцалсан өдөр Дт 6001 / Кт авлага.
  var EBC = {}; Object.keys(ORD).forEach(function (id) { var k = /^(yes:|returned)/.test(ORD[id].saleDone || '') && ordEbCancel(ORD[id]); if (k) EBC[id] = k; });   // буцаж ирсэн ч цуцалсан өдрийн бичилт хэвээр
  // Захиалгын авлагыг хэрэглэгчийн нэрээр бичсэн гүйлгээ (төлбөр, хөнгөлөлт, буухиа хураасан #EBR / буцаасан #EBX …) байвал борлуулалтын авлага ч хэрэглэгч дээр —
  // эс бөгөөс «Буухиад байгаа бараа» дээр үлдэж, дүн нь 0 болсон ч хаагдахгүй (2026-12-31: 89205445)
  var CUSTAR = {}; (R.journal || []).forEach(function (j) { if (j.biz && j.biz !== biz) return; if (j.cr !== '1201' && j.dr !== '1201') return;
    (String(j.desc || '').match(/#O\d+/g) || []).forEach(function (t) { var o = ORD[t.slice(1)]; if (o && o.phone && String(j.partner || '').indexOf(o.phone) >= 0) CUSTAR[o.id] = 1; }); });
  var DUP = dupReturns(biz, R);   // нэг захиалгын давхар буцаалтын мөр — журналд бичихгүй
  R.records.forEach(function (x) {
    if (x.biz !== biz) return;
    if (DUP[x.id]) return;
    if (R.closed && x.date <= R.closed) return;   // хаагдсан онд хамаарах хоцорч ирсэн бичлэг — он нээлтэд аль хэдийн тусгагдсан тул давхар бичихгүй
    var a = Number(x.amount) || 0, d = x.date;
    if (x.type === 'sale') {
      var oo = ORD[x.bill] && x.pay === 'Шилжүүлэг' ? ORD[x.bill] : null;
      var cash = oo ? '1201' : salePayAcc(biz, x.pay) || '10003', cust = oo ? (CUSTAR[oo.id] ? (oo.customer ? oo.customer + ' ' : '') + oo.phone : ordParty(oo)) : isLater(x.pay) ? x.pay : x.pay === 'Зээлээр' || x.pay === 'Урьдчилгаа' ? (x.customer || '(нэргүй харилцагч)') : '';
      var item = String(x.item).replace(/ \(буцаалт\)$/, ''), bt = cust === BUUHIA_T ? ' #' + x.bill : '';   // олон захиалга нэг харилцагчид — #ID-аар өөрийн авлагаас хасна
      var c = Math.abs(ce.rec[x.id] || 0);
      // StorePay мөнгөө 8% суутгаж шилжүүлдэг — борлуулалтын мөр бүрт шимтгэлийг зардалд (Дт 7201 / Кт 1201 StorePay), авлага 92% үлдэнэ
      var spf = isLater(x.pay) && !oo ? Math.round(Math.abs(a) * PAY_FEE[x.pay]) : 0;
      if (baseItem(x.item) === SPLIT_ITEM) {   // хуваан төлсөн: орлого өөрчлөгдөхгүй, мөнгө нэг хэлбэрээс нөгөөд
        if (a >= 0) add(d, 'Төлбөр хуваалт', x.id, cash, '5101', a, 'Хуваан төлсөн (' + (x.pay || 'Бэлэн') + ')' + bt, cust, x.bill);
        else add(d, 'Төлбөр хуваалт', x.id, '5101', cash, -a, 'Хуваан төлсөн (' + (x.pay || 'Бэлэн') + ')' + bt, cust, x.bill);
        return;
      }
      if (baseItem(x.item) === DISC_ITEM) {
        var kd = EBC[x.bill];
        if (kd && a > 0) return;   // буухиа цуцалсан захиалгын буцаалтын мөр — хөнгөлөлт цуцлах үед буцаагдсан
        add(d, 'Борлуулалтын хөнгөлөлт', x.id, '6002', cash, -a, (oo ? 'Хөнгөлөлт (захиалга, авлага)' : 'Хөнгөлөлт · баримт ' + (x.bill || '')) + bt, cust, x.bill);   // захиалгад баримт (И-баримт) гардаггүй
        if (spf && a < 0) add(d, x.pay + ' шимтгэл (хөнгөлөлт)', x.id + '-spf', '1201', '7201', spf, x.pay + ' шимтгэл · хөнгөлөлтийн хэсэг #' + x.bill, x.pay, x.bill);
        if (kd && a < 0 && !(R.closed && kd.date <= R.closed)) add(kd.date, 'Буухиа цуцалсан', x.id + '-ebc', cash, '6002', -a, 'Буухиа ' + kd.kind + ' · хөнгөлөлт буцаав #EBC:' + x.bill + bt, cust, x.bill);
        return;
      }
      if (oo && isFee(item) && (!EB_FEE_DATE[oo.id] || d < EB_FEE_DATE[oo.id])) EB_FEE_DATE[oo.id] = d;
      var ownFee = isNonGoods(item) && !isAdj(item);   // хүргэлтийн төлбөр, үйлчилгээ — 5102 үйлчилгээний (хүргэлтийн) орлого, барааны орлогоос тусдаа
      if (a >= 0) {
        var ri = E.length;   // MASTER 2026 (F-06): өртөггүй (тодорхойгүй) барааны борлуулалтыг тэмдэглэхэд
        add(d, 'Борлуулалт', x.id, cash, ownFee ? '5102' : '5101', a, item + ' × ' + x.qty + ' (' + (oo ? 'захиалга, авлага' : x.pay || 'Бэлэн') + ')' + (bt ? ' · ' + (oo.customer ? oo.customer + ' ' : '') + oo.phone : ''), cust, x.bill);
        if (spf) add(d, x.pay + ' шимтгэл', x.id + '-spf', '7201', '1201', spf, x.pay + ' шимтгэл ' + PAY_FEE[x.pay] * 100 + '% · ' + item + ' #' + x.bill, x.pay, x.bill);   // борлуулалтын дараа — авлагаас «хассан» гэж харагдана
        // Хуучин (EB_PAY_FROM-оос өмнө буухиад өгсөн) захиалга: буухиад өгмөгц Дт 7124 / Кт 3101 Өглөг (Буухиа). Шинэд өглөг зөвхөн тооцоо нийлэхэд үүснэ
        if (oo && isFee(item) && oo.ebCode !== 'бусад' && ebFeeAuto(d)) add(d, 'Буухиагийн хөлс', x.id, '7124', '3101', a, 'Хүргэлт · ' + oo.phone + ' #' + oo.id, BUUHIA, x.bill);
        if (c) { add(d, 'Борлуулалт · өртөг', x.id, '6101', '1404', c, item + ' × ' + x.qty); if (ce.est[item]) E[E.length - 1].est = 1; }
        else if (!ownFee && !isAdj(item) && E[ri] && E[ri].cr === '5101') E[ri].nc = 1;   // өртөг 0 = тодорхойгүй (эхний үлдэгдлээс өмнө зарсан г.м.) — ашиг урьдчилсан   // Phase 2 (F-2): тооцоолсон (85%) өртөг — баталгаажаагүй
        var kc = EBC[x.bill];
        if (kc && !(R.closed && kc.date <= R.closed)) {
          add(kc.date, 'Буухиа цуцалсан', x.id + '-ebc', '6001', cash, a, 'Буухиа ' + kc.kind + ' · ' + item + ' × ' + x.qty + (kc.why ? ' · ' + kc.why : '') + ' #EBC:' + x.bill + bt, cust, x.bill);
          // бараа буухиа дээр — буцааж авах хүртэл 1209 авлага (өртгөөр), «Бараа хүлээн авсан» дарахад хаагдана
          if (c) { add(kc.date, 'Буухиад байгаа бараа', x.id + '-ebg', '1209', '6101', c, item + ' × ' + x.qty + ' · ' + (oo ? oo.phone : '') + ' · үнэ ' + fmt(a) + ' #' + x.bill, BUUHIA_G, x.bill); E[E.length - 1].retail = a; }   // авлагын жагсаалтад зарах үнээр харуулна
        }
      } else {
        if (!EBC[x.bill]) add(d, 'Борлуулалтын буцаалт', x.id, '6001', cash, -a, item + ' × ' + Math.abs(x.qty) + bt, cust, x.bill);   // буухиа цуцалсан бол орлого аль хэдийн буцаагдсан
        if (spf) add(d, x.pay + ' шимтгэл (буцаалт)', x.id + '-spf', '1201', '7201', spf, x.pay + ' шимтгэл буцаав · ' + item + ' #' + x.bill, x.pay, x.bill);
        // буцаасан/цуцалсан хүргэлтэд буухиа хөлс авдаггүй — хүргэх үед бичсэн өглөгийг буцаана
        if (oo && isFee(item) && oo.ebCode !== 'бусад' && ebFeeAuto(EB_FEE_DATE[oo.id] || d)) add(d, 'Буухиагийн хөлс (буцаалт)', x.id, '3101', '7124', -a, 'Хүргэлт буцаасан · ' + oo.phone + ' #' + oo.id, BUUHIA, x.bill);
        if (c && EBC[x.bill]) add(d, 'Буцаалт хүлээн авсан', x.id, '1404', '1209', c, item + ' × ' + Math.abs(x.qty) + ' · буухиагаас буцаж ирсэн #' + x.bill, BUUHIA_G, x.bill);
        else if (c) add(d, 'Буцаалт · өртөг', x.id, '1404', '6101', c, item);
      }
    } else if (x.type === 'boost') {   // 2026-11-02-ноос: ажилтны Boost бүртгэл журналд бичигдэхгүй (зөвхөн ROAS, бараагаар шинжилгээ) — зардал банкаар төлсөн дүнгээр Дт 7120
    } else if (x.type === 'collect') {   // зээлээр (захиалга) зарсны мөнгө орсон → авлага хаагдана
      add(d, 'Авлага төлөгдсөн', x.id, SALE_ACC[x.pay] || '1101', '1201', a, 'Захиалгын төлбөр · ' + (x.customer || ''), x.customer || '(нэргүй харилцагч)');
    } else if (x.type === 'expense') {
      var ea = (finV2(d) && expenseAccV2(x.category, tracked)) || expenseAcc(x.category, biz, tracked);   // Phase 2 (F-4)
      // нийлүүлэгчид төлсөн бол тайлбарт нэр нь байвал тэр харилцагчийн өглөгөөс хасна
      var sup = ea === '3101' ? (R.partners || []).filter(function (p) { return p.biz === biz && x.note && String(x.note).indexOf(p.name) >= 0; })[0] : null;
      add(d, 'Зарлага', x.id, ea, '10003', a, x.category + (x.note ? ' · ' + x.note : ''), sup ? sup.name : '');
    } else if (x.type === 'close') {
      if (x.diff < 0) add(d, 'Касс хаалт', x.id, finV2(d) ? '1207' : '7404', '10003', -x.diff, 'Кассын дутагдал · ' + (x.staff || ''), finV2(d) ? (x.staff || '') : '');   // Болормаа 11-28: V2-оос дутагдал = ажилтны авлага (шалтгаан тогтоогдвол зардал болгоно)
      else if (x.diff > 0) add(d, 'Касс хаалт', x.id, '10003', '5201', x.diff, 'Кассын илүүдэл · ' + (x.staff || ''));
      if (finV2(d) && Number(x.hand) > 0) add(d, 'Касс → менежер', x.id + '-hand', '1207', '10003', Number(x.hand), 'Менежерт хүлээлгэсэн бэлэн · ' + (x.staff || ''), x.staff || '');   // Phase 2 (F-6)
    }
  });
  // «Засвар: бараа орлого → эхний үлдэгдэл #M…» журнал — тэр бараа орлогыг эхний үлдэгдэл (Дт 1404 / Кт 4201) болгоно; засварын мөр өөрөө журналд гарахгүй
  // «Засвар: тооллого → эхний үлдэгдэл #M…» — эхний тооллого (эхний үлдэгдэл оруулсны дараах анхны) зөрүүг эхний үлдэгдлийн засвар (4201) болгоно
  var OPENFIX = {}, isOpenFix = function (j) { return j.biz === biz && /^Засвар: (бараа орлого|тооллого) → эхний үлдэгдэл/.test(String(j.desc)); };
  R.journal.forEach(function (j) { if (isOpenFix(j)) (String(j.desc).match(/#M[\w\-]+/g) || []).forEach(function (t) { OPENFIX[t.slice(1)] = 1; }); });
  // Автомат «эхний тооллого»: бараа эхний үлдэгдэлтэй, эхний үлдэгдлээс хойш тэр бараагаар борлуулалт / орлого / хасалт огт болоогүй байхад
  // хийсэн анхны тооллого бол зөрүү нь эхний үлдэгдлийн засвар (4201) — ашиг, алдагдал биш (2026-11-16)
  (function () {
    var OP = {}, ACT = {}, CNT = {}, ts = function (x) { return String(x.date).slice(0, 10) + ' ' + String(x.time || String(x.date).slice(11, 16) || ''); };
    R.moves.forEach(function (m) {
      if (m.biz !== biz) return; var t = String(m.date).slice(0, 16);
      if (m.kind === 'Эхний үлдэгдэл') { if (!OP[m.item] || t < OP[m.item]) OP[m.item] = t; }
      else if (m.kind === 'Тооллого') (CNT[m.item] = CNT[m.item] || []).push(m);
      else if (m.kind === 'Орлого' || m.kind === 'Хасалт') (ACT[m.item] = ACT[m.item] || []).push(t);
    });
    R.records.forEach(function (x) { if (x.biz === biz && x.type === 'sale') (ACT[baseItem(x.item)] = ACT[baseItem(x.item)] || []).push(ts(x)); });
    Object.keys(CNT).forEach(function (it) {
      var o = OP[it]; if (!o) return;
      var L = CNT[it].filter(function (m) { return String(m.date).slice(0, 16) >= o; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
      if (!L.length) return; var c1 = String(L[0].date).slice(0, 10);
      var busy = (ACT[it] || []).some(function (t) { return t >= o && t.slice(0, 10) < c1; });
      if (!busy) L.filter(function (m) { return String(m.date).slice(0, 10) === c1; }).forEach(function (m) { OPENFIX[m.id] = 1; });   // тэр өдрийн тооллогын бүх мөр
    });
  })();
  R.moves.forEach(function (m) {
    if (m.biz !== biz) return;
    var d = String(m.date).slice(0, 10);
    var v = Math.abs(ce.mv[m.id] || 0);
    if (m.kind === 'Он нээлт') return;   // барааны үнэлгээ журналын «Он нээлт» (1404) мөрөнд орсон
    if (m.kind === 'Орлого' && OPENFIX[m.id]) { add(d, 'Барааны эхний үлдэгдэл', m.id, '1404', '4201', v, m.item + ' × ' + m.qty + ' (бараа орлогоос засварласан)'); return; }
    if (m.kind === 'Эхний үлдэгдэл') add(d, 'Барааны эхний үлдэгдэл', m.id, '1404', '4201', v, m.item + ' × ' + m.qty);
    else if (m.kind === 'Орлого') {
      // Каргог тусдаа компанид төлдөг бол: барааны хэсэг нийлүүлэгчид, каргоны хэсэг карго компанид (өглөг / касс / харилцах)
      var cg = m.cargo && m.cargoPay ? Math.min(v, r0(m.cargo * m.qty)) : 0;
      var potag = m.pay === 'Захиалга' ? (String(m.note || '').match(/#PO\d+/) || [''])[0] : '';   // бараа захиалгаас ирсэн бол тэр захиалгын «#ID»
      add(d, 'Бараа орлого', m.id, '1404', PAY_ACC[m.pay] || '3101', v - cg, m.item + ' × ' + m.qty + (m.pay ? ' (' + m.pay + ')' : '') + (potag ? ' ' + potag : ''), m.partner);
      if (cg) add(d, 'Бараа орлого · карго', m.id, '1404', PAY_ACC[m.cargoPay] || '3101', cg, 'Карго · ' + m.item + ' × ' + m.qty + ' (' + m.cargoPay + ')', m.cargoPartner);
    }
    else if (m.kind === 'Тооллого' || m.kind === 'Хасалт') {
      // Дутагдал: Дт 7421 / Кт 1404. Илүүдэл: Дт 1404 / Кт 8101 бусад орлого (нэг дансанд сөрөг дүнгээр бичихгүй). Эхний тооллого: 4201-тэй
      if (m.kind === 'Тооллого' && OPENFIX[m.id]) add(d, 'Эхний тооллого', m.id, m.qty < 0 ? '4201' : '1404', m.qty < 0 ? '1404' : '4201', v, m.item + ' ' + (m.qty > 0 ? '+' : '') + m.qty + ' (эхний үлдэгдлийн засвар)');
      else if (m.qty < 0) add(d, m.kind, m.id, '7421', '1404', v, m.item + ' ' + m.qty);
      else add(d, m.kind, m.id, '1404', '8101', v, m.item + ' +' + m.qty + ' (илүүдэл)');
    }
  });
  // Буухиагийн хөлс — хүргэгдсэн захиалга бүрт (өмнө нь тооцоо нийлэхэд «#EB» бичигдсэн бол давхар бичихгүй)
  // Зөвхөн хөлсийг тооцоон дээр шууд зардлаар (Дт 7124) бичсэн захиалга. Тооцоо «Дт 3101» бичсэн бол хүргэх үеийн өглөгийг хааж байгаа тул өглөг заавал бичигдэнэ
  var ebDone = {}, ebPaid = {}; (R.journal || []).forEach(function (j) {
    if (j.biz !== biz || !/#EB:/.test(String(j.desc))) return;
    var m = ['7124', '7207'].indexOf(String(j.dr)) >= 0 ? ebDone : String(j.dr) === '3101' ? ebPaid : null;
    if (m) (String(j.desc).match(/#O\d+/g) || []).forEach(function (t) { m[t.slice(1)] = 1; });
  });
  Object.keys(ebPaid).forEach(function (id) { delete ebDone[id]; });
  Object.keys(ORD).forEach(function (id) {
    var o = ORD[id]; if (!ebAccrues(o) || ebDone[id]) return;
    var d = String(EB_FEE_DATE[id] || o.date).slice(0, 10); if (R.closed && d <= R.closed) return;
    add(d, 'Буухиагийн хөлс', id, '7124', '3101', ebFeeOf(biz, d), 'Хүргэлтийн зардал · ' + o.phone + ' #' + id, BUUHIA);
  });
  ce.adj.forEach(function (a) { add(a.date, 'Карго · зарагдсан бараа', a.ref, '6101', '1404', a.amount, 'Карго · ' + a.item + ' (бараа нь зарагдсан тул өртөгт)'); });
  R.salary.forEach(function (e) {
    if (e.biz !== biz) return;   // «Бүх дэлгүүр»-ийн ажилтны цалинг олгохдоо компани сонгоно
    // Тухайн сарын цалин бодогдсон (журналд «Цалин бодолт ГГГГ-СС») бол олголт нь цалингийн өглөгийг (3301) хаана, үгүй бол шууд зардал
    var accrued = R.journal.some(function (j) { return j.biz === biz && String(j.desc).indexOf('Цалин бодолт ' + e.month) === 0; });
    if (e.kind === 'Олгосон' || e.kind === 'Урьдчилгаа') add(e.date, 'Цалин · ' + e.kind, e.id, accrued ? '3301' : '7101', '1101', e.amount, e.name + ' · ' + e.month + (e.note ? ' · ' + e.note : ''));
  });
  R.journal.forEach(function (j) {
    if (j.biz !== biz || isOpenFix(j)) return;
    if (isOpenBal(j)) j = { id: j.id, date: j.date, no: j.no, partner: j.partner, amount: j.amount, dr: j.dr === '4601' ? '4201' : j.dr, cr: j.cr === '4601' ? '4201' : j.cr,
      desc: String(j.desc).replace(/Хуримтлагдсан ашиг \(эхний/, ACC['4201'].name + ' (эхний') };
    add(j.date, j.no ? VOUCHER_NAMES[j.no.slice(0, 2)] + ' ' + j.no : /^Он нээлт/.test(j.desc) ? 'Он нээлт' : 'Журналын бичилт', j.id, accMig(j.dr, j.id, j.desc), accMig(j.cr, j.id, j.desc), j.amount, j.desc, j.partner === 'Захирал' || String(j.dr) === '7024' ? ACC['1208'].name : j.partner);   // хуучин «Захирал», 7024 — нэг удирдлагын авлага
  });
  // Удирдлага: бусад компанид «Удирдлагын зарлага» (Дт 1208) гэж бичсэнийг удирдлагын зардлын задаргаанд оруулна — Дт 7023 / Кт 4102 (өр биш)
  if (biz === 'mgmt') R.journal.forEach(function (j) {
    if (j.biz === 'mgmt' || !BUSINESSES[j.biz] || accMig(j.dr, j.id, j.desc) !== '1208' || /#P[TF][0-9A-Z]/.test(String(j.desc)) || /эхний үлдэгдэл|^Он нээлт/i.test(String(j.desc))) return;
    if (R.closed && j.date <= R.closed) return;
    var on = BUSINESSES[j.biz].name;
    add(j.date, 'Бусад компаниас авсан зарлага', j.id + '-dir', '7023', '4102', j.amount, (j.desc || 'Удирдлагын зарлага') + ' · ' + on + '-аас төлсөн', on);
  });
  // Үндсэн хөрөнгийн элэгдэл — сар бүрийн эцэст автоматаар (шулуун шугамаар, авсны дараа сараас). Гараар бичсэн сар байвал түүнийг авна.
  var td = todayStr();
  (R.assets || []).forEach(function (A) {
    if (A.biz !== biz || !(A.life > 0) || !A.date) return;
    var cap = r0(A.cost - (A.salv || 0) - (A.dep0 || 0)), mon = Math.round(Math.max(0, cap) / A.life), re = new RegExp('#' + A.id + '(?![\\w])'), manual = {};
    if (!mon) return;
    R.journal.forEach(function (j) { if (j.biz === biz && accMig(j.dr, j.id) === '7113' && re.test(String(j.desc))) { var mm = String(j.desc).match(/Элэгдэл (\d{4}-\d{2})/); if (mm) manual[mm[1]] = (manual[mm[1]] || 0) + j.amount; } });
    var acc = 0, y = Number(A.date.slice(0, 4)), mo = Number(A.date.slice(5, 7)) + 1;   // авсны дараа сар (1–12)
    for (var i = 0; i < 1200 && acc < cap - 0.005; i++) {
      if (mo > 12) { mo = 1; y++; }
      var m = y + '-' + ('0' + mo).slice(-2), end = todayStr(new Date(y, mo, 0));
      if (end > td || (A.gone && end > A.gone)) break;   // зөвхөн дууссан сар, актласнаас өмнө
      var amt = manual[m] != null ? manual[m] : Math.min(mon, r0(cap - acc));
      if (manual[m] == null && !(R.closed && end <= R.closed)) add(end, 'Элэгдэл', A.id + '-' + m, '7113', '2002', amt, 'Элэгдэл ' + m + ' #' + A.id + ' ' + A.name);
      acc = r0(acc + amt); mo++;
    }
  });
  // Cozy-ийн Pocket борлуулалтын мөнгө Номаад Аутдорын (аяллын дэлгүүрийн) дансанд ордог → посын мөнгөтэй нэг тооцоонд (нэг «pos» шилжүүлгээр хаана)
  if (biz === POS_SHARE.from) E.forEach(function (e) { if (e.partner === 'Pocket' && e.bill && (e.dr === '1201' || e.cr === '1201')) { e.partner = POS_SHARE.rec; e.pos = 1; e.pk = 1; } });
  // Cozy-ийн посын мөнгө энэ компанийн дансанд ордог: Дт 110106 / Кт 3101 — Cozy-ийн авлагатай яг ижил дүн (мөнгө дансанд ормогц 110106 хаагдана)
  if (biz === POS_SHARE.to) buildJournal(POS_SHARE.from, R).forEach(function (e) {
    if (!e.pos) return;
    var inc = e.dr === '1201';
    E.push({ date: e.date, doc: 'Посын өглөг', ref: e.ref ? e.ref + '-pos' : '', dr: inc ? '110106' : '3101', cr: inc ? '3101' : '110106', amount: e.amount, desc: e.desc, partner: POS_SHARE.pay, bill: e.bill, time: e.time });
    // Pocket: энэ компани Pocket-оос авна (110106 тэглэгдэнэ)
    if (e.pk) E.push({ date: e.date, doc: 'Pocket авлага', ref: e.ref ? e.ref + '-pk' : '', dr: inc ? '1201' : '110106', cr: inc ? '110106' : '1201', amount: e.amount, desc: 'Cozy · ' + e.desc, partner: 'Pocket', bill: e.bill, time: e.time });
  });
  // Phase 2 (F-9): НӨАТ төлөгч компанид борлуулалтаас 1/11-ийг 3402 НӨАТ-ын өрт (FIN_V2_FROM-оос)
  if (typeof EBARIMT !== 'undefined' && EBARIMT[biz] && (EBARIMT[biz].taxType === 'VAT_ABLE' || EBARIMT[biz].vatFrom)) {   // vatFrom — тайлангийн НӨАТ; taxType — И-баримтын төрөл (тусдаа)
    // MASTER 2026: компани бүрийн НӨАТ-ын хүчин төгөлдөр огноо (EBARIMT[biz].vatFrom, жишээ Вайс 2026-11-20); байхгүй бол FIN_V2_FROM. Хаагдсан хугацааг хөндөхгүй.
    var vatFrom = String(EBARIMT[biz].vatFrom || ''), vatOn = function (d) { d = String(d || '').slice(0, 10); if (R.closed && d <= R.closed) return false; return vatFrom ? d >= vatFrom : finV2(d); };
    var vatE = [];
    E.forEach(function (e) {
      if (!vatOn(e.date)) return; var rv = e.cr === '5101' || e.cr === '5102', cn = e.dr === '6001' || e.dr === '6002'; if (!rv && !cn) return;
      var vat = Math.round(e.amount / 11); if (!vat) return; e.amount = r0(e.amount - vat);
      var v = { date: e.date, doc: 'НӨАТ', ref: (e.ref || '') + '-vat', dr: rv ? e.dr : '3402', cr: rv ? '3402' : e.cr, amount: vat, desc: 'НӨАТ 10% · ' + (e.desc || ''), partner: e.partner, bill: e.bill, time: e.time };
      if (e.pos) v.pos = 1; vatE.push(v);
    });
    E = E.concat(vatE);
  }
  E.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  return E;
}

// Дансны үлдэгдэл (дебет − кредит) тухайн огноо хүртэл
function balances(E, to, from) {
  var b = {};
  E.forEach(function (e) {
    if (to && e.date > to) return;
    if (from && e.date < from) return;
    b[e.dr] = (b[e.dr] || 0) + e.amount;
    b[e.cr] = (b[e.cr] || 0) - e.amount;
  });
  return b;
}
function r0(n) { return Math.round((Number(n) || 0) * 100) / 100; }
function prevDay(d) { var t = new Date(d + 'T00:00:00'); t.setDate(t.getDate() - 1); return todayStr(t); }

// ═══════════ САНХҮҮГИЙН ТАЙЛАН ═══════════
function repJournal(E, from, to) {
  var rows = E.filter(function (e) { return e.date >= from && e.date <= to; }).map(function (e, i) {
    return { n: i + 1, date: e.date, doc: e.doc, desc: e.desc, partner: e.partner, dr: e.dr + ' ' + accName(e.dr), cr: e.cr + ' ' + accName(e.cr), amount: e.amount };
  });
  return { title: 'Ерөнхий журнал', cols: [c('n', '№'), c('date', 'Огноо'), c('doc', 'Баримт'), c('desc', 'Гүйлгээний утга'), c('partner', 'Харилцагч'),
    c('dr', 'Дебет данс'), c('cr', 'Кредит данс'), m('amount', 'Дүн')], rows: rows, total: { desc: 'Нийт ' + rows.length + ' бичилт', amount: sum(rows, 'amount') } };
}
function repTrial(E, from, to) {
  var open = balances(E, prevDay(from)), turn = {};
  E.forEach(function (e) {
    if (e.date < from || e.date > to) return;
    (turn[e.dr] = turn[e.dr] || { d: 0, c: 0 }).d += e.amount;
    (turn[e.cr] = turn[e.cr] || { d: 0, c: 0 }).c += e.amount;
  });
  var rows = ACCOUNTS.map(function (a) {
    var k = a[0], o = open[k] || 0, t = turn[k] || { d: 0, c: 0 }, cl = o + t.d - t.c;
    return { code: k, name: a[1], od: o > 0 ? r0(o) : 0, oc: o < 0 ? r0(-o) : 0, d: r0(t.d), c: r0(t.c), cd: cl > 0 ? r0(cl) : 0, cc: cl < 0 ? r0(-cl) : 0 };
  }).filter(function (r) { return r.od || r.oc || r.d || r.c || r.cd || r.cc; });
  var tot = { name: 'Нийт' };
  ['od', 'oc', 'd', 'c', 'cd', 'cc'].forEach(function (k) { tot[k] = sum(rows, k); });
  var ok = Math.abs(tot.d - tot.c) < 0.5 && Math.abs(tot.cd - tot.cc) < 0.5;
  return { title: 'Гүйлгээ баланс', cols: [c('code', 'Данс'), c('name', 'Дансны нэр'), m('od', 'Эхний Дт'), m('oc', 'Эхний Кт'), m('d', 'Дебет гүйлгээ'),
    m('c', 'Кредит гүйлгээ'), m('cd', 'Эцсийн Дт'), m('cc', 'Эцсийн Кт')], rows: rows, total: tot, check: ok,
    note: ok ? 'Тэнцэж байна: дебет = кредит' : 'АНХААР: дебет, кредит тэнцэхгүй байна' };
}
var EQ_NOTE = {
  '4101': 'Өмч (эздийн оруулсан) — эзэн бизнест өөрийн мөнгө, хөрөнгийг оруулсан дүн (банкны хуулгад «Хөрөнгө оруулалт»). Эзэмшигч мөнгө авбал буурна.',
  '4201': 'Эздийн өмчийн бусад хэсэг (эхний үлдэгдэл) — системийг ашиглаж эхлэхэд (2026-10-27 «Шинээр эхлэх») байсан мөнгө, бараа, авлагаас өрийг хассан дүн. ' +
    'Өмнө нь эзэн оруулсан хөрөнгө ба өмнөх үеийн ашиг хоёрыг ялгах баримтгүй тул энд нэгтгэж бичнэ. Жишээ: Cozy-ийн 2,741,712₮ эхний барааны үлдэгдэл (Дт 1404 Бараа / Кт 4201). ' +
    'Энэ нь орлого, ашиг биш — зөвхөн эхлэх өдрийн цэвэр хөрөнгө. Нягтлан ялгаж чадвал «Журналын бичилт»-ээр 4101 эсвэл 4601 руу шилжүүлж болно.',
  '4601': 'Хуримтлагдсан ашиг — өмнөх онуудын цэвэр ашгийн (орлого − өртөг − зардал) хуримтлагдсан дүн. Оны дундуур энэ дансны үлдэгдэл өөрчлөгдөхгүй: ' +
    'тухайн оны ашиг «Орлогын тайлан»-д харагдаж, он хаахад (Тохиргоо → Он хаах) энд нэмэгдэнэ. Балансад «Хуримтлагдсан ашиг» = энэ данс + тухайн оны ашиг.',
};
function repLedger(E, from, to, code) {
  var set = {}, all = code === 'cashall';   // «нэгдсэн» — бүх касс, банкны данс нэг хуулгад (данс хоорондын шилжүүлэг орохгүй)
  (all ? cashCodes() : [code]).forEach(function (k) { set[k] = 1; });
  var ic = code === '1290';   // Компани хооронд: мөнгөний чиглэлээр — орсон мөнгө нэмэгдэж, гарсан мөнгө хасагдана; үлдэгдэл «авах / өгөх» гэж бичигдэнэ
  var b0 = balances(E, prevDay(from)), open = Object.keys(set).reduce(function (a, k) { return a + (b0[k] || 0); }, 0), bal = open;
  var dn = all || debitNormal(code), sign = dn ? 1 : -1;
  var side = function (v) { return v > 0.5 ? mny(r0(v)) + ' авах' : v < -0.5 ? mny(r0(-v)) + ' өгөх' : '0'; };   // v — авлагын (дебет) үлдэгдэл
  var rows = [{ date: from, doc: '', desc: 'Эхний үлдэгдэл', corr: '', d: '', c: '', in: '', out: '', bal: ic ? side(open) : r0(open * sign) }];   // time — борлуулалтын цаг, эсвэл тулгасан банкны гүйлгээний цаг
  E.forEach(function (e) {
    if (e.date < from || e.date > to || !!set[e.dr] === !!set[e.cr]) return;
    var isD = !!set[e.dr];
    bal += isD ? e.amount : -e.amount;
    rows.push({ date: e.date, time: e.time || bankTimeFor(e.date, isD ? e.amount : -e.amount), doc: e.doc, desc: e.desc, acc: all ? accName(isD ? e.dr : e.cr) : '', corr: (isD ? e.cr : e.dr) + ' ' + accName(isD ? e.cr : e.dr),
      d: isD ? e.amount : '', c: isD ? '' : e.amount, in: isD ? '' : e.amount, out: isD ? e.amount : '', bal: ic ? side(bal) : r0(bal * sign) });
  });
  var amt = ic ? [m('in', 'Орсон мөнгө'), m('out', 'Гарсан мөнгө'), c('bal', 'Үлдэгдэл')] : [m('d', all ? 'Орсон' : 'Дебет'), m('c', all ? 'Гарсан' : 'Кредит'), m('bal', 'Үлдэгдэл')];
  return { title: all ? 'Мөнгөний дансны нэгдсэн хуулга' : 'Дансны хуулга · ' + code + ' ' + accName(code), cols: [c('date', 'Огноо'), c('time', 'Цаг'), c('doc', 'Баримт')].concat(all ? [c('acc', 'Данс')] : [], [c('desc', 'Гүйлгээний утга'),
    c('corr', 'Харьцсан данс')], amt), rows: rows,
    total: ic ? { desc: 'Эцсийн үлдэгдэл', in: sum(rows, 'in'), out: sum(rows, 'out'), bal: side(bal) } : { desc: 'Эцсийн үлдэгдэл', d: sum(rows, 'd'), c: sum(rows, 'c'), bal: r0(bal * sign) },
    note: EQ_NOTE[code] ? EQ_NOTE[code] : ic ? 'Компани хооронд: өөр компанид төлсөн мөнгө (гарсан) үлдэгдлийг тэднээс «авах» болгож, тэднээс ирсэн мөнгө (орсон) үүнийг бууруулна.' : undefined };
}
function repCash(E, from, to) {
  var codes = ACCOUNTS.filter(function (a) { return a[3] === 'cash'; }).map(function (a) { return a[0]; });
  var open = balances(E, prevDay(from)), days = {};
  E.forEach(function (e) {
    if (e.date < from || e.date > to) return;
    codes.forEach(function (k) {
      if (e.dr !== k && e.cr !== k) return;
      var key = e.date + '|' + k;
      var d = days[key] = days[key] || { date: e.date, acc: k, in: 0, out: 0 };
      if (e.dr === k) d.in += e.amount; else d.out += e.amount;
    });
  });
  var run = {};
  codes.forEach(function (k) { run[k] = open[k] || 0; });
  var rows = Object.keys(days).sort().map(function (key) {
    var d = days[key], o = run[d.acc];
    run[d.acc] = o + d.in - d.out;
    return { date: d.date, acc: d.acc + ' ' + accName(d.acc), open: r0(o), in: r0(d.in), out: r0(d.out), close: r0(run[d.acc]) };
  });
  return { title: 'Касс, харилцахын товчоо', cols: [c('date', 'Огноо'), c('acc', 'Данс'), m('open', 'Эхний'), m('in', 'Орлого'), m('out', 'Зарлага'), m('close', 'Эцсийн')],
    rows: rows, total: { acc: 'Эцсийн үлдэгдэл: ' + codes.map(function (k) { return accName(k) + ' ' + fmt(run[k]); }).join(' · '), in: sum(rows, 'in'), out: sum(rows, 'out') } };
}
function plData(E, from, to) {
  var b = balances(E, to, from), g = function (k) { return b[k] || 0; };
  var goods = -g('5101'), svc = -g('5102'), sales = goods + svc, ret = g('6001'), disc = g('6002'), net = sales - ret - disc, cogs = g('6101'), gross = net - cogs;   // 5201/5202 — «бусад орлого»
  var exps = ACCOUNTS.filter(function (a) { return a[2] === 'exp'; }).map(function (a) { return { code: a[0], name: a[1], v: g(a[0]) }; }).filter(function (x) { return x.v; });
  var expT = exps.reduce(function (s, x) { return s + x.v; }, 0), other = accsOf('rev').filter(function (k) { return k !== '5101' && k !== '5102'; }).reduce(function (t, k) { return t - g(k); }, 0);   // бусад орлого (5201, 5202, 8101 …)
  var cogsEst = 0, estRef = {}, salesEst = 0, inP = function (e) { return (!from || e.date >= from) && (!to || e.date <= to); };
  E.forEach(function (e) { if (e.est && e.dr === '6101' && inP(e)) { cogsEst += e.amount; estRef[e.ref] = 1; } });   // Phase 2 (F-2)
  E.forEach(function (e) { if ((estRef[e.ref] || e.nc) && e.cr === '5101' && inP(e)) salesEst += e.amount; });   // MASTER 2026 (F-05, F-06): тооцоолсон эсвэл 0 өртөгтэй барааны борлуулалт
  var profit = gross - expT + other;
  // Баталгаатай ашиг: өртөг тодорхойгүй борлуулалтын ашгийг (борлуулалт − тооцоолсон өртөг) ОРУУЛАХГҮЙ. Урьдчилсан = бүх дүн (тооцоолсон өртөгтэй).
  return { goods: goods, svc: svc, sales: sales, ret: ret, disc: disc, net: net, cogs: cogs, gross: gross, exps: exps, expT: expT, other: other, profit: profit, cogsEst: r0(cogsEst),
    salesEst: r0(salesEst), profitConfirmed: r0(profit - salesEst + cogsEst), provisional: cogsEst > 0 || salesEst > 0 };
}
function repPL(E, from, to) {
  var p = plData(E, from, to), rows = [], sc = typeof state !== 'undefined' && state.biz ? finSnapCheck(state.biz, from, to, p) : null;
  var L = function (name, v, bold) { rows.push({ name: name, v: v === '' ? '' : r0(v), _b: bold }); };
  L('Барааны борлуулалт', p.goods); L('Хүргэлтийн орлого', p.svc); L('Хасах: борлуулалтын буцаалт', -p.ret); L('Хасах: борлуулалтын хөнгөлөлт', -p.disc); L('Цэвэр борлуулалт', p.net, 1);
  L('Борлуулсан барааны өртөг', -p.cogs); L('Нийт ашиг', p.gross, 1);
  p.exps.forEach(function (x) { L('  ' + x.code + ' ' + x.name, -x.v); });
  L('Үйл ажиллагааны зардал, нийт', -p.expT, 1); L('Бусад орлого', p.other);
  if (p.provisional) {   // MASTER 2026 (F-05): өртөг тодорхойгүй бол ашгийг «урьдчилсан», баталгаатайг тусад нь
    L('Цэвэр ашиг (алдагдал) — УРЬДЧИЛСАН', p.profit, 1); rows[rows.length - 1]._st = 'prov';
    L('  үүнээс: өртөг тодорхойгүй барааны борлуулалт', p.salesEst); L('  үүнээс: тооцоолсон өртөг (баталгаажаагүй)', -p.cogsEst);
    L('Баталгаатай цэвэр ашиг (өртөг тодорхойгүй борлуулалтгүйгээр)', p.profitConfirmed, 1); rows[rows.length - 1]._st = 'ok';
  } else L('Цэвэр ашиг (алдагдал)', p.profit, 1);
  return { title: 'Орлогын дэлгэрэнгүй тайлан (ашиг, алдагдал)', cols: [c('name', 'Үзүүлэлт'), m('v', 'Дүн')], rows: rows,
    note: (p.net ? 'Нийт ашгийн хувь: ' + Math.round(p.gross / p.net * 100) + '% · Цэвэр ашгийн хувь: ' + Math.round(p.profit / p.net * 100) + '%' : '') +
      (sc ? ' · Хаагдсан сар: snapshot ' + sc.id + ' (' + sc.at + ')' + (!sc.intact ? ' — ⚠ snapshot-ийг Sheet дээр гараар өөрчилсөн байна' : sc.same ? ' — одоогийн тооцоо ижил ✓' : ' — ⚠ одоогийн тооцоо ' + fmt(sc.diff) + '-ээр зөрж байна; албан ёсны дүн = snapshot ' + fmt(sc.snapProfit) + ', засварыг залруулах бичилтээр') : '') +
      (p.provisional ? ' · ⚠ Өртөг тодорхойгүй ' + fmt(p.salesEst) + '-ийн борлуулалт (' + (p.cogsEst ? 'ТООЦООЛСОН өртөг ' + fmt(p.cogsEst) : 'өртөг 0 — эхний үлдэгдлээс өмнө зарсан') + ') — ашиг УРЬДЧИЛСАН. «Бараа → Өртөг тодорхойгүй бараа»-аас бодит өртөг оруулбал баталгаажна' : '') };
}
// MASTER 2026 (F-08): хаагдсан сарын snapshot — сар бүтэн түгжигдмэгц ОТ + гүйлгээ балансыг серверт (hash-тай, дарж бичихгүй) хадгална
function monthEndStr(m) { var y = +m.slice(0, 4), mo = +m.slice(5, 7); return todayStr(new Date(y, mo, 0)); }
function finSnapData(E, m) {
  var from = m + '-01', to = monthEndStr(m), p = plData(E, from, to), b = balances(E, to), tb = {};
  Object.keys(b).sort().forEach(function (k) { if (Math.abs(b[k]) >= 0.005) tb[k] = Math.round(b[k] * 100) / 100; });
  return { pl: { net: r0(p.net), cogs: r0(p.cogs), gross: r0(p.gross), expT: r0(p.expT), other: r0(p.other), profit: r0(p.profit), profitConfirmed: p.profitConfirmed, cogsEst: p.cogsEst, salesEst: p.salesEst }, tb: tb };
}
function finSnapMonths(E, lock) {   // журналын эхний сараас түгжээ хүртэлх БҮТЭН сарууд
  if (!lock || !E.length) return [];
  var first = E.reduce(function (a, e) { return !a || e.date < a ? e.date : a; }, '').slice(0, 7), out = [];
  for (var y = +first.slice(0, 4), mo = +first.slice(5, 7); ; ) { var m = y + '-' + String(mo).padStart(2, '0'); if (monthEndStr(m) > lock) break; out.push(m); mo++; if (mo > 12) { mo = 1; y++; } if (out.length > 120) break; }
  return out;
}
function finSnapCheck(biz, from, to, p) {   // тайлангийн хугацаа = хаагдсан бүтэн сар бол snapshot-той тулгана
  var S = (typeof window !== 'undefined' && window.finSnaps) || [], m = String(from || '').slice(0, 7);
  if (!m || from !== m + '-01' || to !== monthEndStr(m)) return null;
  var sn = S.filter(function (x) { return x.month === m && x.biz === biz && x.kind === 'pl'; })[0]; if (!sn || !sn.data) return null;
  var d = Math.round(p.profit) - Number(sn.data.profit || 0);
  return { id: sn.id, ver: sn.ver, at: sn.at, intact: sn.intact !== false, same: Math.abs(d) < 1, snapProfit: Number(sn.data.profit || 0), diff: d };
}
// MASTER 2026 (F-05): өртөг тодорхойгүй (тооцоолсон) барааны жагсаалт + засах ноорог. Түүхийн бичлэгийг өөрчлөхгүй — зөвхөн харуулна.
function estCostRows(biz, R0, E, from, to) {
  var ce = costEngine(biz, R0), rows = [], by = {};
  E.forEach(function (e) { if (e.est && e.dr === '6101' && (!from || e.date >= from) && (!to || e.date <= to)) { var n = String(e.desc || '').replace(/ × [\d.,-]+$/, ''); var o = by[n] = by[n] || { cogs: 0, n: 0, last: '' }; o.cogs += e.amount; o.n++; if (e.date > o.last) o.last = e.date; } });
  Object.keys(ce.est).forEach(function (name) { var o = by[name] || { cogs: 0, n: 0, last: '' }, it = ce.items[name] || { q: 0 };
    rows.push({ item: name, sold: o.n, cogs: r0(o.cogs), stock: Math.round((it.q || 0) * 100) / 100, last: o.last || '—', st: 'Өртөг тодорхойгүй', need: 'Худалдан авалтын баримт / нийлүүлэгчийн нэхэмжлэх (нэгж өртөг, огноо)', fix: 'Бараа → Орлогын жагсаалт: тухайн орлогод нэгж өртөг оруулах (эсвэл тооллогод нэгж өртөг)' }); });
  rows.sort(function (a, b) { return b.cogs - a.cogs; });
  return rows;
}
function repEstCost(E, from, to) {
  var rows = estCostRows(state.biz, R(), E, from, to);
  return { title: 'Өртөг тодорхойгүй бараа (тооцоолсон өртөгтэй) — засах ноорог', cols: [c('item', 'Бараа'), c('st', 'Төлөв'), m('sold', 'Борлуулалтын мөр'), m('cogs', 'Тооцоолсон өртөг'), m('stock', 'Үлдэгдэл'), c('last', 'Сүүлд зарсан'), c('need', 'Шаардлагатай эх баримт'), c('fix', 'Засах арга')], rows: rows,
    note: rows.length ? rows.length + ' бараанд бодит өртөг алга — эдгээрийн ашиг «урьдчилсан». Хуучин бараанд шинэ захиалгын үнийг нотолгоогүйгээр бүү оноо.' : 'Бүх бараа бодит өртөгтэй ✓' };
}
function repBalance(E, to) {   // үлдэгдэл «to» огноогоор; ашгийг оны эхнээс тусгаарлана
  var b = balances(E, to), rows = [];
  var L = function (name, v, bold) { rows.push({ name: name, v: v === '' ? '' : r0(v), _b: bold }); };
  var sec = function (type, title, sign) {
    var t = 0;
    ACCOUNTS.filter(function (a) { return a[2] === type; }).forEach(function (a) { var v = (b[a[0]] || 0) * sign; if (v) { L('  ' + a[0] + ' ' + a[1], v); t += v; } });
    return t;
  };
  L('ХӨРӨНГӨ', '', 1); var A = sec('asset', '', 1); L('Хөрөнгө, нийт', A, 1);
  L('ӨР ТӨЛБӨР', '', 1); var Li = sec('liab', '', -1); L('Өр төлбөр, нийт', Li, 1);
  L('ЭЗДИЙН ӨМЧ', '', 1); var Eq = sec('equity', '', -1);
  var plOf = function (bb) { var p = 0; ['rev', 'contra', 'cogs', 'exp'].forEach(function (t) { ACCOUNTS.filter(function (a) { return a[2] === t; }).forEach(function (a) { p -= (bb[a[0]] || 0); }); }); return p; };
  var yStart = to.slice(0, 4) + '-01-01', prev = plOf(balances(E, prevDay(yStart))), cur = plOf(b) - prev;
  if (prev) L('  Өмнөх оны хуримтлагдсан ашиг (алдагдал)', prev);
  L('  Тайлант оны ашиг (алдагдал)', cur); Eq += prev + cur; L('Эздийн өмч, нийт', Eq, 1);
  L('Өр төлбөр ба эздийн өмч, нийт', Li + Eq, 1);
  var ok = Math.abs(A - (Li + Eq)) < 0.5;
  return { title: 'Санхүүгийн байдлын тайлан (' + to + ')', cols: [c('name', 'Үзүүлэлт'), m('v', 'Дүн')], rows: rows, check: ok,
    note: ok ? 'Тэнцэж байна: хөрөнгө = өр төлбөр + эздийн өмч' : 'АНХААР: баланс тэнцэхгүй байна' };
}
function repCashflow(E, from, to) {
  // Орсон / гарсан мөнгийг «төрлөөр» (борлуулалт, авлага, бараа татан авалт, цалин, түрээс…) — дансны кодоор биш. Данс хоорондын шилжүүлэг, 0 дүнг оруулахгүй.
  var A = cashCodes(), L = drillLines({ acc: A, from: from, to: to, sign: 1, grp: 'type' }, E).lines, I = {}, O = {};
  L.forEach(function (x) { if (x.v > 0) I[x.key] = (I[x.key] || 0) + x.v; else O[x.key] = (O[x.key] || 0) - x.v; });
  var part = function (o) { return Object.keys(o).filter(function (k) { return Math.abs(o[k]) >= 0.5; }).sort(function (a, b) { return o[b] - o[a]; }); };
  var ki = part(I), ko = part(O), tin = ki.reduce(function (a, k) { return a + I[k]; }, 0), tout = ko.reduce(function (a, k) { return a + O[k]; }, 0);
  var open = balances(E, prevDay(from)), close = balances(E, to), sc = function (b) { return A.reduce(function (s, k) { return s + (b[k] || 0); }, 0); };
  var rows = [{ name: 'Эхний үлдэгдэл (касс + харилцах)', v: r0(sc(open)), _b: 1 }, { name: 'Орсон мөнгө', v: r0(tin), _b: 1 }];
  ki.forEach(function (k) { rows.push({ name: '   ' + k, v: r0(I[k]), k: k, dir: 1 }); });
  rows.push({ name: 'Гарсан мөнгө', v: r0(tout), _b: 1 });
  ko.forEach(function (k) { rows.push({ name: '   ' + k, v: r0(O[k]), k: k, dir: -1 }); });   // гарсан мөнгийг эерэг тоогоор (улаан биш) — цэвэр дүн л сөрөг бол улаан
  rows.push({ name: 'Цэвэр мөнгөн гүйлгээ (орсон − гарсан)', v: r0(tin - tout), _b: 1 });
  rows.push({ name: 'Эцсийн үлдэгдэл (касс + харилцах)', v: r0(sc(close)), _b: 1 });
  var ok = Math.abs(sc(open) + tin - tout - sc(close)) < 1;
  return { title: 'Мөнгөн гүйлгээний тайлан', cols: [c('name', 'Үзүүлэлт'), m('v', 'Дүн')], rows: rows, check: ok,
    note: ok ? 'Эхний үлдэгдэл + орсон − гарсан = эцсийн үлдэгдэл (тэнцэж байна). Мөр дээр дарвал гүйлгээнүүд гарна.' : 'АНХААР: эхний үлдэгдэл + орсон − гарсан нь эцсийн үлдэгдэлтэй тэнцэхгүй байна.' };
}
function repPartners(E, to) {
  var p = {};
  E.forEach(function (e) {
    if (e.date > to) return;
    [['1201', 1], ['3101', -1], ['1503', 1], ['3802', -1]].forEach(function (x) {
      var k = x[0];
      if (e.dr !== k && e.cr !== k) return;
      var nm = e.partner || '(харилцагч заагаагүй)';   // кассаас «татан авалт» төлсөн г.м — нийт дүн дансны үлдэгдэлтэй таарна
      var o = p[nm] = p[nm] || { rec: 0, pay: 0 };
      var v = e.dr === k ? e.amount : -e.amount;
      if (k === '3101' || k === '3802') o.pay -= v; else o.rec += v;
    });
  });
  var rows = Object.keys(p).sort().map(function (k) { return { name: k, rec: r0(p[k].rec), pay: r0(p[k].pay), net: r0(p[k].rec - p[k].pay) }; })
    .filter(function (r) { return r.rec || r.pay; });
  return { title: 'Авлага, өглөгийн товчоо', cols: [c('name', 'Харилцагч'), m('rec', 'Авлага'), m('pay', 'Өглөг'), m('net', 'Цэвэр')], rows: rows,
    total: { name: 'Нийт', rec: sum(rows, 'rec'), pay: sum(rows, 'pay'), net: sum(rows, 'net') },
    note: 'Харилцагчтай гүйлгээ: «Зээлээр» бараа орлого авах, эсвэл журналын бичилтэд харилцагч заах.' };
}
function repAccounts() {
  return { title: 'Дансны төлөвлөгөө', cols: [c('code', 'Код'), c('name', 'Дансны нэр'), c('type', 'Төрөл')],
    rows: ACCOUNTS.map(function (a) { return { code: a[0], name: a[1], type: { asset: 'Хөрөнгө', liab: 'Өр төлбөр', equity: 'Эздийн өмч', rev: 'Орлого', contra: 'Орлогын хасалт', cogs: 'Өртөг', exp: 'Зардал' }[a[2]] }; }) };
}

// ═══════════ БОРЛУУЛАЛТЫН ТАЙЛАН ═══════════
function salesIn(R, biz, from, to) { return R.records.filter(function (x) { return x.biz === biz && x.type === 'sale' && x.date >= from && x.date <= to; }); }
function catOf(biz, item) { var p = BUSINESSES[biz].products.filter(function (q) { return q.name === item; })[0]; return p && p.cat ? p.cat : 'Бусад'; }
function groupSales(list, keyFn) {
  var g = {};
  list.forEach(function (x) {
    var k = keyFn(x), o = g[k] = g[k] || { key: k, qty: 0, amount: 0, ret: 0, n: 0 };
    var a = Number(x.amount) || 0;
    if (isAdj(x.item)) { o.amount += a; return; }   // хөнгөлөлт, төлбөр хуваалт — борлуулалтын дүнг засна (буцаалт биш)
    if (a >= 0) { o.amount += a; o.qty += Number(x.qty) || 0; o.n++; } else { o.ret += -a; o.qty += Number(x.qty) || 0; }
  });
  return Object.keys(g).map(function (k) { var o = g[k]; o.net = o.amount - o.ret; return o; }).sort(function (a, b) { return b.net - a.net; });
}
function repSalesBy(R, biz, from, to, by, only) {   // only — мөр шүүх (жишээ: зөвхөн дэлгүүрийн борлуулалт)
  var list = salesIn(R, biz, from, to).filter(only || function () { return true; });
  if (by === 'item' || by === 'cat') list = list.filter(function (x) { return !isAdj(x.item); });   // хөнгөлөлт, хуваалт бараа биш
  var kf = { item: function (x) { return String(x.item).replace(/ \(буцаалт\)$/, ''); }, cat: function (x) { return catOf(biz, String(x.item).replace(/ \(буцаалт\)$/, '')); },
             staff: function (x) { return x.staff || '—'; }, day: function (x) { return x.date; }, pay: function (x) { return x.pay || 'Бэлэн'; } }[by];
  var title = { item: 'Борлуулалт · бараагаар', cat: 'Борлуулалт · ангиллаар', staff: 'Борлуулалт · худалдагчаар', day: 'Борлуулалт · өдрөөр', pay: 'Борлуулалт · төлбөрийн хэлбэрээр' }[by];
  var rows = groupSales(list, kf);
  if (by === 'day') rows.sort(function (a, b) { return a.key < b.key ? 1 : -1; });
  var ce = costEngine(biz, R), cg = {};
  list.forEach(function (x) { var k = kf(x); cg[k] = (cg[k] || 0) + (ce.rec[x.id] || 0); });
  // өдрөөр: захиалга (тэр өдөр үүссэн) ба борлуулалт (тэр өдөр гарсан баримт) хамт
  var nb = {}, no = {}, hasOrd = false;
  if (by === 'day') {
    list.forEach(function (x) { if (isAdj(x.item) || (Number(x.amount) || 0) < 0) return; var d = nb[x.date] = nb[x.date] || {}; d[x.bill || x.id] = 1; });
    (R.orders || []).forEach(function (o) { if (o.biz !== biz || ordDead(o) || o.date < from || o.date > to) return; hasOrd = true; no[o.date] = (no[o.date] || 0) + 1; if (!rows.some(function (r) { return r.key === o.date; })) rows.push({ key: o.date, qty: 0, amount: 0, ret: 0, net: 0 }); });
    rows.sort(function (a, b) { return a.key < b.key ? 1 : -1; });
  }
  rows = rows.map(function (o) {
    var r = { key: o.key, qty: by === 'day' ? Object.keys(nb[o.key] || {}).length : r0(o.qty), ord: no[o.key] || '', amount: r0(o.amount), ret: r0(o.ret), net: r0(o.net) };
    if (by === 'item') { var cs = cg[o.key] || 0; r.cogs = cs ? r0(cs) : ''; r.margin = cs ? r0(o.net - cs) : ''; }
    return r;
  });
  var cols = [c('key', { item: 'Бараа', cat: 'Ангилал', staff: 'Худалдагч', day: 'Огноо', pay: 'Төлбөр' }[by]), m('qty', by === 'day' ? 'Борлуулалтын баримт' : 'Тоо')].concat(by === 'day' && hasOrd ? [m('ord', 'Шинэ захиалга')] : []).concat([m('amount', 'Борлуулалт'), m('ret', 'Буцаалт'), m('net', 'Цэвэр')]);
  if (by === 'item') { cols.push(m('cogs', 'Өртөг')); cols.push(m('margin', 'Нийт ашиг')); }
  var tot = { key: 'Нийт', amount: sum(rows, 'amount'), ret: sum(rows, 'ret'), net: sum(rows, 'net') };
  if (by === 'day') { tot.qty = sum(rows, 'qty'); tot.ord = sum(rows, 'ord'); }
  if (by === 'item') { tot.cogs = sum(rows, 'cogs'); tot.margin = sum(rows, 'margin'); }
  return { title: title, cols: cols, rows: rows, total: tot };
}
// Баримтаар бүлэглэх (удирдлага): бараа, хөнгөлөлт, буцаалт, төлбөрийн хэлбэр тус бүр
// byDate — өөр өдөр бичсэн мөрийг (жишээ нь хожим буцаасан) тэр өдрийн тусдаа мөр болгоно; өдрийн дүн санхүүгийн журналтай таарна
function groupBills(list, byDate) {
  var g = {}, order = [];
  list.forEach(function (x) {
    var k = billKey(x), gk = byDate ? k + '|' + x.date : k;
    var o = g[gk]; if (!o) { o = g[gk] = { key: k, date: x.date, time: x.time || '', staff: x.staff || '', customer: '', items: [], lines: [], retItems: [], gross: 0, disc: 0, ret: 0, net: 0, fee: 0, pays: {}, ddtd: '' }; order.push(gk); }
    var a = Number(x.amount) || 0, isRet = / \(буцаалт\)$/.test(x.item);
    o.lines.push(x); o.net += a; if (isFee(x.item)) o.fee += a;
    if (baseItem(x.item) === DISC_ITEM) o.disc += -a;
    else if (isAdj(x.item)) {}
    else if (isRet) { o.ret += -a; if (!/^Хүргэлтийн төлбөр/.test(x.item)) o.retItems.push(String(x.item).replace(/ \(буцаалт\)$/, '')); }
    else { o.gross += a; o.items.push(x.item + (Number(x.qty) !== 1 ? ' ×' + x.qty : '')); }
    if (!isRet) o.pays[x.pay || 'Бэлэн'] = (o.pays[x.pay || 'Бэлэн'] || 0) + a;
    var dd = x.ddtd || (String(x.note || '').match(/ДДТД (\d+)/) || [])[1]; if (dd) o.ddtd = dd;
    if (x.customer && !o.customer) o.customer = x.customer;
    if ((x.date + x.time) < (o.date + o.time)) { o.date = x.date; o.time = x.time || ''; }
  });
  return order.map(function (k) { return g[k]; });
}
function payText(pays) { return Object.keys(pays).filter(function (k) { return pays[k] > 0; }).map(function (k) { return k + (Object.keys(pays).length > 1 ? ' ' + fmt(pays[k]) : ''); }).join(' + '); }
// Захиалгаас үүссэн «Шилжүүлэг» баримт нь мөнгө орохоос өмнө авлага (Дт 1201) — жагсаалтад «Шилжүүлэг» биш «Авлага» гэж харуулна
function ordPays(pays, ord) {
  if (!ord || !pays['Шилжүүлэг']) return pays;
  var p = {}, k2 = ord.paid === 'Орсон' ? 'Авлага (орсон)' : 'Авлага (хүлээгдэж буй)';
  Object.keys(pays).forEach(function (k) { var kk = k === 'Шилжүүлэг' ? k2 : k; p[kk] = (p[kk] || 0) + pays[k]; });
  return p;
}
// Дэлгүүрийн борлуулалт — захиалгаас (Cozy онлайн) үүсээгүй, дэлгүүрт кассаар гарсан баримт
function shopOnly(src) {   // src: shop — дэлгүүрийн касс, online — онлайн захиалга, all — бүгд
  var ids = {}; (window.adminOrders || []).forEach(function (o) { ids[o.id] = 1; });
  return function (x) { return src === 'all' ? true : src === 'online' ? !!ids[x.bill] : !ids[x.bill]; };
}
function repShop(R, biz, from, to, view) {
  var src = 'shop', only = shopOnly(src);   // «Дэлгүүр» хуудас — онлайн захиалга «Захиалга» хуудсанд (2026-11-23)
  var rep = view === 'item' ? repSalesBy(R, biz, from, to, 'item', only) : view === 'day' ? repShopDays(R, biz, from, to, only) : view === 'staff' ? repSalesBy(R, biz, from, to, 'staff', only) : repReceipts(R, biz, from, to, only);
  rep.title = ({ shop: 'Дэлгүүрийн борлуулалт', online: 'Онлайн захиалгын борлуулалт', all: 'Бүх борлуулалт' }[src]) + ' · ' + ({ item: 'бараагаар', day: 'өдрөөр', staff: 'худалдагчаар' }[view] || 'баримтаар');
  return rep;
}
// Өдөр бүр: баримтын тоо, төлбөрийн хэлбэр тус бүрийн дүн, нийт
function repShopDays(R, biz, from, to, only) {
  var D = {}, P = {}, ords = {}; (window.adminOrders || []).forEach(function (o) { ords[o.id] = o; });
  groupBills(salesIn(R, biz, from, to).filter(only), true).forEach(function (o) {
    var d = D[o.date] = D[o.date] || { key: o.date, n: 0, net: 0 }, ps = ordPays(o.pays, ords[o.key]);
    if (o.gross > 0) d.n++; d.net += o.net;
    Object.keys(ps).forEach(function (k) { P[k] = 1; d[k] = (d[k] || 0) + ps[k]; });
    if (o.ret) d.ret = (d.ret || 0) + o.ret;
  });
  var pays = Object.keys(P).sort(function (a, b) { return a === 'Бэлэн' ? -1 : b === 'Бэлэн' ? 1 : a < b ? -1 : 1; });
  var rows = Object.keys(D).sort().reverse().map(function (k) { var d = D[k], r = { key: k, n: d.n, ret: d.ret ? r0(d.ret) : '', net: r0(d.net) }; pays.forEach(function (p) { r[p] = d[p] ? r0(d[p]) : ''; }); return r; });
  var tot = { key: 'Нийт', n: sum(rows, 'n'), ret: sum(rows, 'ret'), net: sum(rows, 'net') }; pays.forEach(function (p) { tot[p] = sum(rows, p); });
  return { title: '', cols: [c('key', 'Огноо'), m('n', 'Баримт')].concat(pays.map(function (p) { return m(p, p); }), [m('ret', 'Буцаалт'), m('net', 'Нийт дүн')]), rows: rows, total: tot };
}
function repReceipts(R, biz, from, to, only) {
  var ords = {}; (window.adminOrders || []).forEach(function (o) { ords[o.id] = o; });
  var custOf = function (o) { var d = ords[o.key]; return o.customer || (d ? (d.customer ? d.customer + ' ' : '') + d.phone : ''); };   // Cozy захиалгын баримтад захиалгаас
  var ce = costEngine(biz, R), costOf = function (o) { return o.lines.reduce(function (s, x) { var v = Math.abs(ce.rec[x.id] || 0); return s + (Number(x.amount) < 0 ? -v : v); }, 0); };
  var rows = groupBills(salesIn(R, biz, from, to).filter(only || function () { return true; }), true).map(function (o) {
    return { date: o.date + ' ' + o.time, staff: o.staff, items: o.items.join(', ') || (o.retItems.length ? 'Буцаалт: ' + o.retItems.join(', ') : ''), customer: custOf(o), pay: payText(ordPays(o.pays, ords[o.key])), disc: o.disc ? r0(o.disc) : '', ret: o.ret ? r0(o.ret) : '', fee: o.fee ? r0(o.fee) : '', cost: r0(costOf(o)) || '',
             ebarimt: o.ddtd || '—', amount: r0(o.net), _bill: o.key, _act: typeof payFixOpen === 'function' && o.net > 0 ? '<button class="mini" onclick="event.stopPropagation();payFixOpen(' + esc(JSON.stringify(o.key)) + ')">Төлбөр засах</button>' : '', order: ords[o.key] ? ordStLabel(ords[o.key]) + (ords[o.key].confirmed ? ' · баталгаажсан' : '') : '' };
  }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  var oc = rows.some(function (r) { return r.order; }) ? [c('order', 'Захиалга')] : [];   // Cozy: захиалгаас үүссэн баримтын хүргэлтийн төлөв
  return { title: 'Баримтын жагсаалт', cols: [c('date', 'Огноо'), c('staff', 'Худалдагч'), c('items', 'Бараа'), c('customer', 'Хэрэглэгч')].concat(oc).concat([c('pay', 'Төлбөр'), m('disc', 'Хөнгөлөлт'), m('ret', 'Буцаалт'), m('fee', 'Хүргэлт'), c('ebarimt', 'И-баримт'), m('amount', 'Дүн'), m('cost', 'Өртөг')]),
    actions: typeof payFixOpen === 'function', rows: rows, total: { items: rows.length + ' баримт', disc: sum(rows, 'disc'), ret: sum(rows, 'ret'), fee: sum(rows, 'fee'), amount: sum(rows, 'amount'), cost: sum(rows, 'cost') }, note: 'Мөр дээр дарахад баримтын дэлгэрэнгүй нээгдэнэ.' };
}
// Boost бараагаар: ажилтны бичсэн зар сурталчилгааны төлбөр (зөвхөн бүртгэл — санхүүд банкны хуулгаар 7205)
// Boost бүрийн үр дүн: boost явсан өдрүүдийн борлуулалт ↔ түүнээс өмнөх ижил урттай үе; тэр хугацаанд тухайн бараагаар ирсэн захиалга → нэг захиалгын зардал
function addDays(d, n) { return todayStr(new Date(new Date(d + 'T00:00:00').getTime() + n * 864e5)); }
function boostWin(x) {   // [эхлэл, төгсгөл) — дуусаагүй boost-ийг өнөөдрийг хүртэл; өмнөх үе ижил урттай
  var end = addDays(x.date, Math.max(1, Number(x.qty) || 1)), cap = addDays(todayStr(), 1); if (end > cap) end = cap;
  var len = Math.round((new Date(end + 'T00:00:00') - new Date(x.date + 'T00:00:00')) / 864e5);
  return { a: x.date, b: end, pa: addDays(x.date, -len), len: len };
}
function boostEnd(x) { return addDays(x.date, Math.max(1, Number(x.qty) || 1)); }   // энэ өдрөөс эхлэн boost явахгүй
function repBoost(R, biz, from, to) {
  var bs = R.records.filter(function (x) { return x.biz === biz && x.type === 'boost' && x.date >= from && x.date <= to; });
  var sales = R.records.filter(function (x) { return x.biz === biz && x.type === 'sale' && !isAdj(x.item); });
  var ords = (R.orders || []).filter(function (o) { return o.biz === biz && !ordDead(o); });
  var ce = costEngine(biz, R), today = todayStr(), sold = {};
  // boost эхлэхээс өмнө зарсан барааны буцаалт boost-ийн үр дүнд орохгүй (жишээ: өмнө нь зарсан захиалга boost-ийн үед цуцлагдсан)
  sales.forEach(function (y) { if (Number(y.amount) > 0 && y.bill) { var k = y.bill + '|' + baseItem(y.item); if (!sold[k] || y.date < sold[k]) sold[k] = y.date; } });
  var preRet = function (y, a) { var k = y.bill + '|' + baseItem(y.item); return Number(y.amount) < 0 && / \(буцаалт\)$/.test(y.item) && sold[k] && sold[k] < a; };
  // нийт ашиг = борлуулалт − өртөг; өртөг тодорхойгүй мөр байвал noCost (дүгнэлт борлуулалтаар)
  var gpOf = function (y, flag) { var cs = ce.rec[y.id]; if (cs === undefined || (!cs && Number(y.qty) > 0)) flag.nc = true; return (Number(y.amount) || 0) - (Number(cs) || 0); };
  var verdict = function (net, run, nc) { return run ? 'Явж байна' : (net >= 0 ? 'Ашигтай' : 'Ашиггүй') + (nc ? ' (өртөггүй)' : ''); };
  var itemsOf = function (o) { try { return (typeof o.items === 'string' ? JSON.parse(o.items || '[]') : o.items || []).map(function (i) { return i.name; }); } catch (e) { return []; } };
  var by = {};
  var det = bs.slice().sort(function (a, b) { return (b.date + b.time) < (a.date + a.time) ? -1 : 1; }).map(function (x) {
    var w = boostWin(x), o = by[x.item] = by[x.item] || { n: 0, a: 0, usd: 0, d: 0, inD: {}, preD: {}, ord: {} };
    o.n++; o.a += Number(x.amount) || 0; o.d += Number(x.qty) || 0; if (x.unit === 'USD') o.usd += Number(x.price) || 0;
    for (var d = w.a; d < w.b; d = addDays(d, 1)) o.inD[d] = 1;
    for (var e = w.pa; e < w.a; e = addDays(e, 1)) o.preD[e] = 1;
    var q = 0, sa = 0, pq = 0, on = 0, gp = 0, pgp = 0, fl = {}, run = boostEnd(x) > today, sl = [], ol = [], fl2 = {};
    if (run) o.run = true;
    sales.forEach(function (y) { if (baseItem(y.item) !== x.item || preRet(y, w.a)) return; if (y.date >= w.a && y.date < w.b) { q += Number(y.qty) || 0; sa += Number(y.amount) || 0; gp += gpOf(y, fl); gpOf(y, fl2); sl.push(y); } else if (y.date >= w.pa && y.date < w.a) { pq += Number(y.qty) || 0; pgp += gpOf(y, fl); } });
    var up = gp - pgp, net = up - (Number(x.amount) || 0);
    ords.forEach(function (d) { if (d.date >= w.a && d.date < w.b && itemsOf(d).indexOf(x.item) >= 0) { on++; o.ord[d.id] = 1; ol.push(d); } });
    return { key: x.date + ' ' + (x.time || '') + ' · ' + x.item + (x.note ? ' · ' + x.note : '') + ' · ' + (x.staff || ''), days: Number(x.qty) || '', usd: x.unit === 'USD' ? '$' + r0(x.price) : '',
             boost: r0(Number(x.amount) || 0), qty: r0(q), before: r0(pq), orders: on, cpo: on ? r0(Math.round((Number(x.amount) || 0) / on)) : '', sales: r0(sa), ratio: sa ? Math.round((Number(x.amount) || 0) / sa * 100) + '%' : '—',
             uplift: r0(up), net: r0(net), verdict: verdict(net, run, fl.nc), _id: x.id, _item: x.item, _from: x.date, _to: addDays(boostEnd(x), -1),
             _x: x, _run: run, _q: q, _sa: sa, _gp: gp, _nc: !!fl2.nc, _on: on, _sl: sl, _ol: ol };   // _…: Boost хуудас (ads.js boostView)
  });
  var rows = Object.keys(by).sort(function (a, b) { return by[b].a - by[a].a; }).map(function (k) {
    var o = by[k], q = 0, sa = 0, pq = 0, on = Object.keys(o.ord).length, gp = 0, pgp = 0, fl = {};
    Object.keys(o.preD).forEach(function (d) { if (o.inD[d]) delete o.preD[d]; }); o.a0 = Object.keys(o.inD).sort()[0];   // давхцсан boost-ийн өдрийг «өмнөх үе»-д тооцохгүй
    sales.forEach(function (y) { if (baseItem(y.item) !== k || (o.inD[y.date] && preRet(y, o.a0))) return; if (o.inD[y.date]) { q += Number(y.qty) || 0; sa += Number(y.amount) || 0; gp += gpOf(y, fl); } else if (o.preD[y.date]) { pq += Number(y.qty) || 0; pgp += gpOf(y, fl); } });
    var up = gp - pgp, net = up - o.a;
    return { key: k, n: o.n, days: o.d || '', usd: o.usd ? '$' + r0(o.usd) : '', _usd: o.usd, boost: r0(o.a), qty: r0(q), before: r0(pq), orders: on, cpo: on ? r0(Math.round(o.a / on)) : '',
             sales: r0(sa), ratio: sa ? Math.round(o.a / sa * 100) + '%' : '—', uplift: r0(up), net: r0(net), verdict: verdict(net, o.run, fl.nc), roi: o.a ? Math.round(net / o.a * 100) : 0 };
  });
  var tq = sum(rows, 'orders');
  return { title: 'Сурталчилгаа бараагаар', cols: [c('key', 'Бараа'), m('n', 'Удаа'), m('days', 'Хоног'), c('usd', 'USD'), m('boost', 'Сурталчилгааны зардал'), m('qty', 'Зарсан (сурталчилгааны үед)'), m('before', 'Өмнөх ижил үе'),
      m('orders', 'Захиалга'), m('cpo', 'Нэг захиалгын зардал'), m('sales', 'Борлуулалт (сурталчилгааны үед)'), c('ratio', 'Зардал / борлуулалт'), m('uplift', 'Нэмэлт ашиг'), m('net', 'Цэвэр үр дүн'), c('verdict', 'Дүгнэлт')],
    rows: rows.concat(det.length ? [{ key: '— Бичилтүүд —', _b: true }] : []).concat(det), det: det,
    total: { key: 'Нийт', usd: sum(rows, '_usd') ? '$' + sum(rows, '_usd') : '', boost: sum(rows, 'boost'), qty: sum(rows, 'qty'), before: sum(rows, 'before'), orders: tq, cpo: tq ? Math.round(sum(rows, 'boost') / tq) : '', sales: sum(rows, 'sales'), uplift: sum(rows, 'uplift'), net: sum(rows, 'net') },
    note: 'Нэмэлт ашиг = boost үеийн нийт ашиг (борлуулалт − өртөг) − өмнөх ижил үеийн нийт ашиг; Цэвэр үр дүн = нэмэлт ашиг − boost зардал (≥ 0 бол ашигтай). Boost үе = эхэлсэн өдрөөс хоногийн тоогоор (дуусаагүй бол өнөөдрийг хүртэл); «Өмнөх ижил үе» — түүнээс өмнөх ижил олон хоног. Захиалга — тэр хугацаанд тухайн бараатай ирсэн Cozy захиалга. Boost — зөвхөн бүртгэл, санхүүд банкны хуулгаар (7205) орно.' };
}
// Хөнгөлөлт ба буцаалт: нэг буцаалт (баримт) = нэг мөр (бараа + хүргэлтийн төлбөр хамт)
function repDiscRet(R, biz, from, to) {
  var list = salesIn(R, biz, from, to), rows = [], G = {};
  list.forEach(function (x) {
    var a = Number(x.amount) || 0;
    if (baseItem(x.item) === DISC_ITEM && a < 0) { rows.push({ date: x.date + ' ' + (x.time || ''), kind: 'Хөнгөлөлт', staff: x.staff || '', item: String(x.note || '').replace(/^Хөнгөлөлт /, '').replace(/ · [^·]*$/, ''), why: '', amount: r0(-a), _bill: billKey(x) }); return; }
    if (!/ \(буцаалт\)$/.test(x.item) || isAdj(x.item)) return;
    var k = billKey(x) + '|' + x.date, g = G[k], nm = baseItem(x.item), fee = isFee(nm);
    if (!g) { g = G[k] = { date: x.date + ' ' + (x.time || ''), kind: 'Буцаалт', staff: x.staff || '', it: [], fee: 0, why: String(x.note || '').replace(/^Буцаалт:? ?/, '').replace(/^· /, ''), amount: 0, _bill: billKey(x) }; rows.push(g); }
    if (fee) g.fee += -a; else g.it.push(nm + (Math.abs(x.qty) !== 1 ? ' ×' + Math.abs(x.qty) : ''));
    g.amount = r0(g.amount - a);
  });
  rows.forEach(function (r) { if (r.it) { r.item = r.it.join(', ') + (r.fee ? (r.it.length ? ' + ' : '') + 'хүргэлт ' + fmt(r.fee) : ''); delete r.it; delete r.fee; } });
  // Буухиа цуцалсан/буцаасан захиалга: борлуулалтын «(буцаалт)» мөргүй ч журналд Дт 6001 «Буухиа цуцалсан» бичигддэг — энд захиалга бүрээр харуулна
  var seenB = {}; rows.forEach(function (r) { if (r.kind === 'Буцаалт') seenB[r._bill] = 1; });
  var EC = {};
  (typeof buildJournal === 'function' ? buildJournal(biz, R) : []).forEach(function (e) {
    if (e.doc !== 'Буухиа цуцалсан' || e.date < from || e.date > to || !e.bill || seenB[e.bill]) return;
    var g = EC[e.bill]; if (!g) { g = EC[e.bill] = { date: e.date, kind: 'Буухиа цуцалсан', staff: '', it: [], why: '', amount: 0, _bill: e.bill }; rows.push(g); }
    var v = e.dr === '6001' ? e.amount : e.cr === '6002' ? -e.amount : 0; if (!v) return;
    g.amount = r0(g.amount + v);
    var m = String(e.desc).match(/^Буухиа (\S+) · (.+?)(?: · (.+?))? #EBC/); if (m) { if (!/хөнгөлөлт/.test(m[2])) g.it.push(m[2]); if (m[3] && !g.why) g.why = m[3]; if (!g.why) g.why = m[1]; }
  });
  rows.forEach(function (r) { if (r.kind === 'Буухиа цуцалсан' && r.it) { r.item = r.it.join(', '); delete r.it; } });
  rows.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  var D = rows.filter(function (r) { return r.kind === 'Хөнгөлөлт'; }), B = rows.filter(function (r) { return r.kind === 'Буцаалт'; }), K = rows.filter(function (r) { return r.kind === 'Буухиа цуцалсан'; });
  var sum = function (L) { return L.reduce(function (a, r) { return a + r.amount; }, 0); };
  return { title: 'Хөнгөлөлт, буцаалт', cols: [c('date', 'Огноо'), c('kind', 'Төрөл'), c('item', 'Бараа'), c('why', 'Шалтгаан'), c('staff', 'Хэн'), m('amount', 'Дүн')], rows: rows,
    total: { date: 'Нийт', item: 'Буцаалт ' + B.length + ' · ' + fmt(sum(B)) + (K.length ? '   Буухиа цуцалсан ' + K.length + ' · ' + fmt(sum(K)) : '') + '   Хөнгөлөлт ' + D.length + ' · ' + fmt(sum(D)), amount: r0(sum(D) + sum(B) + sum(K)) } };
}
// Удаан эргэлттэй бараа: үлдэгдэлтэй боловч сүүлийн N хоногт зарагдаагүй (мөнгө хөлдсөн)
function repSlow(R, biz, days, stockMap) {
  days = days || 30;
  var cut = todayStr(new Date(Date.now() - days * 864e5)), last = {}, sold = {};
  R.records.forEach(function (x) {
    if (x.biz !== biz || x.type !== 'sale' || isNonGoods(x.item) || !(Number(x.qty) > 0)) return;
    var k = x.item; if (!last[k] || x.date > last[k]) last[k] = x.date; if (x.date >= cut) sold[k] = (sold[k] || 0) + Number(x.qty);
  });
  var ce = costEngine(biz, R), st = stockMap || {};
  var rows = Object.keys(st).map(function (k) {
    var q = Math.round(((st[k].shop || 0) + (st[k].wh || 0)) * 1000) / 1000; if (!(q > 0) || isNonGoods(k)) return null;
    var cs = Math.round(avgCost(ce, k)), sq = sold[k] || 0;
    var dleft = sq ? Math.round(q / (sq / days)) : '';
    return { item: k, qty: q, last: last[k] || 'хэзээ ч', sold: sq, days: dleft, cost: cs || '', val: cs ? r0(q * cs) : '', _slow: !sq };
  }).filter(Boolean).filter(function (r) { return !r.sold || r.days > 90; })
    .sort(function (a, b) { return (Number(b.val) || 0) - (Number(a.val) || 0); });
  return { title: 'Удаан эргэлттэй бараа (' + days + ' хоног)', noRange: true, cols: [c('item', 'Бараа'), m('qty', 'Үлдэгдэл'), c('last', 'Сүүлд зарагдсан'), m('sold', days + ' хоногт зарсан'), m('days', 'Дуусахад (хоног)'), m('cost', 'Нэгж өртөг'), m('val', 'Хөлдсөн мөнгө')],
    rows: rows, total: { item: rows.length + ' бараа', val: sum(rows, 'val') }, note: 'Сүүлийн ' + days + ' хоногт огт зараагүй, эсвэл одоогийн хурдаар 90+ хоногт дуусах бараа. Урамшуулал, хямдрал зарлах, дахин захиалахгүй байхад ашиглана.' };
}
function repEbarimt(R, biz, from, to) {
  var d = {};
  salesIn(R, biz, from, to).forEach(function (x) {
    var o = d[x.date] = d[x.date] || { date: x.date, b2c: 0, b2b: 0, none: 0, ret: 0, total: 0 };
    var a = Number(x.amount) || 0, has = /ДДТД/.test(x.note || '');
    o.total += a;
    if (a < 0) o.ret += -a; else if (!has) o.none += a; else if (/ТТД/.test(x.note || '')) o.b2b += a; else o.b2c += a;
  });
  var rows = Object.keys(d).sort().reverse().map(function (k) { var o = d[k]; return { date: o.date, b2c: r0(o.b2c), b2b: r0(o.b2b), none: r0(o.none), ret: r0(o.ret), total: r0(o.total) }; });
  return { title: 'И-баримт тулгалт', cols: [c('date', 'Огноо'), m('b2c', 'Хувь хүн'), m('b2b', 'Байгууллага'), m('none', 'Баримтгүй'), m('ret', 'Буцаалт'), m('total', 'Нийт')],
    rows: rows, total: { date: 'Нийт', b2c: sum(rows, 'b2c'), b2b: sum(rows, 'b2b'), none: sum(rows, 'none'), ret: sum(rows, 'ret'), total: sum(rows, 'total') },
    note: '«Баримтгүй» мөрийг заавал шалгана уу — И-баримт гараагүй борлуулалт.' };
}

// ═══════════ БАРАА МАТЕРИАЛЫН ТАЙЛАН ═══════════
// Baaz-ийн «Бараа материалын үлдэгдэл»-тэй адил: эхний, орлого, зарлага, эцсийн (тоо, өртгөөр)
function repStockMove(R, biz, from, to) {
  var items = {};
  var get = function (k) { return items[k] = items[k] || { item: k, o: 0, inq: 0, outq: 0 }; };
  var since = null;   // үлдэгдэл хөтөлж эхэлсэн мөч (минутаар — серверийн тооцоотой адил)
  R.moves.forEach(function (m) { if (m.biz === biz) { var d = String(m.date).slice(0, 16); if (!since || d < since) since = d; } });
  R.moves.forEach(function (mv) {
    if (mv.biz !== biz || mv.kind === 'Шилжүүлэг' || isNonGoods(mv.item)) return;
    var d = String(mv.date).slice(0, 10), o = get(mv.item);
    if (d < from) o.o += mv.qty; else if (d <= to) { if (mv.qty > 0) o.inq += mv.qty; else o.outq += -mv.qty; }
  });
  R.records.forEach(function (x) {
    if (x.biz !== biz || x.type !== 'sale' || !since || x.date + ' ' + (x.time || '00:00') < since || isNonGoods(x.item)) return;   // хүргэлтийн төлбөр, үйлчилгээ бараа биш
    var o = get(String(x.item).replace(/ \(буцаалт\)$/, '')), q = Number(x.qty) || 0;
    if (x.date < from) o.o -= q; else if (x.date <= to) { if (q > 0) o.outq += q; else o.inq += -q; }
  });
  var ce = costEngine(biz, R);
  var rows = Object.keys(items).sort().map(function (k) {
    var o = items[k], cl = o.o + o.inq - o.outq, cs = Math.round(avgCost(ce, k));
    return { item: k, o: r0(o.o), inq: r0(o.inq), outq: r0(o.outq), cl: r0(cl), cost: cs || '', val: cs ? r0(cl * cs) : '' };
  }).filter(function (r) { return r.o || r.inq || r.outq || r.cl; });
  return { title: 'Бараа материалын хөдөлгөөний тайлан', cols: [c('item', 'Бараа'), m('o', 'Эхний'), m('inq', 'Орлого'), m('outq', 'Зарлага'), m('cl', 'Эцсийн'),
    m('cost', 'Нэгж өртөг'), m('val', 'Эцсийн өртөг')], rows: rows, total: { item: 'Нийт', val: sum(rows, 'val') } };
}
function repReceiptsIn(R, biz, from, to) {
  var rows = R.moves.filter(function (m) { var d = String(m.date).slice(0, 10); return m.biz === biz && (m.kind === 'Орлого' || m.kind === 'Эхний үлдэгдэл') && d >= from && d <= to; })
    .map(function (m) { var sg = { CNY: '¥', USD: '$', MNT: '₮' }[m.cur] || '';
      return { date: m.date, kind: m.kind, item: m.item, loc: m.loc, qty: m.qty, buy: m.buy ? sg + m.buy : '', rate: m.rate || '', cargo: m.cargo || '',
               cost: m.cost || '', val: m.cost ? r0(m.qty * m.cost) : '', pay: m.pay || '', partner: m.partner || '',
               cpay: m.cargo && m.cargoPay ? m.cargoPay + (m.cargoPartner ? ' · ' + m.cargoPartner : '') : '', _id: m.id }; }).reverse();
  return { title: 'Бараа орлогын жагсаалт', cols: [c('date', 'Огноо'), c('kind', 'Төрөл'), c('item', 'Бараа'), c('loc', 'Байршил'), m('qty', 'Тоо'),
    c('buy', 'Авсан үнэ'), m('rate', 'Ханш'), m('cargo', 'Карго/ш'), m('cost', 'Өртөг үнэ'),
    m('val', 'Дүн'), c('pay', 'Төлбөр'), c('partner', 'Нийлүүлэгч'), c('cpay', 'Каргоны төлбөр')], rows: rows, total: { item: rows.length + ' мөр', val: sum(rows, 'val') } };
}

// ── туслах ──
function c(k, label) { return { k: k, label: label }; }
function m(k, label) { return { k: k, label: label, num: true }; }
function sum(rows, k) { return r0(rows.reduce(function (s, r) { return s + (Number(r[k]) || 0); }, 0)); }

// ═══════════ ОН ХААХ: оны эцсийн үлдэгдлийг шинэ оны «Он нээлт» болгох ═══════════
// Орлого/зардлын дансууд хаагдаж 4601 «Хуримтлагдсан ашиг»-т нэмэгдэнэ. Хөрөнгө, өр, өмчийн данс бүрийн үлдэгдэл
// 0000 нэгтгэлийн данстай хос бичилтээр шилжинэ (0000-ын нийлбэр үргэлж 0). Авлага, өглөгийг харилцагч тус бүрээр.
function yearClosePayload(biz, R, year) { return closePayloadAt(biz, R, year + '-12-31', year + ' оны'); }
// «end» өдрийн эцсийн үлдэгдэл (он хаах, шинээр эхлэх) — label: 4601-д нэмэгдсэн ашгийн үе
function closePayloadAt(biz, R, end, label) {
  var E = buildJournal(biz, R), b = balances(E, end), open = [];
  var line = function (acc, bal, partner, desc) {
    bal = r0(bal);
    if (Math.abs(bal) < 0.01) return;
    open.push(bal > 0 ? { biz: biz, dr: acc, cr: '0000', amount: bal, partner: partner || '', desc: desc } : { biz: biz, dr: '0000', cr: acc, amount: -bal, partner: partner || '', desc: desc });
  };
  var pl = 0;
  ACCOUNTS.forEach(function (a) { if (/^(rev|contra|cogs|exp)$/.test(a[2])) pl += b[a[0]] || 0; });
  // Харилцагчаар (зээл, бараа захиалгыг «#ID»-аар нь) салгаж шилжүүлнэ — шинэ онд зээлийн бүртгэл, захиалга үргэлжилнэ
  var byPartner = { '1201': {}, '1209': {}, '3101': {}, '1503': {}, '3802': {}, '1290': {}, '1208': {}, '1210': {}, '3501': {}, '1505': {}, '2001': {}, '2002': {} },
      TAGGED = { '1210': 1, '3501': 1, '1505': 1, '2001': 1, '2002': 1 }, TAGONLY = { '1505': 1, '2001': 1, '2002': 1 };   // үндсэн хөрөнгө — «#FA»-аар
  E.forEach(function (e) {
    if (e.date > end) return;
    [e.dr, e.cr].forEach(function (k, i) {
      if (!byPartner[k]) return;
      var tg = TAGGED[k] ? (String(e.desc).match(k === '1505' ? /#(PO\d+)/ : /^200/.test(k) ? /#(FA\d+)/ : /#((?:L|PO|FA)\d+)/) || String(e.desc).match(/#((?:L|PO|FA)\d+)/) || [])[1] || '' : '', key = (TAGONLY[k] ? '' : e.partner || '') + '\u0001' + tg;   // захиалга, хөрөнгийг зөвхөн «#ID»-аар
      byPartner[k][key] = (byPartner[k][key] || 0) + (i === 0 ? e.amount : -e.amount);
    });
  });
  ACCOUNTS.forEach(function (a) {
    var k = a[0];
    if (k === '0000' || !/^(asset|liab|equity)$/.test(a[2])) return;
    if (byPartner[k]) { Object.keys(byPartner[k]).forEach(function (key) { var pt = key.split('\u0001'); line(k, byPartner[k][key], pt[0], a[1] + (pt[1] ? ' #' + pt[1] : '')); }); return; }
    line(k, (b[k] || 0) + (k === '4601' ? pl : 0), '', k === '4601' ? a[1] + ' (' + label + ' ашиг нэмэгдсэн)' : a[1]);
  });
  // Бараа: байршил тус бүрийн тоо, дундаж өртөг
  var ce = costEngine(biz, R, end), loc = {};
  R.moves.forEach(function (m) {
    if (m.biz !== biz || String(m.date).slice(0, 10) > end) return;
    var o = loc[m.item] = loc[m.item] || { wh: 0 };
    if (m.loc === 'Агуулах') o.wh += Number(m.qty) || 0;
  });
  var stock = [];
  Object.keys(ce.items).forEach(function (k) {
    var o = ce.items[k], q = r0(o.q), avg = o.q > 0 ? o.v / o.q : o.avg, wh = r0((loc[k] || {}).wh || 0), shop = r0(q - wh);
    if (shop < 0 && wh > 0) { var tk = Math.min(wh, -shop); wh = r0(wh - tk); shop = r0(shop + tk); }   // дэлгүүрт дутсаныг агуулахаас (stockAll-тай адил)
    avg = Math.round(avg * 100) / 100;   // бүхэлчилбэл 1404-тэй хэдэн ₮ зөрнө
    if (wh) stock.push({ biz: biz, loc: 'Агуулах', item: k, qty: wh, cost: avg });
    if (shop) stock.push({ biz: biz, loc: 'Дэлгүүр', item: k, qty: shop, cost: avg });
  });
  var sum = function (arr, f) { return r0(arr.reduce(function (a, x) { return a + f(x); }, 0)); };
  return { open: open, stock: stock, profit: r0(-pl),
    check: { dr: sum(open, function (x) { return x.dr === '0000' ? 0 : x.amount; }) - sum(open, function (x) { return x.cr === '0000' ? 0 : x.amount; }),
             inv1404: r0(b['1404'] || 0), invItems: sum(stock, function (x) { return x.qty * x.cost; }) } };
}


// ═══════════ НЭМЭЛТ САНХҮҮГИЙН ТАЙЛАН ═══════════
// Ерөнхий дэвтэр — гүйлгээтэй данс бүрийн эхний үлдэгдэл, гүйлгээ, эцсийн үлдэгдэл
function repGL(E, from, to) {
  var open = balances(E, prevDay(from)), rows = [];
  ACCOUNTS.forEach(function (a) {
    var k = a[0], lines = E.filter(function (e) { return e.date >= from && e.date <= to && (e.dr === k || e.cr === k); });
    var o = open[k] || 0; if (!lines.length && Math.abs(o) < 0.5) return;
    var sign = debitNormal(k) ? 1 : -1, bal = o;
    rows.push({ date: '', doc: k + ' ' + a[1], desc: 'Эхний үлдэгдэл', corr: '', d: '', c: '', bal: r0(o * sign), _b: 1 });
    lines.forEach(function (e) { var isD = e.dr === k; bal += isD ? e.amount : -e.amount;
      rows.push({ date: e.date, doc: e.doc, desc: e.desc, corr: isD ? e.cr : e.dr, d: isD ? e.amount : '', c: isD ? '' : e.amount, bal: r0(bal * sign) }); });
  });
  return { title: 'Ерөнхий дэвтэр', cols: [c('date', 'Огноо'), c('doc', 'Данс / баримт'), c('desc', 'Гүйлгээний утга'), c('corr', 'Харьцсан'), m('d', 'Дебет'), m('c', 'Кредит'), m('bal', 'Үлдэгдэл')], rows: rows };
}
// Авлага / өглөгийн насжилт — харилцагч бүрийн үлдэгдлийг үүссэн огноогоор нь (эхэлж үүссэнээс нь хааж) ангилна
function repAging(E, to, acc) {
  var p = {}, recv = acc === '1201';
  E.forEach(function (e) {
    if (e.date > to || (e.dr !== acc && e.cr !== acc)) return;
    var name = e.partner || '(харилцагч заагаагүй)', o = p[name] = p[name] || { open: [], pay: 0 };
    var inc = recv ? e.dr === acc : e.cr === acc;   // авлага: дебет нэмэгдэнэ; өглөг: кредит нэмэгдэнэ
    if (inc) o.open.push({ date: e.date, left: e.amount }); else o.pay += e.amount;
  });
  var rows = Object.keys(p).sort().map(function (n) {
    var o = p[n], pay = o.pay, r = { name: n, b0: 0, b30: 0, b60: 0, b90: 0, tot: 0 };
    o.open.forEach(function (x) { var use = Math.min(pay, x.left); x.left -= use; pay -= use; });
    o.open.forEach(function (x) {
      if (x.left < 0.5) return;
      var days = Math.round((new Date(to) - new Date(x.date)) / 864e5);
      r[days <= 30 ? 'b0' : days <= 60 ? 'b30' : days <= 90 ? 'b60' : 'b90'] += x.left; r.tot += x.left;
    });
    if (pay > 0.5) r.tot -= pay;   // илүү төлөлт
    ['b0', 'b30', 'b60', 'b90', 'tot'].forEach(function (k) { r[k] = r0(r[k]); });
    return r;
  }).filter(function (r) { return Math.abs(r.tot) >= 0.5; });
  return { title: (recv ? 'Авлагын' : 'Өглөгийн') + ' насжилтын тайлан (' + to + ')', rows: rows,
    cols: [c('name', 'Харилцагч'), m('b0', '0–30 хоног'), m('b30', '31–60'), m('b60', '61–90'), m('b90', '90+ хоног'), m('tot', 'Нийт')],
    total: { name: 'Нийт', b0: sum(rows, 'b0'), b30: sum(rows, 'b30'), b60: sum(rows, 'b60'), b90: sum(rows, 'b90'), tot: sum(rows, 'tot') } };
}
// Харилцагчийн хуулга — сонгосон харилцагчтай хийсэн бүх гүйлгээ, үлдэгдэлтэй
function repPartnerStmt(E, from, to, name) {
  var accs = { '1201': 1, '1503': 1, '3101': -1 }, open = 0, rows = [];
  E.forEach(function (e) {
    if ((e.partner || '') !== name || e.date > to) return;
    var k = accs[e.dr] ? e.dr : accs[e.cr] ? e.cr : null; if (!k) return;
    var v = (e.dr === k ? e.amount : -e.amount);   // + = бидэнд өгөх (авлага), − = бидний өгөх (өглөг)
    if (e.date < from) { open += v; return; }
    rows.push({ date: e.date, doc: e.doc, desc: e.desc, acc: k + ' ' + accName(k), inc: v > 0 ? v : '', dec: v < 0 ? -v : '' });
  });
  var bal = open;
  rows.forEach(function (r) { bal += (Number(r.inc) || 0) - (Number(r.dec) || 0); r.bal = r0(bal); });
  rows.unshift({ date: from, doc: '', desc: 'Эхний үлдэгдэл', acc: '', inc: '', dec: '', bal: r0(open), _b: 1 });
  return { title: 'Харилцагчийн хуулга · ' + name, rows: rows,
    cols: [c('date', 'Огноо'), c('doc', 'Баримт'), c('desc', 'Гүйлгээний утга'), c('acc', 'Данс'), m('inc', 'Нэмэгдсэн'), m('dec', 'Хасагдсан'), m('bal', 'Үлдэгдэл')],
    note: 'Эерэг үлдэгдэл — харилцагч бидэнд өгөх (авлага), сөрөг — бид харилцагчид өгөх (өглөг).' };
}
// Өмчийн өөрчлөлтийн тайлан
function repEquity(E, from, to) {
  var plOf = function (b) { var p = 0; ACCOUNTS.forEach(function (a) { if (/^(rev|contra|cogs|exp)$/.test(a[2])) p -= b[a[0]] || 0; }); return p; };
  var bo = balances(E, prevDay(from)), bc = balances(E, to), mv = balances(E, to, from);
  var g = function (b, k) { return -(b[k] || 0); };
  var rows = [], L = function (n, cap, oth, re, bold) { rows.push({ name: n, cap: r0(cap), oth: r0(oth), re: r0(re), tot: r0(cap + oth + re), _b: bold }); };
  var re0 = g(bo, '4601') + plOf(bo);
  L('Эхний үлдэгдэл (' + from + ')', g(bo, '4101'), g(bo, '4201') + g(bo, '0000'), re0, 1);
  L('Эзэмшигч оруулсан / (авсан) хөрөнгө', g(mv, '4101'), 0, 0);
  L('Эхний үлдэгдлийн тохируулга', 0, g(mv, '4201') + g(mv, '0000'), g(mv, '4601'));
  L('Тайлант үеийн цэвэр ашиг (алдагдал)', 0, 0, plOf(mv));
  L('Эцсийн үлдэгдэл (' + to + ')', g(bc, '4101'), g(bc, '4201') + g(bc, '0000'), g(bc, '4601') + plOf(bc), 1);
  return { title: 'Өмчийн өөрчлөлтийн тайлан', rows: rows, cols: [c('name', 'Үзүүлэлт'), m('cap', 'Өмч (эзний)'), m('oth', 'Бусад өмч'), m('re', 'Хуримтлагдсан ашиг'), m('tot', 'Нийт')] };
}
