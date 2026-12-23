/* ===== الأقساط =====
   لما المريض يوافق على خطة بالتقسيط، السيستم بيعمل جدول أقساط شهري.
   القسط بيتحسب «مستحق» قبل ميعاده بأسبوع، و«متأخر» لو عدّى ميعاده وما اتدفعش كله. */

function buildSchedule(total, n, down, startISO) {
  const out = [];
  let k = 1;
  if (down > 0) out.push({ id: uid(), n: k++, due: startISO, amount: down, paid: 0, down: true });
  const rest = Math.max(0, total - down);
  if (n <= 1) { if (rest > 0) out.push({ id: uid(), n: k, due: startISO, amount: rest, paid: 0 }); return out; }
  const each = Math.ceil(rest / n);
  for (let i = 0; i < n; i++) {
    // لو فيه مقدّم، أول قسط شهري بيبدأ بعد شهر
    out.push({ id: uid(), n: k++, due: addMonths(startISO, down > 0 ? i + 1 : i), amount: i === n - 1 ? rest - each * (n - 1) : each, paid: 0 });
  }
  return out;
}
function instState(i) {
  const t = todayISO();
  if (i.paid >= i.amount) return 'paid';
  if (i.due < t) return 'overdue';
  if (i.due <= addDays(t, 7)) return 'due';
  return 'later';
}
const INST_BADGE = { paid: ['اتدفع', 'good'], overdue: ['متأخر', 'bad'], due: ['مستحق قريب', 'warn'], later: ['لسه', 'gray'] };
function installmentRows() {
  const rows = [];
  DB.plans.filter((pl) => pl.schedule && !['rejected'].includes(pl.status) && scopeOk(pl.doctorId)).forEach((pl) => {
    const p = patient(pl.patientId); if (!p) return;
    pl.schedule.forEach((i) => rows.push({ pl, p, i, state: instState(i), left: i.amount - i.paid, days: Math.round((new Date(todayISO()) - new Date(i.due)) / 86400000) }));
  });
  return rows.sort((a, b) => a.i.due.localeCompare(b.i.due));
}
const instMsg = (p, i) => fillTpl(DB.settings.installments.template, { 'الاسم': p.name, 'رقم': i.n, 'المبلغ': money(i.amount - i.paid), 'التاريخ': fmtDate(i.due), 'العيادة': DB.clinic.name });

/* الدفعة بتتوزع على الفواتير المفتوحة الأقدم الأول (عشان نسبة الدكتور تتحسب صح)، والباقي يبقى رصيد للمريض */
function applyPayment(pid, amount, method, note = '') {
  let left = amount;
  const open = patientInvoices(pid).filter((i) => invoiceTotal(i) - invoicePaid(i) > 0).sort((a, b) => a.date.localeCompare(b.date));
  const ids = [];
  for (const inv of open) {
    if (left <= 0) break;
    const take = Math.min(left, invoiceTotal(inv) - invoicePaid(inv));
    const pay = { id: uid(), patientId: pid, invoiceId: inv.id, amount: take, method, date: todayISO(), note };
    DB.payments.push(pay); ids.push(pay.id); left -= take;
  }
  if (left > 0) { const pay = { id: uid(), patientId: pid, invoiceId: null, amount: left, method, date: todayISO(), note }; DB.payments.push(pay); ids.push(pay.id); }
  return ids;
}

