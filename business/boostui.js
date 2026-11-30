// ═══════════ Boost v2 — ажилтан, удирдлагын хуваалцсан туслах (SVG icon, мөнгө, төлөвийн шошго, progress bar) ═══════════
var BXI = {
  plus: '<path d="M12 5v14M5 12h14"/>', left: '<path d="M15 18l-6-6 6-6"/>', right: '<path d="M9 18l6-6-6-6"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/>', clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', alert: '<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.5v.01"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.01"/>', link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5-8.5 8.5"/>', mega: '<path d="M3 11v2a1 1 0 001 1h2l5 4V6L6 10H4a1 1 0 00-1 1z"/><path d="M15.5 8.5a5 5 0 010 7"/>',
  user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0114 0"/>', box: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', bank: '<path d="M3 9.5L12 4l9 5.5"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
  wallet: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M16 12.5h2M3 9h15a3 3 0 013 3"/>', meta: '<path d="M4 15.5c0-4 2-7.5 4.5-7.5 3.5 0 4.5 8 7 8 1.8 0 3.5-2 3.5-4.5S17.5 7 15.5 7c-3 0-4.5 8.5-7 8.5C6 15.5 4 15.5 4 15.5z"/>',
  ban: '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>', inbox: '<path d="M3.5 13.5l2.5-8h12l2.5 8v5h-17z"/><path d="M3.5 13.5h5l1 2h5l1-2h5"/>', refresh: '<path d="M20 11a8 8 0 10-2.3 5.7M20 5v6h-6"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>', filter: '<path d="M4 5h16l-6 7.5V19l-4-2v-4.5z"/>', trend: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>'
};
function bxI(k) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + (BXI[k] || '') + '</svg>'; }
function bxUsd(v) { v = Math.round((Number(v) || 0) * 100) / 100; var s = Math.abs(v).toFixed(Math.abs(v) % 1 ? 2 : 0).replace(/\B(?=(\d{3})+(?!\d))/g, ','); return (v < 0 ? '−$' : '$') + s; }
// $ үндсэн, ₮ нь туслах (ханш батлагдсан бол); ханшгүй үед ₮
function bxMoney(usd, mnt, small) { return usd != null ? bxUsd(usd) + (small && mnt != null ? ' <small class="muted">· ' + fmt(Math.round(mnt)) + '</small>' : '') : fmt(Math.round(mnt || 0)); }
var BX_STATE = { none: ['Төсөв батлагдаагүй', 'wait'], zero: ['$0 баталсан', 'line'], exhausted: ['Төсөв дууссан', 'bad'], over: ['Төсөв хэтэрсэн', 'bad'], open: ['Төсөв батлагдсан', 'ok'] };
function bxStateChip(st) { var x = BX_STATE[st] || BX_STATE.none; return '<span class="bx-chip ' + x[1] + '">' + (st === 'open' ? bxI('check') : st === 'none' ? bxI('clock') : bxI('alert')) + x[0] + '</span>'; }
function bxStatusChip(b) {   // дотоод төлөв: Зөвшөөрсөн ≠ Meta дээр эхэлсэн
  if (b.status === 'Хүлээгдэж') return '<span class="bx-chip wait">' + bxI('clock') + 'Батлах хүсэлт' + (b.short ? ' · ' + (b.cur === 'USD' && b.rate ? bxUsd(b.short / b.rate) : fmt(b.short)) : '') + '</span>';
  if (b.status === 'Идэвхтэй') return '<span class="bx-chip ok">' + bxI('check') + 'Зөвшөөрсөн</span>';
  if (b.status === 'Татгалзсан') return '<span class="bx-chip bad">' + bxI('x') + 'Татгалзсан</span>';
  return '<span class="bx-chip">' + bxI('ban') + esc(b.status || 'Цуцалсан') + '</span>';
}
function bxPhaseChip(b) {
  if (!b.phase) return '';
  var c = b.phase === 'Эхлээгүй' ? 'line' : /явж/.test(b.phase) ? 'info' : 'line';
  return '<span class="bx-chip ' + c + '">' + bxI('cal') + esc(b.phase) + '</span>';
}
function bxMetaChip(b) { return '<span class="bx-chip line" title="Meta дээрх бодит төлөв зөвхөн Meta API-аас">' + bxI('meta') + esc(/холбогдоогүй/.test(b.metaStatus || '') ? 'Meta: холбогдоогүй' : 'Meta: ' + b.metaStatus) + '</span>'; }
// Төсвийн задаргааны bar: бодит · хуваарилсан ч зарцуулаагүй · боломжтой · хэтэрсэн
function bxBar(total, spent, allocUn, over, thin) {
  var T = Math.max(total || 0, (spent || 0) + (allocUn || 0)), p = function (v) { return T > 0 ? Math.max(0, Math.min(100, v / T * 100)) : 0; };
  return '<div class="bx-bar' + (thin ? ' thin' : '') + '" role="img" aria-label="Бодит ' + Math.round(p(spent)) + '%, хуваарилсан ч зарцуулаагүй ' + Math.round(p(allocUn)) + '%">' +
    '<i class="s" style="width:' + p(Math.min(spent || 0, total || spent || 0)) + '%"></i><i class="a" style="width:' + p(allocUn) + '%"></i>' + (over > 0 ? '<i class="o" style="width:' + p(over) + '%"></i>' : '') + '</div>';
}
function bxMono(name) { var s = String(name || '').replace(/^ТЕСТ\s+/, '').trim(); return s ? esc(s.charAt(0).toUpperCase()) : bxI('box'); }
