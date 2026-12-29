import {
  CheckSquare,
  FileSpreadsheet,
  History,
  Languages,
  Lock,
  MessageSquareText,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import type { ActiveTab, AppSettings, UiLang } from '../types';
import { getT } from '../utils/i18n';

interface HeaderProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  settings: AppSettings;
  hasPin: boolean;
  onToggleLang: () => void;
  onLockNow: () => void;
  checkedCount: number;
  historyCount: number;
}

export function Header({
  activeTab,
  onTabChange,
  settings,
  hasPin,
  onToggleLang,
  onLockNow,
  checkedCount,
  historyCount,
}: HeaderProps) {
  const lang: UiLang = settings.uiLang;
  const t = getT(lang);

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    icon: typeof CheckSquare;
    badge?: number;
  }> = [
    { id: 'dashboard', label: t.navDashboard, icon: CheckSquare, badge: checkedCount || undefined },
    { id: 'import', label: t.navImport, icon: FileSpreadsheet },
    { id: 'templates', label: t.navTemplates, icon: MessageSquareText },
    { id: 'history', label: t.navHistory, icon: History, badge: historyCount || undefined },
    { id: 'settings', label: t.navSettings, icon: Settings },
  ];

  const schoolDisplay =
    lang === 'ar'
      ? settings.schoolNameAr || settings.schoolNameFr
      : settings.schoolNameFr || settings.schoolNameAr;

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/90 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onTabChange('dashboard')}
            className="flex items-center gap-2.5 text-start group min-w-0"
          >
            <img
              src="./icon.svg"
              alt="Tawassol"
              className="w-9 h-9 rounded-xl shadow-xs shrink-0"
            />
            <div className="min-w-0">
              <div className="font-bold text-slate-900 leading-tight text-sm sm:text-base flex items-center gap-2 truncate">
                <span>{t.appName}</span>
                <span className="hidden md:inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <ShieldCheck className="w-3 h-3" />
                  {lang === 'fr' ? '100% Local' : 'محلي 100%'}
                </span>
              </div>
              <div className="text-xs text-slate-500 truncate max-w-[160px] sm:max-w-xs">
                {schoolDisplay || t.appTagline}
              </div>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl border border-slate-200/70">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-white text-teal-700 shadow-xs ring-1 ring-slate-200/70'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="whitespace-nowrap">{item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      className={`text-[11px] font-semibold px-1.5 py-0.2 rounded-full ${
                        isActive
                          ? 'bg-teal-100 text-teal-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Language & Optional PIN Lock */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleLang}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-teal-50 hover:border-teal-200 hover:text-teal-800 text-slate-700 text-xs font-semibold transition-colors"
              title={lang === 'fr' ? 'Passer en arabe' : 'التبديل إلى الفرنسية'}
            >
              <Languages className="w-4 h-4 text-teal-600" />
              <span>{lang === 'fr' ? 'العربية' : 'Français'}</span>
            </button>

            {hasPin && (
              <button
                type="button"
                onClick={onLockNow}
                className="p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-amber-50 hover:border-amber-200 hover:text-amber-700 text-slate-600 transition-colors"
                title={lang === 'fr' ? 'Verrouiller l’application' : 'قفل التطبيق'}
                aria-label={lang === 'fr' ? 'Verrouiller' : 'قفل'}
              >
                <Lock className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-5 min-h-[68px]">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`relative flex flex-col items-center justify-center gap-1 py-2 px-1 transition-colors ${
                  isActive ? 'text-teal-700 font-semibold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {isActive && (
                  <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-teal-600" />
                )}
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {item.badge !== undefined && (
                    <span className="absolute -top-1.5 -end-2.5 min-w-[16px] h-4 px-1 rounded-full bg-teal-600 text-white text-[10px] font-bold flex items-center justify-center">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </div>
                <span className="text-[10px] leading-tight truncate max-w-full pb-0.5">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
