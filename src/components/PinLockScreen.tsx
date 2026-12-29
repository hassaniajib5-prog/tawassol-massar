import { useState, type FormEvent } from 'react';
import { Delete, Languages, Lock, ShieldCheck } from 'lucide-react';
import type { UiLang } from '../types';
import { verifyPinLock } from '../utils/pinLock';

interface PinLockScreenProps {
  uiLang: UiLang;
  onToggleLang: () => void;
  onUnlock: () => void;
}

export function PinLockScreen({
  uiLang,
  onToggleLang,
  onUnlock,
}: PinLockScreenProps) {
  const isAr = uiLang === 'ar';
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  const tryUnlock = async (candidate: string) => {
    const ok = await verifyPinLock(candidate);
    if (ok) {
      setError(false);
      onUnlock();
    } else {
      setError(true);
      setPin('');
    }
  };

  const handleDigit = (d: string) => {
    if (pin.length >= 6) return;
    const next = pin + d;
    setPin(next);
    setError(false);
  };

  const handleSubmit = (e?: FormEvent) => {
    e?.preventDefault();
    if (pin.length < 4) return;
    tryUnlock(pin);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-950 via-slate-900 to-emerald-950 flex flex-col items-center justify-center p-4 select-none">
      <div className="w-full max-w-sm space-y-4">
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

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden p-6 space-y-5 text-center"
        >
          <div className="w-14 h-14 mx-auto rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center border border-teal-100">
            <Lock className="w-7 h-7" />
          </div>

          <div className="space-y-1">
            <h1 className="text-lg font-bold text-slate-900">
              {isAr ? 'تواصل مسار — مقفل' : 'Tawassol MASSAR — Verrouillé'}
            </h1>
            <p className="text-xs text-slate-500">
              {isAr
                ? 'أدخل رمز القفل (PIN) للوصول إلى معطيات التلاميذ المحلية'
                : 'Saisissez votre code PIN pour accéder aux données locales'}
            </p>
          </div>

          {/* PIN dots */}
          <div className="flex justify-center gap-2.5 py-1" dir="ltr">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span
                key={i}
                className={`w-3.5 h-3.5 rounded-full transition-all ${
                  i < pin.length
                    ? 'bg-teal-700 scale-110'
                    : i < 4
                      ? 'bg-slate-200'
                      : 'bg-slate-100'
                }`}
              />
            ))}
          </div>

          {error && (
            <p className="text-xs font-semibold text-red-600">
              {isAr ? 'رمز القفل غير صحيح، حاول مجددًا.' : 'Code PIN incorrect.'}
            </p>
          )}

          {/* Numeric keypad for touch phones */}
          <div className="grid grid-cols-3 gap-2.5 max-w-[260px] mx-auto" dir="ltr">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigit(digit)}
                className="h-13 rounded-2xl bg-slate-100 hover:bg-slate-200 active:bg-teal-100 text-slate-900 font-bold text-lg transition-colors"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setPin('');
                setError(false);
              }}
              className="h-13 rounded-2xl bg-slate-50 hover:bg-slate-100 text-slate-500 text-xs font-semibold"
            >
              {isAr ? 'مسح' : 'Effacer'}
            </button>
            <button
              type="button"
              onClick={() => handleDigit('0')}
              className="h-13 rounded-2xl bg-slate-100 hover:bg-slate-200 active:bg-teal-100 text-slate-900 font-bold text-lg transition-colors"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => setPin((p) => p.slice(0, -1))}
              className="h-13 rounded-2xl bg-slate-50 hover:bg-slate-100 text-slate-600 flex items-center justify-center"
              aria-label="Backspace"
            >
              <Delete className="w-5 h-5" />
            </button>
          </div>

          <button
            type="submit"
            disabled={pin.length < 4}
            className="w-full py-3 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white font-bold text-sm transition-colors"
          >
            {isAr ? 'فتح التطبيق' : 'Déverrouiller'}
          </button>

          <div className="pt-1 flex items-center justify-center gap-1.5 text-[11px] text-emerald-700">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              {isAr
                ? '100٪ محلي على هاتفك — بدون أي خادم خارجي'
                : '100 % local sur votre appareil — hors ligne'}
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
