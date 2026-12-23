/* =========================================================
   الإقرارات (الموافقة المستنيرة)
   لكل إجراء صيغة: بيتعمل إيه، المضاعفات، البدائل، والتعليمات.
   الصيغ الجاهزة هنا مسودة للمراجعة، والمالك يعدّلها من الإعدادات.
   كل إقرار بيتحفظ بنص الصيغة وقت التوقيع، عشان لو الصيغة اتعدلت بعدين يفضل القديم زي ما هو.
   ========================================================= */

const CONSENT_INTRO = 'أنا الموقّع أدناه {المريض}، أقرّ بأن {الدكتور} شرح لي حالتي والعلاج المقترح وهو: {الإجراء}. فهمت الشرح، وأخدت فرصتي أسأل، واتردّ على كل أسئلتي بكلام فهمته.';

const CONSENT_OUTRO = [
  'أقرّ إن التاريخ المرضي والأدوية اللي قلتها للدكتور صحيحة وكاملة، ومخبّيتش أي مرض أو حساسية أو حمل.',
  'أعرف إن الطب مش علم مضمون مية في المية، ومفيش حد يقدر يضمن نتيجة معينة، والدكتور هيعمل أحسن ما عنده.',
  'أعرف إن لو ظهر أثناء العلاج حاجة ما كانتش باينة قبل كده، ممكن الدكتور يحتاج يغيّر الخطة، وهيرجعلي قبل أي تغيير كبير إلا في الطوارئ.',
  'ألتزم بتعليمات الدكتور بعد العلاج وبمواعيد المتابعة، وأعرف إن عدم الالتزام ممكن يأثر على النتيجة.',
  'من حقي أرجع في موافقتي في أي وقت قبل ما العلاج يبدأ.',
];

const ANESTHESIA = 'البنج الموضعي: تنميل في الشفايف واللسان لساعات، وممكن كدمة أو ألم مكان الإبرة، ونادرًا حساسية من البنج أو تنميل يطول (غالبًا بيروح لوحده).';

