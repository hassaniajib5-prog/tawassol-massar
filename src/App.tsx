import { useCallback, useEffect, useState } from 'react';
import { DashboardView } from './components/DashboardView';
import { Header } from './components/Header';
import { HistoryView } from './components/HistoryView';
import { ImportMassarView } from './components/ImportMassarView';
import { PinLockScreen } from './components/PinLockScreen';
import { SendQueueModal } from './components/SendQueueModal';
import { SettingsView } from './components/SettingsView';
import { TemplatesView } from './components/TemplatesView';
import { ToastContainer, type ToastMessage } from './components/Toast';
import { createDemoStudents } from './data/demoData';
import type {
  ActiveTab,
  AppData,
  AppSettings,
  MessageLang,
  MessageLog,
  Student,
} from './types';
import { mergeStudents } from './utils/massarParser';
import { parseMoroccanPhone } from './utils/phone';
import { hasPinLock } from './utils/pinLock';
import {
  createInitialData,
  getTodayIso,
  loadAppData,
  saveAppData,
} from './utils/storage';

export function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [hasPin, setHasPin] = useState<boolean>(() => hasPinLock());
  const [locked, setLocked] = useState<boolean>(() => hasPinLock());
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [activeDate, setActiveDate] = useState<string>(() => getTodayIso());
  const [queueModal, setQueueModal] = useState<{
    students: Student[];
    isQueue: boolean;
  } | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Persist locally on device ONLY (100% offline, zero external servers)
  useEffect(() => {
    saveAppData(data);
  }, [data]);

  // Keep HTML dir & lang synced with UI language
  useEffect(() => {
    const lang = data.settings.uiLang;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [data.settings.uiLang]);

  const showToast = useCallback((text: string, type: ToastMessage['type'] = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleToggleLang = () => {
    setData((prev) => {
      const nextLang = prev.settings.uiLang === 'fr' ? 'ar' : 'fr';
      return {
        ...prev,
        settings: {
          ...prev.settings,
          uiLang: nextLang,
          defaultMessageLang: nextLang,
        },
      };
    });
  };

  const handleToggleAction = (studentId: string, actionId: string) => {
    setData((prev) => {
      const current = prev.drafts[studentId] ?? {
        actionIds: [],
        note: '',
        date: activeDate,
      };
      const exists = current.actionIds.includes(actionId);
      const nextIds = exists
        ? current.actionIds.filter((id) => id !== actionId)
        : [...current.actionIds, actionId];

      const nextDrafts = { ...prev.drafts };
      if (nextIds.length === 0) {
        delete nextDrafts[studentId];
      } else {
        nextDrafts[studentId] = {
          ...current,
          actionIds: nextIds,
          date: activeDate,
          sentAt: undefined,
        };
      }
      return { ...prev, drafts: nextDrafts };
    });
  };

  const handleUpdateNote = (studentId: string, note: string) => {
    setData((prev) => {
      const current = prev.drafts[studentId];
      if (!current) return prev;
      return {
        ...prev,
        drafts: {
          ...prev.drafts,
          [studentId]: { ...current, note, sentAt: undefined },
        },
      };
    });
  };

  const handleClearAllDrafts = () => {
    setData((prev) => ({ ...prev, drafts: {} }));
    showToast(
      data.settings.uiLang === 'fr'
        ? 'Toutes les sélections ont été effacées'
        : 'تم إلغاء جميع التحديدات',
      'info'
    );
  };

  const handleUpdatePhone = (studentId: string, rawPhone: string) => {
    const parsed = parseMoroccanPhone(rawPhone);
    setData((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId
          ? {
              ...s,
              phoneRaw: parsed.raw,
              phoneNormalized: parsed.normalized,
              phoneSecondary: parsed.secondary,
              phoneStatus: parsed.status,
              updatedAt: new Date().toISOString(),
            }
          : s
      ),
    }));
  };

  const handleDeleteStudent = (studentId: string) => {
    const target = data.students.find((s) => s.id === studentId);
    setData((prev) => {
      const nextDrafts = { ...prev.drafts };
      delete nextDrafts[studentId];
      return {
        ...prev,
        students: prev.students.filter((s) => s.id !== studentId),
        drafts: nextDrafts,
      };
    });
    if (target) {
      const name =
        data.settings.uiLang === 'ar'
          ? target.fullNameAr || target.fullNameFr
          : target.fullNameFr || target.fullNameAr;
      showToast(
        data.settings.uiLang === 'fr'
          ? `Élève supprimé : ${name}`
          : `تم حذف التلميذ(ة): ${name}`,
        'info'
      );
    }
  };

  const handleDeleteClass = (className: string) => {
    const removedIds = new Set(
      data.students.filter((s) => s.className === className).map((s) => s.id)
    );
    setData((prev) => {
      const nextDrafts = { ...prev.drafts };
      removedIds.forEach((id) => delete nextDrafts[id]);
      return {
        ...prev,
        students: prev.students.filter((s) => s.className !== className),
        drafts: nextDrafts,
      };
    });
    showToast(
      data.settings.uiLang === 'fr'
        ? `Classe supprimée : ${className} (${removedIds.size} élèves)`
        : `تم حذف القسم: ${className} (${removedIds.size} تلميذ)`,
      'info'
    );
  };

  const handleImportStudents = (
    incoming: Student[],
    mode: 'merge' | 'replace',
    fileName: string,
    detectedSchool?: string
  ) => {
    setData((prev) => {
      let nextStudents: Student[];
      let summaryMsg: string;

      if (mode === 'replace') {
        nextStudents = incoming;
        summaryMsg =
          prev.settings.uiLang === 'fr'
            ? `${incoming.length} élèves importés depuis ${fileName}`
            : `تم استيراد ${incoming.length} تلميذ من ${fileName}`;
      } else {
        const res = mergeStudents(prev.students, incoming);
        nextStudents = res.merged;
        summaryMsg =
          prev.settings.uiLang === 'fr'
            ? `Import réussi : ${res.added} ajoutés, ${res.updated} mis à jour`
            : `نجح الاستيراد: ${res.added} مضاف، ${res.updated} محدّث`;
      }

      showToast(summaryMsg, 'success');

      return {
        ...prev,
        students: nextStudents,
        drafts: mode === 'replace' ? {} : prev.drafts,
        settings: {
          ...prev.settings,
          schoolNameAr:
            detectedSchool && /[\u0600-\u06FF]/.test(detectedSchool)
              ? detectedSchool
              : prev.settings.schoolNameAr,
          schoolNameFr:
            detectedSchool && !/[\u0600-\u06FF]/.test(detectedSchool)
              ? detectedSchool
              : prev.settings.schoolNameFr,
          lastImportFileName: fileName,
          lastImportDate: new Date().toISOString(),
        },
      };
    });
    setActiveTab('dashboard');
  };

  const handleLoadDemo = () => {
    const demo = createDemoStudents();
    setData((prev) => {
      const res = mergeStudents(prev.students, demo);
      const nextDrafts = { ...prev.drafts };
      if (Object.keys(nextDrafts).length === 0) {
        nextDrafts[demo[0].id] = {
          actionIds: ['absence'],
          note: prev.settings.uiLang === 'ar' ? 'حصة الرياضيات 08:00 - 10:00' : 'Maths 08h00 - 10h00',
          date: activeDate,
        };
        nextDrafts[demo[1].id] = {
          actionIds: ['retard'],
          note: prev.settings.uiLang === 'ar' ? 'تأخر 15 دقيقة' : 'Retard de 15 min',
          date: activeDate,
        };
      }
      return {
        ...prev,
        students: res.merged,
        drafts: nextDrafts,
      };
    });
    setActiveTab('dashboard');
    showToast(
      data.settings.uiLang === 'fr'
        ? '18 élèves de démonstration chargés (3 classes)'
        : 'تم تحميل 18 تلميذًا تجريبيًا (3 أقسام)',
      'success'
    );
  };

  const handleMarkSent = (payload: {
    student: Student;
    actionIds: string[];
    language: MessageLang;
    messageText: string;
    note: string;
    dateRef: string;
    phoneUsed: string;
  }) => {
    const now = new Date().toISOString();
    const matchedActions = data.actions.filter((a) => payload.actionIds.includes(a.id));

    const newLog: MessageLog = {
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      studentId: payload.student.id,
      studentName:
        payload.student.fullNameAr && payload.student.fullNameFr
          ? `${payload.student.fullNameFr} (${payload.student.fullNameAr})`
          : payload.student.fullNameAr || payload.student.fullNameFr,
      codeMassar: payload.student.codeMassar,
      className: payload.student.className,
      phone: payload.phoneUsed,
      actionIds: payload.actionIds,
      actionLabelsFr: matchedActions.map((a) => a.labelFr),
      actionLabelsAr: matchedActions.map((a) => a.labelAr),
      language: payload.language,
      messageText: payload.messageText,
      note: payload.note,
      dateRef: payload.dateRef,
      sentAt: now,
      sender:
        payload.language === 'ar'
          ? data.settings.senderNameAr
          : data.settings.senderNameFr,
    };

    setData((prev) => ({
      ...prev,
      logs: [newLog, ...prev.logs],
      drafts: {
        ...prev.drafts,
        [payload.student.id]: prev.drafts[payload.student.id]
          ? { ...prev.drafts[payload.student.id], sentAt: now }
          : {
              actionIds: payload.actionIds,
              note: payload.note,
              date: payload.dateRef,
              sentAt: now,
            },
      },
    }));

    showToast(
      data.settings.uiLang === 'fr'
        ? `WhatsApp ouvert pour ${payload.student.fullNameFr || payload.student.fullNameAr}`
        : `تم فتح واتساب لولي أمر ${payload.student.fullNameAr || payload.student.fullNameFr}`,
      'success'
    );
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setData((prev) => {
      const nextSettings: AppSettings = { ...prev.settings, ...patch };
      if (patch.uiLang && !patch.defaultMessageLang) {
        nextSettings.defaultMessageLang = patch.uiLang;
      }
      return {
        ...prev,
        settings: nextSettings,
      };
    });
  };

  const handleResetAll = () => {
    setData(createInitialData());
    setActiveTab('dashboard');
    showToast(
      data.settings.uiLang === 'fr'
        ? 'Toutes les données ont été effacées'
        : 'تم مسح جميع البيانات',
      'info'
    );
  };

  if (locked && hasPin) {
    return (
      <PinLockScreen
        uiLang={data.settings.uiLang}
        onToggleLang={handleToggleLang}
        onUnlock={() => setLocked(false)}
      />
    );
  }

  const checkedCount = Object.values(data.drafts).filter(
    (d) => d.actionIds.length > 0
  ).length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        settings={data.settings}
        hasPin={hasPin}
        onToggleLang={handleToggleLang}
        onLockNow={() => setLocked(true)}
        checkedCount={checkedCount}
        historyCount={data.logs.length}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 sm:pt-6">
        {activeTab === 'dashboard' && (
          <DashboardView
            students={data.students}
            actions={data.actions}
            drafts={data.drafts}
            logs={data.logs}
            settings={data.settings}
            activeDate={activeDate}
            onDateChange={setActiveDate}
            onToggleAction={handleToggleAction}
            onUpdateNote={handleUpdateNote}
            onClearAllDrafts={handleClearAllDrafts}
            onUpdatePhone={handleUpdatePhone}
            onDeleteStudent={handleDeleteStudent}
            onDeleteClass={handleDeleteClass}
            onOpenSingleSend={(student) =>
              setQueueModal({ students: [student], isQueue: false })
            }
            onOpenQueueSend={(list) =>
              setQueueModal({ students: list, isQueue: true })
            }
            onGoToImport={() => setActiveTab('import')}
            onLoadDemo={handleLoadDemo}
            onToast={showToast}
          />
        )}

        {activeTab === 'import' && (
          <ImportMassarView
            settings={data.settings}
            existingCount={data.students.length}
            onImportStudents={handleImportStudents}
            onLoadDemo={handleLoadDemo}
            onToast={showToast}
          />
        )}

        {activeTab === 'templates' && (
          <TemplatesView
            actions={data.actions}
            settings={data.settings}
            onChangeActions={(next) => setData((prev) => ({ ...prev, actions: next }))}
            onToast={showToast}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            logs={data.logs}
            settings={data.settings}
            onDeleteLog={(id) =>
              setData((prev) => ({
                ...prev,
                logs: prev.logs.filter((l) => l.id !== id),
              }))
            }
            onClearLogs={() => setData((prev) => ({ ...prev, logs: [] }))}
            onToast={showToast}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            data={data}
            hasPin={hasPin}
            onPinChanged={(enabled) => setHasPin(enabled)}
            onUpdateSettings={handleUpdateSettings}
            onRestoreBackup={(restored) => {
              setData(restored);
              setActiveTab('dashboard');
            }}
            onResetAll={handleResetAll}
            onToast={showToast}
          />
        )}
      </main>

      {queueModal && (
        <SendQueueModal
          students={queueModal.students}
          drafts={data.drafts}
          actions={data.actions}
          settings={data.settings}
          defaultDate={activeDate}
          isQueue={queueModal.isQueue}
          onClose={() => setQueueModal(null)}
          onUpdatePhone={handleUpdatePhone}
          onMarkSent={handleMarkSent}
          onToast={showToast}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
