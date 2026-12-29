import type {
  ActionColor,
  ActionType,
  AppSettings,
  MessageLang,
  Student,
} from '../types';

export const DEFAULT_ACTIONS: ActionType[] = [
  {
    id: 'absence',
    labelFr: 'Absence',
    labelAr: 'غياب',
    color: 'red',
    icon: 'user-x',
    enabled: true,
    isDefault: true,
    templateFr:
      'Bonjour,\n\nNous vous informons que votre enfant *{eleve_fr}* (Classe : *{classe}*) a été absent(e) le *{date}*{note_fr}.\n\nMerci de bien vouloir contacter l\'administration ou de justifier cette absence.\n\nCordialement,\n{expediteur} — {etablissement}',
    templateAr:
      'السلام عليكم ورحمة الله وبركاته،\n\nنخبركم أن ابنكم/ابنتكم *{eleve_ar}* (القسم: *{classe}*) قد تغيّب(ت) عن الدراسة يوم *{date}*{note_ar}.\n\nالمرجو التواصل مع إدارة المؤسسة أو تقديم مبرّر الغياب.\n\nمع خالص التقدير،\n{expediteur} — {etablissement}',
  },
  {
    id: 'retard',
    labelFr: 'Retard',
    labelAr: 'تأخر',
    color: 'amber',
    icon: 'clock',
    enabled: true,
    isDefault: true,
    templateFr:
      'Bonjour,\n\nNous vous informons que votre enfant *{eleve_fr}* (Classe : *{classe}*) est arrivé(e) en retard le *{date}*{note_fr}.\n\nNous vous remercions de veiller à la ponctualité de votre enfant.\n\nCordialement,\n{expediteur} — {etablissement}',
    templateAr:
      'السلام عليكم ورحمة الله وبركاته،\n\nنخبركم أن ابنكم/ابنتكم *{eleve_ar}* (القسم: *{classe}*) قد التحق(ت) متأخرًا(ة) بالمؤسسة يوم *{date}*{note_ar}.\n\nنشكركم على حرصكم على التزام ابنكم/ابنتكم بأوقات الدراسة.\n\nمع خالص التقدير،\n{expediteur} — {etablissement}',
  },
  {
    id: 'assiduite',
    labelFr: 'Assiduité / Comportement',
    labelAr: 'المواظبة والسلوك',
    color: 'orange',
    icon: 'shield-alert',
    enabled: true,
    isDefault: true,
    templateFr:
      'Bonjour,\n\nNous souhaitons porter à votre attention une remarque concernant l\'assiduité / le comportement de votre enfant *{eleve_fr}* (Classe : *{classe}*) en date du *{date}*{note_fr}.\n\nVotre suivi et votre collaboration sont essentiels pour sa réussite.\n\nCordialement,\n{expediteur} — {etablissement}',
    templateAr:
      'السلام عليكم ورحمة الله وبركاته،\n\nنودّ لفت انتباهكم إلى ملاحظة بخصوص مواظبة أو سلوك ابنكم/ابنتكم *{eleve_ar}* (القسم: *{classe}*) بتاريخ *{date}*{note_ar}.\n\nنشكركم على تعاونكم ومتابعتكم المستمرة لمصلحة التلميذ(ة).\n\nمع خالص التقدير،\n{expediteur} — {etablissement}',
  },
  {
    id: 'devoirs',
    labelFr: 'Devoirs non faits',
    labelAr: 'عدم إنجاز الواجبات',
    color: 'purple',
    icon: 'book-x',
    enabled: true,
    isDefault: true,
    templateFr:
      'Bonjour,\n\nNous vous informons que votre enfant *{eleve_fr}* (Classe : *{classe}*) n\'a pas effectué ses devoirs / travail scolaire le *{date}*{note_fr}.\n\nMerci d\'assurer un suivi à la maison.\n\nCordialement,\n{expediteur} — {etablissement}',
    templateAr:
      'السلام عليكم ورحمة الله وبركاته،\n\nنخبركم أن ابنكم/ابنتكم *{eleve_ar}* (القسم: *{classe}*) لم ينجز/تنجز الواجبات المنزلية المطلوبة يوم *{date}*{note_ar}.\n\nالمرجو التتبع ومساعدته(ها) على إنجاز واجباته(ها) بانتظام.\n\nمع خالص التقدير،\n{expediteur} — {etablissement}',
  },
  {
    id: 'convocation',
    labelFr: 'Convocation parent',
    labelAr: 'استدعاء ولي الأمر',
    color: 'blue',
    icon: 'mail-warning',
    enabled: true,
    isDefault: true,
    templateFr:
      'Bonjour,\n\nVous êtes prié(e) de bien vouloir vous présenter à l\'administration de *{etablissement}* concernant la situation scolaire de votre enfant *{eleve_fr}* (Classe : *{classe}*){note_fr}.\n\nDate de référence : *{date}*.\n\nCordialement,\n{expediteur}',
    templateAr:
      'السلام عليكم ورحمة الله وبركاته،\n\nيُرجى منكم الحضور إلى إدارة *{etablissement}* في أقرب وقت ممكن لمناقشة الوضعية الدراسية لابنكم/ابنتكم *{eleve_ar}* (القسم: *{classe}*){note_ar}.\n\nتاريخ المرجع: *{date}*.\n\nمع خالص التقدير،\n{expediteur}',
  },
  {
    id: 'felicitations',
    labelFr: 'Félicitations',
    labelAr: 'تهنئة وتشجيع',
    color: 'emerald',
    icon: 'award',
    enabled: true,
    isDefault: true,
    templateFr:
      'Bonjour,\n\nNous avons le plaisir de féliciter votre enfant *{eleve_fr}* (Classe : *{classe}*) pour son sérieux, son assiduité et ses efforts remarquables{note_fr}.\n\nBravo et bonne continuation !\n\nCordialement,\n{expediteur} — {etablissement}',
    templateAr:
      'السلام عليكم ورحمة الله وبركاته،\n\nيسعدنا أن نهنّئ ابنكم/ابنتكم *{eleve_ar}* (القسم: *{classe}*) على جديّته(ها) ومواظبته(ها) ومجهوداته(ها) المتميّزة{note_ar}.\n\nألف مبروك ونتمنى له(ها) مزيدًا من التوفيق والنجاح!\n\nمع خالص التقدير،\n{expediteur} — {etablissement}',
  },
];

