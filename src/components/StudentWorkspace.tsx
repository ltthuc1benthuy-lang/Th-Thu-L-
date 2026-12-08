import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Languages,
  Maximize2,
  Send,
} from 'lucide-react';
import { LANGUAGE_MODES, LEVEL_CONFIG, formatGradeLabel, getTopicMeta } from '../constants.ts';
import type {
  AdaptiveRecommendation,
  LanguageMode,
  Lesson,
  OptionId,
  PublicUser,
} from '../types.ts';
import {
  submitPracticeAttempt,
  type EnrichedSubmission,
} from '../utils/api.ts';
import { isSafeMediaUrl, sanitizeSvgMarkup } from '../utils/svgSafety.ts';
import { MediaZoomModal } from './MediaZoomModal.tsx';
import { ScratchpadCanvas } from './ScratchpadCanvas.tsx';

interface StudentWorkspaceProps {
  token: string;
  lesson: Lesson;
  onExit: () => void;
  onSubmitted: (result: {
    submission: EnrichedSubmission;
    user: PublicUser;
    recommendation: AdaptiveRecommendation | null;
  }) => void;
}

interface AnswerDraft {
  selectedOption?: OptionId;
  shortAnswer?: string;
  essayWork?: string;
  sketchDataUrl?: string;
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function StudentWorkspace({
  token,
  lesson,
  onExit,
  onSubmitted,
}: StudentWorkspaceProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [language, setLanguage] = useState<LanguageMode>(lesson.defaultLanguage);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerDraft>>({});
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmSubmit, setConfirmSubmit] = useState(false);

  const [zoomMedia, setZoomMedia] = useState<{
    title: string;
    svgDiagram?: string;
    imageUrl?: string;
  } | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const currentQuestion = lesson.questions[currentIndex];
  const currentDraft = currentQuestion ? answers[currentQuestion.id] ?? {} : {};
  const isPreschool = lesson.grade === 0;
  const topicMeta = getTopicMeta(lesson.topic);
  const levelMeta = LEVEL_CONFIG[lesson.level];

  const answeredCount = lesson.questions.filter((q) => {
    const d = answers[q.id];
    if (!d) return false;
    return q.type === 'mcq'
      ? Boolean(d.selectedOption)
      : Boolean(d.shortAnswer?.trim());
  }).length;

  const updateAnswer = (qId: string, patch: Partial<AnswerDraft>) => {
    setAnswers((prev) => ({
      ...prev,
      [qId]: { ...(prev[qId] ?? {}), ...patch },
    }));
  };

