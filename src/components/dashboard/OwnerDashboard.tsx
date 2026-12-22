import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Download,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Globe,
  History,
  KeyRound,
  LayoutGrid,
  LogOut,
  Menu,
  MessageSquare,
  Palette,
  Pencil,
  Plus,
  Receipt,
  Search,
  Settings,
  ShieldCheck,
  ShieldX,
  Trash2,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { createId, useAppStore } from '../../services/store';
import {
  AdmissionFormSubmission,
  Batch,
  BatchStatus,
  DashboardTab,
  Student,
  TrackType,
} from '../../types';
import { StudentProfileTabs } from '../StudentProfileTabs';
import { DashboardCmsAndSettings } from './DashboardCmsAndSettings';
import { DashboardFinanceAndAcademic } from './DashboardFinanceAndAcademic';

interface OwnerDashboardProps {
  bypassAuthForCode?: boolean;
  onBackToSite: () => void;
  onLogout?: () => void | Promise<void>;
  onOpenAdmissionForm: (preselectedClass?: string, existing?: AdmissionFormSubmission) => void;
}

const SIDEBAR_ITEMS: Array<{
  id: DashboardTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'students', label: 'Student Management', icon: Users },
  { id: 'batches', label: 'Classes & Batches', icon: BookOpen },
  { id: 'fees', label: 'Fee Structure', icon: Wallet },
  { id: 'payments', label: 'Monthly Payments', icon: CreditCard },
  { id: 'expenses', label: 'Expenses', icon: Receipt },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
  { id: 'exams', label: 'Monthly Examinations', icon: ClipboardList },
  { id: 'results', label: 'Results & Rankings', icon: BarChart3 },
  { id: 'result-sheets', label: 'Result Sheets', icon: FileSpreadsheet },
  { id: 'achievements', label: 'Student Achievements', icon: Award },
  { id: 'notices', label: 'Notice Management', icon: Bell },
  { id: 'inquiries', label: 'Admission Inquiries', icon: MessageSquare },
  { id: 'form-fillup', label: 'Student Form Fillup', icon: FileCheck2 },
  { id: 'cms', label: 'Website CMS Editor', icon: Globe },
  { id: 'branding', label: 'Branding Settings', icon: Palette },
  { id: 'export', label: 'Data Export', icon: Download },
  { id: 'history', label: 'Activity History', icon: History },
  { id: 'account', label: 'Account Settings', icon: Settings },
];

