/* ===== طبقة البيانات (نسخة مبدئية: البيانات محفوظة في المتصفح localStorage) =====
   في النسخة الحقيقية الطبقة دي هتتبدل بـ API على السيرفر وقاعدة بيانات PostgreSQL. */

const APP = {
  name: 'لمعة',          // غيّر اسم السيستم من هنا
  nameEn: 'Lamaa Dental',
  storageKey: 'lamaa_db_v2',
};

/* ---------- Helpers ---------- */
const uid = () => Math.random().toString(36).slice(2, 10);
const pad = (n) => String(n).padStart(2, '0');
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayISO = () => toISO(new Date());
const addDays = (iso, n) => {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + n);
  return toISO(dt);
};
const money = (n) => `${Math.round(n || 0).toLocaleString('en-US')} ج.م`;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const timeToMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const minToTime = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const AR_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const fmtDate = (iso) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return `${AR_DAYS[dt.getDay()]} ${d} ${AR_MONTHS[m - 1]} ${y}`;
};
const addMonths = (iso, n) => {
  const [y, m, d] = iso.split('-').map(Number);
  const last = new Date(y, m - 1 + n + 1, 0).getDate(); // آخر يوم في الشهر الجديد (عشان 31 يناير + شهر = 28/29 فبراير)
  return toISO(new Date(y, m - 1 + n, Math.min(d, last)));
};
const fmtShort = (iso) => {
  if (!iso) return '';
  const [, m, d] = iso.split('-').map(Number);
  return `${d} ${AR_MONTHS[m - 1]}`;
};

/* ---------- Constants ---------- */
const TOOTH_STATUS = {
  healthy: { label: 'سليمة', color: '#ffffff', icon: '' },
  caries: { label: 'تسوس', color: '#fde68a', icon: '●' },
  filled: { label: 'حشو', color: '#bfdbfe', icon: '▣' },
  rct: { label: 'علاج عصب', color: '#fecaca', icon: '⟂' },
  crown: { label: 'تاج', color: '#fcd34d', icon: '♛' },
  missing: { label: 'مخلوعة', color: '#e5e7eb', icon: '✕' },
  implant: { label: 'زرعة', color: '#c4b5fd', icon: '⚲' },
  bridge: { label: 'كوبري', color: '#a7f3d0', icon: '═' },
  fractured: { label: 'مكسورة', color: '#fdba74', icon: 'ϟ' },
};
const APPT_STATUS = {
  booked: { label: 'محجوز', cls: 'gray' },
  confirmed: { label: 'متأكد', cls: '' },
  arrived: { label: 'وصل', cls: 'warn' },
  in_chair: { label: 'في الكرسي', cls: 'warn' },
  completed: { label: 'خلص', cls: 'good' },
  cancelled: { label: 'لغى', cls: 'bad' },
  no_show: { label: 'ما جاش', cls: 'bad' },
  requested: { label: 'طلب أونلاين', cls: 'warn' },
};
const PLAN_STATUS = {
  draft: { label: 'مسودة', cls: 'gray' },
  presented: { label: 'معروضة', cls: 'warn' },
  accepted: { label: 'موافَق عليها', cls: '' },
  in_progress: { label: 'جاري التنفيذ', cls: '' },
  done: { label: 'منتهية', cls: 'good' },
  rejected: { label: 'مرفوضة', cls: 'bad' },
};
const LAB_STATUS = {
  sent: { label: 'اتبعتت' },
  received: { label: 'رجعت' },
  fitted: { label: 'اتركبت' },
  remake: { label: 'رجعت للتعديل' },
};
const PAY_METHODS = { cash: 'كاش', card: 'فيزا', instapay: 'إنستاباي', wallet: 'محفظة', transfer: 'تحويل' };
const CONDITIONS = ['سكر', 'ضغط', 'أمراض قلب', 'سيولة / أدوية سيولة', 'حمل', 'حساسية بنج', 'حساسية بنسلين', 'ربو', 'التهاب كبدي'];
const CRITICAL = ['أمراض قلب', 'سيولة / أدوية سيولة', 'حساسية بنج', 'حساسية بنسلين', 'حمل'];
const EXPENSE_CATS = ['إيجار', 'مرتبات', 'خامات', 'معمل', 'كهرباء ومياه', 'صيانة', 'تسويق', 'أخرى'];
const UPPER = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
const LOWER = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
/* الترقيم المعروض: من 1 (السنترال) لـ 8 (ضرس العقل) في كل ربع.
   داخلياً كل سنة متخزنة بكود من رقمين (الربع + الرقم) عشان مايحصلش لبس بين الأرباع. */