// المفتاح: كود الإجراء. الإجراءات الجديدة اللي مالهاش صيغة بتاخد صيغة النوع بتاعها، وبعدين الصيغة العامة.
const CONSENT_DEFAULTS = {
  p1: {
    what: 'كشف على الأسنان واللثة والفكين، وممكن صور أو أشعة لو محتاجين، وبعدها الدكتور يشرح التشخيص والعلاج المقترح وتكلفته.',
    risks: ['مفيش مضاعفات تُذكر للكشف نفسه.', 'ممكن التشخيص يتغير أو يتأكد بعد الأشعة أو بعد ما العلاج يبدأ.'],
    alts: ['إني ما أعملش كشف، ودي ممكن تأخر اكتشاف مشاكل وهي لسه صغيرة.'],
    after: [],
  },
  p2: {
    what: 'أشعة صغيرة على سنة أو أكتر عشان التشخيص أو متابعة العلاج.',
    risks: ['جرعة إشعاع صغيرة جدًا.', 'لازم أبلّغ الدكتور لو في احتمال حمل، عشان ياخد احتياطاته أو يأجل الأشعة.'],
    alts: ['التشخيص من غير أشعة، وده ممكن يخلّي مشاكل تحت اللثة أو جوه السنة ما تبانش.'],
    after: [],
  },
  p3: {
    what: 'إزالة الجير والبقع من على الأسنان وتحت حافة اللثة، وتلميع الأسنان.',
    risks: ['حساسية للبارد والسخن كام يوم.', 'نزيف خفيف من اللثة، خصوصًا لو اللثة ملتهبة.', 'ممكن تبان فراغات بين الأسنان كان الجير مغطيها.', 'ألم بسيط في اللثة يوم أو اتنين.'],
    alts: ['إني ما أعملش تنظيف، والجير يزيد ويعمل التهاب لثة وممكن يوصل لتخلخل الأسنان.'],
    after: ['معجون للحساسية لو احتجت.', 'مضمضة بمية وملح دافية.'],
  },
  p4: {
    what: 'إزالة التسوس من السنة وحشوها بحشو أبيض (كومبوزيت) بلون السنة.',
    risks: [ANESTHESIA, 'حساسية للبارد أو للعض أسابيع قليلة بعد الحشو.', 'لو التسوس عميق وقريب من العصب، ممكن السنة تحتاج علاج عصب بعدين، حتى لو الحشو اتعمل صح.', 'الحشو ممكن يتكسر أو يقع أو يتغير لونه مع الوقت ويحتاج يتغير.', 'ممكن يحصل تسوس جديد على حواف الحشو لو التنظيف مش كويس.'],
    alts: ['حشو أملجم (فضي).', 'تلبيسة أو حشو معمل (إنلاي) لو السنة متكسرة جامد.', 'إني ما أعالجش، والتسوس يكبر لحد ما يوصل للعصب أو السنة تتكسر.'],
    after: ['ما آكلش لحد ما البنج يروح.', 'لو العضة عالية أو في ألم بيزيد، أرجع للعيادة.'],
  },
  p5: {
    what: 'إزالة التسوس من السنة وحشوها بحشو أملجم (فضي).',
    risks: [ANESTHESIA, 'حساسية للبارد أو للعض أسابيع قليلة.', 'لو التسوس قريب من العصب، ممكن السنة تحتاج علاج عصب بعدين.', 'لونه فضي ومش شبه لون السنة.', 'ممكن يحصل تكسير في جدار السنة حوالين الحشو مع الوقت.', 'نادرًا حساسية من مكونات الأملجم.'],
    alts: ['حشو أبيض (كومبوزيت).', 'تلبيسة لو السنة ضعيفة.', 'إني ما أعالجش.'],
    after: ['ما أمضغش على السنة 24 ساعة.', 'لو العضة عالية أرجع للعيادة.'],
  },
  p6: {
    what: 'علاج عصب: فتح الضرس، تنضيف قنوات العصب من الالتهاب، تطهيرها، وحشوها. ممكن العلاج ياخد أكتر من جلسة. بعده الضرس غالبًا محتاج تلبيسة عشان ما يتكسرش.',
    risks: [ANESTHESIA, 'ألم أو تورم بعد الجلسة لكام يوم، وممكن يحتاج مسكن أو مضاد حيوي.', 'كسر أداة دقيقة جوه القناة، وممكن تفضل جوه أو تحتاج علاج تاني.', 'ثقب في جدار القناة أو جذر الضرس.', 'قنوات مقفولة أو ملتوية ممكن ما تتنضفش للآخر.', 'الضرس بعد العصب بيبقى أضعف ومعرض للكسر لو ما اتلبّسش.', 'نسبة نجاح العلاج عالية بس مش مضمونة، وممكن يحتاج إعادة علاج عصب أو جراحة صغيرة في طرف الجذر أو خلع.', 'تغيّر لون الضرس مع الوقت.'],
    alts: ['خلع الضرس، وبعدها زرعة أو كوبري أو طقم لتعويضه.', 'إني ما أعالجش، والالتهاب ممكن يزيد ويعمل خراج وتورم ووجع شديد.'],
    after: ['ما أمضغش على الضرس لحد ما العلاج والتلبيسة يخلصوا.', 'آخد الأدوية زي ما الدكتور قال.', 'لو في تورم بيزيد أو سخونية، أتصل بالعيادة فورًا.'],
  },
  p7: {
    what: 'علاج عصب سنة أمامية: فتح السنة من ورا، تنضيف القناة وتطهيرها وحشوها. ممكن تحتاج حشو تجميلي أو تلبيسة بعدها.',
    risks: [ANESTHESIA, 'ألم أو تورم كام يوم بعد الجلسة.', 'كسر أداة جوه القناة أو ثقب في الجذر (نادر).', 'السنة ممكن يتغير لونها وتغمق مع الوقت.', 'العلاج مش مضمون مية في المية، وممكن يحتاج إعادة أو جراحة طرف الجذر أو خلع.'],
    alts: ['خلع السنة وتعويضها بزرعة أو كوبري.', 'إني ما أعالجش، والالتهاب يزيد.'],
    after: ['ما أقطعش أكل ناشف بالسنة لحد ما العلاج يخلص.', 'لو في تورم بيزيد، أتصل بالعيادة.'],
  },
  p8: {
    what: 'خلع السنة أو الضرس من غير جراحة.',
    risks: [ANESTHESIA, 'نزيف لساعات بعد الخلع، وممكن نزيف أكتر لو باخد مسيلات.', 'ألم وتورم كام يوم.', 'التهاب مكان الخلع (الحق الناشف) بيعمل وجع شديد بعد 2-4 أيام ويحتاج أرجع للعيادة.', 'كسر جزء من الجذر، وممكن يحتاج جراحة صغيرة لإخراجه.', 'ضرر في سنة جنبها أو حشو أو تلبيسة.', 'في الضروس العلوية: ممكن فتحة بين الفم والجيوب الأنفية (نادر) تحتاج علاج.', 'المكان هيفضل فاضي، والأسنان اللي جنبه ممكن تتحرك لو ما اتعوضش.'],
    alts: ['علاج عصب وتلبيسة لو السنة ينفع تتصلح.', 'إني ما أخلعش، والالتهاب أو الوجع ممكن يزيد.'],
    after: ['أعض على الشاش نص ساعة.', 'ما أتمضمضش ولا أتفّ ولا أشرب بشفاطة ولا أدخن 24 ساعة.', 'أكل طري وبارد أول يوم.', 'لو النزيف ما وقفش أو الوجع زاد بعد كام يوم، أرجع للعيادة.'],
  },
  p9: {
    what: 'خلع جراحي: فتح اللثة، وممكن إزالة جزء من العظم أو تقسيم الضرس عشان يطلع، وبعدها خياطة. غالبًا لضرس العقل أو الضروس المدفونة أو المكسورة.',
    risks: [ANESTHESIA, 'ألم وتورم وكدمات أكتر من الخلع العادي، وبيزيدوا أول 2-3 أيام.', 'صعوبة في فتح البق كام يوم.', 'نزيف، والتهاب مكان الخلع (الحق الناشف).', 'في ضرس العقل السفلي: العصب اللي بيغذي الشفة والدقن واللسان قريب، وممكن يحصل تنميل فيهم. غالبًا مؤقت ويروح في أسابيع أو شهور، ونادرًا يكون دايم.', 'في الضروس العلوية: فتحة بين الفم والجيوب الأنفية (نادر).', 'كسر جزء من الجذر يفضل مكانه لو إخراجه خطر أكتر.', 'ضرر في الضرس اللي جنبه، ونادرًا جدًا كسر في الفك.', 'محتاج أفك الغرز أو أرجع للمتابعة.'],
    alts: ['المتابعة بالأشعة من غير خلع لو الضرس مش عامل مشاكل.', 'تحويل لجراح وجه وفكين.'],
    after: ['كمادات تلج أول يوم، 20 دقيقة كل ساعة.', 'آخد المضاد الحيوي والمسكن زي ما الدكتور قال.', 'ما أتمضمضش ولا أتفّ ولا أشرب بشفاطة ولا أدخن 24 ساعة، وبعدها مية وملح دافية.', 'لو التورم زاد بعد اليوم التالت أو في سخونية أو تنميل ما راحش، أتصل بالعيادة.'],
  },
  p10: {
    what: 'تاج (تلبيسة) زيركون: برد السنة من كل ناحية، أخد مقاس، تلبيسة مؤقتة، وبعدها تركيب التاج اللي اتعمل في المعمل.',
    risks: [ANESTHESIA, 'حساسية بعد البرد والتركيب.', 'السنة ممكن تحتاج علاج عصب بعد البرد حتى لو كانت سليمة قبل كده.', 'التلبيسة المؤقتة ممكن تقع وأحتاج أرجع أثبتها.', 'اللون والشكل بيتفق عليهم قبل التركيب، والزيركون مش بيتعدل لونه بعد ما يتعمل.', 'التاج ممكن يتفك أو يتكسر مع الوقت، أو يحصل تسوس تحت حافته لو التنظيف مش كويس.', 'ممكن احتكاك أو ارتداد بسيط في اللثة حوالين الحافة مع الوقت.'],
    alts: ['تاج بورسلين على معدن.', 'حشو كبير لو السنة تستحمل.', 'إني ما ألبّسش، والسنة تفضل معرضة للكسر.'],
    after: ['ما أمضغش حاجة لزجة أو ناشفة على المؤقت.', 'تنظيف كويس وخيط بين الأسنان.', 'لو التاج اتفك، أحتفظ بيه وأجي العيادة.'],
  },
  p11: {
    what: 'تاج (تلبيسة) بورسلين: برد السنة، أخد مقاس، تلبيسة مؤقتة، وبعدها تركيب التاج.',
    risks: [ANESTHESIA, 'حساسية بعد البرد والتركيب.', 'السنة ممكن تحتاج علاج عصب بعد البرد.', 'البورسلين ممكن يتشرخ أو تقع منه حتة، خصوصًا لو بضغط على أسناني.', 'ممكن خط رمادي يبان عند اللثة مع الوقت في البورسلين على معدن.', 'التاج ممكن يتفك أو يحصل تسوس تحته.'],
    alts: ['تاج زيركون.', 'حشو كبير لو السنة تستحمل.', 'إني ما ألبّسش.'],
    after: ['ما أمضغش حاجة لزجة على المؤقت.', 'تنظيف كويس وخيط بين الأسنان.'],
  },
  p12: {
    what: 'زرعة: تركيب مسمار تيتانيوم جوه عظم الفك مكان السنة الناقصة، وبعد فترة التحام (غالبًا 3-6 شهور) يتركب عليه تاج. ممكن نحتاج أشعة مقطعية قبلها، وممكن نحتاج نضيف عظم أو نرفع الجيوب الأنفية.',
    risks: [ANESTHESIA, 'ألم وتورم وكدمات كام يوم بعد الجراحة.', 'الزرعة ممكن ما تلتحمش بالعظم وتحتاج تتشال وتتعاد بعد فترة.', 'التهاب حوالين الزرعة، خصوصًا مع التدخين أو السكر غير المنضبط أو التنظيف الضعيف.', 'في الفك السفلي: تنميل في الشفة أو الدقن لو العصب اتأثر (نادر)، وممكن يطول.', 'في الفك العلوي: تأثير على الجيوب الأنفية.', 'العظم ممكن يطلع مش كفاية، ونحتاج تطعيم عظم بتكلفة ووقت زيادة.', 'التاج اللي فوق الزرعة ممكن يتفك أو مسماره يرتخي ويحتاج ربط.', 'التدخين والسكر وبعض أدوية العظام بيقللوا نسبة النجاح، ولازم أبلّغ الدكتور بيهم.'],
    alts: ['كوبري ثابت على الأسنان اللي جنب المكان (محتاج برد أسنان سليمة).', 'طقم متحرك.', 'إني أسيب المكان فاضي، والأسنان اللي جنبه ممكن تميل والعظم يقل مع الوقت.'],
    after: ['كمادات تلج أول يوم، وأكل طري.', 'آخد الأدوية زي ما الدكتور قال.', 'ما أدخنش على الأقل أسبوعين، والأحسن خالص.', 'أحضر كل مواعيد المتابعة، وأنضّف حوالين الزرعة كويس طول عمرها.'],
  },
  p13: {
    what: 'تبييض بالليزر في العيادة: جل تبييض على الأسنان مع حماية اللثة، وتنشيطه بالضوء على كام مرة في الجلسة.',
    risks: ['حساسية في الأسنان للبارد والسخن، غالبًا يوم أو اتنين، وأحيانًا أكتر.', 'تهيّج أو بقع بيضا مؤقتة في اللثة لو الجل لمسها.', 'النتيجة بتختلف من شخص للتاني، ومفيش درجة لون مضمونة.', 'الحشو والتلبيسات والفينير مش بيبيّضوا، وممكن لونهم ما يبقاش شبه الأسنان بعد التبييض ويحتاجوا يتغيروا.', 'اللون بيرجع يغمق تدريجيًا مع الوقت، خصوصًا مع الشاي والقهوة والتدخين.', 'ما ينفعش للحامل أو المرضعة.'],
    alts: ['تبييض منزلي بقوالب.', 'فينير أو تلبيسات لو التصبغ شديد.', 'تنظيف وتلميع بس.', 'إني ما أعملش تبييض.'],
    after: ['48 ساعة بعيد عن الأكل والشرب الملوّن (شاي، قهوة، كولا، صلصة، تدخين).', 'معجون حساسية لو احتجت.'],
  },
  p14: {
    what: 'فينير إيماكس: برد طبقة رفيعة من وش السنة، أخد مقاس، فينير مؤقت، وبعدها لصق قشرة خزف رفيعة على وش السنة.',
    risks: [ANESTHESIA, 'البرد مش بيرجع، والسنة هتفضل محتاجة فينير أو تلبيسة طول العمر.', 'حساسية بعد البرد واللصق.', 'الفينير ممكن يتشرخ أو يتكسر أو يقع، خصوصًا مع قضم الأظافر أو فتح حاجات بالسنان أو الضغط عليها بالليل.', 'اللون والشكل بيتفق عليهم قبل اللصق، وبعد اللصق تغييرهم معناه فينير جديد.', 'ممكن يحصل تغير في لون الحواف أو تسوس تحتها مع الوقت.', 'نادرًا تحتاج السنة علاج عصب.', 'الفينير عمره الافتراضي سنين وبعدها ممكن يحتاج يتغير.'],
    alts: ['تبييض.', 'حشو تجميلي (كومبوزيت فينير).', 'تقويم لو المشكلة في ترتيب الأسنان.', 'تلبيسات.', 'إني ما أعملش حاجة.'],
    after: ['ما أقطعش أكل ناشف بالسنان الأمامية.', 'واقي ليلي لو بضغط على أسناني.', 'تنظيف كويس وخيط.'],
  },
  p15: {
    what: 'طقم كامل متحرك: كذا مقاس وتجربة، وبعدها تسليم الطقم وتعديله في زيارات متابعة.',
    risks: ['فترة تعوّد: صعوبة في الكلام والأكل وزيادة ريق أول أسابيع.', 'تقرّحات في اللثة محتاجة تعديلات في الطقم.', 'الطقم السفلي بالذات ممكن ما يثبتش كويس لو العظم قليل.', 'العظم بيقل مع الوقت، والطقم بيحتاج تبطين أو تغيير كل كام سنة.', 'ممكن يتكسر لو وقع.'],
    alts: ['طقم مثبت على زرعات.', 'كوبري على زرعات.', 'إني ما أركبش طقم.'],
    after: ['أقلعه بالليل وأنضفه وأحطه في مية.', 'أرجع للعيادة لو في تقرح ما بيخفش.'],
  },
  p16: {
    what: 'تقويم معدني: تركيب براكيتس وسلك على الأسنان، وتغيير وشد السلك بشكل دوري. مدته غالبًا سنة ونص لتلات سنين حسب الحالة، وبعده مثبّت.',
    risks: ['ألم وضغط في الأسنان كام يوم بعد كل شدة.', 'جروح في الخدود والشفايف من البراكيتس في الأول.', 'بقع بيضا أو تسوس حوالين البراكيتس لو التنظيف مش كويس.', 'التهاب لثة.', 'قِصر في جذور الأسنان (غالبًا بسيط وملوش أثر، ونادرًا يكون ملحوظ).', 'المدة ممكن تطول عن المتوقع، خصوصًا لو المواعيد اتأخرت أو البراكيتس وقعت كتير.', 'الأسنان ممكن ترجع تتحرك بعد التقويم لو ما لبستش المثبّت.', 'نادرًا تأثير على مفصل الفك.'],
    alts: ['تقويم شفاف.', 'فينير أو حشو تجميلي للحالات البسيطة.', 'إني ما أعملش تقويم.'],
    after: ['تنظيف بعد كل أكل وفرشة تقويم.', 'بعيد عن الأكل الناشف واللزج.', 'ألتزم بمواعيد الشدّ.', 'ألبس المثبّت زي ما الدكتور قال بعد ما التقويم يخلص.'],
  },
  p17: {
    what: 'زيارة متابعة وشد للتقويم.',
    risks: ['ألم وضغط كام يوم بعد الشد.', 'جروح بسيطة من السلك.'],
    alts: ['تأجيل المتابعة، وده بيطوّل مدة التقويم.'],
    after: ['مسكن خفيف لو احتجت.', 'شمع تقويم على أي سلك بيجرح.'],
  },
  p18: {
    what: 'حشو عصب لسنة لبني (بلبوتومي): إزالة الجزء الملتهب من العصب في تاج السنة، ووضع دوا عليه، وحشو السنة، وغالبًا تلبيسة أطفال بعدها.',
    risks: [ANESTHESIA + ' والطفل لازم ما يعضّش شفايفه أو لسانه وهو متنمل، لأن ده بيعمل جروح.', 'ألم بسيط بعد العلاج.', 'العلاج ممكن ما ينجحش، والسنة تحتاج علاج عصب كامل أو خلع.', 'لو العلاج ما نجحش، الالتهاب ممكن يأثر على السنة الدايمة اللي تحتها.', 'تعاون الطفل بيأثر على العلاج، وممكن نحتاج نأجل أو نكمل على كذا جلسة.'],
    alts: ['خلع السنة، ومع حافظ مسافة لو محتاج.', 'إني ما أعالجش، والالتهاب يزيد.'],
    after: ['الطفل ما ياكلش لحد ما البنج يروح، وتراقبه ما يعضّش شفايفه.', 'لو في تورم، اتصل بالعيادة.'],
  },
};

