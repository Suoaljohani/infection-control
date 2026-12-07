// Default round checklists for Alhadithah General Hospital.
// Source: Saudi MOH – General Directorate of Infection Prevention & Control (GDIPC),
// "National Guide for Auditors in Infection Control Auditing Strategies for
// Healthcare Facilities", Version 6, January 2025. Every item carries the code of
// the guide criterion it is derived from. Items are phrased for unit rounds
// (observation / staff interview); admins can edit everything in the app.
//
// Item tuple: [code, arabic, english, critical?]

export const SOURCE = {
  ar: 'الدليل الوطني لمدققي مكافحة العدوى – الإصدار السادس 2025 (الإدارة العامة للوقاية من العدوى ومكافحتها – وزارة الصحة)',
  en: 'MOH GDIPC – National Guide for Auditors in Infection Control, Version 6 (Jan 2025)',
};

export const CATEGORIES = [
  { id: 'key', ar: 'الإجراءات الأساسية', en: 'Key Measures' },
  { id: 'bundle', ar: 'حزم الرعاية', en: 'Care Bundles' },
  { id: 'dept', ar: 'الأقسام المتخصصة', en: 'Departmental' },
  { id: 'support', ar: 'الخدمات المساندة', en: 'Supportive Services' },
  { id: 'reprocess', ar: 'إعادة معالجة الأجهزة', en: 'Device Reprocessing' },
];