const QUADRANT = { 1: 'علوي يمين', 2: 'علوي شمال', 3: 'سفلي شمال', 4: 'سفلي يمين' };
const toothNo = (code) => Number(code) % 10;
const toothLabel = (code) => {
  if (!code) return '';
  const q = Math.floor(Number(code) / 10);
  return QUADRANT[q] ? `${toothNo(code)} ${QUADRANT[q]}` : String(code);
};

/* ---------- Seed (بيانات تجريبية) ---------- */
function seed() {
  const t = todayISO();
  const doctors = [
    { id: 'd1', name: 'د. أحمد سامي', color: '#7c3aed', commission: 0, isPartner: false, phone: '01000000001' },
    { id: 'd2', name: 'د. مريم عادل', color: '#db2777', commission: 35, isPartner: true, phone: '01000000002' },
    { id: 'd3', name: 'د. كريم فؤاد', color: '#0891b2', commission: 40, isPartner: true, phone: '01000000003' },
  ];
  const P = (id, name, cat, price, dur, matCost, lab = false) => ({ id, name, cat, price, dur, matCost, lab });
  const procedures = [
    P('p1', 'كشف واستشارة', 'تشخيص', 200, 30, 10),
    P('p2', 'أشعة صغيرة', 'تشخيص', 100, 15, 15),
    P('p3', 'تنظيف وتلميع', 'وقائي', 600, 30, 60),
    P('p4', 'حشو كومبوزيت', 'حشو', 900, 45, 120),
    P('p5', 'حشو أملجم', 'حشو', 600, 30, 70),
    P('p6', 'علاج عصب ضرس', 'عصب', 2500, 60, 250),
    P('p7', 'علاج عصب سنة أمامية', 'عصب', 1800, 45, 180),
    P('p8', 'خلع عادي', 'جراحة', 400, 30, 40),
    P('p9', 'خلع جراحي / ضرس عقل', 'جراحة', 1500, 60, 120),
    P('p10', 'تاج زيركون', 'تركيبات', 4500, 45, 150, true),
    P('p11', 'تاج بورسلين', 'تركيبات', 2800, 45, 120, true),
    P('p12', 'زرعة (شاملة التاج)', 'زرع', 18000, 90, 900, true),
    P('p13', 'تبييض بالليزر', 'تجميل', 3500, 60, 600),
    P('p14', 'فينير إيماكس (للسنة)', 'تجميل', 5000, 45, 200, true),
    P('p15', 'طقم كامل', 'تركيبات', 7000, 30, 200, true),
    P('p16', 'تقويم معدني (كامل)', 'تقويم', 25000, 45, 1500),
    P('p17', 'متابعة تقويم', 'تقويم', 500, 20, 40),
    P('p18', 'حشو عصب أطفال (بلبوتومي)', 'أطفال', 800, 30, 80),
  ];
  const pt = (id, code, name, phone, gender, birth, source, conditions = [], notes = '') =>
    ({ id, code, name, phone, gender, birth, source, conditions, notes, createdAt: addDays(t, -Math.floor(Math.random() * 300)) });
  const patients = [
    pt('pt1', 'P-00001', 'محمد عبد الرحمن', '01012345678', 'ذكر', '1985-04-12', 'فيسبوك', ['سكر']),
    pt('pt2', 'P-00002', 'سارة حسن', '01123456789', 'أنثى', '1993-09-01', 'ترشيح', ['حساسية بنسلين']),
    pt('pt3', 'P-00003', 'أحمد مصطفى', '01234567890', 'ذكر', '1978-01-23', 'جوجل', ['ضغط', 'أمراض قلب']),
    pt('pt4', 'P-00004', 'منى إبراهيم', '01098765432', 'أنثى', '2001-06-15', 'إنستجرام'),
    pt('pt5', 'P-00005', 'يوسف خالد', '01555555555', 'ذكر', '2015-03-03', 'ترشيح', [], 'طفل — ولي الأمر: خالد يوسف'),
    pt('pt6', 'P-00006', 'نورهان سعيد', '01111222333', 'أنثى', '1990-11-30', 'فيزيتا', ['حمل']),
    pt('pt7', 'P-00007', 'عمرو جمال', '01022334455', 'ذكر', '1982-07-19', 'لافتة العيادة'),
    pt('pt8', 'P-00008', 'هبة الله محمود', '01277788899', 'أنثى', '1996-02-08', 'فيسبوك'),
    pt('pt9', 'P-00009', 'طارق عبد العزيز', '01066677788', 'ذكر', '1969-12-01', 'ترشيح', ['سيولة / أدوية سيولة', 'سكر']),
    pt('pt10', 'P-00010', 'ريم أشرف', '01199988877', 'أنثى', '2004-05-25', 'تيك توك'),
  ];
  const teeth = {
    pt1: { 16: 'rct', 26: 'caries', 36: 'filled', 46: 'missing' },
    pt2: { 11: 'filled', 21: 'filled', 37: 'caries' },
    pt3: { 17: 'crown', 46: 'implant', 47: 'missing', 36: 'rct', 24: 'caries' },
    pt4: { 18: 'missing', 28: 'missing', 38: 'missing', 48: 'missing' },
    pt7: { 14: 'fractured', 15: 'caries', 25: 'filled' },
    pt9: { 31: 'missing', 32: 'missing', 41: 'missing', 42: 'missing', 26: 'crown' },
  };
  const plans = [
    {
      id: 'pl1', patientId: 'pt1', doctorId: 'd1', status: 'in_progress', createdAt: addDays(t, -20), discount: 0, signature: null,
      items: [
        { id: uid(), procId: 'p6', tooth: 16, price: 2500, status: 'done', doneAt: addDays(t, -14) },
        { id: uid(), procId: 'p10', tooth: 16, price: 4500, status: 'planned' },
        { id: uid(), procId: 'p4', tooth: 26, price: 900, status: 'planned' },
        { id: uid(), procId: 'p12', tooth: 46, price: 18000, status: 'planned' },
      ],
    },
    {
      id: 'pl2', patientId: 'pt3', doctorId: 'd2', status: 'presented', createdAt: addDays(t, -18), discount: 500, signature: null,
      items: [
        { id: uid(), procId: 'p4', tooth: 24, price: 900, status: 'planned' },
        { id: uid(), procId: 'p12', tooth: 47, price: 18000, status: 'planned' },
      ],
    },
    {
      id: 'pl3', patientId: 'pt7', doctorId: 'd3', status: 'accepted', createdAt: addDays(t, -3), discount: 0, signature: null,
      items: [
        { id: uid(), procId: 'p7', tooth: 14, price: 1800, status: 'done', doneAt: t },
        { id: uid(), procId: 'p11', tooth: 14, price: 2800, status: 'planned' },
        { id: uid(), procId: 'p4', tooth: 15, price: 900, status: 'planned' },
      ],
    },
  ];
  const A = (patientId, doctorId, date, start, dur, procId, status, note = '') => ({ id: uid(), patientId, doctorId, date, start, dur, procId, status, note });
  const appointments = [
    A('pt7', 'd3', t, '11:00', 60, 'p7', 'completed'),
    A('pt2', 'd2', t, '12:00', 30, 'p3', 'completed'),
    A('pt5', 'd2', t, '13:00', 30, 'p18', 'completed'),
    A('pt4', 'd1', t, '14:00', 45, 'p1', 'completed'),
    A('pt1', 'd1', t, '17:00', 45, 'p4', 'arrived'),
    A('pt8', 'd2', t, '17:30', 60, 'p13', 'confirmed'),
    A('pt9', 'd3', t, '18:00', 30, 'p1', 'confirmed'),
    A('pt6', 'd1', t, '19:00', 30, 'p3', 'booked'),
    A('pt10', 'd3', t, '20:00', 30, 'p17', 'booked'),
    A('pt3', 'd2', addDays(t, 1), '18:00', 45, 'p4', 'confirmed'),
    A('pt1', 'd1', addDays(t, 2), '17:00', 60, 'p10', 'booked'),
    A('pt3', 'd2', addDays(t, -2), '19:00', 30, 'p1', 'no_show'),
  ];
  const inv = (no, patientId, date, lines, discount = 0) => ({ id: uid(), no, patientId, date, lines, discount, status: 'open' });
  const L = (procId, price, doctorId, tooth = null) => ({ procId, desc: procedures.find((p) => p.id === procId).name + (tooth ? ` — سنة ${toothLabel(tooth)}` : ''), price, doctorId, tooth });
  const invoices = [
    inv(1001, 'pt1', addDays(t, -14), [L('p6', 2500, 'd1', 16)]),
    inv(1002, 'pt3', addDays(t, -18), [L('p1', 200, 'd2'), L('p2', 100, 'd2')]),
    inv(1003, 'pt7', t, [L('p7', 1800, 'd3', 14)]),
    inv(1004, 'pt2', t, [L('p3', 600, 'd2')]),
    inv(1005, 'pt5', t, [L('p18', 800, 'd2', 75)], 100),
    inv(1006, 'pt4', t, [L('p1', 200, 'd1'), L('p2', 100, 'd1')]),
    inv(1007, 'pt9', addDays(t, -30), [L('p15', 7000, 'd3')]),
  ];
  const pay = (invNo, amount, method, date) => {
    const i = invoices.find((x) => x.no === invNo);
    return { id: uid(), patientId: i.patientId, invoiceId: i.id, amount, method, date };
  };
  const payments = [
    pay(1001, 1500, 'cash', addDays(t, -14)),
    pay(1002, 300, 'cash', addDays(t, -18)),
    pay(1003, 1000, 'instapay', t),
    pay(1004, 600, 'card', t),
    pay(1005, 700, 'cash', t),
    pay(1006, 300, 'cash', t),
    pay(1007, 4000, 'cash', addDays(t, -30)),
    pay(1007, 1500, 'wallet', t),
  ];
  const labs = [
    { id: uid(), patientId: 'pt1', doctorId: 'd1', labName: 'معمل النور', work: 'تاج زيركون', teeth: toothLabel(16), shade: 'A2', sentAt: addDays(t, -6), dueAt: addDays(t, 1), status: 'sent', cost: 900 },
    { id: uid(), patientId: 'pt9', doctorId: 'd3', labName: 'معمل الدلتا', work: 'طقم جزئي سفلي', teeth: '1 و2 سفلي يمين وشمال', shade: 'A3', sentAt: addDays(t, -12), dueAt: addDays(t, -2), status: 'sent', cost: 1200 },
    { id: uid(), patientId: 'pt3', doctorId: 'd2', labName: 'معمل النور', work: 'تاج بورسلين', teeth: toothLabel(17), shade: 'A3', sentAt: addDays(t, -9), dueAt: t, status: 'received', cost: 600 },
    { id: uid(), patientId: 'pt7', doctorId: 'd3', labName: 'معمل الدلتا', work: 'تاج بورسلين', teeth: toothLabel(14), shade: 'A2', sentAt: t, dueAt: addDays(t, 6), status: 'sent', cost: 600 },
  ];
  const expenses = [
    { id: uid(), date: t, cat: 'خامات', amount: 850, note: 'كومبوزيت + بوند' },
    { id: uid(), date: t, cat: 'أخرى', amount: 120, note: 'بوفيه' },
    { id: uid(), date: addDays(t, -3), cat: 'كهرباء ومياه', amount: 1400, note: '' },
  ];
  // المستهلكات: بتتسجل تلقائياً من الإجراءات المنفذة (حسب تكلفة الخامات لكل إجراء)
  const usage = [];
  invoices.forEach((i) => i.lines.forEach((l) => {
    const p = procedures.find((x) => x.id === l.procId);
    usage.push({ id: uid(), date: i.date, patientId: i.patientId, procId: l.procId, cost: p.matCost });
  }));
  return {
    clinic: { name: 'عيادة النخبة لطب الأسنان', phone: '01000000000', address: 'القاهرة — مدينة نصر', reportPhone: '01000000001', reportTime: '23:00' },
    doctors, procedures, patients, teeth, plans, appointments, invoices, payments, labs, expenses, usage,
    closings: {}, messages: [], nextInvoiceNo: 1008, nextPatientNo: 11,
  };
}

