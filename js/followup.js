/* ===== المتابعة: تذكير المواعيد، الريكول، قائمة الانتظار، علاج ما خلصش، ومرضى ما جوش =====
   في النسخة دي كل رسالة بتتبعت بضغطة (بتفتح واتساب والرسالة جاهزة).
   الإرسال الأوتوماتيك من غير ما حد يدوس محتاج WhatsApp Cloud API وسيرفر بيشتغل كل ساعة
   (Supabase Edge Function + Cron)، وده محتاج حساب Meta Business باسم العيادة. */

const FU_TABS = {
  reminders: { label: 'تذكير بكرة', feature: 'reminders' },
  recall: { label: 'الريكول', feature: 'recall' },
  installments: { label: 'الأقساط', feature: 'installments' },
  waitlist: { label: 'قائمة الانتظار', feature: 'waitlist' },
  unfinished: { label: 'علاج ما خلصش', feature: 'followups' },
  noshow: { label: 'ما جوش / لغوا', feature: 'followups' },
};
state.fuTab = 'reminders';

const scopeOk = (doctorId) => { const s = partnerId(); return !s || doctorId === s; };
const upcomingFor = (pid) => DB.appointments.filter((a) => a.patientId === pid && a.date >= todayISO() && !['cancelled', 'completed', 'no_show'].includes(a.status));

/* ---------- القوائم ---------- */
function reminderList() {
  const tm = addDays(todayISO(), 1);
  return DB.appointments.filter((a) => a.date === tm && ['booked', 'confirmed', 'requested'].includes(a.status) && scopeOk(a.doctorId))
    .sort((a, b) => a.start.localeCompare(b.start));
}
const reminderMsg = (a) => fillTpl(DB.settings.reminder.template, {
  'الاسم': patient(a.patientId).name, 'العيادة': DB.clinic.name, 'اليوم': fmtDate(a.date), 'الساعة': a.start, 'الدكتور': doctor(a.doctorId)?.name || '',
});
function recallList() {
  const t = todayISO(), months = Number(DB.settings.recall.months) || 6;
  const out = [];
  DB.patients.forEach((p) => {
    if (p.noRecall) return;
    const visits = DB.appointments.filter((a) => a.patientId === p.id && a.status === 'completed');
    if (!visits.length) return;
    const lastA = visits.sort((a, b) => b.date.localeCompare(a.date))[0];
    if (!scopeOk(lastA.doctorId)) return;
    const due = addMonths(lastA.date, months);
    if (due > addDays(t, 14)) return;
    if (p.recallSnooze && p.recallSnooze > t) return;
    if (upcomingFor(p.id).length) return;
    out.push({ p, last: lastA.date, due, overdue: due < t });
  });
  return out.sort((a, b) => a.due.localeCompare(b.due));
}
const recallMsg = (p, last) => fillTpl(DB.settings.recall.template, {
  'الاسم': p.name, 'العيادة': DB.clinic.name, 'المدة': DB.settings.recall.months, 'آخر زيارة': fmtDate(last),
});
function unfinishedList() {
  return DB.plans.filter((pl) => ['accepted', 'in_progress'].includes(pl.status) && pl.items.some((i) => i.status === 'planned') && scopeOk(pl.doctorId) && !upcomingFor(pl.patientId).length && !(pl.fuSnooze && pl.fuSnooze > todayISO()))
    .map((pl) => ({ pl, p: patient(pl.patientId), last: lastVisit(pl.patientId), left: pl.items.filter((i) => i.status === 'planned') }));
}
function noShowList() {
  const t = todayISO();
  return DB.appointments.filter((a) => ['no_show', 'cancelled'].includes(a.status) && a.date >= addDays(t, -60) && a.date <= t && !a.followedUp && scopeOk(a.doctorId)
    && !DB.appointments.some((b) => b.patientId === a.patientId && b.id !== a.id && (b.date > a.date || (b.date === a.date && b.start > a.start)) && !['cancelled', 'no_show'].includes(b.status)))
    .sort((a, b) => b.date.localeCompare(a.date));
}
const waitingList = () => DB.waitlist.filter((w) => w.status === 'waiting' && (!w.doctorId || scopeOk(w.doctorId)) && patient(w.patientId));

