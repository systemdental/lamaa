/* =========================================================
   الشرح المبدئي: بيظهر أول مرة لكل موظف، وبيشاور على الزراير نفسها.
   - كل موظف بيشوف الخطوات اللي تخص صلاحياته بس.
   - «تخطي» بيقفله ومش بيظهر تاني، وزرار «؟» فوق بيفتحه في أي وقت.
   ========================================================= */
const TOUR_STEPS = [
  { title: 'أهلاً بيك في لمعة 👋', text: 'دقيقتين نوريك أهم الحاجات: تسجيل المرضى، والمواعيد، والحسابات. تقدر تتخطى في أي وقت، وترجع للشرح ده من زرار «؟» اللي فوق.' },
  { sel: '[data-tour="newPatient"]', title: 'تسجيل مريض جديد', text: 'الاسم والموبايل بس هما الإجباري. <b>أهم حاجة</b>: اسأل المريض عن التاريخ المرضي (سكر، ضغط، سيولة، حساسية، حمل) وعلّم عليه، لأنه بيظهر تنبيه أحمر ⚠️ لكل الدكاترة. واختار «عرفنا منين» عشان تعرف الإعلانات بتجيب منين.', perm: 'patients' },
  { sel: '[data-tour="book"]', title: 'حجز موعد', text: 'اختار المريض (أو سجّله من نفس الشاشة)، والدكتور، والإجراء، واليوم والساعة. بعد الحجز تقدر تبعتله تأكيد على الواتساب بضغطة.', perm: 'agenda' },
  { sel: '[data-tour="today"]', title: 'مواعيد النهارده', text: 'كل مريض بيعدّي بـ <b>وصل</b> ← <b>دخّل الكرسي</b> ← <b>خلص</b>.<br>أول ما تدوس «خلص» بتفتح شاشة التشخيص والحساب: اكتب اللي اتعمل، ودفع كام، وطريقة الدفع. لو كتبت مبلغ غلط، دوس عليه من نفس الشاشة وعدّله.' },
  { sel: '[data-tour="kpis"]', title: 'ملخص اليوم', text: 'المحصّل النهارده، وإجمالي المديونيات، وشغل المعامل المتأخر. دوس على أي كارت يفتحلك تفاصيله.', perm: 'money' },
  { sel: '#globalSearch', title: 'البحث', text: 'دوّر على أي مريض بالاسم أو الموبايل أو الكود. ملف المريض فيه كل حاجة: الكشف والروشتة، وخريطة الأسنان، والأشعة، وخطة العلاج، وحساباته.' },
  { nav: 'billing', title: 'الحسابات', text: 'هنا الفلوس كلها:<br>• <b>المديونيات</b>: مين عليه فلوس، وتذكير واتساب بضغطة.<br>• <b>الأقساط</b>: مين قسطه جه ميعاده.<br>• <b>المصروفات</b>: سجّل أي فلوس طالعة (إيجار، خامات، مرتبات، كهربا) عشان الصافي يطلع صح.', perm: 'billing' },
  { nav: 'report', title: 'التقرير اليومي: الداخل والطالع', text: 'آخر اليوم افتح هنا: هتلاقي المحصّل بكل طرق الدفع، والمصروفات، والباقي على حالات النهارده. عدّ الكاش اللي في الخزنة واكتبه في «قفل الخزنة»، والسيستم يقولك لو في فرق. وتقدر تبعت التقرير واتساب أو PDF.', perm: 'report' },
  { nav: 'reports', title: 'التقارير', text: 'اختار أي فترة (الشهر ده، الشهر اللي فات…) وشوف المحصّل، والمصروفات والمعامل، و<b>الصافي</b>، وشغل كل دكتور، والإجراءات اللي بتجيب فلوس. وفي زرار تصدير Excel.', perm: 'reports' },
  { nav: 'settings', title: 'الإعدادات', text: 'من هنا تظبط أسعار الإجراءات، وتضيف الموظفين وأرقامهم السرية وصلاحياتهم، وتاخد نسخة احتياطية.', perm: 'settings' },
  { sel: '#helpBtn', title: 'كده خلصنا ✓', text: 'لو نسيت حاجة، دوس على «؟» هنا في أي وقت والشرح يفتح تاني.' },
];
let tourI = 0, tourList = [], tourWait = false;

