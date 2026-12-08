import { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  MessageSquare,
  Star,
  X,
  XCircle,
} from 'lucide-react';
import { LEVEL_CONFIG, formatGradeLabel, getTopicMeta } from '../constants.ts';
import type { EnrichedSubmission } from '../utils/api.ts';
import { reviewSubmissionAnswer } from '../utils/api.ts';
import { isSafeMediaUrl, sanitizeSvgMarkup } from '../utils/svgSafety.ts';

interface SubmissionReviewModalProps {
  token: string;
  submission: EnrichedSubmission | null;
  isTeacher?: boolean;
  onClose: () => void;
  onSubmissionUpdated?: (updated: EnrichedSubmission) => void;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function SubmissionReviewModal({
  token,
  submission,
  isTeacher = false,
  onClose,
  onSubmissionUpdated,
}: SubmissionReviewModalProps) {
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!submission) return null;

  const lesson = submission.lessonSnapshot;
  const topicMeta = getTopicMeta(submission.topic);
  const levelMeta = LEVEL_CONFIG[submission.level];

  const handleSaveComment = async (
    questionId: string,
    overrideCorrect?: boolean
  ) => {
    const existing = submission.answers.find((a) => a.questionId === questionId);
    const comment = (commentDrafts[questionId] ?? existing?.teacherComment ?? '').trim();
    setSavingId(questionId);
    setErrorMsg(null);
    try {
      const updated = await reviewSubmissionAnswer(token, submission.id, {
        questionId,
        teacherComment: comment,
        isCorrect: overrideCorrect,
      });
      onSubmissionUpdated?.(updated);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể lưu nhận xét.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Chi tiết kết quả bài làm"
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full max-h-[90vh] flex flex-col shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">
              {formatGradeLabel(submission.grade)} · {topicMeta.nameVi} · {levelMeta.nameVi}
            </p>
            <h3 className="font-display text-xl font-bold text-slate-900 mt-1">
              {submission.lessonTitleVi}
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Học sinh: <span className="font-semibold text-slate-900">{submission.studentName}</span>
              {submission.className ? ` (Lớp ${submission.className})` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer shrink-0"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 bg-slate-50 border-b border-slate-200">
          <div className="px-5 py-3.5">
            <p className="text-xs text-slate-500">Điểm số</p>
            <p className="font-display text-2xl font-bold text-sky-700 tabular-nums mt-0.5">
              {submission.score}%
            </p>
          </div>
          <div className="px-5 py-3.5">
            <p className="text-xs text-slate-500">Số câu đúng</p>
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-0.5 flex items-center gap-1.5">
              <Award className="w-5 h-5 text-emerald-600" />
              <span>
                {submission.correctCount}/{submission.totalCount}
              </span>
            </p>
          </div>
          <div className="px-5 py-3.5">
            <p className="text-xs text-slate-500">Sao đạt được</p>
            <p className="font-display text-2xl font-bold text-amber-600 tabular-nums mt-0.5 flex items-center gap-1.5">
              <Star className="w-5 h-5 fill-amber-500 text-amber-500" />
              <span>+{submission.starsEarned}</span>
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
              {submission.starsFromQuestions ?? submission.correctCount * 2} sao câu đúng
              {(submission.bonusPerfectStars ??
                (submission.totalCount > 0 &&
                submission.correctCount === submission.totalCount
                  ? 10
                  : 0)) > 0
                ? ' + 10 sao thưởng 100%'
                : ''}
            </p>
          </div>
          <div className="px-5 py-3.5">
            <p className="text-xs text-slate-500">Thời gian làm bài</p>
            <p className="font-mono text-xl font-semibold text-slate-900 tabular-nums mt-0.5 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-slate-500" />
              <span>{formatDuration(submission.durationSeconds)}</span>
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {errorMsg}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {submission.answers.map((ans, idx) => {
            const q = lesson?.questions.find((item) => item.id === ans.questionId);
            const cleanSvg = sanitizeSvgMarkup(q?.svgDiagram);
            const validImg =
              q?.imageUrl && isSafeMediaUrl(q.imageUrl) ? q.imageUrl : '';
            const validSketch =
              ans.sketchDataUrl && isSafeMediaUrl(ans.sketchDataUrl)
                ? ans.sketchDataUrl
                : '';
            const draftVal =
              commentDrafts[ans.questionId] ?? ans.teacherComment ?? '';

            return (
              <div
                key={ans.questionId}
                className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      Câu {idx + 1} · {ans.questionType === 'essay' ? 'Tự luận' : 'Trắc nghiệm'}
                    </p>
                    <h4 className="font-display text-base font-semibold text-slate-900 mt-1 whitespace-pre-line">
                      {q?.promptVi || `Câu hỏi #${idx + 1}`}
                    </h4>
                    {q?.promptEn && (
                      <p className="text-sm text-slate-600 mt-1 whitespace-pre-line">{q.promptEn}</p>
                    )}
                  </div>

                  <div
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 px-2.5 py-1 rounded-md border ${
                      ans.isCorrect
                        ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                        : 'text-red-700 bg-red-50 border-red-200'
                    }`}
                  >
                    {ans.isCorrect ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Chính xác</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4" />
                        <span>Chưa đúng</span>
                      </>
                    )}
                  </div>
                </div>

                {(cleanSvg || validImg) && (
                  <div className="max-w-sm rounded-lg border border-slate-100 bg-slate-50 p-3">
                    {validImg ? (
                      <img
                        src={validImg}
                        alt={`Hình câu ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-auto rounded"
                      />
                    ) : (
                      <div dangerouslySetInnerHTML={{ __html: cleanSvg }} />
                    )}
                  </div>
                )}

                {ans.questionType === 'mcq' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                      <span className="text-xs text-slate-500 block">Học sinh chọn:</span>
                      <span className="font-semibold text-slate-900">
                        {ans.selectedOption
                          ? `${ans.selectedOption}. ${
                              q?.options?.find((o) => o.id === ans.selectedOption)?.textVi ?? ''
                            }`
                          : 'Chưa chọn đáp án'}
                      </span>
                    </div>
                    <div className="p-3 rounded-lg bg-emerald-50/60 border border-emerald-200">
                      <span className="text-xs text-emerald-700 block">Đáp án đúng:</span>
                      <span className="font-semibold text-emerald-900">
                        {q?.correctOption
                          ? `${q.correctOption}. ${
                              q.options?.find((o) => o.id === q.correctOption)?.textVi ?? ''
                            }`
                          : '—'}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                      <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                        <span className="text-xs text-slate-500 block">Đáp số học sinh nhập:</span>
                        <span className="font-semibold text-slate-900">
                          {ans.shortAnswer || 'Chưa nhập đáp số'}
                        </span>
                      </div>
                      <div className="p-3 rounded-lg bg-emerald-50/60 border border-emerald-200">
                        <span className="text-xs text-emerald-700 block">Đáp số chuẩn:</span>
                        <span className="font-semibold text-emerald-900">
                          {q?.acceptableAnswers?.[0] ?? '—'}
                        </span>
                      </div>
                    </div>

                    {ans.essayWork && (
                      <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                        <span className="text-xs font-medium text-slate-500 block mb-1">
                          Phần trình bày lời giải của học sinh:
                        </span>
                        <p className="text-sm text-slate-800 whitespace-pre-wrap">
                          {ans.essayWork}
                        </p>
                      </div>
                    )}

                    {validSketch && (
                      <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                        <span className="text-xs font-medium text-slate-500 block mb-2">
                          Hình vẽ nháp đính kèm của học sinh:
                        </span>
                        <img
                          src={validSketch}
                          alt="Hình vẽ nháp của học sinh"
                          referrerPolicy="no-referrer"
                          className="max-w-sm rounded-lg border border-slate-200 bg-white"
                        />
                      </div>
                    )}
                  </div>
                )}

                {q && (q.explanationVi || q.explanationEn) && (
                  <div className="p-3.5 rounded-lg bg-sky-50/70 border border-sky-200 text-sm text-slate-800">
                    <span className="text-xs font-semibold text-sky-800 block mb-1">
                      Lời giải chi tiết từng bước:
                    </span>
                    <p>{q.explanationVi}</p>
                    {q.explanationEn && (
                      <p className="text-slate-600 mt-1 text-xs">{q.explanationEn}</p>
                    )}
                  </div>
                )}

                {/* Teacher feedback section */}
                {isTeacher ? (
                  <div className="pt-3 border-t border-slate-100 space-y-2.5">
                    <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-sky-600" />
                      <span>Nhận xét của giáo viên cho câu {idx + 1}</span>
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={draftVal}
                        onChange={(e) =>
                          setCommentDrafts((prev) => ({
                            ...prev,
                            [ans.questionId]: e.target.value,
                          }))
                        }
                        placeholder="Nhập lời khen, góp ý cách trình bày..."
                        className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                      <div className="flex items-center gap-2 shrink-0">
                        {ans.questionType === 'essay' && (
                          <button
                            type="button"
                            disabled={savingId === ans.questionId}
                            onClick={() =>
                              handleSaveComment(ans.questionId, !ans.isCorrect)
                            }
                            className="px-3 py-2 text-xs font-semibold border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg cursor-pointer whitespace-nowrap"
                          >
                            {ans.isCorrect ? 'Đánh dấu Chưa đạt' : 'Chấm Đạt'}
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={savingId === ans.questionId}
                          onClick={() => handleSaveComment(ans.questionId)}
                          className="px-4 py-2 text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-60"
                        >
                          {savingId === ans.questionId ? 'Đang lưu...' : 'Lưu nhận xét'}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  ans.teacherComment && (
                    <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-950">
                      <span className="text-xs font-semibold text-amber-800 block mb-1">
                        Nhận xét từ Giáo viên:
                      </span>
                      <p>{ans.teacherComment}</p>
                    </div>
                  )
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
