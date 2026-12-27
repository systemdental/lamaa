/* =========================================================
   لوحة الاشتراكات (لصاحب السيستم بس)
   - بتظهر لحسابات جدول admins على السيرفر، ومحدش غيرهم يقدر يقرا داتاها (السيرفر بيرفض).
   - إضافة عيادة جديدة وتغيير كلمة سر عيادة بيتعملوا من دالة admin-users على Supabase،
     لأنهم محتاجين المفتاح السري، والمفتاح ده عايش على السيرفر بس.
   - العيادة اللي اشتراكها خلص: داتاها محفوظة زي ما هي، بس السيرفر مش بيسلّمهالها لحد ما تتجدد.
   ========================================================= */
const PLANS = { trial: 'تجربة', monthly: 'شهري', yearly: 'سنوي', owner: 'صاحب السيستم', free: 'مجاني' };
let ADM = { rows: [], filter: 'all' };

const cairoToday = () => new Date(Date.now() + 2 * 3600e3).toISOString().slice(0, 10);
function daysLeft(until) {
  if (!until) return -1;
  return Math.round((new Date(until + 'T00:00:00Z') - new Date(cairoToday() + 'T00:00:00Z')) / 864e5);
}
function addMonthsISO(iso, n) {
  const d = new Date(iso + 'T00:00:00Z');
  const day = d.getUTCDate();
  d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d.toISOString().slice(0, 10);
}
function subState(until) {
  const n = daysLeft(until);
  if (n < 0) return { key: 'expired', badge: badge('خلص', 'bad'), n };
  if (n > 3650) return { key: 'ok', badge: badge('مفتوح', 'good'), n };
  if (n <= 7) return { key: 'soon', badge: badge(n === 0 ? 'آخر يوم النهارده' : `فاضل ${n} يوم`, 'warn'), n };
  return { key: 'ok', badge: badge(`فاضل ${n} يوم`, 'good'), n };
}

async function openAdmin() {
  closeModal();
  let root = document.getElementById('adminRoot');
  if (!root) { root = document.createElement('div'); root.id = 'adminRoot'; root.className = 'admin-page'; document.body.appendChild(root); }
  root.innerHTML = '<div class="admin-inner"><p class="muted">بيحمّل…</p></div>';
  await adminLoad();
}
function closeAdmin() { document.getElementById('adminRoot')?.remove(); }

async function adminLoad() {
  const { data, error } = await Cloud.sb.rpc('admin_clinics');
  if (error) { document.querySelector('#adminRoot .admin-inner').innerHTML = `<p>مش قادرين نجيب العيادات: ${esc(error.message)}</p><button class="btn" onclick="closeAdmin()">رجوع</button>`; return; }
  ADM.rows = data || [];
  renderAdmin();
}

