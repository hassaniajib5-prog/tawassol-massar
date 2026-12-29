import * as XLSX from 'xlsx';
import type {
  ColumnMapping,
  MappingField,
  ParsedSheet,
  SheetMetadata,
  Student,
} from '../types';
import { exportBinaryFile } from './fileExport';
import { parseMoroccanPhone } from './phone';

const FIELD_KEYWORDS: Record<MappingField, string[]> = {
  codeMassar: [
    'code massar',
    'massar',
    'cne',
    'n° élève',
    'num élève',
    'identifiant',
    'رمز مسار',
    'الرقم الوطني للتلميذ',
    'الرقم الوطني',
    'رقم مسار',
    'رقم التلميذ',
    'الرمز',
  ],
  fullNameAr: ['الاسم الكامل', 'إسم التلميذ', 'اسم التلميذ', 'الاسم والنسب', 'التلميذ', 'المتعلم'],
  fullNameFr: ['nom complet', 'nom et prénom', 'nom et prenom', 'élève', 'eleve', 'nom_prenom'],
  lastNameAr: ['النسب', 'الاسم العائلي', 'إسم العائلة', 'اسم العائلة'],
  firstNameAr: ['الاسم الشخصي', 'الإسم الشخصي', 'الاسم الأول', 'الاسم'],
  lastNameFr: ['nom', 'last name', 'nom famille', 'nom_fr'],
  firstNameFr: ['prénom', 'prenom', 'first name', 'prenom_fr'],
  className: ['classe', 'groupe', 'القسم', 'الفصل', 'الفوج'],
  level: ['niveau', 'filière', 'filiere', 'المستوى', 'الشعبة', 'المسلك'],
  phone: [
    'téléphone',
    'telephone',
    'tel',
    'tél',
    'gsm',
    'mobile',
    'whatsapp',
    'phone',
    'numéro',
    'portable',
    'هاتف ولي الأمر',
    'رقم هاتف الولي',
    'هاتف الولي',
    'رقم الهاتف',
    'الهاتف النقال',
    'الهاتف',
    'النقال',
    'المحمول',
    'هاتف',
  ],
  phone2: [
    'tél 2',
    'tel 2',
    'téléphone 2',
    'autre téléphone',
    'gsm 2',
    'هاتف 2',
    'رقم هاتف آخر',
    'هاتف آخر',
    'الهاتف الثاني',
  ],
  guardianName: [
    'tuteur',
    'parent',
    'responsable',
    'nom tuteur',
    'nom du père',
    'wali',
    'ولي الأمر',
    'الولي',
    'الأب',
    'اسم الولي',
    'المكلف',
  ],
  gender: ['genre', 'sexe', 'النوع', 'الجنس'],
  birthDate: [
    'date de naissance',
    'date naissance',
    'naissance',
    'ddn',
    'تاريخ الازدياد',
    'تاريخ الميلاد',
    'الازدياد',
  ],
};

