/* ===== تسجيل الدخول، الصلاحيات، وسجل التعديلات =====
   مهم: في النسخة دي الأرقام السرية محفوظة في المتصفح، فهي بتوضّح الفكرة بس ومش حماية حقيقية.
   في النسخة الحقيقية (Supabase) الدخول بيبقى على السيرفر (Supabase Auth)، والصلاحيات بتتطبق
   على قاعدة البيانات نفسها (Row Level Security)، فمحدش يقدر يتخطاها حتى لو فتح أدوات المطوّر. */

const SESSION_KEY = 'lamaa_session';
function currentUser() {
  if (!on('login')) return null;
  const id = localStorage.getItem(SESSION_KEY);
  const u = id && (DB.users || []).find((x) => x.id === id && x.active !== false);
  return u || null;
}
/* لما الدخول مقفول بيرجع «داخل بصفة» القديم (للعرض على الدكاترة) */
function demoRolePerms() {
  if (state.role.startsWith('partner:')) return ROLES.doctor.perms;
  if (state.role === 'reception') return ROLES.reception.perms;
  return ROLES.owner.perms;
}
function currentPerms() {
  if (on('login')) { const u = currentUser(); return u ? ['dashboard', ...u.perms] : []; }
  return ['dashboard', ...demoRolePerms()];
}
/* الدكتور اللي مش معاه «يشوف شغل كل الدكاترة» بيشوف حالاته بس */
function currentDoctorScope() {
  if (on('login')) {
    const u = currentUser();
    return u && u.doctorId && !u.perms.includes('all_doctors') ? u.doctorId : null;
  }
  return state.role.startsWith('partner:') ? state.role.split(':')[1] : null;
}
const actorName = () => (on('login') ? currentUser()?.name || '—' : ({ owner: 'المالك', reception: 'الاستقبال' }[state.role] || doctor(currentDoctorScope())?.name || '—'));

/* ---------- سجل التعديلات ---------- */
function logA(action, detail = '', patientId = null, by = null) {
  if (!on('audit')) return;
  const u = currentUser();
  DB.audit.push({ id: uid(), at: new Date().toISOString(), userId: by ? null : u?.id || null, userName: by || actorName(), action, detail, patientId });
  if (DB.audit.length > 5000) DB.audit.splice(0, DB.audit.length - 5000);
}

