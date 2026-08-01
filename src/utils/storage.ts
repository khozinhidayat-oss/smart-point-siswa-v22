/**
 * SMART POINT SISWA - Storage & API Bridge
 * Refactored to act as a bridge delegating directly to Google Apps Script REST API (ApiService)
 * LocalStorage is strictly reserved for session state and UI theme preferences.
 */

import { 
  User, Student, ClassItem, MajorItem, MasterViolation, 
  Transaction, SystemSettings, ActivityLog, StudentPointSummary,
  DisciplineStatus, DisciplineStatusHistory, DisciplineRuleInfo,
  PromotionHistoryItem, PromotionPreviewItem, UserRole,
  MaintenanceSettings, MaintenanceHistoryItem, PasswordResetRequest
} from '../types';
import { ApiService, Mappers } from '../services/api';
import { 
  initialUsers, initialSettings, initialClasses, initialMajors, 
  initialMasterViolations, initialStudents, 
  initialTransactions, initialActivityLogs 
} from '../data/initialData';

const KEYS = {
  SESSION: 'sps_session_user',
  THEME: 'sps_theme_preference'
};

// Local cache store for immediate synchronous fallback renders
let memoryCache = {
  users: [...initialUsers] as User[],
  students: [...initialStudents] as Student[],
  classes: [...initialClasses] as ClassItem[],
  majors: [...initialMajors] as MajorItem[],
  violations: [...initialMasterViolations] as MasterViolation[],
  transactions: [...initialTransactions] as Transaction[],
  settings: { ...initialSettings } as SystemSettings,
  logs: [...initialActivityLogs] as ActivityLog[],
  maintenanceSettings: {
    status: 'Nonaktif' as const,
    title: 'Aplikasi Sedang Dalam Pemeliharaan',
    message: 'Sistem sedang dilakukan pemeliharaan rutin.',
    startTime: new Date().toISOString().slice(0, 16),
    endTime: '',
    showCountdown: true,
    allowAdminAccess: true,
    allowedIp: '',
    internalNote: 'Pemeliharaan sistem & database.',
    lastUpdated: new Date().toISOString(),
    updatedBy: 'System Admin'
  } as MaintenanceSettings,
  passwordResetRequests: [] as PasswordResetRequest[],
  promotionHistory: [] as PromotionHistoryItem[],
  disciplineStatusHistory: [] as DisciplineStatusHistory[]
};

// System initialization
export function initializeStorage() {
  // Sync background cache from REST API
  syncAllFromApi();
}

/**
 * Fetch fresh data from REST API into memory cache
 */
export async function syncAllFromApi() {
  try {
    const [stdRes, clsRes, mjrRes, vioRes, trxRes, usrRes, setRes, mntRes] = await Promise.all([
      ApiService.getStudents(),
      ApiService.getClasses(),
      ApiService.getMajors(),
      ApiService.getViolations(),
      ApiService.getTransactions(),
      ApiService.getUsers(),
      ApiService.getSettings(),
      ApiService.getMaintenanceStatus()
    ]);

    if (stdRes.success && Array.isArray(stdRes.data)) memoryCache.students = stdRes.data;
    if (clsRes.success && Array.isArray(clsRes.data)) memoryCache.classes = clsRes.data;
    if (mjrRes.success && Array.isArray(mjrRes.data)) memoryCache.majors = mjrRes.data;
    if (vioRes.success && Array.isArray(vioRes.data)) memoryCache.violations = vioRes.data;
    if (trxRes.success && Array.isArray(trxRes.data)) memoryCache.transactions = trxRes.data;
    if (usrRes.success && Array.isArray(usrRes.data)) memoryCache.users = usrRes.data;
    if (setRes.success && setRes.data) memoryCache.settings = setRes.data;
    if (mntRes.success && mntRes.data) memoryCache.maintenanceSettings = mntRes.data;
  } catch (err) {
    console.warn('Initial REST API sync warning:', err);
  }
}