const CONSENT_BY_CAT = {
  'تشخيص': 'p1', 'وقائي': 'p3', 'حشو': 'p4', 'عصب': 'p6', 'جراحة': 'p8', 'تركيبات': 'p11', 'زرع': 'p12', 'تجميل': 'p14', 'تقويم': 'p16', 'أطفال': 'p18',
};
const CONSENT_GENERIC = {
  what: 'الإجراء اللي الدكتور شرحه لي.',
  risks: [ANESTHESIA, 'ألم أو تورم بسيط بعد الإجراء.', 'النتيجة مش مضمونة مية في المية، وممكن نحتاج علاج تاني.'],
  alts: ['البدائل اللي الدكتور شرحها لي.', 'إني ما أعالجش.'],
  after: ['ألتزم بتعليمات الدكتور.'],
};

/* صيغة الإجراء: المعدّلة من الإعدادات، وإلا الجاهزة، وإلا صيغة النوع، وإلا العامة */
function consentFor(procId) {
  const custom = DB.settings.consents && DB.settings.consents[procId];
  if (custom) return custom;
  if (CONSENT_DEFAULTS[procId]) return CONSENT_DEFAULTS[procId];
  const pr = proc(procId);
  const byCat = pr && CONSENT_BY_CAT[pr.cat];
  return byCat ? CONSENT_DEFAULTS[byCat] : CONSENT_GENERIC;
}
const consentHasOwn = (procId) => !!((DB.settings.consents && DB.settings.consents[procId]) || CONSENT_DEFAULTS[procId]);

