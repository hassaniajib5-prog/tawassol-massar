import { useState } from 'react';
import {
  Check,
  KeyRound,
  Loader2,
  Plus,
  ScrollText,
  Shield,
  ShieldAlert,
  Trash2,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';
import type {
  AppSettings,
  AuditLogEntry,
  PermissionKey,
  UserPermissions,
  UserProfile,
} from '../types';
import {
  createStaffUser,
  deleteStaffUser,
  resetStaffPassword,
  updateStaffUser,
} from '../utils/cloudApi';

interface UsersViewProps {
  profiles: UserProfile[];
  auditLogs: AuditLogEntry[];
  currentUser: UserProfile;
  settings: AppSettings;
  onRefresh: () => Promise<void>;
  onToast: (text: string, type?: 'success' | 'error' | 'info') => void;
}

const PERMISSION_META: Array<{
  key: PermissionKey;
  labelAr: string;
  labelFr: string;
  group: 'daily' | 'data' | 'admin';
}> = [
  { key: 'can_view_students', labelAr: 'الاطلاع على لائحة التلاميذ', labelFr: 'Voir les élèves', group: 'daily' },
  { key: 'can_check_actions', labelAr: 'تحديد الإجراءات والملاحظات', labelFr: 'Cocher actions & notes', group: 'daily' },
  { key: 'can_send_whatsapp', labelAr: 'إرسال رسائل واتساب', labelFr: 'Envoyer via WhatsApp', group: 'daily' },
  { key: 'can_view_history', labelAr: 'مشاهدة سجل الإرسال المشترك', labelFr: 'Voir l’historique partagé', group: 'daily' },
  { key: 'can_view_full_phone', labelAr: 'إظهار أرقام الهواتف كاملة (وإلا تُخفى جزئيًا)', labelFr: 'Voir les numéros complets', group: 'data' },
  { key: 'can_edit_phone', labelAr: 'إضافة وتعديل أرقام الهواتف', labelFr: 'Modifier les numéros', group: 'data' },
  { key: 'can_import_massar', labelAr: 'استيراد ملفات مسار', labelFr: 'Importer des fichiers MASSAR', group: 'data' },
  { key: 'can_delete_students', labelAr: 'حذف التلاميذ والأقسام', labelFr: 'Supprimer élèves / classes', group: 'data' },
  { key: 'can_export_history', labelAr: 'تصدير السجل إلى Excel', labelFr: 'Exporter l’historique Excel', group: 'data' },
  { key: 'can_manage_templates', labelAr: 'تعديل الإجراءات ونماذج الرسائل', labelFr: 'Gérer actions & modèles', group: 'admin' },
  { key: 'can_delete_logs', labelAr: 'حذف سجل الإرسال', labelFr: 'Supprimer l’historique', group: 'admin' },
  { key: 'can_manage_settings', labelAr: 'تعديل إعدادات المؤسسة', labelFr: 'Gérer les paramètres', group: 'admin' },
  { key: 'can_manage_users', labelAr: 'إدارة حسابات الأطر والصلاحيات', labelFr: 'Gérer les utilisateurs', group: 'admin' },
];

const EMPTY_PERMS: UserPermissions = {
  can_view_students: true,
  can_check_actions: true,
  can_send_whatsapp: true,
  can_view_full_phone: false,
  can_edit_phone: false,
  can_import_massar: false,
  can_delete_students: false,
  can_manage_templates: false,
  can_view_history: true,
  can_export_history: false,
  can_delete_logs: false,
  can_manage_settings: false,
  can_manage_users: false,
};

const PRESETS: Array<{ id: string; labelAr: string; labelFr: string; perms: UserPermissions }> = [
  {
    id: 'surveillant',
    labelAr: 'حارس عام',
    labelFr: 'Surveillant général',
    perms: {
      ...EMPTY_PERMS,
      can_view_full_phone: true,
      can_edit_phone: true,
      can_export_history: true,
      can_manage_templates: true,
    },
  },
  {
    id: 'teacher',
    labelAr: 'أستاذ / مراقب (محدود)',
    labelFr: 'Enseignant (limité)',
    perms: {
      ...EMPTY_PERMS,
      can_send_whatsapp: false,
      can_view_full_phone: false,
    },
  },
  {
    id: 'secretary',
    labelAr: 'إداري / سكرتارية',
    labelFr: 'Secrétariat',
    perms: {
      ...EMPTY_PERMS,
      can_view_full_phone: true,
      can_edit_phone: true,
      can_import_massar: true,
      can_export_history: true,
    },
  },
];

const AUDIT_LABELS: Record<string, { ar: string; fr: string }> = {
  BOOTSTRAP_DIRECTOR: { ar: 'إنشاء حساب المدير الأول', fr: 'Initialisation Directeur' },
  CREATE_USER: { ar: 'إنشاء حساب موظف', fr: 'Création compte' },
  UPDATE_USER: { ar: 'تعديل صلاحيات/حالة موظف', fr: 'Modification compte/droits' },
  RESET_PASSWORD: { ar: 'إعادة تعيين كلمة مرور', fr: 'Réinitialisation mot de passe' },
  DELETE_USER: { ar: 'حذف حساب موظف', fr: 'Suppression compte' },
  IMPORT_MASSAR: { ar: 'استيراد ملف مسار', fr: 'Import MASSAR' },
  DELETE_STUDENT: { ar: 'حذف تلميذ', fr: 'Suppression élève' },
  DELETE_CLASS: { ar: 'حذف قسم بالكامل', fr: 'Suppression classe' },
  UPDATE_PHONE: { ar: 'تعديل رقم هاتف', fr: 'Modification téléphone' },
  SEND_WHATSAPP: { ar: 'إرسال رسالة واتساب', fr: 'Envoi WhatsApp' },
  CLEAR_DRAFTS: { ar: 'مسح التحديدات اليومية', fr: 'Effacement sélections' },
  UPDATE_TEMPLATES: { ar: 'تعديل نماذج الرسائل', fr: 'Modification modèles' },
  DELETE_LOG: { ar: 'حذف سجل رسالة', fr: 'Suppression journal' },
  CLEAR_LOGS: { ar: 'مسح سجل الإرسال', fr: 'Vidage historique' },
  UPDATE_SETTINGS: { ar: 'تعديل إعدادات المؤسسة', fr: 'Modification paramètres' },
};

function extractPermissions(u: UserProfile): UserPermissions {
  return {
    can_view_students: u.can_view_students,
    can_check_actions: u.can_check_actions,
    can_send_whatsapp: u.can_send_whatsapp,
    can_view_full_phone: u.can_view_full_phone,
    can_edit_phone: u.can_edit_phone,
    can_import_massar: u.can_import_massar,
    can_delete_students: u.can_delete_students,
    can_manage_templates: u.can_manage_templates,
    can_view_history: u.can_view_history,
    can_export_history: u.can_export_history,
    can_delete_logs: u.can_delete_logs,
    can_manage_settings: u.can_manage_settings,
    can_manage_users: u.can_manage_users,
  };
}

export function UsersView({
  profiles,
  auditLogs,
  currentUser,
  settings,
  onRefresh,
  onToast,
}: UsersViewProps) {
  const isAr = settings.uiLang === 'ar';
  const [subTab, setSubTab] = useState<'users' | 'audit'>('users');
  const [busy, setBusy] = useState(false);

  // Create/Edit modal state
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [fullName, setFullName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [permissions, setPermissions] = useState<UserPermissions>({ ...EMPTY_PERMS });

  // Reset password modal
  const [pwUser, setPwUser] = useState<UserProfile | null>(null);
  const [newPw, setNewPw] = useState('');

  const openCreate = () => {
    setModalMode('create');
    setEditingUser(null);
    setFullName('');
    setJobTitle(isAr ? 'حارس عام' : 'Surveillant général');
    setEmail('');
    setPassword('');
    setPermissions({ ...PRESETS[0].perms });
  };

  const openEdit = (u: UserProfile) => {
    setModalMode('edit');
    setEditingUser(u);
    setFullName(u.fullName);
    setJobTitle(u.jobTitle);
    setEmail(u.email);
    setPassword('');
    setPermissions(extractPermissions(u));
  };

  const handleSaveUser = async () => {
    setBusy(true);
    try {
      if (modalMode === 'create') {
        if (!fullName.trim() || !email.trim() || password.length < 8) {
          throw new Error(
            isAr
              ? 'المرجو إدخال الاسم والبريد وكلمة مرور من 8 أحرف على الأقل.'
              : 'Nom, email et mot de passe (8+ caractères) requis.'
          );
        }
        await createStaffUser({
          fullName: fullName.trim(),
          jobTitle: jobTitle.trim() || (isAr ? 'إطار إداري' : 'Personnel'),
          email: email.trim().toLowerCase(),
          password,
          permissions,
        });
        onToast(isAr ? 'تم إنشاء حساب الموظف بنجاح' : 'Compte créé avec succès', 'success');
      } else if (modalMode === 'edit' && editingUser) {
        await updateStaffUser({
          userId: editingUser.id,
          fullName: fullName.trim(),
          jobTitle: jobTitle.trim(),
          permissions,
        });
        onToast(isAr ? 'تم تحديث الصلاحيات بنجاح' : 'Permissions mises à jour', 'success');
      }
      setModalMode(null);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleActive = async (u: UserProfile) => {
    setBusy(true);
    try {
      await updateStaffUser({ userId: u.id, isActive: !u.isActive });
      onToast(
        u.isActive
          ? isAr
            ? `تم تعطيل حساب ${u.fullName} وإخراج جميع جلساته`
            : `Compte désactivé : ${u.fullName}`
          : isAr
            ? `تم تفعيل حساب ${u.fullName}`
            : `Compte réactivé : ${u.fullName}`,
        'info'
      );
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteUser = async (u: UserProfile) => {
    const ok = window.confirm(
      isAr
        ? `هل تريد حذف حساب "${u.fullName}" نهائيًا؟ (يبقى سجل الإجراءات التي قام بها محفوظًا)`
        : `Supprimer définitivement le compte "${u.fullName}" ? (Son historique reste archivé)`
    );
    if (!ok) return;
    setBusy(true);
    try {
      await deleteStaffUser(u.id);
      onToast(isAr ? 'تم حذف الحساب' : 'Compte supprimé', 'info');
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async () => {
    if (!pwUser || newPw.length < 8) {
      onToast(
        isAr ? 'كلمة المرور يجب أن لا تقل عن 8 أحرف' : 'Minimum 8 caractères requis',
        'error'
      );
      return;
    }
    setBusy(true);
    try {
      await resetStaffPassword(pwUser.id, newPw);
      onToast(isAr ? 'تم تغيير كلمة المرور بنجاح' : 'Mot de passe mis à jour', 'success');
      setPwUser(null);
      setNewPw('');
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5 pb-24 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            {isAr ? 'إدارة الأطر والصلاحيات' : 'Équipe & Permissions'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {isAr
              ? 'ينشئ المدير حسابات الأطر ويحدد صلاحيات كل مستخدم مع تتبع جميع الإجراءات.'
              : 'Créez les comptes du personnel et contrôlez précisément les accès.'}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>{isAr ? 'إضافة إطار جديد' : 'Nouveau compte'}</span>
        </button>
      </div>

      {/* Sub-tabs */}
      <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200 shadow-xs">
        <button
          type="button"
          onClick={() => setSubTab('users')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
            subTab === 'users'
              ? 'bg-teal-700 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>
            {isAr ? `الحسابات (${profiles.length})` : `Comptes (${profiles.length})`}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('audit')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
            subTab === 'audit'
              ? 'bg-teal-700 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <ScrollText className="w-4 h-4" />
          <span>
            {isAr ? `سجل التدقيق (${auditLogs.length})` : `Journal d’audit (${auditLogs.length})`}
          </span>
        </button>
      </div>

      {subTab === 'users' ? (
        <div className="space-y-3">
          {profiles.map((u) => {
            const activePermsCount = PERMISSION_META.filter((p) => u.isDirector || u[p.key]).length;
            const isSelf = u.id === currentUser.id;
            return (
              <div
                key={u.id}
                className={`bg-white rounded-2xl border p-4 shadow-xs transition-all ${
                  u.isActive ? 'border-slate-200' : 'border-red-200 bg-red-50/30 opacity-85'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900 text-sm sm:text-base">{u.fullName}</span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                        {u.jobTitle}
                      </span>
                      {u.isDirector && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800">
                          <Shield className="w-3 h-3" />
                          {isAr ? 'مدير رئيسي' : 'Directeur'}
                        </span>
                      )}
                      {!u.isActive && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                          <ShieldAlert className="w-3 h-3" />
                          {isAr ? 'معطّل' : 'Désactivé'}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 flex items-center gap-2 flex-wrap">
                      <span dir="ltr" className="font-mono">{u.email}</span>
                      <span>•</span>
                      <span>
                        {activePermsCount} / {PERMISSION_META.length}{' '}
                        {isAr ? 'صلاحية' : 'permissions'}
                      </span>
                      {!u.isDirector && !u.can_view_full_phone && (
                        <span className="text-amber-700 font-semibold">
                          • {isAr ? 'الأرقام مخفية جزئيًا' : 'Numéros masqués'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                    {!u.isDirector && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => openEdit(u)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-teal-50 hover:text-teal-800 text-slate-700 text-xs font-semibold"
                      >
                        <Shield className="w-3.5 h-3.5" />
                        {isAr ? 'الصلاحيات' : 'Droits'}
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setPwUser(u);
                        setNewPw('');
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-amber-50 hover:text-amber-800 text-slate-700 text-xs font-semibold"
                      title={isAr ? 'تغيير كلمة المرور' : 'Changer mot de passe'}
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{isAr ? 'كلمة المرور' : 'Mot de passe'}</span>
                    </button>

                    {!isSelf && (!u.isDirector || currentUser.isDirector) && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleToggleActive(u)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                          u.isActive
                            ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200'
                            : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'
                        }`}
                      >
                        {u.isActive ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                        <span>{u.isActive ? (isAr ? 'تعطيل' : 'Désactiver') : isAr ? 'تفعيل' : 'Activer'}</span>
                      </button>
                    )}

                    {!isSelf && (!u.isDirector || currentUser.isDirector) && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDeleteUser(u)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                        title={isAr ? 'حذف' : 'Supprimer'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-600 flex items-center justify-between">
            <span>
              {isAr
                ? 'سجل تدقيق أمني غير قابل للتعديل أو الحذف من طرف المستخدمين'
                : 'Journal de sécurité immuable (qui a fait quoi et quand)'}
            </span>
          </div>
          {auditLogs.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              {isAr ? 'لا توجد أحداث مسجلة بعد.' : 'Aucune activité enregistrée.'}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
              {auditLogs.map((entry) => {
                const label = AUDIT_LABELS[entry.action];
                const dt = new Date(entry.createdAt).toLocaleString(isAr ? 'ar-MA' : 'fr-FR', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                });
                const detailSummary = Object.entries(entry.details)
                  .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join('، ') : String(v)}`)
                  .join(' • ');

                return (
                  <div key={entry.id} className="px-4 py-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-slate-900">{entry.actorName || 'System'}</span>
                        <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-100 font-semibold text-[11px]">
                          {label ? (isAr ? label.ar : label.fr) : entry.action}
                        </span>
                      </div>
                      {detailSummary && (
                        <p className="text-slate-500 truncate max-w-2xl">{detailSummary}</p>
                      )}
                    </div>
                    <span className="text-slate-400 font-mono text-[11px] shrink-0" dir="ltr">
                      {dt}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Permissions Modal */}
      {modalMode && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4"
        >
          <div className="bg-white w-full sm:max-w-2xl rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
              <h2 className="font-bold text-slate-900 text-base">
                {modalMode === 'create'
                  ? isAr
                    ? 'إضافة إطار جديد وتحديد صلاحياته'
                    : 'Créer un compte & définir ses droits'
                  : isAr
                    ? `تعديل صلاحيات: ${editingUser?.fullName}`
                    : `Permissions : ${editingUser?.fullName}`}
              </h2>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="p-2 rounded-xl hover:bg-slate-200/70 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {isAr ? 'الاسم الكامل' : 'Nom complet'}
                  </span>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {isAr ? 'الصفة / المهمة' : 'Fonction'}
                  </span>
                  <input
                    type="text"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder={isAr ? 'حارس عام / أستاذ / إداري' : 'Surveillant / Prof / Secrétariat'}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </label>
              </div>

              {modalMode === 'create' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-xs font-semibold text-slate-700">
                      {isAr ? 'البريد الإلكتروني للدخول' : 'Email de connexion'}
                    </span>
                    <input
                      type="email"
                      dir="ltr"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="staff@ecole.ma"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold text-slate-700">
                      {isAr ? 'كلمة المرور المؤقتة (8+ أحرف)' : 'Mot de passe (8+ caractères)'}
                    </span>
                    <input
                      type="password"
                      dir="ltr"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </label>
                </div>
              )}

              {/* Quick Presets */}
              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-slate-600">
                  {isAr ? 'قوالب صلاحيات جاهزة:' : 'Profils rapides :'}
                </span>
                <div className="flex flex-wrap gap-2">
                  {PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setPermissions({ ...preset.perms })}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-teal-50 hover:text-teal-800 border border-slate-200 text-xs font-semibold transition-colors"
                    >
                      {isAr ? preset.labelAr : preset.labelFr}
                    </button>
                  ))}
                </div>
              </div>

              {/* Granular Permission Switches */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-800">
                  {isAr ? 'التحكم الدقيق في الصلاحيات' : 'Permissions détaillées'}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {PERMISSION_META.map((perm) => {
                    const checked = permissions[perm.key];
                    return (
                      <button
                        key={perm.key}
                        type="button"
                        onClick={() =>
                          setPermissions((prev) => ({ ...prev, [perm.key]: !prev[perm.key] }))
                        }
                        className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-start text-xs font-medium transition-all ${
                          checked
                            ? 'bg-teal-50 border-teal-300 text-teal-950'
                            : 'bg-slate-50 border-slate-200 text-slate-500'
                        }`}
                      >
                        <span className="leading-snug">{isAr ? perm.labelAr : perm.labelFr}</span>
                        <span
                          className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                            checked ? 'bg-teal-700 text-white' : 'bg-white border border-slate-300'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-5 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold"
              >
                {isAr ? 'إلغاء' : 'Annuler'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleSaveUser}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 text-white text-sm font-bold"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isAr ? 'حفظ' : 'Enregistrer'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {pwUser && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
        >
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">
                {isAr ? `تغيير كلمة المرور — ${pwUser.fullName}` : `Mot de passe — ${pwUser.fullName}`}
              </h3>
              <button type="button" onClick={() => setPwUser(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="password"
              dir="ltr"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              placeholder={isAr ? 'كلمة مرور جديدة (8+ أحرف)' : 'Nouveau mot de passe (8+)'}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPwUser(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
              >
                {isAr ? 'إلغاء' : 'Annuler'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleResetPassword}
                className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold"
              >
                {isAr ? 'تحديث' : 'Mettre à jour'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
