import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  GraduationCap,
  MapPin,
  MessageCircle,
  Mic,
  Send,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAppStore } from '../services/store';
import { Batch } from '../types';

interface BatchDetailPageProps {
  batchId: string;
  onSelectBatch: (batchId: string) => void;
  onBack: () => void;
  onOpenAdmissionForm: (preselectedClass?: string) => void;
}

export const BatchDetailPage: React.FC<BatchDetailPageProps> = ({
  batchId,
  onSelectBatch,
  onBack,
  onOpenAdmissionForm,
}) => {
  const { siteConfig, batches, submitInquiry } = useAppStore();

  const activeBatches = useMemo(() => batches.filter((b) => b.active), [batches]);
  const batch: Batch | undefined = useMemo(
    () => activeBatches.find((b) => b.id === batchId) || activeBatches[0],
    [activeBatches, batchId],
  );

  const siblingBatches = useMemo(() => {
    if (!batch) return [];
    return activeBatches.filter((b) => b.track === batch.track);
  }, [activeBatches, batch]);

  const [studentName, setStudentName] = useState('');
  const [mobile, setMobile] = useState('');
  const [institution, setInstitution] = useState('');
  const [note, setNote] = useState('');
  const [bookingDone, setBookingDone] = useState(false);

  if (!batch) {
    return (
      <main className="min-h-screen bg-slate-50 py-14 px-4">
        <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <p className="text-base font-bold text-slate-900">Batch details unavailable</p>
          <button
            type="button"
            onClick={onBack}
            className="mt-4 px-5 py-2.5 rounded-xl bg-blue-700 text-white text-xs font-bold"
          >
            Back to Batches
          </button>
        </div>
      </main>
    );
  }

  const isSpoken = batch.track === 'SPOKEN';
  const availableSeats = Math.max(0, batch.seatCapacity - batch.enrolledCount);
  const officialWaHref = `https://wa.me/88${siteConfig.officialWhatsapp.replace(/\D/g, '').replace(/^88/, '')}`;
  const fullAddress = `${siteConfig.addressBuilding} (${siteConfig.addressFloor}), ${siteConfig.addressArea}`;
  const spokenCourseFee = batch.fullCourseFee ?? 6000;

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || !mobile.trim()) return;
    await submitInquiry({
      studentName: studentName.trim(),
      mobile: mobile.trim(),
      track: batch.track,
      preferredBatch: batch.name,
      message: [
        institution.trim() ? `Institution: ${institution.trim()}` : '',
        note.trim() || `Seat booking request from ${batch.name} detail page`,
      ]
        .filter(Boolean)
        .join(' · '),
    });
    setBookingDone(true);
    setStudentName('');
    setMobile('');
    setInstitution('');
    setNote('');
  };

  return (
    <main className="relative overflow-hidden min-h-screen bg-gradient-to-b from-blue-50/60 via-slate-50 to-white py-8 px-4 sm:px-6">
      {/* Subtle Ambient Animated Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-sky-200/35 blur-3xl animate-orb-float"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 -left-24 w-80 h-80 rounded-full bg-amber-200/25 blur-3xl animate-orb-drift"
      />

      <div className="relative max-w-6xl mx-auto space-y-6">
        {/* Top Navigation Bar & Track Sibling Switcher */}
        <div className="bg-white/90 backdrop-blur-md border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="btn-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              All Tracks
            </button>
            <div>
              <p className="text-xs font-bold text-blue-700">
                {siteConfig.centreName} ·{' '}
                {isSpoken ? 'Spoken & Pronunciation Course' : `${batch.track} Batch Details`}
              </p>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                {batch.name}
              </h1>
            </div>
          </div>

          {siblingBatches.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5 bg-slate-100/80 p-1.5 rounded-xl border border-slate-200">
              {siblingBatches.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setBookingDone(false);
                    onSelectBatch(item.id);
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                    item.id === batch.id
                      ? 'bg-blue-700 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  {item.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Main Split Layout: Full Course/Batch Info + Seat Booking Flow */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 Columns: Course Details, Schedule, Curriculum, Admission Steps */}
          <div className="lg:col-span-7 space-y-6">
            {/* Hero Detail Card */}
            <section className="animate-board-enter bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
              <div
                className={`h-1.5 ${
                  isSpoken
                    ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-yellow-400'
                    : batch.track === 'HSC'
                      ? 'bg-gradient-to-r from-sky-600 via-cyan-500 to-blue-600'
                      : 'bg-gradient-to-r from-blue-700 via-blue-500 to-sky-400'
                }`}
              />
              <div className="p-6 sm:p-8 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-12 h-12 rounded-xl text-white flex items-center justify-center shrink-0 ${
                        isSpoken
                          ? 'bg-amber-500'
                          : batch.track === 'HSC'
                            ? 'bg-sky-600'
                            : 'bg-blue-700'
                      }`}
                    >
                      {isSpoken ? (
                        <Mic className="w-6 h-6" />
                      ) : batch.track === 'HSC' ? (
                        <Award className="w-6 h-6" />
                      ) : (
                        <BookOpen className="w-6 h-6" />
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-500">{batch.classLabel}</p>
                      <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                        {batch.name}
                      </h2>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-extrabold ${
                      batch.status === 'OPEN'
                        ? 'text-emerald-700'
                        : batch.status === 'WAITLIST'
                          ? 'text-amber-700'
                          : 'text-blue-700'
                    }`}
                  >
                    {batch.status === 'OPEN' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : batch.status === 'WAITLIST' ? (
                      <Clock className="w-4 h-4 text-amber-600" />
                    ) : (
                      <Calendar className="w-4 h-4 text-blue-600" />
                    )}
                    {batch.status}
                  </span>
                </div>

                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {batch.fullDescription || batch.syllabusFocus}
                </p>

                {/* Key Metrics Grid (Tailored for Spoken 3-Month / 3 Days/Week / BDT 6,000 vs SSC/HSC Monthly) */}
                {isSpoken ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2">
                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                      <p className="text-xs font-semibold text-amber-800">Course Duration</p>
                      <p className="font-display text-lg font-extrabold text-slate-900 mt-1">
                        {batch.courseDuration || '3-Month Course'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4">
                      <p className="text-xs font-semibold text-sky-800">Weekly Schedule</p>
                      <p className="font-display text-lg font-extrabold text-slate-900 mt-1">
                        {batch.sessionsPerWeek || '3 Days/Week'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4">
                      <p className="text-xs font-semibold text-blue-800">Full Course Fee</p>
                      <p className="font-display text-lg font-extrabold text-blue-900 font-mono-tabular mt-1">
                        BDT {spokenCourseFee.toLocaleString()}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2">
                    <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4">
                      <p className="text-xs font-semibold text-blue-800">Monthly Tuition Fee</p>
                      <p className="font-display text-xl font-extrabold text-blue-900 font-mono-tabular mt-1">
                        BDT {batch.monthlyFee.toLocaleString()}
                        <span className="text-xs font-medium text-slate-500"> / mo</span>
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
                      <p className="text-xs font-semibold text-slate-600">Admission Fee</p>
                      <p className="font-display text-xl font-extrabold text-slate-900 font-mono-tabular mt-1">
                        BDT {batch.admissionFee.toLocaleString()}
                      </p>
                    </div>
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                      <p className="text-xs font-semibold text-emerald-800">Seat Availability</p>
                      <p className="font-display text-xl font-extrabold text-emerald-900 font-mono-tabular mt-1">
                        {availableSeats} open
                      </p>
                    </div>
                  </div>
                )}

                {/* Timing & Seat Policy */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Class Days &amp; Timings</p>
                    <p className="text-sm font-bold text-slate-900 mt-1">{batch.scheduleDays}</p>
                    <p className="text-xs font-mono-tabular text-slate-600 mt-0.5">
                      {batch.scheduleTime}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Enrolled &amp; Seats</p>
                    <p className="text-sm font-bold text-slate-900 font-mono-tabular mt-1">
                      {batch.enrolledCount} enrolled · {batch.seatCapacity} batch capacity
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">{siteConfig.seatPolicyNote}</p>
                  </div>
                </div>
              </div>
            </section>

            {/* Syllabus & Curriculum Highlights */}
            <section className="bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5">
                <GraduationCap className="w-5 h-5 text-blue-700" />
                <h3 className="font-display text-xl font-extrabold text-slate-900">
                  Syllabus Focus &amp; Learning Outcomes
                </h3>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">{batch.syllabusFocus}</p>

              {batch.curriculumHighlights && batch.curriculumHighlights.length > 0 && (
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {batch.curriculumHighlights.map((point, idx) => (
                    <li
                      key={idx}
                      className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs sm:text-sm text-slate-700 flex items-start gap-2.5"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Admission Steps */}
            <section className="bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-amber-600" />
                <h3 className="font-display text-xl font-extrabold text-slate-900">
                  Step-by-Step Admission Process
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/60">
                  <p className="text-xs font-extrabold text-blue-700">01. Reserve Seat</p>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    Submit the quick seat-booking form on this page or message our Official WhatsApp ({siteConfig.officialWhatsapp}).
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/60">
                  <p className="text-xs font-extrabold text-sky-700">02. Confirm at Campus</p>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    Visit {siteConfig.addressBuilding} ({siteConfig.addressFloor}) with {siteConfig.ownerName} to confirm timing &amp; seat placement.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/60">
                  <p className="text-xs font-extrabold text-amber-700">03. Admission Form</p>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    Fill out the official 14-field Admission Form after admission for your student ID &amp; printed A4 record.
                  </p>
                </div>
              </div>
            </section>
          </div>

          {/* Right 5 Columns: Seat Booking & Direct Enrollment Flow */}
          <aside className="lg:col-span-5 space-y-5 lg:sticky lg:top-20">
            <div className="rounded-2xl p-[1.5px] bg-gradient-to-br from-blue-600 via-sky-400 to-amber-400 shadow-sm">
              <div className="rounded-[14px] bg-white p-6 space-y-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                    Seat Booking &amp; Enrollment
                  </p>
                  <h3 className="font-display text-xl font-extrabold text-slate-900 mt-1">
                    Book Your Seat in {batch.name}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Reserve your slot now or proceed directly to the official 14-field Admission Form.
                  </p>
                </div>

                {bookingDone ? (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-5 text-center space-y-3">
                    <CheckCircle2 className="w-9 h-9 text-emerald-600 mx-auto" />
                    <p className="text-sm font-bold text-emerald-950">
                      Seat Booking Request Submitted for {batch.name}!
                    </p>
                    <p className="text-xs text-emerald-800">
                      {siteConfig.ownerName} will confirm your seat availability shortly via WhatsApp or phone.
                    </p>
                    <div className="flex flex-col gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => onOpenAdmissionForm(`${batch.name} (${batch.classLabel})`)}
                        className="btn-press w-full py-2.5 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold"
                      >
                        Fill Out the Admission Form After Admission
                      </button>
                      <button
                        type="button"
                        onClick={() => setBookingDone(false)}
                        className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                      >
                        Submit another request
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleBookingSubmit} className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Student Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={studentName}
                        onChange={(e) => setStudentName(e.target.value)}
                        placeholder="Enter student name"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Mobile / WhatsApp Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        placeholder="01XXXXXXXXX"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono-tabular focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        School / College (Optional)
                      </label>
                      <input
                        type="text"
                        value={institution}
                        onChange={(e) => setInstitution(e.target.value)}
                        placeholder="Your current institution"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Preferred Timing / Note
                      </label>
                      <textarea
                        rows={2}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Any preferred schedule or question..."
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      style={{
                        background: `linear-gradient(135deg, ${siteConfig.primaryColor}, ${siteConfig.secondaryColor})`,
                      }}
                      className="btn-press w-full py-3 px-4 rounded-xl text-white text-sm font-bold shadow-sm hover:shadow-md flex items-center justify-center gap-2"
                    >
                      <Send className="w-4 h-4" />
                      Confirm Seat Booking Request
                    </button>
                  </form>
                )}

                <div className="pt-4 border-t border-slate-100 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenAdmissionForm(`${batch.name} (${batch.classLabel})`)}
                    className="btn-press w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-blue-800 text-white text-xs font-bold flex items-center justify-center gap-2"
                  >
                    <FileText className="w-4 h-4" />
                    {siteConfig.primaryCtaLabel}
                  </button>

                  <a
                    href={`${officialWaHref}?text=${encodeURIComponent(
                      `Hello! I would like to book a seat and learn more about ${batch.name} (${batch.classLabel}) at ${siteConfig.centreName}.`,
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-press w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Official WhatsApp ({siteConfig.officialWhatsapp})
                  </a>
                </div>
              </div>
            </div>

            {/* Campus & Mentor Box */}
            <div className="bg-white/90 backdrop-blur-md border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
              <div className="flex items-center gap-3">
                <Users className="w-5 h-5 text-blue-700 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-slate-500">Course Mentor</p>
                  <p className="text-sm font-bold text-slate-900">
                    {siteConfig.ownerName} · {siteConfig.ownerQualification}
                  </p>
                </div>
              </div>
              <a
                href={siteConfig.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3 pt-3 border-t border-slate-100 text-xs text-slate-600 hover:text-blue-700 transition-colors"
              >
                <MapPin className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <span>{fullAddress} (Open in Google Maps)</span>
              </a>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
};
