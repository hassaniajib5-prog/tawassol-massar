import type {
  ActionType,
  AppSettings,
  AuditLogEntry,
  DraftSelection,
  MessageLog,
  PermissionKey,
  Student,
  UserPermissions,
  UserProfile,
} from '../types';
import { maskPhoneDisplay } from './phone';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, supabase } from './supabaseClient';

export function hasPermission(profile: UserProfile | null, key: PermissionKey): boolean {
  if (!profile || !profile.isActive) return false;
  if (profile.isDirector) return true;
  return Boolean(profile[key]);
}

function mapProfile(row: Record<string, unknown>): UserProfile {
  return {
    id: String(row.id),
    schoolId: String(row.school_id ?? ''),
    email: String(row.email ?? ''),
    fullName: String(row.full_name ?? ''),
    jobTitle: String(row.job_title ?? ''),
    isDirector: Boolean(row.is_director),
    isActive: Boolean(row.is_active),
    can_view_students: Boolean(row.can_view_students),
    can_check_actions: Boolean(row.can_check_actions),
    can_send_whatsapp: Boolean(row.can_send_whatsapp),
    can_view_full_phone: Boolean(row.can_view_full_phone),
    can_edit_phone: Boolean(row.can_edit_phone),
    can_import_massar: Boolean(row.can_import_massar),
    can_delete_students: Boolean(row.can_delete_students),
    can_manage_templates: Boolean(row.can_manage_templates),
    can_view_history: Boolean(row.can_view_history),
    can_export_history: Boolean(row.can_export_history),
    can_delete_logs: Boolean(row.can_delete_logs),
    can_manage_settings: Boolean(row.can_manage_settings),
    can_manage_users: Boolean(row.can_manage_users),
    createdAt: String(row.created_at ?? ''),
    updatedAt: String(row.updated_at ?? ''),
  };
}

export async function callAdminUsersFunction<T = Record<string, unknown>>(
  body: Record<string, unknown>,
  requireAuth = true
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    apikey: SUPABASE_PUBLISHABLE_KEY,
  };

  if (requireAuth) {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new Error('Session expired');
    headers.Authorization = `Bearer ${token}`;
  } else {
    headers.Authorization = `Bearer ${SUPABASE_PUBLISHABLE_KEY}`;
  }

  const res = await fetch(`${SUPABASE_URL}/functions/v1/admin-users`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(String((payload as { error?: string }).error || `HTTP ${res.status}`));
  }
  return payload as T;
}

export async function registerSchoolAccount(params: {
  email: string;
  password: string;
  fullName: string;
  schoolNameAr: string;
  schoolNameFr: string;
}): Promise<void> {
  await callAdminUsersFunction(
    {
      action: 'register_school',
      email: params.email,
      password: params.password,
      full_name: params.fullName,
      school_name_ar: params.schoolNameAr,
      school_name_fr: params.schoolNameFr,
    },
    false
  );
}

export async function fetchCurrentProfile(userId: string): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  if (error || !data) return null;
  return mapProfile(data as Record<string, unknown>);
}

export async function fetchAllProfiles(): Promise<UserProfile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('is_director', { ascending: false })
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []).map((r) => mapProfile(r as Record<string, unknown>));
}

export async function createStaffUser(params: {
  email: string;
  password: string;
  fullName: string;
  jobTitle: string;
  isDirector?: boolean;
  permissions: UserPermissions;
}): Promise<UserProfile> {
  const res = await callAdminUsersFunction<{ profile: Record<string, unknown> }>({
    action: 'create_user',
    email: params.email,
    password: params.password,
    full_name: params.fullName,
    job_title: params.jobTitle,
    is_director: Boolean(params.isDirector),
    permissions: params.permissions,
  });
  return mapProfile(res.profile);
}

export async function updateStaffUser(params: {
  userId: string;
  fullName?: string;
  jobTitle?: string;
  isActive?: boolean;
  isDirector?: boolean;
  permissions?: UserPermissions;
}): Promise<UserProfile> {
  const res = await callAdminUsersFunction<{ profile: Record<string, unknown> }>({
    action: 'update_user',
    user_id: params.userId,
    full_name: params.fullName,
    job_title: params.jobTitle,
    is_active: params.isActive,
    is_director: params.isDirector,
    permissions: params.permissions,
  });
  return mapProfile(res.profile);
}

