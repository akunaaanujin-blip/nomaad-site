// «Заавар» — ажилтны ажлын заавар + «Өнөөдрийн шалгах хуудас» (эзэн 2026-11-28, Болормаагаар: «ажилтны хуудасны хамгийн тохиромжтой газар хий»).
// Эх: эзний Docs «Ажилтны ажлын заавар». Зөвхөн текст — сервер рүү юу ч илгээхгүй, санхүүгийн тоо (банкны үлдэгдэл, ашиг) уншихгүй.
// Шалгах хуудасны чагт: энэ төхөөрөмжийн localStorage-д, тухайн өдөр, тухайн ажилтанд л (nb_zv_chk). Маргааш нь хоосон эхэлнэ.
// staff.js-ийн дараа ачаална: цэс (зүүн цэс, «Бусад»), нүүрний карт staff.js-ээс typeof zvRender / zvHomeCard-аар дуудагдана.
var ZV_KEY = 'nb_zv_chk';
var ZV_CHECK = [
  'Бүх борлуулалт (Cozy, аяллын дэлгүүр) бичигдсэн, төлбөрийн хэлбэр нь зөв',
  'Өнөөдрийн захиалга бүгд Буухиад илгээгдсэн, «Шинэ» төлөвтэй захиалга үлдээгүй',
  'Буцаж ирсэн бараа бүртгэгдсэн',
  'Зарлага бүр баримттайгаа бичигдсэн',
  'Касс хаасан',
  'Даалгавар, асуултад хариулсан'
];
var ZV_DONT = [
  ['Ирсэн барааг тооллогоор бүртгэх, тооллогыг 2 удаа илгээх', '«Бараа ирсэн»-ээр бүртгэнэ'],
  ['Каргыг таамгаар бичих', 'Нэхэмжлэхийн дүнгээр бичнэ'],
  ['StorePay-ээр төлснийг «Шилжүүлэг» гэж сонгох', '«StorePay» сонгоно'],
  ['Буухиа хүргэсэн захиалгыг «Цуцалсан» болгох', 'Төлөвийг Буухиа өөрөө солино'],
  ['Буцаж ирсэн барааг бүртгэлгүй орхих', 'Тэр өдөр нь «Бараа буцаж ирсэн» дарна'],
  ['Аяллын дэлгүүрийн борлуулалтыг бичихгүй байх', 'Борлуулалт бүрийг бичнэ'],
  ['Асуултад «мэдэхгүй» гэж хариулаад орхих', 'Хэнээс асуухаа бичнэ'],
  ['Гүйлгээг устгах, төлбөрийн хэлбэрийг өөрөө солих', 'Удирдлагад хэлж засуулна']
];
var ZV_SEC = [
  { id: 'rule', t: 'Ерөнхий дүрэм', h:
    '<p>Бүх ажлаа систем дээр бичнэ: <b>wise.ub.mn</b> дахь ажилтны хуудас. Системд бичигдээгүй гүйлгээг байхгүйд тооцно.</p><ul>' +
    '<li><b>Бичих:</b> борлуулалт, захиалга, орсон/гарсан мөнгө, ирсэн/буцсан барааг тухайн өдөрт нь бичнэ.</li>' +
    '<li><b>Зөв ангилах:</b> төлбөрийн хэлбэрийг (бэлэн, карт, шилжүүлэг, StorePay), компанийг (Cozy эсвэл аяллын дэлгүүр) зөв сонгоно.</li>' +
    '<li><b>Мэдэхгүй бол:</b> таамгаар бичихгүй. «AI туслах»-аас эсвэл Анужинаас асууна.</li>' +
    '<li><b>Хувийн мөнгө:</b> дэлгүүрийн мөнгөтэй холихгүй.</li></ul>' },
  { id: 'day', t: 'Өдөр бүр — дэлгүүр, борлуулалт, касс', h: '<ol>' +
    '<li><b>Ажил эхлэхэд:</b> <b>Нүүр</b> хэсэгт даалгавар, шинэ захиалга, «Мөнгө нь ороогүй захиалга»-г харна.</li>' +
    '<li><b>Дэлгүүрт зарахад:</b> <b>＋ Борлуулалт хийх</b> → бараа, тоо, хөнгөлөлт → төлбөрийн хэлбэр → хадгална. Аяллын дэлгүүрийн борлуулалтыг ч заавал бичнэ.</li>' +
    '<li><b>Төлбөрийн хэлбэр:</b><ul>' +
      '<li><b>Бэлэн</b> — кассанд орсон.</li><li><b>Карт</b> — посоор уншуулсан.</li>' +
      '<li><b>Шилжүүлэг</b> — Cozy-ийн данс (Хаан 5313525790) руу орсон. Утас, нэрийг тэмдэглэлд бичнэ.</li>' +
      '<li><b>StorePay</b> — хуваан төлөлтөөр авсан. «Шилжүүлэг» гэж БҮҮ сонго.</li></ul></li>' +
    '<li><b>Өдрийн төгсгөлд:</b> <b>Касс хаах</b> цэсээр кассанд байгаа бэлэн мөнгийг тоолж бичнэ. Зөрүү гарвал шалтгааныг нь бичнэ.</li>' +
    '<li><b>Алдаа гаргасан бол:</b> өөрөө устгахгүй, Анужинд эсвэл «AI туслах»-д бичнэ.</li></ol>' },
  { id: 'order', t: 'Онлайн захиалга ба Буухиа', h: '<ol>' +
    '<li><b>Захиалга авах:</b> <b>Захиалга</b> цэс → утас, хот/аймаг, дүүрэг, хороо, дэлгэрэнгүй хаяг, бараа, хүргэлтийн төлбөр (₮7,000), төлбөрийн хэлбэр.</li>' +
    '<li><b>Төлбөр</b> (хүргэлтийн маягтын 3 товч): <b>«Төлөөгүй»</b> — Буухиа хүргэхдээ мөнгийг нь авна; <b>«Дансаар төлсөн»</b> — мөнгө манай дансанд орсныг шалгаад сонгоно, Буухиа мөнгө авахгүй; <b>«StorePay»</b> — хэрэглэгч StorePay апп дээрээ баталгаажуулсныг шалгаад сонгоно, Буухиа мөнгө авахгүй (дүнгүй явна).</li>' +
    '<li><b>Буухиад илгээх:</b> захиалга авсан өдөр нь «Илгээх» дарна. «Шинэ» төлөвтэй захиалга дараагийн өдөр хүртэл үлдэх ёсгүй.</li>' +
    '<li><b>Төлөв:</b> хүргэсэн, цуцалсан гэх төлөв Буухиагаас өөрөө орж ирнэ. Захиалгыг өөрөө «Цуцалсан» болгохгүй.</li>' +
    '<li><b>Буцаж ирсэн бараа:</b> Буухиа барааг буцааж авчирсан өдөр нь барааг шалгаад <b>«Бараа буцаж ирсэн»</b> дарна.</li>' +
    '<li><b>Мөнгө нь ороогүй захиалга:</b> хэрэглэгч рүү залгаж төлбөрөө шаардаад, юу хэлснийг захиалгын 📝 тайлбарт бичнэ. Жолооч «мөнгийг хураасан» гэвэл тэр үгийг нь тайлбарт бичиж, Анужинд хэлнэ.</li></ol>' },
  { id: 'stock', t: 'Бараа — ирэх, карго, тооллого, шинэ бараа', h: '<ol>' +
    '<li><b>Бараа ирэхэд:</b> <b>Бараа ирсэн, карго</b> → тухайн бараа захиалга (ЗХ-…) → ирсэн тоо, байршил. Тооллогоор БИШ.</li>' +
    '<li><b>Карго:</b> HiCargo-ийн нэхэмжлэхийн (BZ-… дугаартай) дүнг яг бичнэ, компани = hicargo. Нэхэмжлэх ирээгүй бол дүнг таамгаар бичихгүй.</li>' +
    '<li><b>Тооллого:</b> Анужин хэлсэн үед л хийнэ. Шинэ барааг «Бараа ирсэн»-ээр бүртгэсний дараа тоолно. Жагсаалтад огт байхгүй бараа олдвол доор «＋ Шинэ бараа нэмэх»-ээр нэр, тоог нь бичнэ (захиалгаар ирсэн барааг биш). «Тооллого илгээх»-ийг НЭГ л удаа дарна.</li>' +
    '<li><b>Шинэ бараа (зөвхөн Батжаргал, Содхүү):</b> энэ хуудасны <b>Барааны үлдэгдэл</b> → дээд талын <b>«Үнэ оруулаагүй шинэ бараа»</b> хэсэгт зарах үнийг бичээд <b>Хадгалах</b>-ыг 2 удаа дарна. Үнийг Анужинтай тохирно. Дараа нь <b>Вэб дэлгүүр</b> хэсэгт ангилал, 2–3 зураг, богино тайлбар нэмнэ. Тавьсан үнийг дахин засахгүй — солих бол Анужин солино; зарахдаа ч үнийг солихгүй (хямдрал — «Хөнг. үнэ»).</li>' +
    '<li><b>Зураг, тайлбар:</b> <b>Вэб дэлгүүр</b> цэсээр нэмнэ.</li></ol>' },
  { id: 'money', t: 'Мөнгө — зарлага, хүсэлт, төлбөр шалгах', h: '<ul>' +
    '<li><b>Кассаас зарлага:</b> <b>Зарлага</b> → юунд, хэдэн төгрөг, баримтын зураг. Тухайн өдөрт нь бичнэ.</li>' +
    '<li><b>Мөнгөний хүсэлт:</b> том зардал, урьдчилгааг <b>Зардал, мөнгөний хүсэлт</b>-ээр хүснэ. Анужин баталсны дараа зарцуулна.</li>' +
    '<li><b>Шилжүүлэг:</b> хэрэглэгч «төлсөн» гэвэл мөнгө дансанд орсныг шалгасны дараа л захиалгыг илгээнэ.</li>' +
    '<li><b>StorePay:</b> захиалга, борлуулалт хоёуланд «StorePay» гэж сонгоно.</li>' +
    '<li><b>Boost:</b> <b>Boost</b> → <b>«＋ Шинэ Boost»</b> → зөвхөн 3 зүйл: <b>бараа</b> (нэрийн хэсгийг бичээд гарч ирсэн жагсаалтаас товшино; нэг постод 2–3 бараа бол дахин товшино эсвэл <b>«＋ Бараа нэмэх»</b>), <b>нийт төсөв ($)</b>, <b>хэдэн хоног</b>. Пост, screenshot, аль хэдийн эхэлсэн өдөр — заавал биш. Нэг л удаа бүртгэнэ; өдөр бүр, дуусахад юу ч бичихгүй. Төсөв хүрэлцвэл шууд «Зөвшөөрсөн», хүрэлцэхгүй/батлагдаагүй бол удирдлагад батлах хүсэлт очно. «Зөвшөөрсөн» нь Facebook дээр асаасан гэсэн үг биш — Facebook дээр өөрөө асаана. Бодит зарцуулалтыг нягтлан баталгаажуулна.</li>' +
    '<li><b>Хувийн данс:</b> дэлгүүрийн мөнгийг хувийн дансаар авахгүй.</li></ul>' },
  { id: 'task', t: 'Даалгавар, AI туслах', h: '<ul>' +
    '<li><b>Даалгавар:</b> хийж дуусмагц «Хийсэн» дарна. Хугацаандаа амжаагүй бол шалтгааныг нь бичнэ.</li>' +
    '<li><b>Асуултад хариулах:</b> хэзээ, хэн, хаана, хэдэн төгрөг гэдгийг тодорхой бичнэ. Мэдэхгүй бол хэнээс асуухаа бичнэ.</li>' +
    '<li><b>AI туслах:</b> баруун доод талын цонхоор асуулт бичнэ.</li>' +
    '<li><b>Яаралтай үед:</b> мөнгө дутсан, бараа алга болсон, хэрэглэгч гомдол гаргасан бол Анужин руу шууд залгана.</li></ul>' },
  { id: 'dont', t: 'Хийж болохгүй зүйлс', h: function () {
    return '<ul class="zv-dont">' + ZV_DONT.map(function (r) { return '<li><span class="x"><i aria-hidden="true">✕</i>' + r[0] + '</span><span class="ok"><i aria-hidden="true">✓</i>' + r[1] + '</span></li>'; }).join('') + '</ul>'; } },
  { id: 'chk', t: 'Өдрийн шалгах хуудас', h: function () {
    return '<p class="zv-sub">Өдөр бүр <span class="n-badge" data-zv-n>0/' + ZV_CHECK.length + '</span></p>' + zvList() +
      '<p class="zv-note">Чагт энэ утсанд зөвхөн өнөөдөр хадгалагдана — маргааш хоосон эхэлнэ.</p>' +
      '<p class="zv-sub">Долоо хоног бүр (даваа)</p><ul><li>Мөнгө нь ороогүй захиалгын хэрэглэгч бүр рүү залгах</li><li>Шинэ бараа бүгд үнэ, зураг, тайлбартай байгааг шалгах</li><li>Ирсэн каргоны нэхэмжлэхийг системд нэмэх</li></ul>' +
      '<p class="zv-sub">Сар бүр (сарын сүүлийн өдөр)</p><ul><li>Анужин хэлбэл бүх барааг тоолж, тооллогоо НЭГ удаа илгээх</li><li>Дууссан даалгавар бүрт «Хийсэн» дарах</li></ul>'; } }
];