/* ---------- Store ---------- */
let DB = null;
function loadDB() {
  try {
    const raw = localStorage.getItem(APP.storageKey);
    DB = raw ? JSON.parse(raw) : seed();
  } catch (e) {
    DB = seed();
  }
  ensureSchema();
  saveDB();
}
function saveDB() {
  if (typeof Cloud !== 'undefined' && Cloud.on) Cloud.schedule();
  try { localStorage.setItem(APP.storageKey, JSON.stringify(DB)); }
  catch (e) { if (typeof toast === 'function') toast('مساحة المتصفح اتملت. صدّر نسخة احتياطية وامسح بيانات قديمة'); }
}
/* أرقام المرضى والفواتير: أكبر رقم موجود + 1، عشان لو جهازين سجلوا في نفس الوقت مايتكررش الرقم */
function nextPNo() {
  const mx = (DB.patients || []).reduce((m, p) => Math.max(m, Number(String(p.code || '').replace(/\D/g, '')) || 0), 0);
  const n = Math.max(DB.nextPatientNo || 1, mx + 1); DB.nextPatientNo = n + 1; return n;
}
function nextINo() {
  const mx = (DB.invoices || []).reduce((m, i) => Math.max(m, Number(i.no) || 0), 0);
  const n = Math.max(DB.nextInvoiceNo || 1, mx + 1); DB.nextInvoiceNo = n + 1; return n;
}
function resetDB() { DB = seed(); ensureSchema(); saveDB(); }

