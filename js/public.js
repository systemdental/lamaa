/* ===== صفحات المريض: الحجز أونلاين، وخطة العلاج بالتوقيع من الموبايل =====
   الصفحتين دول بيفتحوا من غير تسجيل دخول.
   مهم: في النسخة دي البيانات على المتصفح، فالحجز اللي المريض يعمله من موبايله مش هيوصل للعيادة.
   هما هنا عشان تجرّب الشكل وتعرضه. عشان يشتغلوا بجد محتاجين Supabase (قاعدة بيانات أونلاين). */

const bookingLink = () => `${location.origin}${location.pathname}#/book`;
const planLink = (pl) => `${location.origin}${location.pathname}#/plan/${pl.id}/${pl.shareToken}`;

function renderPublic(html) {
  document.body.classList.add('public');
  let root = document.getElementById('publicRoot');
  if (!root) { root = document.createElement('div'); root.id = 'publicRoot'; document.body.appendChild(root); }
  root.innerHTML = `<div class="pub-wrap"><div class="pub-head"><div class="brand-logo login-logo">ل</div><div><b>${esc(DB.clinic.name)}</b><div class="small muted">${esc(DB.clinic.address)} · ${esc(DB.clinic.phone)}</div></div></div>${html}
    <div class="small muted" style="text-align:center;margin-top:24px">بيشتغل بـ ${esc(APP.name)}</div></div>`;
  window.scrollTo(0, 0);
}
function leavePublic() { document.body.classList.remove('public'); document.getElementById('publicRoot')?.remove(); }

/* ---------- المواعيد الفاضية ---------- */
function findClash(a) {
  const s = timeToMin(a.start), e = s + a.dur;
  return DB.appointments.find((x) => x.id !== a.id && x.doctorId === a.doctorId && x.date === a.date && !['cancelled', 'no_show'].includes(x.status)
    && s < timeToMin(x.start) + x.dur && timeToMin(x.start) < e);
}
function bookableDoctors() { const ids = DB.settings.booking.doctors; return DB.doctors.filter((d) => !ids || ids.includes(d.id)); }
function freeSlots(date, procId, doctorId) {
  const b = DB.settings.booking, dur = proc(procId)?.dur || b.slot;
  const [y, m, d] = date.split('-').map(Number);
  if (!b.days.includes(new Date(y, m - 1, d).getDay())) return [];
  const earliest = Date.now() + b.minHours * 3600000;
  const docs = doctorId ? bookableDoctors().filter((x) => x.id === doctorId) : bookableDoctors();
  const out = [];
  for (let t = timeToMin(b.from); t + dur <= timeToMin(b.to); t += Number(b.slot) || 30) {
    if (new Date(y, m - 1, d, Math.floor(t / 60), t % 60).getTime() < earliest) continue;
    const doc = docs.find((dc) => !findClash({ id: null, doctorId: dc.id, date, start: minToTime(t), dur }));
    if (doc) out.push({ start: minToTime(t), doctorId: doc.id });
  }
  return out;
}