export async function resetStaffPassword(userId: string, password: string): Promise<void> {
  await callAdminUsersFunction({
    action: 'reset_password',
    user_id: userId,
    password,
  });
}

export async function deleteStaffUser(userId: string): Promise<void> {
  await callAdminUsersFunction({
    action: 'delete_user',
    user_id: userId,
  });
}

export async function fetchAuditLogs(): Promise<AuditLogEntry[]> {
  const { data, error } = await supabase
    .from('audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: Number(row.id),
    actorId: row.actor_id,
    actorName: String(row.actor_name ?? ''),
    action: String(row.action ?? ''),
    targetType: String(row.target_type ?? ''),
    targetId: row.target_id,
    details: (row.details as Record<string, unknown>) ?? {},
    createdAt: String(row.created_at ?? ''),
  }));
}

export async function writeAuditLog(
  actor: UserProfile,
  action: string,
  targetType: string,
  targetId: string | null,
  details: Record<string, unknown> = {}
): Promise<void> {
  await supabase.from('audit_logs').insert({
    school_id: actor.schoolId,
    actor_id: actor.id,
    actor_name: actor.fullName,
    action,
    target_type: targetType,
    target_id: targetId,
    details,
  });
}

export async function fetchStudentsWithContacts(profile: UserProfile): Promise<Student[]> {
  const { data: studentRows, error: sErr } = await supabase
    .from('students')
    .select('*')
    .order('class_name', { ascending: true })
    .order('full_name_ar', { ascending: true });
  if (sErr) throw sErr;

  const canReadContacts =
    hasPermission(profile, 'can_view_full_phone') ||
    hasPermission(profile, 'can_send_whatsapp') ||
    hasPermission(profile, 'can_edit_phone') ||
    hasPermission(profile, 'can_import_massar');

  const contactMap = new Map<
    string,
    { phone_raw: string; phone_normalized: string; phone_secondary: string | null }
  >();

  if (canReadContacts && (studentRows?.length ?? 0) > 0) {
    const { data: contactRows } = await supabase.from('student_contacts').select('*');
    for (const c of contactRows ?? []) {
      contactMap.set(String(c.student_id), {
        phone_raw: String(c.phone_raw ?? ''),
        phone_normalized: String(c.phone_normalized ?? ''),
        phone_secondary: c.phone_secondary ? String(c.phone_secondary) : null,
      });
    }
  }

  return (studentRows ?? []).map((row) => {
    const contact = contactMap.get(String(row.id));
    return {
      id: String(row.id),
      codeMassar: String(row.code_massar ?? ''),
      fullNameFr: String(row.full_name_fr ?? ''),
      fullNameAr: String(row.full_name_ar ?? ''),
      className: String(row.class_name ?? ''),
      level: row.level ? String(row.level) : undefined,
      gender: row.gender ? String(row.gender) : undefined,
      birthDate: row.birth_date ? String(row.birth_date) : undefined,
      guardianName: row.guardian_name ? String(row.guardian_name) : undefined,
      phoneRaw: contact?.phone_raw ?? '',
      phoneNormalized: contact?.phone_normalized ?? '',
      phoneMasked: String(row.phone_masked ?? ''),
      phoneSecondary: contact?.phone_secondary ?? undefined,
      phoneStatus: (row.phone_status as Student['phoneStatus']) ?? 'missing',
      updatedByName: row.updated_by_name ? String(row.updated_by_name) : undefined,
      updatedAt: String(row.updated_at ?? ''),
    };
  });
}

