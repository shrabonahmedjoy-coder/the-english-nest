import React, { useMemo, useState } from 'react';
import { ArrowLeft, Bell, Pin, Search, Trophy } from 'lucide-react';
import { useAppStore } from '../services/store';
import { TrackType } from '../types';

interface NoticesPageProps {
  onBack: () => void;
  onOpenAchievements: () => void;
}

export const NoticesPage: React.FC<NoticesPageProps> = ({
  onBack,
  onOpenAchievements,
}) => {
  const { siteConfig, notices } = useAppStore();
  const [trackFilter, setTrackFilter] = useState<'ALL' | TrackType>('ALL');
  const [searchText, setSearchText] = useState('');

  const publishedNotices = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return notices
      .filter((n) => n.published)
      .filter(
        (n) =>
          trackFilter === 'ALL' ||
          n.targetTrack === 'ALL' ||
          n.targetTrack === trackFilter,
      )
      .filter(
        (n) =>
          !q ||
          n.title.toLowerCase().includes(q) ||
          n.body.toLowerCase().includes(q),
      )
      .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [notices, trackFilter, searchText]);

  return (
    <main className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={onBack}
              className="btn-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Home
            </button>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                {siteConfig.centreName} · Official Announcements
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                Notice Board
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenAchievements}
            className="btn-press inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 hover:bg-amber-100 text-amber-900 text-xs font-bold whitespace-nowrap shrink-0"
          >
            <Trophy className="w-4 h-4 text-amber-600" />
            View Achievement Board
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['ALL', 'SSC', 'HSC', 'SPOKEN'] as const).map((tr) => (
              <button
                key={tr}
                type="button"
                onClick={() => setTrackFilter(tr)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap shrink-0 ${
                  trackFilter === tr
                    ? 'bg-blue-700 border-blue-700 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {tr === 'ALL'
                  ? 'All Notices'
                  : tr === 'SPOKEN'
                    ? 'Spoken & Pronunciation'
                    : `${tr} Track`}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search notices..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        {/* Notice Cards */}
        {publishedNotices.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
            <Bell className="w-9 h-9 text-slate-300 mx-auto mb-3" />
            <p className="text-base font-bold text-slate-800">No published notices found</p>
            <p className="text-xs text-slate-500 mt-1">
              Check another track filter or revisit later for upcoming schedules.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {publishedNotices.map((n) => (
              <article
                key={n.id}
                className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs hover:border-blue-300 transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-blue-700">
                      {n.targetTrack === 'ALL'
                        ? 'All Batches'
                        : n.targetTrack === 'SPOKEN'
                          ? 'Spoken & Pronunciation'
                          : `${n.targetTrack} Track`}
                    </span>
                    {n.pinned && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-amber-700 font-bold">
                          <Pin className="w-3.5 h-3.5" /> Pinned Notice
                        </span>
                      </>
                    )}
                  </div>
                  <span className="font-mono-tabular">{n.date}</span>
                </div>
                <h2 className="mt-2 font-display text-lg sm:text-xl font-bold text-slate-900">
                  {n.title}
                </h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {n.body}
                </p>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
};
