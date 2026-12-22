import React, { useMemo, useState } from 'react';
import { ArrowLeft, Award, Bell, Camera, Medal, Trophy } from 'lucide-react';
import { useAppStore } from '../services/store';
import { AchievementRank } from '../types';

interface AchievementsPageProps {
  onBack: () => void;
  onOpenNotices: () => void;
}

const RANK_ORDER: Record<AchievementRank, number> = {
  '1st': 1,
  '2nd': 2,
  '3rd': 3,
};

export const AchievementsPage: React.FC<AchievementsPageProps> = ({
  onBack,
  onOpenNotices,
}) => {
  const { siteConfig, achievements } = useAppStore();
  const [rankFilter, setRankFilter] = useState<'ALL' | AchievementRank>('ALL');

  const publishedAchievements = useMemo(() => {
    return achievements
      .filter((a) => a.published)
      .filter((a) => rankFilter === 'ALL' || a.rank === rankFilter)
      .sort(
        (a, b) =>
          (RANK_ORDER[a.rank] || 9) - (RANK_ORDER[b.rank] || 9) ||
          b.year.localeCompare(a.year),
      );
  }, [achievements, rankFilter]);

  const renderRankBadge = (rank: AchievementRank) => {
    if (rank === '1st') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800">
          <Trophy className="w-4 h-4 text-amber-500" />
          1st Place
        </span>
      );
    }
    if (rank === '2nd') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-blue-800">
          <Medal className="w-4 h-4 text-blue-600" />
          2nd Place
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-sky-800">
        <Award className="w-4 h-4 text-sky-600" />
        3rd Place
      </span>
    );
  };

  return (
    <main className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-6">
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
              <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
                {siteConfig.centreName} · Merit &amp; Prize Honours
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                Achievement Board
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenNotices}
            className="btn-press inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-900 text-xs font-bold whitespace-nowrap shrink-0"
          >
            <Bell className="w-4 h-4 text-blue-700" />
            View Notice Board
          </button>
        </div>

        {/* Rank Filter Controls */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(['ALL', '1st', '2nd', '3rd'] as const).map((rank) => (
              <button
                key={rank}
                type="button"
                onClick={() => setRankFilter(rank)}
                className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap shrink-0 ${
                  rankFilter === rank
                    ? 'bg-amber-500 border-amber-500 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {rank === 'ALL' ? 'All Achievers' : `${rank} Rank`}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-500 font-medium">
            Showing 1st, 2nd, and 3rd merit awardees and gift-handover moments
          </p>
        </div>

        {publishedAchievements.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
            <Trophy className="w-10 h-10 text-amber-300 mx-auto mb-3" />
            <p className="text-base font-bold text-slate-800">No achievers listed for this rank filter yet</p>
            <p className="text-xs text-slate-500 mt-1">
              Add 1st, 2nd, and 3rd achievers from Owner Dashboard → Student Achievements.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {publishedAchievements.map((item) => (
              <article
                key={item.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col"
              >
                <div
                  className={`h-1.5 ${
                    item.rank === '1st'
                      ? 'bg-gradient-to-r from-amber-400 to-yellow-500'
                      : item.rank === '2nd'
                        ? 'bg-gradient-to-r from-blue-600 to-sky-500'
                        : 'bg-gradient-to-r from-sky-500 to-cyan-400'
                  }`}
                />

                {/* Gift Handover / Prize Photo Slot */}
                <div className="p-3 pb-0">
                  <div className="aspect-[16/10] rounded-xl overflow-hidden border border-slate-200 bg-gradient-to-br from-blue-50 via-white to-amber-50 flex items-center justify-center">
                    {item.giftPhotoDataUrl ? (
                      <img
                        src={item.giftPhotoDataUrl}
                        alt={`${item.studentName} gift handover`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-center p-4">
                        <div className="w-11 h-11 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto mb-2">
                          <Camera className="w-5 h-5" />
                        </div>
                        <p className="text-xs font-bold text-slate-700">
                          {item.rank} Place Awardee
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Prize &amp; Gift-Handover Photo Slot
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      {renderRankBadge(item.rank)}
                      <span className="text-xs font-mono-tabular text-slate-500">
                        {item.year}
                      </span>
                    </div>
                    <h2 className="font-display text-lg font-extrabold text-slate-900">
                      {item.studentName}
                    </h2>
                    <p className="text-xs font-semibold text-blue-700 mt-0.5">
                      {item.batchName}
                      {item.examTitle ? ` · ${item.examTitle}` : ''}
                    </p>
                    <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                      {item.achievement}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
};
