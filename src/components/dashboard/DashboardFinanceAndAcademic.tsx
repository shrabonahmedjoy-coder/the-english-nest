import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Download,
  Eye,
  Plus,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import { createId, useAppStore } from '../../services/store';
import {
  AttendanceStatus,
  Batch,
  DashboardTab,
  ExamRecord,
  ExamScoreEntry,
  PaymentRecord,
} from '../../types';
import { printPrintableElement } from '../../utils/printHandler';
import { downloadResultSheetPdf } from '../../utils/resultSheetPdf';
import { PaymentReceiptModal } from '../PaymentReceiptModal';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const DashboardFinanceAndAcademic: React.FC<{
  activeTab: DashboardTab;
  preselectedPaymentStudentId?: string;
}> = ({ activeTab, preselectedPaymentStudentId }) => {
  const {
    siteConfig,
    batches,
    upsertBatch,
    students,
    payments,
    addPayment,
    deletePayment,
    expenses,
    addExpense,
    deleteExpense,
    attendance,
    saveAttendance,
    exams,
    upsertExam,
    deleteExam,
    admissionForms,
    calculateGrade,
  } = useAppStore();

  // Fee Structure editing state (holds drafts ONLY while user is actively typing)
  const [editingFees, setEditingFees] = useState<
    Record<string, { monthly: string; admission: string; fullCourse: string }>
  >({});
  const [savingFeeId, setSavingFeeId] = useState<string>('');
  const [feeFeedback, setFeeFeedback] = useState<{
    id: string;
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Payments form & receipt modal
  const [payStudentId, setPayStudentId] = useState(preselectedPaymentStudentId || students[0]?.id || '');
  const [payMonth, setPayMonth] = useState(MONTHS[new Date().getMonth()]);
  const [payYear, setPayYear] = useState(new Date().getFullYear());
  const [payAmount, setPayAmount] = useState(String(students[0]?.monthlyFee || 1500));
  const [payDiscount, setPayDiscount] = useState('0');
  const [payMethod, setPayMethod] = useState<'Cash' | 'bKash' | 'Nagad' | 'Bank'>('Cash');
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [payNote, setPayNote] = useState('');
  const [receiptModalState, setReceiptModalState] = useState<{
    payment: PaymentRecord;
    autoPrint: boolean;
  } | null>(null);

  useEffect(() => {
    if (!preselectedPaymentStudentId) return;
    const stu = students.find((s) => s.id === preselectedPaymentStudentId);
    if (stu) {
      setPayStudentId(stu.id);
      setPayAmount(String(stu.monthlyFee));
    }
  }, [preselectedPaymentStudentId, students]);

  // Expenses free-text form
  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expDate, setExpDate] = useState(new Date().toISOString().slice(0, 10));
  const [expPaidBy, setExpPaidBy] = useState(siteConfig.ownerName);
  const [expNotes, setExpNotes] = useState('');

  // Attendance state
  const [attBatchId, setAttBatchId] = useState(batches[0]?.id || '');
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10));
  const [attEntries, setAttEntries] = useState<Record<string, AttendanceStatus>>({});
  const [attSavedMsg, setAttSavedMsg] = useState(false);

  // Exams state
  const [examTitle, setExamTitle] = useState('');
  const [examBatchId, setExamBatchId] = useState(batches[0]?.id || '');
  const [examSubject, setExamSubject] = useState('English 1st & 2nd Paper');
  const [examTotal, setExamTotal] = useState('100');
  const [examPass, setExamPass] = useState('40');
  const [examDate, setExamDate] = useState(new Date().toISOString().slice(0, 10));

  // Results & Rankings state
  const [selectedExamId, setSelectedExamId] = useState(exams[0]?.id || '');
  const [scoreDrafts, setScoreDrafts] = useState<Record<string, { marks: string; remarks: string }>>({});
  const [scoresSavedMsg, setScoresSavedMsg] = useState(false);

  // Result Sheets & Printable Result Modal state
  const [sheetExamId, setSheetExamId] = useState(exams[0]?.id || '');
  const resultSheetRef = useRef<HTMLDivElement | null>(null);
  const resultsPrintModalRef = useRef<HTMLDivElement | null>(null);
  const [resultsPrintModalOpen, setResultsPrintModalOpen] = useState<{
    exam: ExamRecord;
    autoPrint: boolean;
  } | null>(null);
  const [sheetPrintBlocked, setSheetPrintBlocked] = useState(false);
  const [resultsPrintBlocked, setResultsPrintBlocked] = useState(false);
  const [resultPdfSavedMsg, setResultPdfSavedMsg] = useState(false);

  // Attendance batch students
  const attBatchStudents = useMemo(
    () => students.filter((s) => s.batchId === attBatchId && s.status === 'ACTIVE'),
    [students, attBatchId],
  );

  // Selected Exam for Results
  const selectedExam = useMemo(
    () => exams.find((e) => e.id === selectedExamId) || exams[0],
    [exams, selectedExamId],
  );

  const selectedExamStudents = useMemo(() => {
    if (!selectedExam) return [];
    return students.filter((s) => s.batchId === selectedExam.batchId);
  }, [students, selectedExam]);

  const sheetExam = useMemo(
    () => exams.find((e) => e.id === sheetExamId) || exams[0],
    [exams, sheetExamId],
  );

  useEffect(() => {
    if (!resultsPrintModalOpen?.autoPrint) return;
    let cancelled = false;
    const rafId = requestAnimationFrame(() => {
      if (cancelled) return;
      void printPrintableElement(resultsPrintModalRef.current, {
        documentTitle: `Result-Sheet-${resultsPrintModalOpen.exam.title}`,
        onBlocked: () => {
          if (!cancelled) setResultsPrintBlocked(true);
        },
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [resultsPrintModalOpen]);

  const handleDownloadResultPdf = (examToExport: ExamRecord) => {
    downloadResultSheetPdf({
      exam: examToExport,
      siteConfig,
      calculateGrade,
    });
    setResultPdfSavedMsg(true);
    setTimeout(() => setResultPdfSavedMsg(false), 2600);
  };

  const renderOfficialResultSheetCard = (
    examToRender: ExamRecord,
    cardRef: React.RefObject<HTMLDivElement | null>,
    elementId: string,
  ) => {
    const scoresSorted = [...examToRender.scores].sort(
      (a, b) => b.obtainedMarks - a.obtainedMarks,
    );
    return (
      <div
        ref={cardRef}
        id={elementId}
        className="print-only-sheet bg-white border border-slate-200 rounded-2xl p-8 max-w-4xl mx-auto"
      >
        <div className="flex items-center justify-between border-b-2 border-blue-900 pb-4">
          <div className="flex items-center gap-3">
            <img
              src={siteConfig.logoUrl || '/assets/aistudio/image_695a812f.png'}
              alt={siteConfig.centreName}
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-full object-cover border border-slate-900"
            />
            <div>
              <h3 className="font-display text-2xl font-extrabold text-blue-950 uppercase">
                {siteConfig.centreName}
              </h3>
              <p className="text-xs text-slate-600">
                {siteConfig.addressBuilding} ({siteConfig.addressFloor}), {siteConfig.addressArea}
              </p>
              <p className="text-xs font-mono-tabular text-blue-800 font-semibold">
                Official WhatsApp: {siteConfig.officialWhatsapp}
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="px-3 py-1 rounded-lg bg-blue-950 text-white text-xs font-bold uppercase">
              Official Result Sheet
            </span>
            <p className="text-xs font-mono-tabular text-slate-500 mt-1.5">
              Exam Date: {examToRender.examDate}
            </p>
          </div>
        </div>

        <div className="mt-5 mb-4">
          <h4 className="font-display text-lg font-bold text-slate-900">{examToRender.title}</h4>
          <p className="text-xs text-slate-600">
            Batch: <strong>{examToRender.batchName}</strong> · Subject:{' '}
            <strong>{examToRender.subject}</strong> · Total Marks:{' '}
            <strong>{examToRender.totalMarks}</strong> · Pass Marks:{' '}
            <strong>{examToRender.passMarks}</strong>
          </p>
        </div>

        <table className="w-full text-left text-sm border border-slate-300">
          <thead>
            <tr className="bg-blue-50 border-b border-slate-300 text-xs font-bold text-blue-950">
              <th className="py-2.5 px-3 border-r border-slate-300">Merit</th>
              <th className="py-2.5 px-3 border-r border-slate-300">Student ID</th>
              <th className="py-2.5 px-3 border-r border-slate-300">Student Name</th>
              <th className="py-2.5 px-3 border-r border-slate-300 text-right">Marks</th>
              <th className="py-2.5 px-3 border-r border-slate-300 text-right">Percentage</th>
              <th className="py-2.5 px-3 text-center">Grade / GPA</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {scoresSorted.map((sc, i) => {
              const g = calculateGrade(sc.obtainedMarks, examToRender.totalMarks);
              return (
                <tr key={sc.studentId}>
                  <td className="py-2.5 px-3 border-r border-slate-200 font-mono-tabular font-bold">
                    #{i + 1}
                  </td>
                  <td className="py-2.5 px-3 border-r border-slate-200 font-mono-tabular text-xs">
                    {sc.studentCode}
                  </td>
                  <td className="py-2.5 px-3 border-r border-slate-200 font-semibold">
                    {sc.studentName}
                  </td>
                  <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono-tabular font-bold">
                    {sc.obtainedMarks} / {examToRender.totalMarks}
                  </td>
                  <td className="py-2.5 px-3 border-r border-slate-200 text-right font-mono-tabular">
                    {g.percent}%
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono-tabular font-bold">
                    {g.grade} ({g.gpa})
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="mt-12 flex items-end justify-between text-xs">
          <p className="text-slate-500">
            Issued by {siteConfig.centreName} · {siteConfig.ownerName} ({siteConfig.ownerQualification})
          </p>
          <div className="text-center w-48">
            {siteConfig.founderSignatureDataUrl && (
              <img
                src={siteConfig.founderSignatureDataUrl}
                alt="Director signature"
                className="max-h-10 mx-auto mb-1 object-contain"
              />
            )}
            <div className="border-t border-slate-700 pt-1 font-bold text-slate-900">
              Director Signature
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (activeTab === 'fees') {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Fee Structure</h2>
          <p className="text-sm text-slate-500 mt-1">
            Adjust monthly tuition and admission fees per track &amp; batch. Changes sync live to Firestore and reflect immediately everywhere.
          </p>
        </div>

        {feeFeedback && (
          <div
            role={feeFeedback.type === 'error' ? 'alert' : 'status'}
            className={`rounded-xl px-4 py-3 text-xs font-bold border ${
              feeFeedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {feeFeedback.message}
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                  <th className="py-3.5 px-5">Batch</th>
                  <th className="py-3.5 px-5">Track / Class</th>
                  <th className="py-3.5 px-5">Monthly Fee (৳)</th>
                  <th className="py-3.5 px-5">Admission Fee (৳)</th>
                  <th className="py-3.5 px-5 text-right">Save</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {batches.map((b: Batch) => {
                  const draft = editingFees[b.id] ?? {
                    monthly: String(b.monthlyFee ?? 0),
                    admission: String(b.admissionFee ?? 0),
                    fullCourse:
                      b.fullCourseFee !== undefined ? String(b.fullCourseFee) : '',
                  };
                  const isSaving = savingFeeId === b.id;
                  const isSaved =
                    feeFeedback?.id === b.id && feeFeedback.type === 'success';
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5 font-bold text-slate-900">{b.name}</td>
                      <td className="py-3.5 px-5 text-slate-600">
                        {b.track} · {b.classLabel}
                      </td>
                      <td className="py-3.5 px-5">
                        <div className="flex flex-col gap-1.5">
                          <input
                            type="number"
                            min={0}
                            inputMode="numeric"
                            value={draft.monthly}
                            onChange={(e) => {
                              const value = e.target.value;
                              setEditingFees((prev) => ({
                                ...prev,
                                [b.id]: { ...draft, monthly: value },
                              }));
                            }}
                            className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-mono-tabular focus:border-blue-600 focus:outline-none"
                          />
                          {b.track === 'SPOKEN' && (
                            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                              <span>Full:</span>
                              <input
                                type="number"
                                min={0}
                                inputMode="numeric"
                                placeholder="6000"
                                value={draft.fullCourse}
                                onChange={(e) => {
                                  const value = e.target.value;
                                  setEditingFees((prev) => ({
                                    ...prev,
                                    [b.id]: { ...draft, fullCourse: value },
                                  }));
                                }}
                                className="w-20 rounded-md border border-slate-300 bg-white px-2 py-0.5 text-xs font-mono-tabular text-slate-900 focus:border-blue-600 focus:outline-none"
                              />
                            </label>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-5">
                        <input
                          type="number"
                          min={0}
                          inputMode="numeric"
                          value={draft.admission}
                          onChange={(e) => {
                            const value = e.target.value;
                            setEditingFees((prev) => ({
                              ...prev,
                              [b.id]: { ...draft, admission: value },
                            }));
                          }}
                          className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-mono-tabular focus:border-blue-600 focus:outline-none"
                        />
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={async () => {
                            setSavingFeeId(b.id);
                            setFeeFeedback(null);
                            try {
                              const parsedMonthly = Number(draft.monthly);
                              const parsedAdmission = Number(draft.admission);
                              const parsedFull =
                                b.track === 'SPOKEN' && draft.fullCourse.trim() !== ''
                                  ? Number(draft.fullCourse)
                                  : undefined;
                              const res = await upsertBatch({
                                ...b,
                                monthlyFee: Number.isFinite(parsedMonthly) && parsedMonthly >= 0 ? parsedMonthly : 0,
                                admissionFee: Number.isFinite(parsedAdmission) && parsedAdmission >= 0 ? parsedAdmission : 0,
                                fullCourseFee:
                                  b.track === 'SPOKEN'
                                    ? parsedFull !== undefined && Number.isFinite(parsedFull) && parsedFull >= 0
                                      ? parsedFull
                                      : undefined
                                    : b.fullCourseFee,
                              });
                              if (res.ok) {
                                setEditingFees((prev) => {
                                  const next = { ...prev };
                                  delete next[b.id];
                                  return next;
                                });
                                setFeeFeedback({
                                  id: b.id,
                                  type: 'success',
                                  message: `${b.name} fee updated and synced live.`,
                                });
                                setTimeout(() => {
                                  setFeeFeedback((curr) => (curr?.id === b.id ? null : curr));
                                }, 3000);
                              } else {
                                setFeeFeedback({
                                  id: b.id,
                                  type: 'error',
                                  message: res.error || `Failed to save ${b.name} fee to Firestore.`,
                                });
                              }
                            } finally {
                              setSavingFeeId('');
                            }
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                        >
                          {isSaving ? 'Saving…' : isSaved ? 'Saved' : 'Update Fee'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'payments') {
    const totalCollected = payments.reduce((sum, p) => sum + p.amount, 0);
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">Monthly Payments</h2>
            <p className="text-sm text-slate-500 mt-1">
              Collect tuition fees and generate official receipts.
            </p>
          </div>
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2 text-right">
            <p className="text-[11px] font-semibold text-emerald-700">Total Income Recorded</p>
            <p className="font-mono-tabular text-lg font-extrabold text-emerald-900">
              ৳{totalCollected.toLocaleString()}
            </p>
          </div>
        </div>

        {/* Record New Payment */}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const stu = students.find((s) => s.id === payStudentId);
            if (!stu) return;
            await addPayment({
              studentId: stu.id,
              studentName: stu.name,
              batchName: stu.batchName,
              month: payMonth,
              year: Number(payYear),
              amount: Number(payAmount) || 0,
              discount: Number(payDiscount) || 0,
              method: payMethod,
              paidAt: payDate,
              note: payNote.trim(),
            });
            setPayNote('');
          }}
          className="bg-white border border-slate-200 rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Student</label>
            <select
              value={payStudentId}
              onChange={(e) => {
                setPayStudentId(e.target.value);
                const s = students.find((st) => st.id === e.target.value);
                if (s) setPayAmount(String(s.monthlyFee));
              }}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.batchName})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Month &amp; Year</label>
            <div className="flex gap-2">
              <select
                value={payMonth}
                onChange={(e) => setPayMonth(e.target.value)}
                className="flex-1 rounded-xl border border-slate-300 px-2.5 py-2 text-sm"
              >
                {MONTHS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={payYear}
                onChange={(e) => setPayYear(Number(e.target.value))}
                className="w-20 rounded-xl border border-slate-300 px-2.5 py-2 text-sm font-mono-tabular"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Amount (৳) &amp; Discount</label>
            <div className="flex gap-2">
              <input
                type="number"
                required
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
              />
              <input
                type="number"
                value={payDiscount}
                onChange={(e) => setPayDiscount(e.target.value)}
                placeholder="Disc"
                className="w-20 rounded-xl border border-slate-300 px-2.5 py-2 text-sm font-mono-tabular"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Method &amp; Date</label>
            <div className="flex gap-2">
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value as typeof payMethod)}
                className="rounded-xl border border-slate-300 px-2.5 py-2 text-sm"
              >
                <option value="Cash">Cash</option>
                <option value="bKash">bKash</option>
                <option value="Nagad">Nagad</option>
                <option value="Bank">Bank</option>
              </select>
              <input
                type="date"
                value={payDate}
                onChange={(e) => setPayDate(e.target.value)}
                className="flex-1 rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-mono-tabular"
              />
            </div>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <input
              type="text"
              value={payNote}
              onChange={(e) => setPayNote(e.target.value)}
              placeholder="Optional payment note or transaction reference..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Confirm Payment
            </button>
          </div>
        </form>

        {/* Receipts Table */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                  <th className="py-3 px-4">Receipt No.</th>
                  <th className="py-3 px-4">Student &amp; ID</th>
                  <th className="py-3 px-4">Batch</th>
                  <th className="py-3 px-4">Billing Month</th>
                  <th className="py-3 px-4">Payment Date</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4 text-right">Paid Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => {
                  const stu = students.find((s) => s.id === p.studentId);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono-tabular text-xs font-bold text-blue-800 whitespace-nowrap">
                        {p.receiptNo}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{stu?.name || p.studentName}</p>
                        <p className="text-[11px] font-mono-tabular text-slate-500">
                          {stu?.studentCode || '—'} · {stu?.classLevel || p.batchName}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-slate-700 font-medium whitespace-nowrap">
                        {p.batchName}
                      </td>
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                        {p.month} {p.year}
                      </td>
                      <td className="py-3 px-4 font-mono-tabular text-xs text-slate-600 whitespace-nowrap">
                        {p.paidAt}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{p.method}</td>
                      <td className="py-3 px-4 text-right font-mono-tabular whitespace-nowrap">
                        <p className="font-bold text-emerald-700">৳{p.amount.toLocaleString()}</p>
                        {stu && (
                          <p className="text-[10px] text-slate-400">
                            Fee: ৳{stu.monthlyFee.toLocaleString()}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
                          PAID &amp; CONFIRMED
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => setReceiptModalState({ payment: p, autoPrint: false })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-800 text-xs font-bold"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          VIEW RECEIPT
                        </button>
                        <button
                          type="button"
                          onClick={() => setReceiptModalState({ payment: p, autoPrint: true })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-blue-700 text-white text-xs font-bold"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          PRINT
                        </button>
                        <button
                          type="button"
                          onClick={() => deletePayment(p.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 align-middle"
                          title="Delete receipt"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {receiptModalState && (() => {
          const p = receiptModalState.payment;
          const stu = students.find((s) => s.id === p.studentId);
          const batch = batches.find((b) => b.id === stu?.batchId || b.name === p.batchName);
          const cleanMob = stu?.mobile.replace(/\D/g, '') || '';
          const adm = admissionForms.find(
            (f) =>
              (cleanMob && f.mobileNo.replace(/\D/g, '') === cleanMob) ||
              f.name.trim().toLowerCase() === (stu?.name || p.studentName).trim().toLowerCase(),
          );
          return (
            <PaymentReceiptModal
              payment={p}
              student={stu}
              batch={batch}
              admissionForm={adm}
              siteConfig={siteConfig}
              autoPrint={receiptModalState.autoPrint}
              onClose={() => setReceiptModalState(null)}
            />
          );
        })()}
      </div>
    );
  }

  if (activeTab === 'expenses') {
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Expenses (Flexible Entries)
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Enter any free-text expense item and custom category—no rigid preset lock.
            </p>
          </div>
          <div className="bg-rose-50 border border-rose-200 rounded-xl px-4 py-2 text-right">
            <p className="text-[11px] font-semibold text-rose-700">Total Expenses</p>
            <p className="font-mono-tabular text-lg font-extrabold text-rose-900">
              ৳{totalExpenses.toLocaleString()}
            </p>
          </div>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!expTitle.trim() || !expAmount) return;
            await addExpense({
              title: expTitle.trim(),
              category: expCategory.trim() || 'General',
              amount: Number(expAmount) || 0,
              date: expDate,
              paidBy: expPaidBy.trim(),
              notes: expNotes.trim(),
            });
            setExpTitle('');
            setExpCategory('');
            setExpAmount('');
            setExpNotes('');
          }}
          className="bg-white border border-slate-200 rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Expense Description (Free Text) *
            </label>
            <input
              type="text"
              required
              value={expTitle}
              onChange={(e) => setExpTitle(e.target.value)}
              placeholder="e.g. Lecture Sheet Photocopy, Hall Electricity, Tea & Snacks"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Category (Any Custom Label)
            </label>
            <input
              type="text"
              value={expCategory}
              onChange={(e) => setExpCategory(e.target.value)}
              placeholder="e.g. Rent, Printing, Utilities"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Amount (৳) *
            </label>
            <input
              type="number"
              required
              min={0}
              value={expAmount}
              onChange={(e) => setExpAmount(e.target.value)}
              placeholder="0"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono-tabular"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Date</label>
            <input
              type="date"
              value={expDate}
              onChange={(e) => setExpDate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono-tabular"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Paid By</label>
            <input
              type="text"
              value={expPaidBy}
              onChange={(e) => setExpPaidBy(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Notes</label>
            <input
              type="text"
              value={expNotes}
              onChange={(e) => setExpNotes(e.target.value)}
              placeholder="Optional note"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Add Expense
            </button>
          </div>
        </form>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Paid By</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expenses.map((ex) => (
                  <tr key={ex.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono-tabular text-xs text-slate-600">
                      {ex.date}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{ex.title}</p>
                      {ex.notes && <p className="text-xs text-slate-500">{ex.notes}</p>}
                    </td>
                    <td className="py-3 px-4 text-slate-700">{ex.category}</td>
                    <td className="py-3 px-4 text-slate-600">{ex.paidBy || '—'}</td>
                    <td className="py-3 px-4 text-right font-mono-tabular font-bold text-rose-700">
                      ৳{ex.amount.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => deleteExpense(ex.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'attendance') {
    const existingAtt = attendance.find(
      (a) => a.batchId === attBatchId && a.date === attDate,
    );
    const currentEntries = { ...(existingAtt?.entries || {}), ...attEntries };

    return (
      <div className="space-y-6">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Daily Attendance</h2>
          <p className="text-sm text-slate-500 mt-1">
            Mark Present, Absent, or Late per batch and date.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Batch</label>
              <select
                value={attBatchId}
                onChange={(e) => {
                  setAttBatchId(e.target.value);
                  setAttEntries({});
                }}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} — {b.classLabel}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Date</label>
              <input
                type="date"
                value={attDate}
                onChange={(e) => {
                  setAttDate(e.target.value);
                  setAttEntries({});
                }}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                const next: Record<string, AttendanceStatus> = {};
                attBatchStudents.forEach((s) => {
                  next[s.id] = 'PRESENT';
                });
                setAttEntries(next);
              }}
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700"
            >
              Mark All Present
            </button>
            <button
              type="button"
              onClick={async () => {
                const batchObj = batches.find((b) => b.id === attBatchId);
                await saveAttendance({
                  id: `att-${attBatchId}-${attDate}`,
                  date: attDate,
                  batchId: attBatchId,
                  batchName: batchObj?.name || attBatchId,
                  entries: currentEntries,
                });
                setAttSavedMsg(true);
                setTimeout(() => setAttSavedMsg(false), 2000);
              }}
              className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              {attSavedMsg ? 'Attendance Saved' : 'Save Attendance'}
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          {attBatchStudents.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">
              No active students enrolled in this batch yet.
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Student Name</th>
                  <th className="py-3 px-4">Mobile</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attBatchStudents.map((s) => {
                  const st = currentEntries[s.id] || 'PRESENT';
                  return (
                    <tr key={s.id}>
                      <td className="py-3 px-4 font-mono-tabular text-xs font-bold text-blue-700">
                        {s.studentCode}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">{s.name}</td>
                      <td className="py-3 px-4 font-mono-tabular text-xs text-slate-600">
                        {s.mobile}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex rounded-xl border border-slate-200 p-0.5 bg-slate-50">
                          {(['PRESENT', 'LATE', 'ABSENT'] as const).map((statusOption) => (
                            <button
                              key={statusOption}
                              type="button"
                              onClick={() =>
                                setAttEntries((prev) => ({
                                  ...prev,
                                  [s.id]: statusOption,
                                }))
                              }
                              className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                                st === statusOption
                                  ? statusOption === 'PRESENT'
                                    ? 'bg-emerald-600 text-white'
                                    : statusOption === 'LATE'
                                      ? 'bg-amber-500 text-white'
                                      : 'bg-rose-600 text-white'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {statusOption}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    );
  }

  if (activeTab === 'exams') {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Monthly Examinations</h2>
          <p className="text-sm text-slate-500 mt-1">
            Schedule monthly tests and toggle publication to Student Portal.
          </p>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!examTitle.trim()) return;
            const b = batches.find((item) => item.id === examBatchId);
            const newExam: ExamRecord = {
              id: createId('exam'),
              title: examTitle.trim(),
              batchId: examBatchId,
              batchName: b?.name || examBatchId,
              subject: examSubject.trim() || 'English',
              totalMarks: Number(examTotal) || 100,
              passMarks: Number(examPass) || 40,
              examDate,
              published: false,
              scores: [],
            };
            await upsertExam(newExam);
            setExamTitle('');
            setSelectedExamId(newExam.id);
          }}
          className="bg-white border border-slate-200 rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4"
        >
          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Exam Title *</label>
            <input
              type="text"
              required
              value={examTitle}
              onChange={(e) => setExamTitle(e.target.value)}
              placeholder="e.g. January Grammar Assessment"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Batch</label>
            <select
              value={examBatchId}
              onChange={(e) => setExamBatchId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Subject</label>
            <input
              type="text"
              value={examSubject}
              onChange={(e) => setExamSubject(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Total / Pass</label>
            <div className="flex gap-1.5">
              <input
                type="number"
                value={examTotal}
                onChange={(e) => setExamTotal(e.target.value)}
                className="w-1/2 rounded-xl border border-slate-300 px-2.5 py-2 text-sm font-mono-tabular"
              />
              <input
                type="number"
                value={examPass}
                onChange={(e) => setExamPass(e.target.value)}
                className="w-1/2 rounded-xl border border-slate-300 px-2.5 py-2 text-sm font-mono-tabular"
              />
            </div>
          </div>
          <div className="flex flex-col justify-between">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Exam Date</label>
            <div className="flex gap-2">
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-2 py-2 text-xs font-mono-tabular"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold shrink-0"
              >
                Create
              </button>
            </div>
          </div>
        </form>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                <th className="py-3 px-4">Exam Title</th>
                <th className="py-3 px-4">Batch</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-right">Marks</th>
                <th className="py-3 px-4">Visibility</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {exams.map((ex) => (
                <tr key={ex.id}>
                  <td className="py-3 px-4">
                    <p className="font-bold text-slate-900">{ex.title}</p>
                    <p className="text-xs text-slate-500">{ex.subject}</p>
                  </td>
                  <td className="py-3 px-4 text-slate-700">{ex.batchName}</td>
                  <td className="py-3 px-4 font-mono-tabular text-xs text-slate-600">
                    {ex.examDate}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-tabular">
                    {ex.totalMarks} (Pass {ex.passMarks})
                  </td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => upsertExam({ ...ex, published: !ex.published })}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                        ex.published
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      {ex.published ? 'Published' : 'Draft'}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => deleteExam(ex.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (activeTab === 'results') {
    const rankedScores = selectedExam
      ? [...selectedExam.scores].sort((a, b) => b.obtainedMarks - a.obtainedMarks)
      : [];

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Results &amp; Rankings
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Enter marks for students and auto-calculate letter grades, GPA, and merit positions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedExam?.id || ''}
              onChange={(e) => {
                setSelectedExamId(e.target.value);
                setScoreDrafts({});
              }}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold"
            >
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.title} ({ex.batchName})
                </option>
              ))}
            </select>
            {selectedExam && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setResultsPrintBlocked(false);
                    setResultsPrintModalOpen({ exam: selectedExam, autoPrint: true });
                  }}
                  className="btn-press inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold"
                >
                  <Printer className="w-4 h-4" />
                  Print Result Sheet
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadResultPdf(selectedExam)}
                  className="btn-press inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold"
                >
                  <Download className="w-4 h-4" />
                  {resultPdfSavedMsg ? 'PDF Downloaded' : 'Save as PDF'}
                </button>
              </>
            )}
          </div>
        </div>

        {selectedExam && (
          <>
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-base text-slate-900">{selectedExam.title}</h3>
                  <p className="text-xs text-slate-500">
                    {selectedExam.batchName} · Total Marks: {selectedExam.totalMarks}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const updatedScores: ExamScoreEntry[] = selectedExamStudents.map((stu) => {
                      const existingScore = selectedExam.scores.find(
                        (sc) => sc.studentId === stu.id,
                      );
                      const draft = scoreDrafts[stu.id];
                      const obtained = draft
                        ? Number(draft.marks) || 0
                        : existingScore?.obtainedMarks ?? 0;
                      const remarks = draft
                        ? draft.remarks
                        : existingScore?.remarks || '';
                      return {
                        studentId: stu.id,
                        studentName: stu.name,
                        studentCode: stu.studentCode,
                        obtainedMarks: obtained,
                        remarks,
                      };
                    });
                    await upsertExam({
                      ...selectedExam,
                      scores: updatedScores,
                      published: true,
                    });
                    setScoresSavedMsg(true);
                    setTimeout(() => setScoresSavedMsg(false), 2000);
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold"
                >
                  {scoresSavedMsg ? 'Published & Saved!' : 'Save & Publish Marks'}
                </button>
              </div>

              {selectedExamStudents.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No students enrolled in {selectedExam.batchName} yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {selectedExamStudents.map((stu) => {
                    const prev = selectedExam.scores.find((s) => s.studentId === stu.id);
                    const draft = scoreDrafts[stu.id] || {
                      marks: String(prev?.obtainedMarks ?? ''),
                      remarks: prev?.remarks ?? '',
                    };
                    return (
                      <div
                        key={stu.id}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center p-3 rounded-xl border border-slate-200 bg-slate-50/60"
                      >
                        <div className="sm:col-span-4">
                          <p className="text-sm font-bold text-slate-900">{stu.name}</p>
                          <p className="text-xs font-mono-tabular text-slate-500">
                            {stu.studentCode}
                          </p>
                        </div>
                        <div className="sm:col-span-3">
                          <input
                            type="number"
                            min={0}
                            max={selectedExam.totalMarks}
                            value={draft.marks}
                            onChange={(e) =>
                              setScoreDrafts((p) => ({
                                ...p,
                                [stu.id]: { ...draft, marks: e.target.value },
                              }))
                            }
                            placeholder={`Marks / ${selectedExam.totalMarks}`}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-mono-tabular"
                          />
                        </div>
                        <div className="sm:col-span-5">
                          <input
                            type="text"
                            value={draft.remarks}
                            onChange={(e) =>
                              setScoreDrafts((p) => ({
                                ...p,
                                [stu.id]: { ...draft, remarks: e.target.value },
                              }))
                            }
                            placeholder="Teacher remarks..."
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Merit Rankings Preview */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200">
                <h3 className="font-bold text-sm text-slate-800">Merit Rankings</h3>
              </div>
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-3 px-4">Rank</th>
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4 text-right">Obtained</th>
                    <th className="py-3 px-4 text-right">%</th>
                    <th className="py-3 px-4 text-right">Grade (GPA)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rankedScores.map((sc, idx) => {
                    const g = calculateGrade(sc.obtainedMarks, selectedExam.totalMarks);
                    return (
                      <tr key={sc.studentId}>
                        <td className="py-3 px-4 font-mono-tabular font-extrabold text-amber-700">
                          #{idx + 1}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-bold text-slate-900">{sc.studentName}</p>
                          <p className="text-xs font-mono-tabular text-slate-500">
                            {sc.studentCode}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-right font-mono-tabular font-bold">
                          {sc.obtainedMarks} / {selectedExam.totalMarks}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-tabular">{g.percent}%</td>
                        <td className="py-3 px-4 text-right font-mono-tabular font-bold text-blue-800">
                          {g.grade} ({g.gpa})
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        {resultsPrintModalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setResultsPrintModalOpen(null)}
            className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="animate-modal-pop w-full max-w-4xl my-auto space-y-3"
            >
              <div className="no-print bg-white border border-slate-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-lg">
                <span className="text-xs font-bold text-slate-800">
                  Official Result Sheet Preview · {resultsPrintModalOpen.exam.title}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setResultsPrintBlocked(false);
                      void printPrintableElement(resultsPrintModalRef.current, {
                        documentTitle: `Result-Sheet-${resultsPrintModalOpen.exam.title}`,
                        onBlocked: () => setResultsPrintBlocked(true),
                      });
                    }}
                    className="btn-press inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    PRINT RESULT SHEET
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadResultPdf(resultsPrintModalOpen.exam)}
                    className="btn-press inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {resultPdfSavedMsg ? 'PDF DOWNLOADED' : 'SAVE AS PDF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setResultsPrintModalOpen(null)}
                    aria-label="Close result print modal"
                    className="w-8 h-8 rounded-xl border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-100"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {resultsPrintBlocked && (
                <div className="no-print bg-amber-50 border border-amber-300 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950 shadow-sm">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Print dialog was blocked or unavailable in this preview frame.</p>
                      <p className="text-amber-800 mt-0.5">
                        Click <strong>Retry Print</strong> directly or click <strong>Save as PDF</strong> to download the A4 result sheet.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setResultsPrintBlocked(false);
                        void printPrintableElement(resultsPrintModalRef.current, {
                          documentTitle: `Result-Sheet-${resultsPrintModalOpen.exam.title}`,
                          onBlocked: () => setResultsPrintBlocked(true),
                        });
                      }}
                      className="px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-bold"
                    >
                      Retry Print
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadResultPdf(resultsPrintModalOpen.exam)}
                      className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold"
                    >
                      Save as PDF
                    </button>
                  </div>
                </div>
              )}

              {renderOfficialResultSheetCard(
                resultsPrintModalOpen.exam,
                resultsPrintModalRef,
                'official-result-sheet-modal',
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // activeTab === 'result-sheets'
  const triggerDirectSheetPrint = () => {
    if (!sheetExam) return;
    setSheetPrintBlocked(false);
    void printPrintableElement(resultSheetRef.current, {
      documentTitle: `Result-Sheet-${sheetExam.title}`,
      onBlocked: () => setSheetPrintBlocked(true),
    });
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Printable Result Sheets (A4)
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Official branded result transcript ready for A4 print or PDF export.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={sheetExam?.id || ''}
            onChange={(e) => {
              setSheetExamId(e.target.value);
              setSheetPrintBlocked(false);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold"
          >
            {exams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.title} ({ex.batchName})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={triggerDirectSheetPrint}
            className="btn-press inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold"
          >
            <Printer className="w-4 h-4" />
            Print Result Sheet
          </button>
          {sheetExam && (
            <button
              type="button"
              onClick={() => handleDownloadResultPdf(sheetExam)}
              className="btn-press inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold"
            >
              <Download className="w-4 h-4" />
              {resultPdfSavedMsg ? 'PDF Downloaded' : 'Save as PDF'}
            </button>
          )}
        </div>
      </div>

      {sheetPrintBlocked && sheetExam && (
        <div className="no-print bg-amber-50 border border-amber-300 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950 shadow-sm max-w-4xl mx-auto">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Print dialog was blocked or unavailable in this preview frame.</p>
              <p className="text-amber-800 mt-0.5">
                Click <strong>Retry Print</strong> or use <strong>Save as PDF</strong> to download the A4 result sheet immediately.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={triggerDirectSheetPrint}
              className="px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-bold"
            >
              Retry Print
            </button>
            <button
              type="button"
              onClick={() => handleDownloadResultPdf(sheetExam)}
              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold"
            >
              Save as PDF
            </button>
          </div>
        </div>
      )}

      {sheetExam &&
        renderOfficialResultSheetCard(sheetExam, resultSheetRef, 'official-result-sheet')}
    </div>
  );
};