function normalizeHeader(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '') // strip Arabic diacritics
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[_:\-/\\()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasArabic(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

function scoreCellForField(cell: string, field: MappingField): number {
  const norm = normalizeHeader(cell);
  if (!norm) return 0;

  let best = 0;
  for (const rawKw of FIELD_KEYWORDS[field]) {
    const kw = normalizeHeader(rawKw);
    if (norm === kw) {
      best = Math.max(best, 100);
    } else if (norm.includes(kw)) {
      // Avoid matching "nom" inside "prénom" or "nom complet"
      if (field === 'lastNameFr' && (norm.includes('prenom') || norm.includes('prénom') || norm.includes('complet') || norm.includes('tuteur') || norm.includes('parent') || norm.includes('pere'))) {
        continue;
      }
      if (field === 'lastNameAr' && (norm.includes('شخصي') || norm.includes('كامل') || norm.includes('ولي') || norm.includes('اول'))) {
        continue;
      }
      // Avoid matching short "الاسم" inside "الاسم الكامل", "الاسم العائلي", "الاسم والنسب", "اسم الولي", "اسم التلميذ"
      if (
        field === 'firstNameAr' &&
        kw === 'الاسم' &&
        (norm.includes('كامل') ||
          norm.includes('عائلي') ||
          norm.includes('نسب') ||
          norm.includes('ولي') ||
          norm.includes('تلميذ') ||
          norm.includes('مؤسس') ||
          norm.includes('اب'))
      ) {
        continue;
      }
      // Avoid matching short "الرمز" inside unrelated headers
      if (field === 'codeMassar' && kw === 'الرمز' && norm.length > 14) {
        continue;
      }
      if (field === 'phone' && (norm.includes('2') || norm.includes('اخر') || norm.includes('ثاني'))) {
        continue;
      }
      if (field === 'fullNameAr' && (norm.includes('ولي') || norm.includes('اب'))) {
        continue;
      }
      if (field === 'fullNameFr' && (norm.includes('tuteur') || norm.includes('parent'))) {
        continue;
      }
      best = Math.max(best, 70 + Math.min(20, kw.length));
    }
  }
  return best;
}

function detectHeaderRowAndMapping(rows: string[][]): {
  headerRowIndex: number;
  mapping: ColumnMapping;
  score: number;
} {
  let bestRow = 0;
  let bestScore = -1;
  let bestMapping: ColumnMapping = {};

  const scanLimit = Math.min(rows.length, 30);
  const fields: MappingField[] = [
    'codeMassar',
    'fullNameAr',
    'fullNameFr',
    'lastNameAr',
    'firstNameAr',
    'lastNameFr',
    'firstNameFr',
    'className',
    'level',
    'phone',
    'phone2',
    'guardianName',
    'gender',
    'birthDate',
  ];

  for (let r = 0; r < scanLimit; r++) {
    const row = rows[r];
    if (!row || row.filter((c) => c.trim().length > 0).length < 2) continue;

    const mapping: ColumnMapping = {};
    const usedCols = new Set<number>();
    let rowScore = 0;

    // Score exact matches first
    const candidates: Array<{ field: MappingField; col: number; score: number }> = [];
    for (const field of fields) {
      for (let c = 0; c < row.length; c++) {
        const s = scoreCellForField(row[c] ?? '', field);
        if (s > 0) {
          candidates.push({ field, col: c, score: s });
        }
      }
    }

    candidates.sort((a, b) => b.score - a.score);

    for (const cand of candidates) {
      if (mapping[cand.field] !== undefined) continue;
      if (usedCols.has(cand.col)) continue;
      mapping[cand.field] = cand.col;
      usedCols.add(cand.col);
      rowScore += cand.score;
    }

    // Bonus if key fields are detected together
    if (mapping.codeMassar !== undefined) rowScore += 30;
    if (mapping.phone !== undefined) rowScore += 25;
    if (mapping.fullNameAr !== undefined || mapping.fullNameFr !== undefined) rowScore += 25;
    if (mapping.lastNameAr !== undefined && mapping.firstNameAr !== undefined) rowScore += 30;
    if (mapping.lastNameFr !== undefined && mapping.firstNameFr !== undefined) rowScore += 30;

    if (rowScore > bestScore) {
      bestScore = rowScore;
      bestRow = r;
      bestMapping = mapping;
    }
  }

  return { headerRowIndex: bestRow, mapping: bestMapping, score: bestScore };
}

const ANY_META_LABEL_REGEX =
  /^(?:القسم|الفصل|المستوى|المؤسسة|الأكاديمية|المديرية(?:\s+الإقليمية)?|الجماعة|السنة الدراسية|الشعبة|المسلك|المرجع|لائحة التلاميذ|classe|groupe|niveau|établissement|etablissement|école|ecole|année scolaire|annee scolaire|académie|academie|direction|commune)\s*[:：\-]?\s*$/i;

const MOROCCAN_CLASS_CODE_REGEX = /^\d[A-Z]{2,6}(?:-[A-Z0-9]{1,5}){1,2}$/i;

function isGenericSheetName(name: string): boolean {
  const clean = name.trim();
  return !clean || /^(sheet|feuil|feuille|ورقة|classeur)\s*\d*$/i.test(clean);
}

function expandWorksheetMergesForMeta(
  rawGrid: string[][],
  merges: XLSX.Range[] | undefined,
  maxRowExclusive: number
): string[][] {
  const copy = rawGrid.slice(0, maxRowExclusive).map((row) => [...row]);
  if (!merges || merges.length === 0) return copy;

  for (const merge of merges) {
    if (merge.s.r >= maxRowExclusive) continue;
    const sourceVal = (rawGrid[merge.s.r]?.[merge.s.c] ?? '').trim();
    if (!sourceVal) continue;
    const endR = Math.min(merge.e.r, maxRowExclusive - 1);
    for (let r = merge.s.r; r <= endR; r++) {
      const row = copy[r];
      if (!row) continue;
      for (let c = merge.s.c; c <= merge.e.c; c++) {
        if (!row[c] || !row[c].trim()) {
          row[c] = sourceVal;
        }
      }
    }
  }
  return copy;
}

function findAdjacentMetaValue(
  row: string[],
  rowIdx: number,
  labelCol: number,
  labelText: string,
  preferLeft: boolean,
  usedValueCells: Set<string>
): { value: string; col: number } | undefined {
  const cleanVal = (v: string) => v.replace(/^[:：\-]\s*/, '').trim();
  const normLabel = normalizeHeader(labelText);

  const scan = (step: -1 | 1): { value: string; col: number } | undefined => {
    for (let dist = 1; dist <= 12; dist++) {
      const c = labelCol + step * dist;
      if (c < 0 || c >= row.length) break;
      const raw = (row[c] ?? '').trim();
      if (!raw || raw === ':' || raw === '：' || raw === '-') continue;
      if (normalizeHeader(raw) === normLabel) continue;
      // Stop if we hit another metadata label or a cell already claimed as another field's value
      if (ANY_META_LABEL_REGEX.test(raw)) return undefined;
      if (usedValueCells.has(`${rowIdx},${c}`)) return undefined;
      return { value: cleanVal(raw), col: c };
    }
    return undefined;
  };

  return preferLeft ? scan(-1) ?? scan(1) : scan(1) ?? scan(-1);
}

function extractMetadata(
  expandedMetaRows: string[][],
  headerRowIndex: number,
  sheetName: string
): SheetMetadata {
  const meta: SheetMetadata = {};
  const usedValueCells = new Set<string>();
  const metaRows = expandedMetaRows.slice(0, headerRowIndex);

  const labelPatterns: Array<{
    key: keyof SheetMetadata;
    exact: RegExp;
    inline: RegExp;
  }> = [
    {
      key: 'className',
      exact: /^(?:القسم|الفصل|classe|groupe)\s*[:：\-]?\s*$/i,
      inline: /^(?:القسم|الفصل|classe|groupe)\s*[:：\-]\s*(.+)$/i,
    },
    {
      key: 'level',
      exact: /^(?:المستوى|niveau)\s*[:：\-]?\s*$/i,
      inline: /^(?:المستوى|niveau)\s*[:：\-]\s*(.+)$/i,
    },
    {
      key: 'schoolName',
      exact: /^(?:المؤسسة|الثانوية|المدرسة|établissement|etablissement|école|ecole)\s*[:：\-]?\s*$/i,
      inline: /^(?:المؤسسة|établissement|etablissement|école|ecole)\s*[:：\-]\s*(.+)$/i,
    },
    {
      key: 'schoolYear',
      exact: /^(?:السنة الدراسية|année scolaire|annee scolaire)\s*[:：\-]?\s*$/i,
      inline: /^(?:السنة الدراسية|année scolaire|annee scolaire)\s*[:：\-]\s*(.+)$/i,
    },
  ];

  for (let r = 0; r < metaRows.length; r++) {
    const row = metaRows[r];
    for (let c = 0; c < row.length; c++) {
      const cell = (row[c] ?? '').trim();
      if (!cell) continue;

      for (const { key, exact, inline } of labelPatterns) {
        if (meta[key]) continue;

        // Inline match: "القسم : 5APG-1"
        const inlineMatch = cell.match(inline);
        if (inlineMatch && inlineMatch[1]?.trim()) {
          meta[key] = inlineMatch[1].trim();
          continue;
        }

        // Adjacent cell match:
        // - If label ends with ":" (e.g. "القسم :") it was written LTR => scan right first
        // - Otherwise for Arabic labels (real MASSAR RTL exports) => scan left first
        if (exact.test(cell)) {
          const hasTrailingColon = /[:：]\s*$/.test(cell);
          const preferLeft = hasArabic(cell) && !hasTrailingColon;
          const found = findAdjacentMetaValue(row, r, c, cell, preferLeft, usedValueCells);
          if (found) {
            meta[key] = found.value;
            usedValueCells.add(`${r},${found.col}`);
          }
        }
      }
    }
  }

  // Fallback 1: detect Moroccan class code directly in metadata rows (e.g. 5APG-1, 3APIC-2, 2BAC-PC-1)
  if (!meta.className) {
    outer: for (const row of metaRows) {
      for (const cell of row) {
        const clean = (cell ?? '').trim();
        if (MOROCCAN_CLASS_CODE_REGEX.test(clean)) {
          meta.className = clean;
          break outer;
        }
      }
    }
  }

  // Fallback 2: use sheet name ONLY if it is informative (not Sheet1 / Sheet5 / Feuil1)
  if (!meta.className && !isGenericSheetName(sheetName)) {
    meta.className = sheetName.trim();
  }

  return meta;
}

function formatExcelCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const d = String(value.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(value).replace(/\s+/g, ' ').trim();
}

export async function parseMassarFile(file: File): Promise<ParsedSheet[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });

  const parsedSheets: ParsedSheet[] = [];

  for (const sheetName of workbook.SheetNames) {
    const worksheet = workbook.Sheets[sheetName];
    if (!worksheet) continue;

    // Keep blank rows so row indices match worksheet['!merges'] accurately
    const rawRowsWithBlanks = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
      header: 1,
      raw: false,
      defval: '',
      blankrows: true,
    });

    const formattedWithBlanks = rawRowsWithBlanks.map((r) =>
      Array.isArray(r) ? r.map(formatExcelCell) : []
    );

    const nonEmptyCount = formattedWithBlanks.filter((r) => r.some((c) => c.length > 0)).length;
    if (nonEmptyCount < 2) continue;

    const maxCols = Math.max(1, ...formattedWithBlanks.map((r) => r.length));
    const paddedGrid = formattedWithBlanks.map((r) => {
      const copy = [...r];
      while (copy.length < maxCols) copy.push('');
      return copy;
    });

    // Detect table header row on the padded grid (indices match !merges!)
    const { headerRowIndex: rawHeaderIdx, mapping } = detectHeaderRowAndMapping(paddedGrid);

    // Expand merged cells ONLY inside metadata rows (fixes RTL + vertical merge offsets like T10:X11 / Z11:AB12)
    const expandedMetaRows = expandWorksheetMergesForMeta(
      paddedGrid,
      worksheet['!merges'],
      rawHeaderIdx
    );
    const metadata = extractMetadata(expandedMetaRows, rawHeaderIdx, sheetName);

    // Filter out completely blank rows for clean display while keeping exact header mapping
    const normalizedRows: string[][] = [];
    let mappedHeaderIdx = 0;
    for (let r = 0; r < paddedGrid.length; r++) {
      const row = paddedGrid[r];
      if (!row.some((c) => c.length > 0)) continue;
      if (r === rawHeaderIdx) {
        mappedHeaderIdx = normalizedRows.length;
      }
      normalizedRows.push(row);
    }

    const headers = normalizedRows[mappedHeaderIdx] ?? [];
    const dataRows = normalizedRows.slice(mappedHeaderIdx + 1).filter((row) =>
      row.some((c) => c.trim().length > 0)
    );

    parsedSheets.push({
      sheetName,
      rows: normalizedRows,
      headerRowIndex: mappedHeaderIdx,
      headers,
      metadata,
      autoMapping: mapping,
      estimatedStudentCount: dataRows.length,
      selected: true,
    });
  }

  return parsedSheets;
}