/* ---------- صفحة الحجز ---------- */
const pubBook = { procId: null, doctorId: '', date: null, slot: null };
function viewPublicBook() {
  if (!on('booking')) { renderPublic('<div class="card empty">الحجز أونلاين مش متاح دلوقتي. كلّمنا على ' + esc(DB.clinic.phone) + '</div>'); return; }
  const b = DB.settings.booking, s = pubBook;
  const procs = b.procs.map(proc).filter(Boolean);
  if (!s.procId || !procs.some((p) => p.id === s.procId)) s.procId = procs[0]?.id;
  const days = [];
  for (let i = 0; i <= b.aheadDays; i++) { const d = addDays(todayISO(), i); if (freeSlots(d, s.procId, s.doctorId).length) days.push(d); }
  if (!days.includes(s.date)) { s.date = days[0] || null; s.slot = null; }
  const slots = s.date ? freeSlots(s.date, s.procId, s.doctorId) : [];
  renderPublic(`
    <h2 style="margin:0 0 4px">احجز ميعادك</h2><p class="muted" style="margin-top:0">اختار الخدمة واليوم والساعة اللي تناسبك</p>
    <div class="card pub-step"><div class="step-no">1</div><div style="flex:1"><b>عايز تعمل إيه؟</b>
      <div class="chips">${procs.map((p) => `<button class="chip ${p.id === s.procId ? 'sel' : ''}" onclick="pubBook.procId='${p.id}';pubBook.slot=null;viewPublicBook()">${esc(p.name)}</button>`).join('')}</div>
      ${bookableDoctors().length > 1 ? `<div class="small muted" style="margin-top:10px">الدكتور</div><div class="chips"><button class="chip ${!s.doctorId ? 'sel' : ''}" onclick="pubBook.doctorId='';pubBook.slot=null;viewPublicBook()">أي دكتور</button>${bookableDoctors().map((d) => `<button class="chip ${d.id === s.doctorId ? 'sel' : ''}" onclick="pubBook.doctorId='${d.id}';pubBook.slot=null;viewPublicBook()">${esc(d.name)}</button>`).join('')}</div>` : ''}
    </div></div>
    <div class="card pub-step"><div class="step-no">2</div><div style="flex:1;min-width:0"><b>اليوم</b>
      ${days.length ? `<div class="chips scroll">${days.map((d) => { const [y, m, dd] = d.split('-').map(Number); const dt = new Date(y, m - 1, dd); return `<button class="chip day ${d === s.date ? 'sel' : ''}" onclick="pubBook.date='${d}';pubBook.slot=null;viewPublicBook()"><span class="small">${d === todayISO() ? 'النهارده' : d === addDays(todayISO(), 1) ? 'بكرة' : AR_DAYS[dt.getDay()]}</span><b>${dd} ${AR_MONTHS[m - 1]}</b></button>`; }).join('')}</div>` : '<div class="muted">مفيش مواعيد فاضية في الأيام الجاية. كلّمنا على ' + esc(DB.clinic.phone) + '</div>'}
      ${s.date ? `<div style="margin-top:12px"><b>الساعة</b></div><div class="chips">${slots.map((x) => `<button class="chip ${s.slot?.start === x.start ? 'sel' : ''}" onclick='pubBook.slot=${JSON.stringify(x)};viewPublicBook()'>${x.start}</button>`).join('')}</div>` : ''}
    </div></div>
    ${s.slot ? `<div class="card pub-step"><div class="step-no">3</div><div style="flex:1"><b>بياناتك</b>
      <div class="form-grid" style="margin-top:8px">
        <div class="field full"><label>الاسم</label><input id="pb_name" autocomplete="name"></div>
        <div class="field full"><label>رقم الموبايل (واتساب)</label><input id="pb_phone" inputmode="tel" placeholder="01xxxxxxxxx" autocomplete="tel"></div>
      </div>
      <div class="pub-summary">${esc(proc(s.procId).name)} · ${fmtDate(s.date)} · الساعة ${s.slot.start} · ${esc(doctor(s.slot.doctorId).name)}</div>
      <div id="pb_err" class="alert-strip" style="display:none;margin-top:10px"></div>
      <button class="btn primary" style="width:100%;padding:12px;margin-top:12px" onclick="submitPublicBooking()">${b.needsConfirm ? 'ابعت طلب الحجز' : 'احجز'}</button>
    </div></div>` : ''}`);
}
function submitPublicBooking() {
  const err = (m) => { const e = $('#pb_err'); e.textContent = m; e.style.display = 'block'; };
  const name = val('pb_name'); let phone = val('pb_phone').replace(/\D/g, '');
  if (name.length < 3) return err('اكتب اسمك');
  if (!/^01\d{9}$/.test(phone)) return err('رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 01');
  const s = pubBook, b = DB.settings.booking;
  let p = DB.patients.find((x) => x.phone === phone);
  if (!p) { p = { id: uid(), code: `P-${String(nextPNo()).padStart(5, '0')}`, name, phone, gender: '', birth: '', source: 'حجز أونلاين', conditions: [], notes: '', createdAt: todayISO() }; DB.patients.push(p); }
  const a = { id: uid(), patientId: p.id, doctorId: s.slot.doctorId, date: s.date, start: s.slot.start, dur: proc(s.procId).dur, procId: s.procId, status: b.needsConfirm ? 'requested' : 'booked', note: 'حجز أونلاين', online: true };
  if (findClash(a)) { toast('الميعاد ده لسه اتحجز، اختار غيره'); s.slot = null; viewPublicBook(); return; }
  DB.appointments.push(a);
  logA('حجز أونلاين', `${a.date} ${a.start} — ${proc(a.procId).name}`, p.id, `${name} (أونلاين)`);
  saveDB();
  const done = { ...s }; s.slot = null;
  renderPublic(`<div class="card" style="text-align:center;padding:32px 20px">
    <div style="font-size:44px">✓</div><h2 style="margin:6px 0">${b.needsConfirm ? 'طلبك وصل' : 'اتحجزلك'}</h2>
    <p>${esc(proc(done.procId).name)}<br><b>${fmtDate(done.date)} الساعة ${a.start}</b><br>${esc(doctor(a.doctorId).name)}</p>
    <p class="muted">${b.needsConfirm ? 'هنكلّمك على واتساب نأكّد معاك الميعاد.' : 'هنفكّرك على واتساب قبل الميعاد بيوم.'}</p>
    <button class="btn" onclick="viewPublicBook()">حجز تاني</button></div>`);
}

