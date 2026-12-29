import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  Edit3,
  FileSpreadsheet,
  MessageCircle,
  Phone,
  PhoneOff,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  ActionType,
  AppSettings,
  DraftSelection,
  MessageLog,
  Student,
} from '../types';
import { getT } from '../utils/i18n';
import { formatPhoneDisplay, parseMoroccanPhone } from '../utils/phone';
import { ACTION_COLOR_STYLES } from '../utils/templates';
import { ActionIcon } from './ActionIcon';

interface DashboardViewProps {
  students: Student[];
  actions: ActionType[];
  drafts: Record<string, DraftSelection>;
  logs: MessageLog[];
  settings: AppSettings;
  activeDate: string;
  onDateChange: (date: string) => void;
  onToggleAction: (studentId: string, actionId: string) => void;
  onUpdateNote: (studentId: string, note: string) => void;
  onClearAllDrafts: () => void;
  onUpdatePhone: (studentId: string, rawPhone: string) => void;
  onDeleteStudent: (studentId: string) => void;
  onDeleteClass: (className: string) => void;
  onOpenSingleSend: (student: Student) => void;
  onOpenQueueSend: (studentsToSend: Student[]) => void;
  onGoToImport: () => void;
  onLoadDemo: () => void;
  onToast: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export function DashboardView({
  students,
  actions,
  drafts,
  logs,
  settings,
  activeDate,
  onDateChange,
  onToggleAction,
  onUpdateNote,
  onClearAllDrafts,
  onUpdatePhone,
  onDeleteStudent,
  onDeleteClass,
  onOpenSingleSend,
  onOpenQueueSend,
  onGoToImport,
  onLoadDemo,
  onToast,
}: DashboardViewProps) {
  const uiLang = settings.uiLang;
  const t = getT(uiLang);

  const canCheck = true;
  const canSend = true;
  const canViewFullPhone = true;
  const canEditPhone = true;
  const canDelete = true;
  const canImport = true;

  const [search, setSearch] = useState('');
  const [selectedClass, setSelectedClass] = useState<string>('ALL');
  const [phoneFilter, setPhoneFilter] = useState<'ALL' | 'valid' | 'missing' | 'issue'>('ALL');
  const [actionFilter, setActionFilter] = useState<'ALL' | 'checked' | 'unsent'>('ALL');
  const [editingPhoneId, setEditingPhoneId] = useState<string | null>(null);
  const [editingPhoneValue, setEditingPhoneValue] = useState('');

  const enabledActions = useMemo(() => actions.filter((a) => a.enabled), [actions]);

  const classes = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.className) set.add(s.className);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'fr'));
  }, [students]);

  // KPI calculations
  const stats = useMemo(() => {
    const validPhones = students.filter((s) => s.phoneStatus === 'valid').length;
    const checkedStudents = students.filter(
      (s) => (drafts[s.id]?.actionIds.length ?? 0) > 0
    );
    const todayPrefix = new Date().toISOString().slice(0, 10);
    const sentToday = logs.filter((l) => l.sentAt.startsWith(todayPrefix)).length;
    return {
      total: students.length,
      validPhones,
      checkedCount: checkedStudents.length,
      sentToday,
      checkedStudents,
    };
  }, [students, drafts, logs]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (selectedClass !== 'ALL' && s.className !== selectedClass) return false;

      if (phoneFilter === 'valid' && s.phoneStatus !== 'valid') return false;
      if (phoneFilter === 'missing' && s.phoneStatus !== 'missing') return false;
      if (phoneFilter === 'issue' && s.phoneStatus === 'valid') return false;

      const draft = drafts[s.id];
      const hasActions = (draft?.actionIds.length ?? 0) > 0;
      const isSent = Boolean(draft?.sentAt);
      if (actionFilter === 'checked' && !hasActions) return false;
      if (actionFilter === 'unsent' && (!hasActions || isSent)) return false;

      if (q) {
        const hay = [
          s.fullNameAr,
          s.fullNameFr,
          s.codeMassar,
          s.className,
          s.guardianName ?? '',
          s.phoneRaw,
          s.phoneNormalized,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [students, selectedClass, phoneFilter, actionFilter, search, drafts]);

  const startEditPhone = (student: Student) => {
    setEditingPhoneId(student.id);
    setEditingPhoneValue(
      student.phoneNormalized ? formatPhoneDisplay(student.phoneNormalized) : student.phoneRaw
    );
  };

  const commitEditPhone = (studentId: string) => {
    const parsed = parseMoroccanPhone(editingPhoneValue);
    onUpdatePhone(studentId, editingPhoneValue);
    setEditingPhoneId(null);
    if (parsed.status === 'valid') {
      onToast(
        uiLang === 'fr'
          ? `Numéro mis à jour : ${formatPhoneDisplay(parsed.normalized)}`
          : `تم تحديث الرقم: ${formatPhoneDisplay(parsed.normalized)}`,
        'success'
      );
    } else if (parsed.status === 'missing') {
      onToast(uiLang === 'fr' ? 'Numéro effacé' : 'تم مسح الرقم', 'info');
    } else {
      onToast(
        uiLang === 'fr'
          ? 'Numéro enregistré mais non valide pour WhatsApp'
          : 'تم حفظ الرقم لكنه غير صالح لواتساب',
        'error'
      );
    }
  };

  // Empty state
  if (students.length === 0) {
    return (
      <div className="max-w-3xl mx-auto pt-6 pb-24 sm:py-16">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-8 sm:p-12 text-center space-y-6">
          <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br from-teal-50 to-emerald-100 border border-teal-100 flex items-center justify-center text-teal-700 shadow-xs">
            <FileSpreadsheet className="w-10 h-10" />
          </div>
          <div className="space-y-2 max-w-lg mx-auto">
            <h1 className="text-2xl font-bold text-slate-900">{t.noStudentsTitle}</h1>
            <p className="text-slate-500 text-sm sm:text-base leading-relaxed">
              {t.noStudentsDesc}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            {canImport && (
              <button
                type="button"
                onClick={onGoToImport}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm shadow-sm shadow-teal-700/20 transition-all"
              >
                <FileSpreadsheet className="w-4 h-4" />
                {t.importNow}
              </button>
            )}
            {canImport && (
              <button
                type="button"
                onClick={onLoadDemo}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm transition-colors"
              >
                <Sparkles className="w-4 h-4 text-amber-600" />
                {t.loadDemo}
              </button>
            )}
          </div>
          <p className="text-xs text-slate-400 pt-2 max-w-md mx-auto">{t.privacyNote}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-28">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1.5">
            <span>{t.kpiStudents}</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{stats.total}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {classes.length} {uiLang === 'fr' ? 'classes' : 'أقسام'}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1.5">
            <span>{t.kpiValidPhones}</span>
            <Phone className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-700">{stats.validPhones}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {Math.round((stats.validPhones / Math.max(1, stats.total)) * 100)}%
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1.5">
            <span>{t.kpiChecked}</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-amber-700">{stats.checkedCount}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {uiLang === 'fr' ? 'prêts à envoyer' : 'جاهزون للإرسال'}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1.5">
            <span>{t.kpiSentToday}</span>
            <MessageCircle className="w-4 h-4 text-green-600" />
          </div>
          <div className="text-2xl font-bold text-green-700">{stats.sentToday}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {uiLang === 'fr' ? 'via WhatsApp' : 'عبر واتساب'}
          </div>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 sm:p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          {/* Search */}
          <div className="relative md:col-span-5">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full ps-10 pe-8 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition-all"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute top-1/2 -translate-y-1/2 end-2.5 p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Class selector */}
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="md:col-span-2 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm font-medium text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
          >
            <option value="ALL">{t.allClasses}</option>
            {classes.map((cls) => (
              <option key={cls} value={cls}>
                {cls}
              </option>
            ))}
          </select>

          {/* Phone filter */}
          <select
            value={phoneFilter}
            onChange={(e) => setPhoneFilter(e.target.value as typeof phoneFilter)}
            className="md:col-span-2 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm font-medium text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
          >
            <option value="ALL">{t.allPhones}</option>
            <option value="valid">{t.phoneValid}</option>
            <option value="missing">{t.phoneMissing}</option>
            <option value="issue">{t.phoneInvalid}</option>
          </select>

          {/* Date picker */}
          <div className="relative md:col-span-3 flex items-center gap-2">
            <div className="relative flex-1">
              <Calendar className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="date"
                value={activeDate}
                onChange={(e) => onDateChange(e.target.value)}
                title={t.dateLabel}
                className="w-full ps-9 pe-2.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm font-medium text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
              />
            </div>
          </div>
        </div>

        {/* Sub-filters + Reset checks */}
        <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-slate-100">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'ALL', label: `${t.filterAllActions} (${students.length})` },
                { id: 'checked', label: `${t.filterCheckedOnly} (${stats.checkedCount})` },
                {
                  id: 'unsent',
                  label: `${t.filterNotSent} (${
                    stats.checkedStudents.filter((s) => !drafts[s.id]?.sentAt).length
                  })`,
                },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setActionFilter(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  actionFilter === opt.id
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {canDelete && selectedClass !== 'ALL' && (
              <button
                type="button"
                onClick={() => {
                  const count = students.filter((s) => s.className === selectedClass).length;
                  const msg =
                    uiLang === 'ar'
                      ? `هل تريد حذف القسم "${selectedClass}" بالكامل (${count} تلميذ)؟`
                      : `Supprimer définitivement la classe "${selectedClass}" (${count} élèves) ?`;
                  if (window.confirm(msg)) {
                    onDeleteClass(selectedClass);
                    setSelectedClass('ALL');
                  }
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 px-2.5 py-1.5 rounded-lg transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>
                  {t.deleteClass} ({selectedClass})
                </span>
              </button>
            )}

            {canCheck && stats.checkedCount > 0 && (
              <button
                type="button"
                onClick={onClearAllDrafts}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-red-600 px-2.5 py-1.5 rounded-lg hover:bg-red-50 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t.clearChecks}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Student List */}
      {filteredStudents.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
          {t.noResults}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredStudents.map((student) => {
            const draft = drafts[student.id];
            const checkedIds = draft?.actionIds ?? [];
            const hasChecked = checkedIds.length > 0;
            const isSent = Boolean(draft?.sentAt);
            const isEditingThisPhone = editingPhoneId === student.id;

            const primaryName =
              uiLang === 'ar'
                ? student.fullNameAr || student.fullNameFr
                : student.fullNameFr || student.fullNameAr;
            const secondaryName =
              uiLang === 'ar' ? student.fullNameFr : student.fullNameAr;

            return (
              <div
                key={student.id}
                className={`bg-white rounded-2xl border transition-all p-4 shadow-xs ${
                  isSent && hasChecked
                    ? 'border-emerald-300 ring-1 ring-emerald-100'
                    : hasChecked
                      ? 'border-teal-300 ring-1 ring-teal-100'
                      : 'border-slate-200/90 hover:border-slate-300'
                }`}
              >
                <div className="flex flex-col xl:flex-row xl:items-center gap-3.5">
                  {/* Student Info */}
                  <div className="xl:w-72 shrink-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900 text-sm sm:text-[15px] leading-snug">
                        {primaryName}
                      </span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200/80">
                        {student.className}
                      </span>
                      {isSent && hasChecked && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3 h-3" />
                          {t.sentBadge}
                        </span>
                      )}
                      {hasChecked && draft?.updatedByName && (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200">
                          {draft.updatedByName}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 flex-wrap text-xs text-slate-500">
                      {secondaryName && secondaryName !== primaryName && (
                        <span className="font-arabic text-slate-600">{secondaryName}</span>
                      )}
                      <span className="font-mono text-[11px] text-slate-400">
                        {student.codeMassar}
                      </span>
                    </div>

                    {/* Phone Row / Inline Editor */}
                    <div className="pt-0.5">
                      {isEditingThisPhone ? (
                        <div className="flex items-center gap-1.5 max-w-xs">
                          <input
                            type="tel"
                            dir="ltr"
                            autoFocus
                            value={editingPhoneValue}
                            onChange={(e) => setEditingPhoneValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitEditPhone(student.id);
                              if (e.key === 'Escape') setEditingPhoneId(null);
                            }}
                            placeholder="06 12 34 56 78"
                            className="flex-1 min-w-0 px-2.5 py-1 rounded-lg border border-teal-400 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                          />
                          <button
                            type="button"
                            onClick={() => commitEditPhone(student.id)}
                            className="p-1.5 rounded-lg bg-teal-700 text-white hover:bg-teal-800"
                            title={t.save}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingPhoneId(null)}
                            className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
                            title={t.cancel}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 flex-wrap">
                          {student.phoneStatus === 'valid' ? (
                            <span
                              className="inline-flex items-center gap-1 text-xs font-mono font-medium text-emerald-700"
                              dir="ltr"
                            >
                              <Phone className="w-3 h-3" />
                              {formatPhoneDisplay(student.phoneNormalized)}
                            </span>
                          ) : student.phoneStatus === 'missing' ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200">
                              <PhoneOff className="w-3 h-3" />
                              {t.phoneMissing}
                            </span>
                          ) : student.phoneStatus === 'landline' ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                              <AlertTriangle className="w-3 h-3" />
                              {t.phoneLandline}
                              {canViewFullPhone ? `: ${student.phoneRaw}` : ''}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                              <AlertTriangle className="w-3 h-3" />
                              {t.phoneInvalid}
                              {canViewFullPhone ? `: ${student.phoneRaw}` : ''}
                            </span>
                          )}

                          {canEditPhone && (
                            <button
                              type="button"
                              onClick={() => startEditPhone(student)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-teal-700 transition-colors"
                              title={t.editPhone}
                            >
                              <Edit3 className="w-3 h-3" />
                              <span className="sm:hidden">{t.editPhone}</span>
                            </button>
                          )}

                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => {
                                const msg =
                                  uiLang === 'ar'
                                    ? `هل تريد حذف التلميذ(ة) "${primaryName}" من اللائحة؟`
                                    : `Supprimer l'élève "${primaryName}" de la liste ?`;
                                if (window.confirm(msg)) {
                                  onDeleteStudent(student.id);
                                }
                              }}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-red-600 transition-colors"
                              title={t.deleteStudent}
                              aria-label={t.deleteStudent}
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Action Checkboxes */}
                  <div className="flex-1 flex flex-wrap gap-1.5 sm:gap-2">
                    {enabledActions.map((act) => {
                      const isChecked = checkedIds.includes(act.id);
                      const style = ACTION_COLOR_STYLES[act.color];
                      return (
                        <button
                          key={act.id}
                          type="button"
                          disabled={!canCheck}
                          onClick={() => onToggleAction(student.id, act.id)}
                          aria-pressed={isChecked}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-2 rounded-xl text-xs font-semibold border transition-all active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed ${
                            isChecked
                              ? `${style.activeBg} ${style.activeText} border-transparent shadow-xs`
                              : `bg-slate-50/80 text-slate-700 border-slate-200 ${style.hover}`
                          }`}
                        >
                          <ActionIcon name={act.icon} className="w-3.5 h-3.5 shrink-0" />
                          <span>{uiLang === 'ar' ? act.labelAr : act.labelFr}</span>
                          {isChecked && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  {/* Direct Send Button (desktop inline when checked) */}
                  {hasChecked && canSend && (
                    <div className="hidden xl:flex items-center shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenSingleSend(student)}
                        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs shadow-xs transition-all ${
                          isSent
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 border border-emerald-200'
                            : 'bg-green-600 hover:bg-green-700 text-white shadow-green-600/20'
                        }`}
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>{isSent ? t.resend : t.sendWhatsApp}</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Expanded quick note + mobile send button when actions are checked */}
                {hasChecked && (
                  <div className="mt-3 pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      type="text"
                      disabled={!canCheck}
                      value={draft?.note ?? ''}
                      onChange={(e) => onUpdateNote(student.id, e.target.value)}
                      placeholder={t.quickNotePlaceholder}
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-xs sm:text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 disabled:opacity-70"
                    />
                    {canSend && (
                      <button
                        type="button"
                        onClick={() => onOpenSingleSend(student)}
                        className={`xl:hidden inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-xs transition-all shrink-0 ${
                          isSent
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 border border-emerald-200'
                            : 'bg-green-600 hover:bg-green-700 text-white shadow-green-600/20'
                        }`}
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>{isSent ? t.resend : t.sendWhatsApp}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Sticky Bulk Send Queue Bar */}
      {canSend && stats.checkedCount > 0 && (
        <div className="fixed bottom-20 lg:bottom-6 inset-x-0 z-30 flex justify-center px-4 pointer-events-none">
          <div className="pointer-events-auto max-w-2xl w-full bg-slate-900/95 backdrop-blur text-white rounded-2xl shadow-2xl border border-slate-700 px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-green-500/20 border border-green-400/30 text-green-300 flex items-center justify-center font-bold text-sm shrink-0">
                {stats.checkedCount}
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-xs sm:text-sm truncate">
                  {stats.checkedCount} {t.queueBarText}
                </p>
                <p className="text-[11px] text-slate-400 truncate">
                  {stats.checkedStudents.filter((s) => s.phoneStatus === 'valid').length}{' '}
                  {t.phoneValid} •{' '}
                  {stats.checkedStudents.filter((s) => !drafts[s.id]?.sentAt).length}{' '}
                  {uiLang === 'fr' ? 'en attente' : 'في الانتظار'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                const unsentFirst = [
                  ...stats.checkedStudents.filter((s) => !drafts[s.id]?.sentAt),
                  ...stats.checkedStudents.filter((s) => Boolean(drafts[s.id]?.sentAt)),
                ];
                onOpenQueueSend(unsentFirst);
              }}
              className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-500 text-white font-bold text-xs sm:text-sm shadow-sm transition-colors shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">{t.launchQueue}</span>
              <span className="sm:hidden">{t.sendWhatsApp}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
