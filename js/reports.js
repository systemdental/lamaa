/* ===== التقارير بأي فترة + تصدير Excel ===== */

state.rep = { from: todayISO().slice(0, 8) + '01', to: todayISO(), preset: 'month' };
const REP_PRESETS = {
  today: ['النهارده', () => [todayISO(), todayISO()]],
  week: ['آخر 7 أيام', () => [addDays(todayISO(), -6), todayISO()]],
  month: ['الشهر ده', () => [todayISO().slice(0, 8) + '01', todayISO()]],
  lastMonth: ['الشهر اللي فات', () => { const f = addMonths(todayISO().slice(0, 8) + '01', -1); return [f, addDays(todayISO().slice(0, 8) + '01', -1)]; }],
  quarter: ['آخر 3 شهور', () => [addMonths(todayISO(), -3), todayISO()]],
  year: ['السنة دي', () => [todayISO().slice(0, 5) + '01-01', todayISO()]],
};

function buildRange(from, to) {
  const scope = partnerId();
  const inR = (d) => d >= from && d <= to;
  const invs = DB.invoices.filter((i) => inR(i.date) && i.status !== 'void');
  const lineOk = (l) => !scope || l.doctorId === scope;
  const pays = DB.payments.filter((p) => inR(p.date));
  const com = commissionEntries(from, to).filter((e) => !scope || e.doctorId === scope);
  const collected = scope ? com.reduce((s, e) => s + e.base, 0) : pays.reduce((s, p) => s + Number(p.amount), 0);
  const billed = invs.reduce((s, i) => s + i.lines.filter(lineOk).reduce((a, l) => a + Number(l.price), 0) - (scope ? 0 : Number(i.discount || 0)), 0);
  const exps = scope ? [] : DB.expenses.filter((e) => inR(e.date));
  const expTotal = exps.reduce((s, e) => s + Number(e.amount), 0);
  const labs = DB.labs.filter((l) => inR(l.sentAt) && (!scope || l.doctorId === scope));
  const labCost = labs.reduce((s, l) => s + Number(l.cost || 0), 0);
  const appts = DB.appointments.filter((a) => inR(a.date) && (!scope || a.doctorId === scope));
  const done = appts.filter((a) => a.status === 'completed').length, noShow = appts.filter((a) => a.status === 'no_show').length;
  const newPts = DB.patients.filter((p) => inR(p.createdAt) && (!scope || DB.appointments.some((a) => a.patientId === p.id && a.doctorId === scope)));
  const plans = DB.plans.filter((pl) => inR(pl.createdAt) && (!scope || pl.doctorId === scope));
  const presented = plans.filter((pl) => pl.status !== 'draft');
  const accepted = presented.filter((pl) => ['accepted', 'in_progress', 'done'].includes(pl.status));

  const byMethod = {}; if (!scope) pays.forEach((p) => { byMethod[p.method] = (byMethod[p.method] || 0) + Number(p.amount); });
  const byDoctor = DB.doctors.filter((d) => !scope || d.id === scope).map((d) => {
    const mine = com.filter((e) => e.doctorId === d.id);
    return { d, billed: invs.reduce((s, i) => s + i.lines.filter((l) => l.doctorId === d.id).reduce((a, l) => a + Number(l.price), 0), 0), base: mine.reduce((s, e) => s + e.base, 0), com: mine.reduce((s, e) => s + e.amount, 0), appts: appts.filter((a) => a.doctorId === d.id && a.status === 'completed').length };
  });
  const byProc = {};
  invs.forEach((i) => i.lines.filter(lineOk).forEach((l) => { const k = l.procId; byProc[k] = byProc[k] || { n: 0, value: 0 }; byProc[k].n++; byProc[k].value += Number(l.price); }));
  const byCat = {}; exps.forEach((e) => { byCat[e.cat] = (byCat[e.cat] || 0) + Number(e.amount); });
  const bySource = {}; newPts.forEach((p) => { const k = p.source || 'مش متسجل'; bySource[k] = (bySource[k] || 0) + 1; });
  const days = [];
  for (let d = from; d <= to && days.length < 400; d = addDays(d, 1)) {
    const dp = scope ? com.filter((e) => e.date === d).reduce((s, e) => s + e.base, 0) : pays.filter((p) => p.date === d).reduce((s, p) => s + Number(p.amount), 0);
    const db = invs.filter((i) => i.date === d).reduce((s, i) => s + i.lines.filter(lineOk).reduce((a, l) => a + Number(l.price), 0) - (scope ? 0 : Number(i.discount || 0)), 0);
    const de = exps.filter((e) => e.date === d).reduce((s, e) => s + Number(e.amount), 0);
    const da = appts.filter((a) => a.date === d && a.status === 'completed').length;
    if (dp || db || de || da) days.push({ d, collected: dp, billed: db, exp: de, appts: da });
  }
  return { from, to, scope, invs, pays, collected, billed, exps, expTotal, labCost, appts, done, noShow, newPts, presented, accepted, byMethod, byDoctor, byProc, byCat, bySource, days,
    net: collected - expTotal - (scope ? 0 : labCost), avgInvoice: invs.length ? billed / invs.length : 0 };
}