function followupCounts() {
  const c = {};
  if (on('reminders')) c.reminders = reminderList().filter((a) => !a.remindedAt).length;
  if (on('recall')) c.recall = recallList().filter((r) => r.overdue).length;
  if (on('installments') && can('money')) c.installments = installmentRows().filter((r) => r.state === 'overdue').length;
  if (on('waitlist')) c.waitlist = waitingList().length;
  if (on('followups')) { c.unfinished = unfinishedList().length; c.noshow = noShowList().length; }
  return c;
}
const fuTabsAllowed = () => Object.entries(FU_TABS).filter(([k, t]) => on(t.feature) && (k !== 'installments' || can('money')));

/* ---------- الشاشة ---------- */
function viewFollowup() {
  const tabs = fuTabsAllowed();
  if (!tabs.length) { setPage('المتابعة', '<div class="card empty">كل ميزات المتابعة مقفولة من الإعدادات</div>'); return; }
  if (!tabs.some(([k]) => k === state.fuTab)) state.fuTab = tabs[0][0];
  const c = followupCounts();
  setPage('المتابعة', `
    <div class="tabs">${tabs.map(([k, t]) => `<button class="${k === state.fuTab ? 'active' : ''}" onclick="go('#/followup/${k}')">${t.label}${c[k] ? ` <span class="badge ${k === 'installments' || k === 'recall' ? 'bad' : ''}">${c[k]}</span>` : ''}</button>`).join('')}</div>
    <div id="fuTab"></div>`);
  ({ reminders: fuReminders, recall: fuRecall, installments: fuInstallments, waitlist: fuWaitlist, unfinished: fuUnfinished, noshow: fuNoShow })[state.fuTab]($('#fuTab'));
}
const autoNote = (what) => `<p class="small muted" style="margin:10px 0 0">دلوقتي كل رسالة بتتبعت بضغطة. عشان ${what} يتبعت لوحده من غير ما حد يدوس، محتاجين ننقل السيستم على Supabase ونربطه بـ WhatsApp Cloud API.</p>`;

function fuReminders(el) {
  const list = reminderList();
  const sent = list.filter((a) => a.remindedAt).length;
  el.innerHTML = `<div class="card"><div class="card-head"><h3>مواعيد بكرة — ${fmtDate(addDays(todayISO(), 1))}</h3><span class="badge ${sent === list.length ? 'good' : 'warn'}">اتبعت ${sent} من ${list.length}</span></div>
    ${list.map((a) => { const p = patient(a.patientId); return `<div class="list-item">
      <b style="width:52px">${a.start}</b>
      <div style="flex:1;min-width:0"><a href="#/patient/${p.id}" class="bold">${esc(p.name)}</a><div class="small muted">${esc(proc(a.procId)?.name || '')} · ${esc(doctor(a.doctorId).name)} · ${esc(p.phone)}</div></div>
      ${a.remindedAt ? badge('اتبعت ✓', 'good') : ''}
      ${a.status === 'confirmed' ? badge('متأكد', '') : ''}
      <a class="btn sm ${a.remindedAt ? '' : 'green'}" target="_blank" href="${waLink(p.phone, reminderMsg(a))}" onclick="markReminded('${a.id}')">${a.remindedAt ? 'ابعت تاني' : 'ابعت التذكير'}</a>
      ${a.status !== 'confirmed' ? `<button class="btn sm" onclick="setApptStatus('${a.id}','confirmed')">أكّد</button>` : ''}
    </div>`; }).join('') || '<div class="empty">مفيش مواعيد بكرة</div>'}
    ${autoNote('التذكير')}
  </div>`;
}
function markReminded(id) {
  const a = byId(DB.appointments, id); a.remindedAt = new Date().toISOString();
  DB.messages.push({ id: uid(), patientId: a.patientId, type: 'reminder', apptId: a.id, at: a.remindedAt, status: 'sent' });
  logA('تذكير موعد', `${a.date} ${a.start}`, a.patientId);
  setTimeout(rerender, 300);
}

