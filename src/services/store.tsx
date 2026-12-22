import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  DEFAULT_ACHIEVEMENTS,
  DEFAULT_ACTIVITY_LOGS,
  DEFAULT_ADMISSION_FORMS,
  DEFAULT_ATTENDANCE,
  DEFAULT_BATCHES,
  DEFAULT_EXAMS,
  DEFAULT_EXPENSES,
  DEFAULT_GRADING_RULES,
  DEFAULT_INQUIRIES,
  DEFAULT_NOTICES,
  DEFAULT_PAYMENTS,
  DEFAULT_SITE_CONFIG,
  DEFAULT_STUDENTS,
} from '../data/defaultData';
import {
  AchievementItem,
  ActivityLog,
  AdmissionFormSubmission,
  AdmissionInquiry,
  AttendanceRecord,
  Batch,
  ExamRecord,
  ExpenseRecord,
  GradingRule,
  NoticeItem,
  PaymentRecord,
  PortalAccessRequest,
  PortalAccessStatus,
  SiteConfig,
  Student,
} from '../types';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './firebase';

import {
  ADMIN_ACCESS_DENIED_MESSAGE,
  ALLOWED_ADMIN_EMAILS,
  isAllowedAdminEmail,
} from '../config/adminConfig';

export { ALLOWED_ADMIN_EMAILS, isAllowedAdminEmail, ADMIN_ACCESS_DENIED_MESSAGE };

const STORAGE_KEY = 'the_english_nest_platform_v1';
const PASSCODE_KEY = 'the_english_nest_owner_passcode_v1';
export const OWNER_UNLOCK_KEY = 'the_english_nest_owner_unlocked_v1';
export const OWNER_SECRET_ROUTE_CODE = '551422';

export interface ParsedOwnerRoute {
  isOwnerRoute: boolean;
  basePath: '/owner/dashboard' | '/owner-dashboard';
  code?: string;
}

export function parseOwnerRoute(pathname: string): ParsedOwnerRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const match = clean.match(/^(\/owner\/dashboard|\/owner-dashboard)(?:\/([^/]+))?$/i);
  if (!match) {
    return { isOwnerRoute: false, basePath: '/owner/dashboard' };
  }
  const basePath =
    match[1].toLowerCase() === '/owner-dashboard' ? '/owner-dashboard' : '/owner/dashboard';
  const rawCode = match[2];
  let decodedCode: string | undefined;
  if (rawCode !== undefined) {
    try {
      decodedCode = decodeURIComponent(rawCode).trim();
    } catch {
      decodedCode = rawCode.trim();
    }
  }
  return {
    isOwnerRoute: true,
    basePath,
    code: decodedCode,
  };
}

interface PersistedState {
  siteConfig: SiteConfig;
  batches: Batch[];
  students: Student[];
  admissionForms: AdmissionFormSubmission[];
  inquiries: AdmissionInquiry[];
  payments: PaymentRecord[];
  expenses: ExpenseRecord[];
  attendance: AttendanceRecord[];
  exams: ExamRecord[];
  notices: NoticeItem[];
  achievements: AchievementItem[];
  gradingRules: GradingRule[];
  activityLogs: ActivityLog[];
  portalRequests: PortalAccessRequest[];
}

function normalizeBatches(rawBatches?: Batch[]): Batch[] {
  const source = rawBatches?.length ? rawBatches : DEFAULT_BATCHES;
  return source
    .filter((b) => b.id !== 'hsc-29' && b.name.trim().toUpperCase() !== 'HSC 29')
    .map((b) => {
      const def = DEFAULT_BATCHES.find((d) => d.id === b.id);
      if (!def) return b;
      return {
        ...def,
        ...b,
        name: b.id === 'spoken-conv' ? 'Spoken & Pronunciation' : b.name,
        courseDuration: b.courseDuration ?? def.courseDuration,
        sessionsPerWeek: b.sessionsPerWeek ?? def.sessionsPerWeek,
        fullCourseFee: b.fullCourseFee ?? def.fullCourseFee,
        fullDescription: b.fullDescription ?? def.fullDescription,
        curriculumHighlights: b.curriculumHighlights?.length
          ? b.curriculumHighlights
          : def.curriculumHighlights,
      };
    });
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        siteConfig: { ...DEFAULT_SITE_CONFIG, ...(parsed.siteConfig || {}) },
        batches: normalizeBatches(parsed.batches),
        students: parsed.students || DEFAULT_STUDENTS,
        admissionForms: parsed.admissionForms || DEFAULT_ADMISSION_FORMS,
        inquiries: parsed.inquiries || DEFAULT_INQUIRIES,
        payments: parsed.payments || DEFAULT_PAYMENTS,
        expenses: parsed.expenses || DEFAULT_EXPENSES,
        attendance: parsed.attendance || DEFAULT_ATTENDANCE,
        exams: parsed.exams || DEFAULT_EXAMS,
        notices: parsed.notices || DEFAULT_NOTICES,
        achievements: (parsed.achievements || DEFAULT_ACHIEVEMENTS).map((a, idx) => ({
          ...a,
          rank: a.rank || (idx === 0 ? '1st' : idx === 1 ? '2nd' : '3rd'),
        })),
        gradingRules: parsed.gradingRules?.length ? parsed.gradingRules : DEFAULT_GRADING_RULES,
        activityLogs: parsed.activityLogs || DEFAULT_ACTIVITY_LOGS,
        portalRequests: Array.isArray(parsed.portalRequests) ? parsed.portalRequests : [],
      };
    }
  } catch (err) {
    console.warn('Failed to parse local state, using defaults:', err);
  }
  return {
    siteConfig: DEFAULT_SITE_CONFIG,
    batches: DEFAULT_BATCHES,
    students: DEFAULT_STUDENTS,
    admissionForms: DEFAULT_ADMISSION_FORMS,
    inquiries: DEFAULT_INQUIRIES,
    payments: DEFAULT_PAYMENTS,
    expenses: DEFAULT_EXPENSES,
    attendance: DEFAULT_ATTENDANCE,
    exams: DEFAULT_EXAMS,
    notices: DEFAULT_NOTICES,
    achievements: DEFAULT_ACHIEVEMENTS,
    gradingRules: DEFAULT_GRADING_RULES,
    activityLogs: DEFAULT_ACTIVITY_LOGS,
    portalRequests: [],
  };
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64) || `id-${Date.now()}`;
}

export function createId(prefix: string): string {
  return sanitizeId(`${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`);
}

const SERVER_TIMESTAMP_COLLECTIONS = new Set([
  'site_config',
  'batches',
  'notices',
  'achievements',
  'students',
  'payments',
  'expenses',
  'attendance',
  'exams',
]);

function normalizeFirestoreDoc<T>(raw: Record<string, unknown>): T {
  const out: Record<string, unknown> = { ...raw };
  const updatedAt = out.updatedAt;
  if (
    updatedAt &&
    typeof updatedAt === 'object' &&
    'toDate' in updatedAt &&
    typeof (updatedAt as { toDate: unknown }).toDate === 'function'
  ) {
    try {
      out.updatedAt = (updatedAt as { toDate: () => Date }).toDate().toISOString();
    } catch {
      out.updatedAt = new Date().toISOString();
    }
  }
  return out as T;
}