/* نص الإقرار كامل لمريض ودكتور وقايمة إجراءات. بيرجع object بيتحفظ مع التوقيع زي ما هو. */
function buildConsentDoc(patientId, doctorId, procIds) {
  const p = patient(patientId), d = doctor(doctorId);
  const names = procIds.map((id) => proc(id)?.name || '').filter(Boolean);
  const fill = (s) => s.replace(/\{المريض\}/g, p.name).replace(/\{الدكتور\}/g, d ? d.name : 'الدكتور').replace(/\{الإجراء\}/g, names.join('، '));
  return {
    intro: fill(DB.settings.consentIntro || CONSENT_INTRO),
    sections: procIds.map((id) => { const c = consentFor(id); return { procId: id, name: proc(id)?.name || '', what: fill(c.what), risks: c.risks.map(fill), alts: c.alts.map(fill), after: (c.after || []).map(fill) }; }),
    outro: (DB.settings.consentOutro || CONSENT_OUTRO).map(fill),
  };
}

function consentDocHTML(doc, open = true) {
  const ul = (arr) => `<ul class="cons-ul">${arr.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  return `<div class="cons-doc">
    <p>${esc(doc.intro)}</p>
    ${doc.sections.map((s) => `<details class="cons-sec" ${open ? 'open' : ''}><summary><b>${esc(s.name)}</b></summary>
      <div class="cons-h">العلاج ده إيه</div><p>${esc(s.what)}</p>
      <div class="cons-h">المضاعفات والمخاطر المحتملة</div>${ul(s.risks)}
      <div class="cons-h">البدائل</div>${ul(s.alts)}
      ${s.after.length ? `<div class="cons-h">التعليمات بعد العلاج</div>${ul(s.after)}` : ''}
    </details>`).join('')}
    <div class="cons-h">وأقرّ كمان إن:</div>${ul(doc.outro)}
  </div>`;
}

/* الحقول المشتركة بين كل أماكن التوقيع: اسم المريض بخطه + خانة إني فهمت */
function consentAckHTML(p) {
  return `<label class="row cons-ack"><input type="checkbox" id="consAck"> <span>قريت الإقرار ده، واتشرحلي، وفهمت المضاعفات والبدائل، وموافق.</span></label>
    <div class="form-grid" style="margin-top:8px"><label class="full">اسمك بالكامل (أو اسم ولي الأمر وصلته بالمريض)<input id="consName" placeholder="${esc(p.name)}"></label></div>`;
}
function consentAckOk() {
  if (!document.getElementById('consAck')?.checked) { toast('لازم تعلّم على إنك قريت الإقرار وفهمته'); return false; }
  if (val('consName').length < 3) { toast('اكتب الاسم بالكامل'); return false; }
  return true;
}

/* حفظ إقرار متوقّع */
function saveConsentRecord({ patientId, doctorId, procIds, signature, signerName, source, planId = null, by = null }) {
  const doc = buildConsentDoc(patientId, doctorId, procIds);
  const rec = { id: 'cn' + uid(), patientId, doctorId, procIds, planId, doc, signature, signerName, source, at: new Date().toISOString(), by: by || currentUser()?.name || '' };
  DB.consents.push(rec);
  logA('توقيع إقرار', procIds.map((id) => proc(id)?.name).join('، '), patientId, by);
  return rec;
}

const fmtDateTime = (iso) => { const d = new Date(iso); return `${fmtDate(iso.slice(0, 10))} — ${d.toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' })}`; };

/* ---------- تبويب الإقرارات في ملف المريض ---------- */
function tabConsents(p) {
  const list = DB.consents.filter((c) => c.patientId === p.id).sort((a, b) => b.at.localeCompare(a.at));
  $('#ptTab').innerHTML = `<div class="card"><div class="card-head"><h3>الإقرارات المتوقّعة</h3>
      <button class="btn primary sm" onclick="openConsent('${p.id}')">+ إقرار جديد</button></div>
    ${list.length ? `<table class="tbl"><thead><tr><th>التاريخ</th><th>الإجراء</th><th>الدكتور</th><th>وقّع</th><th>من</th><th></th></tr></thead><tbody>
      ${list.map((c) => `<tr><td>${fmtDateTime(c.at)}</td><td class="bold">${esc(c.doc.sections.map((s) => s.name).join('، '))}</td><td>${esc(doctor(c.doctorId)?.name || '')}</td><td>${esc(c.signerName)}</td>
        <td>${c.source === 'mobile' ? badge('موبايل المريض') : badge('في العيادة', 'gray')}</td>
        <td><button class="btn sm" onclick="viewConsent('${c.id}')">عرض</button> <button class="btn sm ghost" onclick="printConsent('${c.id}')">🖨 طباعة</button></td></tr>`).join('')}
    </tbody></table>` : '<div class="empty">مفيش إقرارات لسه. أي خطة علاج المريض يوقّع عليها في العيادة بيتعمل معاها إقرار لوحده. الإقرار مش بيتبعت للمريض على لينك الخطة.</div>'}
  </div>`;
}

/* إقرار جديد من العيادة (من غير خطة) */
function openConsent(patientId, procIds = null) {
  const p = patient(patientId);
  const planned = DB.plans.filter((pl) => pl.patientId === patientId && ['draft', 'presented', 'accepted', 'in_progress'].includes(pl.status)).flatMap((pl) => pl.items.filter((i) => i.status === 'planned').map((i) => i.procId));
  const pre = new Set(procIds || planned);
  const defDoc = currentUser()?.doctorId || DB.plans.find((pl) => pl.patientId === patientId)?.doctorId || DB.doctors[0].id;
  window._consDoc = defDoc;
  openModal({
    title: `إقرار وموافقة — ${esc(p.name)}`,
    wide: true,
    body: `<div class="form-grid">
        <label>الدكتور<select id="consDr" onchange="window._consDoc=this.value;refreshConsent('${patientId}')">${DB.doctors.map((d) => `<option value="${d.id}" ${d.id === defDoc ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</select></label>
      </div>
      <div class="small muted" style="margin:10px 0 6px">اختار الإجراءات</div>
      <div class="chips" id="consProcs">${DB.procedures.map((pr) => `<button type="button" class="chip ${pre.has(pr.id) ? 'sel' : ''}" data-id="${pr.id}" onclick="this.classList.toggle('sel');refreshConsent('${patientId}')">${esc(pr.name)}</button>`).join('')}</div>
      <div id="consBody" style="margin-top:12px"></div>
      ${consentAckHTML(p)}
      <div class="small muted" style="margin:12px 0 6px">توقيع المريض</div>
      <canvas id="sig" class="sig-pad"></canvas>
      <div class="row"><button class="btn sm ghost" onclick="clearSig()">مسح التوقيع</button></div>`,
    foot: `<div class="spacer"></div><button class="btn" onclick="closeModal()">إلغاء</button><button class="btn primary" onclick="submitConsent('${patientId}')">✓ حفظ الإقرار</button>`,
    onMount: () => { refreshConsent(patientId); initSig(); },
  });
}
const consSelected = () => [...document.querySelectorAll('#consProcs .chip.sel')].map((b) => b.dataset.id);
function refreshConsent(patientId) {
  const ids = consSelected();
  $('#consBody').innerHTML = ids.length ? consentDocHTML(buildConsentDoc(patientId, window._consDoc, ids), ids.length === 1) : '<div class="empty small">اختار إجراء واحد على الأقل</div>';
}
function submitConsent(patientId) {
  const ids = consSelected();
  if (!ids.length) { toast('اختار إجراء واحد على الأقل'); return; }
  if (!consentAckOk()) return;
  if (!window._sigDirty) { toast('محتاجين توقيع المريض'); return; }
  saveConsentRecord({ patientId, doctorId: window._consDoc, procIds: ids, signature: $('#sig').toDataURL('image/png'), signerName: val('consName'), source: 'clinic' });
  saveDB(); closeModal(); rerender();
  toast('الإقرار اتحفظ في ملف المريض ✓');
}

function viewConsent(id) {
  const c = byId(DB.consents, id);
  openModal({
    title: 'إقرار متوقّع',
    wide: true,
    body: `${consentDocHTML(c.doc, false)}
      <div class="cons-signed"><div>الاسم: <b>${esc(c.signerName)}</b></div><div>التاريخ: <b>${fmtDateTime(c.at)}</b></div><div>الدكتور: <b>${esc(doctor(c.doctorId)?.name || '')}</b></div>
      <img src="${c.signature}" alt="التوقيع"></div>`,
    foot: `<div class="spacer"></div><button class="btn primary" onclick="printConsent('${c.id}')">🖨 طباعة / PDF</button>`,
  });
}

function printConsent(id) {
  const c = byId(DB.consents, id), p = patient(c.patientId), d = doctor(c.doctorId);
  let root = document.getElementById('printRoot');
  if (!root) { root = document.createElement('div'); root.id = 'printRoot'; document.body.appendChild(root); }
  root.innerHTML = `<div class="rx-paper cons-paper">
    <div class="report-head"><div><h2>إقرار وموافقة على العلاج</h2><div class="muted">${esc(p.name)} · ${esc(p.code)}${p.phone ? ' · ' + esc(p.phone) : ''}</div></div>
      <div style="text-align:left"><b>${esc(DB.clinic.name)}</b><div class="small muted">${esc(DB.clinic.address)}<br>${esc(DB.clinic.phone)}</div></div></div>
    ${consentDocHTML(c.doc, true)}
    <div class="cons-signed"><div>الاسم: <b>${esc(c.signerName)}</b></div><div>التاريخ والساعة: <b>${fmtDateTime(c.at)}</b></div>
      <img src="${c.signature}" alt=""></div>
    <div class="row" style="margin-top:30px"><div class="rx-sign" style="flex:1">توقيع الطبيب: ${esc(d?.name || '')}</div><div class="rx-sign" style="flex:1">شاهد</div></div>
  </div>`;
  document.body.classList.add('print-rx');
  const done = () => { document.body.classList.remove('print-rx'); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  if (inFrame) toast('لو الطباعة ما اشتغلتش هنا، هتشتغل لما ترفع السيستم على الدومين بتاعك');
  try { window.print(); } catch (e) { /* المعاينة بتمنع الطباعة */ }
  setTimeout(done, 1500);
}

/* ---------- الإعدادات: تعديل الصيغ ---------- */
function settingsConsents(el) {
  el.innerHTML = `<div class="card"><div class="card-head"><h3>صيغ الإقرارات</h3><span class="small muted">دي مسودة جاهزة. راجعها مع محامي أو النقابة قبل ما تعتمد عليها.</span></div>
    <table class="tbl"><thead><tr><th>الإجراء</th><th>النوع</th><th>الصيغة</th><th></th></tr></thead><tbody>
    ${DB.procedures.map((pr) => {
      const mine = DB.settings.consents && DB.settings.consents[pr.id];
      return `<tr><td class="bold">${esc(pr.name)}</td><td>${esc(pr.cat)}</td>
        <td>${mine ? badge('معدّلة') : consentHasOwn(pr.id) ? badge('جاهزة', 'good') : badge('بتاخد صيغة النوع', 'warn')}</td>
        <td><button class="btn sm" onclick="openConsentEdit('${pr.id}')">✎ تعديل</button></td></tr>`;
    }).join('')}
    </tbody></table>
    <p class="small muted" style="margin-top:10px">تقدر تكتب {المريض} و{الدكتور} و{الإجراء} في أي حتة، والسيستم بيحط مكانهم الاسم الحقيقي. أي تعديل بيمشي على الإقرارات الجديدة بس، والقديمة بتفضل بالنص اللي اتوقّع عليه.</p>
  </div>
  <div class="card" style="margin-top:16px"><div class="card-head"><h3>المقدمة والبنود العامة</h3><button class="btn sm" onclick="openConsentGeneral()">✎ تعديل</button></div>
    ${consentDocHTML({ intro: DB.settings.consentIntro || CONSENT_INTRO, sections: [], outro: DB.settings.consentOutro || CONSENT_OUTRO })}
  </div>`;
}
const linesOf = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean);
function openConsentEdit(procId) {
  const c = consentFor(procId), pr = proc(procId);
  openModal({
    title: `صيغة إقرار — ${esc(pr.name)}`,
    wide: true,
    body: `<div class="form-grid">
      <label class="full">العلاج ده إيه<textarea id="ce_what" rows="3">${esc(c.what)}</textarea></label>
      <label class="full">المضاعفات (كل سطر بند)<textarea id="ce_risks" rows="8">${esc(c.risks.join('\n'))}</textarea></label>
      <label class="full">البدائل (كل سطر بند)<textarea id="ce_alts" rows="4">${esc(c.alts.join('\n'))}</textarea></label>
      <label class="full">التعليمات بعد العلاج (كل سطر بند)<textarea id="ce_after" rows="4">${esc((c.after || []).join('\n'))}</textarea></label>
    </div>`,
    foot: `${DB.settings.consents && DB.settings.consents[procId] ? `<button class="btn ghost" onclick="resetConsent('${procId}')">رجّع الصيغة الجاهزة</button>` : ''}<div class="spacer"></div><button class="btn" onclick="closeModal()">إلغاء</button><button class="btn primary" onclick="saveConsentEdit('${procId}')">حفظ</button>`,
  });
}
function saveConsentEdit(procId) {
  const c = { what: val('ce_what'), risks: linesOf(val('ce_risks')), alts: linesOf(val('ce_alts')), after: linesOf(val('ce_after')) };
  if (!c.what || !c.risks.length) { toast('اكتب وصف العلاج والمضاعفات على الأقل'); return; }
  DB.settings.consents = DB.settings.consents || {};
  DB.settings.consents[procId] = c;
  logA('تعديل صيغة إقرار', proc(procId).name);
  saveDB(); closeModal(); rerender(); toast('الصيغة اتحفظت ✓');
}
function resetConsent(procId) {
  delete DB.settings.consents[procId];
  logA('رجوع للصيغة الجاهزة', proc(procId).name);
  saveDB(); closeModal(); rerender();
}
function openConsentGeneral() {
  openModal({
    title: 'المقدمة والبنود العامة',
    wide: true,
    body: `<div class="form-grid">
      <label class="full">المقدمة<textarea id="cg_intro" rows="3">${esc(DB.settings.consentIntro || CONSENT_INTRO)}</textarea></label>
      <label class="full">البنود العامة (كل سطر بند)<textarea id="cg_outro" rows="7">${esc((DB.settings.consentOutro || CONSENT_OUTRO).join('\n'))}</textarea></label>
    </div>`,
    foot: `<div class="spacer"></div><button class="btn" onclick="closeModal()">إلغاء</button><button class="btn primary" onclick="saveConsentGeneral()">حفظ</button>`,
  });
}
function saveConsentGeneral() {
  DB.settings.consentIntro = val('cg_intro') || null;
  const o = linesOf(val('cg_outro'));
  DB.settings.consentOutro = o.length ? o : null;
  logA('تعديل البنود العامة للإقرار', '');
  saveDB(); closeModal(); rerender(); toast('اتحفظ ✓');
}