/* ---------- صفحة خطة العلاج للمريض ---------- */
function viewPublicPlan(id, token) {
  const pl = byId(DB.plans, id);
  if (!on('planLink') || !pl || !pl.shareToken || pl.shareToken !== token) { renderPublic('<div class="card empty">اللينك ده مش شغال. كلّم العيادة.</div>'); return; }
  const p = patient(pl.patientId), total = planTotal(pl);
  const items = pl.items.filter((i) => i.status === 'planned');
  const signed = !['draft', 'presented'].includes(pl.status);
  window._inst = window._inst || 1;
  renderPublic(`
    <h2 style="margin:0">خطة العلاج المقترحة</h2>
    <p class="muted" style="margin-top:4px">${esc(p.name)} · ${esc(doctor(pl.doctorId).name)} · ${fmtDate(pl.createdAt)}</p>
    <div class="card">
      ${items.map((it, i) => `<div class="list-item"><span class="muted">${i + 1}</span><div style="flex:1"><b>${esc(proc(it.procId).name)}</b>${it.tooth ? `<div class="small muted">سنة ${toothLabel(it.tooth)}</div>` : ''}</div><span class="num">${money(it.price)}</span></div>`).join('')}
      ${pl.discount ? `<div class="list-item"><span style="flex:1">خصم</span><span class="num">− ${money(pl.discount)}</span></div>` : ''}
      <div class="row" style="margin-top:10px"><span class="muted">الإجمالي</span><div class="spacer"></div><span class="present-total">${money(total)}</span></div>
    </div>
    ${signed ? `<div class="card" style="text-align:center"><div style="font-size:36px">✓</div><b>وافقت على الخطة ${pl.acceptedAt ? 'يوم ' + fmtDate(pl.acceptedAt) : ''}</b>
        ${pl.signature ? `<div><img src="${pl.signature}" style="max-width:240px;margin-top:8px;background:#fff;border-radius:8px"></div>` : ''}
        ${pl.schedule ? `<div style="margin-top:12px;text-align:start">${pl.schedule.map((i) => `<div class="list-item"><span style="flex:1">${i.down ? 'المقدّم' : 'قسط ' + i.n} · ${fmtDate(i.due)}</span><b class="num">${money(i.amount)}</b>${i.paid >= i.amount ? badge('اتدفع', 'good') : ''}</div>`).join('')}</div>` : ''}
      </div>`
    : `<div class="card"><b>طريقة الدفع</b>
        <div class="install-opts" style="margin-top:8px;grid-template-columns:repeat(2,1fr)">${[1, 3, 6, 12].map((n) => `<div class="install-opt ${n === window._inst ? 'sel' : ''}" data-n="${n}" onclick="pickInst(${n})"><b>${n === 1 ? 'دفعة واحدة' : `${n} شهور`}</b><div class="muted">${n === 1 ? money(total) : money(Math.ceil(total / n)) + ' / شهر'}</div></div>`).join('')}</div>
      </div>
      <div class="card"><b>وقّع هنا بصباعك بالموافقة</b>
        <canvas id="sig" class="sig-pad" style="margin-top:8px"></canvas>
        <div class="row"><button class="btn sm ghost" onclick="clearSig()">مسح التوقيع</button></div>
        <button class="btn primary" style="width:100%;padding:12px;margin-top:10px" onclick="publicAccept('${pl.id}')">✓ موافق على الخطة</button>
        <p class="small muted">لو عندك أي سؤال قبل ما توافق، كلّمنا على ${esc(DB.clinic.phone)}.</p>
      </div>`}`);
  if (!signed) initSig();
}
function publicAccept(id) {
  if (!window._sigDirty) { toast('وقّع الأول'); return; }
  const pl = byId(DB.plans, id), by = `${patient(pl.patientId).name} (من موبايله)`;
  const sig = $('#sig').toDataURL('image/png');
  finalizeAcceptance(pl, window._inst, 0, sig, by);
  saveDB();
  viewPublicPlan(pl.id, pl.shareToken);
}
function sharePlan(plId) {
  const pl = byId(DB.plans, plId), p = patient(pl.patientId);
  if (!pl.items.length) { toast('ضيف بنود للخطة الأول'); return; }
  if (!pl.shareToken) pl.shareToken = uid() + uid();
  if (pl.status === 'draft') pl.status = 'presented';
  logA('إرسال الخطة للمريض', money(planTotal(pl)), p.id);
  saveDB();
  const link = planLink(pl);
  openModal({
    title: 'ابعت الخطة للمريض',
    body: `<p>المريض هيفتح اللينك من موبايله، يشوف الخطة والأسعار، يختار طريقة الدفع، ويوقّع.</p>
      <div class="field"><label>اللينك</label><input value="${esc(link)}" readonly onclick="this.select()"></div>
      <div class="alert-strip" style="margin-top:12px;background:var(--warn-bg);color:var(--warn-fg);border-color:transparent">في النسخة دي البيانات على المتصفح بس، فالمريض لو فتح اللينك من موبايله مش هيلاقي الخطة. تقدر تجرّبه من هنا بزرار «جرّب اللينك». بعد النقل على Supabase هيشتغل من أي موبايل.</div>`,
    foot: `<button class="btn" onclick="closeModal();go('#/plan/${pl.id}/${pl.shareToken}')">جرّب اللينك</button><div class="spacer"></div>
      <a class="btn green" target="_blank" href="${waLink(p.phone, `أهلاً ${p.name}، دي خطة العلاج اللي اتفقنا عليها في ${DB.clinic.name}. تقدر تراجعها وتوقّع عليها من هنا:\n${link}`)}">ابعت على واتساب</a>`,
  });
}