interface AppStoreContextValue extends PersistedState {
  firebaseUser: User | null;
  authReady: boolean;
  firestoreConnected: boolean;
  ownerUnlocked: boolean;
  ownerPasscode: string;
  loginOwnerWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  logoutOwner: () => Promise<void>;
  updatePasscode: (nextCode: string) => void;
  isGoogleAdmin: boolean;
  updateSiteConfig: (patch: Partial<SiteConfig>) => Promise<{ ok: boolean; error?: string }>;
  resetSiteConfigToDefaults: () => Promise<{ ok: boolean; error?: string }>;
  upsertBatch: (batch: Batch) => Promise<{ ok: boolean; error?: string }>;
  deleteBatch: (batchId: string) => Promise<void>;
  upsertStudent: (student: Student) => Promise<void>;
  deleteStudent: (studentId: string) => Promise<void>;
  submitAdmissionForm: (
    payload: Omit<AdmissionFormSubmission, 'id' | 'status' | 'submittedAt'>,
  ) => Promise<AdmissionFormSubmission>;
  updateAdmissionFormStatus: (
    formId: string,
    status: AdmissionFormSubmission['status'],
  ) => Promise<void>;
  approveFormAndEnroll: (formId: string, batchId: string) => Promise<Student | null>;
  deleteAdmissionForm: (formId: string) => Promise<void>;
  submitInquiry: (
    payload: Omit<AdmissionInquiry, 'id' | 'status' | 'createdAt'>,
  ) => Promise<AdmissionInquiry>;
  updateInquiryStatus: (
    inquiryId: string,
    status: AdmissionInquiry['status'],
  ) => Promise<void>;
  deleteInquiry: (inquiryId: string) => Promise<void>;
  addPayment: (payment: Omit<PaymentRecord, 'id' | 'receiptNo'>) => Promise<PaymentRecord>;
  deletePayment: (paymentId: string) => Promise<void>;
  addExpense: (expense: Omit<ExpenseRecord, 'id'>) => Promise<ExpenseRecord>;
  deleteExpense: (expenseId: string) => Promise<void>;
  saveAttendance: (record: AttendanceRecord) => Promise<void>;
  upsertExam: (exam: ExamRecord) => Promise<void>;
  deleteExam: (examId: string) => Promise<void>;
  upsertNotice: (notice: NoticeItem) => Promise<{ ok: boolean; error?: string }>;
  deleteNotice: (noticeId: string) => Promise<void>;
  upsertAchievement: (item: AchievementItem) => Promise<void>;
  deleteAchievement: (id: string) => Promise<void>;
  updateGradingRules: (rules: GradingRule[]) => void;
  calculateGrade: (obtained: number, total: number) => { percent: number; grade: string; gpa: string };
  syncAllToFirestore: () => Promise<{ syncedCount: number; error?: string }>;
  pullPublicFromFirestore: () => Promise<void>;
  restoreFromBackup: (jsonText: string) => boolean;
  addLog: (action: string, actor?: string) => void;
  requestStudentPortalAccess: (email: string, studentNameInput?: string) => Promise<PortalAccessRequest>;
  refreshPortalRequestForEmail: (email: string) => Promise<PortalAccessRequest | null>;
  updatePortalAccessStatus: (
    requestId: string,
    status: PortalAccessStatus,
    linkedStudentId?: string,
  ) => Promise<void>;
  deletePortalAccessRequest: (requestId: string) => Promise<void>;
}

const AppStoreContext = createContext<AppStoreContextValue | null>(null);