/* ---------- شاشة الدخول ---------- */
let loginPick = null;
function renderLogin() {
  document.body.classList.add('locked');
  const users = DB.users.filter((u) => u.active !== false);
  let root = document.getElementById('loginRoot');
  if (!root) { root = document.createElement('div'); root.id = 'loginRoot'; document.body.appendChild(root); }
  const u = loginPick && users.find((x) => x.id === loginPick);
  root.innerHTML = `<div class="login-wrap"><div class="login-card">
    <div class="row" style="justify-content:center;margin-bottom:6px"><div class="brand-logo login-logo">ل</div></div>
    <h2 style="text-align:center;margin:0">${esc(APP.name)}</h2>
    <div class="muted" style="text-align:center;margin-bottom:18px">${esc(DB.clinic.name)}</div>
    ${!u ? `
      <div class="small muted" style="margin-bottom:8px">مين بيدخل؟</div>
      <div class="login-users">${users.map((x) => `<button class="login-user" onclick="loginPick='${x.id}';renderLogin()">
        <span class="avatar">${initials(x.name)}</span><span><b>${esc(x.name)}</b><span class="small muted" style="display:block">${ROLES[x.role]?.label || ''}</span></span></button>`).join('')}</div>
      ${DB.live ? '' : '<p class="small muted" style="margin-top:16px">للتجربة: المالك 1234 · الاستقبال 1111 · الدكاترة الشركاء 2222 و 3333</p>'}
      ${typeof Cloud !== 'undefined' && Cloud.on ? `<p class="small" style="margin-top:14px;text-align:center"><a href="#" onclick="cloudSignOut();return false">خروج من حساب العيادة</a>${Cloud.status?.is_admin ? ' · <a href="#" onclick="openAdmin();return false">لوحة الاشتراكات</a>' : ''}</p>` : ''}`
    : `
      <div class="row" style="margin-bottom:12px"><span class="avatar">${initials(u.name)}</span><b style="flex:1">${esc(u.name)}</b><button class="btn sm ghost" onclick="loginPick=null;renderLogin()">تغيير</button></div>
      <div class="field"><label>الرقم السري</label><input id="pinInp" type="password" inputmode="numeric" autocomplete="off" maxlength="8" style="font-size:22px;text-align:center;letter-spacing:8px"></div>
      <div id="pinErr" class="alert-strip" style="display:none;margin-top:10px"></div>
      <button class="btn primary" style="width:100%;margin-top:14px;padding:11px" onclick="doLogin()">دخول</button>`}
  </div></div>`;
  const inp = document.getElementById('pinInp');
  if (inp) { inp.focus(); inp.onkeydown = (e) => { if (e.key === 'Enter') doLogin(); }; }
}
function doLogin() {
  const u = DB.users.find((x) => x.id === loginPick);
  if (!u || val('pinInp') !== String(u.pin)) {
    const e = $('#pinErr'); e.textContent = 'الرقم السري غلط'; e.style.display = 'block'; $('#pinInp').value = ''; return;
  }
  localStorage.setItem(SESSION_KEY, u.id);
  loginPick = null;
  document.body.classList.remove('locked');
  document.getElementById('loginRoot')?.remove();
  logA('دخول', '');
  saveDB(); renderSidebarFoot(); route();
  toast(`أهلاً ${u.name}`);
}
function logout() {
  logA('خروج', '');
  saveDB();
  localStorage.removeItem(SESSION_KEY);
  closeModal();
  route();
}
/* تحت في القائمة: لو الدخول شغال بيظهر اسم الموظف وزرار خروج، لو مقفول بيظهر «داخل بصفة» القديم */
function renderSidebarFoot() {
  const foot = document.querySelector('.sidebar-foot');
  if (!foot) return;
  if (on('login')) {
    const u = currentUser();
    foot.innerHTML = u ? `<div class="row" style="gap:8px"><span class="avatar" style="width:30px;height:30px;font-size:13px">${initials(u.name)}</span>
      <div style="flex:1;min-width:0"><b style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(u.name)}</b><span style="opacity:.7">${ROLES[u.role]?.label || ''}</span></div>
      <button class="btn sm" style="background:transparent;color:#fff;border-color:rgba(255,255,255,.3)" onclick="logout()">خروج</button></div>
      ${DB.live ? '' : '<div style="margin-top:8px;opacity:.6">نسخة مبدئية — البيانات تجريبية</div>'}` : '';
  } else {
    foot.innerHTML = `<div>داخل بصفة:</div><select id="roleSelect"></select>${DB.live ? '' : '<div style="margin-top:8px;opacity:.6">نسخة مبدئية — البيانات تجريبية</div>'}`;
    initRoles();
  }
}

/* =========================================================
   الإعدادات ← الموظفين والصلاحيات
   ========================================================= */
