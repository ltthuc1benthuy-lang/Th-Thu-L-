import { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  Download,
  Eye,
  FileText,
  Loader2,
  Play,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import {
  BADGE_CATALOG,
  GRADES,
  LEVEL_CONFIG,
  PRESCHOOL_LEVEL_DESCRIPTIONS,
  TOPIC_LIST,
  formatGradeFullLabel,
  formatGradeLabel,
  getTopicDisplayForGrade,
  getTopicMeta,
} from '../constants.ts';
import type {
  AdaptiveRecommendation,
  CompetencyLevel,
  Grade,
  Lesson,
  PdfDocument,
  PublicUser,
  TopicId,
} from '../types.ts';
import {
  fetchLessons,
  fetchPdfs,
  fetchSubmissions,
  fetchTopicWorksheet,
  type EnrichedSubmission,
  type TopicWorksheet,
} from '../utils/api.ts';
import {
  ensurePlayerInLeaderboard,
  getLeaderboardEntries,
  getSavedPlayerProfile,
  recordLeaderboardScore,
  savePlayerProfile,
  type LeaderboardEntry,
  type QuickPlayerProfile,
} from '../utils/communityStorage.ts';
import { LeaderboardPanel } from './LeaderboardPanel.tsx';
import { PdfViewerModal } from './PdfViewerModal.tsx';
import { QaForumPanel } from './QaForumPanel.tsx';
import { StudentIdentityModal } from './StudentIdentityModal.tsx';
import { StudentWorkspace } from './StudentWorkspace.tsx';
import { SubmissionReviewModal } from './SubmissionReviewModal.tsx';
import { TopBar } from './TopBar.tsx';
import { TopicWorksheetModal } from './TopicWorksheetModal.tsx';

interface StudentDashboardProps {
  token: string;
  initialUser: PublicUser;
  initialRecommendation: AdaptiveRecommendation | null;
  onLogout: () => void;
  onSwitchToQuickPlayer?: (data: { fullName: string; grade: Grade }) => void;
}

type StudentTab = 'practice' | 'pdfs' | 'leaderboard' | 'qa' | 'history';

export function StudentDashboard({
  token,
  initialUser,
  initialRecommendation,
  onLogout,
  onSwitchToQuickPlayer,
}: StudentDashboardProps) {
  const [user, setUser] = useState<PublicUser>(initialUser);
  const [recommendation, setRecommendation] =
    useState<AdaptiveRecommendation | null>(initialRecommendation);
  const [activeTab, setActiveTab] = useState<StudentTab>('practice');

  const [savedPlayer, setSavedPlayer] = useState<QuickPlayerProfile | null>(
    () => getSavedPlayerProfile()
  );
  const [leaderboardEntries, setLeaderboardEntries] = useState<
    LeaderboardEntry[]
  >(() => getLeaderboardEntries());
  const [identityModalOpen, setIdentityModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<
    | { type: 'lesson'; lesson: Lesson }
    | { type: 'qa' }
    | { type: 'switch' }
    | null
  >(null);
  const [pendingQaCallback, setPendingQaCallback] = useState<
    ((player: { fullName: string; grade: Grade }) => void) | null
  >(null);

  // Curriculum Priority: Level (4) -> Grade (0..5) -> Topic (6) -> SubType
  const [selectedLevel, setSelectedLevel] = useState<CompetencyLevel>(
    initialRecommendation?.recommendedLevel ?? 1
  );
  const [selectedGrade, setSelectedGrade] = useState<Grade>(
    initialUser.grade ?? 1
  );
  const [selectedTopic, setSelectedTopic] = useState<TopicId | 'all'>('all');
  const [selectedSubType, setSelectedSubType] = useState<string>('all');

  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [pdfs, setPdfs] = useState<PdfDocument[]>([]);
  const [submissions, setSubmissions] = useState<EnrichedSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [reviewSubmission, setReviewSubmission] =
    useState<EnrichedSubmission | null>(null);
  const [viewingPdf, setViewingPdf] = useState<PdfDocument | null>(null);

  const [worksheetGrade, setWorksheetGrade] = useState<Grade>(
    initialUser.grade ?? 1
  );
  const [activeWorksheet, setActiveWorksheet] = useState<TopicWorksheet | null>(
    null
  );
  const [worksheetLoadingKey, setWorksheetLoadingKey] = useState<string | null>(
    null
  );
  const [trophyImgBroken, setTrophyImgBroken] = useState(false);
  const [preschoolImgBroken, setPreschoolImgBroken] = useState(false);

  useEffect(() => {
    setUser(initialUser);
    if (initialUser.grade !== undefined) {
      setSelectedGrade(initialUser.grade);
      setWorksheetGrade(initialUser.grade);
    }
    setRecommendation(initialRecommendation);
  }, [initialUser, initialRecommendation]);

  const handleOpenTopicWorksheet = async (
    grade: Grade,
    topic: TopicId,
    useAi: boolean
  ) => {
    const key = `${topic}-${useAi ? 'ai' : 'bank'}`;
    setWorksheetLoadingKey(key);
    setErrorMsg(null);
    try {
      const ws = await fetchTopicWorksheet(token, {
        grade,
        topic,
        useAi,
        count: 10,
      });
      setActiveWorksheet(ws);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Không thể tạo phiếu bài tập theo chủ đề.'
      );
    } finally {
      setWorksheetLoadingKey(null);
    }
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      fetchLessons(token),
      fetchPdfs(token),
      fetchSubmissions(token),
    ])
      .then(([lsns, pdfList, subs]) => {
        if (cancelled) return;
        setLessons(lsns);
        setPdfs(pdfList);
        setSubmissions(subs);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error ? err.message : 'Không thể tải bài học.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  if (activeLesson) {
    return (
      <StudentWorkspace
        token={token}
        lesson={activeLesson}
        onExit={() => setActiveLesson(null)}
        onSubmitted={(result) => {
          setUser(result.user);
          if (result.recommendation) {
            setRecommendation(result.recommendation);
          }
          setSubmissions((prev) => [result.submission, ...prev]);

          const bonus =
            result.submission.totalCount > 0 &&
            result.submission.correctCount === result.submission.totalCount
              ? 20
              : 0;
          const earnedPoints = result.submission.score + bonus;
          const playerGrade = (
            result.user.grade ??
            savedPlayer?.grade ??
            selectedGrade
          ) as Grade;
          const playerName =
            result.user.username === 'quick_player'
              ? savedPlayer?.fullName || result.user.fullName
              : result.user.fullName;
          const updatedBoard = recordLeaderboardScore({
            id:
              result.user.username === 'quick_player'
                ? savedPlayer?.id
                : result.user.id,
            fullName: playerName,
            grade: playerGrade,
            pointsEarned: earnedPoints,
          });
          setLeaderboardEntries(updatedBoard.entries);

          setActiveLesson(null);
          setReviewSubmission(result.submission);
        }}
      />
    );
  }

  const topicMatchedLessons = lessons.filter((l) => {
    if (l.level !== selectedLevel) return false;
    if (l.grade !== selectedGrade) return false;
    if (selectedTopic !== 'all' && l.topic !== selectedTopic) return false;
    return true;
  });

  const availableSubTypes = Array.from(
    new Set(
      topicMatchedLessons
        .map((l) => l.subType)
        .filter((s): s is string => Boolean(s && s.trim()))
    )
  );

  const filteredLessons = topicMatchedLessons.filter((l) => {
    if (selectedSubType !== 'all' && l.subType !== selectedSubType) return false;
    return true;
  });

  const completedLessonIds = new Set(submissions.map((s) => s.lessonId));

  // Progress per Thinking Math topic across student's selected grade
  const topicStats = TOPIC_LIST.map((t) => {
    const displayMeta = getTopicDisplayForGrade(t.id, selectedGrade);
    const gradeTopicLessons = lessons.filter(
      (l) => l.grade === selectedGrade && l.topic === t.id
    );
    const done = gradeTopicLessons.filter((l) =>
      completedLessonIds.has(l.id)
    ).length;
    return {
      ...t,
      nameVi: displayMeta.nameVi,
      nameEn: displayMeta.nameEn,
      total: gradeTopicLessons.length,
      done,
    };
  });

  const recommendedLevel = recommendation?.recommendedLevel ?? 1;

  const needsQuickIdentity = user.username === 'quick_player' && !savedPlayer;
  const activeCommunityProfile =
    user.username === 'quick_player'
      ? savedPlayer
        ? {
            id: savedPlayer.id,
            fullName: savedPlayer.fullName,
            grade: savedPlayer.grade,
          }
        : null
      : {
          id: user.id,
          fullName: user.fullName,
          grade: (user.grade ?? selectedGrade) as Grade,
        };

  const handleSelectTopNav = (id: string) => {
    const nextTab = id as StudentTab;
    if (nextTab === 'qa' && needsQuickIdentity) {
      setPendingAction({ type: 'qa' });
      setIdentityModalOpen(true);
      return;
    }
    if (nextTab === 'leaderboard') {
      setLeaderboardEntries(getLeaderboardEntries());
    }
    setActiveTab(nextTab);
  };

  const handleStartLesson = (lesson: Lesson) => {
    if (needsQuickIdentity) {
      setPendingAction({ type: 'lesson', lesson });
      setIdentityModalOpen(true);
      return;
    }
    setActiveLesson(lesson);
  };

  const handleOpenSwitchPlayer = () => {
    setPendingAction({ type: 'switch' });
    setIdentityModalOpen(true);
  };

  const handleSaveIdentity = (data: { fullName: string; grade: Grade }) => {
    const saved = savePlayerProfile(data);
    setSavedPlayer(saved);
    const updatedBoard = ensurePlayerInLeaderboard(saved);
    setLeaderboardEntries(updatedBoard);
    setIdentityModalOpen(false);
    onSwitchToQuickPlayer?.(saved);

    if (pendingQaCallback) {
      pendingQaCallback({ fullName: saved.fullName, grade: saved.grade });
      setPendingQaCallback(null);
      setPendingAction(null);
      return;
    }

    const action = pendingAction;
    setPendingAction(null);
    if (action?.type === 'lesson') {
      setActiveLesson(action.lesson);
    } else if (action?.type === 'qa') {
      setActiveTab('qa');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <TopBar
        navItems={[
          { id: 'practice', label: 'Luyện tập' },
          { id: 'pdfs', label: 'Tài liệu & Phiếu bài tập' },
          { id: 'leaderboard', label: '🏆 Bảng xếp hạng' },
          { id: 'qa', label: '💬 Góc Hỏi - Đáp' },
          { id: 'history', label: 'Kết quả & Danh hiệu' },
        ]}
        activeNavId={activeTab}
        onSelectNav={handleSelectTopNav}
        onSwitchPlayer={handleOpenSwitchPlayer}
        switchPlayerLabel="Đổi người chơi"
        onAction={onLogout}
        actionLabel="Đăng xuất"
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-8 space-y-8">
        {/* Student Summary Header with Cartoon Trophy Mascot */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-4 sm:gap-5">
            {!trophyImgBroken ? (
              <img
                src="/src/assets/images/cartoon_timo_trophy_1796622709790.jpg"
                alt="Cúp ngôi sao Toán tư duy tiểu học"
                referrerPolicy="no-referrer"
                onError={() => setTrophyImgBroken(true)}
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border border-amber-200 shrink-0 hidden sm:block"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-amber-50 border border-amber-200 items-center justify-center shrink-0 hidden sm:flex">
                <Trophy className="w-9 h-9 text-amber-500" />
              </div>
            )}

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-sky-700">
                Học sinh {formatGradeLabel(user.grade ?? 1)} · Lớp {user.className || 'Tư duy'}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                Chào mừng, {user.fullName}
              </h1>
              <p className="text-sm text-slate-600 max-w-2xl">
                {recommendation?.reasonVi ||
                  'Chọn cấp độ phù hợp bên dưới để rèn luyện tư duy toán học. Trả lời đúng 100% câu hỏi được thưởng thêm +10 sao!'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-5 shrink-0">
            <div className="px-4 py-3 rounded-xl bg-amber-50/70 border border-amber-200">
              <p className="text-xs text-amber-800">Sao thưởng</p>
              <p className="font-display text-2xl font-bold text-amber-700 tabular-nums flex items-center gap-1.5 mt-0.5">
                <Star className="w-5 h-5 fill-amber-500 text-amber-500" />
                <span>{user.stars}</span>
              </p>
              <p className="text-[11px] text-amber-700 mt-0.5">+10 sao nếu đúng 100%</p>
            </div>
            <div className="px-4 py-3 rounded-xl bg-sky-50/70 border border-sky-200">
              <p className="text-xs text-sky-800">Danh hiệu</p>
              <p className="font-display text-2xl font-bold text-sky-700 tabular-nums flex items-center gap-1.5 mt-0.5">
                <Trophy className="w-5 h-5 text-sky-600" />
                <span>{user.badges.length}</span>
              </p>
            </div>
            <div className="px-4 py-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
              <p className="text-xs text-emerald-800">Bài đã làm</p>
              <p className="font-display text-2xl font-bold text-emerald-700 tabular-nums flex items-center gap-1.5 mt-0.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>{submissions.length}</span>
              </p>
            </div>
          </div>
        </section>

        {errorMsg && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            {errorMsg}
          </div>
        )}

        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2 className="w-7 h-7 animate-spin text-sky-600" />
            <p className="text-sm">Đang tải chương trình học Toán tư duy...</p>
          </div>
        ) : activeTab === 'practice' ? (
          <div className="space-y-8">
            {/* Step 1: 4 Competency Levels Selector */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  1. Chọn Cấp độ năng lực (Gợi ý: Cấp độ {recommendedLevel})
                </h2>
                <button
                  type="button"
                  onClick={() => setSelectedLevel(recommendedLevel)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:underline cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Về cấp độ gợi ý cho em</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {([1, 2, 3, 4] as CompetencyLevel[]).map((lvl) => {
                  const cfg = LEVEL_CONFIG[lvl];
                  const active = selectedLevel === lvl;
                  const isRec = recommendedLevel === lvl;

                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => {
                        setSelectedLevel(lvl);
                        setSelectedSubType('all');
                      }}
                      className={`text-left p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                        active
                          ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                          : 'bg-white text-slate-900 border-slate-200 hover:border-sky-300'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs font-semibold ${
                              active ? 'text-sky-100' : 'text-sky-700'
                            }`}
                          >
                            {isRec ? 'Gợi ý cho em' : `Mức ${lvl}`}
                          </span>
                          <span
                            className={`text-xs tabular-nums ${
                              active ? 'text-sky-100' : 'text-slate-500'
                            }`}
                          >
                            {
                              lessons.filter(
                                (l) => l.level === lvl && l.grade === selectedGrade
                              ).length
                            }{' '}
                            bài
                          </span>
                        </div>
                        <h3 className="font-display text-base font-bold">
                          {cfg.nameVi}
                        </h3>
                        <p
                          className={`text-xs font-medium ${
                            active ? 'text-sky-100' : 'text-slate-600'
                          }`}
                        >
                          {cfg.formatLabelVi}
                        </p>
                      </div>
                      <p
                        className={`text-xs leading-relaxed ${
                          active ? 'text-sky-50' : 'text-slate-500'
                        }`}
                      >
                        {selectedGrade === 0
                          ? PRESCHOOL_LEVEL_DESCRIPTIONS[lvl]
                          : cfg.descriptionVi}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Preschool Thinking Math Featured Banner */}
            <section className="bg-amber-50/70 rounded-2xl border border-amber-200 p-5 sm:p-6 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex flex-col sm:flex-row items-center gap-5">
                {!preschoolImgBroken && (
                  <img
                    src="/src/assets/images/cartoon_preschool_mascot_1796622710204.jpg"
                    alt="Toán tư duy cho trẻ Mầm non với cáo con và thỏ trắng"
                    referrerPolicy="no-referrer"
                    onError={() => setPreschoolImgBroken(true)}
                    className="w-40 aspect-4/3 rounded-xl object-cover border border-amber-200 shrink-0"
                  />
                )}
                <div className="space-y-1.5 text-center sm:text-left">
                  <p className="text-xs font-bold text-amber-800 uppercase tracking-wide">
                    Góc Tư Duy Mầm Non (4–5 tuổi)
                  </p>
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    Làm quen Toán tư duy qua hình vẽ hoạt hình sinh động
                  </h3>
                  <p className="text-sm text-slate-700 max-w-xl">
                    Đếm trái cây, tìm hình khác biệt, so sánh cao – thấp và xếp quy luật vui nhộn giúp bé làm quen tư duy logic trước khi vào Lớp 1.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedGrade(0);
                  setSelectedTopic('all');
                }}
                className={`px-5 py-2.5 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedGrade === 0
                    ? 'bg-amber-600 text-white'
                    : 'bg-white text-amber-900 border border-amber-300 hover:bg-amber-100'
                }`}
              >
                {selectedGrade === 0 ? 'Đang xem bài Mầm non' : 'Khám phá góc Mầm non'}
              </button>
            </section>

            {/* Step 2: Grade (Mầm non & Khối 1-5) & Step 3: Topic (5 Thinking Math Topics) */}
            <section className="space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-slate-700 mr-1">
                    2. Khối lớp:
                  </span>
                  <div className="inline-flex flex-wrap gap-1 p-1 bg-slate-200/70 rounded-xl">
                    {GRADES.map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setSelectedGrade(g)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                          selectedGrade === g
                            ? 'bg-white text-sky-700 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {formatGradeLabel(g)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTopic('all');
                      setSelectedSubType('all');
                    }}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                      selectedTopic === 'all'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Tất cả chủ đề
                  </button>
                  {TOPIC_LIST.map((t) => {
                    const tDisplay = getTopicDisplayForGrade(t.id, selectedGrade);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setSelectedTopic(t.id);
                          setSelectedSubType('all');
                        }}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                          selectedTopic === t.id
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {tDisplay.nameVi}
                      </button>
                    );
                  })}
                </div>
              </div>

              {availableSubTypes.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-xs font-semibold text-slate-600">
                    3. Chọn dạng bài tập (10 câu/dạng):
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedSubType('all')}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      selectedSubType === 'all'
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Tất cả các dạng ({topicMatchedLessons.length})
                  </button>
                  {availableSubTypes.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setSelectedSubType(st)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                        selectedSubType === st
                          ? 'bg-sky-600 text-white border-sky-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              )}

              {/* Lessons List */}
              {filteredLessons.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
                  <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-sm font-semibold text-slate-800">
                    Chưa có bài học cho {formatGradeLabel(selectedGrade)} · {LEVEL_CONFIG[selectedLevel].nameVi} ở chủ đề này.
                  </p>
                  <p className="text-xs text-slate-500">
                    Em hãy chọn &ldquo;Tất cả chủ đề&rdquo; hoặc thử sức ở Khối / Cấp độ khác nhé!
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {filteredLessons.map((lesson) => {
                    const topicMeta = getTopicDisplayForGrade(lesson.topic, lesson.grade);
                    const done = completedLessonIds.has(lesson.id);
                    const mcq = lesson.questions.filter((q) => q.type === 'mcq').length;
                    const essay = lesson.questions.filter((q) => q.type === 'essay').length;

                    return (
                      <div
                        key={lesson.id}
                        className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between gap-5"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
                            <span>
                              {formatGradeLabel(lesson.grade)} · {topicMeta.nameVi} · {lesson.questions.length} câu hỏi
                            </span>
                            {done && (
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Đã luyện</span>
                              </span>
                            )}
                          </div>
                          <h3 className="font-display text-lg font-bold text-slate-900">
                            {lesson.titleVi}
                          </h3>
                          {lesson.subType && (
                            <p className="text-xs font-semibold text-sky-700">
                              Dạng toán: {lesson.subType}
                            </p>
                          )}
                          <p className="text-sm text-slate-600">
                            {lesson.descriptionVi}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums pt-1">
                            Định dạng: {mcq} Trắc nghiệm
                            {essay > 0 ? ` + ${essay} Tự luận` : ''} · Hỗ trợ Song ngữ &amp; Bảng nháp
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
                          <span className="text-xs font-medium text-slate-500">
                            {LEVEL_CONFIG[lesson.level].nameVi}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleStartLesson(lesson)}
                            className="inline-flex items-center gap-2 px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Play className="w-4 h-4 fill-white" />
                            <span>{done ? 'Làm lại bài' : 'Bắt đầu làm bài'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Topic Progress Overview */}
            <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="font-display text-base font-bold text-slate-900">
                Tiến độ 6 chủ đề của {formatGradeLabel(selectedGrade)}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                {topicStats.map((t) => {
                  const pct =
                    t.total > 0 ? Math.round((t.done / t.total) * 100) : 0;
                  return (
                    <div
                      key={t.id}
                      className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {t.nameVi}
                        </span>
                        <span className="text-xs font-semibold text-slate-600 tabular-nums">
                          {t.done}/{t.total}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: t.accentHex,
                          }}
                        />
                      </div>
                      <p className="text-xs text-slate-500">{t.nameEn}</p>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        ) : activeTab === 'pdfs' ? (
          <div className="space-y-8">
            {/* Topic-based Downloadable Worksheets extracted/generated from bundled PDFs */}
            <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    Xuất phiếu bài tập tương tự theo từng chủ đề
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Trích xuất từ tài liệu và tạo bài tập tương tự theo từng chủ đề để tải về (.doc) hoặc in PDF.
                  </p>
                </div>

                <select
                  aria-label="Chọn khối lớp xuất phiếu bài tập"
                  value={worksheetGrade}
                  onChange={(e) => setWorksheetGrade(Number(e.target.value) as Grade)}
                  className="px-3.5 py-2 text-sm font-semibold border border-slate-200 rounded-xl bg-white text-slate-800"
                >
                  {GRADES.map((g) => (
                    <option key={g} value={g}>
                      {formatGradeFullLabel(g)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {TOPIC_LIST.map((t) => {
                  const tDisplay = getTopicDisplayForGrade(t.id, worksheetGrade);
                  const bankKey = `${t.id}-bank`;
                  const aiKey = `${t.id}-ai`;
                  const loadingBank = worksheetLoadingKey === bankKey;
                  const loadingAi = worksheetLoadingKey === aiKey;

                  return (
                    <div
                      key={t.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: t.accentHex }}
                          />
                          <h3 className="font-display text-base font-bold text-slate-900">
                            {tDisplay.nameVi}
                          </h3>
                        </div>
                        <p className="text-xs font-medium text-slate-500">
                          {tDisplay.nameEn} · {formatGradeLabel(worksheetGrade)}
                        </p>
                        <p className="text-xs text-slate-600 leading-relaxed pt-1">
                          Bộ câu hỏi luyện tập tương tự từ tài liệu chuyên đề {tDisplay.nameVi}, kèm đáp án &amp; lời giải.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70">
                        <button
                          type="button"
                          disabled={Boolean(worksheetLoadingKey)}
                          onClick={() =>
                            handleOpenTopicWorksheet(worksheetGrade, t.id, false)
                          }
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg cursor-pointer disabled:opacity-60 whitespace-nowrap"
                        >
                          {loadingBank ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                          <span>Xem &amp; Tải phiếu</span>
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(worksheetLoadingKey)}
                          onClick={() =>
                            handleOpenTopicWorksheet(worksheetGrade, t.id, true)
                          }
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg cursor-pointer disabled:opacity-60 whitespace-nowrap"
                          title="Dùng AI trích từ tài liệu PDF tạo bộ bài tập tương tự mới"
                        >
                          {loadingAi ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                          <span>Tạo mới (AI)</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Original PDF Books Library */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    Kho tài liệu &amp; Bộ đề PDF gốc
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Học sinh có thể mở xem lại tài liệu ôn luyện gốc của từng khối lớp bất cứ lúc nào.
                  </p>
                </div>
                <select
                  aria-label="Lọc tài liệu PDF theo khối"
                  value={selectedGrade}
                  onChange={(e) => setSelectedGrade(Number(e.target.value) as Grade)}
                  className="px-3.5 py-2 text-sm font-medium border border-slate-200 rounded-xl bg-white"
                >
                  {GRADES.map((g) => (
                    <option key={g} value={g}>
                      Lọc theo {formatGradeLabel(g)}
                    </option>
                  ))}
                </select>
              </div>

              {(() => {
                const matchingPdfs = pdfs.filter((p) => p.grade === selectedGrade);
                const visiblePdfs = matchingPdfs.length > 0 ? matchingPdfs : pdfs;
                return (
                  <div className="space-y-3">
                    {matchingPdfs.length === 0 && (
                      <p className="text-xs text-slate-500">
                        Chưa có sách PDF riêng cho {formatGradeLabel(selectedGrade)} — hiển thị toàn bộ tài liệu (Khối 1–5) để tham khảo:
                      </p>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {visiblePdfs.map((pdf) => (
                        <div
                          key={pdf.id}
                          className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-slate-500">
                              {formatGradeLabel(pdf.grade)} ·{' '}
                              {pdf.topic === 'all'
                                ? 'Tổng hợp 6 chủ đề'
                                : getTopicMeta(pdf.topic).nameVi}
                            </p>
                            <h3 className="font-display text-base font-bold text-slate-900 mt-1 truncate">
                              {pdf.title}
                            </h3>
                            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                              Dung lượng: {(pdf.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setViewingPdf(pdf)}
                            className="inline-flex items-center gap-2 px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-xl cursor-pointer shrink-0"
                          >
                            <FileText className="w-4 h-4" />
                            <span>Mở xem PDF</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </section>
          </div>
        ) : activeTab === 'leaderboard' ? (
          <LeaderboardPanel
            entries={leaderboardEntries}
            currentPlayer={activeCommunityProfile}
            onSwitchPlayer={handleOpenSwitchPlayer}
          />
        ) : activeTab === 'qa' ? (
          <QaForumPanel
            currentPlayer={activeCommunityProfile}
            onRequestIdentity={(cb) => {
              setPendingQaCallback(() => cb);
              setIdentityModalOpen(true);
            }}
            onSwitchPlayer={handleOpenSwitchPlayer}
          />
        ) : (
          /* HISTORY & BADGES TAB */
          <div className="space-y-8">
            <section className="space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Bộ sưu tập Danh hiệu ({user.badges.length}/{Object.keys(BADGE_CATALOG).length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Object.values(BADGE_CATALOG).map((badge) => {
                  const unlocked = user.badges.includes(badge.id);
                  return (
                    <div
                      key={badge.id}
                      className={`p-5 rounded-2xl border flex items-start gap-4 ${
                        unlocked
                          ? 'bg-white border-amber-300'
                          : 'bg-slate-100/70 border-slate-200 opacity-75'
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          unlocked
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-slate-200 text-slate-500'
                        }`}
                      >
                        <Award className="w-5 h-5" />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-display text-sm font-bold text-slate-900">
                            {badge.nameVi}
                          </h3>
                        </div>
                        <p className="text-xs text-slate-600">{badge.criteriaVi}</p>
                        <p
                          className={`text-xs font-semibold ${
                            unlocked ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        >
                          {unlocked ? 'Đã đạt được' : 'Chưa mở khóa'}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Lịch sử làm bài &amp; Nhận xét từ Giáo viên
                </h2>
              </div>

              {submissions.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  Em chưa nộp bài luyện tập nào. Hãy chọn một bài ở mục Luyện tập nhé!
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {submissions.map((sub) => {
                    const hasTeacherNote = sub.answers.some(
                      (a) => Boolean(a.teacherComment)
                    );
                    return (
                      <div
                        key={sub.id}
                        className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <p className="text-xs font-medium text-slate-500">
                            {formatGradeLabel(sub.grade)} · {getTopicMeta(sub.topic).nameVi} ·{' '}
                            {LEVEL_CONFIG[sub.level].nameVi}
                          </p>
                          <h3 className="font-display text-base font-bold text-slate-900">
                            {sub.lessonTitleVi}
                          </h3>
                          <p className="text-xs text-slate-600 tabular-nums">
                            Điểm: <span className="font-semibold text-sky-700">{sub.score}%</span> ({sub.correctCount}/{sub.totalCount} câu đúng) · +{sub.starsEarned} sao
                            {(sub.bonusPerfectStars ?? 0) > 0
                              ? ` (gồm +${sub.bonusPerfectStars} sao thưởng 100%)`
                              : ''}
                            {hasTeacherNote ? ' · Có nhận xét của Giáo viên' : ''}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setReviewSubmission(sub)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-xl cursor-pointer shrink-0 whitespace-nowrap"
                        >
                          <Eye className="w-4 h-4" />
                          <span>Xem lời giải chi tiết</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      <SubmissionReviewModal
        token={token}
        submission={reviewSubmission}
        isTeacher={false}
        onClose={() => setReviewSubmission(null)}
      />

      <PdfViewerModal
        token={token}
        pdf={viewingPdf}
        onClose={() => setViewingPdf(null)}
      />

      <TopicWorksheetModal
        worksheet={activeWorksheet}
        onClose={() => setActiveWorksheet(null)}
        regenerating={Boolean(worksheetLoadingKey?.endsWith('-ai'))}
        onRegenerateAi={
          activeWorksheet
            ? () =>
                handleOpenTopicWorksheet(
                  activeWorksheet.grade,
                  activeWorksheet.topic,
                  true
                )
            : undefined
        }
      />

      <StudentIdentityModal
        open={identityModalOpen}
        initialName={
          pendingAction?.type === 'switch'
            ? ''
            : (savedPlayer?.fullName ??
              (user.username === 'quick_player' ? '' : user.fullName))
        }
        initialGrade={
          savedPlayer?.grade ?? ((user.grade ?? selectedGrade) as Grade)
        }
        title={
          pendingAction?.type === 'switch'
            ? 'Đổi người chơi mới'
            : 'Chào bạn nhỏ! Nhập tên để bắt đầu nhé'
        }
        onClose={() => {
          setIdentityModalOpen(false);
          setPendingAction(null);
          setPendingQaCallback(null);
        }}
        onSave={handleSaveIdentity}
      />
    </div>
  );
}
