import type { Student } from '../types';
import { parseMoroccanPhone } from '../utils/phone';

const RAW_DEMO: Array<{
  code: string;
  ar: string;
  fr: string;
  cls: string;
  level: string;
  guardian: string;
  phone: string;
}> = [
  { code: 'R145230101', ar: 'أمين بنعلي', fr: 'Amine Benali', cls: '1APIC-1', level: '1AC', guardian: 'حسن بنعلي', phone: '0661234567' },
  { code: 'R145230102', ar: 'سلمى الإدريسي', fr: 'Salma El Idrissi', cls: '1APIC-1', level: '1AC', guardian: 'خديجة العمراني', phone: '0672889910' },
  { code: 'R145230103', ar: 'يوسف التازي', fr: 'Youssef Tazi', cls: '1APIC-1', level: '1AC', guardian: 'محمد التازي', phone: '+212655443322' },
  { code: 'R145230104', ar: 'هبة الزهراوي', fr: 'Hiba Zahraoui', cls: '1APIC-1', level: '1AC', guardian: 'فاطمة الزهراوي', phone: '0700112233' },
  { code: 'R145230105', ar: 'آدم المرابط', fr: 'Adam El Mrabet', cls: '1APIC-1', level: '1AC', guardian: 'عمر المرابط', phone: '0537112233' },
  { code: 'R145230106', ar: 'ملاك الشرايبي', fr: 'Malak Chraibi', cls: '1APIC-1', level: '1AC', guardian: 'نادية الشرايبي', phone: '' },
  { code: 'R125110201', ar: 'ياسين البقالي', fr: 'Yassine El Bakkali', cls: '3APIC-2', level: '3AC', guardian: 'عبد الرحيم البقالي', phone: '0612345678 / 0698765432' },
  { code: 'R125110202', ar: 'إيمان القاسمي', fr: 'Imane El Kasmi', cls: '3APIC-2', level: '3AC', guardian: 'سميرة القاسمي', phone: '0641223344' },
  { code: 'R125110203', ar: 'حمزة المنصوري', fr: 'Hamza Mansouri', cls: '3APIC-2', level: '3AC', guardian: 'كريم المنصوري', phone: '0777889900' },
  { code: 'R125110204', ar: 'كنزة الفاسي', fr: 'Kenza El Fassi', cls: '3APIC-2', level: '3AC', guardian: 'رشيد الفاسي', phone: '619887766' },
  { code: 'R125110205', ar: 'ريان الصقلي', fr: 'Rayane Skalli', cls: '3APIC-2', level: '3AC', guardian: 'منى الصقلي', phone: '0623456789' },
  { code: 'R125110206', ar: 'مريم أيت الحاج', fr: 'Meryem Ait El Haj', cls: '3APIC-2', level: '3AC', guardian: 'لحسن أيت الحاج', phone: '0651234987' },
  { code: 'R109840301', ar: 'أنس السليماني', fr: 'Anas Slimani', cls: '2BAC-PC-1', level: '2BAC', guardian: 'إبراهيم السليماني', phone: '0668123456' },
  { code: 'R109840302', ar: 'دعاء الحسني', fr: 'Doaa El Hassani', cls: '2BAC-PC-1', level: '2BAC', guardian: 'سعيد الحسني', phone: '0678456123' },
  { code: 'R109840303', ar: 'أيوب العلوي', fr: 'Ayoub Alaoui', cls: '2BAC-PC-1', level: '2BAC', guardian: 'مصطفى العلوي', phone: '0765432198' },
  { code: 'R109840304', ar: 'زينب بنجلون', fr: 'Zineb Benjelloun', cls: '2BAC-PC-1', level: '2BAC', guardian: 'ليلى بنجلون', phone: '0660998877' },
  { code: 'R109840305', ar: 'معاد الرحماني', fr: 'Mouad Rahmani', cls: '2BAC-PC-1', level: '2BAC', guardian: 'طارق الرحماني', phone: '0633221144' },
  { code: 'R109840306', ar: 'نور الهدى بوزيد', fr: 'Nour El Houda Bouzid', cls: '2BAC-PC-1', level: '2BAC', guardian: 'عبد الله بوزيد', phone: '0611002299' },
];

export function createDemoStudents(): Student[] {
  const now = new Date().toISOString();
  return RAW_DEMO.map((row) => {
    const phone = parseMoroccanPhone(row.phone);
    return {
      id: `massar_${row.code}`,
      codeMassar: row.code,
      fullNameAr: row.ar,
      fullNameFr: row.fr,
      className: row.cls,
      level: row.level,
      guardianName: row.guardian,
      phoneRaw: phone.raw,
      phoneNormalized: phone.normalized,
      phoneSecondary: phone.secondary,
      phoneStatus: phone.status,
      updatedAt: now,
    };
  });
}
