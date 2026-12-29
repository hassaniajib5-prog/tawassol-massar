import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Info,
  Layers,
  Sparkles,
  Upload,
} from 'lucide-react';
import type {
  AppSettings,
  ColumnMapping,
  MappingField,
  ParsedSheet,
  Student,
} from '../types';
import { getT } from '../utils/i18n';
import {
  buildStudentsFromSheet,
  downloadSampleMassarExcel,
  parseMassarFile,
} from '../utils/massarParser';
import { formatPhoneDisplay } from '../utils/phone';

interface ImportMassarViewProps {
  settings: AppSettings;
  existingCount: number;
  onImportStudents: (
    incoming: Student[],
    mode: 'merge' | 'replace',
    fileName: string,
    detectedSchool?: string
  ) => void;
  onLoadDemo: () => void;
  onToast: (text: string, type?: 'success' | 'error' | 'info') => void;
}

const MAPPING_FIELDS: Array<{ key: MappingField; labelFr: string; labelAr: string }> = [
  { key: 'codeMassar', labelFr: 'Code Massar / CNE', labelAr: 'رمز مسار / الرمز' },
  { key: 'fullNameAr', labelFr: 'Nom complet (AR)', labelAr: 'الاسم الكامل (عربي)' },
  { key: 'fullNameFr', labelFr: 'Nom complet (FR)', labelAr: 'الاسم الكامل (فرنسي)' },
  { key: 'firstNameAr', labelFr: 'Prénom (AR) — fusionné', labelAr: 'الإسم الشخصي (عربي)' },
  { key: 'lastNameAr', labelFr: 'Nom (AR) — fusionné', labelAr: 'النسب (عربي)' },
  { key: 'firstNameFr', labelFr: 'Prénom (FR) — fusionné', labelAr: 'الاسم الشخصي (فرنسي)' },
  { key: 'lastNameFr', labelFr: 'Nom (FR) — fusionné', labelAr: 'النسب (فرنسي)' },
  { key: 'phone', labelFr: 'Téléphone parent (GSM)', labelAr: 'هاتف ولي الأمر (اختياري الآن)' },
  { key: 'phone2', labelFr: 'Téléphone 2 (optionnel)', labelAr: 'هاتف ثانٍ (اختياري)' },
  { key: 'className', labelFr: 'Classe (colonne)', labelAr: 'القسم (عمود بالجدول)' },
  { key: 'level', labelFr: 'Niveau', labelAr: 'المستوى' },
  { key: 'guardianName', labelFr: 'Nom du parent / tuteur', labelAr: 'اسم ولي الأمر' },
];