function fuRecall(el) {
  const list = recallList();
  el.innerHTML = `<div class="card"><div class="card-head"><h3>مرضى محتاجين كشف دوري</h3><span class="small muted">عدّى ${DB.settings.recall.months} شهور على آخر زيارة، ومفيش ليهم ميعاد جاي</span></div>
    ${list.map(({ p, last, due, overdue }) => `<div class="list-item">
      <div style="flex:1;min-width:0"><a href="#/patient/${p.id}" class="bold">${esc(p.name)}</a>
        <div class="small muted">آخر زيارة ${fmtShort(last)} · ${overdue ? `<span style="color:var(--bad)">كان المفروض يرجع ${fmtShort(due)}</span>` : `يرجع ${fmtShort(due)}`}${p.recallSentAt ? ` · اتبعتله ${fmtShort(p.recallSentAt.slice(0, 10))}` : ''}</div></div>
      <a class="btn sm green" target="_blank" href="${waLink(p.phone, recallMsg(p, last))}" onclick="markRecall('${p.id}')">واتساب</a>
      <button class="btn sm" onclick="openBooking({patientId:'${p.id}'})">احجز</button>
      <button class="btn sm ghost" onclick="snoozeRecall('${p.id}')" title="أجّل شهر">أجّل</button>
    </div>`).join('') || '<div class="empty">مفيش حد محتاج ريكول دلوقتي ✓</div>'}
    ${autoNote('الريكول')}
  </div>`;
}
function markRecall(pid) {
  const p = patient(pid); p.recallSentAt = new Date().toISOString(); p.recallSnooze = addDays(todayISO(), 14);
  DB.messages.push({ id: uid(), patientId: pid, type: 'recall', at: p.recallSentAt, status: 'sent' });
  logA('رسالة ريكول', '', pid);
  setTimeout(rerender, 300);
}
function snoozeRecall(pid) { patient(pid).recallSnooze = addMonths(todayISO(), 1); logA('تأجيل ريكول', 'شهر', pid); rerender(); toast('اتأجل شهر'); }

/* ---------- قائمة الانتظار ---------- */
function fuWaitlist(el) {
  const list = waitingList();
  el.innerHTML = `<div class="card"><div class="card-head"><h3>قائمة الانتظار</h3><button class="btn primary sm" onclick="openWaitForm()">+ ضيف مريض</button></div>
    ${list.map((w) => { const p = patient(w.patientId); return `<div class="list-item">
      <div style="flex:1;min-width:0"><a href="#/patient/${p.id}" class="bold">${esc(p.name)}</a>
        <div class="small muted">${esc(proc(w.procId)?.name || 'أي إجراء')} · ${w.doctorId ? esc(doctor(w.doctorId)?.name || '') : 'أي دكتور'} · ${esc(w.pref)} · من ${fmtShort(w.addedAt)}</div>
        ${w.note ? `<div class="small">${esc(w.note)}</div>` : ''}</div>
      <a class="btn sm green" target="_blank" href="${waLink(p.phone, `أهلاً ${p.name}، معاك ${DB.clinic.name}. فضي ميعاد ممكن يناسبك، تحب نحجزهولك؟`)}">واتساب</a>
      <button class="btn sm primary" onclick="bookFromWait('${w.id}')">احجز</button>
      <button class="btn sm ghost" onclick="removeWait('${w.id}')">شيل</button>
    </div>`; }).join('') || '<div class="empty">مفيش حد في قائمة الانتظار</div>'}
    <p class="small muted" style="margin:10px 0 0">لما ميعاد يتلغي، السيستم بينبّهك لو فيه حد هنا ممكن ياخده.</p>
  </div>`;
}
function openWaitForm(pid) {
  openModal({
    title: 'إضافة لقائمة الانتظار',
    body: `<div class="form-grid">
      <div class="field full"><label>المريض</label><select id="w_pt">${patientOptions(pid)}</select></div>
      <div class="field"><label>الإجراء</label><select id="w_proc">${procOptions('p1')}</select></div>
      <div class="field"><label>الدكتور</label><select id="w_doc"><option value="">أي دكتور</option>${doctorOptions(partnerId())}</select></div>
      <div class="field"><label>الوقت المناسب</label><select id="w_pref">${['أي وقت', 'صباحي', 'مسائي'].map((x) => `<option>${x}</option>`).join('')}</select></div>
      <div class="field"><label>ملاحظة</label><input id="w_note"></div>
    </div>`,
    foot: `<button class="btn" onclick="closeModal()">إلغاء</button><button class="btn primary" onclick="saveWait()">إضافة</button>`,
  });
}
function saveWait() {
  const w = { id: uid(), patientId: val('w_pt'), doctorId: val('w_doc') || null, procId: val('w_proc'), pref: val('w_pref'), note: val('w_note'), addedAt: todayISO(), status: 'waiting' };
  if (!w.patientId) { toast('اختار المريض'); return; }
  DB.waitlist.push(w); logA('إضافة لقائمة الانتظار', proc(w.procId)?.name || '', w.patientId);
  closeModal(); rerender(); toast('اتضاف لقائمة الانتظار ✓');
}
function bookFromWait(id) {
  const w = byId(DB.waitlist, id);
  window._fromWait = id;
  openBooking({ patientId: w.patientId, doctorId: w.doctorId, procId: w.procId });
}
function removeWait(id) { const w = byId(DB.waitlist, id); w.status = 'removed'; logA('شيل من قائمة الانتظار', '', w.patientId); rerender(); }
/* بتتنده لما موعد يتلغي أو المريض ما يجيش */
function waitlistMatches(a) {
  if (!on('waitlist')) return [];
  return waitingList().filter((w) => (!w.doctorId || w.doctorId === a.doctorId) && w.patientId !== a.patientId);
}