export async function upsertStudentsBatch(
  students: Student[],
  actor: UserProfile,
  replaceAll: boolean,
  fileName: string
): Promise<Student[]> {
  if (replaceAll) {
    await supabase.from('daily_drafts').delete().eq('school_id', actor.schoolId);
    await supabase.from('student_contacts').delete().eq('school_id', actor.schoolId);
    await supabase.from('students').delete().eq('school_id', actor.schoolId);
  }

  // Scope student IDs to schoolId so two schools importing the same Code Massar never collide
  const prefix = `${actor.schoolId.slice(0, 8)}_`;
  const scopedStudents = students.map((s) => ({
    ...s,
    id: s.id.startsWith(prefix) ? s.id : `${prefix}${s.id}`,
  }));

  const chunkSize = 200;
  for (let i = 0; i < scopedStudents.length; i += chunkSize) {
    const chunk = scopedStudents.slice(i, i + chunkSize);

    const studentPayload = chunk.map((s) => ({
      id: s.id,
      school_id: actor.schoolId,
      code_massar: s.codeMassar,
      full_name_fr: s.fullNameFr,
      full_name_ar: s.fullNameAr,
      class_name: s.className,
      level: s.level ?? null,
      gender: s.gender ?? null,
      birth_date: s.birthDate ?? null,
      guardian_name: s.guardianName ?? null,
      phone_masked: s.phoneMasked || maskPhoneDisplay(s.phoneNormalized, s.phoneRaw),
      phone_status: s.phoneStatus,
      updated_by: actor.id,
      updated_by_name: actor.fullName,
      updated_at: new Date().toISOString(),
    }));

    const { error: sErr } = await supabase
      .from('students')
      .upsert(studentPayload, { onConflict: 'id' });
    if (sErr) throw sErr;

    const contactPayload = chunk.map((s) => ({
      student_id: s.id,
      school_id: actor.schoolId,
      phone_raw: s.phoneRaw,
      phone_normalized: s.phoneNormalized,
      phone_secondary: s.phoneSecondary ?? null,
      updated_at: new Date().toISOString(),
    }));

    const { error: cErr } = await supabase
      .from('student_contacts')
      .upsert(contactPayload, { onConflict: 'student_id' });
    if (cErr) throw cErr;
  }

  await writeAuditLog(actor, 'IMPORT_MASSAR', 'students', null, {
    file_name: fileName,
    count: scopedStudents.length,
    mode: replaceAll ? 'replace' : 'merge',
  });

  return scopedStudents;
}

export async function updateStudentPhoneCloud(
  studentId: string,
  parsed: { raw: string; normalized: string; secondary?: string; status: Student['phoneStatus'] },
  actor: UserProfile
): Promise<void> {
  const masked = maskPhoneDisplay(parsed.normalized, parsed.raw);
  const now = new Date().toISOString();

  const { error: sErr } = await supabase
    .from('students')
    .update({
      phone_masked: masked,
      phone_status: parsed.status,
      updated_by: actor.id,
      updated_by_name: actor.fullName,
      updated_at: now,
    })
    .eq('id', studentId)
    .eq('school_id', actor.schoolId);
  if (sErr) throw sErr;

  const { error: cErr } = await supabase.from('student_contacts').upsert({
    student_id: studentId,
    school_id: actor.schoolId,
    phone_raw: parsed.raw,
    phone_normalized: parsed.normalized,
    phone_secondary: parsed.secondary ?? null,
    updated_at: now,
  });
  if (cErr) throw cErr;

  await writeAuditLog(actor, 'UPDATE_PHONE', 'student', studentId, {
    phone_status: parsed.status,
  });
}

export async function deleteStudentCloud(studentId: string, studentName: string, actor: UserProfile) {
  const { error } = await supabase.from('students').delete().eq('id', studentId);
  if (error) throw error;
  await writeAuditLog(actor, 'DELETE_STUDENT', 'student', studentId, {
    student_name: studentName,
  });
}

export async function deleteClassCloud(className: string, count: number, actor: UserProfile) {
  const { error } = await supabase.from('students').delete().eq('class_name', className);
  if (error) throw error;
  await writeAuditLog(actor, 'DELETE_CLASS', 'class', className, { count });
}