// ── Шалгах хуудас: төхөөрөмж + өдөр + ажилтан ──
function zvUser() { return typeof staffName !== 'undefined' ? String(staffName || '') : ''; }
function zvChk() {
  var s = load(ZV_KEY, null);
  return s && s.d === todayStr() && s.u === zvUser() && s.v && s.v.length ? s.v : [];
}
function zvDone() { var v = zvChk(); return ZV_CHECK.filter(function (x, i) { return !!v[i]; }).length; }
function zvTick(i, on) {
  var v = zvChk().slice(0, ZV_CHECK.length); while (v.length < ZV_CHECK.length) v.push(0);
  v[i] = on ? 1 : 0;
  save(ZV_KEY, { d: todayStr(), u: zvUser(), v: v });
  zvSync();
}
function zvList() {
  var v = zvChk();
  return '<div class="zv-cks">' + ZV_CHECK.map(function (t, i) {
    return '<label class="zv-ck"><input type="checkbox" data-zv-i="' + i + '"' + (v[i] ? ' checked' : '') + ' onchange="zvTick(' + i + ',this.checked)"><span>' + esc(t) + '</span></label>';
  }).join('') + '</div>';
}
function zvSync() {   // нүүрний карт, «Заавар» хоёрын чагтыг дахин зурахгүйгээр тааруулна
  var v = zvChk(), n = zvDone(), all = n === ZV_CHECK.length;
  [].forEach.call(document.querySelectorAll('input[data-zv-i]'), function (x) { x.checked = !!v[Number(x.getAttribute('data-zv-i'))]; });
  [].forEach.call(document.querySelectorAll('[data-zv-n]'), function (x) { x.textContent = n + '/' + ZV_CHECK.length; x.className = 'n-badge' + (all ? ' ok' : ''); });
  [].forEach.call(document.querySelectorAll('.zv-card .zv-all'), function (x) { x.style.display = all ? '' : 'none'; });
}

