import { useState } from 'react';
import { Award, Crown, Medal, Trophy, UserCog } from 'lucide-react';
import { GRADES, formatGradeLabel } from '../constants.ts';
import type { Grade } from '../types.ts';
import type { LeaderboardEntry } from '../utils/communityStorage.ts';

interface LeaderboardPanelProps {
  entries: LeaderboardEntry[];
  currentPlayer?: {
    id?: string;
    fullName: string;
    grade?: Grade;
  } | null;
  onSwitchPlayer?: () => void;
}

const MEDAL_STYLES = [
  {
    rank: 1,
    medalEmoji: '🥇',
    label: 'Huy chương Vàng',
    cardClass:
      'bg-amber-50/90 border-amber-300 md:order-2 md:-translate-y-2',
    badgeClass: 'text-amber-800',
    scoreClass: 'text-amber-700',
  },
  {
    rank: 2,
    medalEmoji: '🥈',
    label: 'Huy chương Bạc',
    cardClass: 'bg-slate-100/90 border-slate-300 md:order-1',
    badgeClass: 'text-slate-700',
    scoreClass: 'text-slate-800',
  },
  {
    rank: 3,
    medalEmoji: '🥉',
    label: 'Huy chương Đồng',
    cardClass: 'bg-orange-50/90 border-orange-300 md:order-3',
    badgeClass: 'text-orange-800',
    scoreClass: 'text-orange-700',
  },
] as const;

