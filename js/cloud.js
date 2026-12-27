/* =========================================================
   Supabase: الحفظ على السيرفر والمزامنة بين الأجهزة
   - كل عنصر (مريض، موعد، فاتورة...) صف في جدول records، والعيادة ما تشوفش غير صفوفها (RLS).
   - الجهاز بيحتفظ بنسخة في localStorage عشان يفتح بسرعة ويشتغل لو النت قطع شوية.
   - كل حفظ بيبعت اللي اتغير بس، وكل 15 ثانية بيجيب اللي اتغير من الأجهزة التانية.
   - الأشعة والصور في Storage (مجلد لكل عيادة)، ونسخة منها على الجهاز.
   جوه معاينة Claude السيستم بيفضل محلي (المعاينة ممنوع تكلم سيرفرات بره).
   ========================================================= */
const SUPA = {
  url: 'https://ihesqisnmylzlchufzvh.supabase.co',
  key: 'sb_publishable_G_ZrP-FGO-GZu7WYAiqUSg_b4gdMzXV',
  lib: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js',
};
const MAP_KEYS = ['teeth', 'closings']; // أوبجكت مقسوم: صف لكل مريض / لكل يوم
const SNAP_KEY = 'lamaa_cloud_snap', PULL_KEY = 'lamaa_cloud_pull';

