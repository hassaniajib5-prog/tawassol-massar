import { useMemo, useState } from 'react';
import {
  Download,
  ExternalLink,
  History,
  Search,
  Trash2,
} from 'lucide-react';
import type { AppSettings, MessageLog } from '../types';
import { getT } from '../utils/i18n';
import { buildWhatsAppUrl, formatPhoneDisplay, maskPhoneDisplay } from '../utils/phone';
import { exportHistoryToExcel } from '../utils/storage';

interface HistoryViewProps {
  logs: MessageLog[];
  settings: AppSettings;
  canExport?: boolean;
  canDelete?: boolean;
  canViewFullPhone?: boolean;
  canSendWhatsApp?: boolean;
  onDeleteLog: (id: string) => void;
  onClearLogs: () => void;
  onToast: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export function HistoryView({
  logs,
  settings,
  canExport = true,
  canDelete = true,
  canViewFullPhone = true,
  canSendWhatsApp = true,
  onDeleteLog,
  onClearLogs,
  onToast,
}: HistoryViewProps) {
  const uiLang = settings.uiLang;
  const t = getT(uiLang);

  const [search, setSearch] = useState('');
  const [selectedClass, setSelectedClass] = useState('ALL');

  const classes = useMemo(() => {
    const s = new Set<string>();
    logs.forEach((l) => s.add(l.className));
    return Array.from(s).sort();
  }, [logs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((log) => {
      if (selectedClass !== 'ALL' && log.className !== selectedClass) return false;
      if (q) {
        const hay = [
          log.studentName,
          log.codeMassar,
          log.className,
          log.phone,
          log.note,
          ...log.actionLabelsFr,
          ...log.actionLabelsAr,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [logs, search, selectedClass]);

  const handleExport = () => {
    if (logs.length === 0) return;
    exportHistoryToExcel(filtered);
    onToast(
      uiLang === 'fr' ? 'Historique exporté en Excel' : 'تم تصدير السجل بصيغة إكسل',
      'success'
    );
  };

  return (
    <div className="space-y-5 pb-24 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{t.historyTitle}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{t.historySubtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          {canExport && (
            <button
              type="button"
              disabled={logs.length === 0}
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white text-xs font-bold shadow-xs"
            >
              <Download className="w-4 h-4" />
              {t.exportExcel}
            </button>
          )}
          {canDelete && logs.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm(uiLang === 'fr' ? 'Vider tout l’historique ?' : 'مسح جميع السجلات؟')) {
                  onClearLogs();
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-red-50 hover:text-red-700 hover:border-red-200 text-slate-600 text-xs font-semibold"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t.clearHistory}
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      {logs.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-col sm:flex-row gap-2.5 shadow-xs">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30"
            />
          </div>
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="sm:w-44 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium"
          >
            <option value="ALL">{t.allClasses}</option>
            {classes.map((cls) => (
              <option key={cls} value={cls}>
                {cls}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Logs list */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
          <History className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm text-slate-500">{t.noHistory}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((log) => {
            const labels = uiLang === 'ar' ? log.actionLabelsAr : log.actionLabelsFr;
            const dateStr = new Date(log.sentAt).toLocaleString(
              uiLang === 'ar' ? 'ar-MA' : 'fr-FR',
              {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              }
            );

            return (
              <div
                key={log.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900 text-sm">{log.studentName}</span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {log.className}
                      </span>
                      <span className="font-mono text-[11px] text-emerald-700" dir="ltr">
                        {canViewFullPhone
                          ? formatPhoneDisplay(log.phone)
                          : log.phoneMasked || maskPhoneDisplay(log.phone)}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {dateStr} • {log.codeMassar}
                      {log.senderName ? ` • ${log.senderName}` : ''}
                      {log.note ? ` • ${log.note}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {labels.map((lbl, idx) => (
                      <span
                        key={idx}
                        className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-100"
                      >
                        {lbl}
                      </span>
                    ))}
                  </div>
                </div>

                <p
                  dir={log.language === 'fr' ? 'ltr' : 'rtl'}
                  className="text-xs text-slate-600 bg-slate-50 rounded-xl p-3 border border-slate-100 whitespace-pre-line font-arabic leading-relaxed line-clamp-4"
                >
                  {log.messageText}
                </p>

                <div className="flex items-center justify-end gap-2 pt-1">
                  {canSendWhatsApp && (
                    <button
                      type="button"
                      onClick={() => {
                        const url = buildWhatsAppUrl(log.phone, log.messageText, settings.whatsappMode);
                        window.open(url, '_blank', 'noopener,noreferrer');
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-50 hover:bg-green-100 text-green-800 border border-green-200 text-xs font-semibold transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      {t.resend}
                    </button>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => onDeleteLog(log.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      title="Supprimer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