export function LeaderboardPanel({
  entries,
  currentPlayer,
  onSwitchPlayer,
}: LeaderboardPanelProps) {
  const [gradeFilter, setGradeFilter] = useState<Grade | -1>(-1);

  const filtered =
    gradeFilter === -1
      ? entries
      : entries.filter((item) => item.grade === gradeFilter);

  const isCurrentUser = (entry: LeaderboardEntry): boolean => {
    if (!currentPlayer?.fullName) return false;
    const sameId =
      currentPlayer.id &&
      (entry.id === currentPlayer.id ||
        `quick-${entry.id}` === currentPlayer.id);
    const sameNameGrade =
      entry.fullName.trim().toLowerCase() ===
        currentPlayer.fullName.trim().toLowerCase() &&
      (currentPlayer.grade === undefined || entry.grade === currentPlayer.grade);
    return Boolean(sameId || sameNameGrade);
  };

  const currentRankIdx = filtered.findIndex(isCurrentUser);
  const currentEntry = currentRankIdx >= 0 ? filtered[currentRankIdx] : null;
  const topThree = filtered.slice(0, 3);
  const remaining = filtered.slice(3);

  return (
    <div className="space-y-8">
      {/* Header & Player Summary Strip */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-amber-700 inline-flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-500" aria-hidden="true" />
            <span>Tự động cộng điểm sau mỗi bài luyện tập</span>
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            🏆 Bảng xếp hạng Toán Tư Duy
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
            Chăm chỉ làm bài mỗi ngày để tích lũy điểm cao và ghi danh vào Top 3 ngôi sao xuất sắc nhất!
          </p>
        </div>

        {currentPlayer?.fullName && (
          <div className="flex flex-wrap items-center gap-4 px-5 py-4 rounded-xl bg-sky-50/80 border border-sky-200 shrink-0">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-sky-800">
                Người chơi hiện tại
              </p>
              <p className="font-display text-base font-bold text-slate-900">
                {currentPlayer.fullName} · {formatGradeLabel(currentPlayer.grade ?? 1)}
              </p>
              {currentEntry ? (
                <p className="text-xs text-sky-900 tabular-nums font-medium">
                  Hạng #{currentRankIdx + 1} · {currentEntry.totalScore} điểm ·{' '}
                  {currentEntry.completedCount} bài hoàn thành
                </p>
              ) : (
                <p className="text-xs text-slate-600">
                  Làm 1 bài tập để có điểm ngay trên bảng xếp hạng!
                </p>
              )}
            </div>
            {onSwitchPlayer && (
              <button
                type="button"
                onClick={onSwitchPlayer}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-sky-800 bg-white border border-sky-200 hover:bg-sky-100 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <UserCog className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Đổi người chơi</span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Grade Filter Controls */}
      <section className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-bold text-slate-700 mr-1">
          Xem xếp hạng theo:
        </span>
        <button
          type="button"
          onClick={() => setGradeFilter(-1)}
          className={`px-4 py-2 text-sm font-bold rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
            gradeFilter === -1
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          Tất cả khối lớp ({entries.length})
        </button>
        {GRADES.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGradeFilter(g)}
            className={`px-4 py-2 text-sm font-bold rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
              gradeFilter === g
                ? 'bg-sky-600 text-white border-sky-600'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-sky-50'
            }`}
          >
            {formatGradeLabel(g)}
          </button>
        ))}
      </section>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
          <Medal className="w-10 h-10 text-slate-400 mx-auto" />
          <p className="text-base font-bold text-slate-800">
            Chưa có học sinh nào ở {formatGradeLabel(gradeFilter as Grade)} trên bảng xếp hạng.
          </p>
          <p className="text-sm text-slate-600">
            Em hãy hoàn thành một bài tập để trở thành người dẫn đầu đầu tiên nhé!
          </p>
        </div>
      ) : (
        <>
          {/* Top 3 Podium Spotlight */}
          <section aria-label="Top 3 học sinh xuất sắc nhất">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-end pt-2">
              {topThree.map((entry, idx) => {
                const style = MEDAL_STYLES[idx];
                const mine = isCurrentUser(entry);

                return (
                  <div
                    key={entry.id}
                    className={`rounded-2xl border-2 p-6 text-center space-y-3 transition-transform ${
                      style.cardClass
                    } ${mine ? 'ring-2 ring-sky-500 ring-offset-2' : ''}`}
                  >
                    <div className="flex items-center justify-center gap-2">
                      {idx === 0 && (
                        <Crown
                          className="w-6 h-6 text-amber-500 fill-amber-400"
                          aria-hidden="true"
                        />
                      )}
                      <span className="text-3xl" aria-hidden="true">
                        {style.medalEmoji}
                      </span>
                    </div>

                    <div className="text-4xl leading-none" aria-hidden="true">
                      {entry.avatarEmoji}
                    </div>

                    <div className="space-y-1">
                      <p className={`text-xs font-bold uppercase tracking-wide ${style.badgeClass}`}>
                        Hạng {style.rank} · {style.label}
                      </p>
                      <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                        {entry.fullName}
                        {mine && (
                          <span className="ml-1.5 text-xs font-bold text-sky-700">
                            (Bạn)
                          </span>
                        )}
                      </h3>
                      <p className="text-sm font-medium text-slate-600">
                        {formatGradeLabel(entry.grade)}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-900/10 flex items-center justify-around">
                      <div>
                        <p className="text-xs text-slate-600">Tổng điểm</p>
                        <p
                          className={`font-display text-2xl font-extrabold tabular-nums ${style.scoreClass}`}
                        >
                          {entry.totalScore}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-600">Bài hoàn thành</p>
                        <p className="font-display text-xl font-bold text-slate-800 tabular-nums">
                          {entry.completedCount}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Remaining Ranked Table */}
          {remaining.length > 0 && (
            <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-slate-900 inline-flex items-center gap-2">
                  <Award className="w-5 h-5 text-sky-600" aria-hidden="true" />
                  <span>Danh sách xếp hạng tiếp theo</span>
                </h3>
                <span className="text-xs font-semibold text-slate-500 tabular-nums">
                  {remaining.length} học sinh
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase">
                      <th className="py-3.5 px-5">Thứ hạng</th>
                      <th className="py-3.5 px-5">Tên học sinh</th>
                      <th className="py-3.5 px-5">Khối/Lớp</th>
                      <th className="py-3.5 px-5 text-right">Tổng số điểm</th>
                      <th className="py-3.5 px-5 text-right">
                        Số bài đã hoàn thành
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm sm:text-base">
                    {remaining.map((entry, idx) => {
                      const rank = idx + 4;
                      const mine = isCurrentUser(entry);
                      return (
                        <tr
                          key={entry.id}
                          className={
                            mine
                              ? 'bg-sky-50/90 font-semibold text-slate-900'
                              : 'hover:bg-slate-50/80 text-slate-800'
                          }
                        >
                          <td className="py-4 px-5 font-display font-bold text-slate-700 tabular-nums">
                            #{rank}
                          </td>
                          <td className="py-4 px-5">
                            <div className="flex items-center gap-2.5">
                              <span className="text-xl" aria-hidden="true">
                                {entry.avatarEmoji}
                              </span>
                              <span className="font-bold text-slate-900">
                                {entry.fullName}
                              </span>
                              {mine && (
                                <span className="text-xs font-bold text-sky-700">
                                  · Bạn
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-4 px-5 text-slate-700 font-medium">
                            {formatGradeLabel(entry.grade)}
                          </td>
                          <td className="py-4 px-5 text-right font-display font-bold text-sky-700 tabular-nums">
                            {entry.totalScore} điểm
                          </td>
                          <td className="py-4 px-5 text-right font-semibold text-slate-700 tabular-nums">
                            {entry.completedCount} bài
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
