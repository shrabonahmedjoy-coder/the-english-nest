import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  Eye,
  FileText,
  GraduationCap,
  History,
  Pencil,
  Printer,
  Receipt,
  Save,
  User,
} from 'lucide-react';
import { useAppStore } from '../services/store';
import { Batch, PaymentRecord, PortalAccessRequest, Student } from '../types';
import { PaymentReceiptModal } from './PaymentReceiptModal';

export type StudentProfileTabId =
  | 'personal'
  | 'attendance'
  | 'results'
  | 'fee-history'
  | 'receipts'
  | 'academic';

const PROFILE_TABS: Array<{
  id: StudentProfileTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'personal', label: 'Personal Information', icon: User },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
  { id: 'results', label: 'Examination & Results', icon: Award },
  { id: 'fee-history', label: 'Monthly Fee History', icon: CreditCard },
  { id: 'receipts', label: 'Payment Receipts', icon: Receipt },
  { id: 'academic', label: 'Academic History', icon: History },
];

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

interface StudentProfileTabsProps {
  student: Student;
  isOwnerView?: boolean;
  portalRequest?: PortalAccessRequest;
  onCollectPayment?: (student: Student) => void;
  onOpenAdmissionForm?: (preselectedClass?: string) => void;
}

export const StudentProfileTabs: React.FC<StudentProfileTabsProps> = ({
  student,
  isOwnerView = false,
  portalRequest,
  onCollectPayment,
  onOpenAdmissionForm,
}) => {
  const {
    siteConfig,
    batches,
    payments,
    attendance,
    exams,
    admissionForms,
    upsertStudent,
    calculateGrade,
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<StudentProfileTabId>('personal');
  const [receiptState, setReceiptState] = useState<{
    payment: PaymentRecord;
    autoPrint: boolean;
  } | null>(null);
  const [editingPersonal, setEditingPersonal] = useState(false);
  const [editDraft, setEditDraft] = useState<Student>(student);
  const [savedBanner, setSavedBanner] = useState(false);

  const studentBatch: Batch | undefined = useMemo(
    () => batches.find((b) => b.id === student.batchId),
    [batches, student.batchId],
  );

  const matchedAdmissionForm = useMemo(() => {
    const cleanMobile = student.mobile.replace(/\D/g, '');
    return admissionForms.find(
      (f) =>
        (cleanMobile && f.mobileNo.replace(/\D/g, '') === cleanMobile) ||
        f.name.trim().toLowerCase() === student.name.trim().toLowerCase(),
    );
  }, [admissionForms, student.mobile, student.name]);

  const studentPayments = useMemo(
    () =>
      payments
        .filter((p) => p.studentId === student.id)
        .sort((a, b) => b.paidAt.localeCompare(a.paidAt)),
    [payments, student.id],
  );

  const attendanceData = useMemo(() => {
    let present = 0;
    let absent = 0;
    let late = 0;
    const logs: Array<{ id: string; date: string; batchName: string; status: string }> = [];

    attendance.forEach((rec) => {
      const status = rec.entries[student.id];
      if (!status) return;
      if (status === 'PRESENT') present++;
      else if (status === 'ABSENT') absent++;
      else if (status === 'LATE') late++;
      logs.push({
        id: rec.id,
        date: rec.date,
        batchName: rec.batchName,
        status,
      });
    });
    logs.sort((a, b) => b.date.localeCompare(a.date));
    const total = present + absent + late;
    const rate = total > 0 ? Math.round(((present + late) / total) * 100) : 100;
    return { present, absent, late, total, rate, logs };
  }, [attendance, student.id]);

  const examResults = useMemo(() => {
    return exams
      .filter((ex) => (isOwnerView ? true : ex.published))
      .map((ex) => {
        const sorted = [...ex.scores].sort((a, b) => b.obtainedMarks - a.obtainedMarks);
        const idx = sorted.findIndex((s) => s.studentId === student.id);
        if (idx === -1) return null;
        const entry = sorted[idx];
        const gradeInfo = calculateGrade(entry.obtainedMarks, ex.totalMarks);
        return {
          exam: ex,
          score: entry,
          rank: idx + 1,
          totalCandidates: sorted.length,
          ...gradeInfo,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [exams, isOwnerView, student.id, calculateGrade]);

  const activeYear = new Date().getFullYear();
  const feeSummary = useMemo(() => {
    const totalPaid = studentPayments.reduce((sum, p) => sum + p.amount, 0);
    const totalDiscount = studentPayments.reduce((sum, p) => sum + (p.discount || 0), 0);
    return { totalPaid, totalDiscount, count: studentPayments.length };
  }, [studentPayments]);

  return (
    <div className="space-y-5">
      {/* Top Student Summary Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {student.photoDataUrl || matchedAdmissionForm?.photoDataUrl ? (
              <img
                src={student.photoDataUrl || matchedAdmissionForm?.photoDataUrl}
                alt={student.name}
                className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-700 to-sky-600 text-white flex items-center justify-center shrink-0">
                <GraduationCap className="w-8 h-8" />
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-tabular text-xs font-bold px-2.5 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-blue-800">
                  {student.studentCode}
                </span>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                    student.status === 'ACTIVE'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : student.status === 'PAUSED'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-slate-100 text-slate-700 border border-slate-200'
                  }`}
                >
                  {student.status}
                </span>
                {portalRequest && (
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-md font-mono-tabular ${
                      portalRequest.status === 'APPROVED'
                        ? 'bg-sky-50 text-sky-800 border border-sky-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    Portal: {portalRequest.verificationCode} ({portalRequest.status})
                  </span>
                )}
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
                {student.name}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                {student.classLevel} · <strong className="text-slate-800">{student.batchName}</strong> ·{' '}
                {student.schoolOrCollege || 'Institution N/A'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isOwnerView && onCollectPayment && (
              <button
                type="button"
                onClick={() => onCollectPayment(student)}
                className="btn-press inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                <CreditCard className="w-3.5 h-3.5" />
                Record Monthly Fee
              </button>
            )}
            {onOpenAdmissionForm && (
              <button
                type="button"
                onClick={() => onOpenAdmissionForm(`${student.batchName} (${student.classLevel})`)}
                className="btn-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold"
              >
                <FileText className="w-3.5 h-3.5 text-blue-700" />
                Admission Form
              </button>
            )}
          </div>
        </div>

        {/* 6 Profile Tabs */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap gap-1.5">
          {PROFILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-blue-700 text-white shadow-xs'
                    : 'bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: Personal Information */}
      {activeTab === 'personal' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                Personal Information
              </h3>
              <p className="text-xs text-slate-500">
                Saved student profile and admission form records used on official receipts.
              </p>
            </div>
            {isOwnerView && (
              <button
                type="button"
                onClick={() => {
                  setEditDraft({ ...student });
                  setEditingPersonal((v) => !v);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-blue-700 hover:bg-blue-50"
              >
                <Pencil className="w-3.5 h-3.5" />
                {editingPersonal ? 'Cancel Edit' : 'Edit Profile'}
              </button>
            )}
          </div>

          {savedBanner && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-bold text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              Student profile updated successfully.
            </div>
          )}

          {editingPersonal && isOwnerView ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await upsertStudent({
                  ...editDraft,
                  name: editDraft.name.trim() || student.name,
                  portalEmail: editDraft.portalEmail?.trim().toLowerCase() || undefined,
                });
                setEditingPersonal(false);
                setSavedBanner(true);
                setTimeout(() => setSavedBanner(false), 2200);
              }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Student Name</label>
                <input
                  type="text"
                  required
                  value={editDraft.name}
                  onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Guardian Name</label>
                <input
                  type="text"
                  value={editDraft.guardianName}
                  onChange={(e) => setEditDraft({ ...editDraft, guardianName: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Mobile No.</label>
                <input
                  type="tel"
                  value={editDraft.mobile}
                  onChange={(e) => setEditDraft({ ...editDraft, mobile: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Class Level</label>
                <input
                  type="text"
                  value={editDraft.classLevel}
                  onChange={(e) => setEditDraft({ ...editDraft, classLevel: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">School / College</label>
                <input
                  type="text"
                  value={editDraft.schoolOrCollege}
                  onChange={(e) => setEditDraft({ ...editDraft, schoolOrCollege: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Group / Roll</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editDraft.group || ''}
                    onChange={(e) => setEditDraft({ ...editDraft, group: e.target.value })}
                    placeholder="Group"
                    className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={editDraft.rollNumber || ''}
                    onChange={(e) => setEditDraft({ ...editDraft, rollNumber: e.target.value })}
                    placeholder="Roll"
                    className="w-20 rounded-xl border border-slate-300 px-2.5 py-2 text-sm font-mono-tabular"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Present Address</label>
                <input
                  type="text"
                  value={editDraft.presentAddress || ''}
                  onChange={(e) => setEditDraft({ ...editDraft, presentAddress: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Portal Login Email</label>
                <input
                  type="email"
                  value={editDraft.portalEmail || ''}
                  onChange={(e) => setEditDraft({ ...editDraft, portalEmail: e.target.value })}
                  placeholder="student@email.com"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Monthly Fee (৳)</label>
                <input
                  type="number"
                  min={0}
                  value={editDraft.monthlyFee}
                  onChange={(e) => setEditDraft({ ...editDraft, monthlyFee: Number(e.target.value) || 0 })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-2 pt-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save Changes
                </button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
              {[
                ['Full Name', student.name],
                ['Student ID', student.studentCode],
                ['Class / Level', student.classLevel || studentBatch?.classLabel || '—'],
                ['Assigned Batch', `${student.batchName} (${student.track})`],
                ['School / College', student.schoolOrCollege || matchedAdmissionForm?.schoolOrCollege || '—'],
                ['Academic Group & Roll', `${student.group || matchedAdmissionForm?.group || '—'} · Roll ${student.rollNumber || matchedAdmissionForm?.rollNumber || '—'}`],
                ["Father's / Guardian Name", matchedAdmissionForm?.fathersName || student.guardianName],
                ["Mother's Name", matchedAdmissionForm?.mothersName || '—'],
                ['Mobile / WhatsApp', student.mobile],
                ['Portal Linked Email', student.portalEmail || portalRequest?.email || 'Not linked yet'],
                ['Monthly Tuition Fee', `৳${student.monthlyFee.toLocaleString()}`],
                ['Admission Date', student.admissionDate],
                ['Present Address', student.presentAddress || matchedAdmissionForm?.presentAddress || '—'],
                ['Permanent Address', matchedAdmissionForm?.permanentAddress || '—'],
                ['Date of Birth & Blood Group', `${matchedAdmissionForm?.dateOfBirth || '—'} · ${matchedAdmissionForm?.bloodGroup || '—'}`],
              ].map(([label, val]) => (
                <div key={label} className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5">
                  <p className="text-[11px] font-semibold text-slate-500">{label}</p>
                  <p className="font-bold text-slate-900 mt-0.5 break-words">{val}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Attendance */}
      {activeTab === 'attendance' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                Attendance Record
              </h3>
              <p className="text-xs text-slate-500">
                Daily attendance status logged for {student.batchName}.
              </p>
            </div>
            <span className="px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 font-mono-tabular text-sm font-extrabold text-emerald-800">
              {attendanceData.rate}% Attendance Rate
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
              <p className="font-mono-tabular text-xl font-extrabold text-slate-900">
                {attendanceData.total}
              </p>
              <p className="text-xs text-slate-500">Total Sessions</p>
            </div>
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5">
              <p className="font-mono-tabular text-xl font-extrabold text-emerald-800">
                {attendanceData.present}
              </p>
              <p className="text-xs text-emerald-700">Present</p>
            </div>
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5">
              <p className="font-mono-tabular text-xl font-extrabold text-amber-800">
                {attendanceData.late}
              </p>
              <p className="text-xs text-amber-700">Late</p>
            </div>
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5">
              <p className="font-mono-tabular text-xl font-extrabold text-rose-800">
                {attendanceData.absent}
              </p>
              <p className="text-xs text-rose-700">Absent</p>
            </div>
          </div>

          {attendanceData.logs.length === 0 ? (
            <p className="text-sm text-slate-500">No attendance sessions recorded for this student yet.</p>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4">Batch</th>
                    <th className="py-2.5 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {attendanceData.logs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 px-4 font-mono-tabular text-xs font-semibold text-slate-800">
                        {log.date}
                      </td>
                      <td className="py-2.5 px-4 text-slate-700">{log.batchName}</td>
                      <td className="py-2.5 px-4 text-right">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-bold ${
                            log.status === 'PRESENT'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : log.status === 'LATE'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {log.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Examination & Results */}
      {activeTab === 'results' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Examination &amp; Results
            </h3>
            <p className="text-xs text-slate-500">
              Monthly test scores, letter grades, GPA, and merit positions.
            </p>
          </div>

          {examResults.length === 0 ? (
            <p className="text-sm text-slate-500">No examination results recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {examResults.map((res) => (
                <div
                  key={res.exam.id}
                  className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-blue-300 transition-colors"
                >
                  <div>
                    <p className="text-xs font-mono-tabular text-slate-500">
                      {res.exam.examDate} · {res.exam.subject} · {res.exam.batchName}
                    </p>
                    <h4 className="font-bold text-sm text-slate-900 mt-0.5">{res.exam.title}</h4>
                    {res.score.remarks && (
                      <p className="text-xs text-slate-600 mt-1">{res.score.remarks}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <p className="font-mono-tabular text-base font-extrabold text-blue-900">
                        {res.score.obtainedMarks} / {res.exam.totalMarks}
                      </p>
                      <p className="text-xs font-mono-tabular text-slate-500">
                        {res.percent}% · Grade {res.grade} (GPA {res.gpa})
                      </p>
                    </div>
                    <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-center">
                      <p className="text-[10px] font-semibold text-amber-700">Rank</p>
                      <p className="font-mono-tabular text-sm font-extrabold text-amber-900">
                        #{res.rank}/{res.totalCandidates}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Monthly Fee History */}
      {activeTab === 'fee-history' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                Monthly Fee History ({activeYear})
              </h3>
              <p className="text-xs text-slate-500">
                Monthly tuition ledger at ৳{student.monthlyFee.toLocaleString()}/month rate.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-right">
                <p className="text-[10px] font-bold uppercase text-emerald-700">Total Paid</p>
                <p className="font-mono-tabular text-base font-extrabold text-emerald-900">
                  ৳{feeSummary.totalPaid.toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl bg-blue-50 border border-blue-200 px-3.5 py-2 text-right">
                <p className="text-[10px] font-bold uppercase text-blue-700">Months Paid</p>
                <p className="font-mono-tabular text-base font-extrabold text-blue-900">
                  {feeSummary.count}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {MONTHS.map((month) => {
              const paidRec = studentPayments.find(
                (p) => p.month.toLowerCase() === month.toLowerCase() && p.year === activeYear,
              );
              return (
                <div
                  key={month}
                  className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${
                    paidRec
                      ? 'bg-emerald-50/50 border-emerald-200'
                      : 'bg-slate-50/70 border-slate-200'
                  }`}
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {month} {activeYear}
                    </p>
                    {paidRec ? (
                      <p className="text-xs text-emerald-800 font-mono-tabular mt-0.5">
                        ৳{paidRec.amount.toLocaleString()} · {paidRec.paidAt}
                      </p>
                    ) : (
                      <p className="text-xs text-slate-500 mt-0.5 font-mono-tabular">
                        Due: ৳{student.monthlyFee.toLocaleString()}
                      </p>
                    )}
                  </div>

                  {paidRec ? (
                    <button
                      type="button"
                      onClick={() => setReceiptState({ payment: paidRec, autoPrint: false })}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-emerald-300 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold whitespace-nowrap shrink-0"
                    >
                      VIEW RECEIPT
                    </button>
                  ) : (
                    <span className="px-2.5 py-1 rounded-md bg-slate-200/70 text-slate-600 text-[11px] font-bold">
                      UNPAID
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: Payment Receipts */}
      {activeTab === 'receipts' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                Payment Receipts
              </h3>
              <p className="text-xs text-slate-500">
                Confirmed monthly/cash payment receipts with instant View, Print &amp; Save as PDF.
              </p>
            </div>
          </div>

          {studentPayments.length === 0 ? (
            <p className="text-sm text-slate-500">No confirmed payment receipts recorded yet.</p>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                    <th className="py-3 px-4">Receipt No.</th>
                    <th className="py-3 px-4">Billing Month</th>
                    <th className="py-3 px-4">Payment Date</th>
                    <th className="py-3 px-4">Method</th>
                    <th className="py-3 px-4 text-right">Monthly Fee</th>
                    <th className="py-3 px-4 text-right">Paid Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {studentPayments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono-tabular text-xs font-bold text-blue-800">
                        {p.receiptNo}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {p.month} {p.year}
                      </td>
                      <td className="py-3 px-4 font-mono-tabular text-xs text-slate-600">
                        {p.paidAt}
                      </td>
                      <td className="py-3 px-4 text-slate-700">{p.method}</td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-slate-700">
                        ৳{student.monthlyFee.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular font-bold text-emerald-700">
                        ৳{p.amount.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
                          PAID &amp; CONFIRMED
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => setReceiptState({ payment: p, autoPrint: false })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-800 text-xs font-bold"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          VIEW RECEIPT
                        </button>
                        <button
                          type="button"
                          onClick={() => setReceiptState({ payment: p, autoPrint: true })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-blue-700 text-white text-xs font-bold"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          PRINT
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 6: Academic History */}
      {activeTab === 'academic' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Academic History &amp; Batch Enrollment
            </h3>
            <p className="text-xs text-slate-500">
              Enrollment timeline, institution background, and coaching syllabus track.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-blue-800">
                <BookOpen className="w-4 h-4" />
                Current Coaching Batch
              </div>
              <p className="font-display text-base font-bold text-slate-900">
                {student.batchName} ({student.classLevel})
              </p>
              {studentBatch && (
                <>
                  <p className="text-xs text-slate-600">
                    Schedule: <strong>{studentBatch.scheduleDays}</strong> ·{' '}
                    <span className="font-mono-tabular">{studentBatch.scheduleTime}</span>
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {studentBatch.syllabusFocus}
                  </p>
                </>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
                <GraduationCap className="w-4 h-4" />
                School / College &amp; Admission Record
              </div>
              <p className="font-display text-base font-bold text-slate-900">
                {student.schoolOrCollege || matchedAdmissionForm?.schoolOrCollege || 'Institution Not Specified'}
              </p>
              <p className="text-xs text-slate-600">
                Admitted On: <span className="font-mono-tabular font-semibold">{student.admissionDate}</span> ·
                Group: <strong>{student.group || matchedAdmissionForm?.group || '—'}</strong> ·
                Roll: <strong className="font-mono-tabular">{student.rollNumber || matchedAdmissionForm?.rollNumber || '—'}</strong>
              </p>
              <p className="text-xs text-slate-600">
                Prior Academic Qualification:{' '}
                <strong>{matchedAdmissionForm?.academicQualification || 'Verified at admission'}</strong>
              </p>
              <p className="text-xs text-slate-600">
                14-Field Admission Form Status:{' '}
                <strong className="text-emerald-700">
                  {matchedAdmissionForm ? matchedAdmissionForm.status : 'Enrolled by Owner'}
                </strong>
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 p-4">
            <p className="text-xs font-bold text-slate-700 mb-2">Performance Summary</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
              <div className="rounded-lg bg-blue-50/70 border border-blue-100 p-3">
                <p className="text-xs text-blue-700">Exams Completed</p>
                <p className="font-mono-tabular text-lg font-extrabold text-blue-950">
                  {examResults.length}
                </p>
              </div>
              <div className="rounded-lg bg-emerald-50/70 border border-emerald-100 p-3">
                <p className="text-xs text-emerald-700">Attendance Rate</p>
                <p className="font-mono-tabular text-lg font-extrabold text-emerald-950">
                  {attendanceData.rate}%
                </p>
              </div>
              <div className="rounded-lg bg-amber-50/70 border border-amber-100 p-3">
                <p className="text-xs text-amber-700">Confirmed Receipts</p>
                <p className="font-mono-tabular text-lg font-extrabold text-amber-950">
                  {studentPayments.length}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {receiptState && (
        <PaymentReceiptModal
          payment={receiptState.payment}
          student={student}
          batch={studentBatch}
          admissionForm={matchedAdmissionForm}
          siteConfig={siteConfig}
          autoPrint={receiptState.autoPrint}
          onClose={() => setReceiptState(null)}
        />
      )}
    </div>
  );
};