export function buildStudentsFromSheet(
  sheet: ParsedSheet,
  mapping: ColumnMapping,
  headerRowIndex: number,
  fallbackClassName: string
): Student[] {
  const dataRows = sheet.rows.slice(headerRowIndex + 1);
  const students: Student[] = [];
  const now = new Date().toISOString();

  const getCol = (row: string[], field: MappingField): string => {
    const idx = mapping[field];
    if (idx === undefined || idx < 0) return '';
    return (row[idx] ?? '').trim();
  };

  for (let i = 0; i < dataRows.length; i++) {
    const row = dataRows[i];
    if (!row || row.every((c) => !c.trim())) continue;

    const codeMassar = getCol(row, 'codeMassar').toUpperCase();

    // Merge Arabic first name (الإسم) + last name (النسب) => "إسماعيل السباعي"
    let fullNameAr = getCol(row, 'fullNameAr');
    const lastAr = getCol(row, 'lastNameAr');
    const firstAr = getCol(row, 'firstNameAr');
    if (!fullNameAr && (firstAr || lastAr)) {
      fullNameAr = [firstAr, lastAr].filter(Boolean).join(' ').trim();
    }

    // Merge French first name (Prénom) + last name (Nom)
    let fullNameFr = getCol(row, 'fullNameFr');
    const lastFr = getCol(row, 'lastNameFr');
    const firstFr = getCol(row, 'firstNameFr');
    if (!fullNameFr && (firstFr || lastFr)) {
      fullNameFr = [firstFr, lastFr].filter(Boolean).join(' ').trim();
    }

    // Smart cross-assignment if a single column contains Arabic or French
    if (!fullNameAr && fullNameFr && hasArabic(fullNameFr)) {
      fullNameAr = fullNameFr;
      fullNameFr = '';
    }
    if (!fullNameFr && fullNameAr && !hasArabic(fullNameAr)) {
      fullNameFr = fullNameAr;
      fullNameAr = '';
    }

    // Skip footer/summary rows that have neither codeMassar nor any name
    const hasName = Boolean(fullNameAr || fullNameFr);
    if (!hasName && !codeMassar) continue;
    // Skip repeated header rows inside tables
    const checkNorm = normalizeHeader(fullNameFr || fullNameAr || codeMassar);
    if (
      checkNorm === 'nom' ||
      checkNorm === 'code massar' ||
      checkNorm === 'الاسم الكامل' ||
      checkNorm === 'الرقم الوطني' ||
      checkNorm === 'النسب' ||
      checkNorm === 'الاسم' ||
      checkNorm === 'الرمز'
    ) {
      continue;
    }

    const rawPhone1 = getCol(row, 'phone');
    const rawPhone2 = getCol(row, 'phone2');
    const combinedRaw = [rawPhone1, rawPhone2].filter(Boolean).join(' / ');
    const phoneInfo = parseMoroccanPhone(combinedRaw);

    const className =
      getCol(row, 'className') ||
      fallbackClassName.trim() ||
      sheet.metadata.className ||
      sheet.sheetName ||
      'Sans classe';

    const level = getCol(row, 'level') || sheet.metadata.level || '';
    const guardianName = getCol(row, 'guardianName');
    const gender = getCol(row, 'gender');
    const birthDate = getCol(row, 'birthDate');

    const safeId = codeMassar
      ? `massar_${codeMassar.replace(/[^a-zA-Z0-9]/g, '')}`
      : `row_${sheet.sheetName}_${i}_${(fullNameAr || fullNameFr).slice(0, 12).replace(/\s+/g, '_')}`;

    students.push({
      id: safeId,
      codeMassar: codeMassar || `ELV-${String(i + 1).padStart(3, '0')}`,
      fullNameFr,
      fullNameAr,
      className,
      level: level || undefined,
      gender: gender || undefined,
      birthDate: birthDate || undefined,
      guardianName: guardianName || undefined,
      phoneRaw: phoneInfo.raw,
      phoneNormalized: phoneInfo.normalized,
      phoneSecondary: phoneInfo.secondary,
      phoneStatus: phoneInfo.status,
      updatedAt: now,
    });
  }

  return students;
}