export async function fetchActionTypes(): Promise<ActionType[]> {
  const { data, error } = await supabase
    .from('action_types')
    .select('*')
    .order('sort_order', { ascending: true });
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: String(row.id),
    labelFr: String(row.label_fr ?? ''),
    labelAr: String(row.label_ar ?? ''),
    color: (row.color as ActionType['color']) ?? 'blue',
    icon: (row.icon as ActionType['icon']) ?? 'message-circle',
    templateFr: String(row.template_fr ?? ''),
    templateAr: String(row.template_ar ?? ''),
    enabled: Boolean(row.enabled),
    isDefault: Boolean(row.is_default),
    sortOrder: Number(row.sort_order ?? 0),
  }));
}

export async function syncActionTypesCloud(actions: ActionType[], actor: UserProfile) {
  const { data: existing } = await supabase.from('action_types').select('id');
  const nextIds = new Set(actions.map((a) => a.id));
  const toDelete = (existing ?? [])
    .map((r) => String(r.id))
    .filter((id) => !nextIds.has(id));

  if (toDelete.length > 0) {
    await supabase
      .from('action_types')
      .delete()
      .eq('school_id', actor.schoolId)
      .in('id', toDelete);
  }

  const payload = actions.map((a, idx) => ({
    id: a.id,
    school_id: actor.schoolId,
    label_fr: a.labelFr,
    label_ar: a.labelAr,
    color: a.color,
    icon: a.icon,
    template_fr: a.templateFr,
    template_ar: a.templateAr,
    enabled: a.enabled,
    is_default: Boolean(a.isDefault),
    sort_order: idx + 1,
    updated_at: new Date().toISOString(),
  }));

  const { error } = await supabase
    .from('action_types')
    .upsert(payload, { onConflict: 'school_id,id' });
  if (error) throw error;
  await writeAuditLog(actor, 'UPDATE_TEMPLATES', 'action_types', null, {
    count: actions.length,
  });
}

export async function fetchDailyDrafts(): Promise<Record<string, DraftSelection>> {
  const { data, error } = await supabase.from('daily_drafts').select('*');
  if (error) throw error;
  const map: Record<string, DraftSelection> = {};
  for (const row of data ?? []) {
    map[String(row.student_id)] = {
      actionIds: Array.isArray(row.action_ids) ? row.action_ids.map(String) : [],
      note: String(row.note ?? ''),
      date: String(row.date_ref ?? ''),
      sentAt: row.sent_at ? String(row.sent_at) : undefined,
      updatedByName: row.updated_by_name ? String(row.updated_by_name) : undefined,
      updatedAt: row.updated_at ? String(row.updated_at) : undefined,
    };
  }
  return map;
}

export async function upsertDraftCloud(
  studentId: string,
  draft: DraftSelection,
  actor: UserProfile
) {
  const { error } = await supabase.from('daily_drafts').upsert(
    {
      student_id: studentId,
      school_id: actor.schoolId,
      action_ids: draft.actionIds,
      note: draft.note,
      date_ref: draft.date,
      sent_at: draft.sentAt ?? null,
      updated_by: actor.id,
      updated_by_name: actor.fullName,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'student_id' }
  );
  if (error) throw error;
}

export async function deleteDraftCloud(studentId: string) {
  await supabase.from('daily_drafts').delete().eq('student_id', studentId);
}

export async function clearAllDraftsCloud(actor: UserProfile) {
  await supabase.from('daily_drafts').delete().eq('school_id', actor.schoolId);
  await writeAuditLog(actor, 'CLEAR_DRAFTS', 'daily_drafts', null, {});
}

export async function fetchMessageLogs(profile: UserProfile): Promise<MessageLog[]> {
  if (!hasPermission(profile, 'can_view_history')) return [];
  const { data, error } = await supabase
    .from('message_logs')
    .select('*')
    .order('sent_at', { ascending: false })
    .limit(500);
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: String(row.id),
    studentId: String(row.student_id ?? ''),
    studentName: String(row.student_name ?? ''),
    codeMassar: String(row.code_massar ?? ''),
    className: String(row.class_name ?? ''),
    phone: String(row.phone_normalized ?? ''),
    phoneMasked: String(row.phone_masked ?? ''),
    actionIds: Array.isArray(row.action_ids) ? row.action_ids.map(String) : [],
    actionLabelsFr: Array.isArray(row.action_labels_fr) ? row.action_labels_fr.map(String) : [],
    actionLabelsAr: Array.isArray(row.action_labels_ar) ? row.action_labels_ar.map(String) : [],
    language: (row.language as MessageLog['language']) ?? 'ar',
    messageText: String(row.message_text ?? ''),
    note: String(row.note ?? ''),
    dateRef: String(row.date_ref ?? ''),
    sentAt: String(row.sent_at ?? ''),
    sender: String(row.sender_signature ?? ''),
    senderName: String(row.sender_name ?? ''),
  }));
}