/* ---------- الإضافات الجديدة ----------
   الميزات دي كلها بتتقفل وتتفتح من «الإعدادات ← الميزات»، عشان العيادة الصغيرة ماتحسش إن السيستم تقيل. */
const FEATURES = {
  login: { label: 'تسجيل دخول لكل موظف برقم سري', hint: 'كل واحد يدخل باسمه، وصلاحياته على قده' },
  audit: { label: 'سجل التعديلات', hint: 'مين عمل إيه وإمتى' },
  reminders: { label: 'تذكير المواعيد على واتساب', hint: 'قبل الميعاد بيوم' },
  recall: { label: 'الريكول', hint: 'تفكير المريض يرجع للكشف الدوري كل كام شهر' },
  installments: { label: 'متابعة الأقساط', hint: 'المستحق والمتأخر من أقساط خطط العلاج' },
  visits: { label: 'شاشة الكشف والروشتة', hint: 'التشخيص والملاحظات والروشتة والموعد الجاي' },
  attachments: { label: 'الأشعة والصور', hint: 'على ملف المريض' },
  waitlist: { label: 'قائمة الانتظار', hint: 'المرضى اللي مستنيين ميعاد يفضى' },
  followups: { label: 'قوائم المتابعة', hint: 'علاج ما خلصش، ومرضى ما جوش' },
  booking: { label: 'الحجز أونلاين', hint: 'صفحة يحجز منها المريض على المواعيد الفاضية' },
  planLink: { label: 'لينك خطة العلاج للمريض', hint: 'يشوفها ويوقّع عليها من موبايله' },
  consent: { label: 'الإقرارات والموافقة على العلاج', hint: 'صيغة لكل إجراء بالمضاعفات، والمريض يوقّع عليها' },
  reports: { label: 'التقارير وتصدير Excel', hint: 'أي فترة تختارها' },
};
const on = (f) => !!(DB && DB.settings && DB.settings.features[f] !== false);

