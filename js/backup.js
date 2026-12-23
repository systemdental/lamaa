/* =========================================================
   النسخة الاحتياطية
   ملف واحد فيه كل الداتا (المرضى والمواعيد والحسابات والإعدادات) + كل الأشعة والصور.
   بيتحمّل على الجهاز، والمالك يحطه على Google Drive أو فلاشة.
   ========================================================= */

const BACKUP_EVERY_DAYS = 7;

function blobToB64(blob) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
}
function b64ToBlob(b64, type) {
  const bin = atob(b64), arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type });
}
const fmtSize = (n) => n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} ميجا` : `${Math.max(1, Math.round(n / 1024))} كيلو`;
const daysSinceBackup = () => { const d = DB.settings.lastBackup; return d ? Math.floor((Date.now() - new Date(d).getTime()) / 86400000) : null; };
const backupDue = () => { const d = daysSinceBackup(); return d === null || d >= BACKUP_EVERY_DAYS; };

async function makeBackup(withFiles = true) {
  const btn = $('#bkGo'); if (btn) { btn.disabled = true; btn.textContent = 'بيتجهز…'; }
  try {
    const files = {};
    let missing = 0;
    if (withFiles) {
      for (const a of DB.attachments) {
        const b = await IDB.get(a.id).catch(() => null);
        if (!b) { missing++; continue; }
        files[a.id] = { type: b.type || a.mime, data: await blobToB64(b) };
      }
    }
    const at = new Date().toISOString();
    DB.settings.lastBackup = at;
    const payload = { app: 'lamaa', version: 1, at, clinic: DB.clinic.name, db: DB, files };
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const name = `lamaa-backup-${todayISO()}.json`;
    const ok = await saveFile(name, blob);
    if (!ok) { DB.settings.lastBackup = null; return; }
    logA('نسخة احتياطية', `${fmtSize(blob.size)}${withFiles ? ` — ${Object.keys(files).length} ملف` : ' — من غير الصور'}`);
    saveDB();
    toast(`النسخة اتحمّلت (${fmtSize(blob.size)}) ✓ حطها على Google Drive`);
    if (missing) setTimeout(() => toast(`${missing} صورة مش على الجهاز ده فما دخلتش في النسخة`), 2500);
  } catch (e) {
    toast('حصلت مشكلة وإحنا بنجهز النسخة');
  } finally { rerender(); }
}

function pickRestore() {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = '.json,application/json';
  inp.onchange = () => inp.files[0] && readRestore(inp.files[0]);
  inp.click();
}
async function readRestore(file) {
  let data;
  try { data = JSON.parse(await file.text()); } catch (e) { toast('الملف ده مش نسخة احتياطية سليمة'); return; }
  if (!data || data.app !== 'lamaa' || !data.db || !Array.isArray(data.db.patients)) { toast('الملف ده مش نسخة احتياطية من لمعة'); return; }
  window._restore = data;
  const d = data.db;
  openModal({
    title: 'استرجاع نسخة احتياطية',
    body: `<p>النسخة دي متاخدة يوم <b>${fmtDate(data.at.slice(0, 10))}</b>${data.clinic ? ` من <b>${esc(data.clinic)}</b>` : ''}، وفيها:</p>
      <ul class="cons-ul"><li>${d.patients.length} مريض</li><li>${(d.appointments || []).length} موعد</li><li>${(d.invoices || []).length} فاتورة</li><li>${Object.keys(data.files || {}).length} صورة وأشعة</li></ul>
      <div class="alert-strip" style="margin-top:12px">⚠️ كل الداتا اللي على الجهاز ده دلوقتي هتتمسح وتتبدّل بالنسخة دي. أي حاجة اتسجلت بعد يوم ${fmtDate(data.at.slice(0, 10))} هتضيع.</div>
      <label class="row cons-ack" style="margin-top:12px"><input type="checkbox" id="rsAck"> <span>فاهم، واسترجع النسخة دي</span></label>`,
    foot: `<div class="spacer"></div><button class="btn" onclick="closeModal()">إلغاء</button><button class="btn danger" id="rsGo" onclick="doRestore()">استرجاع</button>`,
  });
}
async function doRestore() {
  if (!$('#rsAck').checked) { toast('علّم على «فاهم» الأول'); return; }
  const data = window._restore; if (!data) return;
  const btn = $('#rsGo'); btn.disabled = true; btn.textContent = 'بيسترجع…';
  try {
    for (const a of DB.attachments || []) await IDB.del(a.id).catch(() => {});
    if (Cloud.on) {
      for (const a of DB.attachments || []) if (!(data.files || {})[a.id]) await Cloud.removeFile(a.id).catch(() => {});
      DB = data.db; ensureSchema();
      await uploadAllLocal(data.files || {});
      for (const [id, f] of Object.entries(data.files || {})) await IDB.put(id, b64ToBlob(f.data, f.type)).catch(() => {});
    } else for (const [id, f] of Object.entries(data.files || {})) await IDB.put(id, b64ToBlob(f.data, f.type));
    localStorage.setItem(APP.storageKey, JSON.stringify(data.db));
  } catch (e) { toast('مساحة المتصفح مش كفاية للنسخة دي'); btn.disabled = false; btn.textContent = 'استرجاع'; return; }
  window._restore = null;
  location.hash = '#/dashboard';
  location.reload();
}

/* تصغير الصور القديمة اللي اترفعت قبل التصغير */
async function shrinkOld() {
  const btn = $('#shGo'); if (btn) { btn.disabled = true; btn.textContent = 'بيصغّر…'; }
  let saved = 0, n = 0;
  for (const a of DB.attachments) {
    const b = await IDB.get(a.id).catch(() => null);
    if (!b || !String(b.type).startsWith('image/') || b.size < 400 * 1024) continue;
    const out = await shrinkImage(new File([b], a.name, { type: b.type }));
    if (out.size < b.size) { await IDB.put(a.id, out); saved += b.size - out.size; a.size = out.size; a.mime = out.type; n++; delete urlCache[a.id]; }
  }
  saveDB();
  toast(n ? `اتصغّر ${n} صورة ووفّرنا ${fmtSize(saved)} ✓` : 'كل الصور متصغّرة أصلًا ✓');
  rerender();
}

async function settingsBackup(el) {
  const last = DB.settings.lastBackup, days = daysSinceBackup();
  const filesSize = DB.attachments.reduce((s, a) => s + (a.size || 0), 0);
  const dataSize = new Blob([JSON.stringify(DB)]).size;
  el.innerHTML = `<div class="grid g2">
    <div class="card"><div class="card-head"><h3>نسخة احتياطية</h3>${last ? (backupDue() ? badge(`آخر نسخة من ${days} يوم`, 'warn') : badge(days === 0 ? 'اتاخدت النهارده' : `آخر نسخة من ${days} يوم`, 'good')) : badge('عمرك ما اخدت نسخة', 'bad')}</div>
      <p>ملف واحد فيه كل حاجة: المرضى والمواعيد والحسابات والخطط والإقرارات والإعدادات، والأشعة والصور كمان.</p>
      <div class="row small muted" style="margin:6px 0 12px"><span>الداتا: <b>${fmtSize(dataSize)}</b></span><span>الصور: <b>${fmtSize(filesSize)}</b> (${DB.attachments.length} ملف)</span></div>
      <button class="btn primary" id="bkGo" style="width:100%;padding:12px" onclick="makeBackup(true)">⬇ حمّل نسخة احتياطية دلوقتي</button>
      <button class="btn ghost sm" style="margin-top:8px" onclick="makeBackup(false)">نسخة خفيفة من غير الصور</button>
      <p class="small muted" style="margin-top:12px">بعد ما الملف يتحمّل، ارفعه على Google Drive أو حطه على فلاشة. خليها عادة كل أسبوع، والسيستم هيفكّرك في الشاشة الرئيسية لو عدّى ${BACKUP_EVERY_DAYS} أيام.</p>
    </div>
    <div class="card"><div class="card-head"><h3>استرجاع</h3></div>
      <p>لو الجهاز باظ أو الداتا اتمسحت، افتح السيستم على أي جهاز واختار آخر ملف نسخة احتياطية.</p>
      <button class="btn" onclick="pickRestore()">⬆ استرجاع من ملف</button>
      <div class="card-head" style="margin-top:20px"><h3>تصغير الصور</h3></div>
      <p class="small muted">أي صورة بتترفع بتتصغّر لوحدها. الزرار ده بيصغّر الصور القديمة الكبيرة عشان تاخد مساحة أقل.</p>
      <button class="btn sm" id="shGo" onclick="shrinkOld()">صغّر الصور القديمة</button>
    </div>
  </div>${cloudSettingsHTML()}`;
}

/* تنبيه في الشاشة الرئيسية للمالك */
function backupReminderHTML() {
  if (!navOk('settings') || !backupDue() || !(DB.patients || []).length) return '';
  const d = daysSinceBackup();
  return `<div class="alert-strip row" style="margin-bottom:16px;background:var(--warn-bg);color:var(--warn-fg)">
    <span>💾 ${d === null ? 'لسه ما اخدتش نسخة احتياطية من الداتا.' : `آخر نسخة احتياطية كانت من ${d} يوم.`} لو الجهاز ده حصله حاجة الداتا هتضيع.</span>
    <div class="spacer"></div><button class="btn sm" onclick="go('#/settings/backup')">خد نسخة دلوقتي</button></div>`;
}

/* =========================================================
   بداية العيادة الحقيقية: بيمسح الداتا التجريبية كلها،
   ويسيب قايمة الأسعار وصيغ الإقرارات والإعدادات زي ما هي.
   ========================================================= */
function openStartFresh() {
  openModal({
    title: 'ابدأ عيادتك',
    body: `<p>هنمسح كل المرضى والمواعيد والحسابات التجريبية، ونسيب قايمة الأسعار وصيغ الإقرارات والإعدادات زي ما هي.</p>
      <div class="form-grid">
        <label class="full">اسم العيادة<input id="sf_name" value="${esc(DB.clinic.name)}"></label>
        <label>تليفون العيادة<input id="sf_phone" inputmode="tel" value=""></label>
        <label>العنوان<input id="sf_addr" value=""></label>
        <label>اسم الدكتور صاحب العيادة<input id="sf_dr" placeholder="د. ..."></label>
        <label>موبايل الدكتور<input id="sf_drphone" inputmode="tel"></label>
        <label>رقم سري جديد للدخول (4 أرقام)<input id="sf_pin" inputmode="numeric" maxlength="6"></label>
      </div>
      <p class="small muted" style="margin-top:10px">باقي الدكاترة والاستقبال تضيفهم بعد كده من «الموظفين والصلاحيات».</p>
      <label class="row cons-ack"><input type="checkbox" id="sf_ack"> <span>فاهم إن كل الداتا التجريبية هتتمسح</span></label>`,
    foot: `<div class="spacer"></div><button class="btn" onclick="closeModal()">إلغاء</button><button class="btn primary" onclick="doStartFresh()">ابدأ</button>`,
  });
}
async function doStartFresh() {
  const name = val('sf_name'), dr = val('sf_dr'), pin = val('sf_pin');
  if (!name) { toast('اكتب اسم العيادة'); return; }
  if (dr.length < 3) { toast('اكتب اسم الدكتور'); return; }
  if (!/^\d{4,6}$/.test(pin) || ['1234', '1111', '2222', '3333', '0000'].includes(pin)) { toast('اختار رقم سري من 4 أرقام، ومش سهل زي 1234'); return; }
  if (!$('#sf_ack').checked) { toast('علّم على «فاهم» الأول'); return; }
  for (const a of DB.attachments || []) { await IDB.del(a.id).catch(() => {}); if (Cloud.on) await Cloud.removeFile(a.id).catch(() => {}); }
  const settings = DB.settings;
  settings.booking = Object.assign({}, settings.booking, { doctors: null });
  settings.lastBackup = null;
  const doc = { id: 'd1', name: dr.startsWith('د') ? dr : 'د. ' + dr, color: '#7c3aed', commission: 0, isPartner: false, phone: val('sf_drphone') };
  DB = {
    clinic: Object.assign({}, DB.clinic, { name, phone: val('sf_phone'), address: val('sf_addr'), reportPhone: val('sf_drphone') }),
    doctors: [doc], procedures: DB.procedures, patients: [], teeth: {}, plans: [], appointments: [], invoices: [], payments: [],
    labs: [], expenses: [], usage: [], closings: {}, messages: [], nextInvoiceNo: 1, nextPatientNo: 1,
    users: [{ id: 'u1', name: doc.name, role: 'owner', doctorId: doc.id, pin, perms: [...ROLES.owner.perms], active: true }],
    settings, audit: [], visits: [], attachments: [], waitlist: [], consents: [], live: todayISO(),
  };
  ensureSchema();
  logA('بداية العيادة', name);
  saveDB();
  localStorage.setItem(SESSION_KEY, 'u1');
  closeModal(); renderSidebarFoot(); go('#/dashboard'); route();
  toast('عيادتك جاهزة ✓ ضيف الموظفين من الإعدادات');
}
function demoBannerHTML() {
  if (DB.live || !navOk('settings')) return '';
  return `<div class="alert-strip row" style="margin-bottom:16px">
    <span>🧪 اللي قدامك داتا تجريبية. لما تكون جاهز تشتغل بجد، امسحها وابدأ عيادتك.</span>
    <div class="spacer"></div><button class="btn sm primary" onclick="openStartFresh()">ابدأ عيادتك</button></div>`;
}