export async function insertMessageLogCloud(log: MessageLog, actor: UserProfile) {
  const { error } = await supabase.from('message_logs').insert({
    id: log.id,
    school_id: actor.schoolId,
    student_id: log.studentId,
    student_name: log.studentName,
    code_massar: log.codeMassar,
    class_name: log.className,
    phone_masked: log.phoneMasked || maskPhoneDisplay(log.phone),
    phone_normalized: log.phone,
    action_ids: log.actionIds,
    action_labels_fr: log.actionLabelsFr,
    action_labels_ar: log.actionLabelsAr,
    language: log.language,
    message_text: log.messageText,
    note: log.note,
    date_ref: log.dateRef,
    sent_at: log.sentAt,
    sent_by: actor.id,
    sender_name: actor.fullName,
    sender_signature: log.sender,
  });
  if (error) throw error;

  await writeAuditLog(actor, 'SEND_WHATSAPP', 'student', log.studentId, {
    student_name: log.studentName,
    class_name: log.className,
    actions: log.actionLabelsAr,
  });
}

export async function deleteMessageLogCloud(id: string, actor: UserProfile) {
  const { error } = await supabase.from('message_logs').delete().eq('id', id);
  if (error) throw error;
  await writeAuditLog(actor, 'DELETE_LOG', 'message_log', id, {});
}

export async function clearMessageLogsCloud(actor: UserProfile) {
  const { error } = await supabase.from('message_logs').delete().eq('school_id', actor.schoolId);
  if (error) throw error;
  await writeAuditLog(actor, 'CLEAR_LOGS', 'message_logs', null, {});
}

export async function fetchAppSettings(
  currentUiLang: AppSettings['uiLang'],
  schoolId: string
): Promise<AppSettings> {
  const { data } = await supabase.from('schools').select('*').eq('id', schoolId).single();
  return {
    uiLang: currentUiLang,
    defaultMessageLang: currentUiLang,
    schoolNameFr: String(data?.name_fr ?? 'Etablissement Scolaire'),
    schoolNameAr: String(data?.name_ar ?? 'المؤسسة التعليمية'),
    senderNameFr: String(data?.sender_name_fr ?? 'La Direction'),
    senderNameAr: String(data?.sender_name_ar ?? 'إدارة المؤسسة'),
    whatsappMode: (data?.whatsapp_mode as AppSettings['whatsappMode']) ?? 'wa_me',
    includeGreeting: true,
    lastImportFileName: data?.last_import_file_name ? String(data.last_import_file_name) : undefined,
    lastImportDate: data?.last_import_date ? String(data.last_import_date) : undefined,
  };
}

export async function updateAppSettingsCloud(
  patch: Partial<AppSettings>,
  actor: UserProfile
) {
  const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.schoolNameFr !== undefined) payload.name_fr = patch.schoolNameFr;
  if (patch.schoolNameAr !== undefined) payload.name_ar = patch.schoolNameAr;
  if (patch.senderNameFr !== undefined) payload.sender_name_fr = patch.senderNameFr;
  if (patch.senderNameAr !== undefined) payload.sender_name_ar = patch.senderNameAr;
  if (patch.whatsappMode !== undefined) payload.whatsapp_mode = patch.whatsappMode;
  if (patch.lastImportFileName !== undefined) payload.last_import_file_name = patch.lastImportFileName;
  if (patch.lastImportDate !== undefined) payload.last_import_date = patch.lastImportDate;

  if (Object.keys(payload).length <= 1) return;
  const { error } = await supabase.from('schools').update(payload).eq('id', actor.schoolId);
  if (error) throw error;
  await writeAuditLog(actor, 'UPDATE_SETTINGS', 'school', actor.schoolId, {});
}