export function mergeStudents(existing: Student[], incoming: Student[]): {
  merged: Student[];
  added: number;
  updated: number;
} {
  const byKey = new Map<string, Student>();
  for (const s of existing) {
    const key = s.codeMassar ? s.codeMassar.toUpperCase() : s.id;
    byKey.set(key, s);
  }

  let added = 0;
  let updated = 0;

  for (const inc of incoming) {
    const key = inc.codeMassar ? inc.codeMassar.toUpperCase() : inc.id;
    const prev = byKey.get(key);
    if (prev) {
      // Preserve manually entered valid phone if incoming Excel row is missing one
      const keepPrevPhone = prev.phoneStatus === 'valid' && inc.phoneStatus === 'missing';
      byKey.set(key, {
        ...prev,
        ...inc,
        id: prev.id,
        fullNameAr: inc.fullNameAr || prev.fullNameAr,
        fullNameFr: inc.fullNameFr || prev.fullNameFr,
        guardianName: inc.guardianName || prev.guardianName,
        phoneRaw: keepPrevPhone ? prev.phoneRaw : inc.phoneRaw,
        phoneNormalized: keepPrevPhone ? prev.phoneNormalized : inc.phoneNormalized,
        phoneSecondary: keepPrevPhone ? prev.phoneSecondary : inc.phoneSecondary,
        phoneStatus: keepPrevPhone ? prev.phoneStatus : inc.phoneStatus,
      });
      updated++;
    } else {
      byKey.set(key, inc);
      added++;
    }
  }

  return { merged: Array.from(byKey.values()), added, updated };
}