const Cloud = {
  on: false, sb: null, clinicId: null, user: null,
  snap: {}, lastPull: null, timer: null, pushing: false, again: false, online: true, pendingRender: false,

  wanted() { try { return window.self === window.top && /^https?:$/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname) || /[?&]cloud=1/.test(location.search); } catch (e) { return false; } },

  loadLib() {
    if (window.supabase) return Promise.resolve();
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = SUPA.lib; s.onload = res; s.onerror = () => rej(new Error('lib')); document.head.appendChild(s); });
  },

  /* الصفوف اللي بتمثل الداتا الحالية: key → {coll,id,data} */
  rowsOf(db) {
    const out = {};
    for (const [k, v] of Object.entries(db)) {
      if (Array.isArray(v)) {
        for (const it of v) { if (!it || typeof it !== 'object') continue; if (!it.id) it.id = uid(); out[`${k}|${it.id}`] = { coll: k, id: String(it.id), data: it }; }
      } else if (MAP_KEYS.includes(k) && v && typeof v === 'object') {
        for (const [id, d] of Object.entries(v)) out[`${k}|${id}`] = { coll: k, id, data: d };
      } else {
        out[`_meta|${k}`] = { coll: '_meta', id: k, data: v };
      }
    }
    return out;
  },
  /* بناء DB من الصفوف */
  dbFromRows(rows) {
    const db = {};
    for (const r of rows) {
      if (r.deleted) continue;
      if (r.coll === '_meta') db[r.id] = r.data;
      else if (MAP_KEYS.includes(r.coll)) { (db[r.coll] = db[r.coll] || {})[r.id] = r.data; }
      else (db[r.coll] = db[r.coll] || []).push(r.data);
    }
    MAP_KEYS.forEach((k) => { db[k] = db[k] || {}; });
    return db;
  },
  saveSnap() { try { localStorage.setItem(SNAP_KEY, JSON.stringify({ c: this.clinicId, s: this.snap })); localStorage.setItem(PULL_KEY, this.lastPull || ''); } catch (e) { /* */ } },

  async fetchAll(since = null) {
    const all = []; const page = 1000;
    for (let from = 0; ; from += page) {
      let q = this.sb.from('records').select('coll,id,data,deleted,updated_at').eq('clinic_id', this.clinicId).order('updated_at', { ascending: true }).range(from, from + page - 1);
      if (since) q = q.gt('updated_at', since);
      const { data, error } = await q;
      if (error) throw error;
      all.push(...data);
      if (data.length < page) break;
    }
    return all;
  },

  /* أول تحميل بعد الدخول */
  async loadInitial() {
    const rows = await this.fetchAll();
    this.lastPull = rows.reduce((m, r) => (r.updated_at > m ? r.updated_at : m), '') || null;
    this.snap = {};
    for (const r of rows) if (!r.deleted) this.snap[`${r.coll}|${r.id}`] = JSON.stringify(r.data);
    return rows;
  },

  schedule() {
    if (!this.on) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.push(), 700);
  },

  async push() {
    if (!this.on) return;
    if (this.pushing) { this.again = true; return; }
    this.pushing = true;
    try {
      const cur = this.rowsOf(DB), up = [], keys = [];
      for (const [k, r] of Object.entries(cur)) { const s = JSON.stringify(r.data); if (this.snap[k] !== s) { up.push({ clinic_id: this.clinicId, coll: r.coll, id: r.id, data: r.data, deleted: false }); keys.push([k, s]); } }
      for (const k of Object.keys(this.snap)) if (!cur[k]) { const [coll, id] = [k.slice(0, k.indexOf('|')), k.slice(k.indexOf('|') + 1)]; up.push({ clinic_id: this.clinicId, coll, id, data: JSON.parse(this.snap[k]), deleted: true }); /* بنسيب آخر نسخة عشان لو اتمسحت بالغلط نرجّعها */ keys.push([k, null]); }
      for (let i = 0; i < up.length; i += 500) {
        const { error } = await this.sb.from('records').upsert(up.slice(i, i + 500), { onConflict: 'clinic_id,coll,id' });
        if (error) throw error;
      }
      keys.forEach(([k, s]) => { if (s === null) delete this.snap[k]; else this.snap[k] = s; });
      if (up.length) this.saveSnap();
      this.setStatus(true);
    } catch (e) {
      this.setStatus(false);
      clearTimeout(this.timer); this.timer = setTimeout(() => this.push(), 8000);
    } finally {
      this.pushing = false;
      if (this.again) { this.again = false; this.schedule(); }
    }
  },
  async pushNow() { clearTimeout(this.timer); await this.push(); },

  /* جيب اللي اتغير من الأجهزة التانية */
  async pull() {
    if (!this.on || this.pushing) return;
    try {
      const rows = await this.fetchAll(this.lastPull);
      if (!rows.length) { this.setStatus(true); return; }
      const cur = this.rowsOf(DB);
      let changed = false;
      for (const r of rows) {
        if (r.updated_at > (this.lastPull || '')) this.lastPull = r.updated_at;
        const k = `${r.coll}|${r.id}`;
        const localDirty = cur[k] ? JSON.stringify(cur[k].data) !== this.snap[k] : this.snap[k] !== undefined;
        if (localDirty) continue; // تعديل على الجهاز ده لسه ما اتبعتش: هو اللي يكسب
        if (r.deleted) { if (cur[k]) { this.removeLocal(r.coll, r.id); changed = true; } delete this.snap[k]; continue; }
        const s = JSON.stringify(r.data);
        if (this.snap[k] === s) continue;
        this.applyLocal(r.coll, r.id, r.data); this.snap[k] = s; changed = true;
      }
      this.saveSnap();
      this.setStatus(true);
      if (changed) {
        try { localStorage.setItem(APP.storageKey, JSON.stringify(DB)); } catch (e) { /* */ }
        if (document.querySelector('#modalRoot .modal')) this.pendingRender = true; else { renderSidebarFoot(); rerender(); }
      }
    } catch (e) { this.setStatus(false); }
  },
  applyLocal(coll, id, data) {
    if (coll === '_meta') { DB[id] = data; return; }
    if (MAP_KEYS.includes(coll)) { (DB[coll] = DB[coll] || {})[id] = data; return; }
    const arr = DB[coll] = DB[coll] || [];
    const i = arr.findIndex((x) => String(x.id) === id);
    if (i >= 0) arr[i] = data; else arr.push(data);
  },
  removeLocal(coll, id) {
    if (coll === '_meta') { delete DB[id]; return; }
    if (MAP_KEYS.includes(coll)) { if (DB[coll]) delete DB[coll][id]; return; }
    if (DB[coll]) DB[coll] = DB[coll].filter((x) => String(x.id) !== id);
  },

  setStatus(ok) {
    this.online = ok;
    const el = document.getElementById('cloudDot');
    if (el) { el.className = 'cloud-dot ' + (ok ? 'ok' : 'off'); el.title = ok ? 'متزامن مع السيرفر' : 'مفيش اتصال بالسيرفر. الشغل بيتحفظ على الجهاز وهيتبعت لما النت يرجع'; }
  },

  /* الملفات */
  path(id) { return `${this.clinicId}/${id}`; },
  async uploadFile(id, blob) { const { error } = await this.sb.storage.from('files').upload(this.path(id), blob, { upsert: true, contentType: blob.type || 'application/octet-stream' }); if (error) throw error; },
  async downloadFile(id) { const { data, error } = await this.sb.storage.from('files').download(this.path(id)); if (error) return null; return data; },
  async removeFile(id) { await this.sb.storage.from('files').remove([this.path(id)]); },

};