export const TEMPLATE_VARIABLES = [
  { key: '{eleve}', labelFr: 'Nom élève', labelAr: 'اسم التلميذ' },
  { key: '{eleve_ar}', labelFr: 'Nom AR', labelAr: 'الاسم بالعربية' },
  { key: '{eleve_fr}', labelFr: 'Nom FR', labelAr: 'الاسم بالفرنسية' },
  { key: '{classe}', labelFr: 'Classe', labelAr: 'القسم' },
  { key: '{code_massar}', labelFr: 'Code Massar', labelAr: 'رمز مسار' },
  { key: '{date}', labelFr: 'Date', labelAr: 'التاريخ' },
  { key: '{note}', labelFr: 'Remarque', labelAr: 'ملاحظة' },
  { key: '{tuteur}', labelFr: 'Parent/Tuteur', labelAr: 'ولي الأمر' },
  { key: '{etablissement}', labelFr: 'Établissement', labelAr: 'المؤسسة' },
  { key: '{expediteur}', labelFr: 'Expéditeur', labelAr: 'المرسل' },
];

export const ACTION_COLOR_STYLES: Record<
  ActionColor,
  {
    bg: string;
    text: string;
    border: string;
    activeBg: string;
    activeText: string;
    hover: string;
    dot: string;
    swatch: string;
  }
> = {
  red: {
    bg: 'bg-red-50',
    text: 'text-red-700',
    border: 'border-red-200',
    activeBg: 'bg-red-600',
    activeText: 'text-white',
    hover: 'hover:bg-red-50 hover:text-red-700 hover:border-red-200',
    dot: 'bg-red-500',
    swatch: 'bg-red-500',
  },
  amber: {
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    activeBg: 'bg-amber-500',
    activeText: 'text-white',
    hover: 'hover:bg-amber-50 hover:text-amber-800 hover:border-amber-200',
    dot: 'bg-amber-500',
    swatch: 'bg-amber-500',
  },
  orange: {
    bg: 'bg-orange-50',
    text: 'text-orange-700',
    border: 'border-orange-200',
    activeBg: 'bg-orange-600',
    activeText: 'text-white',
    hover: 'hover:bg-orange-50 hover:text-orange-700 hover:border-orange-200',
    dot: 'bg-orange-500',
    swatch: 'bg-orange-500',
  },
  purple: {
    bg: 'bg-purple-50',
    text: 'text-purple-700',
    border: 'border-purple-200',
    activeBg: 'bg-purple-600',
    activeText: 'text-white',
    hover: 'hover:bg-purple-50 hover:text-purple-700 hover:border-purple-200',
    dot: 'bg-purple-500',
    swatch: 'bg-purple-500',
  },
  blue: {
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
    activeBg: 'bg-blue-600',
    activeText: 'text-white',
    hover: 'hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200',
    dot: 'bg-blue-500',
    swatch: 'bg-blue-500',
  },
  emerald: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    activeBg: 'bg-emerald-600',
    activeText: 'text-white',
    hover: 'hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200',
    dot: 'bg-emerald-500',
    swatch: 'bg-emerald-500',
  },
  pink: {
    bg: 'bg-pink-50',
    text: 'text-pink-700',
    border: 'border-pink-200',
    activeBg: 'bg-pink-600',
    activeText: 'text-white',
    hover: 'hover:bg-pink-50 hover:text-pink-700 hover:border-pink-200',
    dot: 'bg-pink-500',
    swatch: 'bg-pink-500',
  },
  slate: {
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-300',
    activeBg: 'bg-slate-700',
    activeText: 'text-white',
    hover: 'hover:bg-slate-100 hover:text-slate-800 hover:border-slate-300',
    dot: 'bg-slate-500',
    swatch: 'bg-slate-600',
  },
};

