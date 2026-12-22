export type TrackType = 'SSC' | 'HSC' | 'SPOKEN';

export type BatchStatus = 'OPEN' | 'WAITLIST' | 'NEXT BATCH';

export interface SiteConfig {
  centreName: string;
  tagline: string;
  noticeStripText: string;
  noticeStripCta: string;
  heroHeadline: string;
  heroSubheadline: string;
  seatPolicyNote: string;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
  whatsappCtaLabel: string;
  ownerName: string;
  ownerQualification: string;
  ownerExperience: string;
  ownerBio: string;
  ownerAvatarUrl: string;
  officialWhatsapp: string;
  officialWhatsappDisplay: string;
  addressBuilding: string;
  addressFloor: string;
  addressArea: string;
  mapsUrl: string;
  email: string;
  officeHours: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  logoUrl: string;
  heroImageUrl: string;
  founderSignatureDataUrl: string;
  updatedAt: string;
}

export interface Batch {
  id: string;
  track: TrackType;
  name: string;
  classLabel: string;
  scheduleDays: string;
  scheduleTime: string;
  syllabusFocus: string;
  courseDuration?: string;
  sessionsPerWeek?: string;
  fullCourseFee?: number;
  fullDescription?: string;
  curriculumHighlights?: string[];
  monthlyFee: number;
  admissionFee: number;
  enrolledCount: number;
  seatCapacity: number;
  status: BatchStatus;
  active: boolean;
}

export interface Student {
  id: string;
  studentCode: string;
  name: string;
  guardianName: string;
  mobile: string;
  track: TrackType;
  batchId: string;
  batchName: string;
  classLevel: string;
  group?: string;
  schoolOrCollege: string;
  rollNumber?: string;
  presentAddress?: string;
  monthlyFee: number;
  status: 'ACTIVE' | 'PAUSED' | 'COMPLETED';
  admissionDate: string;
  photoDataUrl?: string;
  portalEmail?: string;
}

export type PortalAccessStatus = 'PENDING_APPROVAL' | 'APPROVED' | 'REVOKED';

export interface PortalAccessRequest {
  id: string;
  email: string;
  studentNameInput?: string;
  verificationCode: string;
  status: PortalAccessStatus;
  linkedStudentId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdmissionFormSubmission {
  id: string;
  name: string;
  fathersName: string;
  mothersName: string;
  dateOfBirth: string;
  bloodGroup: string;
  classOrCourse: string;
  group: string;
  schoolOrCollege: string;
  rollNumber: string;
  academicQualification: string;
  presentAddress: string;
  permanentAddress: string;
  guardianProfession: string;
  mobileNo: string;
  dateOfAdmission: string;
  photoDataUrl?: string;
  fingerprintDataUrl?: string;
  fingerprintVerified: boolean;
  includeFingerprintInPrint: boolean;
  declarationAccepted: boolean;
  status: 'PENDING' | 'APPROVED' | 'ARCHIVED';
  submittedAt: string;
}

export interface AdmissionInquiry {
  id: string;
  studentName: string;
  mobile: string;
  track: TrackType;
  preferredBatch: string;
  message: string;
  status: 'NEW' | 'CONTACTED' | 'ADMITTED' | 'NEXT_BATCH';
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  receiptNo: string;
  studentId: string;
  studentName: string;
  batchName: string;
  month: string;
  year: number;
  amount: number;
  discount: number;
  method: 'Cash' | 'bKash' | 'Nagad' | 'Bank';
  paidAt: string;
  note?: string;
}

export interface ExpenseRecord {
  id: string;
  title: string;
  category: string;
  amount: number;
  date: string;
  paidBy?: string;
  notes?: string;
}

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE';

export interface AttendanceRecord {
  id: string;
  date: string;
  batchId: string;
  batchName: string;
  entries: Record<string, AttendanceStatus>;
}

export interface ExamScoreEntry {
  studentId: string;
  studentName: string;
  studentCode: string;
  obtainedMarks: number;
  remarks?: string;
}

export interface ExamRecord {
  id: string;
  title: string;
  batchId: string;
  batchName: string;
  subject: string;
  totalMarks: number;
  passMarks: number;
  examDate: string;
  published: boolean;
  scores: ExamScoreEntry[];
}

export interface NoticeItem {
  id: string;
  title: string;
  body: string;
  targetTrack: 'ALL' | TrackType;
  published: boolean;
  pinned: boolean;
  date: string;
}

export type AchievementRank = '1st' | '2nd' | '3rd';

export interface AchievementItem {
  id: string;
  studentName: string;
  rank: AchievementRank;
  batchName: string;
  examTitle?: string;
  achievement: string;
  giftPhotoDataUrl?: string;
  year: string;
  published: boolean;
}

export interface ActivityLog {
  id: string;
  action: string;
  actor: string;
  timestamp: string;
}

export interface GradingRule {
  minPercent: number;
  grade: string;
  gpa: string;
}

export type AppView =
  | 'landing'
  | 'admission-form'
  | 'student-portal'
  | 'owner-dashboard'
  | 'notices'
  | 'achievements'
  | 'batch-detail';

export type DashboardTab =
  | 'overview'
  | 'students'
  | 'batches'
  | 'fees'
  | 'payments'
  | 'expenses'
  | 'attendance'
  | 'exams'
  | 'results'
  | 'result-sheets'
  | 'achievements'
  | 'notices'
  | 'inquiries'
  | 'form-fillup'
  | 'cms'
  | 'branding'
  | 'export'
  | 'history'
  | 'account';