const RAW = [
  // ───────────────────────── KEY MEASURES ─────────────────────────
  {
    id: 'hand-hygiene', category: 'key', icon: 'Hand', color: '#2BAAE2', ref: 'B-1',
    title: 'نظافة الأيدي', titleEn: 'Hand Hygiene',
    desc: 'مرافق وأدوات نظافة الأيدي وممارسات الكوادر وفق لحظات منظمة الصحة العالمية الخمس.',
    sections: [
      { title: 'المرافق والمستلزمات', titleEn: 'Facilities & Supplies', items: [
        ['B-1.2', 'أحواض غسيل الأيدي متوفرة وسهلة الوصول (حوض لكل 2–4 أسرّة في الرعاية الحرجة وحوض في كل غرفة مريض)', 'Hand-washing sinks available & accessible (1 per 2–4 beds in critical care, 1 per patient room)'],
        ['B-1.2', 'توفر الماء الساخن والبارد والصابون العادي والمطهر والمناشف الورقية', 'Hot & cold water, plain and antimicrobial soap, and paper towels available'],
        ['B-1.2', 'الأحواض نظيفة وبحالة جيدة ولا تُستخدم لأغراض أخرى أو للتخزين', 'Sinks clean, in good repair and not used for storage or other purposes'],
        ['B-1.2', 'موزعات المطهر الكحولي متوفرة عند نقطة الرعاية وممتلئة وغير منتهية الصلاحية', 'Alcohol hand-rub dispensers at point of care, filled and in date'],
      ]},
      { title: 'التوعية والملصقات', titleEn: 'Visual Alerts', items: [
        ['B-1.5', 'ملصقات اللحظات الخمس وطريقة الغسل والفرك معلقة بوضوح', 'WHO 5 Moments, hand-wash and hand-rub posters clearly displayed'],
        ['B-1.5', 'الكوادر على دراية بمحتوى الملصقات واللحظات الخمس', 'HCWs are oriented about the visual alerts and the 5 Moments'],
      ]},
      { title: 'الممارسة (ملاحظة 8–10 من الكوادر)', titleEn: 'Practice (observe 8–10 HCWs)', items: [
        ['B-1.6', 'نظافة الأيدي قبل ملامسة المريض', 'Hand hygiene before touching a patient', true],
        ['B-1.6', 'نظافة الأيدي قبل الإجراءات النظيفة/المعقمة', 'Hand hygiene before clean/aseptic procedure', true],
        ['B-1.6', 'نظافة الأيدي بعد خطر التعرض لسوائل الجسم', 'Hand hygiene after body-fluid exposure risk', true],
        ['B-1.6', 'نظافة الأيدي بعد ملامسة المريض', 'Hand hygiene after touching a patient', true],
        ['B-1.6', 'نظافة الأيدي بعد ملامسة محيط المريض', 'Hand hygiene after touching patient surroundings'],
        ['B-1.6', 'التقنية صحيحة والمدة مناسبة (فرك 20–30 ثانية / غسل 40–60 ثانية)', 'Correct technique and duration (rub 20–30 s / wash 40–60 s)'],
        ['B-1.6', 'أظافر قصيرة دون طلاء أو أظافر صناعية ودون حُلي أسفل المرفق', 'Short nails, no polish/artificial nails, bare below the elbows'],
      ]},
      { title: 'المتابعة', titleEn: 'Monitoring', items: [
        ['B-1.4', 'نتائج الامتثال لنظافة الأيدي في الوحدة معروضة/معروفة للكوادر', 'Unit hand-hygiene compliance results are displayed / known to staff'],
      ]},
    ],
  },
  {
    id: 'ppe', category: 'key', icon: 'Shield', color: '#1691D0', ref: 'B-2',
    title: 'معدات الوقاية الشخصية', titleEn: 'Personal Protective Equipment',
    desc: 'توفر معدات الوقاية وجودتها وسلامة الارتداء والخلع والتخلص.',
    sections: [
      { title: 'التوفر', titleEn: 'Availability', items: [
        ['B-2.2', 'القفازات والأرواب والكمامات الجراحية متوفرة بكميات كافية وبمقاسات مختلفة', 'Gloves, gowns and surgical masks available in adequate amounts and sizes'],
        ['B-2.2', 'واقيات العين/الوجه وكمامات N95 متوفرة عند الحاجة', 'Eye/face protection and N95 respirators available when indicated'],
        ['B-2.2', 'معدات الوقاية مخزنة بشكل نظيف وبعيداً عن مصادر التلوث', 'PPE stored clean and away from contamination'],
      ]},
      { title: 'الاستخدام', titleEn: 'Use', items: [
        ['B-2.3', 'اختيار معدات الوقاية مناسب للإجراء ونوع العزل', 'PPE selected appropriately for the task and precautions', true],
        ['B-2.3', 'تسلسل الارتداء والخلع صحيح', 'Correct donning and doffing sequence', true],
        ['B-2.3', 'نظافة الأيدي بعد خلع القفازات ومعدات الوقاية', 'Hand hygiene performed after removing gloves/PPE'],
        ['B-2.3', 'لا يتم ارتداء القفازات أو الأرواب خارج منطقة المريض (الممرات/محطة التمريض)', 'Gloves/gowns not worn outside patient zone (corridors, nursing station)'],
        ['B-2.3', 'التخلص من معدات الوقاية في الحاوية الصحيحة', 'PPE discarded in the correct waste container'],
        ['B-2.4', 'الكوادر المعنية لديها اختبار ملاءمة (Fit test) ساري لكمامة N95', 'Relevant HCWs have a valid N95 fit test'],
      ]},
    ],
  },
  {
    id: 'isolation', category: 'key', icon: 'DoorClosed', color: '#283A83', ref: 'B-3',
    title: 'احتياطات العزل', titleEn: 'Isolation Precautions',
    desc: 'الاحتياطات القياسية والمبنية على طرق الانتقال وغرف العزل الهوائي (AIIR).',
    sections: [
      { title: 'غرفة العزل', titleEn: 'Isolation Room', items: [
        ['B-3.2', 'حوض غسيل سريري بتشغيل دون لمس داخل الغرفة أو الغرفة الأمامية', 'Hands-free clinical hand-wash sink inside room or anteroom'],
        ['B-3.3', 'الغرفة مزودة بدورة مياه ودش خاص', 'Room has a private toilet and shower'],
        ['B-3.4', 'معدات الوقاية والمطهر الكحولي متوفرة خارج الغرفة أو في الغرفة الأمامية', 'PPE and alcohol hand-rub available outside the room / in anteroom'],
        ['B-3.9', 'لافتة العزل واضحة، ثنائية اللغة، ملونة حسب النوع ومطابقة للتشخيص', 'Isolation sign clear, bilingual, colour-coded and matches diagnosis', true],
        ['B-3.8', 'معدات الرعاية غير الحرجة مخصصة للمريض أو تُنظف وتُطهر قبل مشاركتها', 'Non-critical equipment dedicated, or cleaned & disinfected before sharing'],
      ]},
      { title: 'الممارسات', titleEn: 'Practices', items: [
        ['B-3.5', 'خلع معدات الوقاية داخل الغرفة، وخلع N95 خارج غرفة العزل الهوائي بعد إغلاق الباب', 'PPE doffed inside room; N95 removed outside AIIR after door closure', true],
        ['B-3.6', 'الزوار يتلقون التعليمات قبل الدخول ويلتزمون بالاحتياطات', 'Visitors instructed before entry and comply with precautions'],
        ['B-3.7', 'سجل دخول متوفر ومستخدم لغرف العزل الهوائي', 'Entry log book available and used for airborne isolation rooms'],
        ['B-3.11', 'نقل المريض المعزول للضرورة الطبية فقط مع بطاقة نقل عزل ملونة', 'Isolated patient transfer only when necessary, with colour-coded transport card'],
        ['B-3.12', 'تغطية الآفات الجلدية للمريض في عزل التلامس عند النقل', 'Contact-isolation patient lesions covered during transport'],
        ['B-3.13', 'المريض في العزل الرذاذي/الهوائي يرتدي كمامة جراحية أثناء النقل', 'Droplet/airborne patient wears surgical mask during transport'],
        ['B-3.14', 'مرضى الحروق > 25% في غرفة مفردة أو منفصلين عن غيرهم', 'Burns >25% TBSA kept in a single room / physically separated'],
      ]},
      { title: 'غرفة العزل الهوائي (AIIR)', titleEn: 'Airborne Infection Isolation Room', items: [
        ['B-3.17', 'النوافذ مغلقة ومثبتة والفتحات محكمة والباب محكم الإغلاق', 'Windows sealed & fixed, openings sealed, door well sealed'],
        ['B-3.18', 'ضغط سالب (−2.5 باسكال على الأقل) مع طرد الهواء للخارج عبر فلاتر HEPA', 'Negative pressure (≥ −2.5 Pa), 100% exhausted through HEPA', true],
        ['B-3.20', 'شاشة مراقبة ثابتة للضغط خارج الغرفة مع إنذار صوتي ومرئي', 'Fixed pressure monitor outside room with audiovisual alarm'],
        ['B-3.21', 'توثيق مراقبة الضغط السالب يومياً عند الاستخدام وأسبوعياً عند عدم الاستخدام', 'Pressure monitoring documented daily (in use) / weekly (not in use)'],
        ['B-3.22', 'معدل تبديل الهواء ≥ 12 مرة/ساعة مع مراقبة شهرية', 'Air exchange ≥ 12 ACH with monthly monitoring'],
        ['B-3.23', 'الغرفة مستخدمة فقط للحالات المشتبهة/المؤكدة بأمراض تنتقل بالهواء', 'AIIR used only for suspected/confirmed airborne cases'],
      ]},
    ],
  },
  {
    id: 'aseptic', category: 'key', icon: 'Syringe', color: '#057590', ref: 'B-4 / B-5',
    title: 'التقنية المعقمة وسلامة الحقن', titleEn: 'Aseptic Technique & Safe Injection',
    desc: 'تحضير الأدوية، القثاطر الطرفية، القوارير، المحاليل الوريدية والأدوات أحادية الاستخدام.',
    sections: [
      { title: 'تحضير الأدوية', titleEn: 'Medication Preparation', items: [
        ['B-4.2', 'منطقة نظيفة منفصلة لتحضير الأدوية بعيداً عن مناطق علاج المرضى', 'Separate clean medication preparation area away from treatment areas'],
        ['B-4.12', 'تطهير غطاء القارورة/زجاجة المحلول بمسحة كحولية قبل كل سحب', 'Vial/IV bottle septum disinfected with alcohol wipe before each access', true],
        ['B-4.6', 'القارورة أحادية الجرعة تُستخدم لمريض واحد ولإجراء واحد ولا تُحفظ', 'Single-dose vial used once for one patient and not stored', true],
        ['B-4.10', 'القارورة متعددة الجرعات عليها اسم المريض وتاريخ الفتح وتُتلف بعد 28 يوماً', 'Multi-dose vial labelled with patient name & open date, discarded after 28 days'],
        ['B-4.11', 'القوارير متعددة الجرعات المشتركة تُحفظ وتُسحب في منطقة التحضير النظيفة فقط', 'Shared multi-dose vials kept/accessed only in clean prep area'],
        ['B-4.7', 'الإبر والمحاقن وحوامل الأنابيب تُستخدم لإجراء واحد فقط', 'Needles, syringes and vacutainer holders used for a single procedure', true],
        ['B-4.8', 'أقلام الإنسولين مخصصة لمريض واحد ومعلَّمة باسمه', 'Insulin pens used for one patient only and labelled'],
      ]},
      { title: 'الأجهزة الوريدية', titleEn: 'Vascular Access & IV Sets', items: [
        ['B-4.3', 'تعقيم الجلد بمطهر معتمد قبل الإجراءات الغازية واستخدام أدوات معقمة', 'Skin antisepsis with approved antiseptic and sterile supplies for invasive procedures'],
        ['B-4.4', 'القثطار الطرفي مثبت جيداً ومكتوب عليه تاريخ التركيب', 'Peripheral IV well secured with insertion date written'],
        ['B-4.4', 'لا يُستبدل القثطار الطرفي للبالغين أكثر من كل 72–96 ساعة (وللأطفال عند الحاجة السريرية)', 'PIV not replaced more often than 72–96 h in adults (children: when indicated)'],
        ['B-4.13', 'أطقم المحاليل البلورية تُستبدل كل 7 أيام كحد أقصى وليس قبل 96 ساعة', 'Crystalloid IV sets changed ≤ 7 days, not more often than 96 h'],
        ['B-4.14', 'أطقم الدم ومشتقاته والدهون والتغذية الوريدية تُستبدل خلال 24 ساعة', 'Blood/lipid/TPN sets replaced within 24 h'],
      ]},
      { title: 'الجهاز التنفسي وأخرى', titleEn: 'Respiratory & Other', items: [
        ['B-4.15', 'دائرة جهاز التنفس لا تُغيّر إلا عند الاتساخ الظاهر أو العطل', 'Ventilator circuit changed only when soiled or malfunctioning'],
        ['B-4.16', 'استخدام محاليل معقمة في البخاخات والمرطبات وتغييرها كل 24 ساعة', 'Sterile solutions in nebulizers/humidifiers, changed every 24 h'],
        ['B-4.17', 'نظافة الأيدي قبل شفط حليب الأم واستخدام وعاء معقم لحفظه', 'Hand hygiene before breast-milk expression; sterile container used'],
        ['B-4.9', 'المستلزمات تُحضر عند الحاجة فقط وتُتلف أحادية الاستخدام المتبقية بعد خروج المريض', 'Supplies brought only when needed; leftovers discarded/sent to CSSD after discharge'],
        ['B-5.1', 'عدم إعادة استخدام الأدوات أحادية الاستخدام', 'No reuse of single-use devices', true],
      ]},
    ],
  },
  {
    id: 'respiratory', category: 'key', icon: 'Wind', color: '#3AC0C3', ref: 'B-6',
    title: 'الفرز التنفسي والحماية التنفسية', titleEn: 'Respiratory Triage & Protection',
    desc: 'الفرز البصري في الطوارئ والغسيل الكلوي، الإجراءات المولدة للرذاذ وأجهزة HEPA.',
    sections: [
      { title: 'الفرز', titleEn: 'Triage', items: [
        ['B-6.4', 'منطقة فرز تنفسي مخصصة مواجهة لمدخل الطوارئ والغسيل الكلوي', 'Designated respiratory triage facing ED and HD entrances', true],
        ['B-6.5', 'التعريفات المحدثة للأمراض التنفسية ذات الإنذار الوطني معروضة والكوادر على دراية بها', 'Updated national case definitions displayed; staff familiar with them'],
        ['B-6.6', 'مخطط انسيابي للكشف المبكر والتعامل مع المرضى التنفسيين متوفر', 'Flowchart for early detection & management available'],
        ['B-6.7', 'المرضى ذوو الأعراض يرتدون كمامات ويُجلسون في منطقة انتظار منفصلة بتباعد ≥ 1.2 م', 'Symptomatic patients masked and seated separately ≥ 1.2 m apart'],
      ]},
      { title: 'الإجراءات المولدة للرذاذ', titleEn: 'Aerosol-Generating Procedures', items: [
        ['B-6.10', 'الإجراءات المولدة للرذاذ تُجرى بواسطة كوادر مدربة مع جدول تغطية لكل المناوبات', 'AGPs done by trained HCWs with a schedule covering all shifts'],
        ['B-6.11', 'إجراء AGP في غرفة ضغط سالب أو غرفة مفردة مع جهاز HEPA متنقل وبمعدات وقاية كاملة', 'AGPs in negative-pressure / single room with portable HEPA and full PPE', true],
        ['B-6.12', 'صيانة أجهزة HEPA المتنقلة وتغيير الفلاتر حسب توصيات المصنع', 'Portable HEPA units maintained and filters changed per manufacturer'],
      ]},
    ],
  },
  {
    id: 'occupational', category: 'key', icon: 'BriefcaseMedical', color: '#51938B', ref: 'B-7',
    title: 'صحة الموظفين', titleEn: 'Occupational Health',
    desc: 'التطعيمات، الفحص، التعرض لوخز الإبر وقيود العمل.',
    sections: [
      { title: 'متابعة الوحدة', titleEn: 'Unit Check', items: [
        ['B-7.7', 'الكوادر تعرف آلية الإبلاغ والمتابعة عند وخز الإبر أو التعرض للدم وسوائل الجسم', 'Staff know how to report/manage needlestick & blood/body-fluid exposure', true],
        ['B-7.5', 'الكوادر المستهدفة حاصلة على لقاح الإنفلونزا الموسمي', 'Targeted HCWs received seasonal influenza vaccine'],
        ['B-7.4', 'الحالة المناعية للكوادر الجدد (الكبد B، الحصبة، النكاف، الحصبة الألمانية، الجدري) موثقة', 'Immune status of new HCWs (HBV, MMR, varicella) documented'],
        ['B-7.6', 'فحص الدرن (PPD) للموظفين الجدد وتكراره سنوياً لغير المتفاعلين', 'TB screening (PPD) on hire and annually for non-reactors'],
        ['B-7.9', 'استخدام أدوات ذات آليات أمان (إبر ذاتية الغلق/قابلة للسحب)', 'Safety-engineered sharps devices in use'],
        ['B-7.14', 'تطبيق بروتوكول قيود العمل المعتمد للكوادر المصابين', 'Approved work-restriction protocol applied for ill/exposed HCWs'],
      ]},
    ],
  },

  // ───────────────────────── CARE BUNDLES ─────────────────────────
  {
    id: 'cauti', category: 'bundle', icon: 'Droplet', color: '#F2B233', ref: 'C-5.1',
    title: 'حزمة القسطرة البولية', titleEn: 'CAUTI Prevention Bundle',
    desc: 'تركيب وصيانة القسطرة البولية والمراجعة اليومية للحاجة.',
    sections: [
      { title: 'التركيب', titleEn: 'Insertion', items: [
        ['C-5.1d', 'التركيب بتقنية معقمة كاملة مع غسل أيدٍ مطهر وأدوات معقمة (قسطرة، كيس، قفازات، محلول، جل أحادي)', 'Full aseptic insertion: antiseptic hand wash, sterile catheter/bag/gloves/solution/single-use gel', true],
        ['C-5.1d', 'تنظيف منطقة العجان بمطهر جلدي وتغطية المريض بغطاء معقم', 'Perineal cleansing with antiseptic and sterile draping'],
      ]},
      { title: 'الصيانة', titleEn: 'Maintenance', items: [
        ['C-5.1e', 'تثبيت القسطرة على فخذ المريض', 'Catheter secured to the patient\'s thigh'],
        ['C-5.1e', 'كيس البول تحت مستوى المثانة دائماً ولا يلامس الأرض', 'Urine bag below bladder level at all times and off the floor', true],
        ['C-5.1e', 'نظام تصريف مغلق ومستمر دون فصل', 'Continuous closed drainage system maintained', true],
        ['C-5.1e', 'تطهير منفذ التصريف قبل التفريغ واستخدام وعاء نظيف لكل مريض', 'Drain port cleaned with antiseptic; clean container per patient'],
        ['C-5.1e', 'العناية الروتينية بفتحة مجرى البول', 'Routine meatal hygiene performed'],
        ['C-5.1f', 'المراجعة اليومية لضرورة القسطرة مع الطبيب موثقة', 'Daily review of catheter necessity documented with physician', true],
      ]},
    ],
  },
  {
    id: 'clabsi', category: 'bundle', icon: 'Activity', color: '#E8665A', ref: 'C-5.2',
    title: 'حزمة القسطرة الوريدية المركزية', titleEn: 'CLABSI Prevention Bundle',
    desc: 'تركيب وصيانة القسطرة الوريدية المركزية في وحدات الرعاية الحرجة.',
    sections: [
      { title: 'التركيب', titleEn: 'Insertion', items: [
        ['C-5.2d', 'التركيب تحت توجيه الموجات فوق الصوتية', 'Insertion under ultrasound guidance'],
        ['C-5.2d', 'غسل الأيدي المطهر قبل التركيب', 'Antimicrobial hand washing before insertion', true],
        ['C-5.2d', 'حواجز وقاية قصوى: قفازات معقمة، كمامة، رداء معقم، غطاء كامل للجسم', 'Maximal barrier precautions: sterile gloves, mask, sterile gown, full-body drape', true],
        ['C-5.2e', 'تحضير الجلد بالكلورهيكسيدين الكحولي', 'Skin prep with alcoholic chlorhexidine', true],
        ['C-5.2e', 'استخدام ضماد شفاف مشبع بالكلورهيكسيدين', 'Transparent chlorhexidine-impregnated dressing used'],
      ]},
      { title: 'الصيانة', titleEn: 'Maintenance', items: [
        ['C-5.2f', 'تعقيم المنفذ/الوصلة بالاحتكاك لمدة 15 ثانية على الأقل قبل كل استخدام', 'Scrub the hub/port with friction ≥ 15 s before each access', true],
        ['C-5.2', 'الضماد نظيف وجاف وسليم ومؤرخ', 'Dressing clean, dry, intact and dated'],
        ['C-5.2g', 'المراجعة اليومية لضرورة القسطرة وإمكانية إزالتها مع الطبيب', 'Daily review of line necessity / removal with physician', true],
      ]},
    ],
  },
  {
    id: 'vae', category: 'bundle', icon: 'Wind', color: '#7B6CF6', ref: 'C-5.3',
    title: 'حزمة المريض على جهاز التنفس', titleEn: 'VAE Prevention Bundle',
    desc: 'عناصر حزمة رعاية مرضى التنفس الصناعي.',
    sections: [
      { title: 'عناصر الحزمة', titleEn: 'Bundle Elements', items: [
        ['C-5.3d', 'رفع رأس السرير بين 30 و45 درجة', 'Head of bed elevated 30–45°', true],
        ['C-5.3d', 'إيقاف المهدئات يومياً مع تقييم الجاهزية لنزع الأنبوب', 'Daily sedation interruption & extubation-readiness assessment', true],
        ['C-5.3d', 'الوقاية من قرحة المعدة', 'Peptic ulcer prophylaxis'],
        ['C-5.3d', 'الوقاية من تجلط الأوردة العميقة', 'DVT prophylaxis'],
        ['C-5.3d', 'العناية اليومية بالفم بمحلول مطهر مناسب', 'Daily oral care with appropriate antiseptic', true],
        ['B-4.15', 'دائرة التنفس تُغير فقط عند الاتساخ أو العطل', 'Circuit changed only when soiled or malfunctioning'],
        ['C-5.3b', 'توثيق تدقيق الحزمة أسبوعياً من فريق مكافحة العدوى', 'Weekly bundle audit documented by IPC'],
      ]},
    ],
  },
  {
    id: 'ssi', category: 'bundle', icon: 'Scissors', color: '#C2477B', ref: 'C-5.4',
    title: 'حزمة الوقاية من عدوى موضع الجراحة', titleEn: 'SSI Prevention Bundle',
    desc: 'المراحل قبل وأثناء وبعد العملية.',
    sections: [
      { title: 'عناصر الحزمة', titleEn: 'Bundle Elements', items: [
        ['C-5.4d', 'المضاد الحيوي الوقائي في التوقيت الصحيح (خلال 60 دقيقة قبل الشق) وإيقافه في وقته', 'Prophylactic antibiotic timed correctly (≤ 60 min before incision) and stopped on time', true],
        ['C-5.4d', 'عدم إزالة الشعر أو استخدام ماكينة كهربائية فقط عند الضرورة', 'No hair removal, or electric clippers only if necessary', true],
        ['C-5.4d', 'ضبط سكر الدم بعد العملية مباشرة لجميع المرضى', 'Immediate post-op blood-glucose control'],
        ['C-5.4d', 'الحفاظ على حرارة الجسم الطبيعية حول العملية', 'Perioperative normothermia maintained'],
        ['C-5.4d', 'تحضير الجلد بمطهر مناسب (كلورهيكسيدين كحولي)', 'Appropriate skin antisepsis (alcohol-based chlorhexidine)'],
        ['C-4.7', 'متابعة المريض بعد الخروج لرصد علامات عدوى الجرح', 'Post-discharge follow-up for SSI signs in place'],
      ]},
    ],
  },
  {
    id: 'mdro', category: 'bundle', icon: 'Bug', color: '#9ECC3B', ref: 'C-5.5 / C-1.2',
    title: 'حزمة الكائنات المقاومة للأدوية', titleEn: 'MDRO Prevention Bundle',
    desc: 'الفحص عند الدخول، الإيواء، الاحتياطات وإجراءات البيئة.',
    sections: [
      { title: 'عناصر الحزمة', titleEn: 'Bundle Elements', items: [
        ['C-1.2', 'تطبيق سياسة الفحص للكائنات المقاومة عند الدخول/التحويل', 'MDRO admission/transfer screening applied', true],
        ['C-5.5d', 'إيواء المريض في غرفة مفردة أو مع مرضى نفس الكائن', 'Patient placed in single room or cohorted'],
        ['C-5.5d', 'تطبيق احتياطات التلامس مع لافتة العزل', 'Contact precautions applied with isolation sign', true],
        ['C-5.5d', 'معدات رعاية مخصصة للمريض', 'Dedicated patient-care equipment'],
        ['C-5.5d', 'تنظيف وتطهير يومي ونهائي معزز للبيئة', 'Enhanced daily and terminal environmental cleaning'],
        ['C-5.5d', 'الاستخدام الرشيد للمضادات الحيوية (مراجعة فريق الإشراف)', 'Judicious antimicrobial use (stewardship review)'],
        ['C-1.10', 'إبلاغ مكافحة العدوى بالنتائج الحرجة من المختبر', 'Critical lab results notified to IPC'],
      ]},
    ],
  },

  // ───────────────────────── DEPARTMENTAL ─────────────────────────
  {
    id: 'hemodialysis', category: 'dept', icon: 'Waves', color: '#1194D2', ref: 'D-1 / C-5.6',
    title: 'وحدة الغسيل الكلوي', titleEn: 'Hemodialysis Unit',
    desc: 'التباعد، نظافة الأيدي، الأدوية، تطهير الأجهزة، المياه والفصل لمرضى الكبد B.',
    sections: [
      { title: 'البيئة والمرافق', titleEn: 'Environment', items: [
        ['D-1.2', 'المسافة بين الكراسي/الأسرّة ≥ 1.2 متر', 'Distance between chairs/beds ≥ 1.2 m'],
        ['D-1.4', 'حوض غسيل لكل 4 كراسي مع المستلزمات', 'One hand-wash sink per 4 stations with supplies'],
        ['D-1.5', 'موزع مطهر كحولي لكل كرسي/سرير', 'Alcohol hand-rub dispenser at every station'],
        ['D-1.3', 'غرفة خاصة لتركيب القسطرة المركزية مجهزة', 'Dedicated room for CVC insertion, equipped'],
      ]},
      { title: 'الممارسات', titleEn: 'Practices', items: [
        ['D-1.6', 'استخدام معدات الوقاية المناسبة', 'Appropriate PPE used'],
        ['D-1.7', 'المريض والموظف يرتديان الكمامة عند توصيل/فصل القسطرة المركزية', 'Patient and staff masked for all CVC connections', true],
        ['D-1.8', 'عدم استخدام عربات أو صواني أدوية مشتركة متنقلة', 'No mobile shared medication carts/trays', true],
        ['D-1.9', 'منطقة نظيفة منفصلة لتحضير الأدوية', 'Separate clean medication preparation area'],
        ['D-1.10', 'المستلزمات غير المستخدمة لا تُعاد للمنطقة النظيفة ولا تُستخدم لمريض آخر', 'Unused supplies at station not reused or returned to clean area'],
        ['D-1.11', 'أدوات الرعاية (جهاز الضغط، السماعة، الحرارة) مخصصة للمريض طوال الجلسة', 'BP cuff, stethoscope, thermometer dedicated per session'],
        ['C-5.6d', 'تطبيق حزمة التوصيل والفصل والعناية بالناسور/الوصلة', 'Connection/disconnection and fistula/graft care bundle applied', true],
      ]},
      { title: 'التطهير والمياه', titleEn: 'Disinfection & Water', items: [
        ['D-1.12', 'التطهير الداخلي للأجهزة بين المرضى حسب تعليمات المصنع', 'Internal machine disinfection between patients per manufacturer'],
        ['D-1.13', 'تنظيف وتطهير محيط المريض بعد كل جلسة بقائمة تفصيلية', 'Patient zone cleaned & disinfected after each session using checklist', true],
        ['D-1.14', 'تطهير نظام معالجة وتوزيع المياه أسبوعياً على الأقل', 'Water treatment/distribution disinfected at least weekly'],
        ['D-1.15', 'فحص ميكروبي شهري للمياه والسائل', 'Monthly microbiological testing of water & dialysate'],
        ['D-1.16', 'فحص السموم الداخلية شهرياً', 'Monthly endotoxin testing'],
      ]},
      { title: 'المرضى', titleEn: 'Patients', items: [
        ['D-1.17', 'فحص مؤشرات الكبد B عند القبول وتطعيم غير المحصنين', 'HBV markers tested on admission; susceptible patients vaccinated'],
        ['D-1.18', 'فحص مؤشرات الكبد C عند القبول وإعادته دورياً', 'HCV markers tested on admission and periodically'],
        ['D-1.21', 'مرضى الكبد B في غرفة منفصلة بأجهزة وكوادر مخصصة', 'HBsAg+ patients segregated with dedicated machines and staff', true],
        ['D-1.22', 'تثقيف المرضى في مكافحة العدوى عند القبول وسنوياً', 'Patient IPC education on admission and annually'],
      ]},
    ],
  },
  {
    id: 'or', category: 'dept', icon: 'Stethoscope', color: '#0751A0', ref: 'D-3',
    title: 'غرف العمليات', titleEn: 'Operating Room',
    desc: 'المناطق، البيئة، التهوية، الضغط والحرارة والرطوبة.',
    sections: [
      { title: 'التصميم والحركة', titleEn: 'Layout & Traffic', items: [
        ['D-3.2', 'فصل واضح بين المناطق غير المقيدة وشبه المقيدة والمقيدة', 'Clear demarcation of unrestricted / semi-restricted / restricted zones'],
        ['D-3.3', 'الأرضيات والجدران والأسقف قطعة واحدة دون شقوق وسهلة التطهير', 'Seamless floors, walls & ceiling without cracks, cleanable'],
        ['D-3.4', 'حوض تعقيم جراحي كبير عند مدخل كل غرفة عمليات', 'Large scrub sink at entry of each theatre'],
        ['D-3.7', 'الأبواب مغلقة والدخول للأشخاص الضروريين فقط', 'Doors kept closed; only necessary personnel inside', true],
        ['D-3.6', 'فقط الأغراض الضرورية في المنطقة المقيدة', 'Only necessary items in the restricted area'],
        ['D-3.5', 'المخازن منظمة وتطبيق مبدأ الوارد أولاً يصرف أولاً', 'Storage organised, FIFO for sterile items'],
      ]},
      { title: 'البيئة والتهوية', titleEn: 'Environment & Ventilation', items: [
        ['D-3.8', 'تنظيف وتطهير الغرفة بعد كل عملية ويومياً بواسطة عمال مخصصين', 'Theatre cleaned after each case and daily by assigned staff', true],
        ['D-3.10', 'نظام التهوية يعمل باستمرار (دخول من السقف وخروج قرب الأرض)', 'Ventilation runs continuously (ceiling supply, low exhaust)'],
        ['D-3.11', 'فلاتر HEPA مصانة وضغط موجب (≥ +2.5 باسكال)', 'HEPA filters maintained; positive pressure (≥ +2.5 Pa)', true],
        ['D-3.12', 'تبديل الهواء ≥ 20 مرة/ساعة مع 20% هواء نقي', '≥ 20 ACH with 20% fresh air'],
        ['D-3.13', 'الحرارة 21–24°م والرطوبة 20–60%', 'Temperature 21–24 °C, humidity 20–60%'],
      ]},
    ],
  },
  {
    id: 'lab', category: 'dept', icon: 'FlaskConical', color: '#04A67A', ref: 'D-4',
    title: 'المختبر', titleEn: 'Laboratory',
    desc: 'السلامة الحيوية، الخزائن البيولوجية، غسل الأيدي وتطهير الأسطح.',
    sections: [
      { title: 'السلامة الحيوية', titleEn: 'Biosafety', items: [
        ['D-4.2', 'الدخول مقيد مع شعار الخطر البيولوجي على المدخل', 'Restricted access with biohazard sign at entrance'],
        ['D-4.3', 'منع الأكل والشرب والعدسات اللاصقة وتخزين الطعام', 'No eating, drinking, contact lenses or food storage', true],
        ['D-4.4', 'الإجراءات المولدة للرذاذ داخل خزانة السلامة البيولوجية', 'Aerosol-generating work done in a BSC', true],
        ['D-4.5', 'الخزانة البيولوجية مصانة ومعتمدة سنوياً', 'BSC maintained and certified annually'],
        ['D-4.6', 'استخدام الأنابيب البلاستيكية بدل الزجاجية قدر الإمكان', 'Plastic tubes used instead of glass where possible'],
        ['D-4.10', 'تعقيم المزارع الميكروبية داخل المختبر بالأوتوكلاف', 'Cultures autoclaved within the lab'],
      ]},
      { title: 'الأيدي والأسطح', titleEn: 'Hands & Surfaces', items: [
        ['D-4.7', 'حوض مخصص لغسل الأيدي ومغسلة عيون للطوارئ في كل منطقة عمل', 'Dedicated hand-wash sink and emergency eyewash in each work area'],
        ['D-4.8', 'منطقة جمع واستلام العينات مجهزة بمغسلة ومعدات وقاية', 'Specimen collection/reception has hand-wash & PPE'],
        ['D-4.11', 'تنظيف وتطهير أسطح العمل والأجهزة بانتظام', 'Work surfaces and equipment cleaned & disinfected regularly'],
        ['D-4.12', 'الموظفون يطبقون نظافة الأيدي ويرتدون معدات الوقاية', 'Staff perform hand hygiene and wear PPE'],
      ]},
    ],
  },
  {
    id: 'dental', category: 'dept', icon: 'Smile', color: '#2BAAE2', ref: 'D-5',
    title: 'عيادات الأسنان', titleEn: 'Dental Services',
    desc: 'نقل الأدوات للتعقيم، الأسطح، خطوط المياه والمختبر.',
    sections: [
      { title: 'الأدوات', titleEn: 'Instruments', items: [
        ['D-5.2', 'لا تتم إعادة معالجة الأدوات داخل العيادة (ترسل للتعقيم المركزي)', 'No instrument reprocessing in the clinic (sent to CSSD)', true],
        ['D-5.4', 'نقل الأدوات الملوثة في حاويات مغلقة ومقاومة للثقب', 'Contaminated instruments transported in closed, puncture-resistant containers'],
        ['D-5.5', 'رش جل النقل إذا تأخر الإرسال أكثر من ساعتين', 'Transport gel/spray used if CSSD transfer > 2 h'],
        ['D-5.6', 'الأدوات أحادية الاستخدام تُتلف بعد كل مريض', 'Single-use items discarded after each patient'],
        ['D-5.7', 'إعادة تغطية الإبر بطريقة اليد الواحدة عند عدم توفر أدوات الأمان', 'One-handed scoop recapping when safety devices unavailable'],
      ]},
      { title: 'البيئة والمياه', titleEn: 'Environment & Water', items: [
        ['D-5.8', 'أسطح التلامس السريري مغطاة بحاجز أو تُطهر بعد كل مريض', 'Clinical contact surfaces barrier-protected or disinfected between patients', true],
        ['D-5.9', 'تنظيف الأسطح العامة (أرضيات، جدران، أحواض) بشكل روتيني', 'Housekeeping surfaces cleaned routinely'],
        ['D-5.10', 'تطهير خطوط مياه وحدة الأسنان حسب تعليمات المصنع', 'Dental unit waterlines maintained per manufacturer'],
        ['D-5.12', 'استخدام محاليل معقمة فقط في العمليات الجراحية', 'Only sterile coolant/irrigant in surgical procedures'],
        ['D-5.15', 'تطهير الطبعات والتركيبات قبل التعامل معها في المختبر', 'Impressions/prostheses disinfected before lab handling'],
      ]},
    ],
  },
  {
    id: 'csp', category: 'dept', icon: 'Pill', color: '#3AC0C3', ref: 'D-2',
    title: 'التحضير المعقم بالصيدلية', titleEn: 'Pharmacy Sterile Compounding (CSP)',
    desc: 'غرفة التحضير المعقم والضغط الموجب والخزانة ذات التدفق الصفائحي.',
    sections: [
      { title: 'المتطلبات', titleEn: 'Requirements', items: [
        ['D-2.2', 'التحضير المعقم مقتصر على كوادر صيدلانية مؤهلة', 'CSP restricted to competent pharmacy staff'],
        ['D-2.3', 'الغرفة منفصلة وتحت ضغط موجب', 'Separate room under positive pressure', true],
        ['D-2.4', 'الأبواب ذاتية الإغلاق', 'Doors have auto-closure'],
        ['D-2.5', 'خلط الأدوية الوريدية داخل خزانة التدفق الصفائحي بفلتر HEPA', 'IV admixture inside laminar-flow hood with HEPA', true],
        ['D-2.6', 'تنظيف وتطهير الغرفة بمطهر معتمد بواسطة عامل مدرب', 'Room cleaned with approved disinfectant by trained housekeeper'],
        ['D-2.7', 'تطهير سطح العمل بمناديل خالية من الوبر بانتظام', 'Hood work surface disinfected with lint-free wipes'],
        ['D-2.8', 'سجلات صيانة الخزائن متوفرة', 'Hood/cabinet maintenance records available'],
        ['D-2.9', 'جميع المستلزمات والحاويات معقمة', 'All supplies and containers sterile'],
      ]},
    ],
  },

  // ───────────────────────── SUPPORTIVE SERVICES ─────────────────────────
  {
    id: 'environment', category: 'support', icon: 'Sparkles', color: '#04A67A', ref: 'E-6 / E-7',
    title: 'النظافة والبيئة', titleEn: 'Housekeeping & Environment',
    desc: 'جداول التنظيف، المطهرات، الغرف النظيفة والمتسخة والانسكابات.',
    sections: [
      { title: 'التنظيف', titleEn: 'Cleaning', items: [
        ['E-6.3', 'جدول تنظيف للوحدة يوضح المسؤول والمواد والطريقة والأسطح', 'Unit cleaning schedule with responsible worker, agents, method, surfaces'],
        ['E-6.4', 'المطهرات مطابقة للسياسة وتُستخدم بالتخفيف وزمن التلامس الصحيح', 'Disinfectants per policy with correct dilution & contact time', true],
        ['E-6.7', 'البيئة والخزائن نظيفة وجافة وخالية من الغبار', 'Environment, lockers & cabinets clean, dry and dust-free'],
        ['E-6.8', 'ستائر الأسرّة نظيفة وخالية من البقع وتُغير بانتظام', 'Bedside curtains clean, stain-free and changed regularly'],
        ['E-6.17', 'تنظيف وتطهير الأجهزة الطبية حسب السياسة وتعليمات المصنع', 'Medical equipment cleaned/disinfected per policy & IFU', true],
        ['E-6.6', 'عمال النظافة مدربون على نظافة الأيدي والوقاية وخلط الكيماويات', 'Housekeepers trained on HH, PPE, methods and chemical mixing'],
      ]},
      { title: 'المرافق', titleEn: 'Facilities', items: [
        ['E-6.5', 'غرفة نظيفة وغرفة متسخة منفصلتان في كل منطقة رعاية', 'Separate clean and dirty utility rooms'],
        ['E-6.11', 'حقيبة الانسكابات البيولوجية متوفرة والكوادر يعرفون استخدامها', 'Biological spill kit available and staff can use it', true],
        ['E-6.13', 'مجسات الموجات المهبلية/الشرجية تُطهر تطهيراً عالي المستوى وتُغطى', 'Endocavity ultrasound probes high-level disinfected and covered'],
        ['E-6.14', 'منطقة مخصصة لتنظيف وتطهير الحاضنات', 'Dedicated area for incubator cleaning & disinfection'],
        ['E-6.16', 'الزهور والنباتات فقط في غرف المرضى ذوي المناعة السليمة', 'Flowers/plants only in rooms of immunocompetent patients'],
        ['E-6.2', 'جدول مكافحة الحشرات منفذ', 'Pest-control schedule implemented'],
        ['E-7.2', 'المطهرات والمعقمات مستخدمة وفق الإرشادات العلمية الحالية', 'Antiseptics/disinfectants used per current guidelines'],
      ]},
    ],
  },
  {
    id: 'waste', category: 'support', icon: 'Trash2', color: '#E8665A', ref: 'E-8',
    title: 'النفايات الطبية والأدوات الحادة', titleEn: 'Medical Waste & Sharps',
    desc: 'الفرز، حاويات الأدوات الحادة، النقل والتخزين.',
    sections: [
      { title: 'الفرز والحاويات', titleEn: 'Segregation & Containers', items: [
        ['E-8.2', 'النفايات غير الحادة في الأكياس السوداء إلا الملوثة بالدم المتقاطر في الأكياس الصفراء', 'Non-sharp waste in black bags; dripping blood-soaked in yellow', true],
        ['E-8.3', 'التخلص من نفايات غرف العزل حسب التشخيص واللوائح الوطنية', 'Isolation-room waste disposed per diagnosis and regulations'],
        ['E-8.4', 'استخدام عربة إجراءات مجهزة بكيس خطر حيوي وحاوية أدوات حادة', 'Procedure trolley with biohazard bag & sharps container used'],
        ['E-8.5', 'حاويات الأدوات الحادة مثبتة على الحائط أو حامل وفي منطقة المريض', 'Sharps containers wall-mounted / on stand within patient zone'],
        ['E-8.6', 'لا توجد إبر معاد تغطيتها أو مثنية أو مكسورة في الحاويات', 'No bent, broken or recapped needles in containers', true],
        ['E-8.7', 'لا توجد نفايات طبية أو أدوات حادة خارج الحاويات المخصصة', 'No medical waste or sharps outside designated containers', true],
      ]},
      { title: 'الجمع والنقل والتخزين', titleEn: 'Collection, Transport & Storage', items: [
        ['E-8.8', 'إغلاق الأكياس عند امتلاء 3/4 مع ملصق التاريخ والمكان', 'Bags closed at ¾ full and labelled with date & location'],
        ['E-8.9', 'إغلاق حاويات الأدوات الحادة عند امتلاء 3/4 مع ملصق التاريخ والمكان', 'Sharps boxes closed at ¾ full and labelled'],
        ['E-8.10', 'الجمع بواسطة عمال يرتدون معدات الوقاية في أوقات محددة', 'Collected by waste workers in PPE at fixed times'],
        ['E-8.11', 'النقل في عربات مغلقة عليها شعار الخطر الحيوي وتُنظف يومياً', 'Transported in closed, labelled carts cleaned daily'],
        ['E-8.12', 'مخزن النفايات مطابق (مساحة كافية، آمن، مهوى، حرارة مضبوطة)', 'Waste store compliant (space, secure, ventilated, temperature)'],
        ['E-8.13', 'نقل النفايات المعدية خارج المستشفى كل 24 ساعة', 'Infectious waste removed off-site every 24 h'],
        ['E-8.14', 'عمال النفايات مطعمون ومدربون', 'Waste workers vaccinated and trained'],
      ]},
    ],
  },
  {
    id: 'kitchen', category: 'support', icon: 'CookingPot', color: '#F2B233', ref: 'E-2',
    title: 'التغذية والمطبخ', titleEn: 'Dietary Services',
    desc: 'نظافة العاملين، سلامة الغذاء، درجات الحرارة والتخزين.',
    sections: [
      { title: 'العاملون', titleEn: 'Food Handlers', items: [
        ['E-2.2', 'مغاسل الأيدي والمطهرات متوفرة بعدد كافٍ', 'Adequate hand-wash facilities and hand-rub'],
        ['E-2.3', 'العاملون يطبقون نظافة الأيدي ويرتدون معدات الوقاية ويغيرون القفازات بين نقاط التحكم', 'Staff do hand hygiene, wear PPE and change gloves between control points', true],
        ['E-2.4', 'منع المصابين بعدوى تنفسية أو إسهال أو جروح باليد من تداول الطعام', 'Ill staff (respiratory, GI, hand wounds) restricted from food handling', true],
        ['E-2.5', 'الفحص الطبي عند التعيين وكل 6 أشهر وبعد الإجازات الطويلة', 'Medical evaluation on hire, every 6 months and after long leave'],
        ['E-2.6', 'تطعيم العاملين ضد الكبد A والتيفوئيد والسحايا والإنفلونزا', 'Staff vaccinated: hepatitis A, typhoid, meningococcal, influenza'],
      ]},
      { title: 'سلامة الغذاء', titleEn: 'Food Safety', items: [
        ['E-2.7', 'مناطق وأدوات منفصلة وملونة لأنواع الطعام المختلفة', 'Separate areas and colour-coded tools per food type'],
        ['E-2.8', 'مراقبة وتوثيق حرارة الثلاجات والمجمدات باستمرار', 'Fridge & freezer temperatures monitored and logged', true],
        ['E-2.10', 'ملصقات تاريخ الصلاحية وتطبيق الوارد أولاً يصرف أولاً', 'Containers labelled with expiry; FIFO applied'],
        ['E-2.11', 'غسل وتطهير الفواكه والخضروات', 'Fruits & vegetables washed and disinfected'],
        ['E-2.12', 'غسل الأواني فوراً وتجفيفها قبل التخزين', 'Utensils washed immediately and dried before storage'],
        ['E-2.13', 'خطة مكافحة الحشرات والقوارض منفذة', 'Insect & rodent control plan implemented'],
        ['E-2.14', 'المطبخ نظيف وجاف وخالٍ من الغبار', 'Kitchen clean, dry and dust-free'],
        ['E-2.15', 'الرفوف: 40 سم من السقف، 20 سم من الأرض، 5 سم من الجدار', 'Shelves 40 cm from ceiling, 20 cm floor, 5 cm wall'],
        ['E-2.16', 'عربات مخصصة للوجبات الساخنة والباردة', 'Dedicated carts for hot and cold meals'],
      ]},
    ],
  },
  {
    id: 'laundry', category: 'support', icon: 'Shirt', color: '#7B6CF6', ref: 'E-3',
    title: 'المغسلة والبياضات', titleEn: 'Laundry & Linen',
    desc: 'الاتجاه الواحد، فصل النظيف والمتسخ ودرجات حرارة الغسيل.',
    sections: [
      { title: 'المتطلبات', titleEn: 'Requirements', items: [
        ['E-3.2', 'سير العمل باتجاه واحد من المتسخ إلى النظيف مع فصل كامل', 'Unidirectional workflow dirty → clean with full separation', true],
        ['E-3.3', 'مرافق نظافة الأيدي متوفرة', 'Hand-hygiene facilities available'],
        ['E-3.4', 'فصل البياضات المتسخة عن النظيفة وعربات مميزة لكل منهما', 'Dirty and clean linen separated with identified carts', true],
        ['E-3.5', 'التعامل مع المتسخ بأقل قدر ومعدات وقاية وأكياس غير منفذة', 'Soiled linen handled minimally with PPE and leak-proof bags'],
        ['E-3.6', 'حرارة الغسيل العالي ≥ 71°م لمدة 25 دقيقة وموثقة', 'High-temp wash ≥ 71 °C for 25 min, recorded'],
        ['E-3.7', 'الكلور المتبقي بين 50 و150 جزء في المليون وموثق', 'Residual chlorine 50–150 ppm, recorded'],
        ['E-3.9', 'فحص روتيني لبقع الدم وسوائل الجسم بعد الغسيل', 'Routine post-wash inspection for blood/body-fluid stains'],
      ]},
    ],
  },
  {
    id: 'stores', category: 'support', icon: 'Package', color: '#51938B', ref: 'E-1',
    title: 'المستودعات الطبية', titleEn: 'Medical Departmental Stores',
    desc: 'الحرارة والرطوبة، أبعاد الرفوف، الصلاحية والكراتين.',
    sections: [
      { title: 'المتطلبات', titleEn: 'Requirements', items: [
        ['E-1.3', 'تهوية مضبوطة: حرارة 22–24°م ورطوبة حتى 70%', 'Controlled ventilation: 22–24 °C, RH ≤ 70%'],
        ['E-1.4', 'الرفوف: 40 سم من السقف، 20 سم من الأرض، 5 سم من الجدار', 'Shelves 40 cm from ceiling, 20 cm floor, 5 cm wall'],
        ['E-1.5', 'الرفوف من مواد سهلة التنظيف (ستانلس مثقب، ألمنيوم، بلاستيك صلب)', 'Shelves of cleanable material (fenestrated steel, aluminium, hard plastic)'],
        ['E-1.6', 'فصل المعقم والنظيف عن الأغراض الشخصية والطعام؛ لا منتهي ولا عبوات تالفة', 'Sterile/clean items separate from personal items & food; no expired/damaged packs', true],
        ['E-1.7', 'لا تُحفظ المواد في كراتين الشحن خاصة في المناطق السريرية', 'No items kept in shipping boxes, especially in clinical areas'],
      ]},
    ],
  },
  {
    id: 'mortuary', category: 'support', icon: 'Archive', color: '#283A83', ref: 'E-4',
    title: 'ثلاجة الموتى', titleEn: 'Mortuary',
    desc: 'التعامل الآمن مع الجثث والعزل والتنظيف.',
    sections: [
      { title: 'المتطلبات', titleEn: 'Requirements', items: [
        ['E-4.2', 'مرافق نظافة الأيدي متوفرة', 'Hand-hygiene facilities available'],
        ['E-4.3', 'جدول تنظيف وتطهير يشمل داخل الثلاجات', 'Cleaning schedule including inside of refrigerators'],
        ['E-4.4', 'أكياس نقل الجثث المعتمدة متوفرة بمقاسين', 'Approved cadaver bags available in 2 sizes'],
        ['E-4.5', 'العاملون مدربون على نظافة الأيدي ومعدات الوقاية', 'Staff trained on hand hygiene and PPE'],
        ['E-4.6', 'بطاقة نوع العزل مثبتة على جثة المريض المعزول', 'Isolation card attached to bodies of isolated patients', true],
        ['E-4.7', 'العاملون على دراية بالتعامل مع المتوفين بأمراض معدية', 'Staff oriented on handling infectious deceased'],
      ]},
    ],
  },
  {
    id: 'construction', category: 'support', icon: 'HardHat', color: '#F2B233', ref: 'E-5',
    title: 'الإنشاءات والترميم (ICRA)', titleEn: 'Construction & Renovation (ICRA)',
    desc: 'تقييم مخاطر العدوى وتصريح مكافحة العدوى والحواجز أثناء المشاريع.',
    sections: [
      { title: 'المتطلبات', titleEn: 'Requirements', items: [
        ['E-5.2', 'مشاركة فريق مكافحة العدوى قبل وأثناء وبعد المشروع', 'IPC involved before, during and after the project'],
        ['E-5.4', 'تقييم مخاطر العدوى (ICRA) وتصريح مكافحة العدوى معتمدان ومعلقان', 'ICRA and IPC permit approved and posted', true],
        ['E-5.4', 'حواجز مانعة للغبار محكمة وسليمة', 'Dust barriers sealed and intact', true],
        ['E-5.4', 'ضغط سالب لمنطقة العمل وإغلاق فتحات التهوية', 'Work zone under negative pressure; vents sealed'],
        ['E-5.4', 'حصيرة لاصقة عند المدخل ونقل المخلفات في عربات مغطاة', 'Sticky mat at entry; debris removed in covered carts'],
        ['E-5.4', 'الممرات المجاورة نظيفة وخالية من الغبار', 'Adjacent corridors clean and dust-free'],
        ['E-5.3', 'أخذ مزارع بعد الانتهاء لغرف العزل الإيجابي والعمليات عند اللزوم', 'Post-construction cultures for protective rooms/OR when required'],
      ]},
    ],
  },

  // ───────────────────────── REPROCESSING ─────────────────────────
  {
    id: 'cssd', category: 'reprocess', icon: 'Flame', color: '#0751A0', ref: 'F-1',
    title: 'التعقيم المركزي', titleEn: 'Central Sterilization (CSSD)',
    desc: 'المناطق الثلاث، الاتجاه الواحد، المؤشرات والاختبارات والسجلات.',
    sections: [
      { title: 'التصميم والبيئة', titleEn: 'Layout & Environment', items: [
        ['F-1.5', 'ثلاث مناطق منفصلة: الاستلام والتنظيف / الفحص والتغليف والتعقيم / التخزين والصرف', 'Three separated areas: decontamination / IAP & sterilization / sterile storage', true],
        ['F-1.6', 'سير الأدوات باتجاه واحد من المتسخ للنظيف', 'Unidirectional instrument flow dirty → clean', true],
        ['F-1.7', 'منطقة التنظيف: ضغط سالب، 10 تبديلات/ساعة، 16–18°م، رطوبة 30–60%', 'Decontamination: negative pressure, 10 ACH, 16–18 °C, RH 30–60%'],
        ['F-1.8', 'منطقة الفحص والتغليف: ضغط موجب، ≥ 10 تبديلات/ساعة، 20–23°م', 'IAP: positive pressure, ≥ 10 ACH, 20–23 °C'],
        ['F-1.24', 'حوض غسيل أيدي في منطقة التنظيف ومطهر كحولي في كل المناطق', 'Hand-wash sink in decontamination; hand-rub in all areas'],
        ['F-1.29', 'مغسلة عيون للطوارئ تعمل وتُختبر أسبوعياً', 'Emergency eyewash functional and tested weekly'],
      ]},
      { title: 'المعالجة', titleEn: 'Processing', items: [
        ['F-1.10', 'معالجة نقطة الاستخدام بالأقسام والإبلاغ عن الأدوات الجافة المتسخة', 'Point-of-use treatment applied; dried soiled sets reported'],
        ['F-1.11', 'نقل الأدوات الملوثة في حاويات صلبة وعربات مغلقة بشعار الخطر', 'Soiled instruments in rigid containers/closed carts with biohazard tag'],
        ['F-1.14', 'التنظيف اليدوي إلزامي قبل الغسالات مع فرش بمقاسات مختلفة', 'Mandatory manual cleaning with assorted brushes'],
        ['F-1.16', 'غسالات التطهير تعمل جيداً والمصافي نظيفة', 'Washer-disinfectors working; strainers clean'],
        ['F-1.18', 'التجفيف بخزانة تجفيف أو مناديل خالية من الوبر', 'Drying with drying cabinet or lint-free wipes'],
        ['F-1.19', 'مؤشر كيميائي فئة 5 أو 6 داخل كل عبوة', 'Class 5/6 chemical indicator inside every pack', true],
        ['F-1.20', 'ملصق على كل عبوة: التاريخ، رقم الجهاز، رقم الدورة، القسم، الوصف، الفني', 'Every pack labelled: date, sterilizer, load no., dept, item, technician', true],
        ['F-1.22', 'رفوف التخزين المعقم نظيفة وبعيدة عن الرشاشات وفتحات التهوية', 'Sterile shelves dust-free, away from sprinklers & vents'],
        ['F-1.26', 'الالتزام بلباس المناطق النظيفة والوقاية الكاملة في المنطقة المتسخة', 'Dress code: scrubs/hair cover in clean areas, full PPE in dirty area'],
      ]},
      { title: 'الاختبارات والسجلات', titleEn: 'Tests & Records', items: [
        ['F-1.36', 'اختبار Bowie-Dick يومياً للأوتوكلاف وبعد الصيانة', 'Daily Bowie-Dick test and after maintenance', true],
        ['F-1.37', 'المؤشر البيولوجي أسبوعياً على الأقل ومع كل حمولة زرعات', 'Biological indicator at least weekly and with every implant load', true],
        ['F-1.35', 'سجل تحميل لكل جهاز تعقيم محفوظ لمدة سنة', 'Sterilizer load log kept for one year'],
        ['F-1.38', 'مطبوعات المعايير الفيزيائية محفوظة لمدة سنة', 'Physical parameter printouts kept one year'],
        ['F-1.40', 'تسجيل الحرارة والرطوبة والضغط يومياً', 'Temperature, humidity, pressure recorded daily'],
        ['F-1.43', 'صحائف بيانات سلامة المواد (MSDS) متوفرة ومحدثة', 'MSDS available and updated'],
      ]},
    ],
  },
  {
    id: 'endoscopy', category: 'reprocess', icon: 'ScanSearch', color: '#C2477B', ref: 'F-2',
    title: 'المناظير', titleEn: 'Endoscopy Reprocessing',
    desc: 'التنظيف عند نقطة الاستخدام، اختبار التسرب، التطهير عالي المستوى والتخزين.',
    sections: [
      { title: 'المتطلبات', titleEn: 'Requirements', items: [
        ['F-2.3', 'منطقة المعالجة منفصلة عن غرفة الإجراء والدخول للمصرح لهم', 'Reprocessing area separate; authorised access only'],
        ['F-2.4', 'حوض غسيل أيدي مخصص دون لمس', 'Dedicated hands-free hand-wash sink'],
        ['F-2.5', 'المنطقة جيدة التهوية وتحت ضغط سالب', 'Well-ventilated, negative pressure'],
        ['F-2.6', 'معدات وقاية مناسبة (قفازات نيتريل، رداء مقوى، كمامة، غطاء رأس، واقي وجه)', 'Appropriate PPE (nitrile gloves, reinforced gown, mask, cap, face shield)'],
        ['F-2.7', 'مغسلة عيون للطوارئ في متناول اليد (خلال 10 ثوانٍ)', 'Emergency eyewash within 10 s / 30 m'],
        ['F-2.8', 'تنظيف القنوات ومسح السطح الخارجي بالمنظف فوراً عند نقطة الاستخدام', 'Channels flushed & exterior wiped at point of use', true],
        ['F-2.9', 'نقل المنظار المتسخ في حاوية مغلقة عليها شعار الخطر', 'Soiled scopes transported in closed labelled container'],
        ['F-2.10', 'اختبار التسرب قبل التنظيف اليدوي وتوثيقه', 'Leak test before manual cleaning, documented', true],
        ['F-2.11', 'التنظيف اليدوي بالفرك والشطف بفرش أحادية الاستخدام', 'Manual brushing & flushing with single-use brushes'],
        ['F-2.13', 'اختبار الحد الأدنى للتركيز الفعال للمطهر عالي المستوى وتوثيقه', 'HLD minimum effective concentration tested and recorded', true],
        ['F-2.15', 'استخدام جهاز المعالجة الآلي والتأكد من نجاح الدورة', 'Validated AER used; successful cycle confirmed'],
        ['F-2.16', 'تخزين المناظير معلقة عمودياً في خزانة نظيفة وجافة ومهواة', 'Scopes stored hanging vertically in clean, dry, ventilated cabinet'],
        ['F-2.17', 'نظام تتبع يسجل مراحل المعالجة والمريض والموظف', 'Tracking & tracing system records stages, staff and patient'],
      ]},
    ],
  },
];

