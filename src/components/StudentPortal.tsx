import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Bell,
  Check,
  Clock,
  Copy,
  FileText,
  KeyRound,
  LogOut,
  Mail,
  MessageCircle,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { signInWithGoogle } from '../services/firebase';
import { useAppStore } from '../services/store';
import { Student } from '../types';
import { StudentProfileTabs } from './StudentProfileTabs';

const PORTAL_SESSION_EMAIL_KEY = 'the_english_nest_portal_student_email_v1';

interface StudentPortalProps {
  onBack: () => void;
  onOpenAdmissionForm: (preselectedClass?: string) => void;
}

export const StudentPortal: React.FC<StudentPortalProps> = ({
  onBack,
  onOpenAdmissionForm,
}) => {
  const {
    siteConfig,
    students,
    notices,
    achievements,
    portalRequests,
    requestStudentPortalAccess,
    refreshPortalRequestForEmail,
  } = useAppStore();

  const [signedInEmail, setSignedInEmail] = useState<string>(() => {
    return localStorage.getItem(PORTAL_SESSION_EMAIL_KEY) || '';
  });
  const [emailInput, setEmailInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [gateError, setGateError] = useState('');
  const [submittingGate, setSubmittingGate] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [refreshMsg, setRefreshMsg] = useState('');

  // Fallback self-lookup only after APPROVED if owner approved before linking a specific studentId
  const [manualQuery, setManualQuery] = useState('');
  const [manualMatchedStudent, setManualMatchedStudent] = useState<Student | null>(null);
  const [manualSearched, setManualSearched] = useState(false);

  const activeRequest = useMemo(() => {
    if (!signedInEmail) return undefined;
    return portalRequests.find(
      (r) => r.email.toLowerCase() === signedInEmail.trim().toLowerCase(),
    );
  }, [portalRequests, signedInEmail]);

  useEffect(() => {
    if (!signedInEmail) return;
    localStorage.setItem(PORTAL_SESSION_EMAIL_KEY, signedInEmail);
  }, [signedInEmail]);

  const linkedStudent = useMemo(() => {
    if (!activeRequest || activeRequest.status !== 'APPROVED') return null;
    if (activeRequest.linkedStudentId) {
      const byId = students.find((s) => s.id === activeRequest.linkedStudentId);
      if (byId) return byId;
    }
    const byEmail = students.find(
      (s) => s.portalEmail && s.portalEmail.toLowerCase() === activeRequest.email.toLowerCase(),
    );
    return byEmail || manualMatchedStudent;
  }, [activeRequest, students, manualMatchedStudent]);

  const publishedNotices = useMemo(
    () => notices.filter((n) => n.published),
    [notices],
  );
  const publishedAchievements = useMemo(
    () => achievements.filter((a) => a.published),
    [achievements],
  );

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setGateError('');
    const normalized = emailInput.trim().toLowerCase();
    if (!normalized || !normalized.includes('@')) {
      setGateError('Please enter a valid student or guardian email address.');
      return;
    }
    setSubmittingGate(true);
    try {
      await requestStudentPortalAccess(normalized, nameInput.trim() || undefined);
      setSignedInEmail(normalized);
      localStorage.setItem(PORTAL_SESSION_EMAIL_KEY, normalized);
    } catch (err) {
      setGateError(err instanceof Error ? err.message : 'Could not create portal verification code.');
    } finally {
      setSubmittingGate(false);
    }
  };

  const handleGoogleStudentSignIn = async () => {
    setGateError('');
    setSubmittingGate(true);
    try {
      const user = await signInWithGoogle();
      if (!user?.email) {
        setGateError('Google sign-in did not return an email address.');
        return;
      }
      const normalized = user.email.trim().toLowerCase();
      await requestStudentPortalAccess(normalized, user.displayName || nameInput.trim() || undefined);
      setSignedInEmail(normalized);
      localStorage.setItem(PORTAL_SESSION_EMAIL_KEY, normalized);
    } catch {
      setGateError('Google sign-in was cancelled or failed.');
    } finally {
      setSubmittingGate(false);
    }
  };

  const handleSignOutPortal = () => {
    localStorage.removeItem(PORTAL_SESSION_EMAIL_KEY);
    setSignedInEmail('');
    setEmailInput('');
    setNameInput('');
    setManualMatchedStudent(null);
    setManualSearched(false);
    setRefreshMsg('');
  };

  const handleRefreshStatus = async () => {
    if (!signedInEmail) return;
    const latest = await refreshPortalRequestForEmail(signedInEmail);
    if (latest?.status === 'APPROVED') {
      setRefreshMsg('Approved! Entering your Student Dashboard...');
    } else if (latest?.status === 'REVOKED') {
      setRefreshMsg('This portal request has been revoked by the owner.');
    } else {
      setRefreshMsg('Still awaiting owner approval. Share your code with the coaching office.');
    }
    setTimeout(() => setRefreshMsg(''), 3500);
  };

  const handleManualFind = (e: React.FormEvent) => {
    e.preventDefault();
    const q = manualQuery.trim().toLowerCase();
    const found = students.find(
      (s) =>
        s.studentCode.toLowerCase() === q ||
        s.mobile.replace(/\D/g, '') === q.replace(/\D/g, ''),
    );
    setManualMatchedStudent(found || null);
    setManualSearched(true);
  };

  const officialWaDigits = siteConfig.officialWhatsapp.replace(/\D/g, '').replace(/^0/, '880');
  const officialWaHref = `https://wa.me/${officialWaDigits}`;

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Portal Header */}
        <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="btn-press inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="w-4 h-4" />
              Home
            </button>
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                Student Portal
              </h1>
              <p className="text-xs text-slate-500">
                {siteConfig.centreName} · Verified Student Access, Attendance, Results &amp; Receipts
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {signedInEmail && (
              <button
                type="button"
                onClick={handleSignOutPortal}
                className="btn-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-xs font-bold text-slate-700"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out ({signedInEmail})
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenAdmissionForm()}
              className="btn-press inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold whitespace-nowrap shrink-0"
            >
              <FileText className="w-4 h-4" />
              Open Admission Form
            </button>
          </div>
        </div>

        {/* STATE 1: Sign-In Gate */}
        {(!signedInEmail || !activeRequest) && (
          <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-3.5 pb-5 border-b border-slate-100">
              <img
                src={siteConfig.logoUrl || '/assets/aistudio/image_695a812f.png'}
                alt={siteConfig.centreName}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-full object-cover border border-slate-200"
              />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                  Owner-Verified Access Gate
                </p>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  Student Portal Sign-In
                </h2>
              </div>
            </div>

            <p className="mt-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
              Sign in with your email address. On your first sign-in, a unique verification code (e.g.{' '}
              <span className="font-mono-tabular font-bold text-blue-800">TEN-XXXX</span>) will be generated for approval by{' '}
              <strong>{siteConfig.ownerName}</strong> in the Owner Dashboard.
            </p>

            {gateError && (
              <div className="mt-4 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                {gateError}
              </div>
            )}

            <form onSubmit={handleEmailSignIn} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Student / Guardian Email *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="student@example.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Student Name (Optional — helps link your record)
                </label>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submittingGate}
                style={{
                  background: `linear-gradient(135deg, ${siteConfig.primaryColor}, ${siteConfig.secondaryColor})`,
                }}
                className="btn-press btn-sheen w-full py-3 rounded-xl text-white text-sm font-bold shadow-xs hover:shadow-md disabled:opacity-60 flex items-center justify-center gap-2"
              >
                <KeyRound className="w-4 h-4" />
                <span>{submittingGate ? 'Generating Code...' : 'Sign In & Check Approval'}</span>
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-xs text-slate-400 font-medium">or</span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <button
              type="button"
              disabled={submittingGate}
              onClick={handleGoogleStudentSignIn}
              className="btn-press w-full py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold"
            >
              Sign In with Google Email
            </button>
          </div>
        )}

        {/* STATE 2: Pending Owner Approval */}
        {activeRequest && activeRequest.status === 'PENDING_APPROVAL' && (
          <div className="max-w-xl mx-auto bg-white border border-amber-200 rounded-3xl overflow-hidden shadow-sm">
            <div className="h-2 bg-gradient-to-r from-amber-500 via-yellow-400 to-orange-500" />
            <div className="p-6 sm:p-8 text-center space-y-5">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
                <Clock className="w-7 h-7" />
              </div>

              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold font-mono-tabular">
                  PENDING_APPROVAL
                </span>
                <h2 className="font-display text-2xl font-extrabold text-slate-900 mt-3">
                  Owner Approval Required
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1.5 max-w-md mx-auto">
                  Your Student Portal access request is waiting for confirmation by{' '}
                  <strong>{siteConfig.ownerName}</strong>. Share your unique code below with the coaching office.
                </p>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 space-y-3 text-left">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500 font-semibold">Signed-In Email</span>
                  <span className="font-bold text-slate-900 break-all">{activeRequest.email}</span>
                </div>
                <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                      Verification / Approval Code
                    </p>
                    <p className="font-mono-tabular text-2xl sm:text-3xl font-extrabold text-slate-900 mt-0.5 tracking-wider">
                      {activeRequest.verificationCode}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(activeRequest.verificationCode);
                      setCopiedCode(true);
                      setTimeout(() => setCopiedCode(false), 1800);
                    }}
                    className="btn-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-800"
                  >
                    {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedCode ? 'Copied' : 'Copy Code'}
                  </button>
                </div>
              </div>

              {refreshMsg && (
                <p className="text-xs font-semibold text-blue-800 bg-blue-50 border border-blue-200 rounded-xl px-4 py-2.5">
                  {refreshMsg}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleRefreshStatus}
                  className="btn-press inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold"
                >
                  <RefreshCw className="w-4 h-4" />
                  Refresh Approval Status
                </button>
                <a
                  href={`${officialWaHref}?text=${encodeURIComponent(
                    `Hello Sir, please approve my Student Portal access for ${activeRequest.email}. My verification code is ${activeRequest.verificationCode}.`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-press inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  <MessageCircle className="w-4 h-4" />
                  Send Code via Official WhatsApp
                </a>
              </div>
            </div>
          </div>
        )}

        {/* STATE 3: Access Revoked */}
        {activeRequest && activeRequest.status === 'REVOKED' && (
          <div className="max-w-xl mx-auto bg-white border border-rose-200 rounded-3xl p-6 sm:p-8 text-center space-y-4 shadow-sm">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <div>
              <span className="inline-block px-3 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold font-mono-tabular">
                ACCESS REVOKED
              </span>
              <h2 className="font-display text-2xl font-extrabold text-slate-900 mt-3">
                Student Portal Access Not Active
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1.5">
                Access for <strong>{activeRequest.email}</strong> (Code:{' '}
                <span className="font-mono-tabular font-bold">{activeRequest.verificationCode}</span>) has been revoked by the administrator.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <a
                href={officialWaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-press inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                <MessageCircle className="w-4 h-4" />
                Contact Official WhatsApp ({siteConfig.officialWhatsapp})
              </a>
              <button
                type="button"
                onClick={handleSignOutPortal}
                className="btn-press px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Use Another Email
              </button>
            </div>
          </div>
        )}

        {/* STATE 4: Approved Student Dashboard */}
        {activeRequest && activeRequest.status === 'APPROVED' && (
          <div className="space-y-6">
            <div className="no-print rounded-2xl bg-emerald-50 border border-emerald-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs font-semibold text-emerald-950">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Portal Access Approved for <strong>{activeRequest.email}</strong>
                </span>
                <span className="font-mono-tabular px-2 py-0.5 rounded-md bg-white border border-emerald-200 text-emerald-800 font-bold">
                  {activeRequest.verificationCode}
                </span>
              </div>
              {linkedStudent && (
                <span className="text-xs font-mono-tabular font-bold text-emerald-800">
                  Linked Student: {linkedStudent.studentCode} · {linkedStudent.name}
                </span>
              )}
            </div>

            {!linkedStudent ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Link Your Enrolled Student ID
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Your email access is approved! Enter your Student ID (e.g. EN-2026-101) or registered Mobile No. to open your dashboard.
                  </p>
                </div>

                <form onSubmit={handleManualFind} className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={manualQuery}
                      onChange={(e) => setManualQuery(e.target.value)}
                      placeholder="Enter Student ID (EN-2026-101) or registered Mobile No."
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn-press px-6 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold whitespace-nowrap shrink-0"
                  >
                    Open My Dashboard
                  </button>
                </form>

                {manualSearched && !manualMatchedStudent && (
                  <p className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5">
                    No student record matched &ldquo;{manualQuery}&rdquo;. Ask {siteConfig.ownerName} to link your Student ID inside Owner Dashboard → Student Management.
                  </p>
                )}
              </div>
            ) : (
              <>
                <StudentProfileTabs
                  student={linkedStudent}
                  portalRequest={activeRequest}
                  onOpenAdmissionForm={onOpenAdmissionForm}
                />

                {/* Notices & Achievers Roll */}
                <div className="no-print grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
                    <div className="flex items-center gap-2 mb-3">
                      <Bell className="w-4 h-4 text-blue-700" />
                      <h3 className="font-display font-bold text-sm text-slate-900">
                        Recent Notices
                      </h3>
                    </div>
                    <div className="space-y-2.5">
                      {publishedNotices.slice(0, 3).map((n) => (
                        <div key={n.id} className="pb-2.5 border-b border-slate-100 last:border-0 last:pb-0">
                          <p className="text-xs font-bold text-slate-900">{n.title}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{n.body}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
                    <div className="flex items-center gap-2 mb-3">
                      <Award className="w-4 h-4 text-amber-600" />
                      <h3 className="font-display font-bold text-sm text-slate-900">
                        Achievers Roll
                      </h3>
                    </div>
                    <div className="space-y-2.5">
                      {publishedAchievements.slice(0, 3).map((a) => (
                        <div key={a.id} className="pb-2.5 border-b border-slate-100 last:border-0 last:pb-0">
                          <p className="text-xs font-bold text-slate-900">
                            <span className="text-amber-700 mr-1.5">[{a.rank}]</span>
                            {a.studentName} · <span className="text-blue-700">{a.batchName}</span>
                          </p>
                          {a.examTitle && (
                            <p className="text-[11px] font-medium text-slate-500">{a.examTitle}</p>
                          )}
                          <p className="text-[11px] text-slate-600 mt-0.5">{a.achievement}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