function renderAdmin() {
  const root = document.querySelector('#adminRoot .admin-inner');
  if (!root) return;
  const rows = ADM.rows.map((r) => ({ ...r, st: subState(r.active_until) }));
  const cnt = (k) => rows.filter((r) => r.st.key === k).length;
  const shown = rows.filter((r) => ADM.filter === 'all' || r.st.key === ADM.filter);
  const tab = (k, label, n) => `<button class="btn sm ${ADM.filter === k ? 'primary' : ''}" onclick="ADM.filter='${k}';renderAdmin()">${label} (${n})</button>`;
  root.innerHTML = `
    <div class="row" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:16px">
      <div><h2 style="margin:0">اشتراكات العيادات</h2><div class="muted small">إنت بس اللي شايف الصفحة دي</div></div>
      <div class="row" style="gap:8px"><button class="btn primary" onclick="adminNewClinic()">+ عيادة جديدة</button><button class="btn" onclick="closeAdmin()">رجوع</button></div>
    </div>
    <div class="grid g4">
      <div class="card kpi accent"><div class="label">كل العيادات</div><div class="value">${rows.length}</div></div>
      <div class="card kpi"><div class="label">شغالة</div><div class="value">${cnt('ok')}</div></div>
      <div class="card kpi"><div class="label">قرّبت تخلص (أسبوع)</div><div class="value">${cnt('soon')}</div></div>
      <div class="card kpi"><div class="label">خلصت</div><div class="value">${cnt('expired')}</div></div>
    </div>
    <div class="card" style="margin-top:16px">
      <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:12px">${tab('all', 'الكل', rows.length)}${tab('soon', 'قرّبت تخلص', cnt('soon'))}${tab('expired', 'خلصت', cnt('expired'))}${tab('ok', 'شغالة', cnt('ok'))}</div>
      ${shown.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>العيادة</th><th>الإيميل</th><th>الموبايل</th><th>الباقة</th><th>بينتهي</th><th>المرضى</th><th>آخر استخدام</th><th></th></tr></thead><tbody>
        ${shown.map((r) => `<tr>
          <td><b>${esc(r.name || '')}</b>${r.note ? `<div class="small muted">${esc(r.note)}</div>` : ''}</td>
          <td dir="ltr" class="small">${esc(r.email || '—')}</td>
          <td>${r.phone ? `<a href="${waLink(r.phone, `أهلاً دكتور، بخصوص اشتراك ${APP.name}`)}" target="_blank" rel="noopener" dir="ltr">${esc(r.phone)}</a>` : '—'}</td>
          <td>${PLANS[r.plan] || esc(r.plan || '')}</td>
          <td><div>${r.active_until ? fmtISO(r.active_until) : '—'}</div>${r.st.badge}</td>
          <td>${r.patients ?? 0}</td>
          <td class="small">${r.last_activity ? fmtAgo(r.last_activity) : 'لسه ما استخدمش'}</td>
          <td><div class="row" style="gap:6px;flex-wrap:wrap">
            <button class="btn sm" onclick="adminExtend('${r.id}',1)">+ شهر</button>
            <button class="btn sm" onclick="adminExtend('${r.id}',12)">+ سنة</button>
            <button class="btn sm" onclick="adminEdit('${r.id}')">تعديل</button>
            <button class="btn sm ghost" onclick="adminPassword('${r.id}')">كلمة سر</button>
          </div></td></tr>`).join('')}
      </tbody></table></div>` : '<p class="muted">مفيش عيادات هنا.</p>'}
    </div>
    <div class="card" style="margin-top:16px">
      <h3 style="margin-top:0">رقمك للدكاترة</h3>
      <p class="small muted">بيظهر في صفحة الدخول وفي رسالة «الاشتراك خلص» عشان الدكتور يكلمك واتساب.</p>
      <div class="row" style="gap:8px"><input id="adm_phone" dir="ltr" value="${esc(Cloud.status?.support_phone || '')}" placeholder="01xxxxxxxxx" style="max-width:220px"><button class="btn" onclick="adminSavePhone()">احفظ</button></div>
    </div>`;
}

function fmtISO(iso) { const [y, m, d] = iso.split('-'); return `${+d}/${+m}/${y}`; }
function fmtAgo(ts) {
  const n = Math.floor((Date.now() - new Date(ts)) / 864e5);
  return n <= 0 ? 'النهارده' : n === 1 ? 'إمبارح' : `من ${n} يوم`;
}

const PERIODS = [['trial14', 'تجربة 14 يوم', 'trial'], ['m1', 'شهر', 'monthly'], ['m3', '3 شهور', 'monthly'], ['m6', '6 شهور', 'monthly'], ['y1', 'سنة', 'yearly']];
function periodEnd(key, from) {
  const t = from || cairoToday();
  if (key === 'trial14') { const d = new Date(t + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 14); return d.toISOString().slice(0, 10); }
  return addMonthsISO(t, { m1: 1, m3: 3, m6: 6, y1: 12 }[key]);
}

function adminNewClinic() {
  openModal({
    title: 'عيادة جديدة',
    body: `<div class="form-grid">
      <label class="full">اسم العيادة<input id="an_name"></label>
      <label>إيميل الدكتور<input id="an_email" type="email" dir="ltr" autocomplete="off"></label>
      <label>موبايل الدكتور<input id="an_phone" dir="ltr"></label>
      <label>كلمة السر (8 حروف على الأقل)<input id="an_pass" dir="ltr" autocomplete="new-password"></label>
      <label>الاشتراك<select id="an_period">${PERIODS.map(([k, l]) => `<option value="${k}" ${k === 'm1' ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="full">ملاحظة (ليك إنت)<input id="an_note" placeholder="مثلاً: دفع كاش، اتفقنا على خصم"></label>
    </div>
    <p class="small muted">ابعت للدكتور الإيميل وكلمة السر واللينك. يقدر يغيّر كلمة السر بعدين من «نسيت كلمة السر».</p>`,
    foot: '<button class="btn primary" id="an_go" onclick="adminCreate()">اعمل الحساب</button><button class="btn" onclick="closeModal()">إلغاء</button>',
  });
}
async function adminCreate() {
  const email = val('an_email'), password = document.getElementById('an_pass').value, key = val('an_period');
  if (!/^\S+@\S+\.\S+$/.test(email)) { toast('اكتب إيميل صح'); return; }
  if (password.length < 8) { toast('كلمة السر لازم 8 حروف على الأقل'); return; }
  const plan = PERIODS.find((p) => p[0] === key)[2];
  const btn = $('#an_go'); btn.disabled = true; btn.textContent = 'لحظة…';
  const res = await adminCall({ action: 'create', email, password, clinic_name: val('an_name'), phone: val('an_phone') || null, note: val('an_note') || null, plan, active_until: periodEnd(key) });
  btn.disabled = false; btn.textContent = 'اعمل الحساب';
  if (!res.ok) { toast(adminErr(res.error)); return; }
  closeModal(); toast('العيادة اتعملت ✓'); adminLoad();
}

