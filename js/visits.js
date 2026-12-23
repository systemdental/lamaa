/* ===== شاشة الكشف (الشكوى، التشخيص، الملاحظات، الروشتة، الموعد الجاي) + الأشعة والصور ===== */

/* الاختيارات السريعة اللي بتظهر كأزرار فوق خانة التشخيص، وكل واحد مربوط بالإجراء بتاعه في قائمة الأسعار */
const DX_QUICK = [['حشو عصب', 'p6'], ['حشو عادي', 'p4'], ['خلع', 'p8'], ['تبييض', 'p13'], ['فينيرز', 'p14'], ['تركيبات', 'p11']];
const DX_LIST = ['حشو عصب', 'حشو عادي', 'خلع', 'تبييض', 'فينيرز', 'تركيبات', 'تسوس', 'تسوس عميق', 'التهاب عصب قابل للرجوع', 'التهاب عصب غير قابل للرجوع', 'خراج', 'التهاب لثة', 'التهاب أنسجة حول السنة', 'سنة مكسورة', 'ضرس عقل مدفون', 'حساسية', 'فقد أسنان', 'سوء إطباق'];
const DOSE_LIST = ['قرص كل 8 ساعات', 'قرص كل 12 ساعة', 'قرص عند اللزوم', 'كبسولة كل 8 ساعات', 'مضمضة 3 مرات في اليوم', 'دهان على اللثة 3 مرات'];
const DUR_LIST = ['3 أيام', '5 أيام', 'أسبوع', 'عند اللزوم'];

function tabVisits(p) {
  const list = DB.visits.filter((v) => v.patientId === p.id).sort((a, b) => (b.date + b.at).localeCompare(a.date + a.at));
  $('#ptTab').innerHTML = `<div class="row" style="margin-bottom:12px"><div class="spacer"></div>${can('clinical') ? `<button class="btn primary" onclick="openVisit({patientId:'${p.id}'})">+ كشف جديد</button>` : ''}</div>
    ${list.map((v) => `<div class="card" style="margin-bottom:12px">
      <div class="card-head"><div><h3 style="display:inline">${fmtDate(v.date)}</h3> <span class="small muted">· ${esc(doctor(v.doctorId)?.name || '')}</span></div>
        <div class="row">${v.rx?.length ? `<button class="btn sm" onclick="printRx('${v.id}')">🖨 الروشتة</button><a class="btn sm" target="_blank" href="${waLink(p.phone, rxText(v))}">واتساب</a>` : ''}
        ${can('clinical') ? `<button class="btn sm ghost" onclick="openVisit({id:'${v.id}'})">✎</button>` : ''}</div></div>
      ${v.complaint ? `<div class="list-item"><span class="muted" style="width:90px">الشكوى</span><div>${esc(v.complaint)}</div></div>` : ''}
      ${v.diagnosis ? `<div class="list-item"><span class="muted" style="width:90px">التشخيص</span><div class="bold">${esc(v.diagnosis)}</div></div>` : ''}
      ${v.notes ? `<div class="list-item"><span class="muted" style="width:90px">ملاحظات</span><div style="white-space:pre-wrap">${esc(v.notes)}</div></div>` : ''}
      ${v.rx?.length ? `<div class="list-item"><span class="muted" style="width:90px">الروشتة</span><div>${v.rx.map((r) => `<div>• <b>${esc(r.drug)}</b> — ${esc(r.dose)} ${r.duration ? '— ' + esc(r.duration) : ''}</div>`).join('')}</div></div>` : ''}
      ${v.nextApptId && byId(DB.appointments, v.nextApptId) ? `<div class="list-item"><span class="muted" style="width:90px">الموعد الجاي</span><div>${fmtDate(byId(DB.appointments, v.nextApptId).date)} الساعة ${byId(DB.appointments, v.nextApptId).start}</div></div>` : ''}
    </div>`).join('') || '<div class="card empty">مفيش كشوفات متسجلة</div>'}`;
}