function tourKey() { const u = typeof currentUser === 'function' && on('login') ? currentUser() : null; return u ? 'u_' + u.id : 'all'; }
function tourDone() { return !!(DB.settings && DB.settings.toursDone && DB.settings.toursDone[tourKey()]); }
function markTourDone() {
  DB.settings = DB.settings || {}; DB.settings.toursDone = DB.settings.toursDone || {};
  DB.settings.toursDone[tourKey()] = true; saveDB();
}
/* بتتنده من الشاشة الرئيسية: أول مرة بس */
function maybeStartTour() {
  if (tourDone() || document.getElementById('tourRoot') || document.querySelector('#modalRoot .modal') || document.getElementById('loginRoot')) return;
  if (on('login') && !currentUser()) return;
  setTimeout(() => { if (!tourDone() && !document.querySelector('#modalRoot .modal') && /^#?\/?(dashboard)?$/.test(location.hash.replace(/^#\//, ''))) startTour(); }, 700);
}
function startTour() {
  closeModal();
  if (!/dashboard/.test(location.hash) && location.hash && location.hash !== '#/') { location.hash = '#/dashboard'; setTimeout(startTour, 300); return; }
  tourList = TOUR_STEPS.filter((s) => !s.perm || (typeof navOk === 'function' && NAV.some((n) => n.key === s.perm) ? navOk(s.perm) : can(s.perm)));
  tourI = 0;
  let root = document.getElementById('tourRoot');
  if (!root) { root = document.createElement('div'); root.id = 'tourRoot'; document.body.appendChild(root); }
  document.addEventListener('keydown', tourKeys);
  window.addEventListener('resize', renderTour);
  renderTour();
}
function tourKeys(e) { if (e.key === 'Escape') endTour(); else if (e.key === 'ArrowLeft') tourNext(); else if (e.key === 'ArrowRight') tourPrev(); }
function endTour() {
  document.getElementById('tourRoot')?.remove();
  document.removeEventListener('keydown', tourKeys);
  window.removeEventListener('resize', renderTour);
  toggleSidebar(false);
  markTourDone();
}
function tourNext() { if (tourI >= tourList.length - 1) { endTour(); return; } tourI++; renderTour(); }
function tourPrev() { if (tourI > 0) { tourI--; renderTour(); } }

function tourTarget(s) {
  const vis = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.right > 0 && r.left < window.innerWidth && r.bottom > 0 && r.top < window.innerHeight ? el : null; };
  if (s.nav) {
    const sb = vis(document.querySelector(`#nav a[href="#/${s.nav}"]`));
    if (sb) return sb;
    const bn = vis(document.querySelector(`#bottomNav a[href="#/${s.nav}"]`));
    if (bn) return bn;
    // على الموبايل: الصفحة في قايمة «المزيد»
    const sbEl = document.getElementById('sidebar');
    if (!sbEl.classList.contains('open')) { toggleSidebar(true); tourWait = true; }
    return document.querySelector(`#nav a[href="#/${s.nav}"]`);
  }
  return s.sel ? vis(document.querySelector(s.sel)) : null;
}
function renderTour() {
  const root = document.getElementById('tourRoot'); if (!root) return;
  const s = tourList[tourI];
  if (!s.nav && window.innerWidth < 900) toggleSidebar(false);
  const el = tourTarget(s);
  const last = tourI === tourList.length - 1;
  const dots = tourList.map((_, i) => `<span class="tour-dot ${i === tourI ? 'on' : ''}"></span>`).join('');
  root.innerHTML = `<div class="tour-shade ${el ? 'clear' : ''}"></div>${el ? '<div class="tour-hole"></div>' : ''}
    <div class="tour-card" role="dialog" aria-label="${esc(s.title)}">
      <div class="tour-step small muted">${tourI + 1} من ${tourList.length}</div>
      <h3>${s.title}</h3><p>${s.text}</p>
      <div class="tour-dots">${dots}</div>
      <div class="row" style="gap:8px;margin-top:12px">
        ${last ? '' : '<button class="btn ghost sm" onclick="endTour()">تخطي الشرح</button>'}
        <div class="spacer"></div>
        ${tourI > 0 ? '<button class="btn sm" onclick="tourPrev()">→ اللي فات</button>' : ''}
        <button class="btn primary sm" onclick="tourNext()">${last ? 'تمام، يلا نبدأ' : 'التالي ←'}</button>
      </div>
    </div>`;
  const card = root.querySelector('.tour-card');
  if (!el) { card.classList.add('center'); return; }
  el.scrollIntoView({ block: 'nearest' });
  const wait = tourWait ? 320 : 0; tourWait = false; // القايمة الجانبية بتاخد لحظة لحد ما تفتح
  setTimeout(() => requestAnimationFrame(() => {
    const r = el.getBoundingClientRect(), pad = 6;
    const hole = root.querySelector('.tour-hole');
    Object.assign(hole.style, { top: r.top - pad + 'px', left: r.left - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
    const cw = Math.min(360, window.innerWidth - 24), ch = card.offsetHeight;
    let top = r.bottom + 14;
    if (top + ch > window.innerHeight - 12) top = r.top - ch - 14;
    if (top < 12) top = Math.max(12, window.innerHeight - ch - 12);
    let left = r.left + r.width / 2 - cw / 2;
    left = Math.max(12, Math.min(left, window.innerWidth - cw - 12));
    Object.assign(card.style, { top: top + 'px', left: left + 'px', width: cw + 'px' });
  }), wait);
}
