// The service level agreement published on /sla. Shared by the page, the SEO tags and the static HTML.
// Response and resolution times also live in lib/sla.js and backend/support/sla.py, which calculate with them.
export const SLA_UPDATED = '2026-12-22';

export const SLA = {
  ar: {
    title: 'اتفاقية مستوى الخدمة وتذاكر الدعم الفني | كوديكسا',
    description: 'سجّل تذكرة دعم فني واعرف موعد الرد والحل قبل ما ترسلها. أولويات البلاغات، ساعات العمل، نطاق الدعم، الاستضافة والنسخ الاحتياطي في كوديكسا.',
    crumb: 'اتفاقية مستوى الخدمة',
    h1: 'لكل بلاغ رقم وأولوية وموعد',
    lead: 'هذه الصفحة هي القناة الرسمية لدعم عملاء كوديكسا. سجّل تذكرتك هنا، ومن لحظة تسجيلها تبدأ مواعيد الرد والحل المكتوبة في هذه الاتفاقية.',
    toc: 'محتويات الاتفاقية',
    levels: {
      title: 'الأولويات والمواعيد',
      text: 'تختار أولوية التذكرة عند تسجيلها، ولنا أن نعدّلها لتطابق الوصف أدناه.',
      cols: { priority: 'الأولوية', response: 'الرد الأول', resolve: 'الحل أو الحل المؤقت', escalate: 'التصعيد للمدير التنفيذي' },
      rows: {
        urgent: { name: 'عاجل', when: 'العمل متوقف أو البيانات في خطر', cases: ['النظام لا يفتح', 'لا يستطيع أي مستخدم الدخول', 'خطأ في الأرصدة أو القيود المالية', 'فقد أو تلف في البيانات', 'تعذّر إصدار الفواتير أو المستخلصات نهائيًا'], response: 'ساعتا عمل', resolve: '8 ساعات عمل', escalate: 'فورًا' },
        medium: { name: 'متوسط', when: 'وظيفة أساسية بها عطل ويوجد بديل', cases: ['عطل في وظيفة أساسية مع إمكانية إتمام العمل بطريقة أخرى', 'تقرير يعطي نتيجة غير صحيحة', 'بطء ملحوظ في شاشة بعينها'], response: '8 ساعات عمل', resolve: '3 أيام عمل', escalate: 'بعد تجاوز الموعد بيوم عمل' },
        low: { name: 'منخفض', when: 'العمل مستمر ولا يتأثر', cases: ['ملاحظة على الشكل أو التنسيق', 'نص أو مسمى غير دقيق', 'سؤال عن الاستخدام أو دليل المستخدم'], response: 'يوم عمل واحد', resolve: '7 أيام عمل', escalate: 'بعد تجاوز الموعد بثلاثة أيام عمل' },
      },
    },
    clock: {
      title: 'كيف نحسب الوقت',
      items: [
        { t: 'متى يبدأ', d: 'من لحظة تسجيل التذكرة في هذه الصفحة. نستقبل المكالمات والرسائل للمتابعة، لكنها لا تدخل في حساب المواعيد ما لم تُسجَّل كتذكرة.' },
        { t: 'متى يعمل', d: 'من الأحد إلى الخميس، من 9 صباحًا إلى 5 مساءً بتوقيت القاهرة، ما عدا الإجازات الرسمية في مصر. يوم العمل يساوي 8 ساعات.' },
        { t: 'متى يتوقف', d: 'أثناء انتظار رد منك أو بيانات نحتاجها للتشخيص، ثم يكمل من حيث توقف.' },
        { t: 'إذا احتاج الحل النهائي وقتًا أطول', d: 'نوفّر حلًا مؤقتًا يعيدك للعمل خلال الموعد، ونبلغك بالتاريخ المتوقع للحل النهائي.' },
      ],
    },
    scope: {
      title: 'ما يشمله الدعم',
      inTitle: 'مشمول',
      in: ['إصلاح الأخطاء البرمجية والنتائج غير الصحيحة', 'إصلاح الأعطال التشغيلية وإعادة الخدمة', 'الرد على أسئلة الاستخدام وإرشاد المستخدمين', 'استعادة البيانات من النسخ الاحتياطية عند الحاجة'],
      outTitle: 'غير مشمول',
      out: ['إضافات أو شاشات أو تقارير جديدة، وتُعامل كطلب تغيير', 'أعطال سببها تعديل من العميل أو طرف ثالث على الكود أو قاعدة البيانات أو إعدادات السيرفر', 'سوء الاستخدام أو إدخال بيانات خاطئة أو الحذف المتعمد', 'انقطاع الإنترنت أو الكهرباء أو أعطال أجهزة العميل', 'تدريب موظفين جدد بعد انتهاء الجلسات المتفق عليها', 'تغيير بيئة التشغيل دون تنسيق معنا'],
      bug: 'الخطأ البرمجي هو أن يعجز النظام عن أداء وظيفة متفق عليها، أو يؤديها بنتيجة خاطئة حسابيًا أو منطقيًا.',
    },
    plans: {
      title: 'مدة الدعم',
      text: 'المدة والأسعار الخاصة بك مكتوبة في عقدك.',
      cols: ['الفترة', 'المواعيد', 'التفاصيل'],
      rows: [
        { t: 'فترة الدعم المجاني', v: 'كل مواعيد الاتفاقية', d: '6 أشهر من تاريخ الاستلام النهائي.' },
        { t: 'عقد دعم سنوي', v: 'كل مواعيد الاتفاقية', d: 'اختياري. نذكّرك كتابةً قبل انتهاء الفترة المجانية بثلاثين يومًا.' },
        { t: 'بدون عقد دعم', v: 'حسب التوفر', d: 'بالساعة، دون التزام بمواعيد رد.' },
      ],
      note: 'عدم التجديد لا يمس ملكيتك للنظام والكود والبيانات.',
    },
    changes: {
      title: 'طلبات التغيير',
      text: 'أي وظيفة أو شاشة أو تقرير جديد يمر بهذه الخطوات.',
      steps: ['ترسل الطلب كتابةً', 'ندرسه ونرد خلال 5 أيام عمل', 'تستلم عرضًا مكتوبًا بالوصف والتكلفة والمدة وأثره على الجدول', 'نبدأ التنفيذ بعد موافقتك الكتابية'],
    },
    hosting: {
      title: 'الاستضافة والبيانات',
      text: 'تنطبق هذه البنود على الأنظمة التي نستضيفها وندير سيرفرها.',
      items: [
        { t: 'نسخة احتياطية كل يوم', d: 'تلقائيًا، مع الاحتفاظ بآخر 7 نسخ على الأقل. ويمكنك تنزيل نسخة كاملة من داخل النظام في أي وقت.' },
        { t: 'إدارة كاملة للسيرفر', d: 'السيرفر في مركز بيانات معتمد، والدومين وشهادة SSL ومراقبة التوفر وتحديثات أمان بيئة التشغيل.' },
        { t: 'البيانات ملكك', d: 'نسلّمها خلال 7 أيام من طلبك المكتوب أو من انتهاء العقد، بصيغة قابلة للاستعادة. ولا نحجبها لأي سبب، حتى عند وجود خلاف مالي.' },
        { t: 'نقل الاستضافة', d: 'بإخطار كتابي قبلها بثلاثين يومًا، ومرة واحدة مجانًا.' },
        { t: 'أعطال خارج سيطرتنا', d: 'لا نتحمل انقطاعًا سببه مزود الاستضافة أو الإنترنت، ونبذل جهدًا معقولًا لإعادة الخدمة.' },
        { t: 'سيرفر خاص بك', d: 'إذا اخترت استضافة النظام على سيرفرك، تكون مسؤولية السيرفر والنسخ الاحتياطي والتوفر عليك.' },
      ],
    },
    faqTitle: 'أسئلة عن الدعم',
    faq: [
      { q: 'سجّلت التذكرة ليلًا أو يوم الجمعة. متى يبدأ الحساب؟', a: 'من التاسعة صباحًا في أول يوم عمل. لو سجّلت تذكرة عاجلة ظهر الجمعة، يكون موعد الرد الأول الأحد الساعة 11 صباحًا.' },
      { q: 'هل يمكنني الإبلاغ بالواتساب أو التليفون؟', a: 'نعم للمتابعة، لكن المواعيد تُحسب من تسجيل التذكرة هنا. في الأعطال العاجلة سجّل التذكرة أولًا ثم اتصل بنا.' },
      { q: 'ماذا لو اختلفت هذه الصفحة عن عقدي؟', a: 'عقدك الموقّع هو المرجع.' },
      { q: 'كيف أتابع تذكرتي؟', a: 'برقم التذكرة والبريد أو الهاتف الذي سجّلت به، من نفس هذه الصفحة.' },
      { q: 'هل بياناتي سرية أثناء الدعم؟', a: 'نعم. نلتزم بالسرية طوال مدة العقد وثلاث سنوات بعد انتهائه.' },
    ],
  },
  en: {
    title: 'Service Level Agreement & Support Tickets | Codixa',
    description: 'Register a support ticket and see your response and resolution deadlines before you send it. Priorities, working hours, support scope, hosting and backups.',
    crumb: 'Service level agreement',
    h1: 'Every ticket gets a number, a priority and a deadline',
    lead: 'This page is the official support channel for Codixa clients. Register your ticket here: the response and resolution times in this agreement start the moment it is registered.',
    toc: 'In this agreement',
    levels: {
      title: 'Priorities and times',
      text: 'You choose the priority when you register a ticket. We may adjust it to match the descriptions below.',
      cols: { priority: 'Priority', response: 'First response', resolve: 'Solution or workaround', escalate: 'Escalation to the CEO' },
      rows: {
        urgent: { name: 'Urgent', when: 'Work has stopped or data is at risk', cases: ['The system does not open', 'No user can sign in', 'Balances or financial entries are wrong', 'Data is lost or damaged', 'Invoices or payment certificates cannot be issued at all'], response: '2 working hours', resolve: '8 working hours', escalate: 'Immediately' },
        medium: { name: 'Medium', when: 'A core function is faulty, with another way to do it', cases: ['A core function fails but the work can be completed another way', 'A report gives an incorrect result', 'One screen is noticeably slow'], response: '8 working hours', resolve: '3 working days', escalate: 'One working day past the deadline' },
        low: { name: 'Low', when: 'Work continues normally', cases: ['A layout or visual issue', 'An inaccurate text or label', 'A question about usage or the user manual'], response: '1 working day', resolve: '7 working days', escalate: 'Three working days past the deadline' },
      },
    },
    clock: {
      title: 'How time is counted',
      items: [
        { t: 'When it starts', d: 'The moment the ticket is registered on this page. Calls and messages are welcome for follow-up, but they do not count toward these times unless registered as a ticket.' },
        { t: 'When it runs', d: 'Sunday to Thursday, 9 AM to 5 PM Cairo time, except official holidays in Egypt. One working day is 8 hours.' },
        { t: 'When it pauses', d: 'While we wait for your reply or for data we need to diagnose the problem. It then continues from where it stopped.' },
        { t: 'If the final fix needs longer', d: 'We provide a workaround within the deadline so you can keep working, and tell you the expected date of the final fix.' },
      ],
    },
    scope: {
      title: 'What support covers',
      inTitle: 'Covered',
      in: ['Fixing bugs and incorrect results', 'Fixing outages and restoring the service', 'Answering usage questions and guiding users', 'Restoring data from backups when needed'],
      outTitle: 'Not covered',
      out: ['New features, screens or reports, which are handled as change requests', 'Faults caused by client or third-party changes to the code, database or server settings', 'Misuse, incorrect data entry or deliberate deletion', 'Internet or power outages and faults in client devices', 'Training new staff after the agreed sessions', 'Changing the operating environment without coordinating with us'],
      bug: 'A bug is when the system cannot perform an agreed function, or performs it with a mathematically or logically wrong result.',
    },
    plans: {
      title: 'How long support lasts',
      text: 'Your own term and prices are written in your contract.',
      cols: ['Period', 'Times', 'Details'],
      rows: [
        { t: 'Free support period', v: 'All times in this agreement', d: '6 months from final acceptance.' },
        { t: 'Annual support contract', v: 'All times in this agreement', d: 'Optional. We remind you in writing 30 days before the free period ends.' },
        { t: 'No support contract', v: 'Subject to availability', d: 'Billed by the hour, with no response-time commitment.' },
      ],
      note: 'Not renewing does not affect your ownership of the system, its code or its data.',
    },
    changes: {
      title: 'Change requests',
      text: 'Any new function, screen or report goes through these steps.',
      steps: ['You send the request in writing', 'We study it and reply within 5 working days', 'You receive a written offer: description, cost, duration and effect on the schedule', 'We start once you approve in writing'],
    },
    hosting: {
      title: 'Hosting and data',
      text: 'These terms apply to systems we host and whose server we manage.',
      items: [
        { t: 'A backup every day', d: 'Automatic, with at least the last 7 copies kept. You can also download a full copy from inside the system at any time.' },
        { t: 'A fully managed server', d: 'The server in an accredited data centre, the domain, the SSL certificate, availability monitoring and security updates.' },
        { t: 'Your data is yours', d: 'We hand it over within 7 days of your written request or the end of the contract, in a restorable format. We never withhold it, even in a financial dispute.' },
        { t: 'Moving your hosting', d: 'With 30 days’ written notice, and once free of charge.' },
        { t: 'Outages beyond our control', d: 'We are not liable for outages caused by the hosting provider or the internet, and we make a reasonable effort to restore the service.' },
        { t: 'Your own server', d: 'If you choose to host the system yourself, the server, backups and availability are your responsibility.' },
      ],
    },
    faqTitle: 'Questions about support',
    faq: [
      { q: 'I registered a ticket at night or on a Friday. When does the clock start?', a: 'At 9 AM on the next working day. For an urgent ticket registered on Friday at noon, the first response is due on Sunday at 11 AM.' },
      { q: 'Can I report a problem by WhatsApp or phone?', a: 'Yes, for follow-up, but times are counted from the ticket registered here. For urgent faults, register the ticket first and then call us.' },
      { q: 'What if this page differs from my contract?', a: 'Your signed contract prevails.' },
      { q: 'How do I track my ticket?', a: 'On this page, with the ticket number and the e-mail or phone you registered with.' },
      { q: 'Is my data confidential during support?', a: 'Yes. We are bound by confidentiality for the term of the contract and three years after it ends.' },
    ],
  },
};
