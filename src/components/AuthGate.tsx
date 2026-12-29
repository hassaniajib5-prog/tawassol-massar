import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Languages,
  Lock,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import type { UiLang } from '../types';
import { registerSchoolAccount } from '../utils/cloudApi';
import { supabase } from '../utils/supabaseClient';

interface AuthGateProps {
  uiLang: UiLang;
  onToggleLang: () => void;
  deactivatedNotice?: boolean;
  onClearDeactivated?: () => void;
  onAuthenticated: () => void;
}

export function AuthGate({
  uiLang,
  onToggleLang,
  deactivatedNotice,
  onClearDeactivated,
  onAuthenticated,
}: AuthGateProps) {
  const isAr = uiLang === 'ar';

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [schoolNameAr, setSchoolNameAr] = useState('');
  const [schoolNameFr, setSchoolNameFr] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    onClearDeactivated?.();

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setErrorMsg(
        isAr
          ? 'المرجو إدخال البريد الإلكتروني وكلمة المرور.'
          : 'Veuillez saisir votre email et mot de passe.'
      );
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        if (password.length < 8) {
          throw new Error(
            isAr
              ? 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.'
              : 'Le mot de passe doit contenir au moins 8 caractères.'
          );
        }
        if (!fullName.trim()) {
          throw new Error(
            isAr ? 'المرجو إدخال اسم المدير.' : 'Veuillez saisir le nom du directeur.'
          );
        }
        if (!schoolNameAr.trim() && !schoolNameFr.trim()) {
          throw new Error(
            isAr ? 'المرجو إدخال اسم المؤسسة.' : 'Veuillez saisir le nom de l’établissement.'
          );
        }

        await registerSchoolAccount({
          email: cleanEmail,
          password,
          fullName: fullName.trim(),
          schoolNameAr: schoolNameAr.trim() || schoolNameFr.trim(),
          schoolNameFr: schoolNameFr.trim() || schoolNameAr.trim(),
        });

        setInfoMsg(
          isAr
            ? 'تم إنشاء فضاء مؤسستك بنجاح! جاري الدخول...'
            : 'Espace établissement créé avec succès ! Connexion...'
        );
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
        throw new Error(
          isAr
            ? 'بيانات الدخول غير صحيحة أو الحساب معطّل.'
            : 'Identifiants incorrects ou compte désactivé.'
        );
      }

      onAuthenticated();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-950 via-slate-900 to-emerald-950 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md space-y-4">
        {/* Top language button */}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onToggleLang}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold backdrop-blur transition-colors"
          >
            <Languages className="w-4 h-4 text-teal-300" />
            <span>{isAr ? 'Français' : 'العربية'}</span>
          </button>
        </div>

        {/* Card */}
        <div className="bg-white rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden">
          <div className="bg-gradient-to-r from-teal-700 to-emerald-700 px-6 py-6 text-white text-center space-y-2">
            <img
              src="./icon.svg"
              alt="Tawassol"
              className="w-14 h-14 mx-auto rounded-2xl shadow-lg bg-white/10"
            />
            <h1 className="text-xl font-bold tracking-tight">
              {isAr ? 'تواصل مسار — الفضاء المشترك' : 'Tawassol MASSAR — Espace Équipe'}
            </h1>
            <p className="text-xs text-teal-100 leading-relaxed">
              {mode === 'register'
                ? isAr
                  ? 'أنشئ فضاءً مستقلاً ومعزولاً تمامًا لمؤسستك التعليمية'
                  : 'Créez un espace indépendant et isolé pour votre établissement'
                : isAr
                  ? 'ولوج محمي للمدير والأطر المعتمدة — مزامنة لحظية'
                  : 'Accès sécurisé réservé au Directeur et au personnel autorisé'}
            </p>
          </div>

          <div className="p-6 space-y-4">
            {/* Mode switcher */}
            <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl border border-slate-200/80">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg('');
                }}
                className={`py-2 px-2 rounded-lg text-xs font-bold transition-all ${
                  mode === 'login'
                    ? 'bg-white text-teal-800 shadow-xs ring-1 ring-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isAr ? 'تسجيل الدخول' : 'Se connecter'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrorMsg('');
                }}
                className={`py-2 px-2 rounded-lg text-xs font-bold transition-all ${
                  mode === 'register'
                    ? 'bg-white text-teal-800 shadow-xs ring-1 ring-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isAr ? 'مؤسسة جديدة (مدير)' : 'Nouvelle école (Directeur)'}
              </button>
            </div>

            {deactivatedNotice && (
              <div className="rounded-xl bg-red-50 border border-red-200 p-3 flex items-start gap-2 text-xs text-red-800">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {isAr
                    ? 'تم تعطيل هذا الحساب من طرف مدير المؤسسة.'
                    : 'Ce compte a été désactivé par le Directeur.'}
                </span>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl bg-red-50 border border-red-200 p-3 flex items-start gap-2 text-xs text-red-800">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {infoMsg && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-start gap-2 text-xs text-emerald-800">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{infoMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === 'register' && (
                <>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-700">
                      {isAr ? 'الاسم الكامل للمدير' : 'Nom complet du Directeur'}
                    </span>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={isAr ? 'مثال: ذ. محمد بنعلي' : 'Ex: M. Mohammed Benali'}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                    />
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-slate-700">
                        {isAr ? 'اسم المؤسسة (عربي)' : 'École (AR)'}
                      </span>
                      <input
                        type="text"
                        dir="rtl"
                        value={schoolNameAr}
                        onChange={(e) => setSchoolNameAr(e.target.value)}
                        placeholder="مثال: م.م إمزيلن"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-arabic focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-slate-700">
                        {isAr ? 'اسم المؤسسة (فرنسي)' : 'École (FR)'}
                      </span>
                      <input
                        type="text"
                        dir="ltr"
                        value={schoolNameFr}
                        onChange={(e) => setSchoolNameFr(e.target.value)}
                        placeholder="Ex: Groupe Scolaire..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                      />
                    </label>
                  </div>
                </>
              )}

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">
                  {isAr ? 'البريد الإلكتروني' : 'Adresse e-mail'}
                </span>
                <input
                  type="email"
                  dir="ltr"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="directeur@ecole.ma"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">
                  {isAr ? 'كلمة المرور' : 'Mot de passe'}
                </span>
                <div className="relative" dir="ltr">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={mode === 'register' ? 8 : 6}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === 'register'
                        ? isAr
                          ? '8 أحرف على الأقل'
                          : '8+ caractères'
                        : '••••••••'
                    }
                    className="w-full ps-3.5 pe-10 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute top-1/2 -translate-y-1/2 right-2.5 p-1 text-slate-400 hover:text-slate-700"
                    aria-label="Toggle password"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 text-white font-bold text-sm shadow-sm shadow-teal-700/20 transition-all mt-1"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : mode === 'register' ? (
                  <Building2 className="w-4 h-4" />
                ) : (
                  <Lock className="w-4 h-4" />
                )}
                <span>
                  {mode === 'register'
                    ? isAr
                      ? 'إنشاء فضاء المؤسسة والدخول'
                      : 'Créer l’espace établissement'
                    : isAr
                      ? 'تسجيل الدخول'
                      : 'Se connecter'}
                </span>
              </button>
            </form>
          </div>

          <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-center gap-2 text-[11px] text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              {isAr
                ? 'كل مؤسسة معزولة تمامًا ببياناتها وتلاميذها (تشفير + RLS)'
                : 'Chaque établissement est strictement isolé (TLS + RLS)'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