/* الصلاحيات: كل موظف ليه قايمة صلاحيات. الدور بيحط قايمة جاهزة، والمالك يقدر يزوّد أو يشيل. */
const PERMS = {
  agenda: 'الأجندة والحجز',
  patients: 'المرضى وملفاتهم',
  clinical: 'الكشف والروشتة والأشعة',
  money: 'يشوف الفلوس ويحصّل',
  billing: 'صفحة الحسابات',
  invoice_edit: 'خصم وإلغاء فواتير',
  delete: 'مسح مواعيد ومرفقات',
  labs: 'المعامل',
  followup: 'المتابعة والتذكيرات',
  doctors: 'نسب الدكاترة',
  report: 'التقرير اليومي',
  reports: 'التقارير والتصدير',
  settings: 'الإعدادات والموظفين',
  audit: 'سجل التعديلات',
  all_doctors: 'يشوف شغل كل الدكاترة',
};
const ROLES = {
  owner: { label: 'مالك', perms: Object.keys(PERMS) },
  reception: { label: 'استقبال', perms: ['agenda', 'patients', 'money', 'billing', 'labs', 'followup', 'all_doctors'] },
  doctor: { label: 'دكتور', perms: ['agenda', 'patients', 'clinical', 'labs', 'followup', 'doctors', 'report'] },
  assistant: { label: 'مساعد/ة', perms: ['agenda', 'patients', 'clinical', 'labs', 'all_doctors'] },
};