export function formatReadableDate(isoDate: string, lang: 'fr' | 'ar'): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString(lang === 'ar' ? 'ar-MA' : 'fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function interpolateTemplate(
  template: string,
  student: Student,
  settings: AppSettings,
  dateIso: string,
  note: string,
  lang: 'fr' | 'ar'
): string {
  const eleveAr = student.fullNameAr || student.fullNameFr;
  const eleveFr = student.fullNameFr || student.fullNameAr;
  const eleve = lang === 'ar' ? eleveAr : eleveFr;
  const etablissement =
    lang === 'ar'
      ? settings.schoolNameAr || settings.schoolNameFr || 'المؤسسة التعليمية'
      : settings.schoolNameFr || settings.schoolNameAr || "l'établissement";
  const expediteur =
    lang === 'ar'
      ? settings.senderNameAr || settings.senderNameFr || 'إدارة المؤسسة'
      : settings.senderNameFr || settings.senderNameAr || "La Direction";
  const cleanNote = note.trim();
  const noteFr = cleanNote ? ` (${cleanNote})` : '';
  const noteAr = cleanNote ? ` (${cleanNote})` : '';
  const dateFormatted = formatReadableDate(dateIso, lang);

  return template
    .replaceAll('{eleve}', eleve)
    .replaceAll('{eleve_ar}', eleveAr)
    .replaceAll('{eleve_fr}', eleveFr)
    .replaceAll('{classe}', student.className)
    .replaceAll('{code_massar}', student.codeMassar)
    .replaceAll('{date}', dateFormatted)
    .replaceAll('{note}', cleanNote)
    .replaceAll('{note_fr}', noteFr)
    .replaceAll('{note_ar}', noteAr)
    .replaceAll('{tuteur}', student.guardianName || '')
    .replaceAll('{etablissement}', etablissement)
    .replaceAll('{expediteur}', expediteur)
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function buildSingleLangMessage(
  student: Student,
  actions: ActionType[],
  settings: AppSettings,
  dateIso: string,
  note: string,
  lang: 'fr' | 'ar'
): string {
  if (actions.length === 0) return '';

  // Single action: use its exact rich template
  if (actions.length === 1) {
    const template = lang === 'ar' ? actions[0].templateAr : actions[0].templateFr;
    return interpolateTemplate(template, student, settings, dateIso, note, lang);
  }

  // Multiple actions checked: build one clean, cohesive combined message
  const eleve =
    lang === 'ar'
      ? student.fullNameAr || student.fullNameFr
      : student.fullNameFr || student.fullNameAr;
  const school =
    lang === 'ar'
      ? settings.schoolNameAr || settings.schoolNameFr || 'المؤسسة التعليمية'
      : settings.schoolNameFr || settings.schoolNameAr || "l'établissement";
  const sender =
    lang === 'ar'
      ? settings.senderNameAr || settings.senderNameFr || 'إدارة المؤسسة'
      : settings.senderNameFr || settings.senderNameAr || 'La Direction';
  const dateFormatted = formatReadableDate(dateIso, lang);
  const cleanNote = note.trim();

  if (lang === 'ar') {
    const bullets = actions.map((a) => `• ${a.labelAr}`).join('\n');
    const noteLine = cleanNote ? `\n\nملاحظة إضافية: ${cleanNote}` : '';
    return [
      'السلام عليكم ورحمة الله وبركاته،',
      `نخبركم بالملاحظات التالية بخصوص ابنكم/ابنتكم *${eleve}* (القسم: *${student.className}*) بتاريخ *${dateFormatted}*:`,
      bullets,
      noteLine ? noteLine.trim() : null,
      'المرجو التواصل مع إدارة المؤسسة أو تتبع وضعية التلميذ(ة).',
      `مع خالص التقدير،\n${sender} — ${school}`,
    ]
      .filter(Boolean)
      .join('\n\n');
  }

  const bullets = actions.map((a) => `• ${a.labelFr}`).join('\n');
  const noteLine = cleanNote ? `Remarque : ${cleanNote}` : null;
  return [
    'Bonjour,',
    `Nous vous informons des points suivants concernant votre enfant *${eleve}* (Classe : *${student.className}*) en date du *${dateFormatted}* :`,
    bullets,
    noteLine,
    "Merci de bien vouloir prendre connaissance de ce message et contacter l'administration si nécessaire.",
    `Cordialement,\n${sender} — ${school}`,
  ]
    .filter(Boolean)
    .join('\n\n');
}

export function buildMessage(
  student: Student,
  actions: ActionType[],
  settings: AppSettings,
  dateIso: string,
  note: string,
  lang: MessageLang
): string {
  if (actions.length === 0) return '';
  if (lang === 'ar') {
    return buildSingleLangMessage(student, actions, settings, dateIso, note, 'ar');
  }
  if (lang === 'fr') {
    return buildSingleLangMessage(student, actions, settings, dateIso, note, 'fr');
  }
  const ar = buildSingleLangMessage(student, actions, settings, dateIso, note, 'ar');
  const fr = buildSingleLangMessage(student, actions, settings, dateIso, note, 'fr');
  return `${ar}\n\n────────────\n\n${fr}`;
}
