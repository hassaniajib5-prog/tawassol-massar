import { useState } from 'react';
import {
  Check,
  Edit3,
  Eye,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ActionColor,
  ActionIconName,
  ActionType,
  AppSettings,
  Student,
} from '../types';
import { getT } from '../utils/i18n';
import {
  ACTION_COLOR_STYLES,
  DEFAULT_ACTIONS,
  TEMPLATE_VARIABLES,
  buildMessage,
} from '../utils/templates';
import { ActionIcon } from './ActionIcon';

interface TemplatesViewProps {
  actions: ActionType[];
  settings: AppSettings;
  onChangeActions: (next: ActionType[]) => void;
  onToast: (text: string, type?: 'success' | 'error' | 'info') => void;
}

const COLORS: ActionColor[] = ['red', 'amber', 'orange', 'purple', 'blue', 'emerald', 'pink', 'slate'];
const ICONS: ActionIconName[] = [
  'user-x',
  'clock',
  'shield-alert',
  'book-x',
  'mail-warning',
  'award',
  'message-circle',
  'calendar',
  'file-warning',
  'heart-handshake',
];

const SAMPLE_STUDENT: Student = {
  id: 'sample',
  codeMassar: 'R145230101',
  fullNameAr: 'أمين بنعلي',
  fullNameFr: 'Amine Benali',
  className: '1APIC-1',
  guardianName: 'حسن بنعلي',
  phoneRaw: '0661234567',
  phoneNormalized: '212661234567',
  phoneStatus: 'valid',
  updatedAt: new Date().toISOString(),
};