// ── Нүүрний жижиг карт ──
function zvHomeCard() {
  zvStyle();
  var n = zvDone(), all = n === ZV_CHECK.length;
  return '<div class="home-card zv-card"><h3>Өнөөдрийн шалгах хуудас <span class="n-badge' + (all ? ' ok' : '') + '" data-zv-n>' + n + '/' + ZV_CHECK.length + '</span></h3>' +
    zvList() +
    '<p class="zv-all"' + (all ? '' : ' style="display:none"') + '>Өнөөдрийн ажил бүгд хийгдсэн. Баярлалаа!</p>' +
    '<div class="zv-foot"><small>Энэ утсанд зөвхөн өнөөдөр хадгалагдана</small><button type="button" class="home-link" onclick="showView(\'guide\')">Заавар ›</button></div></div>';
}

// ── «Заавар» хуудас: гарчиг бүр эвхэгддэг (details/summary) ──
function zvRender() {
  var el = $('guideView'); if (!el) return;
  zvStyle();
  if (el.getAttribute('data-done') !== '1') {
    el.innerHTML = '<div class="zv">' +
      '<div class="zv-top"><p>Өдөр бүрийн ажлын дараалал, дүрэм. Гарчиг дээр дарж нээнэ.</p><button type="button" class="btn sm ghost" id="zvAllBtn" onclick="zvAll()">Бүгдийг нээх</button></div>' +
      ZV_SEC.map(function (s) {
        return '<details class="zv-sec" id="zv-' + s.id + '" ontoggle="zvBtn()"><summary>' + esc(s.t) + '</summary><div class="zv-b">' + (typeof s.h === 'function' ? s.h() : s.h) + '</div></details>';
      }).join('') +
      '<p class="zv-note">Ойлгомжгүй зүйл байвал «AI туслах»-аас эсвэл Анужинаас асууна уу. Заавар шинэчилсэн: 2026-11-28.</p></div>';
    el.setAttribute('data-done', '1');
  }
  zvSync(); zvBtn();
}
function zvAll() {
  var D = document.querySelectorAll('#guideView details.zv-sec'), open = [].some.call(D, function (d) { return !d.open; });
  [].forEach.call(D, function (d) { d.open = open; }); zvBtn();
}
function zvBtn() {
  var b = $('zvAllBtn'); if (!b) return;
  var D = document.querySelectorAll('#guideView details.zv-sec');
  b.textContent = D.length && ![].some.call(D, function (d) { return !d.open; }) ? 'Бүгдийг хаах' : 'Бүгдийг нээх';
}