export const AppStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [firestoreConnected, setFirestoreConnected] = useState(false);
  const [ownerPasscode, setOwnerPasscode] = useState<string>(() => {
    return localStorage.getItem(PASSCODE_KEY) || '';
  });
  const [ownerUnlocked, setOwnerUnlocked] = useState<boolean>(false);

  // Persist locally on every state update & listen for cross-tab approval updates
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('Could not write to localStorage:', err);
    }
  }, [state]);

  useEffect(() => {
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === STORAGE_KEY && ev.newValue) {
        try {
          const parsed = JSON.parse(ev.newValue) as Partial<PersistedState>;
          setState((prev) => ({
            ...prev,
            siteConfig: parsed.siteConfig
              ? { ...prev.siteConfig, ...parsed.siteConfig }
              : prev.siteConfig,
            batches: Array.isArray(parsed.batches) && parsed.batches.length > 0
              ? normalizeBatches(parsed.batches)
              : prev.batches,
            notices: Array.isArray(parsed.notices) ? parsed.notices : prev.notices,
            achievements: Array.isArray(parsed.achievements)
              ? parsed.achievements
              : prev.achievements,
            portalRequests: Array.isArray(parsed.portalRequests)
              ? parsed.portalRequests
              : prev.portalRequests,
            students: Array.isArray(parsed.students) ? parsed.students : prev.students,
            payments: Array.isArray(parsed.payments) ? parsed.payments : prev.payments,
          }));
        } catch {
          // ignore malformed storage sync
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const isGoogleAdmin = useMemo(() => {
    return isAllowedAdminEmail(firebaseUser?.email, firebaseUser?.emailVerified);
  }, [firebaseUser]);

  // Pull public CMS, batches, notices, and achievements from Firestore
  const pullPublicFromFirestore = useCallback(async () => {
    try {
      const cfgSnap = await getDoc(doc(db, 'site_config', 'main'));
      const batchSnap = await getDocs(query(collection(db, 'batches'), limit(50)));
      const noticeSnap = await getDocs(
        query(collection(db, 'notices'), where('published', '==', true), limit(30)),
      );
      const achSnap = await getDocs(
        query(collection(db, 'achievements'), where('published', '==', true), limit(30)),
      );

      setState((prev) => ({
        ...prev,
        siteConfig: cfgSnap.exists()
          ? { ...prev.siteConfig, ...(cfgSnap.data() as Partial<SiteConfig>) }
          : prev.siteConfig,
        batches: !batchSnap.empty
          ? normalizeBatches(batchSnap.docs.map((d) => d.data() as Batch))
          : prev.batches,
        notices: !noticeSnap.empty
          ? (noticeSnap.docs.map((d) => d.data() as NoticeItem))
          : prev.notices,
        achievements: !achSnap.empty
          ? achSnap.docs.map((d, idx) => {
              const raw = d.data() as AchievementItem;
              return {
                ...raw,
                rank: raw.rank || (idx === 0 ? '1st' : idx === 1 ? '2nd' : '3rd'),
              };
            })
          : prev.achievements,
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'public_cms', true);
    }
  }, []);

  // Firebase Auth listener & startup connection check
  useEffect(() => {
    let active = true;
    testConnection().then((ok) => {
      if (active) setFirestoreConnected(ok);
    });

    const unsub = onAuthStateChanged(auth, (user) => {
      if (!active) return;
      setFirebaseUser(user);
      if (isAllowedAdminEmail(user?.email, user?.emailVerified)) {
        sessionStorage.setItem(OWNER_UNLOCK_KEY, 'true');
        setOwnerUnlocked(true);
      } else {
        sessionStorage.removeItem(OWNER_UNLOCK_KEY);
        setOwnerUnlocked(false);
      }
      setAuthReady(true);
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  // Real-time Firestore onSnapshot listeners for site settings, batches/fees, notices, and achievements
  useEffect(() => {
    const isAdminSession = isGoogleAdmin && ownerUnlocked;

    const unsubConfig = onSnapshot(
      doc(db, 'site_config', 'main'),
      (snap) => {
        if (!snap.exists()) return;
        const cloudCfg = normalizeFirestoreDoc<Partial<SiteConfig>>(
          snap.data() as Record<string, unknown>,
        );
        setState((prev) => ({
          ...prev,
          siteConfig: { ...prev.siteConfig, ...cloudCfg },
        }));
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, 'site_config/main', true);
      },
    );

    const unsubBatches = onSnapshot(
      query(collection(db, 'batches'), limit(50)),
      (snap) => {
        if (snap.empty) return;
        const cloudBatches = snap.docs.map((d) =>
          normalizeFirestoreDoc<Batch>(d.data() as Record<string, unknown>),
        );
        setState((prev) => ({
          ...prev,
          batches: normalizeBatches(cloudBatches),
        }));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'batches', true);
      },
    );

    const noticesQuery = isAdminSession
      ? query(collection(db, 'notices'), limit(50))
      : query(collection(db, 'notices'), where('published', '==', true), limit(50));
    const unsubNotices = onSnapshot(
      noticesQuery,
      (snap) => {
        if (snap.empty) return;
        const cloudNotices = snap.docs.map((d) =>
          normalizeFirestoreDoc<NoticeItem>(d.data() as Record<string, unknown>),
        );
        setState((prev) => ({
          ...prev,
          notices: cloudNotices,
        }));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'notices', true);
      },
    );

    const achQuery = isAdminSession
      ? query(collection(db, 'achievements'), limit(50))
      : query(collection(db, 'achievements'), where('published', '==', true), limit(50));
    const unsubAchievements = onSnapshot(
      achQuery,
      (snap) => {
        if (snap.empty) return;
        const cloudAchievements = snap.docs.map((d, idx) => {
          const raw = normalizeFirestoreDoc<AchievementItem>(
            d.data() as Record<string, unknown>,
          );
          return {
            ...raw,
            rank: raw.rank || (idx === 0 ? '1st' : idx === 1 ? '2nd' : '3rd'),
          };
        });
        setState((prev) => ({
          ...prev,
          achievements: cloudAchievements,
        }));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'achievements', true);
      },
    );

    return () => {
      unsubConfig();
      unsubBatches();
      unsubNotices();
      unsubAchievements();
    };
  }, [isGoogleAdmin, ownerUnlocked]);

  // Real-time Firestore onSnapshot listeners for admin-only collections
  useEffect(() => {
    if (!isGoogleAdmin || !ownerUnlocked) return;

    const unsubPortal = onSnapshot(
      query(collection(db, 'portal_requests'), limit(80)),
      (snap) => {
        if (snap.empty) return;
        const cloudReqs = snap.docs.map((d) =>
          normalizeFirestoreDoc<PortalAccessRequest>(d.data() as Record<string, unknown>),
        );
        setState((prev) => {
          const mergedMap = new Map<string, PortalAccessRequest>();
          prev.portalRequests.forEach((r) => mergedMap.set(r.id, r));
          cloudReqs.forEach((r) => mergedMap.set(r.id, r));
          return { ...prev, portalRequests: Array.from(mergedMap.values()) };
        });
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'portal_requests', true);
      },
    );

    const unsubStudents = onSnapshot(
      query(collection(db, 'students'), limit(200)),
      (snap) => {
        if (snap.empty) return;
        const cloudStudents = snap.docs.map((d) =>
          normalizeFirestoreDoc<Student>(d.data() as Record<string, unknown>),
        );
        setState((prev) => ({
          ...prev,
          students: cloudStudents,
        }));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'students', true);
      },
    );

    const unsubPayments = onSnapshot(
      query(collection(db, 'payments'), limit(200)),
      (snap) => {
        if (snap.empty) return;
        const cloudPayments = snap.docs.map((d) =>
          normalizeFirestoreDoc<PaymentRecord>(d.data() as Record<string, unknown>),
        );
        setState((prev) => ({
          ...prev,
          payments: cloudPayments,
        }));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'payments', true);
      },
    );

    return () => {
      unsubPortal();
      unsubStudents();
      unsubPayments();
    };
  }, [isGoogleAdmin, ownerUnlocked]);

  const addLog = useCallback((action: string, actor?: string) => {
    const entry: ActivityLog = {
      id: createId('log'),
      action: action.slice(0, 155),
      actor: (actor || state.siteConfig.ownerName || 'Owner').slice(0, 95),
      timestamp: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      activityLogs: [entry, ...prev.activityLogs].slice(0, 120),
    }));
  }, [state.siteConfig.ownerName]);

  const writeCloudDoc = useCallback(
    async (
      colName: string,
      docId: string,
      payload: Record<string, unknown>,
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!isGoogleAdmin) {
        return { ok: true };
      }
      try {
        const finalPayload = SERVER_TIMESTAMP_COLLECTIONS.has(colName)
          ? { ...payload, updatedAt: serverTimestamp() }
          : payload;
        await setDoc(doc(db, colName, docId), finalPayload, { merge: true });
        return { ok: true };
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `${colName}/${docId}`, true);
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : 'Could not save changes to Firestore. Please try again.',
        };
      }
    },
    [isGoogleAdmin],
  );

  const deleteCloudDoc = useCallback(
    async (colName: string, docId: string) => {
      if (!isGoogleAdmin) return;
      try {
        await deleteDoc(doc(db, colName, docId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `${colName}/${docId}`, true);
      }
    },
    [isGoogleAdmin],
  );

  const loginOwnerWithGoogle = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    try {
      const user = await signInWithGoogle();
      if (!user) {
        sessionStorage.removeItem(OWNER_UNLOCK_KEY);
        setOwnerUnlocked(false);
        return { ok: false, error: 'Google sign-in was cancelled or failed.' };
      }
      if (!isAllowedAdminEmail(user.email, user.emailVerified)) {
        await signOutUser();
        sessionStorage.removeItem(OWNER_UNLOCK_KEY);
        setOwnerUnlocked(false);
        setFirebaseUser(null);
        return { ok: false, error: ADMIN_ACCESS_DENIED_MESSAGE };
      }
      sessionStorage.setItem(OWNER_UNLOCK_KEY, 'true');
      setFirebaseUser(user);
      setOwnerUnlocked(true);
      return { ok: true };
    } catch (err) {
      console.error('Google Sign-In failed:', err);
      sessionStorage.removeItem(OWNER_UNLOCK_KEY);
      setOwnerUnlocked(false);
      return { ok: false, error: 'Google sign-in was cancelled or failed.' };
    }
  }, []);

  const logoutOwner = useCallback(async () => {
    setOwnerUnlocked(false);
    sessionStorage.removeItem(OWNER_UNLOCK_KEY);
    if (firebaseUser || auth.currentUser) {
      await signOutUser();
    }
    setFirebaseUser(null);
  }, [firebaseUser]);

  const updatePasscode = useCallback((nextCode: string) => {
    const trimmed = nextCode.trim();
    if (trimmed.length >= 4) {
      setOwnerPasscode(trimmed);
      localStorage.setItem(PASSCODE_KEY, trimmed);
    }
  }, []);

  const updateSiteConfig = useCallback(
    async (patch: Partial<SiteConfig>): Promise<{ ok: boolean; error?: string }> => {
      const updated: SiteConfig = {
        ...state.siteConfig,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        siteConfig: {
          ...prev.siteConfig,
          ...patch,
          updatedAt: updated.updatedAt,
        },
      }));
      addLog('Updated Website CMS / Branding settings');
      const payload: Record<string, unknown> = {
        centreName: updated.centreName.slice(0, 120),
        tagline: updated.tagline.slice(0, 200),
        noticeStripText: updated.noticeStripText.slice(0, 220),
        noticeStripCta: updated.noticeStripCta.slice(0, 80),
        heroHeadline: updated.heroHeadline.slice(0, 200),
        heroSubheadline: updated.heroSubheadline.slice(0, 500),
        seatPolicyNote: updated.seatPolicyNote.slice(0, 300),
        ownerName: updated.ownerName.slice(0, 120),
        ownerQualification: updated.ownerQualification.slice(0, 160),
        ownerExperience: updated.ownerExperience.slice(0, 120),
        ownerBio: updated.ownerBio.slice(0, 600),
        ownerAvatarUrl: (updated.ownerAvatarUrl || '').slice(0, 2000),
        officialWhatsapp: updated.officialWhatsapp.slice(0, 25),
        officialWhatsappDisplay: (updated.officialWhatsappDisplay || updated.officialWhatsapp).slice(0, 25),
        addressBuilding: updated.addressBuilding.slice(0, 160),
        addressFloor: updated.addressFloor.slice(0, 40),
        addressArea: updated.addressArea.slice(0, 160),
        mapsUrl: updated.mapsUrl.slice(0, 400),
        email: updated.email.slice(0, 120),
        officeHours: updated.officeHours.slice(0, 160),
        primaryColor: updated.primaryColor.slice(0, 20),
        secondaryColor: updated.secondaryColor.slice(0, 20),
        accentColor: updated.accentColor.slice(0, 20),
        heroImageUrl: (updated.heroImageUrl || '').slice(0, 2000),
      };
      if (updated.logoUrl && updated.logoUrl.length <= 200000) {
        payload.logoUrl = updated.logoUrl;
      }
      if (updated.founderSignatureDataUrl && updated.founderSignatureDataUrl.length <= 200000) {
        payload.founderSignatureDataUrl = updated.founderSignatureDataUrl;
      } else if (patch.founderSignatureDataUrl === '') {
        payload.founderSignatureDataUrl = '';
      }
      return writeCloudDoc('site_config', 'main', payload);
    },
    [state.siteConfig, addLog, writeCloudDoc],
  );

  const resetSiteConfigToDefaults = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    const resetVal = { ...DEFAULT_SITE_CONFIG, updatedAt: new Date().toISOString() };
    setState((prev) => ({ ...prev, siteConfig: resetVal }));
    addLog('Reset Website CMS settings to defaults');
    return writeCloudDoc('site_config', 'main', {
      centreName: resetVal.centreName,
      tagline: resetVal.tagline,
      noticeStripText: resetVal.noticeStripText,
      noticeStripCta: resetVal.noticeStripCta,
      heroHeadline: resetVal.heroHeadline,
      heroSubheadline: resetVal.heroSubheadline,
      seatPolicyNote: resetVal.seatPolicyNote,
      ownerName: resetVal.ownerName,
      ownerQualification: resetVal.ownerQualification,
      ownerExperience: resetVal.ownerExperience,
      ownerBio: resetVal.ownerBio,
      officialWhatsapp: resetVal.officialWhatsapp,
      officialWhatsappDisplay: resetVal.officialWhatsappDisplay,
      addressBuilding: resetVal.addressBuilding,
      addressFloor: resetVal.addressFloor,
      addressArea: resetVal.addressArea,
      mapsUrl: resetVal.mapsUrl,
      email: resetVal.email,
      officeHours: resetVal.officeHours,
      primaryColor: resetVal.primaryColor,
      secondaryColor: resetVal.secondaryColor,
      accentColor: resetVal.accentColor,
    });
  }, [addLog, writeCloudDoc]);

  const upsertBatch = useCallback(
    async (batch: Batch): Promise<{ ok: boolean; error?: string }> => {
      const cleanId = sanitizeId(batch.id || batch.name);
      const cleanBatch: Batch = { ...batch, id: cleanId };
      const cloudPayload = Object.fromEntries(
        Object.entries(cleanBatch).filter(([, v]) => v !== undefined),
      );
      setState((prev) => {
        const exists = prev.batches.some((b) => b.id === cleanId);
        return {
          ...prev,
          batches: exists
            ? prev.batches.map((b) => (b.id === cleanId ? cleanBatch : b))
            : [...prev.batches, cleanBatch],
        };
      });
      addLog(`Saved batch ${cleanBatch.name} (${cleanBatch.status})`);
      return writeCloudDoc('batches', cleanId, cloudPayload);
    },
    [addLog, writeCloudDoc],
  );

  const deleteBatch = useCallback(
    async (batchId: string) => {
      setState((prev) => ({
        ...prev,
        batches: prev.batches.filter((b) => b.id !== batchId),
      }));
      addLog(`Removed batch ${batchId}`);
      await deleteCloudDoc('batches', batchId);
    },
    [addLog, deleteCloudDoc],
  );

  const upsertStudent = useCallback(
    async (student: Student) => {
      const cleanId = sanitizeId(student.id || createId('stu'));
      const cleanStudent: Student = { ...student, id: cleanId };
      setState((prev) => {
        const exists = prev.students.some((s) => s.id === cleanId);
        return {
          ...prev,
          students: exists
            ? prev.students.map((s) => (s.id === cleanId ? cleanStudent : s))
            : [cleanStudent, ...prev.students],
        };
      });
      addLog(`Saved student profile: ${cleanStudent.name} (${cleanStudent.studentCode})`);
      const stuCloudPayload: Record<string, unknown> = {
        id: cleanStudent.id,
        studentCode: cleanStudent.studentCode.slice(0, 40),
        name: cleanStudent.name.slice(0, 120),
        guardianName: cleanStudent.guardianName.slice(0, 120),
        mobile: cleanStudent.mobile.slice(0, 25),
        track: cleanStudent.track,
        batchId: cleanStudent.batchId,
        batchName: cleanStudent.batchName.slice(0, 80),
        classLevel: cleanStudent.classLevel.slice(0, 80),
        schoolOrCollege: cleanStudent.schoolOrCollege.slice(0, 160),
        monthlyFee: Number(cleanStudent.monthlyFee),
        status: cleanStudent.status,
        admissionDate: cleanStudent.admissionDate.slice(0, 40),
      };
      if (cleanStudent.portalEmail) {
        stuCloudPayload.portalEmail = cleanStudent.portalEmail.slice(0, 160);
      }
      await writeCloudDoc('students', cleanId, stuCloudPayload);
    },
    [addLog, writeCloudDoc],
  );

  const deleteStudent = useCallback(
    async (studentId: string) => {
      setState((prev) => ({
        ...prev,
        students: prev.students.filter((s) => s.id !== studentId),
      }));
      addLog(`Deleted student ${studentId}`);
      await deleteCloudDoc('students', studentId);
    },
    [addLog, deleteCloudDoc],
  );

  const submitAdmissionForm = useCallback(
    async (payload: Omit<AdmissionFormSubmission, 'id' | 'status' | 'submittedAt'>) => {
      const item: AdmissionFormSubmission = {
        ...payload,
        id: createId('form'),
        status: 'PENDING',
        submittedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        admissionForms: [item, ...prev.admissionForms],
      }));
      addLog(`New admission form submitted by ${item.name}`, item.name);
      try {
        await setDoc(doc(db, 'admission_forms', item.id), {
          id: item.id,
          name: item.name.slice(0, 120),
          fathersName: item.fathersName.slice(0, 120),
          mothersName: item.mothersName.slice(0, 120),
          dateOfBirth: item.dateOfBirth.slice(0, 40),
          bloodGroup: item.bloodGroup.slice(0, 16),
          classOrCourse: item.classOrCourse.slice(0, 80),
          group: item.group.slice(0, 60),
          schoolOrCollege: item.schoolOrCollege.slice(0, 160),
          rollNumber: item.rollNumber.slice(0, 40),
          academicQualification: item.academicQualification.slice(0, 160),
          presentAddress: item.presentAddress.slice(0, 250),
          permanentAddress: item.permanentAddress.slice(0, 250),
          guardianProfession: item.guardianProfession.slice(0, 120),
          mobileNo: item.mobileNo.slice(0, 25),
          dateOfAdmission: item.dateOfAdmission.slice(0, 40),
          fingerprintVerified: Boolean(item.fingerprintVerified),
          includeFingerprintInPrint: Boolean(item.includeFingerprintInPrint),
          declarationAccepted: Boolean(item.declarationAccepted),
          status: 'PENDING',
          submittedAt: item.submittedAt,
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `admission_forms/${item.id}`, true);
      }
      return item;
    },
    [addLog],
  );

  const updateAdmissionFormStatus = useCallback(
    async (formId: string, status: AdmissionFormSubmission['status']) => {
      let updatedItem: AdmissionFormSubmission | undefined;
      setState((prev) => ({
        ...prev,
        admissionForms: prev.admissionForms.map((f) => {
          if (f.id === formId) {
            updatedItem = { ...f, status };
            return updatedItem;
          }
          return f;
        }),
      }));
      addLog(`Updated admission form ${formId} to ${status}`);
      if (updatedItem) {
        await writeCloudDoc('admission_forms', formId, {
          id: updatedItem.id,
          name: updatedItem.name.slice(0, 120),
          fathersName: updatedItem.fathersName.slice(0, 120),
          mothersName: updatedItem.mothersName.slice(0, 120),
          classOrCourse: updatedItem.classOrCourse.slice(0, 80),
          mobileNo: updatedItem.mobileNo.slice(0, 25),
          declarationAccepted: true,
          status,
        });
      }
    },
    [addLog, writeCloudDoc],
  );

  const approveFormAndEnroll = useCallback(
    async (formId: string, batchId: string): Promise<Student | null> => {
      const form = state.admissionForms.find((f) => f.id === formId);
      const batch = state.batches.find((b) => b.id === batchId);
      if (!form || !batch) return null;

      const nextNum = state.students.length + 101;
      const newStudent: Student = {
        id: createId('stu'),
        studentCode: `EN-${new Date().getFullYear()}-${nextNum}`,
        name: form.name,
        guardianName: form.fathersName,
        mobile: form.mobileNo,
        track: batch.track,
        batchId: batch.id,
        batchName: batch.name,
        classLevel: batch.classLabel,
        group: form.group,
        schoolOrCollege: form.schoolOrCollege,
        rollNumber: form.rollNumber,
        presentAddress: form.presentAddress,
        monthlyFee: batch.monthlyFee,
        status: 'ACTIVE',
        admissionDate: form.dateOfAdmission || new Date().toISOString().slice(0, 10),
        photoDataUrl: form.photoDataUrl,
      };

      const nextEnrolled = batch.enrolledCount + 1;
      const nextStatus =
        nextEnrolled >= batch.seatCapacity
          ? batch.status === 'NEXT BATCH'
            ? 'NEXT BATCH'
            : 'WAITLIST'
          : batch.status;

      setState((prev) => ({
        ...prev,
        students: [newStudent, ...prev.students],
        admissionForms: prev.admissionForms.map((f) =>
          f.id === formId ? { ...f, status: 'APPROVED' } : f,
        ),
        batches: prev.batches.map((b) =>
          b.id === batch.id
            ? { ...b, enrolledCount: nextEnrolled, status: nextStatus }
            : b,
        ),
      }));

      addLog(`Approved admission form & enrolled ${newStudent.name} into ${batch.name}`);
      await writeCloudDoc('students', newStudent.id, {
        id: newStudent.id,
        studentCode: newStudent.studentCode,
        name: newStudent.name,
        guardianName: newStudent.guardianName,
        mobile: newStudent.mobile,
        track: newStudent.track,
        batchId: newStudent.batchId,
        batchName: newStudent.batchName,
        schoolOrCollege: newStudent.schoolOrCollege,
        monthlyFee: newStudent.monthlyFee,
        status: newStudent.status,
        admissionDate: newStudent.admissionDate,
      });
      await writeCloudDoc('batches', batch.id, {
        ...batch,
        enrolledCount: nextEnrolled,
        status: nextStatus,
      });
      return newStudent;
    },
    [state.admissionForms, state.batches, state.students.length, addLog, writeCloudDoc],
  );

  const deleteAdmissionForm = useCallback(
    async (formId: string) => {
      setState((prev) => ({
        ...prev,
        admissionForms: prev.admissionForms.filter((f) => f.id !== formId),
      }));
      addLog(`Deleted admission form ${formId}`);
      await deleteCloudDoc('admission_forms', formId);
    },
    [addLog, deleteCloudDoc],
  );

  const submitInquiry = useCallback(
    async (payload: Omit<AdmissionInquiry, 'id' | 'status' | 'createdAt'>) => {
      const inquiry: AdmissionInquiry = {
        ...payload,
        id: createId('inq'),
        status: 'NEW',
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        inquiries: [inquiry, ...prev.inquiries],
      }));
      addLog(`New admission inquiry from ${inquiry.studentName} (${inquiry.track})`, inquiry.studentName);
      try {
        await setDoc(doc(db, 'admission_inquiries', inquiry.id), {
          id: inquiry.id,
          studentName: inquiry.studentName.slice(0, 120),
          mobile: inquiry.mobile.slice(0, 25),
          track: inquiry.track,
          preferredBatch: inquiry.preferredBatch.slice(0, 80),
          message: inquiry.message.slice(0, 500),
          status: 'NEW',
          createdAt: inquiry.createdAt,
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `admission_inquiries/${inquiry.id}`, true);
      }
      return inquiry;
    },
    [addLog],
  );

  const updateInquiryStatus = useCallback(
    async (inquiryId: string, status: AdmissionInquiry['status']) => {
      let target: AdmissionInquiry | undefined;
      setState((prev) => ({
        ...prev,
        inquiries: prev.inquiries.map((inq) => {
          if (inq.id === inquiryId) {
            target = { ...inq, status };
            return target;
          }
          return inq;
        }),
      }));
      addLog(`Marked inquiry ${inquiryId} as ${status}`);
      if (target) {
        await writeCloudDoc('admission_inquiries', inquiryId, {
          id: target.id,
          studentName: target.studentName,
          mobile: target.mobile,
          track: target.track,
          preferredBatch: target.preferredBatch,
          message: target.message,
          status,
          createdAt: target.createdAt,
        });
      }
    },
    [addLog, writeCloudDoc],
  );

  const deleteInquiry = useCallback(
    async (inquiryId: string) => {
      setState((prev) => ({
        ...prev,
        inquiries: prev.inquiries.filter((i) => i.id !== inquiryId),
      }));
      await deleteCloudDoc('admission_inquiries', inquiryId);
    },
    [deleteCloudDoc],
  );

  const addPayment = useCallback(
    async (payment: Omit<PaymentRecord, 'id' | 'receiptNo'>) => {
      const num = state.payments.length + 41;
      const item: PaymentRecord = {
        ...payment,
        id: createId('pay'),
        receiptNo: `TEN-${new Date().getFullYear()}-${String(num).padStart(4, '0')}`,
      };
      setState((prev) => ({
        ...prev,
        payments: [item, ...prev.payments],
      }));
      addLog(`Recorded payment ${item.receiptNo} (৳${item.amount}) for ${item.studentName}`);
      await writeCloudDoc('payments', item.id, {
        id: item.id,
        receiptNo: item.receiptNo,
        studentId: item.studentId,
        studentName: item.studentName,
        batchName: item.batchName,
        month: item.month,
        year: item.year,
        amount: item.amount,
        method: item.method,
        paidAt: item.paidAt,
      });
      return item;
    },
    [state.payments.length, addLog, writeCloudDoc],
  );

  const deletePayment = useCallback(
    async (paymentId: string) => {
      setState((prev) => ({
        ...prev,
        payments: prev.payments.filter((p) => p.id !== paymentId),
      }));
      addLog(`Deleted payment record ${paymentId}`);
      await deleteCloudDoc('payments', paymentId);
    },
    [addLog, deleteCloudDoc],
  );

  const addExpense = useCallback(
    async (expense: Omit<ExpenseRecord, 'id'>) => {
      const item: ExpenseRecord = {
        ...expense,
        id: createId('exp'),
      };
      setState((prev) => ({
        ...prev,
        expenses: [item, ...prev.expenses],
      }));
      addLog(`Logged expense: ${item.title} (৳${item.amount})`);
      await writeCloudDoc('expenses', item.id, {
        id: item.id,
        title: item.title.slice(0, 160),
        category: item.category.slice(0, 80),
        amount: Number(item.amount),
        date: item.date.slice(0, 40),
        notes: (item.notes || '').slice(0, 300),
      });
      return item;
    },
    [addLog, writeCloudDoc],
  );

  const deleteExpense = useCallback(
    async (expenseId: string) => {
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.filter((e) => e.id !== expenseId),
      }));
      addLog(`Removed expense entry ${expenseId}`);
      await deleteCloudDoc('expenses', expenseId);
    },
    [addLog, deleteCloudDoc],
  );

  const saveAttendance = useCallback(
    async (record: AttendanceRecord) => {
      const cleanId = sanitizeId(record.id);
      const cleanRecord = { ...record, id: cleanId };
      setState((prev) => {
        const exists = prev.attendance.some((a) => a.id === cleanId);
        return {
          ...prev,
          attendance: exists
            ? prev.attendance.map((a) => (a.id === cleanId ? cleanRecord : a))
            : [cleanRecord, ...prev.attendance],
        };
      });
      addLog(`Saved attendance for ${cleanRecord.batchName} (${cleanRecord.date})`);
      await writeCloudDoc('attendance', cleanId, {
        id: cleanRecord.id,
        date: cleanRecord.date,
        batchId: cleanRecord.batchId,
        batchName: cleanRecord.batchName,
        entries: cleanRecord.entries,
      });
    },
    [addLog, writeCloudDoc],
  );

  const upsertExam = useCallback(
    async (exam: ExamRecord) => {
      const cleanId = sanitizeId(exam.id || createId('exam'));
      const cleanExam = { ...exam, id: cleanId };
      setState((prev) => {
        const exists = prev.exams.some((e) => e.id === cleanId);
        return {
          ...prev,
          exams: exists
            ? prev.exams.map((e) => (e.id === cleanId ? cleanExam : e))
            : [cleanExam, ...prev.exams],
        };
      });
      addLog(`Saved exam "${cleanExam.title}" (${cleanExam.published ? 'Published' : 'Draft'})`);
      await writeCloudDoc('exams', cleanId, { ...cleanExam });
    },
    [addLog, writeCloudDoc],
  );

  const deleteExam = useCallback(
    async (examId: string) => {
      setState((prev) => ({
        ...prev,
        exams: prev.exams.filter((e) => e.id !== examId),
      }));
      addLog(`Deleted exam ${examId}`);
      await deleteCloudDoc('exams', examId);
    },
    [addLog, deleteCloudDoc],
  );

  const upsertNotice = useCallback(
    async (notice: NoticeItem): Promise<{ ok: boolean; error?: string }> => {
      const cleanId = sanitizeId(notice.id || createId('not'));
      const cleanNotice = { ...notice, id: cleanId };
      setState((prev) => {
        const exists = prev.notices.some((n) => n.id === cleanId);
        return {
          ...prev,
          notices: exists
            ? prev.notices.map((n) => (n.id === cleanId ? cleanNotice : n))
            : [cleanNotice, ...prev.notices],
        };
      });
      addLog(`Saved notice "${cleanNotice.title}"`);
      return writeCloudDoc('notices', cleanId, { ...cleanNotice });
    },
    [addLog, writeCloudDoc],
  );

  const deleteNotice = useCallback(
    async (noticeId: string) => {
      setState((prev) => ({
        ...prev,
        notices: prev.notices.filter((n) => n.id !== noticeId),
      }));
      addLog(`Deleted notice ${noticeId}`);
      await deleteCloudDoc('notices', noticeId);
    },
    [addLog, deleteCloudDoc],
  );

  const upsertAchievement = useCallback(
    async (item: AchievementItem) => {
      const cleanId = sanitizeId(item.id || createId('ach'));
      const cleanItem: AchievementItem = {
        ...item,
        id: cleanId,
        rank: item.rank || '1st',
      };
      setState((prev) => {
        const exists = prev.achievements.some((a) => a.id === cleanId);
        return {
          ...prev,
          achievements: exists
            ? prev.achievements.map((a) => (a.id === cleanId ? cleanItem : a))
            : [cleanItem, ...prev.achievements],
        };
      });
      addLog(`Saved achievement for ${cleanItem.studentName} (${cleanItem.rank})`);
      const cloudPayload: Record<string, unknown> = {
        id: cleanItem.id,
        studentName: cleanItem.studentName.slice(0, 120),
        rank: cleanItem.rank,
        batchName: cleanItem.batchName.slice(0, 80),
        achievement: cleanItem.achievement.slice(0, 240),
        year: cleanItem.year.slice(0, 20),
        published: Boolean(cleanItem.published),
      };
      if (cleanItem.examTitle) {
        cloudPayload.examTitle = cleanItem.examTitle.slice(0, 140);
      }
      if (cleanItem.giftPhotoDataUrl && cleanItem.giftPhotoDataUrl.length <= 280000) {
        cloudPayload.giftPhotoDataUrl = cleanItem.giftPhotoDataUrl;
      }
      await writeCloudDoc('achievements', cleanId, cloudPayload);
    },
    [addLog, writeCloudDoc],
  );

  const deleteAchievement = useCallback(
    async (id: string) => {
      setState((prev) => ({
        ...prev,
        achievements: prev.achievements.filter((a) => a.id !== id),
      }));
      await deleteCloudDoc('achievements', id);
    },
    [deleteCloudDoc],
  );

  const updateGradingRules = useCallback(
    (rules: GradingRule[]) => {
      const sorted = [...rules].sort((a, b) => b.minPercent - a.minPercent);
      setState((prev) => ({ ...prev, gradingRules: sorted }));
      addLog('Updated examination grading scale rules');
    },
    [addLog],
  );

  const calculateGrade = useCallback(
    (obtained: number, total: number) => {
      if (total <= 0) return { percent: 0, grade: 'N/A', gpa: '0.00' };
      const percent = Math.round((obtained / total) * 1000) / 10;
      const rule =
        state.gradingRules.find((r) => percent >= r.minPercent) ||
        state.gradingRules[state.gradingRules.length - 1];
      return {
        percent,
        grade: rule?.grade || 'F',
        gpa: rule?.gpa || '0.00',
      };
    },
    [state.gradingRules],
  );

  const syncAllToFirestore = useCallback(async () => {
    if (!isGoogleAdmin) {
      return { syncedCount: 0, error: 'Please sign in with Google in Account Settings first.' };
    }
    let count = 0;
    try {
      await writeCloudDoc('site_config', 'main', {
        centreName: state.siteConfig.centreName,
        tagline: state.siteConfig.tagline,
        noticeStripText: state.siteConfig.noticeStripText,
        noticeStripCta: state.siteConfig.noticeStripCta,
        heroHeadline: state.siteConfig.heroHeadline,
        heroSubheadline: state.siteConfig.heroSubheadline,
        seatPolicyNote: state.siteConfig.seatPolicyNote,
        ownerName: state.siteConfig.ownerName,
        ownerQualification: state.siteConfig.ownerQualification,
        ownerExperience: state.siteConfig.ownerExperience,
        ownerBio: state.siteConfig.ownerBio,
        officialWhatsapp: state.siteConfig.officialWhatsapp,
        addressBuilding: state.siteConfig.addressBuilding,
        addressFloor: state.siteConfig.addressFloor,
        addressArea: state.siteConfig.addressArea,
        mapsUrl: state.siteConfig.mapsUrl,
        email: state.siteConfig.email,
        officeHours: state.siteConfig.officeHours,
        primaryColor: state.siteConfig.primaryColor,
        secondaryColor: state.siteConfig.secondaryColor,
        accentColor: state.siteConfig.accentColor,
        heroImageUrl: (state.siteConfig.heroImageUrl || '').slice(0, 2000),
        updatedAt: new Date().toISOString(),
      });
      count++;

      for (const b of state.batches) {
        await writeCloudDoc('batches', b.id, { ...b });
        count++;
      }
      for (const s of state.students) {
        await writeCloudDoc('students', s.id, {
          id: s.id,
          studentCode: s.studentCode,
          name: s.name,
          guardianName: s.guardianName,
          mobile: s.mobile,
          track: s.track,
          batchId: s.batchId,
          batchName: s.batchName,
          schoolOrCollege: s.schoolOrCollege,
          monthlyFee: s.monthlyFee,
          status: s.status,
          admissionDate: s.admissionDate,
        });
        count++;
      }
      for (const n of state.notices) {
        await writeCloudDoc('notices', n.id, { ...n });
        count++;
      }
      for (const a of state.achievements) {
        await writeCloudDoc('achievements', a.id, { ...a });
        count++;
      }
      for (const p of state.payments) {
        await writeCloudDoc('payments', p.id, { ...p });
        count++;
      }
      for (const ex of state.expenses) {
        await writeCloudDoc('expenses', ex.id, { ...ex });
        count++;
      }
      for (const exam of state.exams) {
        await writeCloudDoc('exams', exam.id, { ...exam });
        count++;
      }
      addLog(`Synced ${count} records to Cloud Firestore`);
      return { syncedCount: count };
    } catch (err) {
      return {
        syncedCount: count,
        error: err instanceof Error ? err.message : 'Sync failed',
      };
    }
  }, [isGoogleAdmin, state, writeCloudDoc, addLog]);

  const restoreFromBackup = useCallback(
    (jsonText: string) => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<PersistedState>;
        if (!parsed.siteConfig || !Array.isArray(parsed.batches)) {
          return false;
        }
        setState((prev) => ({
          ...prev,
          ...parsed,
          siteConfig: { ...DEFAULT_SITE_CONFIG, ...parsed.siteConfig },
        }));
        addLog('Restored workspace data from JSON backup');
        return true;
      } catch {
        return false;
      }
    },
    [addLog],
  );

  const requestStudentPortalAccess = useCallback(
    async (rawEmail: string, studentNameInput?: string): Promise<PortalAccessRequest> => {
      const email = rawEmail.trim().toLowerCase();
      const existing = state.portalRequests.find((r) => r.email.toLowerCase() === email);
      if (existing) {
        return existing;
      }

      const existingCodes = new Set(state.portalRequests.map((r) => r.verificationCode));
      let code = `TEN-${1000 + Math.floor(Math.random() * 9000)}`;
      while (existingCodes.has(code)) {
        code = `TEN-${1000 + Math.floor(Math.random() * 9000)}`;
      }

      const now = new Date().toISOString();
      const reqId = sanitizeId(`portal-${email}`);
      const autoMatchedStudent = state.students.find(
        (s) =>
          (s.portalEmail && s.portalEmail.toLowerCase() === email) ||
          (studentNameInput && s.name.toLowerCase() === studentNameInput.trim().toLowerCase()),
      );

      const newReq: PortalAccessRequest = {
        id: reqId,
        email,
        studentNameInput: studentNameInput?.trim() || undefined,
        verificationCode: code,
        status: 'PENDING_APPROVAL',
        linkedStudentId: autoMatchedStudent?.id,
        createdAt: now,
        updatedAt: now,
      };

      setState((prev) => ({
        ...prev,
        portalRequests: [newReq, ...prev.portalRequests],
      }));
      addLog(`Generated Student Portal code ${code} for ${email}`, studentNameInput || email);

      const cloudPayload: Record<string, unknown> = {
        id: newReq.id,
        email: newReq.email.slice(0, 160),
        verificationCode: newReq.verificationCode,
        status: 'PENDING_APPROVAL',
        createdAt: newReq.createdAt,
        updatedAt: newReq.updatedAt,
      };
      if (newReq.studentNameInput) {
        cloudPayload.studentNameInput = newReq.studentNameInput.slice(0, 120);
      }
      if (newReq.linkedStudentId) {
        cloudPayload.linkedStudentId = newReq.linkedStudentId;
      }
      try {
        await setDoc(doc(db, 'portal_requests', newReq.id), cloudPayload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `portal_requests/${newReq.id}`, true);
      }
      return newReq;
    },
    [state.portalRequests, state.students, addLog],
  );

  const refreshPortalRequestForEmail = useCallback(
    async (rawEmail: string): Promise<PortalAccessRequest | null> => {
      const email = rawEmail.trim().toLowerCase();
      const reqId = sanitizeId(`portal-${email}`);

      // Check latest localStorage first (supports cross-tab updates immediately)
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PersistedState>;
          const foundLocal = parsed.portalRequests?.find(
            (r) => r.email.toLowerCase() === email,
          );
          if (foundLocal) {
            setState((prev) => ({
              ...prev,
              portalRequests: parsed.portalRequests || prev.portalRequests,
              students: parsed.students || prev.students,
              payments: parsed.payments || prev.payments,
            }));
          }
        }
      } catch {
        // ignore storage parse failure
      }

      if (firebaseUser?.emailVerified && firebaseUser.email?.toLowerCase() === email) {
        try {
          const snap = await getDoc(doc(db, 'portal_requests', reqId));
          if (snap.exists()) {
            const cloudItem = snap.data() as PortalAccessRequest;
            setState((prev) => {
              const exists = prev.portalRequests.some((r) => r.id === cloudItem.id);
              return {
                ...prev,
                portalRequests: exists
                  ? prev.portalRequests.map((r) => (r.id === cloudItem.id ? cloudItem : r))
                  : [cloudItem, ...prev.portalRequests],
              };
            });
            return cloudItem;
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `portal_requests/${reqId}`, true);
        }
      }

      return state.portalRequests.find((r) => r.email.toLowerCase() === email) || null;
    },
    [firebaseUser, state.portalRequests],
  );

  const updatePortalAccessStatus = useCallback(
    async (requestId: string, status: PortalAccessStatus, linkedStudentId?: string) => {
      const target = state.portalRequests.find((r) => r.id === requestId);
      if (!target) return;

      const now = new Date().toISOString();
      const resolvedStudentId =
        linkedStudentId !== undefined ? linkedStudentId : target.linkedStudentId;
      const updatedReq: PortalAccessRequest = {
        ...target,
        status,
        linkedStudentId: resolvedStudentId || undefined,
        updatedAt: now,
      };
      const targetStudent =
        status === 'APPROVED' && resolvedStudentId
          ? state.students.find((s) => s.id === resolvedStudentId)
          : undefined;
      const updatedStudent: Student | undefined = targetStudent
        ? { ...targetStudent, portalEmail: target.email }
        : undefined;

      setState((prev) => ({
        ...prev,
        students: updatedStudent
          ? prev.students.map((s) => (s.id === updatedStudent.id ? updatedStudent : s))
          : prev.students,
        portalRequests: prev.portalRequests.map((r) =>
          r.id === requestId ? updatedReq : r,
        ),
      }));

      addLog(`Updated Student Portal request ${requestId} to ${status}`);
      const cloudPayload: Record<string, unknown> = {
        id: updatedReq.id,
        email: updatedReq.email,
        verificationCode: updatedReq.verificationCode,
        status: updatedReq.status,
        createdAt: updatedReq.createdAt,
        updatedAt: updatedReq.updatedAt,
      };
      if (updatedReq.studentNameInput) {
        cloudPayload.studentNameInput = updatedReq.studentNameInput;
      }
      if (updatedReq.linkedStudentId) {
        cloudPayload.linkedStudentId = updatedReq.linkedStudentId;
      }
      await writeCloudDoc('portal_requests', requestId, cloudPayload);

      if (updatedStudent) {
        await writeCloudDoc('students', updatedStudent.id, {
          id: updatedStudent.id,
          studentCode: updatedStudent.studentCode,
          name: updatedStudent.name,
          guardianName: updatedStudent.guardianName,
          mobile: updatedStudent.mobile,
          track: updatedStudent.track,
          batchId: updatedStudent.batchId,
          batchName: updatedStudent.batchName,
          schoolOrCollege: updatedStudent.schoolOrCollege,
          monthlyFee: updatedStudent.monthlyFee,
          status: updatedStudent.status,
          admissionDate: updatedStudent.admissionDate,
          portalEmail: updatedStudent.portalEmail,
        });
      }
    },
    [state.portalRequests, state.students, addLog, writeCloudDoc],
  );

  const deletePortalAccessRequest = useCallback(
    async (requestId: string) => {
      setState((prev) => ({
        ...prev,
        portalRequests: prev.portalRequests.filter((r) => r.id !== requestId),
      }));
      addLog(`Removed Student Portal access request ${requestId}`);
      await deleteCloudDoc('portal_requests', requestId);
    },
    [addLog, deleteCloudDoc],
  );

  const value: AppStoreContextValue = {
    ...state,
    firebaseUser,
    authReady,
    firestoreConnected,
    ownerUnlocked,
    ownerPasscode,
    loginOwnerWithGoogle,
    logoutOwner,
    updatePasscode,
    isGoogleAdmin,
    updateSiteConfig,
    resetSiteConfigToDefaults,
    upsertBatch,
    deleteBatch,
    upsertStudent,
    deleteStudent,
    submitAdmissionForm,
    updateAdmissionFormStatus,
    approveFormAndEnroll,
    deleteAdmissionForm,
    submitInquiry,
    updateInquiryStatus,
    deleteInquiry,
    addPayment,
    deletePayment,
    addExpense,
    deleteExpense,
    saveAttendance,
    upsertExam,
    deleteExam,
    upsertNotice,
    deleteNotice,
    upsertAchievement,
    deleteAchievement,
    updateGradingRules,
    calculateGrade,
    syncAllToFirestore,
    pullPublicFromFirestore,
    restoreFromBackup,
    addLog,
    requestStudentPortalAccess,
    refreshPortalRequestForEmail,
    updatePortalAccessStatus,
    deletePortalAccessRequest,
  };

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
};

export function useAppStore(): AppStoreContextValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error('useAppStore must be used inside AppStoreProvider');
  }
  return ctx;
}
