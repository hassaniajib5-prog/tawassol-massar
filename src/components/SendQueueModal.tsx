import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  MessageCircle,
  Phone,
  SkipForward,
  X,
} from 'lucide-react';
import type {
  ActionType,
  AppSettings,
  DraftSelection,
  MessageLang,
  Student,
} from '../types';
import { getT } from '../utils/i18n';
import {
  buildWhatsAppUrl,
  formatPhoneDisplay,
  maskPhoneDisplay,
  parseMoroccanPhone,
} from '../utils/phone';
import { ACTION_COLOR_STYLES, buildMessage } from '../utils/templates';
import { ActionIcon } from './ActionIcon';

interface SendQueueModalProps {
  students: Student[];
  drafts: Record<string, DraftSelection>;
  actions: ActionType[];
  settings: AppSettings;
  defaultDate: string;
  isQueue: boolean;
  canViewFullPhone?: boolean;
  canEditPhone?: boolean;
  onClose: () => void;
  onUpdatePhone: (studentId: string, rawPhone: string) => void;
  onMarkSent: (payload: {
    student: Student;
    actionIds: string[];
    language: MessageLang;
    messageText: string;
    note: string;
    dateRef: string;
    phoneUsed: string;
  }) => void;
  onToast: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export function SendQueueModal({
  students,
  drafts,
  actions,
  settings,
  defaultDate,
  isQueue,
  canViewFullPhone = true,
  canEditPhone = true,
  onClose,
  onUpdatePhone,
  onMarkSent,
  onToast,
}: SendQueueModalProps) {
  const uiLang = settings.uiLang;
  const t = getT(uiLang);
  const isRtl = uiLang === 'ar';

  const [index, setIndex] = useState(0);
  const [msgLang, setMsgLang] = useState<'fr' | 'ar'>(uiLang);
  const [customText, setCustomText] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [sentIds, setSentIds] = useState<Set<string>>(new Set());
  const [finished, setFinished] = useState(false);

  const currentStudent = students[index];
  const currentDraft = currentStudent ? drafts[currentStudent.id] : undefined;

  const selectedActions = useMemo(() => {
    const ids = currentDraft?.actionIds ?? [];
    return actions.filter((a) => ids.includes(a.id));
  }, [actions, currentDraft]);

  const dateRef = currentDraft?.date || defaultDate;
  const noteRef = currentDraft?.note || '';

  const generatedMessage = useMemo(() => {
    if (!currentStudent) return '';
    return buildMessage(currentStudent, selectedActions, settings, dateRef, noteRef, msgLang);
  }, [currentStudent, selectedActions, settings, dateRef, noteRef, msgLang]);

  useEffect(() => {
    setCustomText(generatedMessage);
  }, [generatedMessage, currentStudent?.id, msgLang]);

  useEffect(() => {
    if (currentStudent) {
      setPhoneInput(
        currentStudent.phoneNormalized
          ? formatPhoneDisplay(currentStudent.phoneNormalized)
          : currentStudent.phoneRaw
      );
    }
  }, [currentStudent?.id, currentStudent?.phoneNormalized, currentStudent?.phoneRaw]);

  const effectivePhone = useMemo(() => {
    if (!currentStudent) return null;
    if (currentStudent.phoneStatus === 'valid' && currentStudent.phoneNormalized) {
      return currentStudent.phoneNormalized;
    }
    const parsed = parseMoroccanPhone(phoneInput);
    return parsed.status === 'valid' ? parsed.normalized : null;
  }, [currentStudent, phoneInput]);

  if (!currentStudent) return null;

  const handleSaveInlinePhone = () => {
    const parsed = parseMoroccanPhone(phoneInput);
    onUpdatePhone(currentStudent.id, phoneInput);
    if (parsed.status === 'valid') {
      onToast(
        uiLang === 'fr'
          ? `Numéro enregistré : ${formatPhoneDisplay(parsed.normalized)}`
          : `تم حفظ الرقم: ${formatPhoneDisplay(parsed.normalized)}`,
        'success'
      );
    } else {
      onToast(
        uiLang === 'fr' ? 'Format marocain invalide (ex: 06XXXXXXXX)' : 'صيغة الرقم غير صالحة (مثال: 06XXXXXXXX)',
        'error'
      );
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(customText);
      onToast(t.copied, 'success');
    } catch {
      onToast(
        uiLang === 'fr' ? 'Copie impossible' : 'تعذّر النسخ',
        'error'
      );
    }
  };

  const handleOpenWhatsApp = () => {
    if (!effectivePhone) {
      onToast(t.phoneRequiredWarning, 'error');
      return;
    }

    // If user typed a valid phone that wasn't saved yet, persist it
    if (currentStudent.phoneStatus !== 'valid') {
      onUpdatePhone(currentStudent.id, phoneInput);
    }

    const url = buildWhatsAppUrl(effectivePhone, customText, settings.whatsappMode);
    window.open(url, '_blank', 'noopener,noreferrer');

    onMarkSent({
      student: currentStudent,
      actionIds: selectedActions.map((a) => a.id),
      language: msgLang,
      messageText: customText,
      note: noteRef,
      dateRef,
      phoneUsed: effectivePhone,
    });

    const nextSent = new Set(sentIds);
    nextSent.add(currentStudent.id);
    setSentIds(nextSent);

    if (isQueue) {
      if (index + 1 < students.length) {
        setIndex(index + 1);
      } else {
        setFinished(true);
      }
    } else {
      onClose();
    }
  };

  const progressPct = Math.round(((index + (finished ? 1 : 0)) / students.length) * 100);
  const displayName =
    uiLang === 'ar'
      ? currentStudent.fullNameAr || currentStudent.fullNameFr
      : currentStudent.fullNameFr || currentStudent.fullNameAr;
  const secondaryName =
    uiLang === 'ar' ? currentStudent.fullNameFr : currentStudent.fullNameAr;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4"
    >
      <div className="bg-white w-full sm:max-w-2xl rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-green-100 text-green-700 flex items-center justify-center">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-slate-900 text-sm sm:text-base leading-tight">
                {isQueue ? t.queueTitle : t.singleSendTitle}
              </h2>
              {isQueue && !finished && (
                <p className="text-xs text-slate-500">
                  {t.studentOf} {index + 1} / {students.length} • {sentIds.size}{' '}
                  {uiLang === 'fr' ? 'ouvert(s)' : 'مُرسَل'}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 transition-colors"
            aria-label={t.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Queue progress */}
        {isQueue && (
          <div className="h-1.5 w-full bg-slate-100">
            <div
              className="h-full bg-green-600 transition-all duration-300"
              style={{ width: `${finished ? 100 : progressPct}%` }}
            />
          </div>
        )}

        {/* Body */}
        {finished ? (
          <div className="p-8 text-center flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">{t.queueCompleted}</h3>
              <p className="text-sm text-slate-500 mt-1">
                {sentIds.size} / {students.length}{' '}
                {uiLang === 'fr'
                  ? 'message(s) ouvert(s) dans WhatsApp et enregistrés dans l’historique.'
                  : 'رسالة فُتحت في واتساب وسُجّلت في السجل.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 px-6 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm transition-colors"
            >
              {t.close}
            </button>
          </div>
        ) : (
          <div className="p-5 overflow-y-auto space-y-4">
            {/* Student Summary */}
            <div className="flex flex-wrap items-start justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-slate-900 text-base">{displayName}</span>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-100">
                    {currentStudent.className}
                  </span>
                </div>
                {secondaryName && secondaryName !== displayName && (
                  <p className="text-xs text-slate-500 font-arabic">{secondaryName}</p>
                )}
                <p className="text-xs text-slate-500">
                  {currentStudent.codeMassar}
                  {currentStudent.guardianName ? ` • ${currentStudent.guardianName}` : ''}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {selectedActions.map((act) => {
                  const style = ACTION_COLOR_STYLES[act.color];
                  return (
                    <span
                      key={act.id}
                      className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full border ${style.bg} ${style.text} ${style.border}`}
                    >
                      <ActionIcon name={act.icon} className="w-3.5 h-3.5" />
                      {uiLang === 'ar' ? act.labelAr : act.labelFr}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Phone number check / inline editor */}
            {currentStudent.phoneStatus !== 'valid' ? (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                <div className="flex items-center gap-2 text-amber-800 text-xs font-semibold">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{t.phoneRequiredWarning}</span>
                </div>
                {canEditPhone && (
                  <div className="flex gap-2">
                    <input
                      type="tel"
                      dir="ltr"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="06 12 34 56 78"
                      className="flex-1 px-3 py-2 rounded-lg border border-amber-300 bg-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                    <button
                      type="button"
                      onClick={handleSaveInlinePhone}
                      className="px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shrink-0 flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      {t.save}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-emerald-50/70 border border-emerald-200/70 text-emerald-900">
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="font-mono font-semibold" dir="ltr">
                    {canViewFullPhone
                      ? formatPhoneDisplay(currentStudent.phoneNormalized)
                      : currentStudent.phoneMasked ||
                        maskPhoneDisplay(currentStudent.phoneNormalized, currentStudent.phoneRaw)}
                  </span>
                  {canViewFullPhone && currentStudent.phoneSecondary && (
                    <span className="text-emerald-700/70" dir="ltr">
                      ({formatPhoneDisplay(currentStudent.phoneSecondary)})
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  {t.phoneValid}
                </span>
              </div>
            )}

            {/* Message Language Switcher */}
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <label className="text-xs font-semibold text-slate-600">{t.msgLanguage}</label>
              <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200/80">
                {(
                  [
                    { id: 'ar', label: t.langAr },
                    { id: 'fr', label: t.langFr },
                  ] as Array<{ id: 'ar' | 'fr'; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMsgLang(opt.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      msgLang === opt.id
                        ? 'bg-white text-teal-800 shadow-xs ring-1 ring-slate-200/80'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Editable Message Textarea */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-600">{t.msgPreview}</label>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {t.copyMessage}
                </button>
              </div>
              <textarea
                rows={7}
                dir={msgLang === 'fr' ? 'ltr' : 'rtl'}
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                className={`w-full rounded-xl border border-slate-300 bg-slate-50/50 p-3.5 text-sm leading-relaxed text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500 ${
                  msgLang === 'fr' ? 'text-left' : 'text-right font-arabic'
                }`}
              />
            </div>
          </div>
        )}

        {/* Footer Actions */}
        {!finished && (
          <div className="px-5 py-4 border-t border-slate-100 bg-slate-50/80 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              {isQueue ? (
                <>
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => setIndex((prev) => Math.max(0, prev - 1))}
                    className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs sm:text-sm font-medium disabled:opacity-40 hover:bg-slate-100 transition-colors"
                  >
                    {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                    <span className="hidden sm:inline">{t.previous}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (index + 1 < students.length) {
                        setIndex(index + 1);
                      } else {
                        setFinished(true);
                      }
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs sm:text-sm font-medium hover:bg-slate-100 transition-colors"
                  >
                    <SkipForward className="w-4 h-4" />
                    <span>{t.skip}</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-100 transition-colors"
                >
                  {t.cancel}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleOpenWhatsApp}
              disabled={!effectivePhone}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold text-sm shadow-sm shadow-green-600/20 transition-all"
            >
              <ExternalLink className="w-4 h-4" />
              <span>{isQueue && index + 1 < students.length ? t.openWhatsAppNext : t.openWhatsApp}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