let _n = 0;
const uid = (p) => `${p}-${(++_n).toString(36)}`;

/** Convert the compact tuples above into editable objects with stable ids. */
export function buildDefaultTemplates() {
  _n = 0;
  return RAW.map((t, ti) => ({
    id: t.id,
    category: t.category,
    icon: t.icon,
    color: t.color,
    ref: t.ref,
    title: t.title,
    titleEn: t.titleEn,
    desc: t.desc,
    source: SOURCE.ar,
    active: true,
    builtin: true,
    order: ti,
    version: 1,
    updatedAt: '2025-01-01T00:00:00.000Z',
    sections: t.sections.map((s, si) => ({
      id: `${t.id}-s${si + 1}`,
      title: s.title,
      titleEn: s.titleEn,
      items: s.items.map(([code, ar, en, critical], ii) => ({
        id: `${t.id}-s${si + 1}-i${ii + 1}`,
        code,
        text: ar,
        textEn: en,
        critical: !!critical,
      })),
    })),
  }));
}

export const DEFAULT_DEPARTMENTS = [
  'الطوارئ', 'العناية المركزة', 'العناية المركزة لحديثي الولادة', 'الباطنية – رجال', 'الباطنية – نساء',
  'الجراحة – رجال', 'الجراحة – نساء', 'النساء والولادة', 'الأطفال', 'غرف العمليات', 'الغسيل الكلوي',
  'العيادات الخارجية', 'عيادات الأسنان', 'المختبر', 'الأشعة', 'الصيدلية', 'التعقيم المركزي',
  'المطبخ والتغذية', 'المغسلة', 'المستودعات', 'ثلاجة الموتى', 'العلاج الطبيعي', 'المناظير',
].map((name, i) => ({ id: `d${i + 1}`, name, active: true }));

export { uid };

// Facility details and scoring thresholds shown in reports (editable by admins).
export const DEFAULT_SETTINGS = {
  hospitalAr: 'مستشفى الحديثة العام',
  hospitalEn: 'Alhadithah General Hospital',
  clusterAr: 'تجمع الجوف الصحي',
  deptAr: 'إدارة مكافحة العدوى',
  thresholdGood: 90,
  thresholdWarn: 75,
  showEnglish: true,
  requireSignature: false,
};