export function downloadSampleMassarExcel(): void {
  const wb = XLSX.utils.book_new();

  const sheet1 = [
    ['المملكة المغربية - وزارة التربية الوطنية والتعليم الأولي والرياضة'],
    ['المؤسسة :', 'الثانوية الإعدادية الأمل', '', 'السنة الدراسية :', '2026/2027'],
    ['المستوى :', 'الأولى إعدادي', '', 'القسم :', '1APIC-1'],
    [],
    ['رمز مسار', 'الاسم الكامل', 'Nom et Prénom', 'تاريخ الازدياد', 'ولي الأمر', 'هاتف ولي الأمر'],
    ['R145230101', 'أمين بنعلي', 'Amine Benali', '2014-03-12', 'حسن بنعلي', '0661234567'],
    ['R145230102', 'سلمى الإدريسي', 'Salma El Idrissi', '2014-07-24', 'خديجة العمراني', '06 72 88 99 10'],
    ['R145230103', 'يوسف التازي', 'Youssef Tazi', '2014-01-05', 'محمد التازي', '+212655443322'],
    ['R145230104', 'هبة الزهراوي', 'Hiba Zahraoui', '2014-11-18', 'فاطمة الزهراوي', '0700112233'],
    ['R145230105', 'آدم المرابط', 'Adam El Mrabet', '2014-05-30', 'عمر المرابط', '0537112233'],
    ['R145230106', 'ملاك الشرايبي', 'Malak Chraibi', '2014-09-09', 'نادية الشرايبي', ''],
  ];

  const sheet2 = [
    ['المملكة المغربية - وزارة التربية الوطنية والتعليم الأولي والرياضة'],
    ['المؤسسة :', 'الثانوية الإعدادية الأمل', '', 'السنة الدراسية :', '2026/2027'],
    ['المستوى :', 'الثالثة إعدادي', '', 'القسم :', '3APIC-2'],
    [],
    ['Code Massar', 'الاسم الكامل', 'Nom Complet', 'Tuteur', 'Tél / GSM'],
    ['R125110201', 'ياسين البقالي', 'Yassine El Bakkali', 'عبد الرحيم البقالي', '0612345678 / 0698765432'],
    ['R125110202', 'إيمان القاسمي', 'Imane El Kasmi', 'سميرة القاسمي', '0641223344'],
    ['R125110203', 'حمزة المنصوري', 'Hamza Mansouri', 'كريم المنصوري', '0777889900'],
    ['R125110204', 'كنزة الفاسي', 'Kenza El Fassi', 'رشيد الفاسي', '619887766'],
    ['R125110205', 'ريان الصقلي', 'Rayane Skalli', 'منى الصقلي', '0623456789'],
  ];

  const ws1 = XLSX.utils.aoa_to_sheet(sheet1);
  ws1['!cols'] = [
    { wch: 15 },
    { wch: 20 },
    { wch: 20 },
    { wch: 14 },
    { wch: 20 },
    { wch: 20 },
  ];
  XLSX.utils.book_append_sheet(wb, ws1, '1APIC-1');

  const ws2 = XLSX.utils.aoa_to_sheet(sheet2);
  ws2['!cols'] = [
    { wch: 15 },
    { wch: 20 },
    { wch: 20 },
    { wch: 20 },
    { wch: 26 },
  ];
  XLSX.utils.book_append_sheet(wb, ws2, '3APIC-2');

  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  void exportBinaryFile(
    'Exemple_MASSAR_Tawassol.xlsx',
    new Uint8Array(out),
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'Exemple_MASSAR_Tawassol.xlsx'
  );
}