const DEFAULT_SETTINGS = () => ({
  features: Object.fromEntries(Object.keys(FEATURES).map((k) => [k, true])),
  reminder: {
    template: 'أهلاً {الاسم} 👋\nبنفكّرك بميعادك في {العيادة} بكرة {اليوم} الساعة {الساعة} مع {الدكتور}.\nللتأكيد ابعت 1، وللإلغاء ابعت 2',
  },
  recall: {
    months: 6,
    template: 'أهلاً {الاسم} 🌷\nعدّى {المدة} شهور على آخر زيارة ليك في {العيادة}. الكشف الدوري بيحافظ على سنانك ويكشف أي مشكلة بدري.\nتحب نحجزلك ميعاد؟',
  },
  installments: {
    template: 'أهلاً {الاسم}، بنفكّرك إن القسط رقم {رقم} من خطة العلاج بمبلغ {المبلغ} مستحق يوم {التاريخ}. شكراً لتعاملك مع {العيادة} 🌷',
  },
  booking: {
    days: [0, 1, 2, 3, 4, 6], // الجمعة إجازة
    from: '12:00', to: '22:00', slot: 30, minHours: 3, aheadDays: 14,
    procs: ['p1', 'p3', 'p4', 'p13'], doctors: null, // null = كل الدكاترة
    needsConfirm: true,
  },
});

const fillTpl = (tpl, vars) => String(tpl || '').replace(/\{([^}]+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));