function openVisit({ id, patientId, apptId }) {
  const v = id ? byId(DB.visits, id) : { patientId, apptId, doctorId: (apptId && byId(DB.appointments, apptId)?.doctorId) || partnerId() || currentUser()?.doctorId || DB.doctors[0].id, date: todayISO(), complaint: '', diagnosis: '', notes: '', rx: [] };
  const p = patient(v.patientId);
  window._rx = (v.rx || []).map((r) => ({ ...r }));
  const plan = activePlan(p.id, false);
  const nextProc = plan?.items.find((i) => i.status === 'planned')?.procId || 'p1';
  openModal({
    title: `كشف — ${esc(p.name)}`, wide: true,
    body: `${isCritical(p) ? `<div class="alert-strip" style="margin-bottom:12px">⚠️ ${esc(p.conditions.join(' · '))}</div>` : ''}
      <div class="form-grid">
        <div class="field"><label>الدكتور</label><select id="v_doc">${doctorOptions(v.doctorId)}</select></div>
        <div class="field"><label>التاريخ</label><input id="v_date" type="date" value="${v.date}"></div>
        <div class="field full"><label>الشكوى</label><input id="v_comp" value="${esc(v.complaint)}" placeholder="المريض جاي يشتكي من إيه"></div>
        <div class="field full"><label>التشخيص</label>${dxChips('v_dx')}<input id="v_dx" list="dxList" value="${esc(v.diagnosis)}"><datalist id="dxList">${DX_LIST.map((d) => `<option value="${d}">`).join('')}</datalist></div>
        <div class="field full"><label>ملاحظات الدكتور</label><textarea id="v_notes" rows="3">${esc(v.notes)}</textarea></div>
      </div>
      <div class="card-head" style="margin:16px 0 8px"><h3 style="font-size:15px">الروشتة</h3><button class="btn sm" onclick="rxAdd()">+ دوا</button></div>
      <div id="rxRows"></div>
      <datalist id="doseList">${DOSE_LIST.map((d) => `<option value="${d}">`).join('')}</datalist><datalist id="durList">${DUR_LIST.map((d) => `<option value="${d}">`).join('')}</datalist>
      <datalist id="drugList">${[...new Set(DB.visits.flatMap((x) => (x.rx || []).map((r) => r.drug)))].map((d) => `<option value="${esc(d)}">`).join('')}</datalist>
      ${!id ? `<label class="row" style="margin-top:16px"><input type="checkbox" id="v_next" onchange="document.getElementById('v_nextBox').style.display=this.checked?'grid':'none'"> <b>احجز الموعد الجاي</b></label>
      <div class="form-grid" id="v_nextBox" style="display:none;margin-top:8px">
        <div class="field"><label>الإجراء</label><select id="v_nproc">${procOptions(nextProc)}</select></div>
        <div class="field"><label>التاريخ</label><input type="date" id="v_ndate" value="${addDays(todayISO(), 7)}"></div>
        <div class="field"><label>الساعة</label><input type="time" id="v_nstart" step="900" value="${byId(DB.appointments, apptId)?.start || '17:00'}"></div>
        <div class="field"><label>المدة (دقيقة)</label><input type="number" id="v_ndur" value="${proc(nextProc)?.dur || 30}" step="15"></div>
      </div>` : ''}
      <div id="v_err" class="alert-strip" style="display:none;margin-top:12px"></div>`,
    foot: `<button class="btn" onclick="closeModal()">إلغاء</button><button class="btn primary" onclick="saveVisit('${id || ''}','${v.patientId}','${apptId || ''}')">حفظ الكشف</button>`,
    onMount: () => { if (!window._rx.length) window._rx.push({ drug: '', dose: '', duration: '' }); renderRx(); },
  });
}
function renderRx() {
  $('#rxRows').innerHTML = window._rx.map((r, i) => `<div class="rx-row">
    <input placeholder="اسم الدوا" list="drugList" value="${esc(r.drug)}" oninput="window._rx[${i}].drug=this.value">
    <input placeholder="الجرعة" list="doseList" value="${esc(r.dose)}" oninput="window._rx[${i}].dose=this.value">
    <input placeholder="المدة" list="durList" value="${esc(r.duration)}" oninput="window._rx[${i}].duration=this.value">
    <button class="btn sm ghost" onclick="window._rx.splice(${i},1);renderRx()">✕</button></div>`).join('') || '<div class="small muted">مفيش أدوية</div>';
}
function rxAdd() { window._rx.push({ drug: '', dose: '', duration: '' }); renderRx(); }
function saveVisit(id, pid, apptId) {
  const err = (m) => { const e = $('#v_err'); e.textContent = m; e.style.display = 'block'; };
  const data = { doctorId: val('v_doc'), date: val('v_date'), complaint: val('v_comp'), diagnosis: val('v_dx'), notes: val('v_notes'), rx: window._rx.filter((r) => r.drug.trim()) };
  if (!data.complaint && !data.diagnosis && !data.notes && !data.rx.length) return err('اكتب حاجة واحدة على الأقل');
  let next = null;
  if (!id && $('#v_next')?.checked) {
    next = { id: uid(), patientId: pid, doctorId: data.doctorId, date: val('v_ndate'), start: val('v_nstart'), dur: Number(val('v_ndur')) || 30, procId: val('v_nproc'), status: 'booked', note: 'اتحجز من الكشف' };
    const c = findClash(next);
    if (c) return err(`الدكتور عنده موعد في نفس الوقت (${c.start} — ${patient(c.patientId).name})`);
  }
  let v;
  if (id) { v = byId(DB.visits, id); Object.assign(v, data); logA('تعديل كشف', data.diagnosis, pid); }
  else {
    v = { id: uid(), patientId: pid, apptId: apptId || null, ...data, by: currentUser()?.id || null, at: new Date().toISOString() };
    DB.visits.push(v);
    logA('كشف جديد', data.diagnosis || data.complaint, pid);
    if (next) { DB.appointments.push(next); v.nextApptId = next.id; logA('حجز موعد', `${next.date} ${next.start} — من الكشف`, pid); }
  }
  closeModal(); rerender();
  toast(next ? `اتحفظ الكشف واتحجز الموعد الجاي ${fmtShort(next.date)} ✓` : 'اتحفظ الكشف ✓');
}
const rxText = (v) => {
  const p = patient(v.patientId);
  return `${DB.clinic.name}\n${doctor(v.doctorId)?.name || ''} — ${fmtDate(v.date)}\nالمريض: ${p.name}\n${v.diagnosis ? 'التشخيص: ' + v.diagnosis + '\n' : ''}\nالروشتة:\n${(v.rx || []).map((r, i) => `${i + 1}. ${r.drug} — ${r.dose}${r.duration ? ' — ' + r.duration : ''}`).join('\n')}\n\nألف سلامة 🌷`;
};
function printRx(id) {
  const v = byId(DB.visits, id), p = patient(v.patientId), d = doctor(v.doctorId);
  let root = document.getElementById('printRoot');
  if (!root) { root = document.createElement('div'); root.id = 'printRoot'; document.body.appendChild(root); }
  root.innerHTML = `<div class="rx-paper">
    <div class="report-head"><div><h2>${esc(d?.name || '')}</h2><div class="muted">طبيب أسنان</div></div>
      <div style="text-align:left"><b>${esc(DB.clinic.name)}</b><div class="small muted">${esc(DB.clinic.address)}<br>${esc(DB.clinic.phone)}</div></div></div>
    <div class="row" style="margin:14px 0"><span>المريض: <b>${esc(p.name)}</b></span>${p.birth ? `<span>السن: <b>${age(p.birth)}</b></span>` : ''}<div class="spacer"></div><span>${fmtDate(v.date)}</span></div>
    ${v.diagnosis ? `<div style="margin-bottom:12px">التشخيص: <b>${esc(v.diagnosis)}</b></div>` : ''}
    ${(p.conditions || []).length ? `<div class="small" style="margin-bottom:12px">التاريخ المرضي: ${esc(p.conditions.join('، '))}</div>` : ''}
    <div class="rx-symbol">℞</div>
    <ol class="rx-list">${(v.rx || []).map((r) => `<li><b>${esc(r.drug)}</b><div>${esc(r.dose)}${r.duration ? ' — ' + esc(r.duration) : ''}</div></li>`).join('')}</ol>
    <div class="rx-sign">توقيع الطبيب</div>
  </div>`;
  document.body.classList.add('print-rx');
  const done = () => { document.body.classList.remove('print-rx'); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  if (inFrame) toast('لو الطباعة ما اشتغلتش هنا، هتشتغل لما ترفع السيستم على الدومين بتاعك');
  try { window.print(); } catch (e) { /* المعاينة بتمنع الطباعة */ }
  setTimeout(done, 1500);
}

/* =========================================================
   الأشعة والصور
   الملفات نفسها بتتحفظ في IndexedDB في المتصفح (مساحتها أكبر بكتير من localStorage).
   في النسخة الحقيقية هتتحفظ على Supabase Storage وتبان من أي جهاز.
   ========================================================= */
const IDB = {
  _db: null,
  open() {
    if (this._db) return Promise.resolve(this._db);
    return new Promise((res, rej) => {
      const r = indexedDB.open('lamaa_files', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('files');
      r.onsuccess = () => { this._db = r.result; res(this._db); };
      r.onerror = () => rej(r.error);
    });
  },
  async tx(mode, fn) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction('files', mode); const req = fn(t.objectStore('files')); t.oncomplete = () => res(req && req.result); t.onerror = () => rej(t.error); }); },
  put(id, blob) { return this.tx('readwrite', (s) => s.put(blob, id)); },
  get(id) { return this.tx('readonly', (s) => s.get(id)); },
  del(id) { return this.tx('readwrite', (s) => s.delete(id)); },
};
const ATT_KINDS = { xray: 'أشعة', photo: 'صورة', doc: 'ورق / تحاليل' };
const urlCache = {};
async function attURL(id) {
  if (urlCache[id]) return urlCache[id];
  let b = await IDB.get(id).catch(() => null);
  if (!b && typeof Cloud !== 'undefined' && Cloud.on) { b = await Cloud.downloadFile(id); if (b) IDB.put(id, b).catch(() => {}); }
  if (!b) return null;
  return (urlCache[id] = URL.createObjectURL(b));
}
/* الصور بتتصغّر لـ 1600 بكسل قبل الحفظ، عشان المساحة ماتخلصش بسرعة */
async function shrinkImage(file) {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const out = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.8));
    return out && out.size < file.size ? out : file;
  } catch (e) { return file; }
}
function tabFiles(p) {
  const list = DB.attachments.filter((a) => a.patientId === p.id).sort((a, b) => b.date.localeCompare(a.date));
  $('#ptTab').innerHTML = `<div class="card"><div class="card-head"><h3>الأشعة والصور</h3>
      ${can('clinical') ? `<label class="btn primary sm" style="cursor:pointer">+ ارفع ملفات<input type="file" multiple accept="image/*,application/pdf" style="display:none" onchange="uploadFiles('${p.id}',this.files)"></label>` : ''}</div>
    ${list.length ? `<div class="att-grid">${list.map((a) => `<button class="att" onclick="openAtt('${a.id}')">
        <div class="att-thumb" data-att="${a.id}">${a.mime === 'application/pdf' ? '<span class="att-pdf">PDF</span>' : '<span class="muted small">…</span>'}</div>
        <div class="small"><b>${ATT_KINDS[a.kind] || ''}</b>${a.tooth ? ' · سنة ' + toothLabel(a.tooth) : ''}</div>
        <div class="small muted">${fmtShort(a.date)}</div></button>`).join('')}</div>`
      : '<div class="empty">مفيش أشعة أو صور. ارفع من الموبايل أو الكمبيوتر، والصور بتتصغّر لوحدها.</div>'}
    <p class="small muted" style="margin:12px 0 0">في النسخة دي الملفات محفوظة على الجهاز ده بس. لما ننقل على Supabase هتتحفظ على السيرفر وتبان من أي جهاز.</p>
  </div>`;
  list.filter((a) => a.mime !== 'application/pdf').forEach(async (a) => {
    const u = await attURL(a.id); const el = document.querySelector(`[data-att="${a.id}"]`);
    if (el) el.innerHTML = u ? `<img src="${u}" alt="">` : '<span class="small muted">مش على الجهاز ده</span>';
  });
}
async function uploadFiles(pid, files) {
  files = [...files];
  if (!files.length) return;
  window._pending = files;
  openModal({
    title: `رفع ${files.length} ملف`,
    body: `<div class="form-grid">
      <div class="field"><label>النوع</label><select id="att_kind">${Object.entries(ATT_KINDS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
      <div class="field"><label>السنة (اختياري)</label><select id="att_tooth">${toothOptions()}</select></div>
      <div class="field"><label>التاريخ</label><input type="date" id="att_date" value="${todayISO()}"></div>
      <div class="field"><label>ملاحظة</label><input id="att_note"></div></div>
      <div class="small muted" style="margin-top:8px">${files.map((f) => esc(f.name)).join('، ')}</div>`,
    foot: `<button class="btn" onclick="closeModal()">إلغاء</button><button class="btn primary" id="att_go" onclick="saveFiles('${pid}')">حفظ</button>`,
  });
}
async function saveFiles(pid) {
  const btn = $('#att_go'); btn.disabled = true; btn.textContent = 'بيتحفظ…';
  const meta = { kind: val('att_kind'), tooth: Number(val('att_tooth')) || null, date: val('att_date') || todayISO(), note: val('att_note') };
  let ok = 0;
  for (const f of window._pending || []) {
    if (f.size > 15 * 1024 * 1024) { toast(`${f.name} أكبر من 15 ميجا`); continue; }
    const blob = await shrinkImage(f);
    const id = uid();
    if (typeof Cloud !== 'undefined' && Cloud.on) {
      try { await Cloud.uploadFile(id, blob); } catch (e) { toast(`${f.name} ما اترفعش على السيرفر. اتأكد من النت وجرب تاني`); continue; }
      try { await IDB.put(id, blob); } catch (e) { /* النسخة على السيرفر كفاية */ }
    } else {
      try { await IDB.put(id, blob); } catch (e) { toast('مساحة المتصفح مش كفاية'); break; }
    }
    DB.attachments.push({ id, patientId: pid, name: f.name, mime: blob.type || f.type, size: blob.size, ...meta });
    ok++;
  }
  logA('رفع أشعة/صور', `${ok} ملف`, pid);
  closeModal(); rerender(); toast(`اترفع ${ok} ملف ✓`);
}
async function openAtt(id) {
  const a = byId(DB.attachments, id), u = await attURL(id);
  openModal({
    title: `${ATT_KINDS[a.kind] || 'ملف'} — ${fmtDate(a.date)}`, wide: true,
    body: `${a.tooth ? `<div class="muted">سنة ${toothLabel(a.tooth)}</div>` : ''}${a.note ? `<p>${esc(a.note)}</p>` : ''}
      ${!u ? '<div class="empty">الملف ده اترفع من جهاز تاني ومش موجود على الجهاز ده.</div>' : a.mime === 'application/pdf' ? `<iframe src="${u}" style="width:100%;height:70vh;border:0"></iframe>` : `<img src="${u}" class="att-full" alt="">`}`,
    foot: `${can('delete') ? `<button class="btn danger" onclick="deleteAtt('${id}')">مسح</button>` : ''}<div class="spacer"></div>${u ? `<button class="btn" onclick="downloadAtt('${id}')">تحميل</button>` : ''}<button class="btn primary" onclick="closeModal()">قفل</button>`,
  });
}
async function downloadAtt(id) {
  const a = byId(DB.attachments, id), b = await IDB.get(id);
  if (!b) return;
  const ext = a.mime === 'application/pdf' ? 'pdf' : a.mime === 'image/png' ? 'png' : 'jpg';
  saveFile(`${patient(a.patientId)?.name || 'ملف'}-${a.date}.${ext}`, b);
}
function deleteAtt(id) {
  const a = byId(DB.attachments, id);
  confirmBox('هتمسح الملف ده نهائي. متأكد؟', async () => {
    DB.attachments = DB.attachments.filter((x) => x.id !== id);
    try { await IDB.del(id); } catch (e) { /* */ }
    if (typeof Cloud !== 'undefined' && Cloud.on) Cloud.removeFile(id).catch(() => {});
    saveDB();
    logA('مسح ملف', ATT_KINDS[a.kind] || '', a.patientId);
    rerender(); toast('اتمسح');
  });
}

function dxChips(inputId) {
  return `<div class="chips" style="margin:2px 0 6px">${DX_QUICK.map(([d, pid]) => `<button type="button" class="chip" onclick="pickDx('${inputId}','${d}','${pid}',this)">${d}</button>`).join('')}</div>`;
}
/* بيكتب التشخيص، ولو في نافذة «تشخيص وحساب» بيختار الإجراء وسعره لو لسه ما اتختارش */
function pickDx(inputId, d, pid, btn) {
  const inp = document.getElementById(inputId); inp.value = d;
  btn.parentElement.querySelectorAll('.chip').forEach((c) => c.classList.toggle('sel', c === btn));
  const sel = document.getElementById('q_proc');
  if (sel && proc(pid) && (!sel.value || DX_QUICK.some(([, x]) => x === sel.value))) {
    sel.value = pid; document.getElementById('q_price').value = proc(pid).price;
    sel.dispatchEvent(new Event('change'));
  }
}