/* ---------- علاج ما خلصش ---------- */
function fuUnfinished(el) {
  const list = unfinishedList();
  el.innerHTML = `<div class="card"><div class="card-head"><h3>مرضى بدأوا علاج وما رجعوش</h3><span class="small muted">خطة متوافق عليها، لسه فيها بنود، ومفيش ميعاد جاي</span></div>
    ${list.map(({ pl, p, last, left }) => `<div class="list-item">
      <div style="flex:1;min-width:0"><a href="#/patient/${p.id}/plans" class="bold">${esc(p.name)}</a>
        <div class="small muted">فاضل ${left.length} بند (${esc(left.map((i) => proc(i.procId)?.name).slice(0, 3).join('، '))}) · ${money(left.reduce((s, i) => s + Number(i.price), 0))} · آخر زيارة ${last ? fmtShort(last) : '—'}</div></div>
      <a class="btn sm green" target="_blank" href="${waLink(p.phone, `أهلاً ${p.name}، بنطمن عليك من ${DB.clinic.name}. فاضل خطوات بسيطة في خطة علاجك، تحب نحجزلك ميعاد نكمّل؟`)}" onclick="logA('متابعة علاج ما خلصش','واتساب','${p.id}');saveDB()">واتساب</a>
      <button class="btn sm primary" onclick="openBooking({patientId:'${p.id}',doctorId:'${pl.doctorId}',procId:'${left[0].procId}'})">احجز</button>
      <button class="btn sm ghost" onclick="snoozePlanFu('${pl.id}')" title="أجّل أسبوعين">أجّل</button>
    </div>`).join('') || '<div class="empty">كل اللي بدأوا علاج ليهم مواعيد ✓</div>'}
  </div>`;
}
function snoozePlanFu(id) { const pl = byId(DB.plans, id); pl.fuSnooze = addDays(todayISO(), 14); logA('تأجيل متابعة', 'أسبوعين', pl.patientId); rerender(); }

/* ---------- ما جوش / لغوا ---------- */
function fuNoShow(el) {
  const list = noShowList();
  el.innerHTML = `<div class="card"><div class="card-head"><h3>مرضى ما جوش أو لغوا وما حجزوش تاني</h3><span class="small muted">آخر 60 يوم</span></div>
    ${list.map((a) => { const p = patient(a.patientId); return `<div class="list-item">
      ${badge(APPT_STATUS[a.status].label, 'bad')}
      <div style="flex:1;min-width:0"><a href="#/patient/${p.id}" class="bold">${esc(p.name)}</a><div class="small muted">${fmtShort(a.date)} ${a.start} · ${esc(proc(a.procId)?.name || '')} · ${esc(doctor(a.doctorId).name)}</div></div>
      <a class="btn sm green" target="_blank" href="${waLink(p.phone, `أهلاً ${p.name}، افتقدناك في ميعادك يوم ${fmtDate(a.date)} في ${DB.clinic.name}. تحب نحجزلك ميعاد تاني يناسبك؟`)}">واتساب</a>
      <button class="btn sm primary" onclick="openBooking({patientId:'${p.id}',doctorId:'${a.doctorId}',procId:'${a.procId}'})">احجز تاني</button>
      <button class="btn sm ghost" onclick="markFollowed('${a.id}')">اتواصلنا</button>
    </div>`; }).join('') || '<div class="empty">مفيش ✓</div>'}
  </div>`;
}
function markFollowed(id) { const a = byId(DB.appointments, id); a.followedUp = todayISO(); logA('متابعة مريض ما جاش', `${a.date}`, a.patientId); rerender(); }