function viewReports() {
  const s = state.rep;
  const r = buildRange(s.from, s.to);
  const pct = (a, b) => (b ? Math.round(a / b * 100) + '%' : '—');
  const bar = (v, max) => `<div class="mini-bar"><i style="width:${max ? (v > 0 ? Math.max(2, v / max * 100) : 0) : 0}%"></i></div>`;
  const maxDay = Math.max(1, ...r.days.map((x) => x.collected));
  const procRows = Object.entries(r.byProc).sort((a, b) => b[1].value - a[1].value);
  const maxProc = Math.max(1, ...procRows.map(([, v]) => v.value));
  setPage('التقارير', `
    <div class="card no-print" style="margin-bottom:16px"><div class="row">
      ${Object.entries(REP_PRESETS).map(([k, [l]]) => `<button class="btn sm ${s.preset === k ? 'primary' : ''}" onclick="setRepPreset('${k}')">${l}</button>`).join('')}
      <div class="spacer"></div>
      <label class="small muted">من</label><input type="date" class="btn" value="${s.from}" onchange="state.rep.from=this.value;state.rep.preset='';route()">
      <label class="small muted">لحد</label><input type="date" class="btn" value="${s.to}" onchange="state.rep.to=this.value;state.rep.preset='';route()">
      <button class="btn green" onclick="exportReportXlsx()">⬇ تصدير Excel</button>
    </div>${r.scope ? `<p class="small muted" style="margin:8px 0 0">التقرير ده فيه شغل ${esc(doctor(r.scope).name)} بس.</p>` : ''}</div>
    <div class="grid g4">
      <div class="card kpi accent"><div class="label">المحصّل</div><div class="value">${money(r.collected)}</div><div class="hint">${fmtShort(r.from)} — ${fmtShort(r.to)}</div></div>
      <div class="card kpi"><div class="label">قيمة الشغل (الفواتير)</div><div class="value">${money(r.billed)}</div><div class="hint">${r.invs.length} فاتورة · متوسط ${money(r.avgInvoice)}</div></div>
      ${r.scope ? `<div class="card kpi"><div class="label">نسبتك</div><div class="value">${money(r.byDoctor[0]?.com || 0)}</div></div>`
        : `<div class="card kpi"><div class="label">المصروفات + المعامل</div><div class="value">${money(r.expTotal + r.labCost)}</div><div class="hint">مصروفات ${money(r.expTotal)} · معامل ${money(r.labCost)}</div></div>`}
      ${r.scope ? `<div class="card kpi"><div class="label">حالات خلصت</div><div class="value">${r.done}</div></div>`
        : `<div class="card kpi"><div class="label">الصافي</div><div class="value" style="color:${r.net < 0 ? 'var(--bad)' : 'inherit'}">${money(r.net)}</div><div class="hint">المحصّل ناقص المصروفات والمعامل</div></div>`}
      <div class="card kpi"><div class="label">مرضى جداد</div><div class="value">${r.newPts.length}</div></div>
      <div class="card kpi"><div class="label">مواعيد خلصت</div><div class="value">${r.done}</div><div class="hint">من ${r.appts.length} موعد</div></div>
      <div class="card kpi"><div class="label">نسبة اللي ما جوش</div><div class="value">${pct(r.noShow, r.appts.length)}</div><div class="hint">${r.noShow} موعد</div></div>
      <div class="card kpi"><div class="label">الخطط اللي اتوافق عليها</div><div class="value">${pct(r.accepted.length, r.presented.length)}</div><div class="hint">${r.accepted.length} من ${r.presented.length} خطة اتعرضت</div></div>
    </div>
    <div class="grid g2" style="margin-top:16px">
      <div class="card"><h3>التحصيل يوم بيوم</h3><div class="table-wrap"><table class="tbl"><thead><tr><th>اليوم</th><th>المحصّل</th><th></th><th>مواعيد</th></tr></thead><tbody>
        ${r.days.slice().reverse().slice(0, 62).map((x) => `<tr><td class="small">${fmtShort(x.d)}</td><td class="num bold">${money(x.collected)}</td><td style="width:40%">${bar(x.collected, maxDay)}</td><td>${x.appts}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">مفيش حركة في الفترة دي</td></tr>'}
      </tbody></table></div></div>
      <div class="stack">
        <div class="card"><h3>الدكاترة</h3><table class="tbl"><thead><tr><th>الدكتور</th><th>حالات</th><th>قيمة الشغل</th><th>اتحصّل</th><th>النسبة</th></tr></thead><tbody>
          ${r.byDoctor.map((x) => `<tr><td>${esc(x.d.name)}</td><td>${x.appts}</td><td class="num">${money(x.billed)}</td><td class="num">${money(x.base)}</td><td class="num bold">${x.d.isPartner ? money(x.com) : '—'}</td></tr>`).join('')}</tbody></table></div>
        ${r.scope ? '' : `<div class="card"><h3>طرق الدفع</h3><table class="tbl"><tbody>${Object.entries(PAY_METHODS).map(([k, v]) => `<tr><td>${v}</td><td class="num">${money(r.byMethod[k] || 0)}</td><td>${pct(r.byMethod[k] || 0, r.collected)}</td></tr>`).join('')}</tbody></table></div>`}
      </div>
    </div>
    <div class="grid g2" style="margin-top:16px">
      <div class="card"><h3>الإجراءات</h3><table class="tbl"><thead><tr><th>الإجراء</th><th>العدد</th><th>القيمة</th><th></th></tr></thead><tbody>
        ${procRows.map(([k, v]) => `<tr><td>${esc(proc(k)?.name || '')}</td><td>${v.n}</td><td class="num">${money(v.value)}</td><td style="width:30%">${bar(v.value, maxProc)}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">مفيش</td></tr>'}</tbody></table></div>
      <div class="stack">
        ${r.scope ? '' : `<div class="card"><h3>المصروفات</h3><table class="tbl"><tbody>${Object.entries(r.byCat).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="num">${money(v)}</td></tr>`).join('') || '<tr><td class="empty">مفيش</td></tr>'}</tbody></table></div>`}
        <div class="card"><h3>المرضى الجداد عرفونا منين</h3><table class="tbl"><tbody>${Object.entries(r.bySource).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${v}</td><td>${pct(v, r.newPts.length)}</td></tr>`).join('') || '<tr><td class="empty">مفيش</td></tr>'}</tbody></table></div>
      </div>
    </div>`);
}
function setRepPreset(k) { const [f, t] = REP_PRESETS[k][1](); Object.assign(state.rep, { from: f, to: t, preset: k }); route(); }

function exportReportXlsx() {
  const r = buildRange(state.rep.from, state.rep.to);
  const sheets = [];
  const summary = [['البند', 'القيمة'], ['من', r.from], ['لحد', r.to], ['المحصّل', r.collected], ['قيمة الشغل (الفواتير)', r.billed], ['عدد الفواتير', r.invs.length]];
  if (!r.scope) summary.push(['المصروفات', r.expTotal], ['تكلفة المعامل', r.labCost], ['الصافي', r.net]);
  summary.push(['مرضى جداد', r.newPts.length], ['مواعيد خلصت', r.done], ['ما جوش', r.noShow], ['خطط اتعرضت', r.presented.length], ['خطط اتوافق عليها', r.accepted.length]);
  sheets.push({ name: 'ملخص', rows: summary, widths: [28, 18] });
  sheets.push({ name: 'يومي', rows: [['التاريخ', 'المحصّل', 'قيمة الشغل', 'المصروفات', 'مواعيد خلصت'], ...r.days.map((x) => [x.d, x.collected, x.billed, x.exp, x.appts])], widths: [14, 14, 14, 14, 14] });
  sheets.push({ name: 'الدكاترة', rows: [['الدكتور', 'حالات', 'قيمة الشغل', 'اتحصّل من شغله', 'النسبة %', 'العمولة'], ...r.byDoctor.map((x) => [x.d.name, x.appts, x.billed, Math.round(x.base), x.d.commission, x.d.isPartner ? Math.round(x.com) : 0])], widths: [22, 10, 14, 16, 10, 14] });
  sheets.push({ name: 'الإجراءات', rows: [['الإجراء', 'العدد', 'القيمة'], ...Object.entries(r.byProc).map(([k, v]) => [proc(k)?.name || '', v.n, v.value])], widths: [30, 10, 14] });
  const lineOk = (l) => !r.scope || l.doctorId === r.scope;
  sheets.push({ name: 'الفواتير', rows: [['رقم', 'التاريخ', 'المريض', 'البنود', 'الإجمالي', 'المدفوع', 'الحالة'], ...r.invs.map((i) => [i.no, i.date, patient(i.patientId)?.name || '', i.lines.filter(lineOk).map((l) => l.desc).join('، '), invoiceTotal(i), invoicePaid(i), { open: 'مش مدفوعة', partial: 'جزئي', paid: 'مدفوعة' }[invoiceStatus(i)] || ''])], widths: [8, 12, 22, 40, 12, 12, 12] });
  if (!r.scope) {
    sheets.push({ name: 'المدفوعات', rows: [['التاريخ', 'المريض', 'المبلغ', 'الطريقة', 'فاتورة'], ...r.pays.map((p) => [p.date, patient(p.patientId)?.name || '', Number(p.amount), PAY_METHODS[p.method] || '', p.invoiceId ? byId(DB.invoices, p.invoiceId)?.no || '' : 'رصيد / قسط'])], widths: [12, 22, 12, 12, 12] });
    sheets.push({ name: 'المصروفات', rows: [['التاريخ', 'التصنيف', 'المبلغ', 'ملاحظة'], ...r.exps.map((e) => [e.date, e.cat, Number(e.amount), e.note || ''])], widths: [12, 16, 12, 30] });
  }
  sheets.push({ name: 'مرضى جداد', rows: [['الكود', 'الاسم', 'الموبايل', 'مسجل يوم', 'عرفونا منين'], ...r.newPts.map((p) => [p.code, p.name, p.phone, p.createdAt, p.source || ''])], widths: [10, 22, 14, 12, 14] });
  if (on('installments') && can('money')) {
    sheets.push({ name: 'الأقساط', rows: [['المريض', 'الموبايل', 'القسط', 'ميعاده', 'المبلغ', 'اتدفع', 'الحالة'], ...installmentRows().map(({ p, i, state: st }) => [p.name, p.phone, i.down ? 'مقدّم' : i.n, i.due, i.amount, i.paid, INST_BADGE[st][0]])], widths: [22, 14, 8, 12, 12, 12, 14] });
  }
  const blob = makeXlsx(sheets);
  saveFile(`تقرير-${DB.clinic.name}-${r.from}-${r.to}.xlsx`.replace(/[\\/:*?"<>|]/g, '-'), blob).then((ok) => {
    if (!ok) return;
    logA('تصدير تقرير Excel', `${r.from} → ${r.to}`);
    saveDB();
    toast('اتعمل ملف Excel ✓');
  });
}

/* ---------- كاتب ملفات xlsx صغير (من غير مكتبات خارجية) ----------
   ملف xlsx هو zip فيه ملفات XML. هنا بنكتبها ونحطها في zip من غير ضغط. */
function makeXlsx(sheets) {
  const x = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  const col = (i) => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  const sheetXml = (sh) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0" rightToLeft="1"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
${sh.widths ? `<cols>${sh.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>` : ''}<sheetData>${sh.rows.map((row, r) => `<row r="${r + 1}">${row.map((v, c) => {
    const ref = col(c) + (r + 1), st = r === 0 ? ' s="1"' : (typeof v === 'number' ? ' s="2"' : '');
    return typeof v === 'number' && isFinite(v) ? `<c r="${ref}"${st}><v>${v}</v></c>` : `<c r="${ref}" t="inlineStr"${st}><is><t xml:space="preserve">${x(v ?? '')}</t></is></c>`;
  }).join('')}</row>`).join('')}</sheetData></worksheet>`;
  const names = sheets.map((s, i) => (s.name.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || 'Sheet' + (i + 1)));
  const files = {
    '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`,
    '_rels/.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${x(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF6D28D9"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
  };
  sheets.forEach((sh, i) => { files[`xl/worksheets/sheet${i + 1}.xml`] = sheetXml(sh); });
  return new Blob([zipStore(files)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
const CRC_TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (b) => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zipStore(files) {
  const enc = new TextEncoder(), parts = [], central = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const nb = enc.encode(name), data = enc.encode(text), crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
    h.setUint16(10, 0, true); h.setUint16(12, 0x21, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true);
    h.setUint16(26, nb.length, true); h.setUint16(28, 0, true);
    parts.push(new Uint8Array(h.buffer), nb, data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
    c.setUint16(12, 0, true); c.setUint16(14, 0x21, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
    c.setUint16(28, nb.length, true); c.setUint32(42, offset, true);
    central.push(new Uint8Array(c.buffer), nb);
    offset += 30 + nb.length + data.length;
  }
  const cSize = central.reduce((s, b) => s + b.length, 0);
  const e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, Object.keys(files).length, true); e.setUint16(10, Object.keys(files).length, true);
  e.setUint32(12, cSize, true); e.setUint32(16, offset, true);
  return new Blob([...parts, ...central, new Uint8Array(e.buffer)]);
}
