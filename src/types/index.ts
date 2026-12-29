export type UiLang = 'fr' | 'ar';
export type MessageLang = 'fr' | 'ar' | 'both';
export type WhatsAppMode = 'wa_me' | 'web' | 'app';

export type PermissionKey =
  | 'can_view_students'
  | 'can_check_actions'
  | 'can_send_whatsapp'
  | 'can_view_full_phone'
  | 'can_edit_phone'
  | 'can_import_massar'
  | 'can_delete_students'
  | 'can_manage_templates'
  | 'can_view_history'
  | 'can_export_history'
  | 'can_delete_logs'
  | 'can_manage_settings'
  | 'can_manage_users';

export type UserPermissions = Record<PermissionKey, boolean>;

export interface UserProfile extends UserPermissions {
  id: string;
  schoolId: string;
  email: string;
  fullName: string;
  jobTitle: string;
  isDirector: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: number;
  actorId?: string | null;
  actorName: string;
  action: string;
  targetType: string;
  targetId?: string | null;
  details: Record<string, unknown>;
  createdAt: string;
}

export type ActionColor =
  | 'red'
  | 'amber'
  | 'orange'
  | 'purple'
  | 'blue'
  | 'emerald'
  | 'slate'
  | 'pink';

export type ActionIconName =
  | 'user-x'
  | 'clock'
  | 'shield-alert'
  | 'book-x'
  | 'mail-warning'
  | 'award'
  | 'message-circle'
  | 'calendar'
  | 'file-warning'
  | 'heart-handshake';

export interface Student {
  id: string;
  codeMassar: string;
  fullNameFr: string;
  fullNameAr: string;
  className: string;
  level?: string;
  gender?: string;
  birthDate?: string;
  guardianName?: string;
  phoneRaw: string;
  phoneNormalized: string;
  phoneMasked?: string;
  phoneSecondary?: string;
  phoneStatus: 'valid' | 'missing' | 'invalid' | 'landline';
  updatedByName?: string;
  updatedAt: string;
}

export interface ActionType {
  id: string;
  labelFr: string;
  labelAr: string;
  color: ActionColor;
  icon: ActionIconName;
  templateFr: string;
  templateAr: string;
  enabled: boolean;
  isDefault?: boolean;
  sortOrder?: number;
}

export interface DraftSelection {
  actionIds: string[];
  note: string;
  date: string; // YYYY-MM-DD
  sentAt?: string;
  updatedByName?: string;
  updatedAt?: string;
}

export interface MessageLog {
  id: string;
  studentId: string;
  studentName: string;
  codeMassar: string;
  className: string;
  phone: string;
  phoneMasked?: string;
  actionIds: string[];
  actionLabelsFr: string[];
  actionLabelsAr: string[];
  language: MessageLang;
  messageText: string;
  note: string;
  dateRef: string;
  sentAt: string;
  sender: string;
  senderName?: string;
}

export interface AppSettings {
  uiLang: UiLang;
  defaultMessageLang: MessageLang;
  schoolNameFr: string;
  schoolNameAr: string;
  senderNameFr: string;
  senderNameAr: string;
  whatsappMode: WhatsAppMode;
  includeGreeting: boolean;
  lastImportFileName?: string;
  lastImportDate?: string;
}

export interface AppData {
  version: number;
  students: Student[];
  actions: ActionType[];
  logs: MessageLog[];
  settings: AppSettings;
  drafts: Record<string, DraftSelection>;
}

export type MappingField =
  | 'codeMassar'
  | 'fullNameFr'
  | 'fullNameAr'
  | 'lastNameFr'
  | 'firstNameFr'
  | 'lastNameAr'
  | 'firstNameAr'
  | 'className'
  | 'level'
  | 'phone'
  | 'phone2'
  | 'guardianName'
  | 'gender'
  | 'birthDate';

export type ColumnMapping = Partial<Record<MappingField, number>>;

export interface SheetMetadata {
  className?: string;
  level?: string;
  schoolName?: string;
  schoolYear?: string;
}

export interface ParsedSheet {
  sheetName: string;
  rows: string[][];
  headerRowIndex: number;
  headers: string[];
  metadata: SheetMetadata;
  autoMapping: ColumnMapping;
  estimatedStudentCount: number;
  selected: boolean;
}

export type ActiveTab =
  | 'dashboard'
  | 'import'
  | 'templates'
  | 'history'
  | 'users'
  | 'settings';