// ── Загвар: зөвхөн ажилтны хуудасны токен (--n-*), хар/цагаан сэдэв хоёуланд; утсан дээр хажуу тийш гүйлгэхгүй ──
function zvStyle() {
  if ($('zvCss')) return;
  var s = document.createElement('style'); s.id = 'zvCss';
  s.textContent = [
    'html body.pos10 .zv{max-width:760px;min-width:0;overflow-wrap:break-word}',
    'html body.pos10 .zv-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 0 12px}',
    'html body.pos10 .zv-top p{margin:0;flex:1 1 200px;min-width:0;color:var(--n-fg-2);font-size:14px}',
    'html body.pos10 details.zv-sec{background:var(--n-surface);border:1px solid var(--n-line);border-radius:var(--n-r-lg);margin:0 0 10px;overflow:hidden}',
    'html body.pos10 details.zv-sec>summary{list-style:none;cursor:pointer;position:relative;min-height:52px;display:flex;align-items:center;padding:12px 46px 12px 16px;font-weight:700;font-size:15.5px;line-height:1.35;color:var(--n-fg);-webkit-tap-highlight-color:transparent}',
    'html body.pos10 details.zv-sec>summary::-webkit-details-marker{display:none}',
    'html body.pos10 details.zv-sec>summary::after{content:"";position:absolute;right:20px;top:50%;width:8px;height:8px;border-right:2px solid var(--n-fg-3);border-bottom:2px solid var(--n-fg-3);transform:translateY(-70%) rotate(45deg);transition:transform .15s}',
    'html body.pos10 details.zv-sec[open]>summary::after{transform:translateY(-25%) rotate(-135deg)}',
    'html body.pos10 details.zv-sec>summary:focus-visible{outline:2px solid var(--n-primary);outline-offset:-2px}',
    'html body.pos10 details.zv-sec[open]>summary{border-bottom:1px solid var(--n-line)}',
    'html body.pos10 .zv-b{padding:12px 16px 14px;font-size:14.5px;line-height:1.55;color:var(--n-fg-2)}',
    'html body.pos10 .zv-b b{color:var(--n-fg);font-weight:600}',
    'html body.pos10 .zv-b p{margin:0 0 8px}',
    'html body.pos10 .zv-b ol,html body.pos10 .zv-b ul{margin:0 0 6px;padding-left:22px}',
    'html body.pos10 .zv-b li{margin:0 0 8px}',
    'html body.pos10 .zv-b li ul{margin:6px 0 0}',
    'html body.pos10 .zv-b li ul li{margin:0 0 4px}',
    'html body.pos10 .zv-sub{margin:12px 0 4px!important;font-weight:700;color:var(--n-fg);display:flex;align-items:center;gap:8px}',
    'html body.pos10 .zv-b .zv-sub:first-child{margin-top:0!important}',
    'html body.pos10 .zv-note{margin:8px 0 0;font-size:12.5px;color:var(--n-fg-3)}',
    'html body.pos10 ul.zv-dont{list-style:none;padding:0;margin:0}',
    'html body.pos10 ul.zv-dont li{display:grid;gap:4px;padding:10px 0;margin:0;border-top:1px solid var(--n-line)}',
    'html body.pos10 ul.zv-dont li:first-child{border-top:0;padding-top:0}',
    'html body.pos10 ul.zv-dont span{display:flex;gap:8px;align-items:flex-start;min-width:0}',
    'html body.pos10 ul.zv-dont i{font-style:normal;font-weight:700;flex:none;width:16px;text-align:center}',
    'html body.pos10 ul.zv-dont .x{color:var(--n-fg)}',
    'html body.pos10 ul.zv-dont .x i{color:var(--n-bad)}',
    'html body.pos10 ul.zv-dont .ok{color:var(--n-fg-2)}',
    'html body.pos10 ul.zv-dont .ok i{color:var(--st-ok,var(--n-accent))}',
    '@media (min-width:700px){html body.pos10 ul.zv-dont li{grid-template-columns:1fr 1fr;gap:16px}}',
    'html body.pos10 .zv-cks{display:grid}',
    'html body.pos10 label.zv-ck{display:flex;align-items:flex-start;gap:12px;margin:0;padding:9px 0;border-top:1px solid var(--n-line);cursor:pointer;font-size:14.5px;font-weight:500;line-height:1.4;color:var(--n-fg);min-width:0;text-transform:none;letter-spacing:normal}',
    'html body.pos10 .zv-cks .zv-ck:first-child{border-top:0}',
    'html body.pos10 .zv-ck span{flex:1;min-width:0}',
    'html body.pos10 .zv-ck input[type=checkbox]{width:22px;height:22px;min-height:0;margin:0;padding:0;flex:none;accent-color:var(--n-primary);cursor:pointer}',
    'html body.pos10 .zv-ck input:checked+span{color:var(--n-fg-3);text-decoration:line-through}',
    'html body.pos10 .zv-card .zv-all{margin:6px 0 0;padding:8px 10px;border-radius:10px;background:var(--n-accent-soft);color:var(--n-accent);font-weight:600;font-size:13.5px}',
    'html body.pos10 .zv-card .zv-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:8px;padding-top:8px;border-top:1px solid var(--n-line)}',
    'html body.pos10 .zv-card .zv-foot small{color:var(--n-fg-3);font-size:12px;min-width:0}'
  ].join('\n');
  document.head.appendChild(s);
}