export const OwnerDashboard: React.FC<OwnerDashboardProps> = ({
  bypassAuthForCode = false,
  onBackToSite,
  onLogout,
  onOpenAdmissionForm,
}) => {
  const {
    siteConfig,
    authReady,
    ownerUnlocked,
    isGoogleAdmin,
    loginOwnerWithGoogle,
    logoutOwner,
    students,
    upsertStudent,
    deleteStudent,
    batches,
    upsertBatch,
    deleteBatch,
    payments,
    expenses,
    inquiries,
    achievements,
    gradingRules,
    admissionForms,
    portalRequests,
    updatePortalAccessStatus,
    deletePortalAccessRequest,
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Auth Gate state
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  // Student Management & Details state
  const [stuSearch, setStuSearch] = useState('');
  const [stuBatchFilter, setStuBatchFilter] = useState('ALL');
  const [stuName, setStuName] = useState('');
  const [stuGuardian, setStuGuardian] = useState('');
  const [stuMobile, setStuMobile] = useState('');
  const [stuBatchId, setStuBatchId] = useState(batches[0]?.id || '');
  const [stuSchool, setStuSchool] = useState('');
  const [selectedStudentDetailId, setSelectedStudentDetailId] = useState<string | null>(null);
  const [portalLinkMap, setPortalLinkMap] = useState<Record<string, string>>({});
  const [preselectedPaymentStudentId, setPreselectedPaymentStudentId] = useState<string | undefined>(undefined);

  // Batch Management state
  const [batchName, setBatchName] = useState('');
  const [batchTrack, setBatchTrack] = useState<TrackType>('SSC');
  const [batchClassLabel, setBatchClassLabel] = useState('');
  const [batchDays, setBatchDays] = useState('Sat · Mon · Wed');
  const [batchTime, setBatchTime] = useState('4:00 PM – 5:15 PM');
  const [batchFee, setBatchFee] = useState('1500');
  const [batchCapacity, setBatchCapacity] = useState('30');
  const [batchStatus, setBatchStatus] = useState<BatchStatus>('OPEN');
  const [editingBatch, setEditingBatch] = useState<Batch | null>(null);
  const [editingHighlightsText, setEditingHighlightsText] = useState('');
  const [batchSaveError, setBatchSaveError] = useState('');

  const pendingPortalCount = useMemo(
    () => portalRequests.filter((r) => r.status === 'PENDING_APPROVAL').length,
    [portalRequests],
  );

  const selectedDetailStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentDetailId) || null,
    [students, selectedStudentDetailId],
  );

  const kpis = useMemo(() => {
    const activeStudents = students.filter((s) => s.status === 'ACTIVE').length;
    const activeBatches = batches.filter((b) => b.active).length;
    const totalIncome = payments.reduce((sum, p) => sum + p.amount, 0);
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const currentMonthName = new Date().toLocaleString('en-US', { month: 'long' });
    const thisMonthCollected = payments
      .filter((p) => p.month === currentMonthName)
      .reduce((sum, p) => sum + p.amount, 0);
    const newInquiries = inquiries.filter((i) => i.status === 'NEW').length;
    return {
      activeStudents,
      activeBatches,
      totalIncome,
      totalExpenses,
      netBalance: totalIncome - totalExpenses,
      thisMonthCollected,
      newInquiries,
    };
  }, [students, batches, payments, expenses, inquiries]);

  const filteredStudents = useMemo(() => {
    const q = stuSearch.trim().toLowerCase();
    return students.filter((s) => {
      const matchBatch = stuBatchFilter === 'ALL' || s.batchId === stuBatchFilter;
      const matchQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        s.mobile.includes(q);
      return matchBatch && matchQuery;
    });
  }, [students, stuSearch, stuBatchFilter]);

  const handleLogout = async () => {
    if (onLogout) {
      await onLogout();
      return;
    }
    await logoutOwner();
    window.history.replaceState(null, '', '/');
    onBackToSite();
  };

  if (!bypassAuthForCode && !authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-8 shadow-sm text-center space-y-3">
          <img
            src={siteConfig.logoUrl || '/assets/aistudio/image_695a812f.png'}
            alt={siteConfig.centreName}
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-full object-cover border border-slate-900/20 mx-auto"
          />
          <p className="text-sm font-semibold text-slate-700">
            Checking authorized admin session…
          </p>
        </div>
      </div>
    );
  }

  if (!bypassAuthForCode && (!ownerUnlocked || !isGoogleAdmin)) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <img
              src={siteConfig.logoUrl || '/assets/aistudio/image_695a812f.png'}
              alt={siteConfig.centreName}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-full object-cover border border-slate-900/20"
            />
            <div>
              <h1 className="font-display text-xl font-extrabold text-slate-900">
                Owner Dashboard Login
              </h1>
              <p className="text-xs text-slate-500">
                {siteConfig.centreName} · {siteConfig.ownerName}
              </p>
            </div>
          </div>

          <p className="text-sm text-slate-600 mb-5 leading-relaxed">
            Sign in with an authorized Google admin account to access the Owner Dashboard and Cloud Firestore controls.
          </p>

          {authError && (
            <div
              role="alert"
              className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700"
            >
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={signingIn}
            onClick={async () => {
              setAuthError('');
              setSigningIn(true);
              try {
                const res = await loginOwnerWithGoogle();
                if (!res.ok) {
                  setAuthError(res.error || 'Google sign-in was cancelled or failed.');
                }
              } finally {
                setSigningIn(false);
              }
            }}
            className="btn-press w-full inline-flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
          >
            <svg
              aria-hidden="true"
              className="w-4 h-4 shrink-0"
              viewBox="0 0 24 24"
            >
              <path
                fill="#FFFFFF"
                d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.24-.92 2.29-1.96 2.99v2.48h3.17c1.86-1.71 2.93-4.23 2.93-7.21 0-.69-.06-1.35-.23-1.98z"
              />
              <path
                fill="#E0E7FF"
                d="M12.17 22c2.65 0 4.87-.88 6.49-2.38l-3.17-2.48c-.88.59-2 .94-3.32.94-2.55 0-4.71-1.72-5.48-4.04H3.42v2.54C5.03 19.78 8.34 22 12.17 22z"
              />
              <path
                fill="#DBEAFE"
                d="M6.69 14.04a5.96 5.96 0 0 1 0-3.82V7.68H3.42a9.97 9.97 0 0 0 0 8.9l3.27-2.54z"
              />
              <path
                fill="#FFFFFF"
                d="M12.17 6.18c1.44 0 2.73.5 3.75 1.47l2.81-2.81C17.03 3.25 14.81 2.26 12.17 2.26c-3.83 0-7.14 2.22-8.75 5.42l3.27 2.54c.77-2.32 2.93-4.04 5.48-4.04z"
              />
            </svg>
            <span>{signingIn ? 'Signing in…' : 'Sign In with Google'}</span>
          </button>

          <button
            type="button"
            onClick={onBackToSite}
            className="mt-5 w-full text-center text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            ← Return to Public Website
          </button>
        </div>
      </div>
    );
  }

  const activeLabel = SIDEBAR_ITEMS.find((i) => i.id === activeTab)?.label || 'Overview';

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex flex-col w-64 shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="p-4 border-b border-slate-100 flex items-center gap-3">
          <img
            src={siteConfig.logoUrl || '/assets/aistudio/image_695a812f.png'}
            alt={siteConfig.centreName}
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-full object-cover border border-slate-200"
          />
          <div className="min-w-0">
            <p className="font-display font-bold text-sm text-slate-900 truncate">
              {siteConfig.centreName}
            </p>
            <p className="text-[11px] font-semibold text-sky-700">Owner Dashboard</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors text-left ${
                  active
                    ? 'bg-gradient-to-r from-blue-700 to-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate flex-1">{item.label}</span>
                {item.id === 'students' && pendingPortalCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 font-mono-tabular text-[10px] font-extrabold">
                    {pendingPortalCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-100 space-y-1.5">
          <button
            type="button"
            onClick={onBackToSite}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
          >
            <ArrowLeft className="w-4 h-4" />
            View Public Site
          </button>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileSidebarOpen && (
        <div className="no-print lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-white h-full flex flex-col z-10 shadow-xl">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <span className="font-display font-bold text-sm text-slate-900">
                Owner Console
              </span>
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                className="p-1.5 rounded-lg border border-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-left ${
                      active
                        ? 'bg-blue-700 text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-100 space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  setMobileSidebarOpen(false);
                  onBackToSite();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                <ArrowLeft className="w-4 h-4" />
                View Public Site
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileSidebarOpen(false);
                  void handleLogout();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Breadcrumb Bar */}
        <header className="no-print bg-white border-b border-slate-200 px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div>
              <p className="text-xs font-semibold text-sky-700">
                Owner Console / {activeLabel}
              </p>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                {activeLabel}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onOpenAdmissionForm()}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700"
            >
              <FileText className="w-3.5 h-3.5 text-blue-700" />
              Admission Form
            </button>
            <button
              type="button"
              onClick={onBackToSite}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-blue-700 text-white text-xs font-bold"
            >
              Public Site
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </header>

        {/* Viewport Content */}
        <div className="p-4 sm:p-8 flex-1">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Top 4 KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold text-blue-700">Active Students</p>
                    <p className="font-display text-3xl font-extrabold text-slate-900 font-mono-tabular mt-1">
                      {kpis.activeStudents}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {students.length} total registered
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                    <Users className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold text-sky-700">Active Batches</p>
                    <p className="font-display text-3xl font-extrabold text-slate-900 font-mono-tabular mt-1">
                      {kpis.activeBatches}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Flexible seat capacities
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center">
                    <BookOpen className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold text-emerald-700">This Month Collected</p>
                    <p className="font-display text-3xl font-extrabold text-slate-900 font-mono-tabular mt-1">
                      ৳{kpis.thisMonthCollected.toLocaleString()}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {payments.length} total official receipts
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                    <CreditCard className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold text-amber-700">New Inquiries</p>
                    <p className="font-display text-3xl font-extrabold text-slate-900 font-mono-tabular mt-1">
                      {kpis.newInquiries}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {inquiries.length} total inquiries
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                </div>
              </div>

              {/* Financial Summary Row */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-5 flex items-start justify-between">
                  <div>
                    <p className="text-xs font-bold text-emerald-800">Total Income</p>
                    <p className="font-display text-3xl font-extrabold text-slate-900 font-mono-tabular mt-1">
                      ৳{kpis.totalIncome.toLocaleString()}
                    </p>
                    <p className="text-xs text-slate-600 mt-1">
                      All-time collected ({payments.length} receipts)
                    </p>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                </div>

                <div className="bg-rose-50/60 border border-rose-200 rounded-2xl p-5 flex items-start justify-between">
                  <div>
                    <p className="text-xs font-bold text-rose-800">Total Expenses</p>
                    <p className="font-display text-3xl font-extrabold text-slate-900 font-mono-tabular mt-1">
                      ৳{kpis.totalExpenses.toLocaleString()}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('expenses')}
                      className="text-xs font-semibold text-rose-700 hover:underline mt-1"
                    >
                      {expenses.length} records · View →
                    </button>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center">
                    <TrendingDown className="w-4 h-4" />
                  </div>
                </div>

                <div className="bg-sky-50/60 border border-sky-200 rounded-2xl p-5">
                  <p className="text-xs font-bold text-sky-800">Net Balance</p>
                  <p className="font-display text-3xl font-extrabold text-slate-900 font-mono-tabular mt-1">
                    ৳{kpis.netBalance.toLocaleString()}
                  </p>
                  <p className="text-xs text-slate-600 mt-1 font-mono-tabular">
                    Income (৳{kpis.totalIncome.toLocaleString()}) − Expenses (৳
                    {kpis.totalExpenses.toLocaleString()})
                  </p>
                </div>
              </div>

              {/* Workflows & Checklist */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6">
                  <h2 className="font-display text-base font-bold text-slate-900 mb-4">
                    Core Administrative Workflows
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      { label: 'Edit Website CMS', tab: 'cms' as DashboardTab },
                      { label: 'Enroll New Student', tab: 'students' as DashboardTab },
                      { label: 'Manage Classes & Batches', tab: 'batches' as DashboardTab },
                      { label: 'Confirm Monthly Payment', tab: 'payments' as DashboardTab },
                      { label: 'Mark Daily Attendance', tab: 'attendance' as DashboardTab },
                      { label: 'Create Monthly Exam', tab: 'exams' as DashboardTab },
                    ].map((wf) => (
                      <button
                        key={wf.label}
                        type="button"
                        onClick={() => setActiveTab(wf.tab)}
                        className="btn-press flex items-center justify-between px-4 py-3 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 text-xs font-bold text-slate-800"
                      >
                        <span>{wf.label}</span>
                        <ArrowRight className="w-4 h-4 text-blue-700" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6">
                  <h2 className="font-display text-base font-bold text-slate-900 mb-4">
                    Institute Configuration Checklist
                  </h2>
                  <div className="space-y-3 text-sm">
                    <div className="flex items-center justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-700">Official Programs &amp; Fees</span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {batches.length} Batches
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-700">Grading Scale Rules</span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {gradingRules.length} Tiers
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-700">Founder Signature Asset</span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('branding')}
                        className="text-xs font-bold text-blue-700 hover:underline"
                      >
                        {siteConfig.founderSignatureDataUrl ? 'Configured' : 'Configure →'}
                      </button>
                    </div>
                    <div className="flex items-center justify-between py-2">
                      <span className="text-slate-700">Pending Admission Forms</span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('form-fillup')}
                        className="text-xs font-bold text-amber-700 hover:underline"
                      >
                        {admissionForms.filter((f) => f.status === 'PENDING').length} Pending ({achievements.length} Achievers)
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'students' && (
            <div className="space-y-6">
              {selectedDetailStudent ? (
                <div className="space-y-5">
                  <div className="no-print flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedStudentDetailId(null)}
                      className="btn-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Back to Student Directory
                    </button>
                    <p className="text-xs text-slate-500">
                      Student Management / Profile Details / <strong>{selectedDetailStudent.studentCode}</strong>
                    </p>
                  </div>

                  <StudentProfileTabs
                    student={selectedDetailStudent}
                    isOwnerView
                    portalRequest={portalRequests.find(
                      (r) =>
                        r.linkedStudentId === selectedDetailStudent.id ||
                        (selectedDetailStudent.portalEmail &&
                          r.email.toLowerCase() === selectedDetailStudent.portalEmail.toLowerCase()),
                    )}
                    onCollectPayment={(stu) => {
                      setPreselectedPaymentStudentId(stu.id);
                      setActiveTab('payments');
                    }}
                    onOpenAdmissionForm={onOpenAdmissionForm}
                  />
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h2 className="font-display text-2xl font-bold text-slate-900">
                        Student Management
                      </h2>
                      <p className="text-sm text-slate-500 mt-1">
                        Enroll students, inspect 6-tab student details, and approve/link Student Portal verification codes.
                      </p>
                    </div>
                    {pendingPortalCount > 0 && (
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">
                        <KeyRound className="w-4 h-4 text-amber-600" />
                        {pendingPortalCount} Pending Portal Approval{pendingPortalCount > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>

                  {/* Portal Access Linking & Pending Code Requests */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center shrink-0">
                          <KeyRound className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="font-display text-base font-bold text-slate-900">
                            Student Portal Access Linking &amp; Code Approval Gate
                          </h3>
                          <p className="text-xs text-slate-500">
                            Students signing in with email receive a unique TEN-XXXX code held in PENDING_APPROVAL until you approve and link their Student record.
                          </p>
                        </div>
                      </div>
                    </div>

                    {portalRequests.length === 0 ? (
                      <p className="text-xs text-slate-500 py-2">
                        No Student Portal code requests yet. When a student signs in on the Student Portal page, their email and TEN-XXXX code appear here for approval.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {portalRequests.map((req) => {
                          const targetStudentId =
                            portalLinkMap[req.id] ??
                            req.linkedStudentId ??
                            students.find(
                              (s) =>
                                (s.portalEmail && s.portalEmail.toLowerCase() === req.email.toLowerCase()) ||
                                (req.studentNameInput &&
                                  s.name.toLowerCase().includes(req.studentNameInput.toLowerCase())),
                            )?.id ??
                            students[0]?.id ??
                            '';

                          return (
                            <div
                              key={req.id}
                              className={`rounded-xl border p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                                req.status === 'PENDING_APPROVAL'
                                  ? 'bg-amber-50/50 border-amber-200'
                                  : req.status === 'APPROVED'
                                    ? 'bg-emerald-50/40 border-emerald-200'
                                    : 'bg-rose-50/40 border-rose-200'
                              }`}
                            >
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono-tabular text-xs font-extrabold px-2.5 py-0.5 rounded-md bg-white border border-slate-300 text-slate-900">
                                    {req.verificationCode}
                                  </span>
                                  <span
                                    className={`text-[11px] font-bold px-2 py-0.5 rounded-md font-mono-tabular ${
                                      req.status === 'PENDING_APPROVAL'
                                        ? 'bg-amber-100 text-amber-800'
                                        : req.status === 'APPROVED'
                                          ? 'bg-emerald-100 text-emerald-800'
                                          : 'bg-rose-100 text-rose-800'
                                    }`}
                                  >
                                    {req.status}
                                  </span>
                                  <span className="text-xs font-bold text-slate-900">{req.email}</span>
                                </div>
                                <p className="text-xs text-slate-600">
                                  {req.studentNameInput ? `Name entered: ${req.studentNameInput} · ` : ''}
                                  Requested: <span className="font-mono-tabular">{req.createdAt.slice(0, 10)}</span>
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <select
                                  value={targetStudentId}
                                  onChange={(e) =>
                                    setPortalLinkMap((prev) => ({
                                      ...prev,
                                      [req.id]: e.target.value,
                                    }))
                                  }
                                  className="rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold max-w-[220px]"
                                >
                                  {students.map((s) => (
                                    <option key={s.id} value={s.id}>
                                      {s.studentCode} · {s.name} ({s.batchName})
                                    </option>
                                  ))}
                                </select>

                                {req.status !== 'APPROVED' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updatePortalAccessStatus(req.id, 'APPROVED', targetStudentId)
                                    }
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                                  >
                                    <ShieldCheck className="w-3.5 h-3.5" />
                                    Approve
                                  </button>
                                )}

                                {req.status !== 'REVOKED' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updatePortalAccessStatus(req.id, 'REVOKED', targetStudentId)
                                    }
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                                  >
                                    <ShieldX className="w-3.5 h-3.5" />
                                    Revoke
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => deletePortalAccessRequest(req.id)}
                                  title="Delete request"
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Add Student Form */}
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!stuName.trim() || !stuMobile.trim()) return;
                      const batchObj = batches.find((b) => b.id === stuBatchId) || batches[0];
                      const nextNum = students.length + 101;
                      const newStu: Student = {
                        id: createId('stu'),
                        studentCode: `EN-${new Date().getFullYear()}-${nextNum}`,
                        name: stuName.trim(),
                        guardianName: stuGuardian.trim() || 'Guardian',
                        mobile: stuMobile.trim(),
                        track: batchObj.track,
                        batchId: batchObj.id,
                        batchName: batchObj.name,
                        classLevel: batchObj.classLabel,
                        schoolOrCollege: stuSchool.trim() || 'Dohar Institution',
                        monthlyFee: batchObj.monthlyFee,
                        status: 'ACTIVE',
                        admissionDate: new Date().toISOString().slice(0, 10),
                      };
                      await upsertStudent(newStu);
                      setStuName('');
                      setStuGuardian('');
                      setStuMobile('');
                      setStuSchool('');
                    }}
                    className="bg-white border border-slate-200 rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4"
                  >
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Student Name *</label>
                      <input
                        type="text"
                        required
                        value={stuName}
                        onChange={(e) => setStuName(e.target.value)}
                        placeholder="Full name"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Guardian Name</label>
                      <input
                        type="text"
                        value={stuGuardian}
                        onChange={(e) => setStuGuardian(e.target.value)}
                        placeholder="Father / Guardian"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Mobile No. *</label>
                      <input
                        type="tel"
                        required
                        value={stuMobile}
                        onChange={(e) => setStuMobile(e.target.value)}
                        placeholder="01XXXXXXXXX"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Assign Batch</label>
                      <select
                        value={stuBatchId}
                        onChange={(e) => setStuBatchId(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      >
                        {batches.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name} (৳{b.monthlyFee})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-col justify-between">
                      <label className="block text-xs font-semibold text-slate-600 mb-1">School / College</label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={stuSchool}
                          onChange={(e) => setStuSchool(e.target.value)}
                          placeholder="Institution"
                          className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold shrink-0"
                        >
                          Enroll
                        </button>
                      </div>
                    </div>
                  </form>

                  {/* Search & Filter */}
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={stuSearch}
                        onChange={(e) => setStuSearch(e.target.value)}
                        placeholder="Search students by name, ID, or mobile..."
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                      />
                    </div>
                    <select
                      value={stuBatchFilter}
                      onChange={(e) => setStuBatchFilter(e.target.value)}
                      className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold"
                    >
                      <option value="ALL">All Batches ({students.length})</option>
                      {batches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Students Directory Table */}
                  <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                            <th className="py-3 px-4">Student ID</th>
                            <th className="py-3 px-4">Name &amp; Guardian</th>
                            <th className="py-3 px-4">Batch</th>
                            <th className="py-3 px-4">Mobile</th>
                            <th className="py-3 px-4 text-right">Fee</th>
                            <th className="py-3 px-4">Status</th>
                            <th className="py-3 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredStudents.map((s) => (
                            <tr key={s.id} className="hover:bg-slate-50">
                              <td className="py-3 px-4 font-mono-tabular text-xs font-bold text-blue-800 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => setSelectedStudentDetailId(s.id)}
                                  className="hover:underline"
                                >
                                  {s.studentCode}
                                </button>
                              </td>
                              <td className="py-3 px-4">
                                <button
                                  type="button"
                                  onClick={() => setSelectedStudentDetailId(s.id)}
                                  className="text-left group"
                                >
                                  <p className="font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                                    {s.name}
                                  </p>
                                  <p className="text-xs text-slate-500">
                                    {s.guardianName} · {s.schoolOrCollege}
                                  </p>
                                </button>
                              </td>
                              <td className="py-3 px-4 font-semibold text-slate-700 whitespace-nowrap">
                                {s.batchName}
                              </td>
                              <td className="py-3 px-4 font-mono-tabular text-xs text-slate-600 whitespace-nowrap">
                                {s.mobile}
                              </td>
                              <td className="py-3 px-4 text-right font-mono-tabular font-bold whitespace-nowrap">
                                ৳{s.monthlyFee.toLocaleString()}
                              </td>
                              <td className="py-3 px-4">
                                <select
                                  value={s.status}
                                  onChange={(e) =>
                                    upsertStudent({
                                      ...s,
                                      status: e.target.value as Student['status'],
                                    })
                                  }
                                  className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold"
                                >
                                  <option value="ACTIVE">ACTIVE</option>
                                  <option value="PAUSED">PAUSED</option>
                                  <option value="COMPLETED">COMPLETED</option>
                                </select>
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                                <button
                                  type="button"
                                  onClick={() => setSelectedStudentDetailId(s.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-800 text-xs font-bold"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  Details
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteStudent(s.id)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 align-middle"
                                  title="Delete student"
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
                </>
              )}
            </div>
          )}

          {activeTab === 'batches' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-slate-900">
                  Classes &amp; Batches
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Configure SSC, HSC, and Spoken batches, flexible seat capacities, schedules, and availability status (OPEN / WAITLIST / NEXT BATCH).
                </p>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!batchName.trim() || !batchClassLabel.trim()) return;
                  const newBatch: Batch = {
                    id: createId(batchTrack.toLowerCase()),
                    track: batchTrack,
                    name: batchName.trim(),
                    classLabel: batchClassLabel.trim(),
                    scheduleDays: batchDays.trim(),
                    scheduleTime: batchTime.trim(),
                    syllabusFocus: 'Core English Grammar, Writing & Board Mastery',
                    monthlyFee: Number(batchFee) || 1500,
                    admissionFee: 500,
                    enrolledCount: 0,
                    seatCapacity: Number(batchCapacity) || 30,
                    status: batchStatus,
                    active: true,
                  };
                  await upsertBatch(newBatch);
                  setBatchName('');
                  setBatchClassLabel('');
                }}
                className="bg-white border border-slate-200 rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
              >
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Track</label>
                  <select
                    value={batchTrack}
                    onChange={(e) => setBatchTrack(e.target.value as TrackType)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="SSC">SSC</option>
                    <option value="HSC">HSC</option>
                    <option value="SPOKEN">Spoken &amp; Pronunciation</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Batch Name *</label>
                  <input
                    type="text"
                    required
                    value={batchName}
                    onChange={(e) => setBatchName(e.target.value)}
                    placeholder="e.g. SSC 30"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Class Mapping *</label>
                  <input
                    type="text"
                    required
                    value={batchClassLabel}
                    onChange={(e) => setBatchClassLabel(e.target.value)}
                    placeholder="e.g. Class 9 / HSC 1st Year"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Seat Capacity &amp; Status</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={1}
                      value={batchCapacity}
                      onChange={(e) => setBatchCapacity(e.target.value)}
                      className="w-20 rounded-xl border border-slate-300 px-2.5 py-2 text-sm font-mono-tabular"
                    />
                    <select
                      value={batchStatus}
                      onChange={(e) => setBatchStatus(e.target.value as BatchStatus)}
                      className="flex-1 rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-bold"
                    >
                      <option value="OPEN">OPEN</option>
                      <option value="WAITLIST">WAITLIST</option>
                      <option value="NEXT BATCH">NEXT BATCH</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Days</label>
                  <input
                    type="text"
                    value={batchDays}
                    onChange={(e) => setBatchDays(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Time</label>
                  <input
                    type="text"
                    value={batchTime}
                    onChange={(e) => setBatchTime(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Monthly Fee (৳)</label>
                  <input
                    type="number"
                    value={batchFee}
                    onChange={(e) => setBatchFee(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    Add Batch
                  </button>
                </div>
              </form>

              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                        <th className="py-3 px-4">Batch</th>
                        <th className="py-3 px-4">Track &amp; Schedule</th>
                        <th className="py-3 px-4 text-right">Enrolled</th>
                        <th className="py-3 px-4 text-right">Capacity</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {batches.map((b) => (
                        <tr key={b.id}>
                          <td className="py-3 px-4">
                            <p className="font-bold text-slate-900">{b.name}</p>
                            <p className="text-xs text-slate-500">{b.classLabel}</p>
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-slate-700">{b.track}</p>
                            <p className="text-xs text-slate-500">
                              {b.scheduleDays} · {b.scheduleTime}
                            </p>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <input
                              type="number"
                              min={0}
                              value={b.enrolledCount}
                              onChange={(e) =>
                                upsertBatch({ ...b, enrolledCount: Number(e.target.value) || 0 })
                              }
                              className="w-20 rounded-lg border border-slate-200 px-2 py-1 text-right font-mono-tabular text-sm"
                            />
                          </td>
                          <td className="py-3 px-4 text-right">
                            <input
                              type="number"
                              min={1}
                              value={b.seatCapacity}
                              onChange={(e) =>
                                upsertBatch({ ...b, seatCapacity: Number(e.target.value) || 1 })
                              }
                              className="w-20 rounded-lg border border-slate-200 px-2 py-1 text-right font-mono-tabular text-sm"
                            />
                          </td>
                          <td className="py-3 px-4">
                            <select
                              value={b.status}
                              onChange={(e) =>
                                upsertBatch({ ...b, status: e.target.value as BatchStatus })
                              }
                              className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-bold"
                            >
                              <option value="OPEN">OPEN</option>
                              <option value="WAITLIST">WAITLIST</option>
                              <option value="NEXT BATCH">NEXT BATCH</option>
                            </select>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingBatch({ ...b });
                                setEditingHighlightsText((b.curriculumHighlights || []).join('\n'));
                              }}
                              title="Edit batch & course details"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteBatch(b.id)}
                              title="Delete batch"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 align-middle"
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

              {editingBatch && (
                <div
                  role="dialog"
                  aria-modal="true"
                  onClick={() => setEditingBatch(null)}
                  className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
                >
                  <form
                    onClick={(e) => e.stopPropagation()}
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const highlights = editingHighlightsText
                        .split('\n')
                        .map((line) => line.trim())
                        .filter(Boolean);
                      const cleaned: Batch = {
                        ...editingBatch,
                        name: editingBatch.name.trim() || 'Batch',
                        classLabel: editingBatch.classLabel.trim() || 'Course',
                        scheduleDays: editingBatch.scheduleDays.trim(),
                        scheduleTime: editingBatch.scheduleTime.trim(),
                        syllabusFocus: editingBatch.syllabusFocus.trim(),
                        fullDescription: editingBatch.fullDescription?.trim() || undefined,
                        courseDuration: editingBatch.courseDuration?.trim() || undefined,
                        sessionsPerWeek: editingBatch.sessionsPerWeek?.trim() || undefined,
                        fullCourseFee:
                          editingBatch.fullCourseFee !== undefined && editingBatch.fullCourseFee > 0
                            ? Number(editingBatch.fullCourseFee)
                            : undefined,
                        monthlyFee: Number(editingBatch.monthlyFee) || 0,
                        admissionFee: Number(editingBatch.admissionFee) || 0,
                        seatCapacity: Math.max(1, Number(editingBatch.seatCapacity) || 1),
                        curriculumHighlights: highlights.length > 0 ? highlights : undefined,
                      };
                      const res = await upsertBatch(cleaned);
                      if (res.ok) {
                        setBatchSaveError('');
                        setEditingBatch(null);
                      } else {
                        setBatchSaveError(res.error || 'Failed to save batch changes to Firestore.');
                      }
                    }}
                    className="animate-modal-pop bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl"
                  >
                    {batchSaveError && (
                      <div
                        role="alert"
                        className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-bold text-rose-700"
                      >
                        {batchSaveError}
                      </div>
                    )}
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                      <div>
                        <h3 className="font-display text-lg font-bold text-slate-900">
                          Edit Batch &amp; Course Details — {editingBatch.name}
                        </h3>
                        <p className="text-xs text-slate-500">
                          Changes sync directly to the public selector, detail page, and live seat table.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditingBatch(null)}
                        className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-100"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Batch Name *</label>
                        <input
                          type="text"
                          required
                          value={editingBatch.name}
                          onChange={(e) => setEditingBatch({ ...editingBatch, name: e.target.value })}
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Class / Track Label *</label>
                        <input
                          type="text"
                          required
                          value={editingBatch.classLabel}
                          onChange={(e) => setEditingBatch({ ...editingBatch, classLabel: e.target.value })}
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Schedule Days</label>
                        <input
                          type="text"
                          value={editingBatch.scheduleDays}
                          onChange={(e) => setEditingBatch({ ...editingBatch, scheduleDays: e.target.value })}
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Schedule Time</label>
                        <input
                          type="text"
                          value={editingBatch.scheduleTime}
                          onChange={(e) => setEditingBatch({ ...editingBatch, scheduleTime: e.target.value })}
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Course Duration</label>
                        <input
                          type="text"
                          value={editingBatch.courseDuration || ''}
                          onChange={(e) => setEditingBatch({ ...editingBatch, courseDuration: e.target.value })}
                          placeholder="e.g. 3-Month Course / Full Academic Year"
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Sessions Per Week</label>
                        <input
                          type="text"
                          value={editingBatch.sessionsPerWeek || ''}
                          onChange={(e) => setEditingBatch({ ...editingBatch, sessionsPerWeek: e.target.value })}
                          placeholder="e.g. 3 Days/Week"
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Monthly Fee (৳)</label>
                        <input
                          type="number"
                          min={0}
                          value={editingBatch.monthlyFee}
                          onChange={(e) =>
                            setEditingBatch({ ...editingBatch, monthlyFee: Number(e.target.value) || 0 })
                          }
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Admission Fee (৳)</label>
                        <input
                          type="number"
                          min={0}
                          value={editingBatch.admissionFee}
                          onChange={(e) =>
                            setEditingBatch({ ...editingBatch, admissionFee: Number(e.target.value) || 0 })
                          }
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Full Course Fee (BDT, optional — used for Spoken)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={editingBatch.fullCourseFee ?? ''}
                          onChange={(e) =>
                            setEditingBatch({
                              ...editingBatch,
                              fullCourseFee: e.target.value ? Number(e.target.value) : undefined,
                            })
                          }
                          placeholder="e.g. 6000"
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Seat Capacity &amp; Status</label>
                        <div className="flex gap-2">
                          <input
                            type="number"
                            min={1}
                            value={editingBatch.seatCapacity}
                            onChange={(e) =>
                              setEditingBatch({
                                ...editingBatch,
                                seatCapacity: Number(e.target.value) || 1,
                              })
                            }
                            className="w-24 rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
                          />
                          <select
                            value={editingBatch.status}
                            onChange={(e) =>
                              setEditingBatch({
                                ...editingBatch,
                                status: e.target.value as BatchStatus,
                              })
                            }
                            className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
                          >
                            <option value="OPEN">OPEN</option>
                            <option value="WAITLIST">WAITLIST</option>
                            <option value="NEXT BATCH">NEXT BATCH</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Syllabus Focus</label>
                      <input
                        type="text"
                        value={editingBatch.syllabusFocus}
                        onChange={(e) => setEditingBatch({ ...editingBatch, syllabusFocus: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Full Course Description</label>
                      <textarea
                        rows={3}
                        value={editingBatch.fullDescription || ''}
                        onChange={(e) => setEditingBatch({ ...editingBatch, fullDescription: e.target.value })}
                        placeholder="Detailed course overview shown on the dedicated Batch Detail page..."
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Curriculum Highlights (one item per line)
                      </label>
                      <textarea
                        rows={4}
                        value={editingHighlightsText}
                        onChange={(e) => setEditingHighlightsText(e.target.value)}
                        placeholder="One curriculum module or highlight per line..."
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>

                    <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setEditingBatch(null)}
                        className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold"
                      >
                        Save Batch Details
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {(activeTab === 'fees' ||
            activeTab === 'payments' ||
            activeTab === 'expenses' ||
            activeTab === 'attendance' ||
            activeTab === 'exams' ||
            activeTab === 'results' ||
            activeTab === 'result-sheets') && (
            <DashboardFinanceAndAcademic
              activeTab={activeTab}
              preselectedPaymentStudentId={preselectedPaymentStudentId}
            />
          )}

          {(activeTab === 'achievements' ||
            activeTab === 'notices' ||
            activeTab === 'inquiries' ||
            activeTab === 'form-fillup' ||
            activeTab === 'cms' ||
            activeTab === 'branding' ||
            activeTab === 'export' ||
            activeTab === 'history' ||
            activeTab === 'account') && (
            <DashboardCmsAndSettings
              activeTab={activeTab}
              onOpenAdmissionForm={onOpenAdmissionForm}
            />
          )}
        </div>
      </div>
    </div>
  );
};