function fuInstallments(el) {
  const f = state.instFilter || 'late';
  const all = installmentRows().filter((r) => r.state !== 'paid' || f === 'all');
  const rows = all.filter((r) => f === 'all' || (f === 'late' ? r.state === 'overdue' : f === 'due' ? r.state === 'due' : true));
  const sum = (st) => installmentRows().filter((r) => r.state === st).reduce((s, r) => s + r.left, 0);
  el.innerHTML = `
    <div class="grid g3" style="margin-bottom:16px">
      <div class="card kpi"><div class="label">متأخر</div><div class="value" style="color:var(--bad)">${money(sum('overdue'))}</div><div class="hint">${installmentRows().filter((r) => r.state === 'overdue').length} قسط</div></div>
      <div class="card kpi"><div class="label">مستحق خلال أسبوع</div><div class="value">${money(sum('due'))}</div><div class="hint">${installmentRows().filter((r) => r.state === 'due').length} قسط</div></div>
      <div class="card kpi"><div class="label">باقي الأقساط الجاية</div><div class="value">${money(sum('later'))}</div></div>
    </div>
    <div class="card"><div class="row" style="margin-bottom:12px">
      ${[['late', 'المتأخر'], ['due', 'المستحق قريب'], ['open', 'كل اللي ما اتدفعش'], ['all', 'الكل']].map(([k, l]) => `<button class="btn sm ${f === k ? 'primary' : ''}" onclick="state.instFilter='${k}';rerender()">${l}</button>`).join('')}
    </div>
    <div class="table-wrap"><table class="tbl"><thead><tr><th>المريض</th><th>القسط</th><th>ميعاده</th><th>المبلغ</th><th>الباقي منه</th><th>الحالة</th><th></th></tr></thead><tbody>
    ${rows.map(({ p, i, pl, state: st, left, days }) => `<tr>
      <td><a href="#/patient/${p.id}/plans" class="bold">${esc(p.name)}</a><div class="small muted">${esc(p.phone)}</div></td>
      <td>${i.down ? 'المقدّم' : `${i.n} من ${pl.schedule.length}`}</td>
      <td>${fmtShort(i.due)}${st === 'overdue' ? `<div class="small" style="color:var(--bad)">متأخر ${days} يوم</div>` : ''}</td>
      <td class="num">${money(i.amount)}</td><td class="num bold">${money(left)}</td>
      <td>${badge(...INST_BADGE[st])}</td>
      <td><div class="row" style="flex-wrap:nowrap">${st !== 'paid' ? `<button class="btn sm primary" onclick="openInstPay('${pl.id}','${i.id}')">تحصيل</button>
        <a class="btn sm" target="_blank" href="${waLink(p.phone, instMsg(p, i))}" onclick="logA('تذكير قسط','قسط ${i.n}','${p.id}');saveDB()">تذكير</a>` : ''}</div></td>
    </tr>`).join('') || '<tr><td colspan="7" class="empty">مفيش أقساط هنا ✓</td></tr>'}
    </tbody></table></div></div>`;
}
function openInstPay(plId, instId) {
  const pl = byId(DB.plans, plId), i = byId(pl.schedule, instId), p = patient(pl.patientId);
  openModal({
    title: `تحصيل قسط — ${esc(p.name)}`,
    body: `<div class="muted" style="margin-bottom:10px">${i.down ? 'المقدّم' : `القسط ${i.n} من ${pl.schedule.length}`} · ميعاده ${fmtDate(i.due)} · الباقي منه ${money(i.amount - i.paid)}</div>
      <div class="form-grid">
      <div class="field"><label>المبلغ</label><input id="ip_amt" type="number" value="${i.amount - i.paid}"></div>
      <div class="field"><label>طريقة الدفع</label><select id="ip_m">${Object.entries(PAY_METHODS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div></div>
      <p class="small muted">الفلوس بتتسجل على فواتير المريض المفتوحة الأول، والزيادة بتبقى رصيد ليه لحد ما يتعمل الشغل.</p>`,
    foot: `<button class="btn" onclick="closeModal()">إلغاء</button><button class="btn primary" onclick="saveInstPay('${plId}','${instId}')">تسجيل</button>`,
  });
}
function saveInstPay(plId, instId) {
  const amt = Number(val('ip_amt'));
  if (!(amt > 0)) { toast('اكتب مبلغ صحيح'); return; }
  const pl = byId(DB.plans, plId);
  applyPayment(pl.patientId, amt, val('ip_m'), 'قسط');
  // المبلغ بيقفل القسط ده، ولو زيادة بيتوزع على الأقساط اللي بعده
  const target = byId(pl.schedule, instId);
  let left = amt;
  const first = Math.min(left, target.amount - target.paid); target.paid += first; left -= first;
  for (const i of pl.schedule.filter((x) => x.paid < x.amount).sort((a, b) => a.due.localeCompare(b.due))) {
    if (left <= 0) break;
    const take = Math.min(left, i.amount - i.paid); i.paid += take; left -= take;
  }
  logA('تحصيل قسط', money(amt), pl.patientId);
  closeModal(); rerender(); toast(`اتسجل ${money(amt)} ✓`);
}
/* جدول الأقساط جوه كارت الخطة في ملف المريض */
function scheduleHTML(pl) {
  if (!on('installments') || !pl.schedule || !can('money')) return '';
  return `<div class="small muted" style="margin:12px 0 6px">جدول الأقساط</div>
    <div class="inst-strip">${pl.schedule.map((i) => { const st = instState(i); return `<div class="inst-chip ${st}" ${st !== 'paid' ? `onclick="openInstPay('${pl.id}','${i.id}')" style="cursor:pointer"` : ''} title="${INST_BADGE[st][0]}">
      <b>${i.down ? 'مقدّم' : 'قسط ' + i.n}</b><span>${fmtShort(i.due)}</span><span class="num">${money(i.amount)}</span>${i.paid > 0 && i.paid < i.amount ? `<span class="small">اتدفع ${money(i.paid)}</span>` : ''}</div>`; }).join('')}</div>`;
}
