/* ===== لمعة — واجهة النسخة المبدئية ===== */

const state = {
  role: localStorage.getItem('lamaa_role') || 'owner', // owner | reception | partner:<doctorId>
  agendaDate: todayISO(),
  patientTab: 'overview',
  billingTab: 'invoices',
  reportDate: todayISO(),
  reportScope: 'all',
  doctorsMonth: todayISO().slice(0, 7),
};

/* ---------- الصلاحيات ---------- */
/* الصلاحيات نفسها في js/auth.js: لو تسجيل الدخول شغال بتيجي من حساب الموظف،
   ولو مقفول بتيجي من «داخل بصفة» تحت في القائمة (للعرض). */
const partnerId = () => currentDoctorScope();
const can = (f) => currentPerms().includes(f);

/* أيقونات مرسومة بخط واحد (SVG) بدل الإيموجي، عشان تطلع بنفس الشكل على كل الأجهزة وتاخد لون النص */
const svgIcon = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONS = {
  dashboard: svgIcon('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>'),
  agenda: svgIcon('<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M16 3v4M8 3v4M3 10h18M8 14h2M14 14h2M8 17.5h2"/>'),
  patients: svgIcon('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2c2.1.7 3.5 2.8 3.5 5.8"/>'),
  billing: svgIcon('<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/>'),
  labs: svgIcon('<path d="M9 3h6M10 3v6.2L4.6 18.4A1.8 1.8 0 0 0 6.2 21h11.6a1.8 1.8 0 0 0 1.6-2.6L14 9.2V3"/><path d="M7.2 15h9.6"/>'),
  doctors: svgIcon('<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>'),
  report: svgIcon('<path d="M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>'),
  settings: svgIcon('<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>'),
  followup: svgIcon('<path d="M4 5h16v11H8l-4 4z"/><path d="M8 9h8M8 12.5h5"/>'),
  reports: svgIcon('<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>'),
  more: svgIcon('<path d="M4 6h16M4 12h16M4 18h16"/>'),
  moon: svgIcon('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'),
  sun: svgIcon('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>'),
};
const NAV = [
  { key: 'dashboard', label: 'مواعيد اليوم' },
  { key: 'agenda', label: 'الأجندة' },
  { key: 'patients', label: 'المرضى' },
  { key: 'billing', label: 'الحسابات' },
  { key: 'followup', label: 'المتابعة', features: ['reminders', 'recall', 'installments', 'waitlist', 'followups'] },
  { key: 'labs', label: 'المعامل' },
  { key: 'doctors', label: 'نسب الدكاترة' },
  { key: 'report', label: 'التقرير اليومي' },
  { key: 'reports', label: 'التقارير', features: ['reports'] },
  { key: 'settings', label: 'الإعدادات' },
];

/* ---------- أدوات الواجهة ---------- */
const $ = (s) => document.querySelector(s);
function toast(msg) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}
function openModal({ title, body, foot = '', wide = false, onMount }) {
  const root = $('#modalRoot');
  root.innerHTML = `
    <div class="modal-bg" onclick="if(event.target===this)closeModal()">
      <div class="modal ${wide ? 'wide' : ''}">
        <div class="modal-head"><h3>${title}</h3><button class="btn ghost" onclick="closeModal()">✕</button></div>
        <div class="modal-body">${body}</div>
        ${foot ? `<div class="modal-foot">${foot}</div>` : ''}
      </div>
    </div>`;
  if (onMount) onMount();
}
function closeModal() { $('#modalRoot').innerHTML = ''; }
const val = (id) => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
const waLink = (phone, text) => {
  const p = String(phone || '').replace(/\D/g, '');
  const intl = p.startsWith('0') ? '2' + p : p;
  return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`;
};
const badge = (text, cls = '') => `<span class="badge ${cls}">${esc(text)}</span>`;
const doctorOptions = (sel) => DB.doctors.map((d) => `<option value="${d.id}" ${d.id === sel ? 'selected' : ''}>${esc(d.name)}</option>`).join('');
const procOptions = (sel) => DB.procedures.map((p) => `<option value="${p.id}" ${p.id === sel ? 'selected' : ''}>${esc(p.name)} — ${money(p.price)}</option>`).join('');
const patientOptions = (sel) => DB.patients.map((p) => `<option value="${p.id}" ${p.id === sel ? 'selected' : ''}>${esc(p.name)} — ${esc(p.phone)}</option>`).join('');
const toothOptions = (sel) => `<option value="">— اختار السنة —</option>` + [1, 2, 3, 4].map((q) =>
  `<optgroup label="${QUADRANT[q]}">${[1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<option value="${q * 10 + i}" ${q * 10 + i === sel ? 'selected' : ''}>${i} ${QUADRANT[q]}</option>`).join('')}</optgroup>`).join('');
const age = (birth) => (birth ? Math.floor((Date.now() - new Date(birth)) / 31557600000) : '');
const initials = (name) => esc(String(name).replace(/^د\.\s*/, '').trim().charAt(0));

/* ---------- Router ---------- */
function go(path) { location.hash = path; }

/* زرار الرجوع: بيرجّع للشاشة أو التبويب اللي قبلها.
   لو مفيش حاجة قبلها جوه السيستم (مثلاً فتحت لينك مباشر) بيرجّع لـ«مواعيد اليوم». */
let navDepth = 0, goingBack = false;
window.addEventListener('hashchange', () => {
  if (goingBack) { navDepth = Math.max(0, navDepth - 1); goingBack = false; } else navDepth++;
});
function goBack() {
  if (document.querySelector('#modalRoot .modal-bg')) { closeModal(); return; }
  if (navDepth > 0) { goingBack = true; history.back(); } else go('#/dashboard');
}

const navOk = (key) => { const n = NAV.find((x) => x.key === key); return can(key) && (!n || !n.features || n.features.some(on)) && (key !== 'followup' || fuTabsAllowed().length); };
function route() {
  const [, page = 'dashboard', id, sub] = location.hash.split('/');
  // صفحات المريض: بتفتح من غير تسجيل دخول
  if (page === 'book') { closeModal(); viewPublicBook(); return; }
  if (page === 'plan') { closeModal(); viewPublicPlan(id, sub); return; }
  leavePublic();
  if (on('login') && !currentUser()) { closeModal(); renderLogin(); return; }
  document.body.classList.remove('locked');
  document.getElementById('loginRoot')?.remove();
  const key = page === 'patient' ? 'patients' : page;
  if (!navOk(key)) { if (location.hash !== '#/dashboard') location.hash = '#/dashboard'; else viewDashboard(); return; }
  if (page === 'patient') state.patientTab = sub || 'overview';
  if (page === 'billing') state.billingTab = id || 'invoices';
  if (page === 'followup' && id) state.fuTab = id;
  if (page === 'settings') state.settingsTab = id || 'clinic';
  $('#backBtn').hidden = page === 'dashboard' && navDepth === 0;
  renderNav(key);
  toggleSidebar(false);
  const views = { dashboard: viewDashboard, agenda: viewAgenda, patients: viewPatients, patient: () => viewPatient(id), billing: viewBilling, labs: viewLabs, doctors: viewDoctors, report: viewReport, settings: viewSettings, followup: viewFollowup, reports: viewReports };
  (views[page] || viewDashboard)();
  window.scrollTo(0, 0);
  if (typeof renderTour === 'function') { if (document.getElementById('tourRoot')) renderTour(); else if (!views[page] || page === 'dashboard') maybeStartTour(); }
}
/* على الموبايل: شريط تحت فيه أهم 4 شاشات حسب الصلاحية + «المزيد» بيفتح القايمة كلها */
const BOTTOM_LABELS = { doctors: 'النسب', report: 'التقرير', followup: 'المتابعة' };

/* أرقام التنبيه على الأيقونات: اللي في الانتظار دلوقتي، وشغل المعمل المتأخر.
   الدكتور الشريك بيشوف أرقام حالاته بس. */
function navCounts() {
  const t = todayISO(), pid = partnerId();
  const waiting = DB.appointments.filter((a) => a.date === t && a.status === 'arrived' && (!pid || a.doctorId === pid)).length;
  const lateLabs = DB.labs.filter((l) => l.status === 'sent' && l.dueAt < t && (!pid || l.doctorId === pid)).length;
  const fc = navOk('followup') ? followupCounts() : {};
  const fu = (fc.reminders || 0) + (fc.installments || 0) + (fc.recall || 0);
  return {
    dashboard: waiting ? { n: waiting, cls: '', title: `${waiting} في الانتظار` } : null,
    labs: lateLabs ? { n: lateLabs, cls: 'bad', title: `${lateLabs} شغل معمل متأخر` } : null,
    followup: fu ? { n: fu, cls: fc.installments ? 'bad' : '', title: 'تذكيرات وأقساط محتاجة متابعة' } : null,
  };
}
function renderNav(active) {
  const allowed = NAV.filter((n) => navOk(n.key));
  const counts = navCounts();
  const cnt = (k) => (counts[k] ? `<span class="count ${counts[k].cls}" title="${counts[k].title}">${counts[k].n}</span>` : '');
  $('#nav').innerHTML = allowed.map((n) =>
    `<a href="#/${n.key}" class="${n.key === active ? 'active' : ''}"><span class="ico">${ICONS[n.key]}</span><span class="lbl">${n.label}</span>${cnt(n.key)}</a>`).join('');
  const main = allowed.filter((n) => n.key !== 'settings').slice(0, 4);
  const inMain = main.some((n) => n.key === active);
  // لو فيه تنبيه على شاشة مش ظاهرة في الشريط، بتظهر نقطة على «المزيد»
  const hiddenAlert = allowed.some((n) => !main.includes(n) && counts[n.key]);
  $('#bottomNav').innerHTML = main.map((n) =>
    `<a href="#/${n.key}" class="${n.key === active ? 'active' : ''}"><span class="ico">${ICONS[n.key]}${cnt(n.key)}</span>${BOTTOM_LABELS[n.key] || n.label}</a>`).join('')
    + `<button class="${inMain ? '' : 'active'}" onclick="toggleSidebar(true)"><span class="ico">${ICONS.more}${hiddenAlert ? '<span class="count dot"></span>' : ''}</span>المزيد</button>`;
}
function toggleSidebar(open) {
  const sb = $('#sidebar');
  sb.classList.toggle('open', open === undefined ? !sb.classList.contains('open') : open);
}

/* ---------- الثيم (فاتح / مظلم) ---------- */
function applyTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  const btn = $('#themeBtn');
  if (btn) { btn.innerHTML = t === 'dark' ? ICONS.sun : ICONS.moon; btn.title = t === 'dark' ? 'الوضع الفاتح' : 'الوضع المظلم'; }
  const meta = $('#themeColor');
  if (meta) meta.content = t === 'dark' ? '#160d2b' : '#6d28d9';
}
function toggleTheme() {
  const t = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('lamaa_theme', t); } catch (e) {}
  applyTheme(t);
}
function setPage(title, html) { $('#pageTitle').textContent = title; $('#view').innerHTML = html; }
function rerender() { saveDB(); route(); }

/* =========================================================
   لوحة النهارده
   ========================================================= */