  const handleFinalSubmit = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const payloadAnswers = lesson.questions.map((q) => {
        const d = answers[q.id] ?? {};
        return {
          questionId: q.id,
          selectedOption: d.selectedOption,
          shortAnswer: d.shortAnswer,
          essayWork: d.essayWork,
          sketchDataUrl: d.sketchDataUrl,
        };
      });
      const result = await submitPracticeAttempt(token, {
        lessonId: lesson.id,
        languageUsed: language,
        durationSeconds: Math.max(1, elapsedSeconds),
        answers: payloadAnswers,
      });
      onSubmitted(result);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể nộp bài làm.');
    } finally {
      setSubmitting(false);
      setConfirmSubmit(false);
    }
  };

  if (!currentQuestion) {
    return null;
  }

  const cleanSvg = sanitizeSvgMarkup(currentQuestion.svgDiagram);
  const validQuestionImg =
    currentQuestion.imageUrl && isSafeMediaUrl(currentQuestion.imageUrl)
      ? currentQuestion.imageUrl
      : '';

  const showVi = language === 'vi' || language === 'bilingual';
  const showEn = language === 'en' || language === 'bilingual';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Workspace Top Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Thoát</span>
            </button>
            <div className="min-w-0">
              <p className="text-xs text-slate-500 truncate">
                {formatGradeLabel(lesson.grade)} · {topicMeta.nameVi} · {levelMeta.nameVi}
              </p>
              <h1 className="font-display text-sm sm:text-base font-bold text-slate-900 truncate">
                {showVi ? lesson.titleVi : lesson.titleEn}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {/* Language Switcher */}
            <div className="inline-flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
              <Languages className="w-3.5 h-3.5 text-slate-500 ml-2 hidden sm:block" />
              {LANGUAGE_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setLanguage(m.id)}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    language === m.id
                      ? 'bg-white text-sky-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m.labelVi}
                </button>
              ))}
            </div>

            {/* Count-up Timer */}
            <div
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 rounded-xl font-mono text-sm font-semibold text-slate-800 tabular-nums"
              title="Thời gian làm bài (đếm tiến)"
            >
              <Clock className="w-4 h-4 text-sky-600" />
              <span>{formatTimer(elapsedSeconds)}</span>
            </div>

            <button
              type="button"
              onClick={() => {
                if (answeredCount < lesson.questions.length) {
                  setConfirmSubmit(true);
                } else {
                  handleFinalSubmit();
                }
              }}
              disabled={submitting}
              className="inline-flex items-center gap-2 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-semibold rounded-xl cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Đang chấm...' : 'Nộp bài'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 space-y-6">
        {errorMsg && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            {errorMsg}
          </div>
        )}

        {/* Question Progress Navigator */}
        <div className="bg-white rounded-2xl border border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {lesson.questions.map((q, idx) => {
              const d = answers[q.id];
              const isDone =
                q.type === 'mcq'
                  ? Boolean(d?.selectedOption)
                  : Boolean(d?.shortAnswer?.trim());
              const isCurrent = idx === currentIndex;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`h-9 min-w-[2.5rem] px-3 text-xs font-bold rounded-xl border transition-colors tabular-nums cursor-pointer ${
                    isCurrent
                      ? 'bg-sky-600 text-white border-sky-600'
                      : isDone
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Câu {idx + 1}
                </button>
              );
            })}
          </div>
          <span className="text-xs font-semibold text-slate-600 tabular-nums">
            Đã làm {answeredCount}/{lesson.questions.length} câu
          </span>
        </div>

        {/* 2-Column Interactive Practice Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Question & Answer Area */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <span className="text-xs font-semibold text-sky-700">
                Câu {currentIndex + 1} / {lesson.questions.length} ·{' '}
                {currentQuestion.type === 'essay'
                  ? 'Tự luận (Đáp số + Trình bày)'
                  : 'Trắc nghiệm'}
              </span>
              <span className="text-xs font-medium text-slate-500 tabular-nums">
                {currentQuestion.points} điểm
              </span>
            </div>

            <div className="space-y-3">
              {showVi && (
                <h2
                  className={`font-display font-bold text-slate-900 whitespace-pre-line ${
                    isPreschool
                      ? 'text-xl sm:text-2xl leading-snug'
                      : 'text-lg sm:text-xl leading-relaxed'
                  }`}
                >
                  {currentQuestion.promptVi}
                </h2>
              )}
              {showEn && currentQuestion.promptEn && (
                <p
                  className={
                    showVi
                      ? `whitespace-pre-line text-slate-600 ${
                          isPreschool
                            ? 'text-base sm:text-lg leading-snug'
                            : 'text-sm sm:text-base leading-relaxed'
                        }`
                      : `font-display font-bold text-slate-900 whitespace-pre-line ${
                          isPreschool
                            ? 'text-xl sm:text-2xl leading-snug'
                            : 'text-lg sm:text-xl leading-relaxed'
                        }`
                  }
                >
                  {currentQuestion.promptEn}
                </p>
              )}
            </div>

            {/* Question SVG or Image with Zoom button */}
            {(validQuestionImg || cleanSvg) && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="flex justify-center">
                  {validQuestionImg ? (
                    <img
                      src={validQuestionImg}
                      alt={`Hình minh họa câu ${currentIndex + 1}`}
                      referrerPolicy="no-referrer"
                      className="max-h-64 w-auto rounded-lg object-contain"
                    />
                  ) : (
                    <div
                      className="w-full max-w-md"
                      dangerouslySetInnerHTML={{ __html: cleanSvg }}
                    />
                  )}
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      setZoomMedia({
                        title: `Hình minh họa Câu ${currentIndex + 1}`,
                        svgDiagram: currentQuestion.svgDiagram,
                        imageUrl: currentQuestion.imageUrl,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-700 bg-white border border-slate-200 hover:bg-sky-50 rounded-lg cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Phóng to hình ảnh</span>
                  </button>
                </div>
              </div>
            )}

            {/* Answer Controls */}
            {currentQuestion.type === 'mcq' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {(currentQuestion.options ?? []).map((opt) => {
                  const selected = currentDraft.selectedOption === opt.id;
                  const optImg =
                    opt.imageUrl && isSafeMediaUrl(opt.imageUrl)
                      ? opt.imageUrl
                      : '';
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        updateAnswer(currentQuestion.id, {
                          selectedOption: opt.id,
                        })
                      }
                      className={`text-left rounded-xl border transition-all cursor-pointer flex flex-col gap-2 ${
                        isPreschool ? 'p-5 min-h-[4.5rem] justify-center' : 'p-4'
                      } ${
                        selected
                          ? 'border-sky-600 bg-sky-50 ring-2 ring-sky-200'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`rounded-lg flex items-center justify-center font-bold shrink-0 ${
                            isPreschool ? 'w-9 h-9 text-sm' : 'w-7 h-7 text-xs'
                          } ${
                            selected
                              ? 'bg-sky-600 text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {opt.id}
                        </span>
                        <div className="min-w-0 flex-1">
                          {showVi && (
                            <p
                              className={`font-semibold text-slate-900 ${
                                isPreschool ? 'text-lg sm:text-xl font-bold' : 'text-sm'
                              }`}
                            >
                              {opt.textVi}
                            </p>
                          )}
                          {showEn && opt.textEn && (
                            <p
                              className={
                                showVi
                                  ? `text-slate-600 mt-0.5 ${isPreschool ? 'text-sm' : 'text-xs'}`
                                  : `font-semibold text-slate-900 ${
                                      isPreschool ? 'text-lg sm:text-xl font-bold' : 'text-sm'
                                    }`
                              }
                            >
                              {opt.textEn}
                            </p>
                          )}
                        </div>
                      </div>
                      {optImg && (
                        <img
                          src={optImg}
                          alt={`Hình đáp án ${opt.id}`}
                          referrerPolicy="no-referrer"
                          className="h-24 w-auto object-contain rounded-lg border border-slate-200 bg-white self-start ml-10"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              /* Level 3 Essay Answer Inputs */
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                    {isPreschool
                      ? '1. Nhập số đáp án (từ 1 đến 5)'
                      : '1. Nhập đáp số ngắn (để hệ thống chấm điểm tự động)'}
                  </label>
                  <input
                    type="text"
                    value={currentDraft.shortAnswer ?? ''}
                    onChange={(e) =>
                      updateAnswer(currentQuestion.id, {
                        shortAnswer: e.target.value,
                      })
                    }
                    placeholder={isPreschool ? 'Ví dụ: 3' : 'Ví dụ: 64 hoặc 12 cm'}
                    className={`w-full px-4 py-3 font-semibold border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 ${
                      isPreschool ? 'text-xl' : 'text-base'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                    2. Trình bày cách làm / lời giải của em (để Giáo viên xem và nhận xét)
                  </label>
                  <textarea
                    rows={4}
                    value={currentDraft.essayWork ?? ''}
                    onChange={(e) =>
                      updateAnswer(currentQuestion.id, {
                        essayWork: e.target.value,
                      })
                    }
                    placeholder="Ghi lại các bước tính toán hoặc suy luận của em..."
                    className="w-full px-4 py-3 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                {currentDraft.sketchDataUrl && (
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-emerald-800 inline-flex items-center gap-1.5">
                        <Check className="w-4 h-4" />
                        <span>Đã đính kèm hình vẽ từ bảng nháp</span>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateAnswer(currentQuestion.id, {
                            sketchDataUrl: undefined,
                          })
                        }
                        className="text-xs text-red-600 hover:underline cursor-pointer"
                      >
                        Gỡ hình
                      </button>
                    </div>
                    <img
                      src={currentDraft.sketchDataUrl}
                      alt="Hình nháp đính kèm"
                      referrerPolicy="no-referrer"
                      className="max-h-40 rounded-lg border border-emerald-200 bg-white"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Prev / Next Navigation */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Câu trước</span>
              </button>

              {currentIndex < lesson.questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setCurrentIndex((i) =>
                      Math.min(lesson.questions.length - 1, i + 1)
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  <span>Câu tiếp theo</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (answeredCount < lesson.questions.length) {
                      setConfirmSubmit(true);
                    } else {
                      handleFinalSubmit();
                    }
                  }}
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  <span>Hoàn thành &amp; Nộp bài</span>
                </button>
              )}
            </div>
          </div>

          {/* Right: Always-Ready Scratchpad Canvas */}
          <div className="lg:col-span-5 space-y-3 lg:sticky lg:top-24">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                Bảng nháp vẽ tay
              </h3>
              <span className="text-xs text-slate-500">
                Khoanh hình, đếm khối, tính nhẩm
              </span>
            </div>
            <ScratchpadCanvas
              onAttachSketch={
                currentQuestion.type === 'essay'
                  ? (dataUrl) =>
                      updateAnswer(currentQuestion.id, {
                        sketchDataUrl: dataUrl,
                      })
                  : undefined
              }
            />
          </div>
        </div>
      </main>

      {/* Confirm Incomplete Submission Modal */}
      {confirmSubmit && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setConfirmSubmit(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-bold text-slate-900">
              Xác nhận nộp bài?
            </h3>
            <p className="text-sm text-slate-600">
              Em mới hoàn thành{' '}
              <span className="font-semibold text-slate-900 tabular-nums">
                {answeredCount}/{lesson.questions.length}
              </span>{' '}
              câu hỏi. Em có muốn nộp bài ngay bây giờ không?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmSubmit(false)}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Làm tiếp
              </button>
              <button
                type="button"
                onClick={handleFinalSubmit}
                disabled={submitting}
                className="px-5 py-2 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-xl cursor-pointer"
              >
                {submitting ? 'Đang chấm...' : 'Nộp bài ngay'}
              </button>
            </div>
          </div>
        </div>
      )}

      <MediaZoomModal
        open={Boolean(zoomMedia)}
        onClose={() => setZoomMedia(null)}
        title={zoomMedia?.title}
        svgDiagram={zoomMedia?.svgDiagram}
        imageUrl={zoomMedia?.imageUrl}
      />
    </div>
  );
}