/* ---------- شاشة دخول العيادة (مرة واحدة على كل جهاز) ---------- */
let cloudMode = 'in';
function renderCloudGate(msg = '') {
  document.body.classList.add('locked');
  let root = document.getElementById('loginRoot');
  if (!root) { root = document.createElement('div'); root.id = 'loginRoot'; document.body.appendChild(root); }
  const up = cloudMode === 'up';
  if (cloudMode === 'forgot' || cloudMode === 'newpass') { root.innerHTML = forgotHTML(msg); return; }
  root.innerHTML = `<div class="login-wrap"><div class="login-card">
    <div class="row" style="justify-content:center;margin-bottom:6px"><div class="brand-logo login-logo">ل</div></div>
    <h2 style="text-align:center;margin:0">${esc(APP.name)}</h2>
    <div class="muted" style="text-align:center;margin-bottom:18px">${up ? 'حساب جديد للعيادة' : 'دخول العيادة على الجهاز ده'}</div>
    <form onsubmit="event.preventDefault();cloudAuth()">
      <div class="form-grid">
        ${up ? '<label class="full">اسم العيادة<input id="cg_clinic" autocomplete="organization"></label>' : ''}
        <label class="full">إيميل العيادة<input id="cg_email" type="email" autocomplete="username" dir="ltr"></label>
        <label class="full">الباسورد<input id="cg_pass" type="password" autocomplete="${up ? 'new-password' : 'current-password'}" dir="ltr"></label>
      </div>
      ${msg ? `<div class="alert-strip" style="margin-top:12px">${msg}</div>` : ''}
      <button class="btn primary" id="cg_go" style="width:100%;padding:12px;margin-top:14px">${up ? 'اعمل الحساب' : 'دخول'}</button>
    </form>
    ${up ? '' : `<p class="small" style="margin-top:10px;text-align:center"><a href="#" onclick="cloudMode='forgot';renderCloudGate();return false">نسيت كلمة السر؟</a></p>`}
    <p class="small muted" style="margin-top:14px;text-align:center">${supportLine('لسه ما عندكش حساب؟ الحسابات بنعملها إحنا، كلّمنا:')}</p>
    <p class="small muted" style="text-align:center">الدخول ده مرة واحدة على كل جهاز. بعده كل موظف بيدخل برقمه السري.</p>
  </div></div>`;
}
async function cloudAuth() {
  const email = val('cg_email'), password = document.getElementById('cg_pass').value;
  if (!email || password.length < 8) { renderCloudGateKeep('اكتب الإيميل، والباسورد 8 حروف على الأقل'); return; }
  const btn = $('#cg_go'); btn.disabled = true; btn.textContent = 'لحظة…';
  try {
    if (cloudMode === 'up') {
      const { data, error } = await Cloud.sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } });
      if (error) throw error;
      localStorage.setItem('lamaa_new_clinic', val('cg_clinic') || '');
      if (!data.session) { cloudMode = 'in'; renderCloudGate('بعتنالك إيميل تأكيد. افتحه ودوس على اللينك، وبعدين ادخل هنا بنفس الإيميل والباسورد.'); return; }
    } else {
      const { error } = await Cloud.sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
    }
    await cloudStart();
  } catch (e) {
    const m = String(e && e.message || '');
    renderCloudGateKeep(/Invalid login/i.test(m) ? 'الإيميل أو الباسورد غلط' : /not confirmed/i.test(m) ? 'لسه ما أكدتش الإيميل. افتح رسالة التأكيد ودوس على اللينك' : /registered|exists/i.test(m) ? 'الإيميل ده عليه حساب. ادخل بيه' : /fetch|network/i.test(m) ? 'مفيش نت. اتأكد من الاتصال وجرب تاني' : 'حصلت مشكلة: ' + esc(m));
  }
}
/* نسيت كلمة السر: لينك على الإيميل، يفتح السيستم على شاشة كلمة سر جديدة */
function forgotHTML(msg) {
  const np = cloudMode === 'newpass';
  return `<div class="login-wrap"><div class="login-card">
    <div class="row" style="justify-content:center;margin-bottom:6px"><div class="brand-logo login-logo">ل</div></div>
    <h2 style="text-align:center;margin:0">${np ? 'كلمة سر جديدة' : 'نسيت كلمة السر'}</h2>
    <div class="muted" style="text-align:center;margin-bottom:18px">${np ? 'اكتب كلمة السر الجديدة لحساب العيادة' : 'اكتب إيميل العيادة، وهنبعتلك عليه لينك تغيّر بيه كلمة السر'}</div>
    <form onsubmit="event.preventDefault();${np ? 'saveNewPass()' : 'sendReset()'}"><div class="form-grid">
      ${np ? `<label class="full">كلمة السر الجديدة<input id="np1" type="password" autocomplete="new-password" dir="ltr"></label>
        <label class="full">اكتبها تاني<input id="np2" type="password" autocomplete="new-password" dir="ltr"></label>`
      : '<label class="full">إيميل العيادة<input id="cg_email" type="email" autocomplete="username" dir="ltr"></label>'}
    </div>
    ${msg ? `<div class="alert-strip" style="margin-top:12px">${msg}</div>` : ''}
    <button class="btn primary" id="cg_go" style="width:100%;padding:12px;margin-top:14px">${np ? 'احفظ وادخل' : 'ابعت اللينك'}</button></form>
    ${np ? '' : `<p class="small" style="margin-top:14px;text-align:center"><a href="#" onclick="cloudMode='in';renderCloudGate();return false">رجوع للدخول</a></p>`}
  </div></div>`;
}
async function sendReset() {
  const email = val('cg_email');
  if (!/^\S+@\S+\.\S+$/.test(email)) { renderCloudGateKeep('اكتب الإيميل صح'); return; }
  const btn = $('#cg_go'); btn.disabled = true; btn.textContent = 'لحظة…';
  const { error } = await Cloud.sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
  if (error && /rate|seconds/i.test(error.message)) { renderCloudGateKeep('طلبت لينك من شوية. استنى دقيقة وجرب تاني'); return; }
  if (error && /fetch|network/i.test(error.message)) { renderCloudGateKeep('مفيش نت. اتأكد من الاتصال وجرب تاني'); return; }
  // نفس الرسالة سواء الإيميل عليه حساب ولا لأ، عشان محدش يعرف مين مشترك
  renderCloudGateKeep('لو الإيميل ده عليه حساب، هيوصله لينك خلال دقايق. افتحه من نفس الجهاز ده. لو ما لقيتوش بص في الـ Spam.');
}
async function saveNewPass() {
  const a = document.getElementById('np1').value, b = document.getElementById('np2').value;
  if (a.length < 8) { renderCloudGate('كلمة السر لازم تكون 8 حروف على الأقل'); return; }
  if (a !== b) { renderCloudGate('الكلمتين مش زي بعض'); return; }
  const btn = $('#cg_go'); btn.disabled = true; btn.textContent = 'لحظة…';
  const { error } = await Cloud.sb.auth.updateUser({ password: a });
  if (error) { renderCloudGate(/expired|invalid|session/i.test(error.message) ? 'اللينك ده خلص. اطلب لينك جديد.' : 'حصلت مشكلة: ' + esc(error.message)); if (/expired|invalid|session/i.test(error.message)) cloudMode = 'forgot'; return; }
  cloudMode = 'in';
  history.replaceState(null, '', location.pathname + '#/dashboard');
  await cloudStart();
  toast('كلمة السر اتغيرت ✓');
}
function renderCloudGateKeep(msg) { const e = val('cg_email'), c = val('cg_clinic'); renderCloudGate(msg); if ($('#cg_email')) $('#cg_email').value = e; if ($('#cg_clinic')) $('#cg_clinic').value = c; }

