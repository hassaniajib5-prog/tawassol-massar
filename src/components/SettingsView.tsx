import { useRef, useState } from 'react';
import {
  Download,
  KeyRound,
  Lock,
  School,
  Share2,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  AppData,
  AppSettings,
  UiLang,
  WhatsAppMode,
} from '../types';
import { getT } from '../utils/i18n';
import { clearPinLock, setPinLock } from '../utils/pinLock';
import { exportBackupJson, importBackupJson } from '../utils/storage';

interface SettingsViewProps {
  data: AppData;
  hasPin: boolean;
  onPinChanged: (enabled: boolean) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onRestoreBackup: (next: AppData) => void;
  onResetAll: () => void;
  onToast: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export function SettingsView({
  data,
  hasPin,
  onPinChanged,
  onUpdateSettings,
  onRestoreBackup,
  onResetAll,
  onToast,
}: SettingsViewProps) {
  const settings = data.settings;
  const uiLang = settings.uiLang;
  const isAr = uiLang === 'ar';
  const t = getT(uiLang);
  const fileRef = useRef<HTMLInputElement>(null);

  const [pinInput, setPinInput] = useState('');

  const handleSavePin = async () => {
    const clean = pinInput.trim();
    if (!/^\d{4,6}$/.test(clean)) {
      onToast(
        isAr
          ? 'يجب أن يتكوّن رمز القفل من 4 إلى 6 أرقام فقط.'
          : 'Le code PIN doit contenir 4 à 6 chiffres.',
        'error'
      );
      return;
    }
    await setPinLock(clean);
    setPinInput('');
    onPinChanged(true);
    onToast(isAr ? 'تم تفعيل رمز القفل بنجاح' : 'Code PIN activé avec succès', 'success');
  };

  const handleDisablePin = () => {
    clearPinLock();
    onPinChanged(false);
    onToast(isAr ? 'تم إلغاء رمز القفل' : 'Code PIN désactivé', 'info');
  };

  const handleImportJson = async (file: File) => {
    try {
      const restored = await importBackupJson(file);
      onRestoreBackup(restored);
      onToast(
        uiLang === 'fr'
          ? `Sauvegarde restaurée (${restored.students.length} élèves)`
          : `تمت استعادة النسخة الاحتياطية (${restored.students.length} تلميذ)`,
        'success'
      );
    } catch {
      onToast(
        uiLang === 'fr' ? 'Fichier de sauvegarde invalide.' : 'ملف النسخة الاحتياطية غير صالح.',
        'error'
      );
    }
  };

  return (
    <div className="space-y-5 pb-24 max-w-3xl mx-auto">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{t.settingsTitle}</h1>
        <p className="text-sm text-slate-500 mt-0.5">{t.settingsSubtitle}</p>
      </div>

      {/* School Info */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2 font-bold text-slate-900 text-sm sm:text-base pb-2 border-b border-slate-100">
          <School className="w-4 h-4 text-teal-600" />
          <span>{t.schoolSection}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1">
            <span className="text-xs font-semibold text-slate-700">{t.schoolNameFr}</span>
            <input
              type="text"
              dir="ltr"
              value={settings.schoolNameFr}
              onChange={(e) => onUpdateSettings({ schoolNameFr: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30"
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-semibold text-slate-700">{t.schoolNameAr}</span>
            <input
              type="text"
              dir="rtl"
              value={settings.schoolNameAr}
              onChange={(e) => onUpdateSettings({ schoolNameAr: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-arabic focus:outline-none focus:ring-2 focus:ring-teal-500/30"
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-semibold text-slate-700">{t.senderNameFr}</span>
            <input
              type="text"
              dir="ltr"
              value={settings.senderNameFr}
              onChange={(e) => onUpdateSettings({ senderNameFr: e.target.value })}
              placeholder="Le Directeur / Surveillant Général"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30"
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-semibold text-slate-700">{t.senderNameAr}</span>
            <input
              type="text"
              dir="rtl"
              value={settings.senderNameAr}
              onChange={(e) => onUpdateSettings({ senderNameAr: e.target.value })}
              placeholder="مدير المؤسسة / الحارس العام"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-arabic focus:outline-none focus:ring-2 focus:ring-teal-500/30"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <label className="space-y-1">
            <span className="text-xs font-semibold text-slate-700">{t.uiLangLabel}</span>
            <select
              value={settings.uiLang}
              onChange={(e) => {
                const nextLang = e.target.value as UiLang;
                onUpdateSettings({ uiLang: nextLang, defaultMessageLang: nextLang });
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm font-medium"
            >
              <option value="fr">Français (LTR)</option>
              <option value="ar">العربية (RTL)</option>
            </select>
            <p className="text-[11px] text-slate-500 pt-0.5">
              {isAr
                ? 'تُرسل رسائل واتساب تلقائيًا بنفس لغة الواجهة (العربية).'
                : 'Les messages WhatsApp suivent automatiquement la langue de l’interface (Français).'}
            </p>
          </label>

          <label className="space-y-1">
            <span className="text-xs font-semibold text-slate-700">{t.waModeLabel}</span>
            <select
              value={settings.whatsappMode}
              onChange={(e) => onUpdateSettings({ whatsappMode: e.target.value as WhatsAppMode })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm font-medium"
            >
              <option value="wa_me">{t.waModeUniversal}</option>
              <option value="web">{t.waModeWeb}</option>
              <option value="app">{t.waModeApp}</option>
            </select>
          </label>
        </div>
      </div>

      {/* PIN Lock */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2 font-bold text-slate-900 text-sm sm:text-base">
            <KeyRound className="w-4 h-4 text-teal-600" />
            <span>{isAr ? 'حماية التطبيق برمز قفل (PIN)' : 'Verrouillage par code PIN'}</span>
          </div>
          <span
            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
              hasPin ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
            }`}
          >
            {hasPin ? (isAr ? 'مفعّل' : 'Activé') : isAr ? 'غير مفعّل' : 'Désactivé'}
          </span>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          {isAr
            ? 'أضف رمز قفل من 4 إلى 6 أرقام لحماية معطيات التلاميذ عند فتح التطبيق على هاتفك.'
            : 'Protégez l’accès aux données des élèves sur votre téléphone avec un code PIN (4 à 6 chiffres).'}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="password"
            inputMode="numeric"
            dir="ltr"
            maxLength={6}
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
            placeholder={hasPin ? (isAr ? 'رمز جديد (4-6 أرقام)' : 'Nouveau PIN (4-6)') : '1234'}
            className="w-44 px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500/30"
          />
          <button
            type="button"
            onClick={handleSavePin}
            className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold"
          >
            {hasPin ? (isAr ? 'تغيير الرمز' : 'Modifier PIN') : isAr ? 'تفعيل القفل' : 'Activer PIN'}
          </button>
          {hasPin && (
            <button
              type="button"
              onClick={handleDisablePin}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-red-50 hover:text-red-700 text-slate-700 text-xs sm:text-sm font-semibold"
            >
              {isAr ? 'إلغاء القفل' : 'Désactiver'}
            </button>
          )}
        </div>
      </div>

      {/* Offline Backup & Privacy */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2 font-bold text-slate-900 text-sm sm:text-base pb-2 border-b border-slate-100">
          <Share2 className="w-4 h-4 text-teal-600" />
          <span>{t.backupSection}</span>
        </div>

        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{t.backupDesc}</p>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={async () => {
              try {
                await exportBackupJson(data);
                onToast(
                  uiLang === 'fr' ? 'Sauvegarde JSON prête' : 'ملف النسخة الاحتياطية جاهز',
                  'success'
                );
              } catch (err) {
                onToast(
                  err instanceof Error ? err.message : 'Export error',
                  'error'
                );
              }
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold shadow-xs"
          >
            <Download className="w-4 h-4" />
            {t.exportBackup}
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold"
          >
            <Upload className="w-4 h-4 text-teal-600" />
            {t.importBackup}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImportJson(f);
              e.target.value = '';
            }}
          />
        </div>

        <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 p-3.5 flex items-start gap-2.5 text-xs text-emerald-900">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            {isAr
              ? 'خصوصية 100٪: لا يتصل التطبيق بأي خادم خارجي. جميع معطيات التلاميذ والرسائل تُحفظ محليًا داخل ذاكرة هاتفك فقط، ولا يخرج منه سوى الرسالة التي تفتحها أنت في واتساب.'
              : 'Confidentialité 100 % : aucune donnée n’est envoyée vers un serveur externe. Tout reste stocké localement sur votre appareil, hors ligne.'}
          </p>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="bg-white rounded-2xl border border-red-200 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-red-900 text-sm flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            {t.dangerZone}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {data.students.length} {uiLang === 'fr' ? 'élèves' : 'تلميذ'} • {data.logs.length}{' '}
            {uiLang === 'fr' ? 'messages enregistrés' : 'رسالة مسجلة'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (window.confirm(t.resetConfirm)) {
              onResetAll();
            }
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs sm:text-sm font-bold transition-colors"
        >
          <Trash2 className="w-4 h-4" />
          {t.resetAll}
        </button>
      </div>
    </div>
  );
}