/* بتكمّل أي حاجة ناقصة في البيانات المحفوظة من النسخة القديمة، من غير ما تمسح حاجة */
function ensureSchema() {
  const t = todayISO();
  const fresh = !DB.users;
  DB.settings = Object.assign(DEFAULT_SETTINGS(), DB.settings || {});
  const defs = DEFAULT_SETTINGS();
  DB.settings.features = Object.assign(defs.features, DB.settings.features || {});
  ['reminder', 'recall', 'installments', 'booking'].forEach((k) => { DB.settings[k] = Object.assign(defs[k], DB.settings[k] || {}); });
  ['audit', 'visits', 'attachments', 'waitlist', 'messages', 'consents'].forEach((k) => { DB[k] = DB[k] || []; });
  if (!fresh) return;

  // ---- موظفين تجريبيين ----
  const owner = DB.doctors.find((d) => !d.isPartner) || DB.doctors[0];
  DB.users = [
    { id: 'u1', name: owner.name, role: 'owner', doctorId: owner.id, pin: '1234', perms: [...ROLES.owner.perms], active: true },
    { id: 'u2', name: 'سلمى (الاستقبال)', role: 'reception', doctorId: null, pin: '1111', perms: [...ROLES.reception.perms], active: true },
    ...DB.doctors.filter((d) => d.isPartner).map((d, i) => ({ id: 'u' + (3 + i), name: d.name, role: 'doctor', doctorId: d.id, pin: String(2222 + i * 1111), perms: [...ROLES.doctor.perms], active: true })),
  ];

  // ---- مرضى للريكول وقوائم المتابعة ----
  const np = (name, phone, source) => {
    const id = uid();
    DB.patients.push({ id, code: `P-${String(nextPNo()).padStart(5, '0')}`, name, phone, gender: '', birth: '', source, conditions: [], notes: '', createdAt: addDays(t, -400) });
    return id;
  };
  const a1 = np('شيماء فاروق', '01033344455', 'فيسبوك');
  const a2 = np('حسام الدين علي', '01144455566', 'ترشيح');
  const a3 = np('دينا مجدي', '01255566677', 'جوجل');
  const A = (patientId, doctorId, date, start, procId, status) => ({ id: uid(), patientId, doctorId, date, start, dur: 30, procId, status, note: '' });
  DB.appointments.push(
    A(a1, 'd1', addDays(t, -200), '18:00', 'p3', 'completed'),
    A(a2, 'd2', addDays(t, -183), '19:00', 'p3', 'completed'),
    A(a3, 'd3', addDays(t, -40), '17:00', 'p1', 'completed'),
    A(a3, 'd3', addDays(t, -5), '18:30', 'p4', 'no_show'),
  );
  // ---- قائمة انتظار ----
  const pt4 = DB.patients.find((p) => p.id === 'pt4'), pt9 = DB.patients.find((p) => p.id === 'pt9');
  if (pt4) DB.waitlist.push({ id: uid(), patientId: 'pt4', doctorId: null, procId: 'p13', pref: 'مسائي', note: 'عايزة أقرب ميعاد للتبييض', addedAt: addDays(t, -3), status: 'waiting' });
  if (pt9) DB.waitlist.push({ id: uid(), patientId: 'pt9', doctorId: 'd3', procId: 'p15', pref: 'أي وقت', note: 'لو فضي ميعاد قبل ميعاده يتصلوا بيه', addedAt: addDays(t, -1), status: 'waiting' });

  // ---- أقساط على خطة محمد عبد الرحمن (فيها قسط متأخر وقسط قرب) ----
  const pl1 = (DB.plans || []).find((p) => p.id === 'pl1');
  if (pl1) {
    const total = planTotal(pl1), n = 6, each = Math.ceil(total / n);
    const start = addMonths(t, -2);
    pl1.installments = n; pl1.acceptedAt = start;
    pl1.schedule = Array.from({ length: n }, (_, i) => ({ id: uid(), n: i + 1, due: addMonths(start, i), amount: i === n - 1 ? total - each * (n - 1) : each, paid: 0 }));
    pl1.schedule[0].paid = pl1.schedule[0].amount;
    // القسط الأول اتدفع: بيقفل الباقي على فاتورة علاج العصب، والزيادة رصيد للمريض
    let left = pl1.schedule[0].amount;
    DB.invoices.filter((i) => i.patientId === 'pt1' && i.status !== 'void' && i.date <= start).forEach((inv) => {
      const rem = invoiceTotal(inv) - invoicePaid(inv);
      if (rem > 0 && left > 0) { const take = Math.min(rem, left); DB.payments.push({ id: uid(), patientId: 'pt1', invoiceId: inv.id, amount: take, method: 'cash', date: start, note: 'قسط' }); left -= take; }
    });
    if (left > 0) DB.payments.push({ id: uid(), patientId: 'pt1', invoiceId: null, amount: left, method: 'cash', date: start, note: 'قسط' });
  }

  // ---- كشف تجريبي ----
  DB.visits.push({
    id: uid(), patientId: 'pt7', doctorId: 'd3', date: t, apptId: null,
    complaint: 'ألم مع السخن والساقع في الضرس 4 فوق شمال', diagnosis: 'التهاب عصب غير قابل للرجوع',
    notes: 'اتعمل علاج عصب. يرجع بعد أسبوع لتركيب التاج.',
    rx: [{ drug: 'مسكّن', dose: 'قرص عند اللزوم', duration: '3 أيام' }],
    by: 'u4', at: new Date().toISOString(),
  });
}