export function ImportMassarView({
  settings,
  existingCount,
  onImportStudents,
  onLoadDemo,
  onToast,
}: ImportMassarViewProps) {
  const uiLang = settings.uiLang;
  const t = getT(uiLang);
  const inputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState('');
  const [sheets, setSheets] = useState<ParsedSheet[]>([]);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [mappingsBySheet, setMappingsBySheet] = useState<Record<number, ColumnMapping>>({});
  const [headerRowsBySheet, setHeaderRowsBySheet] = useState<Record<number, number>>({});
  const [fallbackClassBySheet, setFallbackClassBySheet] = useState<Record<number, string>>({});
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');

  const processFile = async (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!['xlsx', 'xls', 'csv'].includes(ext)) {
      onToast(
        uiLang === 'fr'
          ? 'Format non supporté. Utilisez .xlsx, .xls ou .csv.'
          : 'صيغة غير مدعومة. المرجو استخدام .xlsx أو .xls أو .csv.',
        'error'
      );
      return;
    }

    setLoading(true);
    try {
      const parsed = await parseMassarFile(file);
      if (parsed.length === 0) {
        onToast(
          uiLang === 'fr'
            ? 'Aucune feuille contenant des élèves n’a été trouvée.'
            : 'لم يتم العثور على أي ورقة تحتوي على بيانات تلاميذ.',
          'error'
        );
        return;
      }

      const initMaps: Record<number, ColumnMapping> = {};
      const initHeaders: Record<number, number> = {};
      const initFallback: Record<number, string> = {};
      parsed.forEach((s, idx) => {
        initMaps[idx] = { ...s.autoMapping };
        initHeaders[idx] = s.headerRowIndex;
        initFallback[idx] = s.metadata.className || s.sheetName;
      });

      setFileName(file.name);
      setSheets(parsed);
      setActiveSheetIdx(0);
      setMappingsBySheet(initMaps);
      setHeaderRowsBySheet(initHeaders);
      setFallbackClassBySheet(initFallback);

      onToast(
        uiLang === 'fr'
          ? `${parsed.length} feuille(s) analysée(s) avec succès`
          : `تم تحليل ${parsed.length} ورقة بنجاح`,
        'success'
      );
    } catch (err) {
      console.error(err);
      onToast(
        uiLang === 'fr'
          ? 'Impossible de lire ce fichier Excel.'
          : 'تعذرت قراءة هذا الملف.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  const activeSheet = sheets[activeSheetIdx];
  const activeMapping = useMemo(
    () => mappingsBySheet[activeSheetIdx] ?? {},
    [mappingsBySheet, activeSheetIdx]
  );
  const activeHeaderIdx = headerRowsBySheet[activeSheetIdx] ?? 0;
  const activeHeaders = activeSheet?.rows[activeHeaderIdx] ?? [];
  const isMergingArName =
    activeMapping.firstNameAr !== undefined && activeMapping.lastNameAr !== undefined && activeMapping.fullNameAr === undefined;
  const isMergingFrName =
    activeMapping.firstNameFr !== undefined && activeMapping.lastNameFr !== undefined && activeMapping.fullNameFr === undefined;
  const hasAnyMeta = Boolean(
    activeSheet?.metadata.className ||
      activeSheet?.metadata.level ||
      activeSheet?.metadata.schoolName ||
      activeSheet?.metadata.schoolYear
  );

  const previewStudents = useMemo(() => {
    if (!activeSheet) return [];
    return buildStudentsFromSheet(
      activeSheet,
      activeMapping,
      activeHeaderIdx,
      fallbackClassBySheet[activeSheetIdx] || activeSheet.sheetName
    );
  }, [activeSheet, activeMapping, activeHeaderIdx, fallbackClassBySheet, activeSheetIdx]);

  const totalSelectedStudents = useMemo(() => {
    return sheets.reduce((sum, sheet, idx) => {
      if (!sheet.selected) return sum;
      const list = buildStudentsFromSheet(
        sheet,
        mappingsBySheet[idx] ?? {},
        headerRowsBySheet[idx] ?? 0,
        fallbackClassBySheet[idx] || sheet.sheetName
      );
      return sum + list.length;
    }, 0);
  }, [sheets, mappingsBySheet, headerRowsBySheet, fallbackClassBySheet]);

  const handleConfirmImport = () => {
    const allStudents: Student[] = [];
    let detectedSchool: string | undefined;

    sheets.forEach((sheet, idx) => {
      if (!sheet.selected) return;
      if (!detectedSchool && sheet.metadata.schoolName) {
        detectedSchool = sheet.metadata.schoolName;
      }
      const list = buildStudentsFromSheet(
        sheet,
        mappingsBySheet[idx] ?? {},
        headerRowsBySheet[idx] ?? 0,
        fallbackClassBySheet[idx] || sheet.sheetName
      );
      allStudents.push(...list);
    });

    if (allStudents.length === 0) {
      onToast(
        uiLang === 'fr'
          ? 'Aucun élève valide détecté. Vérifiez la correspondance des colonnes.'
          : 'لم يتم اكتشاف أي تلميذ صالح. تحقق من مطابقة الأعمدة.',
        'error'
      );
      return;
    }

    onImportStudents(allStudents, importMode, fileName, detectedSchool);
    setSheets([]);
    setFileName('');
  };

  return (
    <div className="space-y-5 pb-24 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{t.importTitle}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{t.importSubtitle}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={downloadSampleMassarExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-xs transition-colors"
          >
            <Download className="w-4 h-4 text-teal-600" />
            {t.downloadSample}
          </button>
          <button
            type="button"
            onClick={onLoadDemo}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-semibold transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            {t.loadDemo}
          </button>
        </div>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f) processFile(f);
        }}
        onClick={() => inputRef.current?.click()}
        className={`cursor-pointer rounded-3xl border-2 border-dashed p-8 sm:p-10 text-center transition-all ${
          isDragging
            ? 'border-teal-500 bg-teal-50/70'
            : 'border-slate-300 bg-white hover:border-teal-400 hover:bg-slate-50/70'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) processFile(f);
            e.target.value = '';
          }}
        />
        <div className="w-14 h-14 mx-auto rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center mb-3">
          <Upload className={`w-7 h-7 ${loading ? 'animate-bounce' : ''}`} />
        </div>
        <p className="font-bold text-slate-800 text-sm sm:text-base">{t.dropzoneText}</p>
        <p className="text-xs text-slate-500 mt-1">{t.dropzoneHint}</p>
        {fileName && (
          <div className="mt-3 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-100 text-teal-800 text-xs font-semibold">
            <FileSpreadsheet className="w-3.5 h-3.5" />
            {fileName}
          </div>
        )}
      </div>

      {/* Tip Box */}
      {sheets.length === 0 && (
        <div className="rounded-2xl bg-sky-50/80 border border-sky-200/80 p-4 flex items-start gap-3">
          <Info className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-sky-900 space-y-1">
            <p className="font-bold">{t.howToTitle}</p>
            <p className="text-sky-800/90 leading-relaxed">{t.howToDesc}</p>
          </div>
        </div>
      )}

      {/* Analysis & Mapping Wizard */}
      {sheets.length > 0 && activeSheet && (
        <div className="space-y-4">
          {/* Detected Sheets Selector */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Layers className="w-4 h-4 text-teal-600" />
              <span>{t.detectedSheets} ({sheets.length})</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {sheets.map((sheet, idx) => {
                const isActive = idx === activeSheetIdx;
                return (
                  <div
                    key={sheet.sheetName}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
                      isActive
                        ? 'border-teal-500 bg-teal-50 text-teal-900 shadow-xs'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={sheet.selected}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setSheets((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, selected: checked } : s))
                        );
                      }}
                      className="rounded accent-teal-700"
                    />
                    <button
                      type="button"
                      onClick={() => setActiveSheetIdx(idx)}
                      className="flex items-center gap-1.5"
                    >
                      <span>{sheet.sheetName}</span>
                      <span className="px-1.5 py-0.5 rounded bg-white text-slate-600 border border-slate-200 text-[10px]">
                        ~{sheet.estimatedStudentCount}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Column Mapping */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <h2 className="font-bold text-slate-900 text-sm sm:text-base">
                {t.columnMapping} — <span className="text-teal-700">{activeSheet.sheetName}</span>
              </h2>
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <label className="flex items-center gap-2 text-slate-600 font-medium">
                  <span>{t.headerRow} :</span>
                  <select
                    value={activeHeaderIdx}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setHeaderRowsBySheet((prev) => ({ ...prev, [activeSheetIdx]: val }));
                    }}
                    className="px-2 py-1 rounded-lg border border-slate-300 bg-white font-semibold"
                  >
                    {activeSheet.rows.slice(0, Math.min(20, activeSheet.rows.length)).map((row, rIdx) => (
                      <option key={rIdx} value={rIdx}>
                        #{rIdx + 1} — {row.filter(Boolean).slice(0, 3).join(' | ').slice(0, 36)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex items-center gap-2 text-slate-600 font-medium">
                  <span>{t.fallbackClass} :</span>
                  <input
                    type="text"
                    value={fallbackClassBySheet[activeSheetIdx] ?? ''}
                    onChange={(e) =>
                      setFallbackClassBySheet((prev) => ({
                        ...prev,
                        [activeSheetIdx]: e.target.value,
                      }))
                    }
                    className="w-28 px-2 py-1 rounded-lg border border-slate-300 bg-white font-semibold"
                  />
                </label>
              </div>
            </div>

            {/* Detected Header Metadata Strip */}
            {(hasAnyMeta || isMergingArName || isMergingFrName) && (
              <div className="flex flex-wrap gap-2">
                {activeSheet.metadata.className && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-teal-50 text-teal-800 border border-teal-200 text-xs font-semibold">
                    <span>{uiLang === 'ar' ? 'القسم المكتشف:' : 'Classe détectée :'}</span>
                    <span dir="ltr">{activeSheet.metadata.className}</span>
                  </span>
                )}
                {activeSheet.metadata.level && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 text-xs font-medium">
                    <span>{uiLang === 'ar' ? 'المستوى:' : 'Niveau :'}</span>
                    <span>{activeSheet.metadata.level}</span>
                  </span>
                )}
                {activeSheet.metadata.schoolName && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 text-xs font-medium">
                    <span>{uiLang === 'ar' ? 'المؤسسة:' : 'École :'}</span>
                    <span>{activeSheet.metadata.schoolName}</span>
                  </span>
                )}
                {activeSheet.metadata.schoolYear && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 text-xs font-medium">
                    <span dir="ltr">{activeSheet.metadata.schoolYear}</span>
                  </span>
                )}
                {(isMergingArName || isMergingFrName) && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {uiLang === 'ar'
                      ? 'تم تفعيل دمج الإسم + النسب تلقائيًا'
                      : 'Fusion automatique Prénom + Nom activée'}
                  </span>
                )}
              </div>
            )}

            {activeMapping.phone === undefined && (
              <div className="rounded-xl bg-sky-50 border border-sky-200/80 px-3.5 py-2.5 flex items-start gap-2 text-xs text-sky-900">
                <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <span>
                  {uiLang === 'ar'
                    ? 'لم يُعثر على عمود رقم الهاتف في هذا الملف (مثل لائحة التلاميذ). يمكنك استيراد اللائحة الآن وإضافة أو تعديل أرقام أولياء الأمور لاحقًا من صفحة التتبع.'
                    : 'Aucune colonne téléphone détectée dans ce fichier. Vous pouvez importer la liste maintenant et ajouter ou importer les numéros des parents plus tard.'}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {MAPPING_FIELDS.map((field) => {
                const selectedCol = activeMapping[field.key];
                return (
                  <label key={field.key} className="space-y-1">
                    <span className="flex items-center gap-1 text-xs font-semibold text-slate-700">
                      {uiLang === 'ar' ? field.labelAr : field.labelFr}
                    </span>
                    <select
                      value={selectedCol === undefined ? '' : String(selectedCol)}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setMappingsBySheet((prev) => {
                          const next = { ...(prev[activeSheetIdx] ?? {}) };
                          if (raw === '') delete next[field.key];
                          else next[field.key] = Number(raw);
                          return { ...prev, [activeSheetIdx]: next };
                        });
                      }}
                      className={`w-full px-3 py-2 rounded-xl border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-teal-500/30 ${
                        selectedCol !== undefined
                          ? 'border-teal-300 bg-teal-50/40 text-slate-900'
                          : 'border-slate-200 bg-slate-50 text-slate-500'
                      }`}
                    >
                      <option value="">
                        {uiLang === 'fr' ? '— Ignorer —' : '— تجاهل —'}
                      </option>
                      {activeHeaders.map((header, colIdx) => {
                        if (!header && colIdx !== selectedCol) return null;
                        return (
                          <option key={colIdx} value={colIdx}>
                            {header || `Col ${colIdx + 1}`}
                          </option>
                        );
                      })}
                    </select>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Preview Table */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <h3 className="text-sm font-bold text-slate-900">
                {t.previewRows} ({previewStudents.length})
              </h3>
              <div className="flex items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {previewStudents.filter((s) => s.phoneStatus === 'valid').length} OK
                </span>
                <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {previewStudents.filter((s) => s.phoneStatus !== 'valid').length}{' '}
                  {uiLang === 'fr' ? 'à vérifier' : 'للمراجعة'}
                </span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wide border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5 text-start font-semibold">Massar</th>
                    <th className="px-4 py-2.5 text-start font-semibold">
                      {uiLang === 'ar' ? 'الاسم الكامل' : 'Élève'}
                    </th>
                    <th className="px-4 py-2.5 text-start font-semibold">
                      {uiLang === 'ar' ? 'القسم' : 'Classe'}
                    </th>
                    <th className="px-4 py-2.5 text-start font-semibold">
                      {uiLang === 'ar' ? 'الهاتف' : 'Téléphone WhatsApp'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {previewStudents.slice(0, 6).map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-2.5 font-mono text-slate-600">{s.codeMassar}</td>
                      <td className="px-4 py-2.5">
                        <div className="font-semibold text-slate-900">
                          {s.fullNameAr || s.fullNameFr}
                        </div>
                        {s.fullNameAr && s.fullNameFr && (
                          <div className="text-[11px] text-slate-500">{s.fullNameFr}</div>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700 font-medium">{s.className}</td>
                      <td className="px-4 py-2.5">
                        {s.phoneStatus === 'valid' ? (
                          <span className="font-mono font-semibold text-emerald-700" dir="ltr">
                            {formatPhoneDisplay(s.phoneNormalized)}
                          </span>
                        ) : (
                          <span className="text-amber-700 font-medium">
                            {s.phoneRaw || t.phoneMissing}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Import Mode & Confirm */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900">{t.importMode}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setImportMode('merge')}
                className={`text-start p-3.5 rounded-xl border transition-all ${
                  importMode === 'merge'
                    ? 'border-teal-500 bg-teal-50/70 ring-1 ring-teal-200'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between font-bold text-sm text-slate-900">
                  <span>{t.modeMerge}</span>
                  {importMode === 'merge' && <Check className="w-4 h-4 text-teal-700" />}
                </div>
                <p className="text-xs text-slate-500 mt-1">{t.modeMergeDesc}</p>
              </button>

              <button
                type="button"
                onClick={() => setImportMode('replace')}
                disabled={existingCount === 0}
                className={`text-start p-3.5 rounded-xl border transition-all disabled:opacity-50 ${
                  importMode === 'replace'
                    ? 'border-amber-500 bg-amber-50/70 ring-1 ring-amber-200'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between font-bold text-sm text-slate-900">
                  <span>{t.modeReplace}</span>
                  {importMode === 'replace' && <Check className="w-4 h-4 text-amber-700" />}
                </div>
                <p className="text-xs text-slate-500 mt-1">{t.modeReplaceDesc}</p>
              </button>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSheets([]);
                  setFileName('');
                }}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                disabled={totalSelectedStudents === 0}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white font-bold text-sm shadow-sm shadow-teal-700/20 transition-all"
              >
                <FileSpreadsheet className="w-4 h-4" />
                {t.confirmImport} ({totalSelectedStudents})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