function viewDashboard() {
  const t = todayISO();
  const pid = partnerId();
  let appts = DB.appointments.filter((a) => a.date === t).sort((a, b) => a.start.localeCompare(b.start));
  if (pid) appts = appts.filter((a) => a.doctorId === pid);
  const done = appts.filter((a) => a.status === 'completed').length;
  const collected = DB.payments.filter((p) => p.date === t).reduce((s, p) => s + Number(p.amount), 0);
  const debts = DB.patients.reduce((s, p) => s + Math.max(0, patientBalance(p.id)), 0);
  const lateLabs = DB.labs.filter((l) => l.status === 'sent' && l.dueAt < t && (!pid || l.doctorId === pid));
  const followPlans = DB.plans.filter((pl) => pl.status === 'presented' && pl.createdAt <= addDays(t, -14) && (!pid || pl.doctorId === pid));
  const tomorrow = DB.appointments.filter((a) => a.date === addDays(t, 1) && !['cancelled'].includes(a.status) && (!pid || a.doctorId === pid));
  const waiting = appts.filter((a) => a.status === 'arrived');
  const requests = DB.appointments.filter((a) => a.status === 'requested' && a.date >= t && (!pid || a.doctorId === pid)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  const lateInst = on('installments') && can('money') ? installmentRows().filter((r) => r.state === 'overdue') : [];

  const kpis = can('money') || !pid ? `
    <div class="card kpi accent clickable" onclick="go('#/agenda')"><div class="label">مواعيد النهارده</div><div class="value">${appts.length}</div><div class="hint">${done} خلصوا · ${waiting.length} في الانتظار</div></div>
    <div class="card kpi clickable" onclick="go('#/report')" title="التقرير اليومي"><div class="label">المحصّل النهارده</div><div class="value">${money(collected)}</div><div class="hint">كل طرق الدفع</div></div>
    <div class="card kpi clickable" onclick="go('#/billing/debts')" title="مين عليه فلوس"><div class="label">إجمالي المديونيات</div><div class="value">${money(debts)}</div><div class="hint">على كل المرضى</div></div>
    <div class="card kpi clickable" onclick="go('#/labs')"><div class="label">شغل معمل متأخر</div><div class="value" style="color:${lateLabs.length ? 'var(--bad)' : 'inherit'}">${lateLabs.length}</div><div class="hint">عدّت ميعاد التسليم</div></div>`
    : `
    <div class="card kpi accent"><div class="label">مواعيدك النهارده</div><div class="value">${appts.length}</div><div class="hint">${done} خلصوا</div></div>
    <div class="card kpi"><div class="label">مواعيدك بكرة</div><div class="value">${tomorrow.length}</div></div>
    <div class="card kpi"><div class="label">خطط محتاجة متابعة</div><div class="value">${followPlans.length}</div></div>
    <div class="card kpi clickable" onclick="go('#/labs')"><div class="label">شغل معمل متأخر</div><div class="value">${lateLabs.length}</div></div>`;

  setPage('مواعيد اليوم', `
    <div class="row" style="margin-bottom:16px">
      <div><div class="bold" style="font-size:18px">صباح الخير 👋</div><div class="muted">${fmtDate(t)}</div></div>
      <div class="spacer"></div>
      <button class="btn primary" data-tour="book" onclick="openBooking({})">+ حجز موعد</button>
      <button class="btn" data-tour="newPatient" onclick="openPatientForm()">+ مريض جديد</button>
    </div>
    ${typeof subBannerHTML === 'function' ? subBannerHTML() : ''}${demoBannerHTML() || backupReminderHTML()}
    <div class="grid g4" data-tour="kpis">${kpis}</div>
    <div class="grid g2" style="margin-top:16px">
      <div class="card" data-tour="today">
        <div class="card-head"><h3>مواعيد النهارده</h3><a href="#/agenda" class="small">فتح الأجندة ←</a></div>
        ${appts.length ? appts.map((a) => {
          const p = patient(a.patientId), d = doctor(a.doctorId), st = APPT_STATUS[a.status];
          return `<div class="list-item">
            <div class="dot" style="background:${d.color}"></div>
            <div class="bold" style="width:52px">${a.start}</div>
            <div style="flex:1;min-width:0">
              <a href="#/patient/${p.id}" class="bold">${esc(p.name)}</a> ${isCritical(p) ? '<span title="حالة طبية مهمة">⚠️</span>' : ''}
              <div class="small muted">${esc(proc(a.procId)?.name || '')} · ${esc(d.name)}</div>
            </div>
            ${badge(st.label, st.cls)}
            ${a.status === 'booked' || a.status === 'confirmed' ? `<button class="btn sm" onclick="setApptStatus('${a.id}','arrived')">وصل</button>` : ''}
            ${a.status === 'arrived' ? `<button class="btn sm" onclick="setApptStatus('${a.id}','in_chair')">دخّل الكرسي</button>` : ''}
            ${a.status === 'in_chair' ? `<button class="btn sm green" onclick="setApptStatus('${a.id}','completed')">خلص</button>` : ''}
            ${['in_chair', 'completed'].includes(a.status) ? `<button class="btn sm" onclick="openQuick('${p.id}')" title="التشخيص والحساب">✎</button>` : ''}
          </div>`;
        }).join('') : '<div class="empty">مفيش مواعيد النهارده</div>'}
      </div>
      <div class="stack">
        <div class="card">
          <h3>محتاج انتباهك</h3>
          ${requests.map((a) => `<div class="list-item"><span class="badge warn">حجز أونلاين</span><div style="flex:1"><a href="#/patient/${a.patientId}">${esc(patient(a.patientId).name)}</a><div class="small muted">${fmtShort(a.date)} ${a.start} · ${esc(proc(a.procId)?.name || '')} · ${esc(doctor(a.doctorId).name)}</div></div><button class="btn sm green" onclick="setApptStatus('${a.id}','confirmed')">أكّد</button><a class="btn sm" target="_blank" href="${waLink(patient(a.patientId).phone, reminderText(a))}">واتساب</a></div>`).join('')}
          ${lateInst.length ? `<div class="list-item"><span class="badge bad">أقساط متأخرة</span><div style="flex:1">${lateInst.length} قسط بإجمالي ${money(lateInst.reduce((s, r) => s + r.left, 0))}<div class="small muted">${esc(lateInst.slice(0, 3).map((r) => r.p.name).join('، '))}</div></div><a class="btn sm" href="#/followup/installments">افتح</a></div>` : ''}
          ${lateLabs.map((l) => `<div class="list-item"><span class="badge bad">معمل متأخر</span><div style="flex:1">${esc(l.work)} — <a href="#/patient/${l.patientId}">${esc(patient(l.patientId).name)}</a><div class="small muted">${esc(l.labName)} · كان المفروض ${fmtShort(l.dueAt)}</div></div></div>`).join('')}
          ${followPlans.map((pl) => `<div class="list-item"><span class="badge warn">خطة مستنية</span><div style="flex:1"><a href="#/patient/${pl.patientId}">${esc(patient(pl.patientId).name)}</a> — ${money(planTotal(pl))}<div class="small muted">اتعرضت من ${fmtShort(pl.createdAt)} وما اتوافقش عليها</div></div><a class="btn sm" target="_blank" href="${waLink(patient(pl.patientId).phone, `أهلاً ${patient(pl.patientId).name}، بنطمن عليك من ${DB.clinic.name}. لو حابب تبدأ خطة العلاج أو عندك أي سؤال احنا موجودين.`)}">واتساب</a></div>`).join('')}
          ${!lateLabs.length && !followPlans.length && !requests.length && !lateInst.length ? '<div class="empty">كله تمام ✓</div>' : ''}
        </div>
        <div class="card">
          <div class="card-head"><h3>مواعيد بكرة</h3><span class="badge">${tomorrow.length}</span></div>
          ${tomorrow.map((a) => `<div class="list-item"><b style="width:52px">${a.start}</b><div style="flex:1">${esc(patient(a.patientId).name)}<div class="small muted">${esc(doctor(a.doctorId).name)}</div></div>${a.remindedAt ? badge('اتبعت ✓', 'good') : ''}<a class="btn sm" target="_blank" href="${waLink(patient(a.patientId).phone, on('reminders') ? reminderMsg(a) : reminderText(a))}" ${on('reminders') ? `onclick="markReminded('${a.id}')"` : ''}>تذكير واتساب</a></div>`).join('') || '<div class="empty">مفيش مواعيد بكرة</div>'}
        </div>
      </div>
    </div>`);
}
const reminderText = (a) => `أهلاً ${patient(a.patientId).name} 👋\nبنفكّرك بميعادك في ${DB.clinic.name} يوم ${fmtDate(a.date)} الساعة ${a.start} مع ${doctor(a.doctorId).name}.\nللتأكيد ابعت 1 — للإلغاء ابعت 2`;

/* =========================================================
   الأجندة
   ========================================================= */
const AG = { start: 10 * 60, end: 23 * 60, step: 30, rowH: 36 };
function viewAgenda() {
  const d = state.agendaDate;
  const pid = partnerId();
  const docs = pid ? DB.doctors.filter((x) => x.id === pid) : DB.doctors;
  const slots = [];
  for (let m = AG.start; m < AG.end; m += AG.step) slots.push(minToTime(m));
  const cols = docs.map((doc) => {
    const appts = DB.appointments.filter((a) => a.date === d && a.doctorId === doc.id);
    return `<div class="agenda-col">
      ${slots.map((s) => `<div class="agenda-slot" onclick="openBooking({doctorId:'${doc.id}',date:'${d}',start:'${s}'})"></div>`).join('')}
      ${appts.map((a) => {
        const top = (timeToMin(a.start) - AG.start) / AG.step * AG.rowH;
        const h = Math.max(a.dur / AG.step * AG.rowH - 3, 22);
        const p = patient(a.patientId);
        return `<div class="appt ${a.status}" style="top:${top}px;height:${h}px;background:${doc.color}1a;border-color:${doc.color}" onclick="openAppt('${a.id}')">
          <div class="t">${a.start} · ${esc(p.name)} ${isCritical(p) ? '⚠️' : ''}</div>
          <div>${esc(proc(a.procId)?.name || '')} · ${APPT_STATUS[a.status].label}</div>
        </div>`;
      }).join('')}
    </div>`;
  }).join('');
  const dayAppts = DB.appointments.filter((a) => a.date === d && (!pid || a.doctorId === pid));
  setPage('الأجندة', `
    <div class="row" style="margin-bottom:14px">
      <button class="btn" onclick="state.agendaDate=addDays(state.agendaDate,-1);route()">→ اليوم اللي فات</button>
      <button class="btn" onclick="state.agendaDate=todayISO();route()">النهارده</button>
      <button class="btn" onclick="state.agendaDate=addDays(state.agendaDate,1);route()">اليوم اللي جاي ←</button>
      <input type="date" class="btn" value="${d}" onchange="state.agendaDate=this.value;route()">
      <div class="bold" style="font-size:16px">${fmtDate(d)}</div>
      <div class="spacer"></div>
      <span class="muted">${dayAppts.length} موعد</span>
      <button class="btn primary" onclick="openBooking({date:'${d}'})">+ حجز موعد</button>
    </div>
    <div class="table-wrap">
      <div class="agenda" style="grid-template-columns:64px repeat(${docs.length}, minmax(180px,1fr))">
        <div class="agenda-col-head agenda-times"></div>
        ${docs.map((x) => `<div class="agenda-col-head"><span class="dot" style="display:inline-block;background:${x.color}"></span> ${esc(x.name)}</div>`).join('')}
        <div>${slots.map((s) => `<div class="agenda-time">${s}</div>`).join('')}</div>
        ${cols}
      </div>
    </div>
    <p class="small muted">اضغط على أي خانة فاضية عشان تحجز، أو على الموعد عشان تغيّر حالته.</p>`);
}

function openBooking({ doctorId, date, start, patientId, procId }) {
  const pid = partnerId();
  openModal({
    title: 'حجز موعد',
    body: `
      <div class="form-grid">
        <div class="field full"><label>المريض</label>
          <select id="b_patient"><option value="">— اختار مريض —</option><option value="__new">+ مريض جديد</option>${patientOptions(patientId)}</select>
        </div>
        <div class="full form-grid" id="b_newPatient" style="display:none">
          <div class="field"><label>اسم المريض الجديد</label><input id="b_name"></div>
          <div class="field"><label>الموبايل</label><input id="b_phone" inputmode="tel" placeholder="01xxxxxxxxx"></div>
        </div>
        <div class="field"><label>الدكتور</label><select id="b_doctor">${doctorOptions(doctorId || pid || DB.doctors[0].id)}</select></div>
        <div class="field"><label>الإجراء</label><select id="b_proc">${procOptions(procId || 'p1')}</select></div>
        <div class="field"><label>التاريخ</label><input type="date" id="b_date" value="${date || todayISO()}"></div>
        <div class="field"><label>الساعة</label><input type="time" id="b_start" step="900" value="${start || '17:00'}"></div>
        <div class="field"><label>المدة (دقيقة)</label><input type="number" id="b_dur" value="${proc(procId || 'p1')?.dur || 30}" min="15" step="15"></div>
        <div class="field"><label>ملاحظة</label><input id="b_note"></div>
      </div>
      <div id="b_err" class="alert-strip" style="display:none;margin-top:12px"></div>`,
    foot: `<button class="btn" onclick="window._fromWait=null;closeModal()">إلغاء</button><button class="btn primary" onclick="saveBooking()">احجز وابعت تأكيد</button>`,
    onMount: () => {
      $('#b_patient').onchange = (e) => { $('#b_newPatient').style.display = e.target.value === '__new' ? 'grid' : 'none'; };
      $('#b_proc').onchange = (e) => { $('#b_dur').value = proc(e.target.value).dur; };
    },
  });
}
function saveBooking() {
  const err = (m) => { const e = $('#b_err'); e.textContent = m; e.style.display = 'block'; };
  let pid = val('b_patient');
  if (!pid) return err('اختار المريض الأول');
  if (pid === '__new') {
    const name = val('b_name'), phone = val('b_phone');
    if (!name || !/^01\d{9}$/.test(phone)) return err('اكتب اسم المريض ورقم موبايل صحيح (11 رقم يبدأ بـ 01)');
    if (DB.patients.some((p) => p.phone === phone)) return err('الرقم ده متسجل لمريض تاني');
    pid = uid();
    DB.patients.push({ id: pid, code: `P-${String(nextPNo()).padStart(5, '0')}`, name, phone, gender: '', birth: '', source: '', conditions: [], notes: '', createdAt: todayISO() });
    logA('مريض جديد', name, pid);
  }
  const a = { id: uid(), patientId: pid, doctorId: val('b_doctor'), date: val('b_date'), start: val('b_start'), dur: Number(val('b_dur')) || 30, procId: val('b_proc'), status: 'booked', note: val('b_note') };
  if (!a.start || !a.date) return err('حدد التاريخ والساعة');
  const clash = findClash(a);
  if (clash) return err(`الدكتور عنده موعد في نفس الوقت (${clash.start} — ${patient(clash.patientId).name})`);
  DB.appointments.push(a);
  logA('حجز موعد', `${a.date} ${a.start} — ${proc(a.procId)?.name || ''} — ${doctor(a.doctorId)?.name || ''}`, pid);
  if (window._fromWait) { const w = byId(DB.waitlist, window._fromWait); if (w) { w.status = 'booked'; w.apptId = a.id; } window._fromWait = null; }
  DB.messages.push({ id: uid(), patientId: pid, type: 'confirm', text: reminderText(a), at: new Date().toISOString(), status: 'queued' });
  closeModal();
  state.agendaDate = a.date;
  rerender();
  toast('اتحجز الموعد ✓ — رسالة التأكيد اتسجلت في طابور الواتساب');
}
function openAppt(id) {
  const a = byId(DB.appointments, id), p = patient(a.patientId), d = doctor(a.doctorId);
  openModal({
    title: `موعد ${esc(p.name)}`,
    body: `
      ${isCritical(p) ? `<div class="alert-strip" style="margin-bottom:12px">⚠️ ${esc(p.conditions.join(' · '))}</div>` : ''}
      <div class="grid g2">
        <div><div class="small muted">الوقت</div><b>${fmtDate(a.date)} — ${a.start} (${a.dur} دقيقة)</b></div>
        <div><div class="small muted">الدكتور</div><b>${esc(d.name)}</b></div>
        <div><div class="small muted">الإجراء</div><b>${esc(proc(a.procId)?.name || '')}</b></div>
        <div><div class="small muted">الحالة</div>${badge(APPT_STATUS[a.status].label, APPT_STATUS[a.status].cls)}</div>
      </div>
      ${a.note ? `<p class="muted">ملاحظة: ${esc(a.note)}</p>` : ''}
      ${a.online ? '<p class="small muted">الموعد ده اتحجز أونلاين من المريض.</p>' : ''}
      <div class="small muted" style="margin-top:16px">غيّر الحالة:</div>
      <div class="row" style="margin-top:6px">
        ${Object.entries(APPT_STATUS).filter(([k]) => k !== 'requested' || a.status === 'requested').map(([k, v]) => `<button class="btn sm ${k === a.status ? 'primary' : ''}" onclick="closeModal();setApptStatus('${a.id}','${k}')">${v.label}</button>`).join('')}
      </div>`,
    foot: `${can('delete') ? `<button class="btn danger" onclick="deleteAppt('${a.id}')">مسح</button>` : ''}<div class="spacer"></div>
      ${on('visits') && can('clinical') && ['arrived', 'in_chair', 'completed'].includes(a.status) ? `<button class="btn" onclick="closeModal();openVisit({patientId:'${p.id}',apptId:'${a.id}'})">📝 الكشف</button>` : ''}
      <a class="btn" target="_blank" href="${waLink(p.phone, reminderText(a))}">تذكير واتساب</a>
      <button class="btn primary" onclick="closeModal();go('#/patient/${p.id}')">فتح ملف المريض</button>`,
  });
}
function setApptStatus(id, st) {
  const a = byId(DB.appointments, id), old = a.status;
  if (old === st) return;
  a.status = st;
  logA('حالة موعد', `${a.date} ${a.start}: ${APPT_STATUS[old]?.label || old} ← ${APPT_STATUS[st].label}`, a.patientId);
  rerender();
  const m = ['cancelled', 'no_show'].includes(st) && a.date >= todayISO() ? waitlistMatches(a) : [];
  if (m.length) waitlistPrompt(a, m);
  // أول ما الكشف يخلص: افتح التشخيص والحساب على طول، والإجراء وسعره متعبيين من الحجز
  else if (st === 'completed' && patient(a.patientId)) openQuick(a.patientId, a);
  else toast(`الحالة: ${APPT_STATUS[st].label}`);
}
/* لما ميعاد يفضى: بنعرض اللي في قائمة الانتظار ممكن ياخدوه */
function waitlistPrompt(a, list) {
  openModal({
    title: 'الميعاد ده فضي',
    body: `<p style="margin-top:0">${fmtDate(a.date)} الساعة <b>${a.start}</b> مع ${esc(doctor(a.doctorId).name)}. فيه ${list.length} في قائمة الانتظار ممكن ياخدوه:</p>
      ${list.map((w) => { const p = patient(w.patientId); return `<div class="list-item"><div style="flex:1"><b>${esc(p.name)}</b><div class="small muted">${esc(proc(w.procId)?.name || '')} · ${esc(w.pref)}</div></div>
        <a class="btn sm green" target="_blank" href="${waLink(p.phone, `أهلاً ${p.name}، معاك ${DB.clinic.name}. فضي ميعاد ${fmtDate(a.date)} الساعة ${a.start} مع ${doctor(a.doctorId).name}. يناسبك؟`)}">واتساب</a>
        <button class="btn sm primary" onclick="window._fromWait='${w.id}';openBooking({patientId:'${p.id}',doctorId:'${a.doctorId}',date:'${a.date}',start:'${a.start}',procId:'${w.procId}'})">احجزله</button></div>`; }).join('')}`,
    foot: `<button class="btn" onclick="closeModal()">مش دلوقتي</button>`,
  });
}
function deleteAppt(id) {
  confirmBox('متأكد إنك عايز تمسح الموعد؟', () => {
    const a = byId(DB.appointments, id);
    DB.appointments = DB.appointments.filter((x) => x.id !== id);
    logA('مسح موعد', `${a.date} ${a.start}`, a.patientId);
    rerender(); toast('اتمسح الموعد');
  });
}

/* =========================================================
   المرضى
   ========================================================= */
function viewPatients() {
  setPage('المرضى', `
    <div class="card">
      <div class="row" style="margin-bottom:12px">
        <input id="ptFilter" class="btn" style="flex:1;min-width:200px;text-align:start" placeholder="فلتر بالاسم أو الموبايل أو الكود…" oninput="renderPatientRows()">
        <select id="ptDebt" class="btn" onchange="renderPatientRows()"><option value="">كل المرضى</option><option value="debt">عليهم فلوس</option><option value="critical">حالات طبية مهمة</option></select>
        <button class="btn primary" onclick="openPatientForm()">+ مريض جديد</button>
        <button class="btn" onclick="openImport()">استيراد من Excel</button>
      </div>
      <div class="table-wrap"><table class="tbl"><thead><tr><th>الكود</th><th>الاسم</th><th></th><th>آخر تشخيص</th><th>الموبايل</th><th>آخر زيارة</th><th>دفع</th><th>الرصيد</th></tr></thead><tbody id="ptRows"></tbody></table></div>
    </div>`);
  renderPatientRows();
}
function lastVisit(pid) {
  const ds = DB.appointments.filter((a) => a.patientId === pid && a.status === 'completed').map((a) => a.date).sort();
  return ds[ds.length - 1] || '';
}
const codeNo = (p) => Number(String(p.code || '').replace(/\D/g, '')) || 0;
const lastDx = (pid) => DB.visits.filter((v) => v.patientId === pid && v.diagnosis).sort((a, b) => (b.date + b.at).localeCompare(a.date + a.at))[0]?.diagnosis || '';
const patientPaid = (pid) => DB.payments.filter((x) => x.patientId === pid).reduce((s, x) => s + Number(x.amount), 0);
function renderPatientRows() {
  const q = val('ptFilter').toLowerCase(), f = val('ptDebt');
  // الأحدث فوق: المريض الجديد بياخد أكبر كود
  const rows = DB.patients.filter((p) => (!q || p.name.toLowerCase().includes(q) || p.phone.includes(q) || p.code.toLowerCase().includes(q))
    && (f !== 'debt' || patientBalance(p.id) > 0) && (f !== 'critical' || isCritical(p)))
    .sort((a, b) => codeNo(b) - codeNo(a));
  $('#ptRows').innerHTML = rows.map((p) => {
    const b = patientBalance(p.id), dx = lastDx(p.id);
    return `<tr style="cursor:pointer" onclick="go('#/patient/${p.id}')">
      <td class="muted">${esc(p.code)}</td>
      <td class="bold">${esc(p.name)} ${isCritical(p) ? '⚠️' : ''}${p.createdAt === todayISO() ? ' <span class="badge">جديد</span>' : ''}</td>
      <td><button class="btn sm" onclick="event.stopPropagation();openQuick('${p.id}')" title="اكتب التشخيص والحساب من هنا">✎ تشخيص وحساب</button></td>
      <td class="small">${dx ? esc(dx) : '<span class="muted">—</span>'}</td>
      <td class="num">${esc(p.phone)}</td>
      <td>${lastVisit(p.id) ? fmtShort(lastVisit(p.id)) : '<span class="muted">—</span>'}</td>
      <td class="num">${can('money') ? money(patientPaid(p.id)) : '—'}</td>
      <td>${can('money') ? (b > 0 ? badge('عليه ' + money(b), 'bad') : b < 0 ? badge('ليه ' + money(-b), 'good') : '<span class="muted">0</span>') : '—'}</td>
    </tr>`;
  }).join('') || '<tr><td colspan="8" class="empty">مفيش نتايج</td></tr>';
}

/* ---------- التسجيل السريع: التشخيص والحساب من غير ما تفتح ملف المريض ---------- */
function openQuick(pid, fromAppt) {
  const p = patient(pid), b = patientBalance(pid);
  const ap = fromAppt || DB.appointments.filter((a) => a.patientId === pid && a.date === todayISO()).sort((a, c) => c.start.localeCompare(a.start))[0];
  const docId = ap?.doctorId || partnerId() || currentUser()?.doctorId || DB.doctors[0].id;
  const m = can('money');
  openModal({
    title: `${esc(p.name)} — تشخيص وحساب`,
    body: `${fromAppt ? `<div class="small muted" style="margin-bottom:10px">✓ الكشف خلص. سجّل اللي اتعمل ودفع كام، أو دوس «إلغاء» لو هتسجله بعدين.</div>` : ''}${isCritical(p) ? `<div class="alert-strip" style="margin-bottom:12px">⚠️ ${esc(p.conditions.join(' · '))}</div>` : ''}
      ${m ? todayPaysHTML(pid) : ''}
      ${m ? `<div class="grid g3" style="margin-bottom:14px">
        <div class="card kpi" style="padding:10px 12px"><div class="label">دفع لحد دلوقتي</div><div class="value" style="font-size:19px">${money(patientPaid(pid))}</div></div>
        <div class="card kpi" style="padding:10px 12px"><div class="label">${b < 0 ? 'ليه رصيد' : 'عليه'}</div><div class="value" style="font-size:19px;color:${b > 0 ? 'var(--bad)' : 'inherit'}">${money(Math.abs(b))}</div></div>
        <div class="card kpi" style="padding:10px 12px"><div class="label">آخر تشخيص</div><div style="font-weight:700;margin-top:4px">${esc(lastDx(pid)) || '—'}</div></div>
      </div>` : ''}
      <div class="form-grid">
        <div class="field full"><label>التشخيص</label>${dxChips('q_dx')}<input id="q_dx" list="dxList" placeholder="مثلاً: التهاب عصب، تسوس…"><datalist id="dxList">${DX_LIST.map((d) => `<option value="${d}">`).join('')}</datalist></div>
        <div class="field"><label>الدكتور</label><select id="q_doc">${doctorOptions(docId)}</select></div>
        <div class="field"><label>السنة (اختياري)</label><select id="q_tooth">${toothOptions()}</select></div>
        ${m ? `<div class="field"><label>اللي اتعمل (اختياري)</label><select id="q_proc" onchange="document.getElementById('q_price').value=this.value?proc(this.value).price:''"><option value="">— ما اتعملش حاجة بفلوس —</option>${DB.procedures.map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></div>
        <div class="field"><label>تمنه</label><input id="q_price" type="number" min="0" placeholder="0"></div>
        <div class="field"><label>دفع النهارده كام</label><input id="q_paid" type="number" min="0" placeholder="0"></div>
        <div class="field"><label>طريقة الدفع</label><select id="q_m">${Object.entries(PAY_METHODS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
        <div class="full small muted" id="q_after"></div>` : ''}
      </div>
      <div id="q_err" class="alert-strip" style="display:none;margin-top:12px"></div>`,
    foot: `<button class="btn ghost" onclick="closeModal();go('#/patient/${pid}')">فتح الملف كامل</button><div class="spacer"></div><button class="btn" onclick="closeModal()">إلغاء</button><button class="btn primary" onclick="saveQuick('${pid}')">حفظ</button>`,
    onMount: () => {
      if (!m) return;
      const pr = fromAppt?.procId && proc(fromAppt.procId);
      if (pr) { $('#q_proc').value = pr.id; $('#q_price').value = pr.price || ''; }
      const upd = () => { const after = b + (Number(val('q_price')) || 0) - (Number(val('q_paid')) || 0); $('#q_after').innerHTML = `بعد الحفظ: ${after > 0 ? `<b style="color:var(--bad)">عليه ${money(after)}</b>` : after < 0 ? `<b>ليه رصيد ${money(-after)}</b>` : '<b>خالص</b>'}`; };
      ['q_price', 'q_paid', 'q_proc'].forEach((id) => { $('#' + id).addEventListener('input', upd); $('#' + id).addEventListener('change', upd); });
      upd();
    },
  });
  quickAppt = fromAppt?.id || null;
  setTimeout(() => (fromAppt && m ? $('#q_paid') : $('#q_dx'))?.focus(), 50);
}
let quickAppt = null;

/* ---------- تعديل أو مسح دفعة اتسجلت غلط ---------- */
function todayPaysHTML(pid) {
  const pays = DB.payments.filter((x) => x.patientId === pid && x.date === todayISO());
  if (!pays.length) return '';
  return `<div class="small" style="margin-bottom:10px">اتدفع النهارده: ${pays.map((x) => `<a href="#" onclick="openPayEdit('${x.id}','${pid}');return false">${money(x.amount)} ${PAY_METHODS[x.method] || ''} ✎</a>`).join(' · ')} <span class="muted">(دوس على المبلغ عشان تعدله)</span></div>`;
}
function openPayEdit(id, backToQuick) {
  const x = byId(DB.payments, id); if (!x) return;
  const p = patient(x.patientId);
  const closed = DB.closings && DB.closings[x.date];
  openModal({
    title: `تعديل دفعة — ${esc(p?.name || '')}`,
    body: `${closed ? '<div class="alert-strip" style="margin-bottom:12px">اليوم ده اتقفل حسابه. لو عدّلت، هتحتاج تراجع تقفيلة اليوم.</div>' : ''}
      <div class="form-grid">
        <div class="field"><label>المبلغ</label><input id="pe_amt" type="number" min="0" value="${Number(x.amount)}"></div>
        <div class="field"><label>طريقة الدفع</label><select id="pe_m">${Object.entries(PAY_METHODS).map(([k, v]) => `<option value="${k}" ${k === x.method ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
        <div class="field"><label>التاريخ</label><input id="pe_date" type="date" value="${x.date}"></div>
      </div>
      <p class="small muted">الدفعة كانت ${money(x.amount)} يوم ${fmtShort(x.date)}. التعديل بيتسجل في سجل العمليات.</p>`,
    foot: `${can('delete') ? `<button class="btn danger" onclick="deletePay('${id}','${backToQuick || ''}')">مسح الدفعة</button>` : ''}<div class="spacer"></div><button class="btn" onclick="${backToQuick ? `openQuick('${backToQuick}')` : 'closeModal()'}">رجوع</button><button class="btn primary" onclick="savePayEdit('${id}','${backToQuick || ''}')">حفظ</button>`,
  });
  setTimeout(() => { $('#pe_amt')?.focus(); $('#pe_amt')?.select(); }, 50);
}
function savePayEdit(id, back) {
  const x = byId(DB.payments, id); if (!x) return;
  const amt = Number(val('pe_amt')), m = val('pe_m'), d = val('pe_date') || x.date;
  if (!(amt > 0)) { toast('اكتب المبلغ، ولو عايز تلغيها دوس «مسح الدفعة»'); return; }
  const before = `${money(x.amount)} ${PAY_METHODS[x.method]} ${x.date}`;
  // لو المبلغ زاد عن باقي الفاتورة، الزيادة بتبقى رصيد للمريض
  if (x.invoiceId) {
    const inv = byId(DB.invoices, x.invoiceId);
    const room = inv ? invoiceTotal(inv) - (invoicePaid(inv) - Number(x.amount)) : amt;
    if (amt > room) { x.amount = Math.max(0, room); DB.payments.push({ id: uid(), patientId: x.patientId, invoiceId: null, amount: amt - x.amount, method: m, date: d, note: 'زيادة من تعديل دفعة' }); }
    else x.amount = amt;
    if (!x.amount) DB.payments = DB.payments.filter((y) => y.id !== x.id);
  } else x.amount = amt;
  x.method = m; x.date = d;
  logA('تعديل دفعة', `${before} ← ${money(amt)} ${PAY_METHODS[m]} ${d}`, x.patientId);
  rerender();
  toast('الدفعة اتعدلت ✓');
  if (back) openQuick(back); else closeModal();
}
function deletePay(id, back) {
  const x = byId(DB.payments, id); if (!x) return;
  confirmBox(`هتمسح دفعة ${money(x.amount)} بتاريخ ${fmtShort(x.date)}. متأكد؟`, () => {
    DB.payments = DB.payments.filter((y) => y.id !== id);
    logA('مسح دفعة', `${money(x.amount)} ${PAY_METHODS[x.method]} ${x.date}`, x.patientId);
    rerender(); toast('الدفعة اتمسحت');
    if (back) openQuick(back);
  });
}
function saveQuick(pid) {
  const err = (t) => { const e = $('#q_err'); e.textContent = t; e.style.display = 'block'; };
  const dx = val('q_dx'), docId = val('q_doc'), tooth = Number(val('q_tooth')) || null;
  const procId = val('q_proc'), price = Number(val('q_price')) || 0, paid = Number(val('q_paid')) || 0;
  if (!dx && !price && !paid) return err('اكتب التشخيص أو المبلغ');
  if (price && !procId) return err('اختار اللي اتعمل عشان يتسجل في الفاتورة');
  const done = [];
  if (dx) {
    DB.visits.push({ id: uid(), patientId: pid, doctorId: docId, date: todayISO(), apptId: quickAppt, complaint: '', diagnosis: dx + (tooth ? ` — سنة ${toothLabel(tooth)}` : ''), notes: '', rx: [], by: currentUser()?.id || null, at: new Date().toISOString() });
    logA('تشخيص', dx, pid); done.push('التشخيص');
  }
  if (procId && price) {
    const pr = proc(procId);
    const inv = addToTodayInvoice(pid, { procId, desc: pr.name + (tooth ? ` — سنة ${toothLabel(tooth)}` : ''), price, doctorId: docId, tooth });
    if (tooth && DONE_STATUS[procId]) { DB.teeth[pid] = DB.teeth[pid] || {}; DB.teeth[pid][tooth] = DONE_STATUS[procId]; }
    logA('تنفيذ إجراء', `${pr.name} — ${money(price)} — فاتورة ${inv.no}`, pid); done.push('الحساب');
  }
  if (paid) {
    applyPayment(pid, paid, val('q_m'), 'تسجيل سريع');
    logA('تحصيل', `${money(paid)} ${PAY_METHODS[val('q_m')]}`, pid); done.push('الدفع');
  }
  closeModal(); rerender();
  const b = patientBalance(pid);
  toast(`اتحفظ ${done.join(' و')} ✓ — ${b > 0 ? 'عليه ' + money(b) : b < 0 ? 'ليه ' + money(-b) : 'خالص'}`);
}
function openPatientForm(id) {
  const p = id ? patient(id) : { name: '', phone: '', gender: '', birth: '', source: '', conditions: [], notes: '' };
  openModal({
    title: id ? 'تعديل بيانات المريض' : 'مريض جديد',
    body: `<div class="form-grid">
      <div class="field"><label>الاسم *</label><input id="f_name" value="${esc(p.name)}"></div>
      <div class="field"><label>الموبايل *</label><input id="f_phone" value="${esc(p.phone)}" inputmode="tel" placeholder="01xxxxxxxxx"></div>
      <div class="field"><label>النوع</label><select id="f_gender">${['', 'ذكر', 'أنثى'].map((g) => `<option ${g === p.gender ? 'selected' : ''}>${g}</option>`).join('')}</select></div>
      <div class="field"><label>تاريخ الميلاد</label><input type="date" id="f_birth" value="${esc(p.birth)}"></div>
      <div class="field full"><label>عرفنا منين؟</label><select id="f_source">${['', 'فيسبوك', 'إنستجرام', 'تيك توك', 'جوجل', 'فيزيتا', 'ترشيح', 'لافتة العيادة', 'أخرى'].map((s) => `<option ${s === p.source ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
      <div class="field full"><label>التاريخ المرضي</label>
        <div class="row">${CONDITIONS.map((c) => `<label class="badge ${CRITICAL.includes(c) ? 'bad' : 'gray'}" style="cursor:pointer"><input type="checkbox" class="f_cond" value="${c}" ${p.conditions.includes(c) ? 'checked' : ''}> ${c}</label>`).join('')}</div>
      </div>
      <div class="field full"><label>ملاحظات</label><textarea id="f_notes" rows="2">${esc(p.notes)}</textarea></div>
    </div><div id="f_err" class="alert-strip" style="display:none;margin-top:12px"></div>`,
    foot: `<button class="btn" onclick="closeModal()">إلغاء</button><button class="btn primary" onclick="savePatient('${id || ''}')">حفظ</button>`,
  });
}
function savePatient(id) {
  const name = val('f_name'), phone = val('f_phone');
  const err = (m) => { $('#f_err').textContent = m; $('#f_err').style.display = 'block'; };
  if (!name) return err('اكتب اسم المريض');
  if (!/^01\d{9}$/.test(phone)) return err('رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 01');
  if (DB.patients.some((p) => p.phone === phone && p.id !== id)) return err('الرقم ده متسجل لمريض تاني');
  const data = { name, phone, gender: val('f_gender'), birth: val('f_birth'), source: val('f_source'), notes: val('f_notes'),
    conditions: [...document.querySelectorAll('.f_cond:checked')].map((c) => c.value) };
  if (id) { Object.assign(patient(id), data); logA('تعديل بيانات مريض', name, id); }
  else {
    id = uid();
    DB.patients.push({ id, code: `P-${String(nextPNo()).padStart(5, '0')}`, createdAt: todayISO(), ...data });
    logA('مريض جديد', name, id);
  }
  closeModal(); saveDB(); go(`#/patient/${id}`); route();
  toast('اتحفظ ✓');
}
function openImport() {
  openModal({
    title: 'استيراد مرضى من Excel / CSV',
    body: `<p class="muted">احفظ الشيت بصيغة CSV. أول صف لازم يكون العناوين، وفيه عمود للاسم وعمود للموبايل على الأقل.</p>
      <input type="file" id="imp_file" accept=".csv,text/csv" class="btn">
      <div id="imp_map" style="margin-top:14px"></div>`,
    foot: `<button class="btn" onclick="closeModal()">إلغاء</button><button class="btn primary" id="imp_go" disabled onclick="doImport()">استيراد</button>`,
    onMount: () => {
      $('#imp_file').onchange = (e) => {
        const f = e.target.files[0]; if (!f) return;
        const r = new FileReader();
        r.onload = () => {
          const lines = String(r.result).replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim());
          const rows = lines.map((l) => l.split(',').map((c) => c.trim().replace(/^"|"$/g, '')));
          window._imp = rows;
          const hdr = rows[0];
          const opt = (guess) => hdr.map((h, i) => `<option value="${i}" ${guess.some((g) => h.includes(g)) ? 'selected' : ''}>${esc(h)}</option>`).join('');
          $('#imp_map').innerHTML = `<div class="form-grid">
            <div class="field"><label>عمود الاسم</label><select id="imp_n">${opt(['اسم', 'name', 'Name'])}</select></div>
            <div class="field"><label>عمود الموبايل</label><select id="imp_p">${opt(['موبايل', 'تليفون', 'phone', 'Phone', 'mobile'])}</select></div>
          </div><p class="small muted">لقينا ${rows.length - 1} صف.</p>`;
          $('#imp_go').disabled = false;
        };
        r.readAsText(f, 'utf-8');
      };
    },
  });
}
function doImport() {
  const rows = window._imp || [], n = Number(val('imp_n')), ph = Number(val('imp_p'));
  let added = 0, skipped = 0;
  rows.slice(1).forEach((r) => {
    let phone = (r[ph] || '').replace(/\D/g, '');
    if (phone.length === 10 && phone.startsWith('1')) phone = '0' + phone;
    if (!r[n] || !/^01\d{9}$/.test(phone) || DB.patients.some((p) => p.phone === phone)) { skipped++; return; }
    DB.patients.push({ id: uid(), code: `P-${String(nextPNo()).padStart(5, '0')}`, name: r[n], phone, gender: '', birth: '', source: 'استيراد', conditions: [], notes: '', createdAt: todayISO() });
    added++;
  });
  logA('استيراد مرضى', `${added} مريض`);
  closeModal(); rerender();
  toast(`اتضاف ${added} مريض · اتجاهل ${skipped} (رقم غلط أو متكرر)`);
}

/* =========================================================
   ملف المريض
   ========================================================= */
function viewPatient(id) {
  const p = patient(id);
  if (!p) { setPage('المريض', '<div class="empty">المريض مش موجود</div>'); return; }
  const b = patientBalance(id);
  const tabs = { overview: 'نظرة عامة', visits: 'الكشف والروشتة', chart: 'خريطة الأسنان', files: 'الأشعة والصور', plans: 'خطط العلاج', consents: 'الإقرارات', billing: 'الحسابات', labs: 'المعامل', appts: 'المواعيد' };
  if (!can('money')) delete tabs.billing;
  if (!on('visits')) delete tabs.visits;
  if (!on('attachments')) delete tabs.files;
  if (!on('consent')) delete tabs.consents;
  if (!tabs[state.patientTab]) state.patientTab = 'overview';
  setPage('ملف المريض', `
    <div class="card" style="margin-bottom:16px">
      <div class="row">
        <div class="avatar" style="width:52px;height:52px;font-size:22px">${initials(p.name)}</div>
        <div style="flex:1;min-width:200px">
          <div class="bold" style="font-size:19px">${esc(p.name)} <span class="muted small">${esc(p.code)}</span></div>
          <div class="muted">${esc(p.phone)} ${p.birth ? `· ${age(p.birth)} سنة` : ''} ${p.gender ? `· ${esc(p.gender)}` : ''}</div>
        </div>
        ${can('money') ? `<div style="text-align:center"><div class="small muted">الرصيد</div>${b > 0 ? badge('عليه ' + money(b), 'bad') : b < 0 ? badge('ليه ' + money(-b), 'good') : badge('خالص', 'good')}</div>` : ''}
        <button class="btn primary" onclick="openBooking({patientId:'${id}'})">+ موعد</button>
        ${on('visits') && can('clinical') ? `<button class="btn" onclick="openVisit({patientId:'${id}'})">📝 كشف</button>` : ''}
        ${on('waitlist') && !DB.waitlist.some((w) => w.patientId === id && w.status === 'waiting') ? `<button class="btn ghost" onclick="openWaitForm('${id}')" title="إضافة لقائمة الانتظار">⏳ انتظار</button>` : ''}
        <button class="btn" onclick="openQuick('${id}')">✎ تشخيص وحساب</button>
        ${can('money') ? `<button class="btn" onclick="openPayment('${id}')">تحصيل</button>` : ''}
        <a class="btn" target="_blank" href="${waLink(p.phone, `أهلاً ${p.name}، معاك ${DB.clinic.name}.`)}">واتساب</a>
        <button class="btn ghost" onclick="openPatientForm('${id}')">✎ تعديل</button>
      </div>
      ${isCritical(p) ? `<div class="alert-strip" style="margin-top:12px">⚠️ تنبيه طبي: ${esc(p.conditions.filter((c) => CRITICAL.includes(c)).join(' · '))}</div>` : ''}
    </div>
    <div class="tabs">${Object.entries(tabs).map(([k, v]) => `<button class="${k === state.patientTab ? 'active' : ''}" onclick="go('#/patient/${id}/${k}')">${v}</button>`).join('')}</div>
    <div id="ptTab"></div>`);
  ({ overview: tabOverview, visits: tabVisits, chart: tabChart, files: tabFiles, plans: tabPlans, consents: tabConsents, billing: tabBilling, labs: tabPatientLabs, appts: tabAppts })[state.patientTab](p);
}
function tabOverview(p) {
  const up = DB.appointments.filter((a) => a.patientId === p.id && a.date >= todayISO() && !['cancelled', 'completed', 'no_show'].includes(a.status)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  const plans = DB.plans.filter((pl) => pl.patientId === p.id && !['done', 'rejected'].includes(pl.status));
  $('#ptTab').innerHTML = `<div class="grid g2">
    <div class="card"><h3>البيانات</h3>
      <div class="list-item"><span class="muted" style="width:120px">التاريخ المرضي</span><div>${p.conditions.length ? p.conditions.map((c) => badge(c, CRITICAL.includes(c) ? 'bad' : 'gray')).join(' ') : '<span class="muted">مفيش</span>'}</div></div>
      <div class="list-item"><span class="muted" style="width:120px">عرفنا منين</span><div>${esc(p.source) || '—'}</div></div>
      <div class="list-item"><span class="muted" style="width:120px">مسجل من</span><div>${fmtDate(p.createdAt)}</div></div>
      <div class="list-item"><span class="muted" style="width:120px">ملاحظات</span><div>${esc(p.notes) || '—'}</div></div>
    </div>
    <div class="stack">
      <div class="card"><h3>المواعيد الجاية</h3>${up.map((a) => `<div class="list-item"><b>${fmtShort(a.date)} ${a.start}</b><span style="flex:1">${esc(proc(a.procId)?.name || '')} · ${esc(doctor(a.doctorId).name)}</span>${badge(APPT_STATUS[a.status].label, APPT_STATUS[a.status].cls)}</div>`).join('') || '<div class="empty">مفيش</div>'}</div>
      <div class="card"><h3>خطط العلاج المفتوحة</h3>${plans.map((pl) => `<div class="list-item"><span style="flex:1">${pl.items.length} بند · ${money(planTotal(pl))}</span>${badge(PLAN_STATUS[pl.status].label, PLAN_STATUS[pl.status].cls)}</div>`).join('') || '<div class="empty">مفيش</div>'}</div>
    </div></div>`;
}

/* ---------- خريطة الأسنان ---------- */
function plannedTeeth(pid) {
  const s = new Set();
  DB.plans.filter((pl) => pl.patientId === pid && !['done', 'rejected'].includes(pl.status)).forEach((pl) => pl.items.forEach((it) => { if (it.status === 'planned' && it.tooth) s.add(Number(it.tooth)); }));
  return s;
}
function toothHTML(pid, n, planned) {
  const st = TOOTH_STATUS[(DB.teeth[pid] || {})[n] || 'healthy'];
  return `<button class="tooth" onclick="openTooth('${pid}',${n})" title="سنة ${toothLabel(n)} — ${st.label}">
    <div class="shape" style="background:${st.color}">${st.icon}${planned.has(n) ? '<span class="plan-dot" title="عليها إجراء مخطط"></span>' : ''}</div>
    <div class="no">${toothNo(n)}</div></button>`;
}
function tabChart(p) {
  const planned = plannedTeeth(p.id);
  const half = (arr) => `<div class="half">${arr.map((n) => toothHTML(p.id, n, planned)).join('')}</div>`;
  $('#ptTab').innerHTML = `<div class="card">
    <div class="card-head"><h3>خريطة الأسنان</h3><span class="small muted">الترقيم من 1 (السنترال) لـ 8 (ضرس العقل). اضغط على أي سنة عشان تسجّل حالتها أو تضيف إجراء للخطة</span></div>
    <div class="chart-wrap">
      <div class="quad-caps"><span>يمين المريض</span><span>الفك العلوي</span><span>شمال المريض</span></div>
      <div class="jaw upper">${half(UPPER.slice(0, 8))}${half(UPPER.slice(8))}</div>
      <div class="jaw-sep"></div>
      <div class="jaw lower">${half(LOWER.slice(0, 8))}${half(LOWER.slice(8))}</div>
      <div class="small muted" style="text-align:center;margin-top:6px">الفك السفلي</div>
    </div>
    <div class="legend">${Object.values(TOOTH_STATUS).map((s) => `<span><i style="background:${s.color}"></i>${s.label}</span>`).join('')}<span><i style="background:var(--p-600);border-radius:50%"></i>عليها إجراء مخطط</span></div>
  </div>`;
}
function openTooth(pid, n) {
  const cur = (DB.teeth[pid] || {})[n] || 'healthy';
  const hist = [];
  DB.plans.filter((pl) => pl.patientId === pid).forEach((pl) => pl.items.filter((it) => Number(it.tooth) === n).forEach((it) => hist.push(it)));
  openModal({
    title: `سنة ${toothLabel(n)}`,
    body: `
      <div class="small muted">الحالة الحالية</div>
      <div class="row" style="margin:6px 0 18px">${Object.entries(TOOTH_STATUS).map(([k, s]) => `<button class="btn sm ${k === cur ? 'primary' : ''}" onclick="setTooth('${pid}',${n},'${k}')"><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${s.color};border:1px solid #ccc"></i> ${s.label}</button>`).join('')}</div>
      <div class="small muted">إضافة إجراء لخطة العلاج</div>
      <div class="row" style="margin-top:6px"><select id="t_proc" class="btn" style="flex:1;text-align:start">${procOptions('p4')}</select><button class="btn primary" onclick="addPlanItem('${pid}',${n})">+ أضف للخطة</button></div>
      <div class="small muted" style="margin-top:18px">تاريخ السنة</div>
      ${hist.map((it) => `<div class="list-item"><span style="flex:1">${esc(proc(it.procId).name)}</span>${it.status === 'done' ? badge('اتعمل ' + fmtShort(it.doneAt), 'good') : badge('مخطط', '')}</div>`).join('') || '<div class="muted small">مفيش إجراءات مسجلة على السنة دي</div>'}`,
  });
}
function setTooth(pid, n, st) {
  DB.teeth[pid] = DB.teeth[pid] || {};
  if (st === 'healthy') delete DB.teeth[pid][n]; else DB.teeth[pid][n] = st;
  logA('حالة سنة', `${toothLabel(n)}: ${TOOTH_STATUS[st].label}`, pid);
  closeModal(); rerender();
}
function activePlan(pid, create = true) {
  let pl = DB.plans.find((x) => x.patientId === pid && ['draft', 'presented', 'accepted', 'in_progress'].includes(x.status));
  if (!pl && create) {
    pl = { id: uid(), patientId: pid, doctorId: partnerId() || DB.doctors[0].id, status: 'draft', createdAt: todayISO(), discount: 0, signature: null, items: [] };
    DB.plans.push(pl);
  }
  return pl;
}
function addPlanItem(pid, tooth) {
  const pr = proc(val('t_proc'));
  const pl = activePlan(pid);
  pl.items.push({ id: uid(), procId: pr.id, tooth: tooth || null, price: pr.price, status: 'planned' });
  logA('بند في خطة العلاج', `${pr.name} — ${toothLabel(tooth)}`, pid);
  closeModal(); rerender();
  toast(`اتضاف "${pr.name}" للخطة`);
}

/* ---------- خطط العلاج ---------- */
const DONE_STATUS = { p4: 'filled', p5: 'filled', p18: 'filled', p6: 'rct', p7: 'rct', p8: 'missing', p9: 'missing', p10: 'crown', p11: 'crown', p14: 'crown', p12: 'implant' };
function tabPlans(p) {
  const plans = DB.plans.filter((pl) => pl.patientId === p.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  $('#ptTab').innerHTML = `
    <div class="row" style="margin-bottom:12px"><div class="spacer"></div>
      <button class="btn primary" onclick="newPlan('${p.id}')">+ خطة علاج جديدة</button></div>
    ${plans.map((pl) => {
      const st = PLAN_STATUS[pl.status];
      const doneSum = pl.items.filter((i) => i.status === 'done').reduce((s, i) => s + Number(i.price), 0);
      return `<div class="card" style="margin-bottom:14px">
        <div class="card-head">
          <div><h3 style="display:inline">خطة ${fmtShort(pl.createdAt)}</h3> ${badge(st.label, st.cls)} <span class="small muted">· ${esc(doctor(pl.doctorId).name)}</span></div>
          <div class="row">
            ${['draft', 'presented'].includes(pl.status) ? `<button class="btn primary sm" onclick="presentPlan('${pl.id}')">📱 اعرضها على المريض</button>` : ''}
            ${on('planLink') && ['draft', 'presented'].includes(pl.status) ? `<button class="btn sm" onclick="sharePlan('${pl.id}')">📲 ابعتها يوقّع من موبايله</button>` : ''}
            ${pl.signature ? `<span class="badge good">✓ موقّعة</span>` : ''}
            ${['draft', 'presented', 'accepted', 'in_progress'].includes(pl.status) ? `<button class="btn sm" onclick="openAddItem('${pl.id}')">+ بند</button>` : ''}
            ${pl.status === 'presented' ? `<button class="btn sm danger" onclick="setPlanStatus('${pl.id}','rejected')">رفض</button>` : ''}
          </div>
        </div>
        <div class="table-wrap"><table class="tbl">
          <thead><tr><th>الإجراء</th><th>السنة</th><th>السعر</th><th>الحالة</th><th></th></tr></thead>
          <tbody>${pl.items.map((it) => `<tr>
            <td>${esc(proc(it.procId).name)}</td><td>${toothLabel(it.tooth) || '—'}</td><td class="num">${money(it.price)}</td>
            <td>${it.status === 'done' ? badge('اتنفذ ' + fmtShort(it.doneAt), 'good') : badge('مخطط', 'gray')}</td>
            <td>${it.status === 'planned' && ['accepted', 'in_progress'].includes(pl.status) ? `<button class="btn sm green" onclick="completeItem('${pl.id}','${it.id}')">✓ اتنفذ النهارده</button>` : ''}
                ${it.status === 'planned' && ['draft'].includes(pl.status) ? `<button class="btn sm danger" onclick="removeItem('${pl.id}','${it.id}')">✕</button>` : ''}</td>
          </tr>`).join('') || '<tr><td colspan="5" class="empty">الخطة فاضية — ضيف بنود من هنا أو من خريطة الأسنان</td></tr>'}</tbody>
        </table></div>
        <div class="row" style="margin-top:10px">
          <span class="muted">الإجمالي: <b>${money(pl.items.reduce((s, i) => s + Number(i.price), 0))}</b></span>
          ${pl.discount ? `<span class="muted">الخصم: <b>${money(pl.discount)}</b></span>` : ''}
          <span class="muted">بعد الخصم: <b style="color:var(--p-700)">${money(planTotal(pl))}</b></span>
          <span class="muted">اتنفذ منها: <b>${money(doneSum)}</b></span>
          ${pl.installments ? `<span class="badge">تقسيط ${pl.installments} شهور</span>` : ''}
        </div>
        ${scheduleHTML(pl)}
        ${pl.status === 'presented' ? '<p class="small muted">الخطة اتعرضت ومستنية موافقة المريض. لو مر 14 يوم هتظهر في «محتاج انتباهك».</p>' : ''}
        ${['accepted', 'in_progress'].includes(pl.status) ? '<p class="small muted">لما تدوس «اتنفذ النهارده»: البند بيتضاف لفاتورة النهارده، وحالة السنة بتتحدث، ونسبة الدكتور بتتحسب لما الفلوس تتحصّل.</p>' : ''}
      </div>`;
    }).join('') || '<div class="card empty">مفيش خطط علاج لسه. افتح «خريطة الأسنان» واضغط على أي سنة، أو اعمل خطة جديدة.</div>'}`;
}
function newPlan(pid) {
  const ex = activePlan(pid, false);
  if (ex) { toast('فيه خطة مفتوحة بالفعل — ضيف عليها'); return; }
  activePlan(pid, true); rerender();
}
function openAddItem(plId) {
  openModal({
    title: 'إضافة بند للخطة',
    body: `<div class="form-grid">
      <div class="field full"><label>الإجراء</label><select id="ai_proc" onchange="document.getElementById('ai_price').value=proc(this.value).price">${procOptions('p4')}</select></div>
      <div class="field"><label>السنة (اختياري)</label><select id="ai_tooth">${toothOptions()}</select></div>
      <div class="field"><label>السعر</label><input id="ai_price" type="number" value="${proc('p4').price}"></div>
    </div>`,
    foot: `<button class="btn" onclick="closeModal()">إلغاء</button><button class="btn primary" onclick="saveItem('${plId}')">إضافة</button>`,
  });
}
function saveItem(plId) {
  const pl = byId(DB.plans, plId);
  pl.items.push({ id: uid(), procId: val('ai_proc'), tooth: Number(val('ai_tooth')) || null, price: Number(val('ai_price')) || 0, status: 'planned' });
  logA('بند في خطة العلاج', `${proc(val('ai_proc'))?.name} — ${money(Number(val('ai_price')))}`, pl.patientId);
  closeModal(); rerender();
}
function removeItem(plId, itId) { const pl = byId(DB.plans, plId); const it = byId(pl.items, itId); pl.items = pl.items.filter((i) => i.id !== itId); logA('شيل بند من الخطة', proc(it.procId)?.name || '', pl.patientId); rerender(); }
function setPlanStatus(plId, st) { const pl = byId(DB.plans, plId); pl.status = st; logA('حالة خطة علاج', PLAN_STATUS[st].label, pl.patientId); rerender(); }
function completeItem(plId, itId) {
  const pl = byId(DB.plans, plId), it = byId(pl.items, itId), pr = proc(it.procId);
  it.status = 'done'; it.doneAt = todayISO();
  pl.status = pl.items.every((i) => i.status === 'done') ? 'done' : 'in_progress';
  const inv = addToTodayInvoice(pl.patientId, { procId: pr.id, desc: pr.name + (it.tooth ? ` — سنة ${toothLabel(it.tooth)}` : ''), price: it.price, doctorId: pl.doctorId, tooth: it.tooth });
  if (it.tooth && DONE_STATUS[pr.id]) { DB.teeth[pl.patientId] = DB.teeth[pl.patientId] || {}; DB.teeth[pl.patientId][it.tooth] = DONE_STATUS[pr.id]; }
  logA('تنفيذ إجراء', `${pr.name}${it.tooth ? ' — ' + toothLabel(it.tooth) : ''} — فاتورة ${inv.no}`, pl.patientId);
  if (pr.lab) toast(`اتضاف لفاتورة ${inv.no} ✓ — الإجراء ده محتاج معمل، سجّل شغل المعمل من تبويب «المعامل»`);
  else toast(`اتضاف لفاتورة رقم ${inv.no} ✓`);
  rerender();
}
function presentPlan(plId) {
  const pl = byId(DB.plans, plId), p = patient(pl.patientId);
  if (!pl.items.length) { toast('ضيف بنود للخطة الأول'); return; }
  if (pl.status !== 'presented') logA('عرض خطة علاج', money(planTotal(pl)), pl.patientId);
  pl.status = 'presented'; saveDB();
  const total = planTotal(pl);
  window._inst = 1;
  const opts = on('installments') ? [1, 3, 6, 12] : [1, 3, 6];
  openModal({
    title: `خطة العلاج المقترحة — ${esc(p.name)}`,
    wide: true,
    body: `
      <div class="row" style="margin-bottom:10px"><div class="brand-logo" style="background:var(--primary);color:#fff">ل</div><div><b>${esc(DB.clinic.name)}</b><div class="small muted">${esc(doctor(pl.doctorId).name)} · ${fmtDate(todayISO())}</div></div></div>
      <table class="tbl"><thead><tr><th>#</th><th>العلاج</th><th>السنة</th><th>السعر</th></tr></thead>
      <tbody>${pl.items.filter((i) => i.status === 'planned').map((it, i) => `<tr><td>${i + 1}</td><td class="bold">${esc(proc(it.procId).name)}</td><td>${toothLabel(it.tooth) || '—'}</td><td class="num">${money(it.price)}</td></tr>`).join('')}</tbody></table>
      <div class="row" style="margin:14px 0"><span class="muted">الإجمالي بعد الخصم</span><div class="spacer"></div><span class="present-total">${money(total)}</span></div>
      <div class="small muted" style="margin-bottom:6px">اختار طريقة الدفع</div>
      <div class="install-opts" style="grid-template-columns:repeat(${opts.length},1fr)">${opts.map((n) => `<div class="install-opt ${n === 1 ? 'sel' : ''}" data-n="${n}" onclick="pickInst(${n})"><b>${n === 1 ? 'دفعة واحدة' : `${n} شهور`}</b><div class="muted">${n === 1 ? money(total) : money(Math.ceil(total / n)) + ' / شهر'}</div></div>`).join('')}</div>
      ${on('installments') ? `<div class="row" style="margin-top:10px"><label class="small muted">مقدّم (اختياري)</label><input id="downPay" type="number" min="0" class="btn" style="width:140px" placeholder="0"><span class="small muted">الباقي بيتقسط على الشهور اللي اخترتها</span></div>` : ''}
      ${on('consent') ? `<div class="small muted" style="margin:16px 0 6px">الإقرار والمضاعفات</div>${consentDocHTML(buildConsentDoc(p.id, pl.doctorId, planProcIds(pl)), false)}${consentAckHTML(p)}` : ''}
      <div class="small muted" style="margin:16px 0 6px">توقيع المريض بالموافقة</div>
      <canvas id="sig" class="sig-pad"></canvas>
      <div class="row"><button class="btn sm ghost" onclick="clearSig()">مسح التوقيع</button></div>`,
    foot: `<button class="btn danger" onclick="setPlanStatus('${pl.id}','rejected');closeModal()">المريض رفض</button><div class="spacer"></div><button class="btn" onclick="closeModal();rerender()">هيفكر ويرد</button><button class="btn primary" onclick="acceptPlan('${pl.id}')">✓ موافقة وتوقيع</button>`,
    onMount: initSig,
  });
}
const planProcIds = (pl) => [...new Set(pl.items.filter((i) => i.status === 'planned').map((i) => i.procId))];
function pickInst(n) { window._inst = n; document.querySelectorAll('.install-opt').forEach((e) => e.classList.toggle('sel', Number(e.dataset.n) === n)); }
function initSig() {
  const c = $('#sig'); const r = c.getBoundingClientRect();
  c.width = r.width; c.height = r.height;
  const ctx = c.getContext('2d'); ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.strokeStyle = '#2e1065';
  let drawing = false; window._sigDirty = false;
  const pos = (e) => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  c.onpointerdown = (e) => { drawing = true; ctx.beginPath(); ctx.moveTo(...pos(e)); c.setPointerCapture(e.pointerId); };
  c.onpointermove = (e) => { if (!drawing) return; ctx.lineTo(...pos(e)); ctx.stroke(); window._sigDirty = true; };
  c.onpointerup = () => { drawing = false; };
}
function clearSig() { const c = $('#sig'); c.getContext('2d').clearRect(0, 0, c.width, c.height); window._sigDirty = false; }
function acceptPlan(plId) {
  if (!window._sigDirty) { toast('محتاجين توقيع المريض الأول'); return; }
  const pl = byId(DB.plans, plId);
  const down = Math.max(0, Number(val('downPay')) || 0);
  if (down >= planTotal(pl) && window._inst > 1) { toast('المقدّم أكبر من إجمالي الخطة'); return; }
  if (on('consent') && !consentAckOk()) return;
  const sig = $('#sig').toDataURL('image/png');
  if (on('consent')) saveConsentRecord({ patientId: pl.patientId, doctorId: pl.doctorId, procIds: planProcIds(pl), signature: sig, signerName: val('consName'), source: 'clinic', planId: pl.id });
  finalizeAcceptance(pl, window._inst, down, sig);
  closeModal(); rerender();
  toast(pl.schedule && pl.schedule.length > 1 ? `المريض وافق ✓ — اتعمل جدول ${pl.schedule.length} أقساط` : 'المريض وافق على الخطة ✓');
}
/* الموافقة على الخطة (من العيادة أو من موبايل المريض): التوقيع + جدول الأقساط */
function finalizeAcceptance(pl, n, down, sig, by = null) {
  pl.signature = sig;
  pl.status = 'accepted'; pl.acceptedAt = todayISO();
  pl.installments = n > 1 ? n : null;
  if (on('installments') && (n > 1 || down > 0)) pl.schedule = buildSchedule(planTotal(pl), n, down, todayISO());
  logA('موافقة وتوقيع على خطة', `${money(planTotal(pl))}${n > 1 ? ` — تقسيط ${n} شهور` : ''}`, pl.patientId, by);
}

/* ---------- حسابات المريض ---------- */
function tabBilling(p) {
  const invs = DB.invoices.filter((i) => i.patientId === p.id).sort((a, b) => b.date.localeCompare(a.date));
  const pays = DB.payments.filter((x) => x.patientId === p.id).sort((a, b) => b.date.localeCompare(a.date));
  $('#ptTab').innerHTML = `<div class="grid g2">
    <div class="card"><div class="card-head"><h3>الفواتير</h3></div>
      <table class="tbl"><thead><tr><th>رقم</th><th>التاريخ</th><th>الإجمالي</th><th>المدفوع</th><th>الحالة</th></tr></thead><tbody>
      ${invs.map((i) => invRow(i)).join('') || '<tr><td colspan="5" class="empty">مفيش فواتير</td></tr>'}</tbody></table></div>
    <div class="card"><div class="card-head"><h3>المدفوعات</h3><button class="btn primary sm" onclick="openPayment('${p.id}')">+ تحصيل</button></div>
      <table class="tbl"><thead><tr><th>التاريخ</th><th>المبلغ</th><th>الطريقة</th><th>على فاتورة</th><th></th></tr></thead><tbody>
      ${pays.map((x) => `<tr><td>${fmtShort(x.date)}</td><td class="num bold">${money(x.amount)}</td><td>${PAY_METHODS[x.method]}</td><td>${x.invoiceId ? byId(DB.invoices, x.invoiceId)?.no : badge('عربون / رصيد', 'gray')}</td><td>${can('money') ? `<button class="btn sm ghost" onclick="openPayEdit('${x.id}')" title="تعديل الدفعة">✎</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">مفيش مدفوعات</td></tr>'}</tbody></table></div>
  </div>`;
}
function invStatusBadge(i) {
  const s = invoiceStatus(i);
  return { open: badge('مش مدفوعة', 'bad'), partial: badge('جزئي', 'warn'), paid: badge('مدفوعة', 'good'), void: badge('ملغاة', 'gray') }[s];
}
function invRow(i, showPatient = false) {
  return `<tr style="cursor:pointer" onclick="openInvoice('${i.id}')"><td class="bold">${i.no}</td>${showPatient ? `<td>${esc(patient(i.patientId).name)}</td>` : ''}<td>${fmtShort(i.date)}</td><td class="num">${money(invoiceTotal(i))}</td><td class="num">${money(invoicePaid(i))}</td><td>${invStatusBadge(i)}</td></tr>`;
}
function openInvoice(id) {
  const i = byId(DB.invoices, id), p = patient(i.patientId);
  const rem = invoiceTotal(i) - invoicePaid(i);
  const text = `${DB.clinic.name}\nفاتورة رقم ${i.no} — ${fmtDate(i.date)}\n${i.lines.map((l) => `• ${l.desc}: ${money(l.price)}`).join('\n')}${i.discount ? `\nخصم: ${money(i.discount)}` : ''}\nالإجمالي: ${money(invoiceTotal(i))}\nالمدفوع: ${money(invoicePaid(i))}\nالباقي: ${money(rem)}\nشكراً لزيارتك 🌷`;
  openModal({
    title: `فاتورة رقم ${i.no}`,
    body: `<div class="muted" style="margin-bottom:8px">${esc(p.name)} · ${fmtDate(i.date)} ${i.status === 'void' ? badge('ملغاة: ' + (i.voidReason || ''), 'gray') : ''}</div>
      <table class="tbl"><thead><tr><th>البند</th><th>الدكتور</th><th>السعر</th></tr></thead><tbody>
      ${i.lines.map((l) => `<tr><td>${esc(l.desc)}</td><td class="small">${esc(doctor(l.doctorId)?.name || '')}</td><td class="num">${money(l.price)}</td></tr>`).join('')}
      ${i.discount ? `<tr><td colspan="2">خصم</td><td class="num">− ${money(i.discount)}</td></tr>` : ''}
      <tr><td colspan="2" class="bold">الإجمالي</td><td class="num bold">${money(invoiceTotal(i))}</td></tr>
      <tr><td colspan="2">المدفوع</td><td class="num">${money(invoicePaid(i))}</td></tr>
      <tr><td colspan="2" class="bold">الباقي</td><td class="num bold" style="color:${rem > 0 ? 'var(--bad)' : 'var(--good)'}">${money(rem)}</td></tr>
      </tbody></table>`,
    foot: `${i.status !== 'void' && invoicePaid(i) === 0 && can('invoice_edit') ? `<button class="btn danger" onclick="voidInvoice('${i.id}')">إلغاء الفاتورة</button>` : ''}
      ${i.status !== 'void' && invoicePaid(i) === 0 && can('invoice_edit') ? `<button class="btn" onclick="discountInvoice('${i.id}')">خصم</button>` : ''}
      <div class="spacer"></div>
      <a class="btn" target="_blank" href="${waLink(p.phone, text)}">ابعت واتساب</a>
      ${rem > 0 && i.status !== 'void' ? `<button class="btn primary" onclick="openPayment('${p.id}','${i.id}')">تحصيل</button>` : ''}`,
  });
}
function voidInvoice(id) {
  openModal({
    title: 'إلغاء الفاتورة',
    body: `<div class="field"><label>سبب الإلغاء (إجباري)</label><input id="v_reason"></div><p class="small muted">الفاتورة مش هتتمسح، هتتعلّم إنها ملغاة والسبب هيتسجل.</p>`,
    foot: `<button class="btn" onclick="closeModal()">رجوع</button><button class="btn danger" onclick="doVoid('${id}')">إلغاء الفاتورة</button>`,
  });
}
function doVoid(id) {
  const reason = val('v_reason');
  if (!reason) { toast('لازم تكتب سبب الإلغاء'); return; }
  const i = byId(DB.invoices, id); i.status = 'void'; i.voidReason = reason; i.voidAt = todayISO();
  logA('إلغاء فاتورة', `فاتورة ${i.no} (${money(invoiceTotal(i))}) — السبب: ${reason}`, i.patientId);
  closeModal(); rerender(); toast('الفاتورة اتلغت واتسجل السبب');
}
function discountInvoice(id) {
  openModal({
    title: 'خصم على الفاتورة',
    body: `<div class="form-grid"><div class="field"><label>قيمة الخصم (ج.م)</label><input id="dc_amt" type="number" min="1"></div>
      <div class="field"><label>السبب (إجباري)</label><input id="dc_reason"></div></div>`,
    foot: `<button class="btn" onclick="closeModal()">رجوع</button><button class="btn primary" onclick="doDiscount('${id}')">عمل الخصم</button>`,
  });
}
function doDiscount(id) {
  const v = Number(val('dc_amt')), reason = val('dc_reason');
  const i = byId(DB.invoices, id);
  if (!(v > 0) || v > invoiceTotal(i)) { toast('اكتب قيمة خصم صحيحة'); return; }
  if (!reason) { toast('لازم تكتب سبب الخصم'); return; }
  i.discount = (i.discount || 0) + v; i.discountReason = reason;
  logA('خصم على فاتورة', `فاتورة ${i.no}: ${money(v)} — السبب: ${reason}`, i.patientId);
  closeModal(); rerender(); toast('اتعمل الخصم');
}
/* نافذة تأكيد داخل الصفحة (بدل confirm بتاع المتصفح) */
function confirmBox(msg, onYes) {
  window._onYes = onYes;
  openModal({
    title: 'تأكيد',
    body: `<p style="margin:0">${esc(msg)}</p>`,
    foot: `<button class="btn" onclick="closeModal()">لأ</button><button class="btn danger" onclick="closeModal();window._onYes()">أيوه</button>`,
  });
}
const inFrame = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
function printReport() {
  if (inFrame) toast('لو زرار الحفظ ما اشتغلش هنا، هيشتغل لما ترفع السيستم على الدومين بتاعك');
  try { window.print(); } catch (e) { /* المعاينة بتمنع الطباعة */ }
}
function openPayment(pid, invId) {
  const open = patientInvoices(pid).filter((i) => invoiceTotal(i) - invoicePaid(i) > 0).sort((a, b) => a.date.localeCompare(b.date));
  const sel = invId || open[0]?.id || '';
  const remOf = (id) => { const i = byId(DB.invoices, id); return i ? invoiceTotal(i) - invoicePaid(i) : 0; };
  openModal({
    title: `تحصيل — ${esc(patient(pid).name)}`,
    body: `<div class="form-grid">
      <div class="field full"><label>على فاتورة</label><select id="pay_inv" onchange="document.getElementById('pay_amt').value=this.selectedOptions[0].dataset.rem||''">
        ${open.map((i) => `<option value="${i.id}" data-rem="${invoiceTotal(i) - invoicePaid(i)}" ${i.id === sel ? 'selected' : ''}>فاتورة ${i.no} — ${fmtShort(i.date)} — باقي ${money(invoiceTotal(i) - invoicePaid(i))}</option>`).join('')}
        <option value="" ${!sel ? 'selected' : ''}>عربون / دفعة مقدمة (رصيد للمريض)</option></select></div>
      <div class="field"><label>المبلغ</label><input id="pay_amt" type="number" value="${sel ? remOf(sel) : ''}"></div>
      <div class="field"><label>طريقة الدفع</label><select id="pay_m">${Object.entries(PAY_METHODS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
    </div>`,
    foot: `<button class="btn" onclick="closeModal()">إلغاء</button><button class="btn primary" onclick="savePayment('${pid}')">تسجيل الدفعة</button>`,
  });
}
function savePayment(pid) {
  const amount = Number(val('pay_amt'));
  if (!(amount > 0)) { toast('اكتب مبلغ صحيح'); return; }
  const invId = val('pay_inv') || null;
  if (invId) {
    const i = byId(DB.invoices, invId), rem = invoiceTotal(i) - invoicePaid(i);
    if (amount > rem) { toast(`المبلغ أكبر من الباقي على الفاتورة (${money(rem)})`); return; }
  }
  DB.payments.push({ id: uid(), patientId: pid, invoiceId: invId, amount, method: val('pay_m'), date: todayISO() });
  logA('تحصيل', `${money(amount)} ${PAY_METHODS[val('pay_m')]}${invId ? ' — فاتورة ' + byId(DB.invoices, invId).no : ' — عربون'}`, pid);
  closeModal(); rerender(); toast(`اتسجل ${money(amount)} ✓`);
}

/* ---------- معامل ومواعيد المريض ---------- */
function tabPatientLabs(p) {
  const labs = DB.labs.filter((l) => l.patientId === p.id);
  $('#ptTab').innerHTML = `<div class="card"><div class="card-head"><h3>شغل المعامل</h3><button class="btn primary sm" onclick="openLabForm('${p.id}')">+ شغل معمل جديد</button></div>
    <table class="tbl"><thead><tr><th>الشغل</th><th>السنان</th><th>المعمل</th><th>اتبعتت</th><th>المفروض ترجع</th><th>الحالة</th></tr></thead><tbody>
    ${labs.map((l) => `<tr><td>${esc(l.work)}</td><td>${esc(l.teeth)}</td><td>${esc(l.labName)}</td><td>${fmtShort(l.sentAt)}</td><td>${fmtShort(l.dueAt)}</td><td>${labBadge(l)}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">مفيش</td></tr>'}</tbody></table></div>`;
}
function tabAppts(p) {
  const list = DB.appointments.filter((a) => a.patientId === p.id).sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start));
  $('#ptTab').innerHTML = `<div class="card"><table class="tbl"><thead><tr><th>التاريخ</th><th>الساعة</th><th>الدكتور</th><th>الإجراء</th><th>الحالة</th></tr></thead><tbody>
    ${list.map((a) => `<tr style="cursor:pointer" onclick="openAppt('${a.id}')"><td>${fmtShort(a.date)}</td><td>${a.start}</td><td>${esc(doctor(a.doctorId).name)}</td><td>${esc(proc(a.procId)?.name || '')}</td><td>${badge(APPT_STATUS[a.status].label, APPT_STATUS[a.status].cls)}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">مفيش</td></tr>'}</tbody></table></div>`;
}

/* =========================================================
   الحسابات
   ========================================================= */
function viewBilling() {
  const tabs = { invoices: 'الفواتير', debts: 'المديونيات', installments: 'الأقساط', expenses: 'المصروفات' };
  if (!on('installments')) delete tabs.installments;
  if (!tabs[state.billingTab]) state.billingTab = 'invoices';
  setPage('الحسابات', `
    <div class="tabs">${Object.entries(tabs).map(([k, v]) => `<button class="${k === state.billingTab ? 'active' : ''}" onclick="go('#/billing/${k}')">${v}</button>`).join('')}</div>
    <div id="billTab"></div>`);
  const el = $('#billTab');
  if (state.billingTab === 'invoices') {
    const invs = [...DB.invoices].sort((a, b) => b.no - a.no);
    el.innerHTML = `<div class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>رقم</th><th>المريض</th><th>التاريخ</th><th>الإجمالي</th><th>المدفوع</th><th>الحالة</th></tr></thead><tbody>${invs.map((i) => invRow(i, true)).join('')}</tbody></table></div></div>`;
  } else if (state.billingTab === 'debts') {
    const rows = DB.patients.map((p) => ({ p, b: patientBalance(p.id) })).filter((x) => x.b > 0).sort((a, b) => b.b - a.b);
    const total = rows.reduce((s, x) => s + x.b, 0);
    el.innerHTML = `<div class="card"><div class="card-head"><h3>المرضى اللي عليهم فلوس</h3><span class="badge bad">الإجمالي ${money(total)}</span></div>
      <table class="tbl"><thead><tr><th>المريض</th><th>الموبايل</th><th>عليه</th><th></th></tr></thead><tbody>
      ${rows.map(({ p, b }) => `<tr><td><a href="#/patient/${p.id}" class="bold">${esc(p.name)}</a></td><td>${esc(p.phone)}</td><td class="num bold" style="color:var(--bad)">${money(b)}</td>
        <td class="row"><button class="btn sm" onclick="openPayment('${p.id}')">تحصيل</button><a class="btn sm" target="_blank" href="${waLink(p.phone, `أهلاً ${p.name}، بنفكّرك إن فيه مبلغ ${money(b)} متبقي على حسابك في ${DB.clinic.name}. شكراً لتعاملك معانا 🌷`)}">تذكير واتساب</a></td></tr>`).join('') || '<tr><td colspan="4" class="empty">مفيش مديونيات 🎉</td></tr>'}</tbody></table></div>`;
  } else if (state.billingTab === 'installments') {
    fuInstallments(el);
  } else {
    const ex = [...DB.expenses].sort((a, b) => b.date.localeCompare(a.date));
    el.innerHTML = `<div class="card"><div class="card-head"><h3>المصروفات</h3><button class="btn primary sm" onclick="openExpense()">+ مصروف</button></div>
      <table class="tbl"><thead><tr><th>التاريخ</th><th>التصنيف</th><th>المبلغ</th><th>ملاحظة</th></tr></thead><tbody>
      ${ex.map((e) => `<tr><td>${fmtShort(e.date)}</td><td>${badge(e.cat, 'gray')}</td><td class="num bold">${money(e.amount)}</td><td class="muted">${esc(e.note)}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">مفيش</td></tr>'}</tbody></table></div>`;
  }
}
function openExpense() {
  openModal({
    title: 'مصروف جديد',
    body: `<div class="form-grid">
      <div class="field"><label>التصنيف</label><select id="e_cat">${EXPENSE_CATS.map((c) => `<option>${c}</option>`).join('')}</select></div>
      <div class="field"><label>المبلغ</label><input id="e_amt" type="number"></div>
      <div class="field"><label>التاريخ</label><input id="e_date" type="date" value="${todayISO()}"></div>
      <div class="field"><label>ملاحظة</label><input id="e_note"></div></div>`,
    foot: `<button class="btn" onclick="closeModal()">إلغاء</button><button class="btn primary" onclick="saveExpense()">حفظ</button>`,
  });
}
function saveExpense() {
  const amount = Number(val('e_amt'));
  if (!(amount > 0)) { toast('اكتب المبلغ'); return; }
  DB.expenses.push({ id: uid(), date: val('e_date'), cat: val('e_cat'), amount, note: val('e_note') });
  logA('مصروف', `${val('e_cat')}: ${money(amount)}`);
  closeModal(); rerender();
}

/* =========================================================
   المعامل
   ========================================================= */
function labBadge(l) {
  if (l.status === 'sent' && l.dueAt < todayISO()) return badge('متأخرة', 'bad');
  return badge(LAB_STATUS[l.status].label, { sent: 'warn', received: '', fitted: 'good', remake: 'bad' }[l.status]);
}
function viewLabs() {
  const pid = partnerId(), t = todayISO();
  const labs = DB.labs.filter((l) => !pid || l.doctorId === pid);
  const next = { sent: 'received', received: 'fitted', remake: 'received' };
  const nextLbl = { sent: 'رجعت ←', received: 'اتركبت ←', remake: 'رجعت ←' };
  setPage('المعامل', `
    <div class="row" style="margin-bottom:14px"><span class="muted">${labs.filter((l) => l.status === 'sent' && l.dueAt < t).length} شغل معمل متأخر</span><div class="spacer"></div><button class="btn primary" onclick="openLabForm()">+ شغل معمل جديد</button></div>
    <div class="board">${Object.entries(LAB_STATUS).map(([k, v]) => {
      const items = labs.filter((l) => l.status === k).sort((a, b) => a.dueAt.localeCompare(b.dueAt));
      return `<div class="board-col"><h4>${v.label} <span class="badge">${items.length}</span></h4>
        ${items.map((l) => `<div class="lab-card ${l.status === 'sent' && l.dueAt < t ? 'late' : ''}">
          <div class="bold">${esc(l.work)} <span class="muted small">(${esc(l.teeth)})</span></div>
          <a href="#/patient/${l.patientId}" class="small">${esc(patient(l.patientId).name)}</a>
          <div class="small muted">${esc(l.labName)} · لون ${esc(l.shade)} · ${money(l.cost)}</div>
          <div class="small ${l.status === 'sent' && l.dueAt < t ? '' : 'muted'}" style="${l.status === 'sent' && l.dueAt < t ? 'color:var(--bad);font-weight:700' : ''}">التسليم: ${fmtShort(l.dueAt)}</div>
          <div class="row" style="margin-top:6px">
            ${next[k] ? `<button class="btn sm" onclick="moveLab('${l.id}','${next[k]}')">${nextLbl[k]}</button>` : ''}
            ${k === 'received' ? `<button class="btn sm danger" onclick="moveLab('${l.id}','remake')">تعديل</button>` : ''}
          </div></div>`).join('') || '<div class="muted small">مفيش</div>'}
      </div>`;
    }).join('')}</div>`);
}
function moveLab(id, st) {
  const l = byId(DB.labs, id); l.status = st;
  logA('حالة شغل معمل', `${l.work}: ${LAB_STATUS[st].label}`, l.patientId);
  if (st === 'received') l.receivedAt = todayISO();
  if (st === 'fitted') l.fittedAt = todayISO();
  rerender();
}
function openLabForm(pid) {
  openModal({
    title: 'شغل معمل جديد',
    body: `<div class="form-grid">
      <div class="field full"><label>المريض</label><select id="l_pt">${patientOptions(pid)}</select></div>
      <div class="field"><label>الدكتور</label><select id="l_doc">${doctorOptions(partnerId() || DB.doctors[0].id)}</select></div>
      <div class="field"><label>المعمل</label><input id="l_lab" list="labNames" value="معمل النور"><datalist id="labNames">${[...new Set(DB.labs.map((l) => l.labName))].map((n) => `<option value="${esc(n)}">`).join('')}</datalist></div>
      <div class="field"><label>نوع الشغل</label><input id="l_work" placeholder="تاج زيركون، طقم، تقويم شفاف…"></div>
      <div class="field"><label>السنان</label><input id="l_teeth" placeholder="مثلاً 6 علوي يمين"></div>
      <div class="field"><label>اللون</label><input id="l_shade" value="A2"></div>
      <div class="field"><label>التكلفة</label><input id="l_cost" type="number"></div>
      <div class="field"><label>تاريخ الإرسال</label><input id="l_sent" type="date" value="${todayISO()}"></div>
      <div class="field"><label>المفروض ترجع</label><input id="l_due" type="date" value="${addDays(todayISO(), 7)}"></div>
    </div>`,
    foot: `<button class="btn" onclick="closeModal()">إلغاء</button><button class="btn primary" onclick="saveLab()">حفظ</button>`,
  });
}
function saveLab() {
  if (!val('l_work')) { toast('اكتب نوع الشغل'); return; }
  logA('شغل معمل جديد', `${val('l_work')} — ${val('l_lab')}`, val('l_pt'));
  DB.labs.push({ id: uid(), patientId: val('l_pt'), doctorId: val('l_doc'), labName: val('l_lab'), work: val('l_work'), teeth: val('l_teeth'), shade: val('l_shade'), sentAt: val('l_sent'), dueAt: val('l_due'), status: 'sent', cost: Number(val('l_cost')) || 0 });
  closeModal(); rerender(); toast('اتسجل شغل المعمل ✓');
}

/* =========================================================
   نسب الدكاترة
   ========================================================= */
function viewDoctors() {
  const m = state.doctorsMonth;
  const from = `${m}-01`;
  const [y, mo] = m.split('-').map(Number);
  const to = toISO(new Date(y, mo, 0));
  const entries = commissionEntries(from, to);
  const pid = partnerId();
  const docs = DB.doctors.filter((d) => !pid || d.id === pid);
  setPage('نسب الدكاترة', `
    <div class="row" style="margin-bottom:14px"><label class="muted">الشهر</label><input type="month" class="btn" value="${m}" onchange="state.doctorsMonth=this.value;route()">
      <span class="small muted">النسبة بتتحسب على الفلوس اللي اتحصّلت فعلاً في الشهر، مش على الفواتير.</span></div>
    <div class="grid g3">${docs.map((d) => {
      const mine = entries.filter((e) => e.doctorId === d.id);
      const base = mine.reduce((s, e) => s + e.base, 0), com = mine.reduce((s, e) => s + e.amount, 0);
      return `<div class="card"><div class="row"><div class="avatar" style="background:${d.color}22;color:${d.color}">${initials(d.name)}</div><div style="flex:1"><b>${esc(d.name)}</b><div class="small muted">${d.isPartner ? `شريك بنسبة ${d.commission}%` : 'صاحب العيادة'}</div></div></div>
        <div class="grid g2" style="margin-top:12px"><div><div class="small muted">اتحصّل من شغله</div><b>${money(base)}</b></div><div><div class="small muted">نسبته</div><b style="color:var(--p-700)">${money(com)}</b></div></div></div>`;
    }).join('')}</div>
    <div class="card" style="margin-top:16px"><h3>التفاصيل</h3><div class="table-wrap"><table class="tbl"><thead><tr><th>التاريخ</th><th>الدكتور</th><th>المريض</th><th>البند</th><th>المحصّل</th><th>النسبة</th><th>العمولة</th></tr></thead><tbody>
      ${entries.filter((e) => !pid || e.doctorId === pid).sort((a, b) => b.date.localeCompare(a.date)).map((e) => `<tr><td>${fmtShort(e.date)}</td><td>${esc(doctor(e.doctorId).name)}</td><td>${esc(patient(e.patientId).name)}</td><td>${esc(e.desc)}</td><td class="num">${money(e.base)}</td><td>${e.percent}%</td><td class="num bold">${money(e.amount)}</td></tr>`).join('') || '<tr><td colspan="7" class="empty">مفيش تحصيلات في الشهر ده</td></tr>'}
    </tbody></table></div></div>`);
}

/* =========================================================
   التقرير اليومي (PDF)
   ========================================================= */
function buildReport(d, scope) {
  const docFilter = scope === 'all' ? null : scope;
  const invs = DB.invoices.filter((i) => i.date === d);
  const lineOk = (l) => !docFilter || l.doctorId === docFilter;
  const casesMap = {};
  invs.filter((i) => i.status !== 'void').forEach((i) => {
    const lines = i.lines.filter(lineOk);
    if (!lines.length) return;
    const c = casesMap[i.patientId] = casesMap[i.patientId] || { pid: i.patientId, docs: new Set(), procs: [], value: 0 };
    lines.forEach((l) => { c.docs.add(doctor(l.doctorId)?.name || ''); c.procs.push(l.desc); c.value += Number(l.price); });
    if (!docFilter) c.value -= Number(i.discount || 0);
  });
  const pays = DB.payments.filter((p) => p.date === d);
  const cases = Object.values(casesMap).map((c) => ({ ...c, paidToday: pays.filter((p) => p.patientId === c.pid).reduce((s, p) => s + Number(p.amount), 0), balance: patientBalance(c.pid) }));
  const byMethod = {};
  pays.forEach((p) => { byMethod[p.method] = (byMethod[p.method] || 0) + Number(p.amount); });
  const oldDebt = pays.filter((p) => p.invoiceId && byId(DB.invoices, p.invoiceId)?.date < d).reduce((s, p) => s + Number(p.amount), 0);
  // الدكتور الشريك بيشوف المحصّل من شغله بس، مش دخل العيادة كله
  const collected = docFilter
    ? commissionEntries(d, d).filter((e) => e.doctorId === docFilter).reduce((s, e) => s + e.base, 0)
    : pays.reduce((s, p) => s + Number(p.amount), 0);
  const usage = DB.usage.filter((u) => u.date === d && (!docFilter || cases.some((c) => c.pid === u.patientId)));
  const usageBy = {};
  usage.forEach((u) => { const k = u.procId; usageBy[k] = usageBy[k] || { n: 0, cost: 0 }; usageBy[k].n++; usageBy[k].cost += u.cost; });
  const labs = DB.labs.filter((l) => !docFilter || l.doctorId === docFilter);
  const exps = DB.expenses.filter((e) => e.date === d);
  const expTotal = exps.reduce((s, e) => s + Number(e.amount), 0);
  const cashIn = byMethod.cash || 0;
  const tomorrow = DB.appointments.filter((a) => a.date === addDays(d, 1) && a.status !== 'cancelled' && (!docFilter || a.doctorId === docFilter));
  const com = docFilter ? commissionEntries(d, d).filter((e) => e.doctorId === docFilter).reduce((s, e) => s + e.amount, 0) : 0;
  const lastWeek = DB.payments.filter((p) => p.date === addDays(d, -7)).reduce((s, p) => s + Number(p.amount), 0);
  return {
    d, docFilter, cases, byMethod, oldDebt, collected, lastWeek, invs, usageBy, usageTotal: usage.reduce((s, u) => s + u.cost, 0),
    labsSent: labs.filter((l) => l.sentAt === d), labsBack: labs.filter((l) => l.receivedAt === d), labsLate: labs.filter((l) => l.status === 'sent' && l.dueAt < d),
    labCostToday: labs.filter((l) => l.sentAt === d).reduce((s, l) => s + Number(l.cost), 0),
    exps, expTotal, cashExpected: cashIn - expTotal, closing: DB.closings[d], tomorrow, com,
    billed: cases.reduce((s, c) => s + c.value, 0), remainingToday: cases.reduce((s, c) => s + Math.max(0, c.value - c.paidToday), 0),
  };
}
function viewReport() {
  const pid = partnerId();
  if (pid) state.reportScope = pid;
  const r = buildReport(state.reportDate, state.reportScope);
  const scopeName = r.docFilter ? doctor(r.docFilter).name : 'المالك — تقرير كامل';
  const net = r.collected - r.expTotal;
  const diffPct = r.lastWeek ? Math.round((r.collected - r.lastWeek) / r.lastWeek * 100) : null;
  const sendTo = r.docFilter ? doctor(r.docFilter).phone : DB.clinic.reportPhone;
  const waText = `📄 التقرير اليومي — ${DB.clinic.name}\n${fmtDate(r.d)}\n\n👥 الحالات: ${r.cases.length}\n💰 المحصّل: ${money(r.collected)}\n🧾 فواتير اليوم: ${money(r.billed)}\n⏳ الباقي على حالات اليوم: ${money(r.remainingToday)}\n🧪 شغل معمل متأخر: ${r.labsLate.length}\n${r.docFilter ? `💼 نسبتك النهارده: ${money(r.com)}` : `💸 المصروفات: ${money(r.expTotal)}\n✅ الصافي: ${money(net)}`}\n\n(ملف الـ PDF مرفق)`;
  setPage('التقرير اليومي', `
    <div class="row no-print" style="margin-bottom:14px">
      <input type="date" class="btn" value="${state.reportDate}" onchange="state.reportDate=this.value;route()">
      ${pid ? '' : `<select class="btn" onchange="state.reportScope=this.value;route()"><option value="all">المالك — تقرير كامل</option>${DB.doctors.filter((d) => d.isPartner).map((d) => `<option value="${d.id}" ${state.reportScope === d.id ? 'selected' : ''}>نسخة ${esc(d.name)} (حالاته بس)</option>`).join('')}</select>`}
      <div class="spacer"></div>
      <button class="btn primary" onclick="printReport()">⬇ حفظ PDF / طباعة</button>
      <a class="btn green" target="_blank" href="${waLink(sendTo, waText)}">إرسال واتساب</a>
    </div>
    ${!r.docFilter && can('money') ? `<div class="card no-print" style="margin-bottom:16px"><div class="row">
      <b>قفل الخزنة</b><span class="muted">المفروض يكون فيها كاش: <b>${money(r.cashExpected)}</b></span>
      ${r.closing ? `<span class="badge ${r.closing.actual === r.cashExpected ? 'good' : 'bad'}">اتقفلت — الفعلي ${money(r.closing.actual)} · الفرق ${money(r.closing.actual - r.cashExpected)}</span>`
        : `<input id="closeAmt" type="number" class="btn" placeholder="المبلغ الفعلي في الخزنة"><button class="btn primary" onclick="closeCash('${r.d}',${r.cashExpected})">اقفل الخزنة وابعت التقرير</button>`}
    </div><p class="small muted" style="margin:8px 0 0">في النسخة الحقيقية: أول ما الخزنة تتقفل، التقرير بيتعمل PDF ويتبعت أوتوماتيك على واتساب ${esc(DB.clinic.reportPhone)}، أو الساعة ${esc(DB.clinic.reportTime)} لو ما اتقفلتش.</p></div>` : ''}
    <div class="report-paper">
      <div class="report-head">
        <div><h2>التقرير اليومي</h2><div class="muted">${fmtDate(r.d)}</div></div>
        <div style="text-align:left"><b>${esc(DB.clinic.name)}</b><div class="small muted">${esc(scopeName)}</div>${!r.closing && !r.docFilter ? '<div class="badge warn" style="margin-top:4px">قبل قفل الخزنة</div>' : ''}</div>
      </div>
      <div class="report-kpis">
        <div><span class="small muted">الحالات</span><b>${r.cases.length}</b></div>
        <div><span class="small muted">المحصّل</span><b>${money(r.collected)}</b></div>
        <div><span class="small muted">فواتير اليوم</span><b>${money(r.billed)}</b></div>
        <div><span class="small muted">الباقي على حالات اليوم</span><b>${money(r.remainingToday)}</b></div>
        ${r.docFilter ? `<div><span class="small muted">نسبتك النهارده</span><b>${money(r.com)}</b></div>` : `
        <div><span class="small muted">المصروفات</span><b>${money(r.expTotal)}</b></div>
        <div><span class="small muted">صافي اليوم</span><b>${money(net)}</b></div>
        <div><span class="small muted">تكلفة الخامات</span><b>${money(r.usageTotal)}</b></div>
        <div><span class="small muted">مقارنة بالأسبوع اللي فات</span><b>${diffPct === null ? '—' : (diffPct >= 0 ? '▲ ' : '▼ ') + Math.abs(diffPct) + '%'}</b></div>`}
      </div>

      <h4>1. الحالات</h4>
      <table class="tbl"><thead><tr><th>المريض</th><th>الدكتور</th><th>اللي اتعمل</th><th>قيمة اليوم</th><th>دفع النهارده</th><th>الباقي عليه</th></tr></thead><tbody>
      ${r.cases.map((c) => `<tr><td class="bold">${esc(patient(c.pid).name)}</td><td>${esc([...c.docs].join('، '))}</td><td>${esc(c.procs.join('، '))}</td><td class="num">${money(c.value)}</td><td class="num">${money(c.paidToday)}</td><td class="num" style="color:${c.balance > 0 ? 'var(--bad)' : 'inherit'}">${money(Math.max(0, c.balance))}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">مفيش حالات</td></tr>'}
      </tbody></table>

      ${r.docFilter ? '' : `
      <h4>2. التحصيل</h4>
      <table class="tbl"><tbody>${Object.entries(PAY_METHODS).map(([k, v]) => `<tr><td>${v}</td><td class="num">${money(r.byMethod[k] || 0)}</td></tr>`).join('')}
      <tr><td class="muted">منها تحصيل مديونيات قديمة</td><td class="num">${money(r.oldDebt)}</td></tr>
      <tr><td class="bold">الإجمالي</td><td class="num bold">${money(r.collected)}</td></tr></tbody></table>

      <h4>3. الفواتير</h4>
      <table class="tbl"><thead><tr><th>رقم</th><th>المريض</th><th>الإجمالي</th><th>المدفوع</th><th>الحالة</th><th>ملاحظة</th></tr></thead><tbody>
      ${r.invs.map((i) => `<tr><td>${i.no}</td><td>${esc(patient(i.patientId).name)}</td><td class="num">${money(invoiceTotal(i))}</td><td class="num">${money(invoicePaid(i))}</td><td>${invStatusBadge(i)}</td><td class="small">${i.voidReason ? 'إلغاء: ' + esc(i.voidReason) : ''}${i.discount ? `خصم ${money(i.discount)} ${i.discountReason ? '(' + esc(i.discountReason) + ')' : ''}` : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">مفيش فواتير</td></tr>'}
      </tbody></table>`}

      <h4>${r.docFilter ? '2' : '4'}. المستهلكات</h4>
      <table class="tbl"><thead><tr><th>الإجراء</th><th>العدد</th><th>تكلفة الخامات</th></tr></thead><tbody>
      ${Object.entries(r.usageBy).map(([k, u]) => `<tr><td>${esc(proc(k)?.name || '')}</td><td>${u.n}</td><td class="num">${money(u.cost)}</td></tr>`).join('') || '<tr><td colspan="3" class="empty">مفيش</td></tr>'}
      <tr><td class="bold" colspan="2">الإجمالي</td><td class="num bold">${money(r.usageTotal)}</td></tr></tbody></table>

      <h4>${r.docFilter ? '3' : '5'}. المعامل</h4>
      <table class="tbl"><thead><tr><th>الحالة</th><th>المريض</th><th>الشغل</th><th>المعمل</th><th>التسليم</th></tr></thead><tbody>
      ${[...r.labsSent.map((l) => ['اتبعتت النهارده', l]), ...r.labsBack.map((l) => ['رجعت النهارده', l]), ...r.labsLate.map((l) => ['متأخرة', l])].map(([s, l]) => `<tr><td>${s === 'متأخرة' ? badge(s, 'bad') : badge(s, 'gray')}</td><td>${esc(patient(l.patientId).name)}</td><td>${esc(l.work)}</td><td>${esc(l.labName)}</td><td>${fmtShort(l.dueAt)}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">مفيش حركة</td></tr>'}
      </tbody></table>
      <div class="small muted">تكلفة المعمل على شغل النهارده: ${money(r.labCostToday)}</div>

      ${r.docFilter ? '' : `
      <h4>6. المصروفات والخزنة</h4>
      <table class="tbl"><tbody>${r.exps.map((e) => `<tr><td>${esc(e.cat)}</td><td class="muted">${esc(e.note)}</td><td class="num">${money(e.amount)}</td></tr>`).join('') || '<tr><td colspan="3" class="muted">مفيش مصروفات</td></tr>'}
      <tr><td colspan="2">المفروض في الخزنة (كاش − مصروفات)</td><td class="num bold">${money(r.cashExpected)}</td></tr>
      <tr><td colspan="2">الفعلي</td><td class="num">${r.closing ? money(r.closing.actual) : 'لسه ما اتقفلتش'}</td></tr>
      ${r.closing ? `<tr><td colspan="2">الفرق</td><td class="num bold" style="color:${r.closing.actual - r.cashExpected ? 'var(--bad)' : 'var(--good)'}">${money(r.closing.actual - r.cashExpected)}</td></tr>` : ''}
      </tbody></table>`}

      <h4>${r.docFilter ? '4' : '7'}. بكرة</h4>
      <div>${r.tomorrow.length} موعد: ${r.tomorrow.sort((a, b) => a.start.localeCompare(b.start)).map((a) => `${a.start} ${esc(patient(a.patientId).name)}`).join(' · ') || '—'}</div>
      <div class="small muted" style="margin-top:24px;border-top:1px solid var(--line);padding-top:8px">اتعمل أوتوماتيك من ${APP.name} · ${new Date().toLocaleString('en-GB')}</div>
    </div>`);
}
function closeCash(d, expected) {
  const v = Number(val('closeAmt'));
  if (val('closeAmt') === '') { toast('اكتب المبلغ الفعلي'); return; }
  DB.closings[d] = { actual: v, expected, at: new Date().toISOString(), by: actorName() };
  logA('قفل الخزنة', `${d}: الفعلي ${money(v)} — المفروض ${money(expected)}`);
  rerender();
  toast(v === expected ? 'الخزنة اتقفلت ومظبوطة ✓' : `الخزنة اتقفلت — فيه فرق ${money(v - expected)}`);
}

/* =========================================================
   الإعدادات
   ========================================================= */
const SETTINGS_TABS = {
  clinic: { label: 'العيادة والأسعار' },
  staff: { label: 'الموظفين والصلاحيات' },
  features: { label: 'الميزات' },
  booking: { label: 'الحجز والرسايل' },
  consents: { label: 'صيغ الإقرارات', feature: 'consent' },
  backup: { label: 'نسخة احتياطية' },
  audit: { label: 'سجل التعديلات', perm: 'audit', feature: 'audit' },
};
function viewSettings() {
  const tabs = Object.entries(SETTINGS_TABS).filter(([, t]) => (!t.perm || can(t.perm)) && (!t.feature || on(t.feature)));
  if (!tabs.some(([k]) => k === state.settingsTab)) state.settingsTab = 'clinic';
  setPage('الإعدادات', `<div class="tabs">${tabs.map(([k, t]) => `<button class="${k === state.settingsTab ? 'active' : ''}" onclick="go('#/settings/${k}')">${t.label}</button>`).join('')}</div><div id="setTab"></div>`);
  const el = $('#setTab');
  if (state.settingsTab === 'staff') settingsStaff(el);
  else if (state.settingsTab === 'features') settingsFeatures(el);
  else if (state.settingsTab === 'booking') settingsBooking(el);
  else if (state.settingsTab === 'audit') settingsAudit(el);
  else if (state.settingsTab === 'consents') settingsConsents(el);
  else if (state.settingsTab === 'backup') settingsBackup(el);
  else settingsClinic(el);
}
function settingsClinic(el) {
  const c = DB.clinic;
  el.innerHTML = (`
    <div class="grid g2">
      <div class="card"><h3>بيانات العيادة</h3><div class="form-grid">
        <div class="field full"><label>اسم العيادة</label><input id="s_name" value="${esc(c.name)}"></div>
        <div class="field"><label>التليفون</label><input id="s_phone" value="${esc(c.phone)}"></div>
        <div class="field"><label>العنوان</label><input id="s_addr" value="${esc(c.address)}"></div>
      </div></div>
      <div class="card"><h3>التقرير اليومي</h3><div class="form-grid">
        <div class="field"><label>واتساب المالك (يستلم التقرير)</label><input id="s_rphone" value="${esc(c.reportPhone)}"></div>
        <div class="field"><label>يتبعت الساعة (لو الخزنة ما اتقفلتش)</label><input id="s_rtime" type="time" value="${esc(c.reportTime)}"></div>
      </div><p class="small muted">الدكاترة الشركاء بيستلموا نسخة فيها حالاتهم بس على أرقامهم.</p></div>
    </div>
    <div class="row" style="margin:12px 0 20px"><button class="btn primary" onclick="saveClinic()">حفظ بيانات العيادة</button></div>
    <div class="card" style="margin-bottom:16px"><div class="card-head"><h3>الدكاترة</h3><button class="btn sm" onclick="addDoctor()">+ دكتور</button></div>
      <table class="tbl"><thead><tr><th>الاسم</th><th>الموبايل</th><th>شريك بنسبة؟</th><th>النسبة %</th><th>اللون</th></tr></thead><tbody>
      ${DB.doctors.map((d) => `<tr><td><input class="btn" style="text-align:start" value="${esc(d.name)}" onchange="updDoc('${d.id}','name',this.value)"></td>
        <td><input class="btn" value="${esc(d.phone)}" onchange="updDoc('${d.id}','phone',this.value)"></td>
        <td><input type="checkbox" ${d.isPartner ? 'checked' : ''} onchange="updDoc('${d.id}','isPartner',this.checked)"></td>
        <td><input class="btn" type="number" style="width:80px" value="${d.commission}" onchange="updDoc('${d.id}','commission',Number(this.value))"></td>
        <td><input type="color" value="${d.color}" onchange="updDoc('${d.id}','color',this.value)"></td></tr>`).join('')}</tbody></table></div>
    <div class="card" style="margin-bottom:16px"><div class="card-head"><h3>قائمة الإجراءات والأسعار</h3><button class="btn sm" onclick="addProc()">+ إجراء</button></div>
      <div class="table-wrap"><table class="tbl"><thead><tr><th>الإجراء</th><th>التصنيف</th><th>السعر</th><th>المدة (دقيقة)</th><th>تكلفة الخامات</th><th>محتاج معمل</th></tr></thead><tbody>
      ${DB.procedures.map((p) => `<tr><td><input class="btn" style="text-align:start;width:100%" value="${esc(p.name)}" onchange="updProc('${p.id}','name',this.value)"></td><td class="muted">${esc(p.cat)}</td>
        <td><input class="btn" type="number" style="width:100px" value="${p.price}" onchange="updProc('${p.id}','price',Number(this.value))"></td>
        <td><input class="btn" type="number" style="width:80px" value="${p.dur}" onchange="updProc('${p.id}','dur',Number(this.value))"></td>
        <td><input class="btn" type="number" style="width:90px" value="${p.matCost}" onchange="updProc('${p.id}','matCost',Number(this.value))"></td>
        <td><input type="checkbox" ${p.lab ? 'checked' : ''} onchange="updProc('${p.id}','lab',this.checked)"></td></tr>`).join('')}</tbody></table></div></div>
    <div class="card"><h3>${DB.live ? 'البداية من الأول' : 'البيانات التجريبية'}</h3><p class="muted">${DB.live ? `العيادة شغالة من ${fmtDate(DB.live)}.` : 'اللي في السيستم دلوقتي داتا تجريبية. لما تكون جاهز امسحها وابدأ عيادتك.'}</p>
      ${DB.live ? '' : `<button class="btn primary" onclick="openStartFresh()">ابدأ عيادتك (امسح الداتا التجريبية)</button>`}
      <button class="btn" onclick="go('#/settings/backup')">النسخة الاحتياطية</button></div>`);
}
function saveClinic() {
  Object.assign(DB.clinic, { name: val('s_name'), phone: val('s_phone'), address: val('s_addr'), reportPhone: val('s_rphone'), reportTime: val('s_rtime') });
  logA('تعديل بيانات العيادة', '');
  rerender(); toast('اتحفظ ✓');
}
const FIELD_AR = { name: 'الاسم', phone: 'الموبايل', isPartner: 'شريك', commission: 'النسبة', color: 'اللون', price: 'السعر', dur: 'المدة', matCost: 'تكلفة الخامات', lab: 'محتاج معمل' };
function updDoc(id, k, v) { const d = doctor(id); logA('تعديل دكتور', `${d.name}: ${FIELD_AR[k] || k} ${d[k]} ← ${v}`); d[k] = v; saveDB(); toast('اتحفظ ✓'); }
function updProc(id, k, v) { const p = proc(id); logA('تعديل سعر/إجراء', `${p.name}: ${FIELD_AR[k] || k} ${p[k]} ← ${v}`); p[k] = v; saveDB(); toast('اتحفظ ✓'); }
function addDoctor() { DB.doctors.push({ id: uid(), name: 'د. جديد', color: '#16a34a', commission: 30, isPartner: true, phone: '' }); logA('إضافة دكتور', ''); rerender(); }
function addProc() { DB.procedures.push({ id: uid(), name: 'إجراء جديد', cat: 'أخرى', price: 0, dur: 30, matCost: 0, lab: false }); logA('إضافة إجراء', ''); rerender(); }
function exportJSON() {
  saveFile(`lamaa-backup-${todayISO()}.json`, new Blob([JSON.stringify(DB, null, 2)], { type: 'application/json' }));
}
/* تحميل ملف: جوه صفحة Claude بيستخدم إذن التحميل بتاعها، وبرا (على الدومين بتاعك) تحميل عادي */
async function saveFile(name, blob) {
  let dl = null;
  try { if (window.claude && window.claude.use) dl = await window.claude.use('downloads'); } catch (e) { dl = null; }
  if (dl) {
    try { await dl.save({ filename: name, data: blob }); return true; }
    catch (e) { if (e && e.code !== 'declined') toast('التحميل مش متاح هنا. هيشتغل لما ترفع السيستم على الدومين بتاعك'); return false; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  return true;
}

/* =========================================================
   البحث العام + الأدوار + التشغيل
   ========================================================= */
function initSearch() {
  const inp = $('#globalSearch'), box = $('#searchResults');
  const mq = window.matchMedia('(max-width: 820px)');
  const setPh = () => { inp.placeholder = mq.matches ? 'ابحث عن مريض…' : 'ابحث عن مريض بالاسم أو الموبايل أو الكود…'; };
  setPh(); mq.addEventListener('change', setPh);
  inp.oninput = () => {
    const q = inp.value.trim().toLowerCase();
    if (!q) { box.style.display = 'none'; return; }
    const res = DB.patients.filter((p) => p.name.toLowerCase().includes(q) || p.phone.includes(q) || p.code.toLowerCase().includes(q)).slice(0, 8);
    box.innerHTML = res.map((p) => `<a href="#/patient/${p.id}" onclick="document.getElementById('globalSearch').value='';this.parentElement.style.display='none'"><b>${esc(p.name)}</b> <span class="muted small">${esc(p.phone)} · ${esc(p.code)}</span></a>`).join('') || '<div class="empty small">مفيش نتايج</div>';
    box.style.display = 'block';
  };
  document.addEventListener('click', (e) => { if (!e.target.closest('.search')) box.style.display = 'none'; });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); inp.focus(); }
    if (e.key === 'Escape') closeModal();
  });
}
function initRoles() {
  const sel = $('#roleSelect');
  if (!sel) return;
  const opts = [['owner', 'المالك'], ['reception', 'الاستقبال'], ...DB.doctors.filter((d) => d.isPartner).map((d) => [`partner:${d.id}`, `${d.name} (شريك)`])];
  if (!opts.some(([v]) => v === state.role)) state.role = 'owner';
  sel.innerHTML = opts.map(([v, l]) => `<option value="${v}" ${v === state.role ? 'selected' : ''}>${esc(l)}</option>`).join('');
  sel.onchange = () => { state.role = sel.value; localStorage.setItem('lamaa_role', sel.value); route(); toast(`دخلت بصفة: ${sel.selectedOptions[0].text}`); };
}

/* التشغيل في js/boot.js (آخر ملف بيتحمّل) */