/* ---------- Queries ---------- */
const byId = (arr, id) => arr.find((x) => x.id === id);
const patient = (id) => byId(DB.patients, id);
const doctor = (id) => byId(DB.doctors, id);
const proc = (id) => byId(DB.procedures, id);
const invoiceTotal = (i) => i.lines.reduce((s, l) => s + Number(l.price || 0), 0) - Number(i.discount || 0);
const invoicePaid = (i) => DB.payments.filter((p) => p.invoiceId === i.id).reduce((s, p) => s + Number(p.amount), 0);
const invoiceStatus = (i) => {
  if (i.status === 'void') return 'void';
  const paid = invoicePaid(i), total = invoiceTotal(i);
  if (paid <= 0) return 'open';
  return paid >= total ? 'paid' : 'partial';
};
const patientInvoices = (pid) => DB.invoices.filter((i) => i.patientId === pid && i.status !== 'void');
const patientBalance = (pid) => {
  const billed = patientInvoices(pid).reduce((s, i) => s + invoiceTotal(i), 0);
  const paid = DB.payments.filter((p) => p.patientId === pid).reduce((s, p) => s + Number(p.amount), 0);
  return billed - paid; // موجب = عليه فلوس، سالب = ليه رصيد
};
const planTotal = (pl) => pl.items.reduce((s, it) => s + Number(it.price || 0), 0) - Number(pl.discount || 0);
const isCritical = (pt) => (pt.conditions || []).some((c) => CRITICAL.includes(c));

/* عمولة الدكتور: بتتحسب على المبلغ اللي اتحصّل فعلاً، موزّع على بنود الفاتورة */
function commissionEntries(from, to) {
  const out = [];
  DB.payments.filter((p) => p.date >= from && p.date <= to && p.invoiceId).forEach((p) => {
    const inv = byId(DB.invoices, p.invoiceId);
    if (!inv || inv.status === 'void') return;
    const gross = inv.lines.reduce((s, l) => s + Number(l.price), 0) || 1;
    inv.lines.forEach((l) => {
      const d = doctor(l.doctorId);
      if (!d) return;
      const base = p.amount * (Number(l.price) / gross);
      out.push({ doctorId: d.id, date: p.date, patientId: inv.patientId, desc: l.desc, base, percent: d.commission, amount: base * d.commission / 100 });
    });
  });
  return out;
}

/* إضافة بند لفاتورة النهارده المفتوحة للمريض (أو فاتورة جديدة) */
function addToTodayInvoice(patientId, line) {
  const t = todayISO();
  let inv = DB.invoices.find((i) => i.patientId === patientId && i.date === t && i.status !== 'void' && invoicePaid(i) === 0);
  if (!inv) {
    inv = { id: uid(), no: nextINo(), patientId, date: t, lines: [], discount: 0, status: 'open' };
    DB.invoices.push(inv);
  }
  inv.lines.push(line);
  const p = proc(line.procId);
  if (p) DB.usage.push({ id: uid(), date: t, patientId, procId: p.id, cost: p.matCost });
  return inv;
}