/* =========================================================
   الإعدادات ← الحجز أونلاين والرسايل
   ========================================================= */
function settingsBooking(el) {
  const b = DB.settings.booking, ids = b.doctors || DB.doctors.map((d) => d.id);
  el.innerHTML = `<div class="grid g2">
    <div class="card"><div class="card-head"><h3>الحجز أونلاين</h3>${on('booking') ? `<button class="btn sm" onclick="go('#/book')">افتح صفحة الحجز</button>` : badge('مقفول', 'gray')}</div>
      <div class="form-grid">
        <div class="field full"><label>أيام الشغل</label><div class="chips">${AR_DAYS.map((d, i) => `<label class="chip ${b.days.includes(i) ? 'sel' : ''}"><input type="checkbox" style="display:none" ${b.days.includes(i) ? 'checked' : ''} onchange="toggleBookDay(${i})">${d}</label>`).join('')}</div></div>
        <div class="field"><label>من الساعة</label><input type="time" value="${b.from}" onchange="setBook('from',this.value)"></div>
        <div class="field"><label>لحد الساعة</label><input type="time" value="${b.to}" onchange="setBook('to',this.value)"></div>
        <div class="field"><label>كل كام دقيقة ميعاد</label><input type="number" step="15" min="15" value="${b.slot}" onchange="setBook('slot',Number(this.value))"></div>
        <div class="field"><label>أقل وقت قبل الميعاد (ساعات)</label><input type="number" min="0" value="${b.minHours}" onchange="setBook('minHours',Number(this.value))"></div>
        <div class="field"><label>يحجز لحد كام يوم قدام</label><input type="number" min="1" max="60" value="${b.aheadDays}" onchange="setBook('aheadDays',Number(this.value))"></div>
        <div class="field"><label>الحجز محتاج تأكيد الاستقبال؟</label><select onchange="setBook('needsConfirm',this.value==='1')"><option value="1" ${b.needsConfirm ? 'selected' : ''}>أيوه، يوصل كطلب</option><option value="0" ${!b.needsConfirm ? 'selected' : ''}>لأ، يتحجز على طول</option></select></div>
        <div class="field full"><label>الخدمات اللي تتحجز أونلاين</label><div class="chips">${DB.procedures.map((p) => `<label class="chip ${b.procs.includes(p.id) ? 'sel' : ''}"><input type="checkbox" style="display:none" onchange="toggleBookProc('${p.id}')">${esc(p.name)}</label>`).join('')}</div></div>
        <div class="field full"><label>الدكاترة</label><div class="chips">${DB.doctors.map((d) => `<label class="chip ${ids.includes(d.id) ? 'sel' : ''}"><input type="checkbox" style="display:none" onchange="toggleBookDoc('${d.id}')">${esc(d.name)}</label>`).join('')}</div></div>
      </div>
      <p class="small muted">الصفحة بتعرض المواعيد الفاضية فعلاً من الأجندة، وأي حجز بيظهر في الأجندة على طول.</p>
    </div>
    <div class="stack">
      <div class="card"><h3>رسالة تذكير الموعد</h3>
        <textarea rows="4" style="width:100%" onchange="DB.settings.reminder.template=this.value;saveDB();toast('اتحفظ ✓')">${esc(DB.settings.reminder.template)}</textarea>
        <div class="small muted">تقدر تستخدم: {الاسم} {العيادة} {اليوم} {الساعة} {الدكتور}</div></div>
      <div class="card"><h3>الريكول</h3>
        <div class="field" style="margin-bottom:8px"><label>يرجع بعد كام شهر من آخر زيارة</label><input type="number" min="1" max="24" value="${DB.settings.recall.months}" onchange="DB.settings.recall.months=Number(this.value)||6;saveDB();toast('اتحفظ ✓')"></div>
        <textarea rows="4" style="width:100%" onchange="DB.settings.recall.template=this.value;saveDB();toast('اتحفظ ✓')">${esc(DB.settings.recall.template)}</textarea>
        <div class="small muted">تقدر تستخدم: {الاسم} {العيادة} {المدة} {آخر زيارة}</div></div>
      <div class="card"><h3>رسالة تذكير القسط</h3>
        <textarea rows="3" style="width:100%" onchange="DB.settings.installments.template=this.value;saveDB();toast('اتحفظ ✓')">${esc(DB.settings.installments.template)}</textarea>
        <div class="small muted">تقدر تستخدم: {الاسم} {رقم} {المبلغ} {التاريخ} {العيادة}</div></div>
    </div></div>`;
}
function setBook(k, v) { DB.settings.booking[k] = v; logA('إعدادات الحجز أونلاين', k); saveDB(); toast('اتحفظ ✓'); }
function toggleBookDay(i) { const d = DB.settings.booking.days; const k = d.indexOf(i); if (k >= 0) d.splice(k, 1); else d.push(i); saveDB(); rerender(); }
function toggleBookProc(id) { const d = DB.settings.booking.procs; const k = d.indexOf(id); if (k >= 0) d.splice(k, 1); else d.push(id); saveDB(); rerender(); }
function toggleBookDoc(id) {
  const b = DB.settings.booking; const d = b.doctors || DB.doctors.map((x) => x.id);
  const k = d.indexOf(id); if (k >= 0) { if (d.length === 1) { toast('لازم دكتور واحد على الأقل'); return; } d.splice(k, 1); } else d.push(id);
  b.doctors = d.length === DB.doctors.length ? null : d; saveDB(); rerender();
}
