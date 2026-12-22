import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Camera,
  CheckCircle2,
  CloudUpload,
  Download,
  ExternalLink,
  FileText,
  Fingerprint,
  Medal,
  MessageCircle,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Trash2,
  Trophy,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { createId, useAppStore } from '../../services/store';
import {
  AchievementItem,
  AchievementRank,
  AdmissionFormSubmission,
  AdmissionInquiry,
  DashboardTab,
  GradingRule,
  TrackType,
} from '../../types';

interface DashboardCmsAndSettingsProps {
  activeTab: DashboardTab;
  onOpenAdmissionForm: (preselectedClass?: string, existing?: AdmissionFormSubmission) => void;
}

function downloadFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return '';
  const headers = Object.keys(rows[0]);
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => esc(r[h])).join(',')),
  ].join('\n');
}

function compressPrizePhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(String(reader.result));
      img.onload = () => {
        const maxW = 540;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const DashboardCmsAndSettings: React.FC<DashboardCmsAndSettingsProps> = ({
  activeTab,
  onOpenAdmissionForm,
}) => {
  const {
    siteConfig,
    updateSiteConfig,
    resetSiteConfigToDefaults,
    batches,
    students,
    admissionForms,
    approveFormAndEnroll,
    deleteAdmissionForm,
    inquiries,
    updateInquiryStatus,
    deleteInquiry,
    payments,
    expenses,
    exams,
    notices,
    upsertNotice,
    deleteNotice,
    achievements,
    upsertAchievement,
    deleteAchievement,
    gradingRules,
    updateGradingRules,
    activityLogs,
    firebaseUser,
    isGoogleAdmin,
    firestoreConnected,
    loginOwnerWithGoogle,
    syncAllToFirestore,
    updatePasscode,
    ownerPasscode,
    restoreFromBackup,
  } = useAppStore();

  // Achievements form
  const [editingAchId, setEditingAchId] = useState<string | null>(null);
  const [achName, setAchName] = useState('');
  const [achRank, setAchRank] = useState<AchievementRank>('1st');
  const [achBatch, setAchBatch] = useState('SSC 27');
  const [achExamTitle, setAchExamTitle] = useState('');
  const [achDesc, setAchDesc] = useState('');
  const [achYear, setAchYear] = useState(String(new Date().getFullYear()));
  const [achGiftPhoto, setAchGiftPhoto] = useState('');

  // Notices form
  const [notTitle, setNotTitle] = useState('');
  const [notBody, setNotBody] = useState('');
  const [notTrack, setNotTrack] = useState<'ALL' | TrackType>('ALL');
  const [notPinned, setNotPinned] = useState(false);
  const [noticeFeedback, setNoticeFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Form fillup enrollment batch selection
  const [enrollBatchMap, setEnrollBatchMap] = useState<Record<string, string>>({});

  // CMS Draft (syncs automatically from live Firestore siteConfig unless user is actively editing)
  const [cmsDraft, setCmsDraftState] = useState(siteConfig);
  const [isCmsDirty, setIsCmsDirty] = useState(false);
  const [cmsSaved, setCmsSaved] = useState(false);
  const [cmsError, setCmsError] = useState('');

  useEffect(() => {
    if (!isCmsDirty) {
      setCmsDraftState(siteConfig);
    }
  }, [siteConfig, isCmsDirty]);

  const setCmsDraft = (next: typeof siteConfig) => {
    setIsCmsDirty(true);
    setCmsDraftState(next);
  };

  // Signature Canvas Ref
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  // Account Settings
  const [newPasscode, setNewPasscode] = useState(ownerPasscode);
  const [passcodeSaved, setPasscodeSaved] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');
  const [gradingDraft, setGradingDraft] = useState<GradingRule[]>(gradingRules);
  const [restoreMsg, setRestoreMsg] = useState('');

  const resetAchForm = () => {
    setEditingAchId(null);
    setAchName('');
    setAchRank('1st');
    setAchBatch('SSC 27');
    setAchExamTitle('');
    setAchDesc('');
    setAchYear(String(new Date().getFullYear()));
    setAchGiftPhoto('');
  };

  const startEditAchievement = (item: AchievementItem) => {
    setEditingAchId(item.id);
    setAchName(item.studentName);
    setAchRank(item.rank || '1st');
    setAchBatch(item.batchName);
    setAchExamTitle(item.examTitle || '');
    setAchDesc(item.achievement);
    setAchYear(item.year);
    setAchGiftPhoto(item.giftPhotoDataUrl || '');
  };

  if (activeTab === 'achievements') {
    const existingEditing = editingAchId
      ? achievements.find((a) => a.id === editingAchId)
      : undefined;

    return (
      <div className="space-y-6">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Student Achievements &amp; Prize Handover CMS
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Add, edit, or remove 1st, 2nd, and 3rd achievers with batch/exam details and gift-handover photos for the public Achievement Board &amp; Student Portal.
          </p>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!achName.trim() || !achDesc.trim()) return;
            await upsertAchievement({
              id: editingAchId || createId('ach'),
              studentName: achName.trim(),
              rank: achRank,
              batchName: achBatch.trim() || 'SSC 27',
              examTitle: achExamTitle.trim() || undefined,
              achievement: achDesc.trim(),
              year: achYear.trim() || String(new Date().getFullYear()),
              giftPhotoDataUrl: achGiftPhoto || undefined,
              published: existingEditing ? existingEditing.published : true,
            });
            resetAchForm();
          }}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <h3 className="font-display font-bold text-base text-slate-900">
              {editingAchId ? 'Edit Ranked Achiever' : 'Add Ranked Achiever (1st / 2nd / 3rd)'}
            </h3>
            {editingAchId && (
              <button
                type="button"
                onClick={resetAchForm}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                <X className="w-3.5 h-3.5" />
                Cancel Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Student Name *</label>
              <input
                type="text"
                required
                value={achName}
                onChange={(e) => setAchName(e.target.value)}
                placeholder="Student full name"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Position / Rank *</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['1st', '2nd', '3rd'] as const).map((rankOption) => (
                  <button
                    key={rankOption}
                    type="button"
                    onClick={() => setAchRank(rankOption)}
                    className={`py-2 rounded-xl text-xs font-extrabold border transition-colors ${
                      achRank === rankOption
                        ? rankOption === '1st'
                          ? 'bg-amber-500 border-amber-500 text-white'
                          : rankOption === '2nd'
                            ? 'bg-blue-700 border-blue-700 text-white'
                            : 'bg-sky-600 border-sky-600 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {rankOption}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Batch *</label>
              <input
                type="text"
                required
                value={achBatch}
                onChange={(e) => setAchBatch(e.target.value)}
                placeholder="e.g. SSC 27 / HSC 28"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Year</label>
              <input
                type="text"
                value={achYear}
                onChange={(e) => setAchYear(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Exam / Competition Name
              </label>
              <input
                type="text"
                value={achExamTitle}
                onChange={(e) => setAchExamTitle(e.target.value)}
                placeholder="e.g. December Board Pattern Mock Test"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Achievement Title / Merit Summary *
              </label>
              <input
                type="text"
                required
                value={achDesc}
                onChange={(e) => setAchDesc(e.target.value)}
                placeholder="e.g. Scored 94% & received prize crest from Director"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Gift-Handover / Prize Photo Upload */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-20 h-14 rounded-xl border border-slate-200 bg-white overflow-hidden flex items-center justify-center shrink-0">
                {achGiftPhoto ? (
                  <img
                    src={achGiftPhoto}
                    alt="Gift handover preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Camera className="w-5 h-5 text-slate-400" />
                )}
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">
                  Gift-Handover / Prize Presentation Photo
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Upload photo of prize crest or gift handover to display on the Achievement Board.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-blue-700" />
                {achGiftPhoto ? 'Replace Photo' : 'Upload Gift Photo'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const compressed = await compressPrizePhoto(file);
                      setAchGiftPhoto(compressed);
                    } catch {
                      // ignore read failure
                    }
                  }}
                />
              </label>
              {achGiftPhoto && (
                <button
                  type="button"
                  onClick={() => setAchGiftPhoto('')}
                  className="px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold"
                >
                  Remove Photo
                </button>
              )}
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs"
              >
                {editingAchId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                {editingAchId ? 'Save Achiever' : 'Add Achiever'}
              </button>
            </div>
          </div>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {achievements.map((a) => (
            <div
              key={a.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 flex items-start justify-between gap-4"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-20 h-16 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center shrink-0">
                  {a.giftPhotoDataUrl ? (
                    <img
                      src={a.giftPhotoDataUrl}
                      alt={`${a.studentName} gift photo`}
                      className="w-full h-full object-cover"
                    />
                  ) : a.rank === '1st' ? (
                    <Trophy className="w-6 h-6 text-amber-500" />
                  ) : a.rank === '2nd' ? (
                    <Medal className="w-6 h-6 text-blue-600" />
                  ) : (
                    <Award className="w-6 h-6 text-sky-600" />
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold ${
                        a.rank === '1st'
                          ? 'bg-amber-100 text-amber-800'
                          : a.rank === '2nd'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-sky-100 text-sky-800'
                      }`}
                    >
                      {a.rank || '1st'} Place
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      {a.batchName} · {a.year}
                    </span>
                  </div>
                  <p className="font-bold text-slate-900 mt-1">{a.studentName}</p>
                  {a.examTitle && (
                    <p className="text-xs font-semibold text-blue-700">{a.examTitle}</p>
                  )}
                  <p className="text-sm text-slate-700 mt-1">{a.achievement}</p>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => upsertAchievement({ ...a, published: !a.published })}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                        a.published
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      {a.published ? 'Published' : 'Hidden'}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEditAchievement(a)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold hover:bg-blue-100"
                    >
                      <Pencil className="w-3 h-3" />
                      Edit
                    </button>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => deleteAchievement(a.id)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 shrink-0"
                title="Delete achiever"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeTab === 'notices') {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Notice Management</h2>
          <p className="text-sm text-slate-500 mt-1">
            Publish official coaching notices across All Tracks, SSC, HSC, or Spoken &amp; Pronunciation batches.
          </p>
        </div>

        {noticeFeedback && (
          <div
            role={noticeFeedback.type === 'error' ? 'alert' : 'status'}
            className={`rounded-xl px-4 py-3 text-xs font-bold border ${
              noticeFeedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {noticeFeedback.message}
          </div>
        )}

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!notTitle.trim() || !notBody.trim()) return;
            setNoticeFeedback(null);
            const res = await upsertNotice({
              id: createId('not'),
              title: notTitle.trim(),
              body: notBody.trim(),
              targetTrack: notTrack,
              published: true,
              pinned: notPinned,
              date: new Date().toISOString().slice(0, 10),
            });
            if (res.ok) {
              setNotTitle('');
              setNotBody('');
              setNotPinned(false);
              setNoticeFeedback({ type: 'success', message: 'Notice published and synced live.' });
              setTimeout(() => setNoticeFeedback(null), 2800);
            } else {
              setNoticeFeedback({
                type: 'error',
                message: res.error || 'Failed to publish notice to Firestore.',
              });
            }
          }}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Notice Title *</label>
              <input
                type="text"
                required
                value={notTitle}
                onChange={(e) => setNotTitle(e.target.value)}
                placeholder="e.g. Eid Vacation & Special Revision Schedule"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Target Track</label>
              <select
                value={notTrack}
                onChange={(e) => setNotTrack(e.target.value as 'ALL' | TrackType)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="ALL">All Batches</option>
                <option value="SSC">SSC</option>
                <option value="HSC">HSC</option>
                <option value="SPOKEN">Spoken &amp; Pronunciation</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Notice Content *</label>
            <textarea
              rows={3}
              required
              value={notBody}
              onChange={(e) => setNotBody(e.target.value)}
              placeholder="Write clear instructions for students and guardians..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={notPinned}
                onChange={(e) => setNotPinned(e.target.checked)}
                className="rounded border-slate-300 text-blue-700"
              />
              Pin notice to top
            </label>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Publish Notice
            </button>
          </div>
        </form>

        <div className="space-y-3">
          {notices.map((n) => (
            <div
              key={n.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 flex items-start justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-bold text-blue-700">{n.targetTrack}</span>
                  <span>·</span>
                  <span className="font-mono-tabular">{n.date}</span>
                  {n.pinned && <span className="text-amber-700 font-bold">· Pinned</span>}
                </div>
                <h4 className="font-bold text-slate-900 mt-1">{n.title}</h4>
                <p className="text-sm text-slate-600 mt-1">{n.body}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => upsertNotice({ ...n, published: !n.published })}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                    n.published
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                  }`}
                >
                  {n.published ? 'Published' : 'Draft'}
                </button>
                <button
                  type="button"
                  onClick={() => deleteNotice(n.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeTab === 'inquiries') {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Admission Inquiries</h2>
          <p className="text-sm text-slate-500 mt-1">
            Follow up with prospective students directly on WhatsApp or update placement status.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Track &amp; Batch</th>
                  <th className="py-3 px-4">Message</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {inquiries.map((inq: AdmissionInquiry) => {
                  const waDigits = inq.mobile.replace(/\D/g, '').replace(/^0/, '880');
                  return (
                    <tr key={inq.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-slate-900">{inq.studentName}</p>
                        <p className="text-xs font-mono-tabular text-slate-500">{inq.mobile}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-800">{inq.preferredBatch}</p>
                        <p className="text-xs text-slate-500">{inq.track}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 max-w-xs">
                        {inq.message}
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          value={inq.status}
                          onChange={(e) =>
                            updateInquiryStatus(
                              inq.id,
                              e.target.value as AdmissionInquiry['status'],
                            )
                          }
                          className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-bold bg-white"
                        >
                          <option value="NEW">NEW</option>
                          <option value="CONTACTED">CONTACTED</option>
                          <option value="ADMITTED">ADMITTED</option>
                          <option value="NEXT_BATCH">NEXT BATCH</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                        <a
                          href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                            `Hello ${inq.studentName}, thank you for contacting ${siteConfig.centreName} regarding ${inq.preferredBatch}.`,
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          WhatsApp
                        </a>
                        <button
                          type="button"
                          onClick={() => deleteInquiry(inq.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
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
      </div>
    );
  }

  if (activeTab === 'form-fillup') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Student Form Fillup (14-Field Submissions)
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Inspect submitted admission forms, print A4 copies, or approve &amp; enroll directly into a batch.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenAdmissionForm()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold"
          >
            <FileText className="w-4 h-4" />
            New 14-Field Admission Form
          </button>
        </div>

        <div className="space-y-4">
          {admissionForms.map((form) => {
            const targetBatchId = enrollBatchMap[form.id] || batches[0]?.id || '';
            return (
              <div
                key={form.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <div className="w-14 h-16 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                    {form.photoDataUrl ? (
                      <img
                        src={form.photoDataUrl}
                        alt={form.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <FileText className="w-6 h-6 text-blue-700" />
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-base text-slate-900">{form.name}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-blue-700">{form.classOrCourse}</span>
                      {form.group && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-slate-600">{form.group}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-bold ${
                          form.status === 'APPROVED'
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {form.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                      Father: {form.fathersName} · Mother: {form.mothersName} · Mobile:{' '}
                      <span className="font-mono-tabular font-semibold">{form.mobileNo}</span>
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-3">
                      <span>{form.schoolOrCollege || 'Institution N/A'}</span>
                      <span>· Admitted: {form.dateOfAdmission}</span>
                      {form.fingerprintVerified && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <Fingerprint className="w-3.5 h-3.5" /> Verified
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenAdmissionForm(form.classOrCourse, form)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    View / Print A4
                  </button>

                  {form.status !== 'APPROVED' && (
                    <div className="flex items-center gap-1.5">
                      <select
                        value={targetBatchId}
                        onChange={(e) =>
                          setEnrollBatchMap((prev) => ({
                            ...prev,
                            [form.id]: e.target.value,
                          }))
                        }
                        className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-semibold"
                      >
                        {batches.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => approveFormAndEnroll(form.id, targetBatchId)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        Approve &amp; Enroll
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => deleteAdmissionForm(form.id)}
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (activeTab === 'cms') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">Website CMS Editor</h2>
            <p className="text-sm text-slate-500 mt-1">
              Edit public website headings, owner profile credentials, official WhatsApp, and campus floor/address. Updates appear immediately across the site.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={async () => {
                setCmsError('');
                const res = await resetSiteConfigToDefaults();
                if (res.ok) {
                  setIsCmsDirty(false);
                  setCmsSaved(true);
                  setTimeout(() => setCmsSaved(false), 2500);
                } else {
                  setCmsError(res.error || 'Failed to reset CMS settings in Firestore.');
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Defaults
            </button>
          </div>
        </div>

        {cmsSaved && (
          <div
            role="status"
            className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-bold text-emerald-800 flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            Website CMS changes saved and synced live across the public site and A4 Admission Form!
          </div>
        )}

        {cmsError && (
          <div
            role="alert"
            className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-bold text-rose-700"
          >
            {cmsError}
          </div>
        )}

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setCmsError('');
            const res = await updateSiteConfig(cmsDraft);
            if (res.ok) {
              setIsCmsDirty(false);
              setCmsSaved(true);
              setTimeout(() => setCmsSaved(false), 2800);
            } else {
              setCmsError(res.error || 'Failed to save CMS settings to Firestore.');
            }
          }}
          className="space-y-6"
        >
          {/* Centre & Hero Copy */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="font-display font-bold text-base text-slate-900 border-b border-slate-100 pb-3">
              Centre Identity, Notice Strip &amp; Hero Copy
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Centre Name</label>
                <input
                  type="text"
                  value={cmsDraft.centreName}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, centreName: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Notice Strip CTA Label</label>
                <input
                  type="text"
                  value={cmsDraft.noticeStripCta}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, noticeStripCta: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Animated Notice Strip Text</label>
                <input
                  type="text"
                  value={cmsDraft.noticeStripText}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, noticeStripText: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Hero Headline</label>
                <input
                  type="text"
                  value={cmsDraft.heroHeadline}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, heroHeadline: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Hero Subheadline</label>
                <textarea
                  rows={2}
                  value={cmsDraft.heroSubheadline}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, heroSubheadline: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Seat Policy Note</label>
                <input
                  type="text"
                  value={cmsDraft.seatPolicyNote}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, seatPolicyNote: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Hero Classroom Image (URL or Upload)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={cmsDraft.heroImageUrl || ''}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, heroImageUrl: e.target.value })}
                    placeholder="/assets/aistudio/image_cf9ec7aa.png"
                    className="flex-1 min-w-[220px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    Upload Photo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () =>
                          setCmsDraft({ ...cmsDraft, heroImageUrl: String(reader.result) });
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Owner Profile Highlight */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="font-display font-bold text-base text-slate-900 border-b border-slate-100 pb-3">
              Owner Profile Highlight Box (Mid-Page)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Owner / Founder Name</label>
                <input
                  type="text"
                  value={cmsDraft.ownerName}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, ownerName: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Qualification</label>
                <input
                  type="text"
                  value={cmsDraft.ownerQualification}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, ownerQualification: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Experience</label>
                <input
                  type="text"
                  value={cmsDraft.ownerExperience}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, ownerExperience: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Owner Photo URL (Optional)</label>
                <input
                  type="text"
                  value={cmsDraft.ownerAvatarUrl}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, ownerAvatarUrl: e.target.value })}
                  placeholder="Leave blank to show EN emblem"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Owner Bio / Mentorship Philosophy</label>
                <textarea
                  rows={2}
                  value={cmsDraft.ownerBio}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, ownerBio: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Contact, Floor Toggle & Maps */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="font-display font-bold text-base text-slate-900 border-b border-slate-100 pb-3">
              Address, Floor Toggle, WhatsApp &amp; Hours
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Building / Market</label>
                <input
                  type="text"
                  value={cmsDraft.addressBuilding}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, addressBuilding: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Floor (Quick Toggle 2nd / 3rd Floor)
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCmsDraft({ ...cmsDraft, addressFloor: '2nd Floor' })}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border ${
                      cmsDraft.addressFloor === '2nd Floor'
                        ? 'bg-blue-700 border-blue-700 text-white'
                        : 'bg-white border-slate-300 text-slate-700'
                    }`}
                  >
                    2nd Floor
                  </button>
                  <button
                    type="button"
                    onClick={() => setCmsDraft({ ...cmsDraft, addressFloor: '3rd Floor' })}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border ${
                      cmsDraft.addressFloor === '3rd Floor'
                        ? 'bg-blue-700 border-blue-700 text-white'
                        : 'bg-white border-slate-300 text-slate-700'
                    }`}
                  >
                    3rd Floor
                  </button>
                  <input
                    type="text"
                    value={cmsDraft.addressFloor}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, addressFloor: e.target.value })}
                    className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Area &amp; Postal Code</label>
                <input
                  type="text"
                  value={cmsDraft.addressArea}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, addressArea: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Google Maps Link</label>
                <input
                  type="url"
                  value={cmsDraft.mapsUrl}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, mapsUrl: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Official WhatsApp Number</label>
                <input
                  type="text"
                  value={cmsDraft.officialWhatsapp}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      officialWhatsapp: e.target.value,
                      officialWhatsappDisplay: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Email &amp; Office Hours</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="email"
                    value={cmsDraft.email}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, email: e.target.value })}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={cmsDraft.officeHours}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, officeHours: e.target.value })}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-6 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold flex items-center gap-2 shadow-sm"
            >
              <Save className="w-4 h-4" />
              Save All CMS Changes
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (activeTab === 'branding') {
    const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = sigCanvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
      setIsDrawing(true);
    };

    const moveDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!isDrawing) return;
      const canvas = sigCanvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
      ctx.stroke();
    };

    const endDraw = () => {
      setIsDrawing(false);
    };

    const saveCanvasSig = async () => {
      const canvas = sigCanvasRef.current;
      if (!canvas) return;
      const dataUrl = canvas.toDataURL('image/png');
      await updateSiteConfig({ founderSignatureDataUrl: dataUrl });
    };

    return (
      <div className="space-y-6">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Branding Settings</h2>
          <p className="text-sm text-slate-500 mt-1">
            Customize theme palette colors, brand logo, and Founder/Director signature used on A4 Admission Forms and Result Sheets.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Color System */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="font-display font-bold text-base text-slate-900">Brand Color Palette</h3>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Royal Blue</label>
                <input
                  type="color"
                  value={siteConfig.primaryColor}
                  onChange={(e) => updateSiteConfig({ primaryColor: e.target.value })}
                  className="w-full h-11 rounded-xl border border-slate-300 cursor-pointer"
                />
                <p className="text-xs font-mono-tabular text-slate-500 mt-1">
                  {siteConfig.primaryColor}
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Sky Cyan</label>
                <input
                  type="color"
                  value={siteConfig.secondaryColor}
                  onChange={(e) => updateSiteConfig({ secondaryColor: e.target.value })}
                  className="w-full h-11 rounded-xl border border-slate-300 cursor-pointer"
                />
                <p className="text-xs font-mono-tabular text-slate-500 mt-1">
                  {siteConfig.secondaryColor}
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Gold / Amber</label>
                <input
                  type="color"
                  value={siteConfig.accentColor}
                  onChange={(e) => updateSiteConfig({ accentColor: e.target.value })}
                  className="w-full h-11 rounded-xl border border-slate-300 cursor-pointer"
                />
                <p className="text-xs font-mono-tabular text-slate-500 mt-1">
                  {siteConfig.accentColor}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center gap-4">
              <img
                src={siteConfig.logoUrl || '/assets/aistudio/image_695a812f.png'}
                alt="Current Brand Logo"
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-full object-cover border border-slate-300"
              />
              <div>
                <p className="text-sm font-bold text-slate-900">Official EN Circular Emblem</p>
                <label className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Replace Logo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => updateSiteConfig({ logoUrl: String(reader.result) });
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Founder Signature Asset */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="font-display font-bold text-base text-slate-900">
              Founder / Director Signature Asset
            </h3>
            <p className="text-xs text-slate-500">
              Draw your signature below or upload a transparent PNG to stamp automatically on Admission Forms and Result Sheets.
            </p>
            <canvas
              ref={sigCanvasRef}
              width={420}
              height={120}
              onPointerDown={startDraw}
              onPointerMove={moveDraw}
              onPointerUp={endDraw}
              onPointerLeave={endDraw}
              className="w-full h-32 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 touch-none cursor-crosshair"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const c = sigCanvasRef.current;
                    if (!c) return;
                    c.getContext('2d')?.clearRect(0, 0, c.width, c.height);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
                >
                  Clear Pad
                </button>
                <button
                  type="button"
                  onClick={saveCanvasSig}
                  className="px-3.5 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-bold"
                >
                  Save Drawn Signature
                </button>
              </div>
              {siteConfig.founderSignatureDataUrl && (
                <button
                  type="button"
                  onClick={() => updateSiteConfig({ founderSignatureDataUrl: '' })}
                  className="text-xs font-semibold text-rose-600 hover:underline"
                >
                  Remove Saved Signature
                </button>
              )}
            </div>
            {siteConfig.founderSignatureDataUrl && (
              <div className="pt-2 border-t border-slate-100 flex items-center gap-3">
                <span className="text-xs text-slate-500">Active Signature:</span>
                <img
                  src={siteConfig.founderSignatureDataUrl}
                  alt="Saved signature"
                  className="h-10 object-contain"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'export') {
    const fullBackup = () => {
      const payload = {
        exportedAt: new Date().toISOString(),
        siteConfig,
        batches,
        students,
        admissionForms,
        inquiries,
        payments,
        expenses,
        exams,
        notices,
        achievements,
      };
      downloadFile(
        `the-english-nest-backup-${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify(payload, null, 2),
        'application/json',
      );
    };

    return (
      <div className="space-y-6">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Data Export &amp; Backup</h2>
          <p className="text-sm text-slate-500 mt-1">
            Download spreadsheet-ready CSV files or create a full JSON backup of your coaching center.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() =>
              downloadFile(
                'students.csv',
                toCsv(students as unknown as Record<string, unknown>[]),
                'text/csv',
              )
            }
            className="bg-white border border-slate-200 hover:border-blue-400 rounded-2xl p-5 text-left transition-colors"
          >
            <Download className="w-5 h-5 text-blue-700 mb-2" />
            <p className="font-bold text-slate-900">Export Students CSV</p>
            <p className="text-xs text-slate-500 mt-0.5">{students.length} student records</p>
          </button>

          <button
            type="button"
            onClick={() =>
              downloadFile(
                'monthly-payments.csv',
                toCsv(payments as unknown as Record<string, unknown>[]),
                'text/csv',
              )
            }
            className="bg-white border border-slate-200 hover:border-emerald-400 rounded-2xl p-5 text-left transition-colors"
          >
            <Download className="w-5 h-5 text-emerald-700 mb-2" />
            <p className="font-bold text-slate-900">Export Payments CSV</p>
            <p className="text-xs text-slate-500 mt-0.5">{payments.length} official receipts</p>
          </button>

          <button
            type="button"
            onClick={() =>
              downloadFile(
                'expenses.csv',
                toCsv(expenses as unknown as Record<string, unknown>[]),
                'text/csv',
              )
            }
            className="bg-white border border-slate-200 hover:border-rose-400 rounded-2xl p-5 text-left transition-colors"
          >
            <Download className="w-5 h-5 text-rose-700 mb-2" />
            <p className="font-bold text-slate-900">Export Expenses CSV</p>
            <p className="text-xs text-slate-500 mt-0.5">{expenses.length} expense records</p>
          </button>

          <button
            type="button"
            onClick={() =>
              downloadFile(
                'admission-forms.csv',
                toCsv(
                  admissionForms.map(({ photoDataUrl: _p, fingerprintDataUrl: _f, ...rest }) => rest),
                ),
                'text/csv',
              )
            }
            className="bg-white border border-slate-200 hover:border-amber-400 rounded-2xl p-5 text-left transition-colors"
          >
            <Download className="w-5 h-5 text-amber-600 mb-2" />
            <p className="font-bold text-slate-900">Export Admission Forms CSV</p>
            <p className="text-xs text-slate-500 mt-0.5">{admissionForms.length} form submissions</p>
          </button>

          <button
            type="button"
            onClick={fullBackup}
            className="bg-blue-700 hover:bg-blue-800 text-white rounded-2xl p-5 text-left transition-colors"
          >
            <Download className="w-5 h-5 text-white mb-2" />
            <p className="font-bold">Full JSON Backup</p>
            <p className="text-xs text-blue-100 mt-0.5">All CMS, batches, students &amp; finance</p>
          </button>

          <label className="bg-white border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-2xl p-5 text-left cursor-pointer transition-colors">
            <Upload className="w-5 h-5 text-slate-600 mb-2" />
            <p className="font-bold text-slate-900">Restore JSON Backup</p>
            <p className="text-xs text-slate-500 mt-0.5">Select exported .json backup file</p>
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const reader = new FileReader();
                reader.onload = () => {
                  const ok = restoreFromBackup(String(reader.result));
                  setRestoreMsg(ok ? 'Backup restored successfully!' : 'Invalid backup file.');
                };
                reader.readAsText(f);
              }}
            />
          </label>
        </div>
        {restoreMsg && (
          <p className="text-sm font-bold text-blue-700">{restoreMsg}</p>
        )}
      </div>
    );
  }

  if (activeTab === 'history') {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Activity History</h2>
          <p className="text-sm text-slate-500 mt-1">
            Chronological log of administrative updates, enrollments, payments, and CMS edits.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
          {activityLogs.map((log) => (
            <div key={log.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">{log.action}</p>
                <p className="text-xs text-slate-500">By {log.actor}</p>
              </div>
              <span className="text-xs font-mono-tabular text-slate-500 shrink-0">
                {new Date(log.timestamp).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // activeTab === 'account'
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900">Account &amp; Cloud Sync Settings</h2>
        <p className="text-sm text-slate-500 mt-1">
          Manage Cloud Firestore synchronization, Owner Passcode, and Examination Grading Scale rules.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Cloud Firestore Sync */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h3 className="font-display font-bold text-base text-slate-900">
            Firebase Cloud Firestore Sync
          </h3>
          <div className="text-xs space-y-1 text-slate-600">
            <p>
              Firestore Connection:{' '}
              <strong className={firestoreConnected ? 'text-emerald-700' : 'text-amber-700'}>
                {firestoreConnected ? 'Connected' : 'Local Mode / Offline'}
              </strong>
            </p>
            <p>
              Authenticated Account:{' '}
              <strong className="text-slate-900">
                {firebaseUser?.email || 'Not signed in with Google'}
              </strong>
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2">
            {!isGoogleAdmin ? (
              <button
                type="button"
                onClick={loginOwnerWithGoogle}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-blue-700 text-white text-xs font-bold"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Sign In with Google for Cloud Sync
              </button>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  const res = await syncAllToFirestore();
                  setSyncMessage(
                    res.error
                      ? res.error
                      : `Successfully pushed ${res.syncedCount} records to Cloud Firestore!`,
                  );
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold"
              >
                <CloudUpload className="w-4 h-4" />
                Push All Data to Cloud Firestore
              </button>
            )}
          </div>
          {syncMessage && <p className="text-xs font-bold text-emerald-700">{syncMessage}</p>}
        </div>

        {/* Owner Passcode */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h3 className="font-display font-bold text-base text-slate-900">
            Dashboard Quick-Access Passcode
          </h3>
          <p className="text-xs text-slate-500">
            Used when unlocking the Owner Dashboard without Google Sign-In (default: EN-2026).
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={newPasscode}
              onChange={(e) => setNewPasscode(e.target.value)}
              className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
            />
            <button
              type="button"
              onClick={() => {
                updatePasscode(newPasscode);
                setPasscodeSaved(true);
                setTimeout(() => setPasscodeSaved(false), 2000);
              }}
              className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold"
            >
              {passcodeSaved ? 'Updated' : 'Update Passcode'}
            </button>
          </div>
        </div>
      </div>

      {/* Grading Scale Rules */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-base text-slate-900">
              Grading Scale Rules
            </h3>
            <p className="text-xs text-slate-500">
              Used automatically on Results &amp; Rankings and Printable Result Sheets.
            </p>
          </div>
          <button
            type="button"
            onClick={() => updateGradingRules(gradingDraft)}
            className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold"
          >
            Save Scale
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {gradingDraft.map((rule, idx) => (
            <div key={idx} className="rounded-xl border border-slate-200 p-3 bg-slate-50/70 space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-500 block">Min %</label>
              <input
                type="number"
                value={rule.minPercent}
                onChange={(e) => {
                  const next = [...gradingDraft];
                  next[idx] = { ...rule, minPercent: Number(e.target.value) };
                  setGradingDraft(next);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-mono-tabular"
              />
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={rule.grade}
                  onChange={(e) => {
                    const next = [...gradingDraft];
                    next[idx] = { ...rule, grade: e.target.value };
                    setGradingDraft(next);
                  }}
                  className="w-1/2 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-bold"
                />
                <input
                  type="text"
                  value={rule.gpa}
                  onChange={(e) => {
                    const next = [...gradingDraft];
                    next[idx] = { ...rule, gpa: e.target.value };
                    setGradingDraft(next);
                  }}
                  className="w-1/2 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-mono-tabular"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