async function adminCall(body) {
  try {
    const { data, error } = await Cloud.sb.functions.invoke('admin-users', { body });
    if (error) {
      let j = null; try { j = await error.context.json(); } catch (e) { /* */ }
      return { ok: false, error: j?.error || 'network' };
    }
    return data || { ok: false, error: 'network' };
  } catch (e) { return { ok: false, error: 'network' }; }
}
function adminErr(code) {
  return { email_exists: 'الإيميل ده عليه حساب قبل كده', bad_email: 'الإيميل مش مظبوط', short_password: 'كلمة السر لازم 8 حروف على الأقل', not_admin: 'الحساب ده مش أدمن', not_signed_in: 'ادخل تاني بحسابك', network: 'مفيش اتصال بالسيرفر. جرب تاني' }[code] || 'حصلت مشكلة، جرب تاني';
}

async function adminSave(r, patch) {
  const n = { ...r, ...patch };
  const { error } = await Cloud.sb.rpc('admin_update_clinic', { p_id: r.id, p_until: n.active_until, p_plan: n.plan, p_phone: n.phone || null, p_note: n.note || null, p_name: n.name || null });
  if (error) { toast('ما اتحفظش: ' + error.message); return false; }
  return true;
}
async function adminExtend(id, months) {
  const r = ADM.rows.find((x) => x.id === id); if (!r) return;
  // التمديد بيبدأ من آخر الاشتراك الحالي، ولو كان خلص بيبدأ من النهارده
  const from = r.active_until && daysLeft(r.active_until) >= 0 ? r.active_until : cairoToday();
  const until = addMonthsISO(from, months);
  confirmBox(`هتمدّ اشتراك «${r.name}» لحد ${fmtISO(until)}. تمام؟`, async () => {
    if (await adminSave(r, { active_until: until, plan: months >= 12 ? 'yearly' : r.plan === 'trial' ? 'monthly' : r.plan })) { toast('اتمدّ ✓'); adminLoad(); }
  });
}
function adminEdit(id) {
  const r = ADM.rows.find((x) => x.id === id); if (!r) return;
  openModal({
    title: 'تعديل اشتراك ' + esc(r.name || ''),
    body: `<div class="form-grid">
      <label class="full">اسم العيادة<input id="ae_name" value="${esc(r.name || '')}"></label>
      <label>بينتهي يوم<input id="ae_until" type="date" value="${r.active_until || ''}"></label>
      <label>الباقة<select id="ae_plan">${Object.entries(PLANS).map(([k, l]) => `<option value="${k}" ${r.plan === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label>موبايل الدكتور<input id="ae_phone" dir="ltr" value="${esc(r.phone || '')}"></label>
      <label class="full">ملاحظة<input id="ae_note" value="${esc(r.note || '')}"></label>
    </div>
    <p class="small muted">عشان توقف عيادة دلوقتي حالاً، خلّي تاريخ الانتهاء إمبارح. الداتا بتاعتها مش هتتمسح.</p>`,
    foot: '<button class="btn primary" onclick="adminEditSave(\'' + id + '\')">احفظ</button><button class="btn" onclick="closeModal()">إلغاء</button>',
  });
}
async function adminEditSave(id) {
  const r = ADM.rows.find((x) => x.id === id); if (!r) return;
  const until = val('ae_until');
  if (!until) { toast('اختار تاريخ الانتهاء'); return; }
  if (await adminSave(r, { name: val('ae_name'), active_until: until, plan: val('ae_plan'), phone: val('ae_phone'), note: val('ae_note') })) { closeModal(); toast('اتحفظ ✓'); adminLoad(); }
}
function adminPassword(id) {
  const r = ADM.rows.find((x) => x.id === id); if (!r) return;
  openModal({
    title: 'كلمة سر جديدة لـ ' + esc(r.name || ''),
    body: `<p class="small muted">استخدمها لو الدكتور مش عارف يغيّرها بنفسه من «نسيت كلمة السر». الأجهزة اللي داخلة دلوقتي هتفضل داخلة.</p>
      <div class="form-grid"><label class="full">كلمة السر الجديدة<input id="ap_pass" dir="ltr" autocomplete="new-password"></label></div>`,
    foot: `<button class="btn primary" id="ap_go" onclick="adminPasswordSave('${id}')">احفظ</button><button class="btn" onclick="closeModal()">إلغاء</button>`,
  });
}
async function adminPasswordSave(id) {
  const password = document.getElementById('ap_pass').value;
  if (password.length < 8) { toast('كلمة السر لازم 8 حروف على الأقل'); return; }
  $('#ap_go').disabled = true;
  const res = await adminCall({ action: 'password', clinic_id: id, password });
  if (!res.ok) { $('#ap_go').disabled = false; toast(adminErr(res.error)); return; }
  closeModal(); toast('كلمة السر اتغيرت ✓');
}
async function adminSavePhone() {
  const p = val('adm_phone');
  const { error } = await Cloud.sb.rpc('admin_set_support_phone', { p: p || null });
  if (error) { toast('ما اتحفظش'); return; }
  if (Cloud.status) Cloud.status.support_phone = p; Cloud.support = p;
  toast('اتحفظ ✓');
}

/* ---------- ناحية العيادة ---------- */
function supportLine(text) {
  const p = Cloud.support || Cloud.status?.support_phone;
  return p ? `${text} <a href="${waLink(p, `أهلاً، بخصوص ${APP.name}`)}" target="_blank" rel="noopener" dir="ltr">${esc(p)}</a> (واتساب)` : text.replace(/[:،]\s*$/, '');
}
function subExpired() {
  const s = Cloud.status;
  return !!(s && s.clinic_id && !s.is_admin && (!s.active_until || s.active_until < s.today));
}
function renderExpired() {
  closeModal(); closeAdmin();
  document.body.classList.add('locked');
  let root = document.getElementById('loginRoot');
  if (!root) { root = document.createElement('div'); root.id = 'loginRoot'; document.body.appendChild(root); }
  const s = Cloud.status || {};
  root.innerHTML = `<div class="login-wrap"><div class="login-card" style="text-align:center">
    <div class="row" style="justify-content:center;margin-bottom:6px"><div class="brand-logo login-logo">ل</div></div>
    <h2 style="margin:0 0 6px">اشتراك العيادة خلص</h2>
    <p>${s.active_until ? `اشتراك «${esc(s.name || '')}» خلص يوم ${fmtISO(s.active_until)}.` : ''} كل الداتا بتاعتك محفوظة زي ما هي، وهترجع أول ما الاشتراك يتجدد.</p>
    <p>${supportLine('عشان تجدد كلّمنا:')}</p>
    <button class="btn primary" style="width:100%;padding:12px;margin-top:8px" onclick="location.reload()">جددت؟ افتح تاني</button>
    <p class="small" style="margin-top:14px"><a href="#" onclick="cloudSignOut();return false">خروج من حساب العيادة</a></p>
  </div></div>`;
}
function subBannerHTML() {
  const s = Cloud.on && Cloud.status;
  if (!s || s.is_admin || !s.active_until || !can('settings')) return '';
  const n = daysLeft(s.active_until);
  if (n > 7 || n < 0) return '';
  return `<div class="alert-strip" style="margin-bottom:16px">⏳ اشتراك العيادة ${n === 0 ? 'بيخلص النهارده' : `فاضله ${n} يوم`} (لحد ${fmtISO(s.active_until)}). ${supportLine('عشان تجدد كلّمنا:')}</div>`;
}
async function refreshSubStatus() {
  if (!Cloud.sb) return;
  const { data, error } = await Cloud.sb.rpc('my_status');
  if (error || !data) return;
  Cloud.status = data;
  if (subExpired()) renderExpired();
}
