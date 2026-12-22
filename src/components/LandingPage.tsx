import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Code2,
  ExternalLink,
  FileText,
  Mail,
  MapPin,
  Medal,
  MessageCircle,
  Mic,
  Phone,
  Send,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useAppStore } from '../services/store';
import { AchievementRank, Batch, TrackType } from '../types';

interface LandingPageProps {
  onOpenAdmissionForm: (preselectedClass?: string) => void;
  onOpenNotices: () => void;
  onOpenAchievements: () => void;
  onOpenBatchDetail: (batchId: string) => void;
}

const RANK_ORDER: Record<AchievementRank, number> = {
  '1st': 1,
  '2nd': 2,
  '3rd': 3,
};

export const LandingPage: React.FC<LandingPageProps> = ({
  onOpenAdmissionForm,
  onOpenNotices,
  onOpenAchievements,
  onOpenBatchDetail,
}) => {
  const {
    siteConfig,
    batches,
    notices,
    achievements,
    submitInquiry,
  } = useAppStore();

  const [selectedTrack, setSelectedTrack] = useState<TrackType>('SSC');
  const [selectedBatchId, setSelectedBatchId] = useState<string>('ssc-27');
  const [trackModalOpen, setTrackModalOpen] = useState<TrackType | null>(null);

  // Quick Inquiry Modal / Inline State
  const [inquiryModalOpen, setInquiryModalOpen] = useState(false);
  const [inqName, setInqName] = useState('');
  const [inqMobile, setInqMobile] = useState('');
  const [inqTrack, setInqTrack] = useState<TrackType>('SSC');
  const [inqBatch, setInqBatch] = useState('SSC 27');
  const [inqMessage, setInqMessage] = useState('');
  const [inqSubmitted, setInqSubmitted] = useState(false);

  // Contact Section Inquiry Form
  const [contactName, setContactName] = useState('');
  const [contactMobile, setContactMobile] = useState('');
  const [contactTrack, setContactTrack] = useState<TrackType>('SSC');
  const [contactBatch, setContactBatch] = useState('SSC 27');
  const [contactMsg, setContactMsg] = useState('');
  const [contactDone, setContactDone] = useState(false);

  const activeBatches = useMemo(() => batches.filter((b) => b.active), [batches]);
  const trackBatches = useMemo(
    () => activeBatches.filter((b) => b.track === selectedTrack),
    [activeBatches, selectedTrack],
  );
  const selectedBatch: Batch | undefined = useMemo(
    () => trackBatches.find((b) => b.id === selectedBatchId) || trackBatches[0],
    [trackBatches, selectedBatchId],
  );

  const publishedNotices = useMemo(
    () => notices.filter((n) => n.published),
    [notices],
  );

  const publishedAchievements = useMemo(
    () =>
      achievements
        .filter((a) => a.published)
        .sort(
          (a, b) =>
            (RANK_ORDER[a.rank] || 9) - (RANK_ORDER[b.rank] || 9) ||
            b.year.localeCompare(a.year),
        ),
    [achievements],
  );

  const handleSelectTrack = (track: TrackType, openSelectorModal = true) => {
    setSelectedTrack(track);
    const first = activeBatches.find((b) => b.track === track);
    if (first) setSelectedBatchId(first.id);
    if (openSelectorModal) {
      setTrackModalOpen(track);
    }
  };

  const openQuickInquiryForBatch = (batch: Batch) => {
    setInqTrack(batch.track);
    setInqBatch(batch.name);
    setInqSubmitted(false);
    setInquiryModalOpen(true);
  };

  const handleModalInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inqName.trim() || !inqMobile.trim()) return;
    await submitInquiry({
      studentName: inqName.trim(),
      mobile: inqMobile.trim(),
      track: inqTrack,
      preferredBatch: inqBatch,
      message: inqMessage.trim() || `Interested in ${inqBatch}`,
    });
    setInqSubmitted(true);
    setInqName('');
    setInqMobile('');
    setInqMessage('');
  };

  const handleContactInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactMobile.trim()) return;
    await submitInquiry({
      studentName: contactName.trim(),
      mobile: contactMobile.trim(),
      track: contactTrack,
      preferredBatch: contactBatch,
      message: contactMsg.trim() || 'General admission inquiry from contact section',
    });
    setContactDone(true);
    setContactName('');
    setContactMobile('');
    setContactMsg('');
  };

  const fullAddress = `${siteConfig.addressBuilding} (${siteConfig.addressFloor}), ${siteConfig.addressArea}`;
  const officialWaHref = `https://wa.me/88${siteConfig.officialWhatsapp.replace(/\D/g, '').replace(/^88/, '')}`;

  const renderStatusLabel = (status: Batch['status']) => {
    if (status === 'OPEN') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          OPEN
        </span>
      );
    }
    if (status === 'WAITLIST') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700">
          <Clock className="w-3.5 h-3.5 text-amber-600" />
          WAITLIST
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700">
        <Calendar className="w-3.5 h-3.5 text-blue-600" />
        NEXT BATCH
      </span>
    );
  };

  return (
    <main>
      {/* 1. HERO SECTION */}
      <section
        id="hero-section"
        className="relative overflow-hidden bg-gradient-to-b from-blue-50/70 via-white to-slate-50 border-b border-slate-200/80"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-10 lg:pt-7 lg:pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Left Copy & CTAs */}
            <div className="lg:col-span-7 flex flex-col justify-between">
              <div>
                {/* Compact Animated Achievement Board Bar (Fills top gap cleanly) */}
                <button
                  type="button"
                  onClick={onOpenAchievements}
                  className="animate-board-enter btn-press btn-sheen w-full mb-4 rounded-2xl p-[1.5px] bg-gradient-to-r from-amber-400 via-blue-500 to-sky-400 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 text-left group"
                >
                  <div className="achievement-bar-surface rounded-[14px] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                        <Trophy className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-extrabold uppercase tracking-wider text-amber-800">
                            Achievement Board
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-800">
                            <Medal className="w-3.5 h-3.5 text-blue-600" />
                            1st · 2nd · 3rd Honours
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-700 truncate">
                          {publishedAchievements.length > 0
                            ? publishedAchievements
                                .slice(0, 3)
                                .map((a) => `${a.rank}: ${a.studentName} (${a.batchName})`)
                                .join(' · ')
                            : 'Explore top achievers and prize handover highlights'}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 group-hover:translate-x-0.5 transition-transform whitespace-nowrap shrink-0">
                      View Board
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>

                <p className="text-xs sm:text-sm font-semibold text-blue-700 tracking-wide mb-2.5">
                  {siteConfig.centreName} · {siteConfig.addressArea}
                </p>
                <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]">
                  {siteConfig.heroHeadline}
                </h1>
              </div>

              {/* Hero CTAs */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenAdmissionForm()}
                  style={{
                    background: `linear-gradient(135deg, ${siteConfig.primaryColor}, ${siteConfig.secondaryColor})`,
                  }}
                  className="btn-press inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-white shadow-md hover:shadow-lg whitespace-nowrap shrink-0"
                >
                  <FileText className="w-4 h-4" />
                  {siteConfig.primaryCtaLabel}
                </button>
                <a
                  href="#tracks-section"
                  className="btn-press inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-slate-300 hover:border-blue-400 hover:bg-blue-50/50 text-sm font-bold text-slate-800 whitespace-nowrap shrink-0"
                >
                  {siteConfig.secondaryCtaLabel}
                  <ArrowRight className="w-4 h-4 text-blue-700" />
                </a>
                <a
                  href={officialWaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-press inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-sm font-bold text-white shadow-sm whitespace-nowrap shrink-0"
                >
                  <MessageCircle className="w-4 h-4" />
                  {siteConfig.whatsappCtaLabel}
                </a>
              </div>
            </div>

            {/* Right Framed Classroom Image Showcase (Aligned Cleanly with Hero Copy) */}
            <div className="lg:col-span-5 flex flex-col">
              <div className="flex-1 bg-white border border-slate-200 rounded-2xl p-3 shadow-xs flex flex-col">
                <div className="relative flex-1 min-h-[260px] lg:min-h-[340px] rounded-xl overflow-hidden border border-slate-200/80 bg-gradient-to-br from-blue-50 to-sky-50">
                  <img
                    src={siteConfig.heroImageUrl || '/assets/aistudio/image_cf9ec7aa.png'}
                    alt={`${siteConfig.centreName} classroom`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.02]"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SEPARATE ANIMATED NOTICE BOARD & ACHIEVEMENT BOARD SECTIONS */}
      <section id="boards-section" className="py-10 bg-slate-50/80 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 1. Animated Notice Board Section */}
            <div className="animate-board-enter group rounded-2xl bg-white border border-slate-200 hover:border-blue-300 shadow-xs hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 overflow-hidden flex flex-col justify-between">
              <div>
                <div className="h-1.5 bg-gradient-to-r from-blue-700 via-sky-500 to-cyan-400" />
                <div className="p-6">
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center shrink-0">
                        <Bell className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                          Official Updates
                        </p>
                        <h2 className="font-display text-xl font-extrabold text-slate-900">
                          Notice Board
                        </h2>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenNotices}
                      className="btn-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-xs font-bold text-blue-800 whitespace-nowrap shrink-0"
                    >
                      Open Notices Page
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {publishedNotices.slice(0, 2).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={onOpenNotices}
                        className="w-full text-left rounded-xl border border-slate-100 hover:border-blue-200 bg-slate-50/70 hover:bg-blue-50/40 p-3.5 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                          <span className="font-bold text-blue-700">
                            {n.targetTrack === 'ALL'
                              ? 'All Batches'
                              : n.targetTrack === 'SPOKEN'
                                ? 'Spoken & Pronunciation'
                                : n.targetTrack}
                            {n.pinned ? ' · Pinned' : ''}
                          </span>
                          <span className="font-mono-tabular">{n.date}</span>
                        </div>
                        <p className="text-sm font-bold text-slate-900 mt-1 line-clamp-1">
                          {n.title}
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5 line-clamp-1">{n.body}</p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Animated Achievement Board Section */}
            <div className="animate-board-enter group rounded-2xl bg-white border border-slate-200 hover:border-amber-300 shadow-xs hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 overflow-hidden flex flex-col justify-between">
              <div>
                <div className="h-1.5 bg-gradient-to-r from-amber-500 via-yellow-400 to-orange-500" />
                <div className="p-6">
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                        <Trophy className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                          1st · 2nd · 3rd Merit &amp; Prizes
                        </p>
                        <h2 className="font-display text-xl font-extrabold text-slate-900">
                          Achievement Board
                        </h2>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenAchievements}
                      className="btn-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-xs font-bold text-amber-900 whitespace-nowrap shrink-0"
                    >
                      Open Achievements Page
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {publishedAchievements.slice(0, 3).map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={onOpenAchievements}
                        className="w-full text-left rounded-xl border border-slate-100 hover:border-amber-200 bg-slate-50/70 hover:bg-amber-50/40 p-3 flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {a.giftPhotoDataUrl ? (
                            <img
                              src={a.giftPhotoDataUrl}
                              alt={`${a.studentName} award`}
                              className="w-10 h-10 rounded-lg object-cover border border-amber-200 shrink-0"
                            />
                          ) : (
                            <span
                              className={`w-9 h-9 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 ${
                                a.rank === '1st'
                                  ? 'bg-amber-100 text-amber-800'
                                  : a.rank === '2nd'
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-sky-100 text-sky-800'
                              }`}
                            >
                              {a.rank}
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 truncate">
                              {a.studentName}{' '}
                              <span className="text-xs font-semibold text-blue-700">
                                · {a.batchName}
                              </span>
                            </p>
                            <p className="text-xs text-slate-600 truncate">
                              {a.examTitle ? `${a.examTitle} — ` : ''}
                              {a.achievement}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-bold text-amber-700 shrink-0">
                          {a.rank}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. THREE-TRACK CLASS & BATCH SELECTOR */}
      <section id="tracks-section" className="py-14 bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="text-xs font-bold tracking-wider uppercase text-blue-700">
              Programs, Batches &amp; Tuition
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold text-slate-900 [text-wrap:balance]">
              Select Your Academic Track &amp; Batch
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-slate-600">
              Choose SSC, HSC, or Spoken &amp; Pronunciation to open the interactive batch selector, view course schedules, and book your seat.
            </p>
          </div>

          {/* 3 Main Track Selector Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* SSC Track Card */}
            <button
              type="button"
              onClick={() => handleSelectTrack('SSC', true)}
              className={`group batch-card-border batch-card-border-blue text-left rounded-2xl p-[1.5px] transition-all duration-300 hover:-translate-y-1 active:scale-[0.985] cursor-pointer ${
                selectedTrack === 'SSC'
                  ? 'shadow-[0_18px_40px_-14px_rgba(29,78,216,0.42)] ring-2 ring-indigo-500/25'
                  : 'shadow-[0_10px_28px_-14px_rgba(37,99,235,0.28)] hover:shadow-[0_20px_42px_-12px_rgba(6,182,212,0.42)]'
              }`}
            >
              <div className="track-trigger-shimmer rounded-[14.5px] overflow-hidden bg-gradient-to-br from-white via-blue-50/45 to-cyan-50/55 h-full">
                <div className="h-1.5 bg-gradient-to-r from-blue-700 via-indigo-600 to-cyan-500" />
                <div className="p-6">
                  <div className="flex items-center justify-between text-xs text-slate-600 mb-3">
                    <span className="font-bold text-indigo-700">Secondary Board Track</span>
                    <span>Class 9 &amp; Class 10</span>
                  </div>
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-cyan-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-indigo-500/30 ring-2 ring-white/80 transition-transform duration-200 group-hover:scale-105">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-xl font-extrabold text-slate-900">SSC</h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        SSC 27 · SSC 28 · SSC 29
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-indigo-100/90 flex items-center justify-between text-xs font-bold text-indigo-700">
                    <span>Open SSC Selector</span>
                    <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 text-white flex items-center justify-center shadow-xs transition-all duration-200 group-hover:translate-x-1 group-hover:shadow-md group-hover:shadow-cyan-500/40">
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            </button>

            {/* HSC Track Card (ONLY HSC 27 & HSC 28) */}
            <button
              type="button"
              onClick={() => handleSelectTrack('HSC', true)}
              className={`group batch-card-border batch-card-border-emerald text-left rounded-2xl p-[1.5px] transition-all duration-300 hover:-translate-y-1 active:scale-[0.985] cursor-pointer ${
                selectedTrack === 'HSC'
                  ? 'shadow-[0_18px_40px_-14px_rgba(13,148,136,0.42)] ring-2 ring-teal-500/25'
                  : 'shadow-[0_10px_28px_-14px_rgba(14,165,233,0.28)] hover:shadow-[0_20px_42px_-12px_rgba(16,185,129,0.42)]'
              }`}
            >
              <div className="track-trigger-shimmer rounded-[14.5px] overflow-hidden bg-gradient-to-br from-white via-emerald-50/45 to-sky-50/55 h-full">
                <div className="h-1.5 bg-gradient-to-r from-emerald-600 via-teal-500 to-sky-500" />
                <div className="p-6">
                  <div className="flex items-center justify-between text-xs text-slate-600 mb-3">
                    <span className="font-bold text-teal-700">Higher Secondary Track</span>
                    <span>HSC 1st &amp; 2nd Year</span>
                  </div>
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-600 via-teal-500 to-sky-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-teal-500/30 ring-2 ring-white/80 transition-transform duration-200 group-hover:scale-105">
                      <Award className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-xl font-extrabold text-slate-900">HSC</h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        HSC 27 · HSC 28
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-teal-100/90 flex items-center justify-between text-xs font-bold text-teal-700">
                    <span>Open HSC Selector</span>
                    <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-600 to-sky-500 text-white flex items-center justify-center shadow-xs transition-all duration-200 group-hover:translate-x-1 group-hover:shadow-md group-hover:shadow-teal-500/40">
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            </button>

            {/* Spoken & Pronunciation Track Card */}
            <button
              type="button"
              onClick={() => handleSelectTrack('SPOKEN', true)}
              className={`group batch-card-border batch-card-border-amber text-left rounded-2xl p-[1.5px] transition-all duration-300 hover:-translate-y-1 active:scale-[0.985] cursor-pointer ${
                selectedTrack === 'SPOKEN'
                  ? 'shadow-[0_18px_40px_-14px_rgba(245,158,11,0.45)] ring-2 ring-amber-500/25'
                  : 'shadow-[0_10px_28px_-14px_rgba(249,115,22,0.28)] hover:shadow-[0_20px_42px_-12px_rgba(236,72,153,0.36)]'
              }`}
            >
              <div className="track-trigger-shimmer rounded-[14.5px] overflow-hidden bg-gradient-to-br from-white via-amber-50/50 to-rose-50/45 h-full">
                <div className="h-1.5 bg-gradient-to-r from-amber-500 via-orange-500 to-pink-500" />
                <div className="p-6">
                  <div className="flex items-center justify-between text-xs text-slate-600 mb-3">
                    <span className="font-bold text-amber-700">Fluency &amp; Phonetics</span>
                    <span>3-Month Course</span>
                  </div>
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-500 via-orange-500 to-pink-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-orange-500/30 ring-2 ring-white/80 transition-transform duration-200 group-hover:scale-105">
                      <Mic className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-xl font-extrabold text-slate-900">
                        Spoken &amp; Pronunciation
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        3 Days/Week · BDT 6,000 Full Fee
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-amber-100/90 flex items-center justify-between text-xs font-bold text-orange-700">
                    <span>Preview Spoken Course</span>
                    <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-500 to-pink-500 text-white flex items-center justify-center shadow-xs transition-all duration-200 group-hover:translate-x-1 group-hover:shadow-md group-hover:shadow-pink-500/40">
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            </button>
          </div>

          {/* Interactive Inline Batch Preview & Direct Detail Navigation */}
          <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50/80 p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
                  {selectedTrack === 'SSC'
                    ? 'Which SSC batch are you joining?'
                    : selectedTrack === 'HSC'
                      ? 'Which HSC batch are you joining?'
                      : 'Dedicated Spoken & Pronunciation Course'}
                </p>
                <h3 className="font-display text-xl font-bold text-slate-900 mt-1">
                  {selectedTrack === 'SSC'
                    ? 'Choose SSC 27, SSC 28, or SSC 29 (Class 9 / Class 10)'
                    : selectedTrack === 'HSC'
                      ? 'Choose HSC 27 or HSC 28 (HSC 1st Year / 2nd Year)'
                      : '3-Month Course · 3 Days/Week · BDT 6,000 (Full Course Fee)'}
                </h3>
              </div>

              {/* Segmented Batch Selector Buttons */}
              <div className="flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-xl border border-slate-200">
                {trackBatches.map((batch) => (
                  <button
                    key={batch.id}
                    type="button"
                    onClick={() => setSelectedBatchId(batch.id)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                      selectedBatch?.id === batch.id
                        ? 'bg-blue-700 text-white shadow-xs'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {batch.name}
                  </button>
                ))}
              </div>
            </div>

            {selectedBatch && (
              <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                    <span className="font-bold text-slate-900 text-sm">
                      {selectedBatch.name}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedBatch.classLabel}</span>
                    <span aria-hidden="true">·</span>
                    {renderStatusLabel(selectedBatch.status)}
                  </div>

                  <p className="text-sm text-slate-700 leading-relaxed">
                    <strong className="text-slate-900">Syllabus &amp; Focus: </strong>
                    {selectedBatch.syllabusFocus}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div className="rounded-xl bg-white border border-slate-200 p-4">
                      <p className="text-xs font-semibold text-slate-500">
                        {selectedBatch.track === 'SPOKEN' ? 'Course Rhythm & Schedule' : 'Class Schedule'}
                      </p>
                      <p className="mt-1 text-sm font-bold text-slate-900">
                        {selectedBatch.track === 'SPOKEN'
                          ? `${selectedBatch.courseDuration || '3-Month Course'} · ${selectedBatch.sessionsPerWeek || '3 Days/Week'}`
                          : selectedBatch.scheduleDays}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5 font-mono-tabular">
                        {selectedBatch.scheduleDays} · {selectedBatch.scheduleTime}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white border border-slate-200 p-4">
                      <p className="text-xs font-semibold text-slate-500">Seat Availability</p>
                      <p className="mt-1 text-sm font-bold text-slate-900 font-mono-tabular">
                        {Math.max(0, selectedBatch.seatCapacity - selectedBatch.enrolledCount)} seats available
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5 font-mono-tabular">
                        {selectedBatch.enrolledCount} enrolled · {selectedBatch.seatCapacity} batch capacity
                      </p>
                    </div>
                  </div>
                </div>

                {/* Fee & Direct Actions */}
                <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
                  {selectedBatch.track === 'SPOKEN' ? (
                    <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
                      <div>
                        <p className="text-xs font-semibold text-slate-500">Full Course Fee</p>
                        <p className="font-display text-3xl font-extrabold text-blue-900 font-mono-tabular mt-0.5">
                          BDT {(selectedBatch.fullCourseFee ?? 6000).toLocaleString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-semibold text-slate-500">Duration</p>
                        <p className="text-sm font-bold text-amber-700 mt-0.5">
                          {selectedBatch.courseDuration || '3-Month Course'} · {selectedBatch.sessionsPerWeek || '3 Days/Week'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
                      <div>
                        <p className="text-xs font-semibold text-slate-500">Monthly Tuition Fee</p>
                        <p className="font-display text-3xl font-extrabold text-blue-900 font-mono-tabular mt-0.5">
                          ৳{selectedBatch.monthlyFee.toLocaleString()}
                          <span className="text-xs font-medium text-slate-500"> / month</span>
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-semibold text-slate-500">Admission Fee</p>
                        <p className="text-sm font-bold text-slate-900 font-mono-tabular mt-0.5">
                          ৳{selectedBatch.admissionFee.toLocaleString()}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => onOpenBatchDetail(selectedBatch.id)}
                      style={{
                        background: `linear-gradient(135deg, ${siteConfig.primaryColor}, ${siteConfig.secondaryColor})`,
                      }}
                      className="btn-press btn-sheen w-full py-2.5 px-4 rounded-xl text-white text-xs font-bold shadow-xs hover:shadow-md flex items-center justify-center gap-2"
                    >
                      <span>
                        {selectedBatch.track === 'SPOKEN'
                          ? 'Learn Details & Book Seat'
                          : `Open ${selectedBatch.name} Details & Seat Booking`}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenAdmissionForm(`${selectedBatch.name} (${selectedBatch.classLabel})`)
                        }
                        className="btn-press py-2.5 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5"
                      >
                        <FileText className="w-3.5 h-3.5 text-blue-700" />
                        Admission Form
                      </button>
                      <a
                        href={`${officialWaHref}?text=${encodeURIComponent(
                          `Hello! I would like admission details for ${selectedBatch.name} (${selectedBatch.classLabel}) at ${siteConfig.centreName}.`,
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-press py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        WhatsApp Inquiry
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. OWNER PROFILE HIGHLIGHT BOX (MID-PAGE SECTION) */}
      <section className="py-14 bg-slate-50 border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="relative rounded-3xl p-[1.5px] bg-gradient-to-r from-blue-600 via-sky-400 to-amber-400 shadow-sm hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5">
            <div className="rounded-[22px] bg-white p-6 sm:p-10">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                {/* Avatar / Emblem Slot */}
                <div className="md:col-span-4 flex flex-col items-center text-center">
                  <div className="w-32 h-32 rounded-2xl bg-gradient-to-br from-blue-700 to-sky-500 p-1 shadow-md">
                    {siteConfig.ownerAvatarUrl ? (
                      <img
                        src={siteConfig.ownerAvatarUrl}
                        alt={siteConfig.ownerName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover rounded-[14px] bg-white"
                      />
                    ) : (
                      <div className="w-full h-full rounded-[14px] bg-white flex flex-col items-center justify-center p-3">
                        <img
                          src={siteConfig.logoUrl || '/assets/aistudio/image_695a812f.png'}
                          alt="Founder Emblem"
                          referrerPolicy="no-referrer"
                          className="w-16 h-16 rounded-full object-cover"
                        />
                        <span className="mt-1.5 text-[11px] font-bold text-blue-900">
                          Founder &amp; Director
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Owner Details */}
                <div className="md:col-span-8">
                  <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                    Founder &amp; Chief Mentor · {siteConfig.centreName}
                  </p>
                  <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                    {siteConfig.ownerName}
                  </h2>

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-700">
                    <span>{siteConfig.ownerQualification}</span>
                    <span aria-hidden="true" className="text-slate-400">·</span>
                    <span className="text-amber-700">{siteConfig.ownerExperience}</span>
                  </div>

                  <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
                    {siteConfig.ownerBio}
                  </p>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <a
                      href={officialWaHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-press inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-xs"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Official WhatsApp:</span>
                      <span className="font-mono-tabular">{siteConfig.officialWhatsapp}</span>
                    </a>
                    <a
                      href={siteConfig.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 hover:border-blue-300 bg-slate-50 text-xs font-semibold text-slate-700"
                    >
                      <MapPin className="w-3.5 h-3.5 text-blue-700" />
                      {siteConfig.addressBuilding} ({siteConfig.addressFloor})
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. LIVE BATCH SEAT STATUS (PREMIUM ANIMATED MESH + GLASSMORPHISM) */}
      <section
        id="seat-status-section"
        className="relative overflow-hidden py-16 bg-gradient-to-br from-blue-50/70 via-white to-sky-50/80 border-b border-slate-200/80"
      >
        {/* Subtle Animated Gradient Orbs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-20 w-80 h-80 rounded-full bg-blue-300/25 blur-3xl animate-orb-float"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-0 w-96 h-96 rounded-full bg-sky-300/25 blur-3xl animate-orb-drift"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                Active Batches &amp; Availability
              </p>
              <h2 className="mt-1.5 font-display text-3xl font-extrabold text-slate-900">
                Live Batch Seat Status
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">
                {siteConfig.seatPolicyNote}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenAdmissionForm()}
              className="btn-press btn-sheen inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/90 backdrop-blur-xs hover:bg-blue-50 text-blue-800 border border-blue-200/90 text-xs font-bold shadow-xs whitespace-nowrap shrink-0"
            >
              <FileText className="w-4 h-4" />
              Open Admission Form
            </button>
          </div>

          <div className="glow-card-frame rounded-3xl p-[1.5px] bg-gradient-to-r from-blue-500/35 via-sky-400/35 to-amber-400/35 shadow-sm">
            <div className="rounded-[22px] bg-white/90 backdrop-blur-md overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/90 border-b border-slate-200/80 text-xs font-bold text-slate-600">
                      <th className="py-3.5 px-5">Batch</th>
                      <th className="py-3.5 px-5">Class / Track</th>
                      <th className="py-3.5 px-5 text-right">Enrolled</th>
                      <th className="py-3.5 px-5 text-right">Available Seats</th>
                      <th className="py-3.5 px-5">Status</th>
                      <th className="py-3.5 px-5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100/90 text-sm">
                    {activeBatches.map((b) => {
                      const available = Math.max(0, b.seatCapacity - b.enrolledCount);
                      return (
                        <tr key={b.id} className="hover:bg-blue-50/50 transition-colors">
                          <td className="py-4 px-5">
                            <button
                              type="button"
                              onClick={() => onOpenBatchDetail(b.id)}
                              className="text-left group"
                            >
                              <p className="font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                                {b.name}
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {b.scheduleDays} · <span className="font-mono-tabular">{b.scheduleTime}</span>
                              </p>
                            </button>
                          </td>
                          <td className="py-4 px-5">
                            <p className="font-semibold text-slate-800">{b.classLabel}</p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {b.track === 'SPOKEN'
                                ? `Spoken & Pronunciation · BDT ${(b.fullCourseFee ?? 6000).toLocaleString()} (${b.courseDuration || '3-Month Course'})`
                                : `${b.track} Track · ৳${b.monthlyFee}/mo`}
                            </p>
                          </td>
                          <td className="py-4 px-5 text-right font-mono-tabular font-semibold text-slate-700">
                            {b.enrolledCount} / {b.seatCapacity}
                          </td>
                          <td className="py-4 px-5 text-right font-mono-tabular font-bold text-slate-900">
                            {available}
                          </td>
                          <td className="py-4 px-5 whitespace-nowrap">
                            {renderStatusLabel(b.status)}
                          </td>
                          <td className="py-4 px-5 text-right whitespace-nowrap space-x-2">
                            <button
                              type="button"
                              onClick={() => onOpenBatchDetail(b.id)}
                              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-blue-300 hover:text-blue-700 text-slate-700 text-xs font-semibold transition-colors"
                            >
                              Details
                            </button>
                            <button
                              type="button"
                              onClick={() => openQuickInquiryForBatch(b)}
                              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
                            >
                              {b.status === 'OPEN'
                                ? 'Book Seat'
                                : b.status === 'WAITLIST'
                                  ? 'Join Waitlist'
                                  : 'Reserve Next'}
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
        </div>
      </section>

      {/* 5. CONTACT & LOCATION + ADMISSION INQUIRY (PREMIUM ANIMATED GLASSMORPHISM) */}
      <section
        id="contact-section"
        className="relative overflow-hidden py-16 bg-gradient-to-br from-slate-50 via-blue-50/45 to-amber-50/35 border-b border-slate-200/80"
      >
        {/* Subtle Animated Mesh Orbs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-10 right-10 w-80 h-80 rounded-full bg-amber-300/20 blur-3xl animate-orb-float"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-12 w-96 h-96 rounded-full bg-blue-300/20 blur-3xl animate-orb-drift"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Centre Contact Info */}
            <div className="lg:col-span-5 space-y-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  Visit or Message Us
                </p>
                <h2 className="mt-1.5 font-display text-3xl font-extrabold text-slate-900">
                  Contact &amp; Location
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Reach out directly via Official WhatsApp or visit {siteConfig.centreName} in Dohar, Dhaka.
                </p>
              </div>

              <div className="space-y-3">
                <a
                  href={officialWaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glow-card-frame flex items-start gap-3.5 p-4 rounded-2xl bg-white/85 backdrop-blur-md border border-slate-200/80 hover:border-emerald-400 transition-all"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                    <MessageCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-emerald-700">
                      Official WhatsApp Number
                    </p>
                    <p className="text-base font-bold text-slate-900 font-mono-tabular mt-0.5">
                      {siteConfig.officialWhatsapp}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Tap to open WhatsApp chat directly
                    </p>
                  </div>
                </a>

                <a
                  href={siteConfig.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glow-card-frame flex items-start gap-3.5 p-4 rounded-2xl bg-white/85 backdrop-blur-md border border-slate-200/80 hover:border-blue-400 transition-all"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-blue-700">
                      Campus Address (Open in Google Maps)
                    </p>
                    <p className="text-sm font-bold text-slate-900 mt-0.5">
                      {fullAddress}
                    </p>
                  </div>
                </a>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <a
                    href={`mailto:${siteConfig.email}`}
                    className="glow-card-frame p-4 rounded-2xl bg-white/85 backdrop-blur-md border border-slate-200/80 hover:border-blue-300 transition-all"
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                      <Mail className="w-4 h-4 text-blue-700" />
                      Email
                    </div>
                    <p className="mt-1 text-xs font-bold text-slate-900 break-all">
                      {siteConfig.email}
                    </p>
                  </a>

                  <div className="glow-card-frame p-4 rounded-2xl bg-white/85 backdrop-blur-md border border-slate-200/80">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                      <Clock className="w-4 h-4 text-amber-600" />
                      Office Hours
                    </div>
                    <p className="mt-1 text-xs font-bold text-slate-900">
                      {siteConfig.officeHours}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Admission Inquiry Form (Glassmorphism + Luminous Border Glow) */}
            <div className="lg:col-span-7 glow-card-frame rounded-3xl p-[1.5px] bg-gradient-to-br from-blue-500/40 via-sky-400/35 to-amber-400/40 shadow-sm">
              <div className="rounded-[22px] bg-white/92 backdrop-blur-md p-6 sm:p-8">
                <h3 className="font-display text-xl font-bold text-slate-900">
                  Submit an Admission Inquiry
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  Ask about batch timings, seat availability, or next intake placement.
                </p>

                {contactDone && (
                  <div className="mt-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs sm:text-sm font-medium text-emerald-900 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    Your inquiry has been submitted! {siteConfig.ownerName} will reach out via WhatsApp or phone shortly.
                  </div>
                )}

                <form onSubmit={handleContactInquirySubmit} className="mt-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Student Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Enter full name"
                        className="w-full rounded-xl border border-slate-300 bg-white/90 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Mobile / WhatsApp No. *
                      </label>
                      <input
                        type="tel"
                        required
                        value={contactMobile}
                        onChange={(e) => setContactMobile(e.target.value)}
                        placeholder="01XXXXXXXXX"
                        className="w-full rounded-xl border border-slate-300 bg-white/90 px-3.5 py-2.5 text-sm font-mono-tabular focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Program Track
                      </label>
                      <select
                        value={contactTrack}
                        onChange={(e) => {
                          const tr = e.target.value as TrackType;
                          setContactTrack(tr);
                          const b = activeBatches.find((item) => item.track === tr);
                          if (b) setContactBatch(b.name);
                        }}
                        className="w-full rounded-xl border border-slate-300 bg-white/90 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
                      >
                        <option value="SSC">SSC</option>
                        <option value="HSC">HSC</option>
                        <option value="SPOKEN">Spoken &amp; Pronunciation</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Preferred Batch
                      </label>
                      <select
                        value={contactBatch}
                        onChange={(e) => setContactBatch(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-white/90 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
                      >
                        {activeBatches
                          .filter((b) => b.track === contactTrack)
                          .map((b) => (
                            <option key={b.id} value={b.name}>
                              {b.name} — {b.classLabel}
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Message / Question
                    </label>
                    <textarea
                      rows={3}
                      value={contactMsg}
                      onChange={(e) => setContactMsg(e.target.value)}
                      placeholder="Share school/college name or preferred timing..."
                      className="w-full rounded-xl border border-slate-300 bg-white/90 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <button
                      type="submit"
                      style={{
                        background: `linear-gradient(135deg, ${siteConfig.primaryColor}, ${siteConfig.secondaryColor})`,
                      }}
                      className="btn-press btn-sheen inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-white text-sm font-bold shadow-xs hover:shadow-md"
                    >
                      <Send className="w-4 h-4" />
                      Send Inquiry
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenAdmissionForm()}
                      className="text-xs font-bold text-blue-700 hover:underline"
                    >
                      Already admitted? Fill out the Admission Form →
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. FOOTER WITH MANDATORY ANIMATED DEVELOPER DETAILS CREDIT BOX */}
      <footer className="bg-slate-900 text-slate-200 pt-10 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-8 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <img
                src={siteConfig.logoUrl || '/assets/aistudio/image_695a812f.png'}
                alt={siteConfig.centreName}
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-full bg-white object-cover border border-slate-700"
              />
              <div>
                <p className="font-display font-bold text-lg text-white">
                  {siteConfig.centreName}
                </p>
                <p className="text-xs text-slate-400">
                  {fullAddress} · Official WhatsApp: {siteConfig.officialWhatsapp}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-300">
              <button
                type="button"
                onClick={() => onOpenAdmissionForm()}
                className="hover:text-white transition-colors"
              >
                Admission Form
              </button>
              <button
                type="button"
                onClick={onOpenNotices}
                className="hover:text-white transition-colors"
              >
                Notices
              </button>
              <button
                type="button"
                onClick={onOpenAchievements}
                className="hover:text-white transition-colors"
              >
                Achievements
              </button>
              <a
                href={officialWaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-emerald-400 transition-colors"
              >
                WhatsApp Support
              </a>
            </div>
          </div>

          {/* Mandatory Animated Developer Details Credit Box */}
          <div className="mt-8 dev-credit-border rounded-2xl p-[2px] shadow-lg transition-transform duration-200 hover:-translate-y-0.5">
            <div className="rounded-[14px] bg-slate-950/95 px-6 py-5 sm:px-8 sm:py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="flex items-start sm:items-center gap-4">
                <div className="animate-gentle-float w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 via-sky-500 to-amber-500 text-white flex items-center justify-center shrink-0 shadow-md">
                  <Code2 className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                    Developer Details
                  </p>
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mt-0.5">
                    <h3 className="font-display text-lg sm:text-xl font-extrabold text-white tracking-tight">
                      Developed By: SHRABON AHMED JOY
                    </h3>
                    <span className="text-xs font-semibold text-amber-400">
                      · Software Developer
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs sm:text-sm text-slate-300">
                    For any kind of Website, Application, Software Development &amp; IT Solutions, Feel Free to Contact.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <a
                  href="https://wa.me/8801354847371"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-press inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 text-white text-xs font-bold transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>WhatsApp:</span>
                  <span className="font-mono-tabular">01354847371</span>
                  <ExternalLink className="w-3 h-3 opacity-80" />
                </a>
                <a
                  href="mailto:shrabonahmedjoy@gmail.com"
                  className="btn-press inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600/90 hover:bg-blue-500 text-white text-xs font-bold transition-colors"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>shrabonahmedjoy@gmail.com</span>
                </a>
              </div>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-slate-500">
            © {new Date().getFullYear()} {siteConfig.centreName}. All rights reserved.
          </p>
        </div>
      </footer>

      {/* Quick Batch Inquiry Modal */}
      {inquiryModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Batch Inquiry — {inqBatch}
                </h3>
                <p className="text-xs text-slate-500">
                  {inqTrack === 'SPOKEN' ? 'Spoken & Pronunciation' : `${inqTrack} Program`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInquiryModalOpen(false)}
                className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {inqSubmitted ? (
              <div className="py-6 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <p className="text-sm font-bold text-slate-900">
                  Inquiry Recorded for {inqBatch}
                </p>
                <p className="text-xs text-slate-600">
                  We will contact you shortly. If you have completed admission, please submit the 14-field Admission Form.
                </p>
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setInquiryModalOpen(false);
                      onOpenAdmissionForm(inqBatch);
                    }}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-blue-700 text-white text-xs font-bold"
                  >
                    Open Admission Form
                  </button>
                  <button
                    type="button"
                    onClick={() => setInquiryModalOpen(false)}
                    className="py-2.5 px-4 rounded-xl border border-slate-200 text-xs font-bold text-slate-700"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleModalInquirySubmit} className="mt-4 space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Student Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={inqName}
                    onChange={(e) => setInqName(e.target.value)}
                    placeholder="Full name"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mobile / WhatsApp No. *
                  </label>
                  <input
                    type="tel"
                    required
                    value={inqMobile}
                    onChange={(e) => setInqMobile(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono-tabular focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Note (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={inqMessage}
                    onChange={(e) => setInqMessage(e.target.value)}
                    placeholder="Any question about batch timing or fees..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="btn-press w-full py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold flex items-center justify-center gap-2"
                >
                  <Users className="w-4 h-4" />
                  Submit Inquiry
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Interactive Animated Three-Track Selector / Spoken Preview Modal */}
      {trackModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setTrackModalOpen(null)}
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`animate-modal-pop selector-modal-shell relative bg-gradient-to-br from-white via-slate-50/95 to-indigo-50/60 border border-white/90 ring-1 ring-indigo-200/50 rounded-3xl w-full overflow-hidden ${
              trackModalOpen === 'SPOKEN' ? 'max-w-3xl' : 'max-w-2xl'
            }`}
          >
            {/* Subtle Animated Top Gradient Accent Bar */}
            <div
              className={`h-2.5 ${
                trackModalOpen === 'SSC'
                  ? 'selector-modal-bar-ssc'
                  : trackModalOpen === 'HSC'
                    ? 'selector-modal-bar-hsc'
                    : 'selector-modal-bar-spoken'
              }`}
            />

            <div className="p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-indigo-100/80">
                <div>
                  {trackModalOpen === 'SPOKEN' ? (
                    <>
                      <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
                        Fluency &amp; Phonetics Program · All Learners
                      </p>
                      <h3 className="font-display text-2xl sm:text-3xl font-extrabold bg-gradient-to-r from-amber-700 via-orange-600 to-pink-600 bg-clip-text text-transparent mt-1">
                        Spoken &amp; Pronunciation
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1">
                        Structured speaking, IPA phonetics, pronunciation drills, and real-world conversation confidence.
                      </p>
                    </>
                  ) : (
                    <h3 className="font-display text-2xl sm:text-3xl font-extrabold bg-gradient-to-r from-slate-900 via-indigo-900 to-blue-800 bg-clip-text text-transparent">
                      {trackModalOpen === 'SSC'
                        ? 'Which SSC batch do you belong to?'
                        : 'Which HSC batch do you belong to?'}
                    </h3>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setTrackModalOpen(null)}
                  aria-label="Close selector"
                  className="w-9 h-9 rounded-xl bg-white/90 border border-slate-200/90 flex items-center justify-center text-slate-600 hover:bg-slate-900 hover:text-white hover:border-slate-900 transition-all shadow-2xs shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {trackModalOpen === 'SPOKEN' ? (
                (() => {
                  const spokenBatch =
                    activeBatches.find((b) => b.track === 'SPOKEN') ||
                    batches.find((b) => b.track === 'SPOKEN');
                  if (!spokenBatch) {
                    return (
                      <div className="py-8 text-center text-sm text-slate-500">
                        No Spoken &amp; Pronunciation batch is currently configured.
                      </div>
                    );
                  }
                  const available = Math.max(0, spokenBatch.seatCapacity - spokenBatch.enrolledCount);
                  return (
                    <div className="mt-6 space-y-5">
                      <div className="rounded-2xl bg-gradient-to-br from-amber-50/90 via-white to-rose-50/65 border border-amber-200/80 p-5 sm:p-6 shadow-inner shadow-amber-900/5">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div
                            style={{ animationDelay: '0ms' }}
                            className="animate-batch-stagger batch-card-border batch-card-border-amber rounded-2xl p-[1.5px] shadow-sm"
                          >
                            <div className="batch-card-shimmer h-full rounded-[14.5px] bg-gradient-to-br from-white via-amber-50/80 to-orange-50/60 p-4">
                              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                                Course Duration
                              </p>
                              <p className="font-display text-lg font-extrabold text-slate-900 mt-1">
                                {spokenBatch.courseDuration || '3-Month Course'}
                              </p>
                            </div>
                          </div>
                          <div
                            style={{ animationDelay: '80ms' }}
                            className="animate-batch-stagger batch-card-border batch-card-border-emerald rounded-2xl p-[1.5px] shadow-sm"
                          >
                            <div className="batch-card-shimmer h-full rounded-[14.5px] bg-gradient-to-br from-white via-emerald-50/80 to-sky-50/60 p-4">
                              <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                                Weekly Schedule
                              </p>
                              <p className="font-display text-lg font-extrabold text-slate-900 mt-1">
                                {spokenBatch.sessionsPerWeek || '3 Days/Week'}
                              </p>
                              <p className="text-xs text-slate-600 mt-0.5 font-mono-tabular">
                                {spokenBatch.scheduleDays} · {spokenBatch.scheduleTime}
                              </p>
                            </div>
                          </div>
                          <div
                            style={{ animationDelay: '160ms' }}
                            className="animate-batch-stagger batch-card-border batch-card-border-violet rounded-2xl p-[1.5px] shadow-sm"
                          >
                            <div className="batch-card-shimmer h-full rounded-[14.5px] bg-gradient-to-br from-white via-violet-50/80 to-amber-50/60 p-4">
                              <p className="text-[11px] font-bold uppercase tracking-wider text-violet-700">
                                Full Course Fee
                              </p>
                              <p className="font-display text-lg font-extrabold text-indigo-950 font-mono-tabular mt-1">
                                BDT {(spokenBatch.fullCourseFee ?? 6000).toLocaleString()}
                              </p>
                              <p className="text-xs text-slate-600 mt-0.5">
                                Complete 3-month tuition
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 pt-4 border-t border-amber-200/60 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-700">
                          <p className="max-w-xl leading-relaxed">
                            <strong className="text-slate-900">Focus: </strong>
                            {spokenBatch.syllabusFocus}
                          </p>
                          <div className="flex items-center gap-2 font-mono-tabular font-semibold text-slate-800 shrink-0">
                            {renderStatusLabel(spokenBatch.status)}
                            <span aria-hidden="true">·</span>
                            <span>{available} seats open</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <a
                            href={`${officialWaHref}?text=${encodeURIComponent(
                              `Hello! I would like details about Spoken & Pronunciation (3-Month Course, BDT 6,000) at ${siteConfig.centreName}.`,
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-press inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
                          >
                            <MessageCircle className="w-4 h-4" />
                            Official WhatsApp
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              setTrackModalOpen(null);
                              onOpenAdmissionForm(`${spokenBatch.name} (${spokenBatch.classLabel})`);
                            }}
                            className="btn-press inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold cursor-pointer"
                          >
                            <FileText className="w-4 h-4 text-blue-700" />
                            Admission Form
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setTrackModalOpen(null);
                            onOpenBatchDetail(spokenBatch.id);
                          }}
                          style={{
                            background: `linear-gradient(135deg, ${siteConfig.primaryColor}, ${siteConfig.secondaryColor})`,
                          }}
                          className="group btn-press btn-sheen inline-flex items-center gap-2 px-6 py-3 rounded-xl text-white text-sm font-bold shadow-md shadow-blue-600/30 hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer"
                        >
                          <span>Learn Details</span>
                          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                        </button>
                      </div>
                    </div>
                  );
                })()
              ) : (
                (() => {
                  const modalBatches = activeBatches.filter(
                    (b) =>
                      b.track === trackModalOpen &&
                      b.id !== 'hsc-29' &&
                      b.name.trim().toUpperCase() !== 'HSC 29',
                  );
                  const batchPalettes = [
                    {
                      borderClass: 'batch-card-border-blue',
                      surfaceClass:
                        'from-blue-50/95 via-indigo-50/80 to-cyan-50/90 group-hover:from-blue-700 group-hover:via-indigo-600 group-hover:to-cyan-600',
                      titleClass: 'text-slate-900 group-hover:text-white',
                      arrowClass:
                        'bg-gradient-to-br from-blue-600 via-indigo-600 to-cyan-500 text-white shadow-md shadow-indigo-500/35 group-hover:from-white/30 group-hover:to-white/15 group-hover:shadow-cyan-300/60',
                      shadowClass:
                        'shadow-[0_14px_30px_-10px_rgba(29,78,216,0.42)] hover:shadow-[0_22px_42px_-8px_rgba(6,182,212,0.52)]',
                    },
                    {
                      borderClass: 'batch-card-border-emerald',
                      surfaceClass:
                        'from-emerald-50/95 via-teal-50/80 to-sky-50/90 group-hover:from-emerald-600 group-hover:via-teal-600 group-hover:to-sky-600',
                      titleClass: 'text-slate-900 group-hover:text-white',
                      arrowClass:
                        'bg-gradient-to-br from-emerald-600 via-teal-500 to-sky-500 text-white shadow-md shadow-teal-500/35 group-hover:from-white/30 group-hover:to-white/15 group-hover:shadow-emerald-300/60',
                      shadowClass:
                        'shadow-[0_14px_30px_-10px_rgba(5,150,105,0.4)] hover:shadow-[0_22px_42px_-8px_rgba(14,165,233,0.52)]',
                    },
                    {
                      borderClass: 'batch-card-border-violet',
                      surfaceClass:
                        'from-violet-50/95 via-fuchsia-50/75 to-amber-50/90 group-hover:from-violet-700 group-hover:via-fuchsia-600 group-hover:to-amber-500',
                      titleClass: 'text-slate-900 group-hover:text-white',
                      arrowClass:
                        'bg-gradient-to-br from-violet-600 via-fuchsia-500 to-amber-500 text-white shadow-md shadow-fuchsia-500/35 group-hover:from-white/30 group-hover:to-white/15 group-hover:shadow-amber-300/60',
                      shadowClass:
                        'shadow-[0_14px_30px_-10px_rgba(124,58,237,0.42)] hover:shadow-[0_22px_42px_-8px_rgba(245,158,11,0.52)]',
                    },
                  ];

                  return (
                    <div
                      className={`mt-6 grid grid-cols-1 gap-4 ${
                        modalBatches.length >= 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
                      }`}
                    >
                      {modalBatches.map((batch, idx) => {
                        const palette = batchPalettes[idx % batchPalettes.length];
                        return (
                          <button
                            key={batch.id}
                            type="button"
                            onClick={() => {
                              setTrackModalOpen(null);
                              onOpenBatchDetail(batch.id);
                            }}
                            style={{ animationDelay: `${idx * 85}ms` }}
                            className={`animate-batch-stagger group relative batch-card-border ${palette.borderClass} ${palette.shadowClass} rounded-2xl p-[2px] transition-all duration-300 hover:-translate-y-1.5 active:scale-[0.98] cursor-pointer`}
                          >
                            <div
                              className={`batch-card-shimmer relative flex items-center justify-between gap-3 rounded-[14px] bg-gradient-to-br ${palette.surfaceClass} px-5 py-6 transition-all duration-300`}
                            >
                              <span
                                className={`relative z-10 font-display text-2xl font-extrabold tracking-tight transition-colors duration-200 ${palette.titleClass}`}
                              >
                                {batch.name}
                              </span>
                              <span
                                className={`relative z-10 w-10 h-10 rounded-xl flex items-center justify-center ring-1 ring-white/50 transition-all duration-200 group-hover:translate-x-1 group-hover:scale-105 ${palette.arrowClass}`}
                              >
                                <ArrowRight className="w-4 h-4" />
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })()
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