function settingsStaff(el) {
  el.innerHTML = `
    ${!on('login') ? `<div class="alert-strip" style="margin-bottom:12px;background:var(--warn-bg);color:var(--warn-fg);border-color:transparent">تسجيل الدخول مقفول دلوقتي من «الميزات»، فالصلاحيات دي مش متطبقة. افتحه عشان كل موظف يدخل برقمه.</div>` : ''}
    <div class="card"><div class="card-head"><h3>الموظفين</h3><button class="btn primary sm" onclick="openUserForm()">+ موظف</button></div>
      <div class="table-wrap"><table class="tbl"><thead><tr><th>الاسم</th><th>الدور</th><th>مربوط بدكتور</th><th>الصلاحيات</th><th>الحالة</th><th></th></tr></thead><tbody>
      ${DB.users.map((u) => `<tr>
        <td class="bold">${esc(u.name)}</td><td>${badge(ROLES[u.role]?.label || u.role, 'gray')}</td>
        <td>${u.doctorId ? esc(doctor(u.doctorId)?.name || '') : '<span class="muted">—</span>'}</td>
        <td class="small muted">${u.perms.length} من ${Object.keys(PERMS).length}</td>
        <td>${u.active === false ? badge('موقوف', 'bad') : badge('شغال', 'good')}</td>
        <td><button class="btn sm" onclick="openUserForm('${u.id}')">تعديل</button></td></tr>`).join('')}
      </tbody></table></div>
      <p class="small muted">الدكتور اللي مش معاه «يشوف شغل كل الدكاترة» بيشوف مرضاه ومواعيده ونسبته بس.</p>
    </div>`;
}
function openUserForm(id) {
  const u = id ? DB.users.find((x) => x.id === id) : { name: '', role: 'reception', doctorId: null, pin: '', perms: [...ROLES.reception.perms], active: true };
  openModal({
    title: id ? 'تعديل موظف' : 'موظف جديد', wide: true,
    body: `<div class="form-grid">
      <div class="field"><label>الاسم</label><input id="u_name" value="${esc(u.name)}"></div>
      <div class="field"><label>الدور</label><select id="u_role" onchange="pickRolePerms(this.value)">${Object.entries(ROLES).map(([k, r]) => `<option value="${k}" ${k === u.role ? 'selected' : ''}>${r.label}</option>`).join('')}</select></div>
      <div class="field"><label>الرقم السري (4 أرقام أو أكتر)</label><input id="u_pin" inputmode="numeric" value="${esc(u.pin)}"></div>
      <div class="field"><label>مربوط بدكتور؟</label><select id="u_doc"><option value="">لأ</option>${DB.doctors.map((d) => `<option value="${d.id}" ${d.id === u.doctorId ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</select></div>
      <div class="field full"><label>الصلاحيات</label>
        <div class="perm-grid">${Object.entries(PERMS).map(([k, l]) => `<label class="perm"><input type="checkbox" class="u_perm" value="${k}" ${u.perms.includes(k) ? 'checked' : ''}> ${l}</label>`).join('')}</div>
      </div>
      <label class="full row"><input type="checkbox" id="u_active" ${u.active !== false ? 'checked' : ''}> الحساب شغال</label>
    </div><div id="u_err" class="alert-strip" style="display:none;margin-top:12px"></div>`,
    foot: `<button class="btn" onclick="closeModal()">إلغاء</button><button class="btn primary" onclick="saveUser('${id || ''}')">حفظ</button>`,
  });
}
function pickRolePerms(role) {
  const ps = ROLES[role].perms;
  document.querySelectorAll('.u_perm').forEach((c) => { c.checked = ps.includes(c.value); });
}
function saveUser(id) {
  const err = (m) => { const e = $('#u_err'); e.textContent = m; e.style.display = 'block'; };
  const name = val('u_name'), pin = val('u_pin');
  if (!name) return err('اكتب الاسم');
  if (!/^\d{4,8}$/.test(pin)) return err('الرقم السري لازم يكون من 4 لـ 8 أرقام');
  if (DB.users.some((x) => x.pin === pin && x.id !== id)) return err('الرقم السري ده مستخدم لموظف تاني، اختار غيره');
  const perms = [...document.querySelectorAll('.u_perm:checked')].map((c) => c.value);
  const data = { name, role: val('u_role'), pin, doctorId: val('u_doc') || null, perms, active: $('#u_active').checked };
  const me = currentUser();
  if (id && me && id === me.id && (!data.perms.includes('settings') || !data.active)) return err('ماينفعش تشيل صلاحية الإعدادات أو توقف حسابك انت');
  const owners = DB.users.filter((x) => x.id !== id && x.active !== false && x.perms.includes('settings'));
  if (!owners.length && (!data.perms.includes('settings') || !data.active)) return err('لازم يفضل موظف واحد على الأقل معاه صلاحية الإعدادات');
  if (id) { Object.assign(DB.users.find((x) => x.id === id), data); logA('تعديل موظف', name); }
  else { DB.users.push({ id: uid(), ...data }); logA('إضافة موظف', name); }
  closeModal(); rerender(); renderSidebarFoot(); toast('اتحفظ ✓');
}

/* =========================================================
   الإعدادات ← الميزات
   ========================================================= */
function settingsFeatures(el) {
  const f = DB.settings.features;
  el.innerHTML = `<div class="card"><h3>الميزات</h3>
    <p class="muted" style="margin-top:-6px">اقفل أي حاجة العيادة مش محتاجاها، والشاشة بتاعتها تختفي. البيانات مش بتتمسح، ولو فتحتها تاني بترجع زي ما هي.</p>
    ${Object.entries(FEATURES).map(([k, x]) => `<label class="feature-row">
      <span style="flex:1"><b>${x.label}</b><span class="small muted" style="display:block">${x.hint}</span></span>
      <span class="switch"><input type="checkbox" ${f[k] !== false ? 'checked' : ''} onchange="toggleFeature('${k}',this.checked)"><i></i></span></label>`).join('')}
  </div>`;
}
function toggleFeature(k, v) {
  if (k === 'login' && v && !DB.users.some((u) => u.active !== false && u.perms.includes('settings'))) { toast('لازم يبقى فيه موظف معاه صلاحية الإعدادات الأول'); rerender(); return; }
  if (k === 'login' && v && !currentUser()) {
    // أول ما الدخول يتفتح بنسجّل دخول المالك عشان مايتقفلش برا
    const owner = DB.users.find((u) => u.active !== false && u.perms.includes('settings'));
    localStorage.setItem(SESSION_KEY, owner.id);
  }
  logA(v ? 'تشغيل ميزة' : 'قفل ميزة', FEATURES[k].label);
  DB.settings.features[k] = v;
  saveDB(); renderSidebarFoot(); route();
  toast(`${FEATURES[k].label}: ${v ? 'اشتغلت' : 'اتقفلت'}`);
}

/* =========================================================
   الإعدادات ← سجل التعديلات
   ========================================================= */
const auditFilter = { user: '', q: '', from: '', to: '' };
function settingsAudit(el) {
  const names = [...new Set(DB.audit.map((a) => a.userName))];
  el.innerHTML = `<div class="card">
    <div class="row" style="margin-bottom:12px">
      <select class="btn" onchange="auditFilter.user=this.value;renderAuditRows()"><option value="">كل الناس</option>${names.map((n) => `<option ${n === auditFilter.user ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
      <input type="date" class="btn" value="${auditFilter.from}" onchange="auditFilter.from=this.value;renderAuditRows()" title="من">
      <input type="date" class="btn" value="${auditFilter.to}" onchange="auditFilter.to=this.value;renderAuditRows()" title="لحد">
      <input class="btn" style="flex:1;min-width:160px;text-align:start" placeholder="دوّر في السجل…" value="${esc(auditFilter.q)}" oninput="auditFilter.q=this.value;renderAuditRows()">
    </div>
    <div class="table-wrap"><table class="tbl"><thead><tr><th>الوقت</th><th>مين</th><th>عمل إيه</th><th>التفاصيل</th><th>المريض</th></tr></thead><tbody id="auditRows"></tbody></table></div>
    <p class="small muted">السجل ده للقراية بس، محدش يقدر يعدّل فيه أو يمسحه من السيستم.</p>
  </div>`;
  renderAuditRows();
}
function renderAuditRows() {
  const f = auditFilter, q = f.q.trim();
  const rows = DB.audit.filter((a) => (!f.user || a.userName === f.user) && (!f.from || a.at.slice(0, 10) >= f.from) && (!f.to || a.at.slice(0, 10) <= f.to)
    && (!q || (a.action + ' ' + a.detail + ' ' + (patient(a.patientId)?.name || '')).includes(q))).slice(-400).reverse();
  const el = $('#auditRows'); if (!el) return;
  el.innerHTML = rows.map((a) => {
    const d = new Date(a.at);
    return `<tr><td class="small num" style="white-space:nowrap">${fmtShort(toISO(d))} ${pad(d.getHours())}:${pad(d.getMinutes())}</td><td>${esc(a.userName)}</td><td class="bold">${esc(a.action)}</td><td class="small">${esc(a.detail)}</td>
      <td>${a.patientId && patient(a.patientId) ? `<a href="#/patient/${a.patientId}">${esc(patient(a.patientId).name)}</a>` : ''}</td></tr>`;
  }).join('') || '<tr><td colspan="5" class="empty">مفيش حاجة متسجلة لسه. أي تعديل هيتسجل هنا من دلوقتي.</td></tr>';
}