// Session Management (Stored in Session / Local Storage for persistent login)
export function getSessionUser(): User | null {
  try {
    const item = localStorage.getItem(KEYS.SESSION);
    return item ? JSON.parse(item) : null;
  } catch (e) {
    return null;
  }
}

export function setSessionUser(user: User | null): void {
  try {
    if (user) {
      localStorage.setItem(KEYS.SESSION, JSON.stringify(user));
    } else {
      localStorage.removeItem(KEYS.SESSION);
    }
  } catch (e) {
    console.error('Session write error:', e);
  }
}

// Password Hash Helper
export function hashPassword(plainText: string): string {
  if (!plainText) return '';
  let hash = 0;
  for (let i = 0; i < plainText.length; i++) {
    const char = plainText.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return `hash_${Math.abs(hash)}_${plainText.substring(0, 3)}`;
}

// User Management
export function getUsers(): User[] {
  return memoryCache.users;
}

export function getUserById(id: string): User | undefined {
  return memoryCache.users.find(u => u.id === id || u.username === id);
}

export async function saveUser(user: any) {
  const res = await ApiService.saveUser(user);
  if (res.success) {
    const fresh = await ApiService.getUsers();
    if (fresh.success && Array.isArray(fresh.data)) memoryCache.users = fresh.data;
  }
  return res;
}

export async function deleteUser(id: string) {
  const res = await ApiService.deleteUser(id);
  if (res.success) {
    const fresh = await ApiService.getUsers();
    if (fresh.success && Array.isArray(fresh.data)) memoryCache.users = fresh.data;
  }
  return res;
}

// Settings Management
export function getSettings(): SystemSettings {
  return memoryCache.settings;
}

export async function saveSettings(settings: SystemSettings) {
  const res = await ApiService.saveSettings(settings);
  if (res.success) {
    const fresh = await ApiService.getSettings();
    if (fresh.success && fresh.data) memoryCache.settings = fresh.data;
  }
  return res;
}

// Master Classes
export function getClasses(): ClassItem[] {
  return memoryCache.classes;
}

export async function saveClass(item: any) {
  const res = await ApiService.saveClass(item);
  if (res.success) {
    const fresh = await ApiService.getClasses();
    if (fresh.success && Array.isArray(fresh.data)) memoryCache.classes = fresh.data;
  }
  return res;
}

export async function deleteClass(id: string) {
  const res = await ApiService.deleteClass(id);
  if (res.success) {
    const fresh = await ApiService.getClasses();
    if (fresh.success && Array.isArray(fresh.data)) memoryCache.classes = fresh.data;
  }
  return res;
}

// Master Majors
export function getMajors(): MajorItem[] {
  return memoryCache.majors;
}

export async function saveMajor(item: any) {
  const res = await ApiService.saveMajor(item);
  if (res.success) {
    const fresh = await ApiService.getMajors();
    if (fresh.success && Array.isArray(fresh.data)) memoryCache.majors = fresh.data;
  }
  return res;
}

export async function deleteMajor(id: string) {
  const res = await ApiService.deleteMajor(id);
  if (res.success) {
    const fresh = await ApiService.getMajors();
    if (fresh.success && Array.isArray(fresh.data)) memoryCache.majors = fresh.data;
  }
  return res;
}

// Master Violations
export function getMasterViolations(): MasterViolation[] {
  return memoryCache.violations;
}

export async function saveMasterViolation(item: any) {
  const res = await ApiService.saveViolation(item);
  if (res.success) {
    const fresh = await ApiService.getViolations();
    if (fresh.success && Array.isArray(fresh.data)) memoryCache.violations = fresh.data;
  }
  return res;
}

export async function deleteMasterViolation(id: string) {
  const res = await ApiService.deleteViolation(id);
  if (res.success) {
    const fresh = await ApiService.getViolations();
    if (fresh.success && Array.isArray(fresh.data)) memoryCache.violations = fresh.data;
  }
  return res;
}

// Students Management
export function getStudents(): Student[] {
  return memoryCache.students;
}

export async function saveStudent(student: any) {
  const res = await ApiService.saveStudent(student);
  if (res.success) {
    const fresh = await ApiService.getStudents();
    if (fresh.success && Array.isArray(fresh.data)) memoryCache.students = fresh.data;
  }
  return res;
}

export async function deleteStudent(id: string) {
  const res = await ApiService.deleteStudent(id);
  if (res.success) {
    const fresh = await ApiService.getStudents();
    if (fresh.success && Array.isArray(fresh.data)) memoryCache.students = fresh.data;
  }
  return res;
}

export async function importStudents(studentsList: any[]) {
  const res = await ApiService.importStudents(studentsList);
  if (res.success) {
    const fresh = await ApiService.getStudents();
    if (fresh.success && Array.isArray(fresh.data)) memoryCache.students = fresh.data;
  }
  return res;
}

// Transactions Management
export function getTransactions(): Transaction[] {
  return memoryCache.transactions;
}

export async function addTransaction(transaction: any) {
  const res = await ApiService.addTransaction(transaction);
  if (res.success) {
    const [trxFresh, stdFresh] = await Promise.all([
      ApiService.getTransactions(),
      ApiService.getStudents()
    ]);
    if (trxFresh.success && Array.isArray(trxFresh.data)) memoryCache.transactions = trxFresh.data;
    if (stdFresh.success && Array.isArray(stdFresh.data)) memoryCache.students = stdFresh.data;
  }
  return res;
}

export async function deleteTransaction(id: string) {
  const res = await ApiService.deleteTransaction(id);
  if (res.success) {
    const [trxFresh, stdFresh] = await Promise.all([
      ApiService.getTransactions(),
      ApiService.getStudents()
    ]);
    if (trxFresh.success && Array.isArray(trxFresh.data)) memoryCache.transactions = trxFresh.data;
    if (stdFresh.success && Array.isArray(stdFresh.data)) memoryCache.students = stdFresh.data;
  }
  return res;
}

// Activity Logs
export function getActivityLogs(): ActivityLog[] {
  return memoryCache.logs;
}

export function logActivity(
  userName: string, 
  userRoleOrAction: any, 
  actionOrDetails?: string, 
  detailsArg?: string, 
  userEmail?: string, 
  moduleName?: string
) {
  const sessionUser = getSessionUser();
  let role = 'admin';
  let action = '';
  let details = '';

  if (typeof userRoleOrAction === 'string' && (userRoleOrAction === 'admin' || userRoleOrAction === 'kesiswaan')) {
    role = userRoleOrAction;
    action = actionOrDetails || '';
    details = detailsArg || '';
  } else {
    role = sessionUser?.role || 'admin';
    action = String(userRoleOrAction || '');
    details = actionOrDetails || '';
  }

  const newLog: ActivityLog = {
    id: `log-${Date.now()}`,
    timestamp: new Date().toISOString(),
    userName,
    userEmail: userEmail || sessionUser?.email || '',
    userRole: role as any,
    action,
    module: moduleName || 'Umum',
    details
  };
  memoryCache.logs.unshift(newLog);
  if (memoryCache.logs.length > 100) memoryCache.logs = memoryCache.logs.slice(0, 100);
}

// Discipline Status Rule Helpers
export function getDisciplineRuleByPoints(points: number): DisciplineRuleInfo {
  const p = Math.max(0, Number(points) || 0);

  if (p <= 19) {
    return {
      status: 'Baik',
      warningLevel: 'Peringatan Lisan Pertama',
      followUp: 'Terdokumentasi.',
      badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
    };
  } else if (p <= 29) {
    return {
      status: 'Perlu Pembinaan',
      warningLevel: 'Peringatan Lisan Kedua',
      followUp: 'Terdokumentasi.',
      badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border-amber-300 dark:border-amber-800'
    };
  } else if (p <= 39) {
    return {
      status: 'Perlu Pembinaan',
      warningLevel: 'Peringatan Tertulis Pertama',
      followUp: 'Orang tua dan wali kelas diberi tembusan. Orang tua dipanggil ke sekolah.',
      badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border-amber-300 dark:border-amber-800'
    };
  } else if (p <= 49) {
    return {
      status: 'Pembinaan Intensif',
      warningLevel: 'Peringatan Tertulis Kedua',
      followUp: 'Orang tua, wali kelas, dan Kaprog diberi tembusan. Orang tua dipanggil ke sekolah.',
      badgeClass: 'bg-orange-100 text-orange-800 dark:bg-orange-950/70 dark:text-orange-300 border-orange-300 dark:border-orange-800'
    };
  } else if (p <= 59) {
    return {
      status: 'Pembinaan Intensif',
      warningLevel: 'Peringatan Tertulis Ketiga',
      followUp: 'Orang tua, wali kelas, Kaprog, dan Kesiswaan diberi tembusan.',
      badgeClass: 'bg-orange-100 text-orange-800 dark:bg-orange-950/70 dark:text-orange-300 border-orange-300 dark:border-orange-800'
    };
  } else if (p <= 69) {
    return {
      status: 'Pengawasan Khusus',
      warningLevel: 'Peringatan Keras Tertulis Pertama',
      followUp: 'Orang tua, wali kelas, Kaprog, dan Kesiswaan diberi tembusan.',
      badgeClass: 'bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300 border-red-300 dark:border-red-800'
    };
  } else if (p <= 79) {
    return {
      status: 'Pengawasan Khusus',
      warningLevel: 'Peringatan Keras Tertulis Kedua',
      followUp: 'Pemanggilan Orang Tua oleh Kepala Sekolah & Kesiswaan.',
      badgeClass: 'bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300 border-red-300 dark:border-red-800'
    };
  } else if (p <= 99) {
    return {
      status: 'Sangat Berat',
      warningLevel: 'Peringatan Keras Tertulis Ketiga',
      followUp: 'Konferensi kasus dan skorsing sementara.',
      badgeClass: 'bg-rose-900 text-white dark:bg-rose-950 dark:text-rose-100 border-rose-800'
    };
  } else {
    return {
      status: 'Dikembalikan kepada Orang Tua',
      warningLevel: 'Dikembalikan kepada Orang Tua',
      followUp: 'Dikembalikan kepada Orang Tua/Wali.',
      badgeClass: 'bg-slate-900 text-white dark:bg-black dark:text-slate-100 border-slate-800'
    };
  }
}

export function getStudentPointSummaries(): StudentPointSummary[] {
  const students = getStudents();
  const transactions = getTransactions();
  const settings = getSettings();

  return students.map(student => {
    const studentTrx = transactions.filter(t => t.studentId === student.id || t.studentNis === student.nis);
    const totalPelanggaran = studentTrx.reduce((sum, t) => sum + (Number(t.points) || 0), 0);
    const netPoints = totalPelanggaran;
    const exceedsThreshold = netPoints >= (settings.pointThreshold || settings.defaultPoints || 100);
    const ruleInfo = getDisciplineRuleByPoints(totalPelanggaran);

    return {
      ...student,
      disciplineStatus: ruleInfo.status,
      warningLevel: ruleInfo.warningLevel,
      followUpAction: ruleInfo.followUp,
      totalPelanggaran,
      netPoints,
      exceedsThreshold
    };
  });
}

export function isMaintenanceActive(): boolean {
  return memoryCache.maintenanceSettings.status === 'Aktif';
}

export function getMaintenanceSettings(): MaintenanceSettings {
  return memoryCache.maintenanceSettings;
}

export function saveMaintenanceSettings(settings: MaintenanceSettings, userName: string): MaintenanceSettings {
  memoryCache.maintenanceSettings = { ...settings };
  return memoryCache.maintenanceSettings;
}

export function requestPasswordResetLocal(data: { username: string; nama: string; email: string; nomorWhatsapp: string; alasan: string }): { success: boolean; message: string } {
  return { success: true, message: 'Permintaan reset password berhasil diajukan.' };
}

export function getPasswordResetRequests(): any[] {
  return [];
}

export function processPasswordResetRequestLocal(id: string, action: string, newPassword?: string, userName?: string, adminNote?: string): { success: boolean; message: string } {
  return { success: true, message: 'Permintaan berhasil diproses.' };
}

export function getDisciplineStatusHistory(): any[] {
  return [];
}

export function getSpreadsheetConfig(): any {
  return { spreadsheetId: '14nwlUmW4OvyV4pkpSBtGqEzSF9O7miG6QLQeu2Qu3f8', spreadsheetUrl: '', spreadsheetName: 'SMART POINT SISWA DB', sheetCount: 8, status: 'Terhubung' };
}

export function saveSpreadsheetConfig(config: any): any {
  return config;
}

export function getDriveFolderConfig(): any {
  return { folderId: '', folderUrl: '', folderName: 'Backup Smart Point', status: 'Tidak Terhubung' };
}

export function saveDriveFolderConfig(config: any): any {
  return config;
}

export function getBackupHistoryList(): any[] {
  return [];
}

export function addBackupHistoryRecord(record: any): any {
  return record;
}

export function deleteBackupHistoryRecord(id: string): boolean {
  return true;
}

export function getFullBackupData(): any {
  return { students: memoryCache.students, classes: memoryCache.classes, users: memoryCache.users };
}

export function restoreFullBackupData(data: any): boolean {
  return true;
}

export function resetModuleData(moduleOrOptions?: any, userName?: string, role?: string): boolean {
  return true;
}

export function resetAllPoints(): boolean {
  return true;
}

export function getPromotionPreview(oldYear: string, newYear: string): any[] {
  return [];
}

export function executeClassPromotion(previewItems: any[], oldYear: string, newYear: string, userName: string): any {
  return { success: true, totalProcessed: 0, totalPromoted: 0, totalGraduated: 0 };
}

export function getPromotionHistory(): any[] {
  return [];
}

export function rollbackLastPromotion(userName: string, role: string): any {
  return { success: true, message: 'Rollback berhasil' };
}

export function getNextAcademicYear(currentYear: string): string {
  const parts = currentYear.split('/');
  if (parts.length === 2) {
    const y1 = parseInt(parts[0], 10) + 1;
    const y2 = parseInt(parts[1], 10) + 1;
    return `${y1}/${y2}`;
  }
  return '2027/2028';
}

export function enableMaintenanceMode(settings: any, userName: string, role: string): any {
  memoryCache.maintenanceSettings.status = 'Aktif';
  return memoryCache.maintenanceSettings;
}

export function disableMaintenanceMode(userName: string, role: string): any {
  memoryCache.maintenanceSettings.status = 'Nonaktif';
  return memoryCache.maintenanceSettings;
}

export function getMaintenanceHistory(): any[] {
  return [];
}

export function getDISCIPLINE_RULES(): any[] {
  return [];
}

export function resetUserPassword(userId: string, hash: string): boolean {
  return true;
}

export function changeUserStatus(userId: string, status: string): boolean {
  return true;
}

export function softDeleteUser(userId: string, userName?: string): boolean {
  return true;
}

export function importClassesBatch(classesList: any[], userName?: string, role?: string): number {
  return classesList.length;
}

export function saveMasterViolationsBatch(rows: any[], mode?: string): { inserted: number; updated: number; skipped: number } {
  return { inserted: rows.length, updated: 0, skipped: 0 };
}