/* بعد الدخول: هات العيادة والداتا */
async function cloudStart() {
  const { data: { session } } = await Cloud.sb.auth.getSession();
  if (!session) { renderCloudGate(); return; }
  Cloud.user = session.user;
  let { data: cid, error } = await Cloud.sb.rpc('my_clinic');
  if (error) throw error;
  let fresh = false;
  if (!cid) {
    const name = localStorage.getItem('lamaa_new_clinic') || 'عيادتي';
    ({ data: cid, error } = await Cloud.sb.rpc('create_clinic', { clinic_name: name }));
    if (error) throw error;
    fresh = true;
  }
  Cloud.clinicId = cid;
  ({ data: Cloud.status } = await Cloud.sb.rpc('my_status'));
  saveStatus();
  if (subExpired()) { renderExpired(); return; }
  let saved = null; try { saved = JSON.parse(localStorage.getItem(SNAP_KEY) || 'null'); } catch (e) { saved = null; }
  const rows = await Cloud.loadInitial();
  const hasData = rows.some((r) => !r.deleted && r.coll === 'users');
  if (hasData) {
    // لو في تعديلات على الجهاز ده ما اتبعتتش قبل ما يتقفل، رجّعها
    let local = null; try { local = JSON.parse(localStorage.getItem(APP.storageKey) || 'null'); } catch (e) { local = null; }
    DB = Cloud.dbFromRows(rows);
    if (local && saved && saved.c === cid) {
      const lr = Cloud.rowsOf(local), cr = Cloud.rowsOf(DB);
      for (const [k, r] of Object.entries(lr)) { const s = JSON.stringify(r.data); if (s !== saved.s[k] && JSON.stringify(cr[k]?.data) === Cloud.snap[k]) Cloud.applyLocal(r.coll, r.id, r.data); }
      for (const k of Object.keys(saved.s)) if (!lr[k] && cr[k] && JSON.stringify(cr[k].data) === saved.s[k]) Cloud.removeLocal(cr[k].coll, cr[k].id);
    }
    finishCloudBoot();
    return;
  }
  // عيادة جديدة على السيرفر: نرفع الداتا اللي على الجهاز، أو نبدأ فاضي
  showFirstUpload(fresh);
}
function showFirstUpload() {
  let local = null; try { local = JSON.parse(localStorage.getItem(APP.storageKey) || 'null'); } catch (e) { local = null; }
  const real = local && local.live;
  const root = document.getElementById('loginRoot');
  root.innerHTML = `<div class="login-wrap"><div class="login-card">
    <h2 style="margin:0 0 8px">حساب العيادة جاهز ✓</h2>
    ${real ? `<p>على الجهاز ده داتا عيادة <b>${esc(local.clinic?.name || '')}</b>: ${local.patients?.length || 0} مريض و${local.appointments?.length || 0} موعد. نرفعها على السيرفر؟</p>
      <button class="btn primary" style="width:100%;padding:12px" onclick="firstUpload('local')">⬆ ارفع الداتا دي</button>`
    : `<p>هنبدأ بالداتا التجريبية عشان تتفرج، ولما تكون جاهز تدوس «ابدأ عيادتك» من الشاشة الرئيسية.</p>
      <button class="btn primary" style="width:100%;padding:12px" onclick="firstUpload('demo')">يلا</button>`}
    <p class="small muted" style="margin-top:12px">عندك ملف نسخة احتياطية؟ <a href="#" onclick="firstUpload('file');return false">ارفع منه</a></p>
  </div></div>`;
}
async function firstUpload(kind) {
  if (kind === 'file') {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = async () => { try { const d = JSON.parse(await inp.files[0].text()); if (d.app !== 'lamaa') throw 0; DB = d.db; ensureSchema(); await uploadAllLocal(d.files || {}); finishCloudBoot(); } catch (e) { toast('الملف ده مش نسخة احتياطية من لمعة'); } };
    inp.click(); return;
  }
  if (kind === 'local') { loadDB(); } else { DB = seed(); ensureSchema(); }
  await uploadAllLocal(null);
  finishCloudBoot();
}
async function uploadAllLocal(files) {
  const root = document.getElementById('loginRoot');
  if (root) root.innerHTML = '<div class="login-wrap"><div class="login-card"><h2>بيرفع…</h2><p class="muted" id="upProg">الداتا</p></div></div>';
  Cloud.on = true; Cloud.snap = {};
  await Cloud.pushNow();
  let n = 0;
  for (const a of DB.attachments || []) {
    try {
      let b = files && files[a.id] ? b64ToBlob(files[a.id].data, files[a.id].type) : await IDB.get(a.id);
      if (!b) continue;
      await IDB.put(a.id, b).catch(() => {});
      await Cloud.uploadFile(a.id, b); n++;
      const p = document.getElementById('upProg'); if (p) p.textContent = `الصور: ${n} من ${DB.attachments.length}`;
    } catch (e) { /* يتكمل */ }
  }
}
function finishCloudBoot() {
  Cloud.on = true;
  ensureSchema();
  try { localStorage.setItem(APP.storageKey, JSON.stringify(DB)); } catch (e) { /* */ }
  Cloud.saveSnap();
  document.getElementById('loginRoot')?.remove();
  document.body.classList.remove('locked');
  bootApp();
  startSync();
}
const STATUS_KEY = 'lamaa_cloud_status';
function saveStatus() { try { localStorage.setItem(STATUS_KEY, JSON.stringify(Cloud.status || null)); } catch (e) { /* */ } }
let syncStarted = false;
function startSync() {
  Cloud.push();
  Cloud.pull();
  if (syncStarted) return;
  syncStarted = true;
  setInterval(() => Cloud.pull(), 15000);
  setInterval(refreshSubStatus, 30 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) Cloud.pull(); });
  window.addEventListener('online', () => { Cloud.push(); Cloud.pull(); });
  // لو في شاشة مفتوحة وقت ما الداتا اتغيرت، حدّث بعد ما تتقفل
  new MutationObserver(() => { if (Cloud.pendingRender && !document.querySelector('#modalRoot .modal')) { Cloud.pendingRender = false; renderSidebarFoot(); rerender(); } }).observe(document.getElementById('modalRoot'), { childList: true });
}

