import * as XLSX from 'xlsx';
import type { AppData, AppSettings, MessageLog } from '../types';
import { exportBinaryFile, exportTextFile } from './fileExport';
import { DEFAULT_ACTIONS } from './templates';

const STORAGE_KEY = 'tawassol_massar_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  uiLang: 'fr',
  defaultMessageLang: 'fr',
  schoolNameFr: 'Collège / Lycée Al Amal',
  schoolNameAr: 'الثانوية الإعدادية الأمل',
  senderNameFr: 'La Direction',
  senderNameAr: 'إدارة المؤسسة',
  whatsappMode: 'wa_me',
  includeGreeting: true,
};

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createInitialData(): AppData {
  return {
    version: 1,
    students: [],
    actions: DEFAULT_ACTIONS,
    logs: [],
    settings: DEFAULT_SETTINGS,
    drafts: {},
  };
}

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialData();
    const parsed = JSON.parse(raw) as Partial<AppData>;
    const mergedSettings: AppSettings = { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) };
    if (mergedSettings.defaultMessageLang === 'both') {
      mergedSettings.defaultMessageLang = mergedSettings.uiLang;
    }
    return {
      version: 1,
      students: Array.isArray(parsed.students) ? parsed.students : [],
      actions:
        Array.isArray(parsed.actions) && parsed.actions.length > 0
          ? parsed.actions
          : DEFAULT_ACTIONS,
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
      settings: mergedSettings,
      drafts: parsed.drafts && typeof parsed.drafts === 'object' ? parsed.drafts : {},
    };
  } catch {
    return createInitialData();
  }
}

export function saveAppData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.warn('Could not persist app data to localStorage:', err);
  }
}

export async function exportBackupJson(data: AppData): Promise<void> {
  const filename = `tawassol-massar-sauvegarde-${getTodayIso()}.json`;
  const content = JSON.stringify(data, null, 2);
  await exportTextFile(filename, content, 'application/json', filename);
}

export async function importBackupJson(file: File): Promise<AppData> {
  const text = await file.text();
  const parsed = JSON.parse(text) as Partial<AppData>;
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.students)) {
    throw new Error('Invalid backup file');
  }
  return {
    version: 1,
    students: parsed.students,
    actions:
      Array.isArray(parsed.actions) && parsed.actions.length > 0
        ? parsed.actions
        : DEFAULT_ACTIONS,
    logs: Array.isArray(parsed.logs) ? parsed.logs : [],
    settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
    drafts: parsed.drafts && typeof parsed.drafts === 'object' ? parsed.drafts : {},
  };
}

export function exportHistoryToExcel(logs: MessageLog[]): void {
  const rows = logs.map((log) => ({
    Date_Envoi: new Date(log.sentAt).toLocaleString('fr-FR'),
    Date_Ref: log.dateRef,
    Code_Massar: log.codeMassar,
    Eleve: log.studentName,
    Classe: log.className,
    Telephone: log.phone,
    Actions_FR: log.actionLabelsFr.join(', '),
    Actions_AR: log.actionLabelsAr.join('، '),
    Remarque: log.note,
    Langue: log.language,
    Expediteur: log.sender,
    Message: log.messageText,
  }));

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [
    { wch: 20 },
    { wch: 12 },
    { wch: 14 },
    { wch: 24 },
    { wch: 12 },
    { wch: 16 },
    { wch: 26 },
    { wch: 26 },
    { wch: 24 },
    { wch: 8 },
    { wch: 18 },
    { wch: 50 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Historique_WhatsApp');
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  const filename = `Historique_Tawassol_${getTodayIso()}.xlsx`;
  void exportBinaryFile(
    filename,
    new Uint8Array(out),
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    filename
  );
}