export function TemplatesView({
  actions,
  settings,
  onChangeActions,
  onToast,
}: TemplatesViewProps) {
  const uiLang = settings.uiLang;
  const t = getT(uiLang);

  const [editing, setEditing] = useState<ActionType | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [activeField, setActiveField] = useState<'fr' | 'ar'>('ar');

  const openCreate = () => {
    setIsCreating(true);
    setEditing({
      id: `custom_${Date.now()}`,
      labelFr: '',
      labelAr: '',
      color: 'blue',
      icon: 'message-circle',
      enabled: true,
      templateFr:
        'Bonjour,\n\nNous vous informons concernant votre enfant *{eleve_fr}* (Classe : *{classe}*) en date du *{date}*{note_fr}.\n\nCordialement,\n{expediteur} — {etablissement}',
      templateAr:
        'السلام عليكم ورحمة الله وبركاته،\n\nنخبركم بخصوص ابنكم/ابنتكم *{eleve_ar}* (القسم: *{classe}*) بتاريخ *{date}*{note_ar}.\n\nمع خالص التقدير،\n{expediteur} — {etablissement}',
    });
  };

  const openEdit = (action: ActionType) => {
    setIsCreating(false);
    setEditing({ ...action });
  };

  const handleSave = () => {
    if (!editing) return;
    if (!editing.labelFr.trim() && !editing.labelAr.trim()) {
      onToast(
        uiLang === 'fr'
          ? 'Veuillez saisir au moins un libellé.'
          : 'المرجو إدخال تسمية واحدة على الأقل.',
        'error'
      );
      return;
    }

    const normalized: ActionType = {
      ...editing,
      labelFr: editing.labelFr.trim() || editing.labelAr.trim(),
      labelAr: editing.labelAr.trim() || editing.labelFr.trim(),
    };

    if (isCreating) {
      onChangeActions([...actions, normalized]);
      onToast(uiLang === 'fr' ? 'Action ajoutée' : 'تمت إضافة الإجراء', 'success');
    } else {
      onChangeActions(actions.map((a) => (a.id === normalized.id ? normalized : a)));
      onToast(uiLang === 'fr' ? 'Modèle mis à jour' : 'تم تحديث النموذج', 'success');
    }
    setEditing(null);
  };

  const handleDelete = (id: string) => {
    if (actions.length <= 1) {
      onToast(
        uiLang === 'fr'
          ? 'Conservez au moins une action.'
          : 'يجب الاحتفاظ بإجراء واحد على الأقل.',
        'error'
      );
      return;
    }
    onChangeActions(actions.filter((a) => a.id !== id));
    onToast(uiLang === 'fr' ? 'Action supprimée' : 'تم حذف الإجراء', 'info');
  };

  const handleToggleEnabled = (id: string) => {
    onChangeActions(actions.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)));
  };

  const insertVariable = (key: string) => {
    if (!editing) return;
    if (activeField === 'fr') {
      setEditing({ ...editing, templateFr: editing.templateFr + ' ' + key });
    } else {
      setEditing({ ...editing, templateAr: editing.templateAr + ' ' + key });
    }
  };

  const handleResetDefaults = () => {
    onChangeActions(DEFAULT_ACTIONS);
    onToast(
      uiLang === 'fr'
        ? 'Modèles par défaut restaurés'
        : 'تمت استعادة النماذج الافتراضية',
      'info'
    );
  };

  return (
    <div className="space-y-5 pb-24 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{t.templatesTitle}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{t.templatesSubtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {uiLang === 'fr' ? 'Réinitialiser' : 'استعادة الافتراضي'}
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold shadow-xs"
          >
            <Plus className="w-4 h-4" />
            {t.addAction}
          </button>
        </div>
      </div>

      {/* Action Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {actions.map((action) => {
          const style = ACTION_COLOR_STYLES[action.color];
          return (
            <div
              key={action.id}
              className={`bg-white rounded-2xl border p-4 shadow-xs flex flex-col justify-between gap-3 transition-all ${
                action.enabled ? 'border-slate-200/90' : 'border-slate-200 opacity-60'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center border ${style.bg} ${style.text} ${style.border}`}
                    >
                      <ActionIcon name={action.icon} className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 text-sm">
                        {uiLang === 'ar' ? action.labelAr : action.labelFr}
                      </div>
                      <div className="text-xs text-slate-500 font-arabic">
                        {uiLang === 'ar' ? action.labelFr : action.labelAr}
                      </div>
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-medium text-slate-500">
                    <input
                      type="checkbox"
                      checked={action.enabled}
                      onChange={() => handleToggleEnabled(action.id)}
                      className="rounded accent-teal-700"
                    />
                    <span className="hidden sm:inline">{t.enabled}</span>
                  </label>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                  <p className="text-xs text-slate-600 line-clamp-3 whitespace-pre-line font-arabic leading-relaxed">
                    {uiLang === 'ar' ? action.templateAr : action.templateFr}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => openEdit(action)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-teal-50 hover:text-teal-800 text-slate-700 text-xs font-semibold transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  {t.editAction}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(action.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-red-50 hover:text-red-700 text-slate-600 text-xs font-semibold transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {t.deleteAction}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit / Create Modal */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4"
        >
          <div className="bg-white w-full sm:max-w-3xl rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h2 className="font-bold text-slate-900 text-base">
                {isCreating ? t.addAction : `${t.editAction} — ${uiLang === 'ar' ? editing.labelAr : editing.labelFr}`}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-2 rounded-xl hover:bg-slate-200/70 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {/* Labels */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">{t.labelFr}</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={editing.labelFr}
                    onChange={(e) => setEditing({ ...editing, labelFr: e.target.value })}
                    placeholder="Ex: Absence non justifiée"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">{t.labelAr}</span>
                  <input
                    type="text"
                    dir="rtl"
                    value={editing.labelAr}
                    onChange={(e) => setEditing({ ...editing, labelAr: e.target.value })}
                    placeholder="مثال: غياب غير مبرر"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-arabic focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                  />
                </label>
              </div>

              {/* Color & Icon */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">{t.colorLabel}</span>
                  <div className="flex flex-wrap gap-2">
                    {COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setEditing({ ...editing, color })}
                        className={`w-7 h-7 rounded-full ${ACTION_COLOR_STYLES[color].swatch} flex items-center justify-center transition-transform ${
                          editing.color === color ? 'ring-2 ring-offset-2 ring-slate-800 scale-110' : 'opacity-80 hover:opacity-100'
                        }`}
                      >
                        {editing.color === color && <Check className="w-3.5 h-3.5 text-white" />}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">
                    {uiLang === 'fr' ? 'Icône' : 'الأيقونة'}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {ICONS.map((icon) => (
                      <button
                        key={icon}
                        type="button"
                        onClick={() => setEditing({ ...editing, icon })}
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors ${
                          editing.icon === icon
                            ? 'bg-teal-700 text-white border-teal-700'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <ActionIcon name={icon} className="w-4 h-4" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Variable Chips */}
              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-slate-600">{t.variablesHint}</span>
                <div className="flex flex-wrap gap-1.5">
                  {TEMPLATE_VARIABLES.map((v) => (
                    <button
                      key={v.key}
                      type="button"
                      onClick={() => insertVariable(v.key)}
                      className="px-2 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-[11px] font-mono font-semibold transition-colors"
                      title={uiLang === 'ar' ? v.labelAr : v.labelFr}
                    >
                      {v.key}
                    </button>
                  ))}
                </div>
              </div>

              {/* Templates */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">{t.templateAr}</span>
                  <textarea
                    rows={6}
                    dir="rtl"
                    onFocus={() => setActiveField('ar')}
                    value={editing.templateAr}
                    onChange={(e) => setEditing({ ...editing, templateAr: e.target.value })}
                    className={`w-full rounded-xl border p-3 text-xs font-arabic leading-relaxed focus:outline-none focus:ring-2 focus:ring-teal-500/30 ${
                      activeField === 'ar' ? 'border-teal-400 bg-white' : 'border-slate-300 bg-slate-50'
                    }`}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">{t.templateFr}</span>
                  <textarea
                    rows={6}
                    dir="ltr"
                    onFocus={() => setActiveField('fr')}
                    value={editing.templateFr}
                    onChange={(e) => setEditing({ ...editing, templateFr: e.target.value })}
                    className={`w-full rounded-xl border p-3 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-teal-500/30 ${
                      activeField === 'fr' ? 'border-teal-400 bg-white' : 'border-slate-300 bg-slate-50'
                    }`}
                  />
                </label>
              </div>

              {/* Live Preview */}
              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                  <Eye className="w-3.5 h-3.5" />
                  <span>{uiLang === 'fr' ? 'Aperçu WhatsApp en direct' : 'معاينة واتساب مباشرة'}</span>
                </div>
                <p
                  dir={activeField === 'ar' ? 'rtl' : 'ltr'}
                  className="text-xs text-slate-800 whitespace-pre-line font-arabic leading-relaxed bg-white rounded-lg p-3 border border-emerald-100"
                >
                  {buildMessage(
                    SAMPLE_STUDENT,
                    [editing],
                    settings,
                    new Date().toISOString().slice(0, 10),
                    uiLang === 'ar' ? 'حصة الرياضيات' : 'Cours de Maths',
                    activeField
                  )}
                </p>
              </div>
            </div>

            <div className="px-5 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-100"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold shadow-xs"
              >
                {t.save}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