/* فتح سريع: الجهاز ده داخل قبل كده، فبنفتح باللي عليه فوراً، وبعدين نكمّل مع السيرفر في الخلفية */
function tryFastBoot() {
  if (/type=recovery|error_description=/.test(location.hash)) return false;
  try {
    const saved = JSON.parse(localStorage.getItem(SNAP_KEY) || 'null');
    const hasSession = Object.keys(localStorage).some((k) => /^sb-.*-auth-token$|^mock_sess$/.test(k));
    if (!saved || !saved.c || !hasSession || !localStorage.getItem(APP.storageKey)) return false;
    Cloud.status = JSON.parse(localStorage.getItem(STATUS_KEY) || 'null');
    if (!Cloud.status || subExpired()) return false;
    Cloud.clinicId = saved.c; Cloud.snap = saved.s || {}; Cloud.lastPull = localStorage.getItem(PULL_KEY) || null;
    loadDB();
    document.getElementById('loginRoot')?.remove(); document.body.classList.remove('locked');
    bootApp();
    return true;
  } catch (e) { return false; }
}
async function fastBootSync() {
  try {
    await Cloud.loadLib();
    if (!Cloud.sb) Cloud.sb = window.supabase.createClient(SUPA.url, SUPA.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    const { data: { session } } = await Cloud.sb.auth.getSession();
    if (!session) { renderCloudGate('الدخول خلص على الجهاز ده. ادخل تاني بإيميل العيادة.'); return; }
    Cloud.user = session.user;
    const { data: st, error } = await Cloud.sb.rpc('my_status');
    if (error) throw error;
    Cloud.status = st; saveStatus();
    if (subExpired()) { renderExpired(); return; }
    if (!st || st.clinic_id !== Cloud.clinicId) { await cloudStart(); return; }
    Cloud.on = true;
    startSync();
    renderSidebarFoot(); if (!document.querySelector('#modalRoot .modal')) route();
  } catch (e) {
    // مفيش نت: كمّل باللي على الجهاز وجرب تاني بعد شوية
    Cloud.setStatus(false);
    setTimeout(fastBootSync, 15000);
  }
}

async function cloudBoot() {
  if (tryFastBoot()) { Cloud.setStatus(false); fastBootSync(); return; }
  renderCloudGate();
  $('#cg_go').disabled = true;
  try {
    const h = location.hash; // لازم نقراه قبل ما المكتبة تمسحه
    let recovery = /type=recovery/.test(h);
    await Cloud.loadLib();
    Cloud.sb = window.supabase.createClient(SUPA.url, SUPA.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    Cloud.sb.auth.onAuthStateChange((ev) => { if (ev === 'PASSWORD_RECOVERY') recovery = true; });
    // رقم التواصل اللي بيظهر في صفحة الدخول
    Cloud.sb.from('app_settings').select('support_phone').maybeSingle().then(({ data }) => { if (data?.support_phone) { Cloud.support = data.support_phone; if (cloudMode === 'in' && document.getElementById('cg_email') && !val('cg_email')) renderCloudGate(); } }, () => {});
    $('#cg_go') && ($('#cg_go').disabled = false);
    if (/error_description=/.test(h)) { history.replaceState(null, '', location.pathname); cloudMode = 'forgot'; renderCloudGate('اللينك ده خلص أو اتستخدم قبل كده. اطلب لينك جديد.'); return; }
    const { data: { session } } = await Cloud.sb.auth.getSession();
    if (session && recovery) { cloudMode = 'newpass'; renderCloudGate(); return; }
    if (session) await cloudStart();
  } catch (e) {
    // مفيش نت خالص: افتح باللي على الجهاز
    let local = null; try { local = localStorage.getItem(APP.storageKey); } catch (x) { /* */ }
    if (local && localStorage.getItem(SNAP_KEY)) {
      document.getElementById('loginRoot')?.remove(); document.body.classList.remove('locked');
      loadDB(); bootApp(); Cloud.setStatus(false);
      toast('مفيش اتصال بالسيرفر. شغال باللي على الجهاز، ومتعملش تعديلات كتير لحد ما النت يرجع');
    } else renderCloudGate('مش قادرين نوصل للسيرفر. اتأكد من النت وافتح الصفحة تاني.');
  }
}

async function cloudSignOut() {
  confirmBox('هتخرج الجهاز ده من حساب العيادة. محدش هيقدر يستخدمه لحد ما حد يدخل بالإيميل والباسورد تاني. متأكد؟', async () => {
    await Cloud.pushNow();
    await Cloud.sb.auth.signOut();
    [SNAP_KEY, PULL_KEY, APP.storageKey, SESSION_KEY].forEach((k) => localStorage.removeItem(k));
    location.reload();
  });
}
function cloudSettingsHTML() {
  if (!Cloud.on) return '';
  return `<div class="card" style="margin-top:16px"><div class="card-head"><h3>السيرفر</h3>${Cloud.online ? badge('متصل', 'good') : badge('مش متصل', 'bad')}</div>
    <p>الداتا متخزنة على Supabase، وبتتزامن بين كل الأجهزة اللي داخلة بحساب العيادة.</p>
    <div class="small muted">حساب العيادة: <b dir="ltr">${esc(Cloud.user?.email || '')}</b></div>
    ${Cloud.status?.active_until && !Cloud.status.is_admin ? `<div class="small muted">الاشتراك لحد: <b>${fmtISO(Cloud.status.active_until)}</b></div>` : ''}
    <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn sm" onclick="cloudSignOut()">خروج الجهاز ده من حساب العيادة</button>
    ${Cloud.status?.is_admin ? '<button class="btn sm primary" onclick="openAdmin()">لوحة الاشتراكات</button>' : ''}</div></div>`;
}
