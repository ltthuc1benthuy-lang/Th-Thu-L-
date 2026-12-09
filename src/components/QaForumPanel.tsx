import { useState, type FormEvent } from 'react';
import {
  Lock,
  MessageCircle,
  Send,
  ShieldCheck,
  Trash2,
  Unlock,
  UserCog,
} from 'lucide-react';
import { GRADES, TOPIC_LIST, formatGradeLabel, getTopicDisplayForGrade } from '../constants.ts';
import type { Grade } from '../types.ts';
import {
  ADMIN_FORUM_PIN,
  QA_MATH_EMOJIS,
  addQaQuestion,
  addQaReply,
  deleteQaQuestion,
  deleteQaReply,
  getQaQuestions,
  pickAvatarEmoji,
  type QaQuestion,
  type QaTopicKey,
} from '../utils/communityStorage.ts';

interface QaForumPanelProps {
  currentPlayer: {
    fullName: string;
    grade: Grade;
  } | null;
  defaultAdminMode?: boolean;
  adminDisplayName?: string;
  onRequestIdentity: (afterConfirm: (player: { fullName: string; grade: Grade }) => void) => void;
  onSwitchPlayer?: () => void;
}

function formatTimeLabel(iso: string): string {
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
    });
  } catch {
    return '';
  }
}

export function QaForumPanel({
  currentPlayer,
  defaultAdminMode = false,
  adminDisplayName = 'Cô Thu (Quản trị viên)',
  onRequestIdentity,
  onSwitchPlayer,
}: QaForumPanelProps) {
  const [questions, setQuestions] = useState<QaQuestion[]>(() => getQaQuestions());
  const [gradeFilter, setGradeFilter] = useState<Grade | -1>(-1);

  // New Question Composer
  const [questionGrade, setQuestionGrade] = useState<Grade>(
    currentPlayer?.grade ?? 1
  );
  const [questionTopic, setQuestionTopic] = useState<QaTopicKey>('general');
  const [questionText, setQuestionText] = useState('');
  const [formNotice, setFormNotice] = useState<string | null>(null);

  // Reply Boxes
  const [openReplyId, setOpenReplyId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Admin Mode Toggle (default PIN: 1234)
  const [isAdminMode, setIsAdminMode] = useState(defaultAdminMode);
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [adminPinInput, setAdminPinInput] = useState('');
  const [adminPinError, setAdminPinError] = useState<string | null>(null);

  const appendEmojiToQuestion = (emoji: string) => {
    setQuestionText((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${emoji} `);
  };

  const appendEmojiToReply = (qId: string, emoji: string) => {
    setReplyDrafts((prev) => {
      const current = prev[qId] ?? '';
      return {
        ...prev,
        [qId]: `${current}${current && !current.endsWith(' ') ? ' ' : ''}${emoji} `,
      };
    });
  };

  const handleSubmitQuestion = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = questionText.trim();
    if (cleaned.length < 3) {
      setFormNotice('Em hãy nhập câu hỏi rõ hơn một chút nhé!');
      return;
    }

    const submitWithAuthor = (author: { fullName: string; grade: Grade }) => {
      const next = addQaQuestion({
        authorName: isAdminMode ? adminDisplayName : author.fullName,
        authorGrade: questionGrade,
        topic: questionTopic,
        content: cleaned,
      });
      setQuestions(next);
      setQuestionText('');
      setFormNotice('Đã gửi câu hỏi thành công!');
      window.setTimeout(() => setFormNotice(null), 2500);
    };

    if (isAdminMode) {
      submitWithAuthor({ fullName: adminDisplayName, grade: questionGrade });
      return;
    }

    if (!currentPlayer) {
      onRequestIdentity((player) => submitWithAuthor(player));
      return;
    }

    submitWithAuthor(currentPlayer);
  };

  const handleSubmitReply = (qId: string, e: FormEvent) => {
    e.preventDefault();
    const cleaned = (replyDrafts[qId] ?? '').trim();
    if (!cleaned) return;

    const submitReplyWithAuthor = (author: { fullName: string; grade: Grade }) => {
      const next = addQaReply({
        questionId: qId,
        authorName: isAdminMode ? adminDisplayName : author.fullName,
        authorRole: isAdminMode ? 'admin' : 'student',
        authorGrade: isAdminMode ? undefined : author.grade,
        content: cleaned,
      });
      setQuestions(next);
      setReplyDrafts((prev) => ({ ...prev, [qId]: '' }));
      setOpenReplyId(null);
    };

    if (isAdminMode) {
      submitReplyWithAuthor({ fullName: adminDisplayName, grade: 1 });
      return;
    }

    if (!currentPlayer) {
      onRequestIdentity((player) => submitReplyWithAuthor(player));
      return;
    }

    submitReplyWithAuthor(currentPlayer);
  };

  const handleAdminUnlock = (e: FormEvent) => {
    e.preventDefault();
    if (adminPinInput.trim() === ADMIN_FORUM_PIN) {
      setIsAdminMode(true);
      setAdminLoginOpen(false);
      setAdminPinInput('');
      setAdminPinError(null);
    } else {
      setAdminPinError('Mật khẩu chưa đúng (mật khẩu mặc định là 1234).');
    }
  };

  const filteredQuestions =
    gradeFilter === -1
      ? questions
      : questions.filter((q) => q.authorGrade === gradeFilter);

  const getTopicLabel = (topic: QaTopicKey, grade: Grade) => {
    if (topic === 'general') return 'Hỏi đáp chung';
    return getTopicDisplayForGrade(topic, grade).nameVi;
  };

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1.5">
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            <span>Diễn đàn học tập vui nhộn cho học sinh &amp; giáo viên</span>
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            💬 Góc Hỏi - Đáp Toán Tư Duy
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
            Gặp bài toán khó hay mẹo hay? Em hãy gửi câu hỏi tại đây để thầy cô và các bạn cùng giải đáp nhé!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {isAdminMode && (
            <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 inline-flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              <span>👩‍🏫 Đang bật chế độ Giáo viên / Quản trị viên</span>
            </div>
          )}
          {currentPlayer && onSwitchPlayer && !defaultAdminMode && (
            <button
              type="button"
              onClick={onSwitchPlayer}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-sky-800 bg-sky-50 border border-sky-200 hover:bg-sky-100 rounded-xl transition-colors cursor-pointer"
            >
              <UserCog className="w-4 h-4" aria-hidden="true" />
              <span>
                {currentPlayer.fullName} ({formatGradeLabel(currentPlayer.grade)}) · Đổi người chơi
              </span>
            </button>
          )}
        </div>
      </section>

      {/* Ask New Question Card */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900">
            Đặt câu hỏi mới
          </h3>
          {formNotice && (
            <span className="text-sm font-semibold text-emerald-700">
              {formNotice}
            </span>
          )}
        </div>

        <form onSubmit={handleSubmitQuestion} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="qa-grade-select"
                className="block text-sm font-bold text-slate-700 mb-1.5"
              >
                Khối / Lớp
              </label>
              <select
                id="qa-grade-select"
                value={questionGrade}
                onChange={(e) => setQuestionGrade(Number(e.target.value) as Grade)}
                className="w-full px-3.5 py-2.5 text-sm sm:text-base font-semibold border border-slate-200 rounded-xl bg-white text-slate-900"
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {formatGradeLabel(g)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="qa-topic-select"
                className="block text-sm font-bold text-slate-700 mb-1.5"
              >
                Chủ đề bài toán
              </label>
              <select
                id="qa-topic-select"
                value={questionTopic}
                onChange={(e) => setQuestionTopic(e.target.value as QaTopicKey)}
                className="w-full px-3.5 py-2.5 text-sm sm:text-base font-semibold border border-slate-200 rounded-xl bg-white text-slate-900"
              >
                <option value="general">Hỏi đáp chung</option>
                {TOPIC_LIST.map((t) => (
                  <option key={t.id} value={t.id}>
                    {getTopicDisplayForGrade(t.id, questionGrade).nameVi}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="qa-question-input"
              className="block text-sm font-bold text-slate-700 mb-1.5"
            >
              Nội dung thắc mắc
            </label>
            <textarea
              id="qa-question-input"
              rows={3}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="Ví dụ: Cô ơi cho em hỏi cách đếm số hình tam giác nhanh nhất ạ? 🔺"
              className="w-full px-4 py-3 text-base border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
              required
            />
          </div>

          {/* Quick Emoji Toolbar + Submit */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold text-slate-600 mr-1">
                Chèn nhanh:
              </span>
              {QA_MATH_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => appendEmojiToQuestion(em)}
                  className="w-9 h-9 rounded-lg border border-slate-200 bg-slate-50 hover:bg-sky-50 hover:border-sky-300 text-lg flex items-center justify-center transition-colors cursor-pointer"
                  title={`Chèn ${em}`}
                >
                  {em}
                </button>
              ))}
            </div>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-sky-600 hover:bg-sky-700 text-white text-sm sm:text-base font-bold rounded-xl transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>Gửi câu hỏi</span>
            </button>
          </div>
        </form>
      </section>

      {/* Filter & Questions Feed */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-slate-700">Lọc câu hỏi:</span>
            <button
              type="button"
              onClick={() => setGradeFilter(-1)}
              className={`px-3.5 py-1.5 text-sm font-bold rounded-xl border transition-colors cursor-pointer ${
                gradeFilter === -1
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              Tất cả ({questions.length})
            </button>
            {GRADES.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGradeFilter(g)}
                className={`px-3.5 py-1.5 text-sm font-bold rounded-xl border transition-colors cursor-pointer ${
                  gradeFilter === g
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-sky-50'
                }`}
              >
                {formatGradeLabel(g)}
              </button>
            ))}
          </div>
        </div>

        {filteredQuestions.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
            <MessageCircle className="w-9 h-9 text-slate-400 mx-auto" />
            <p className="text-base font-bold text-slate-800">
              Chưa có câu hỏi nào cho bộ lọc này.
            </p>
            <p className="text-sm text-slate-600">
              Hãy là người đầu tiên gửi thắc mắc để thầy cô và các bạn cùng trao đổi nhé!
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {filteredQuestions.map((q) => {
              const avatar = pickAvatarEmoji(q.authorName, q.authorGrade);
              const isReplyOpen = openReplyId === q.id;
              const draft = replyDrafts[q.id] ?? '';

              return (
                <article
                  key={q.id}
                  className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <span
                        className="w-11 h-11 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-2xl shrink-0"
                        aria-hidden="true"
                      >
                        {avatar}
                      </span>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600">
                          <span className="text-sm font-bold text-slate-900">
                            {q.authorName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="text-sky-700">
                            {formatGradeLabel(q.authorGrade)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{getTopicLabel(q.topic, q.authorGrade)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatTimeLabel(q.createdAt)}</span>
                        </div>
                        <p className="text-base sm:text-lg font-medium text-slate-900 leading-relaxed whitespace-pre-line">
                          {q.content}
                        </p>
                      </div>
                    </div>

                    {isAdminMode && (
                      <button
                        type="button"
                        onClick={() => setQuestions(deleteQaQuestion(q.id))}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-lg transition-colors cursor-pointer shrink-0"
                        title="Xóa bài hỏi đáp này"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Xóa bài</span>
                      </button>
                    )}
                  </div>

                  {/* Replies */}
                  {q.replies.length > 0 && (
                    <div className="pl-4 sm:pl-14 space-y-3">
                      {q.replies.map((rep) => {
                        const isTeacherReply = rep.authorRole === 'admin';
                        return (
                          <div
                            key={rep.id}
                            className={`rounded-xl border p-4 space-y-1.5 ${
                              isTeacherReply
                                ? 'bg-emerald-50/80 border-emerald-200'
                                : 'bg-slate-50 border-slate-200'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                {isTeacherReply ? (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-600 text-white font-bold">
                                    👩‍🏫 Giáo viên / Quản trị viên
                                  </span>
                                ) : (
                                  <span className="text-base" aria-hidden="true">
                                    {pickAvatarEmoji(
                                      rep.authorName,
                                      rep.authorGrade ?? 1
                                    )}
                                  </span>
                                )}
                                <span className="text-sm font-bold text-slate-900">
                                  {rep.authorName}
                                </span>
                                {!isTeacherReply && rep.authorGrade !== undefined && (
                                  <>
                                    <span aria-hidden="true" className="text-slate-400">
                                      ·
                                    </span>
                                    <span className="font-semibold text-sky-700">
                                      {formatGradeLabel(rep.authorGrade)}
                                    </span>
                                  </>
                                )}
                                <span aria-hidden="true" className="text-slate-400">
                                  ·
                                </span>
                                <span className="text-slate-500">
                                  {formatTimeLabel(rep.createdAt)}
                                </span>
                              </div>

                              {isAdminMode && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setQuestions(deleteQaReply(q.id, rep.id))
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-red-700 hover:bg-red-100 rounded-md transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" aria-hidden="true" />
                                  <span>Xóa bình luận</span>
                                </button>
                              )}
                            </div>

                            <p className="text-sm sm:text-base text-slate-800 leading-relaxed whitespace-pre-line">
                              {rep.content}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Reply Action + Inline Form */}
                  <div className="pl-4 sm:pl-14 pt-1">
                    {!isReplyOpen ? (
                      <button
                        type="button"
                        onClick={() => setOpenReplyId(q.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-bold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-xl transition-colors cursor-pointer"
                      >
                        <MessageCircle className="w-4 h-4" aria-hidden="true" />
                        <span>Trả lời ({q.replies.length})</span>
                      </button>
                    ) : (
                      <form
                        onSubmit={(e) => handleSubmitReply(q.id, e)}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                      >
                        <textarea
                          rows={2}
                          autoFocus
                          value={draft}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({
                              ...prev,
                              [q.id]: e.target.value,
                            }))
                          }
                          placeholder={
                            isAdminMode
                              ? 'Nhập lời giải hướng dẫn cho học sinh dưới quyền Giáo viên...'
                              : 'Nhập câu trả lời hoặc lời giải của em...'
                          }
                          className="w-full px-3.5 py-2.5 text-sm sm:text-base bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                          required
                        />
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-1">
                            {QA_MATH_EMOJIS.slice(0, 8).map((em) => (
                              <button
                                key={em}
                                type="button"
                                onClick={() => appendEmojiToReply(q.id, em)}
                                className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-sky-50 text-base flex items-center justify-center cursor-pointer"
                              >
                                {em}
                              </button>
                            ))}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setOpenReplyId(null)}
                              className="px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-lg cursor-pointer"
                            >
                              Hủy
                            </button>
                            <button
                              type="submit"
                              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>
                                {isAdminMode ? 'Trả lời (Giáo viên)' : 'Gửi trả lời'}
                              </span>
                            </button>
                          </div>
                        </div>
                      </form>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Discreet Corner Admin Mode Toggle */}
      <div className="pt-4 border-t border-slate-200/80 flex flex-col items-end gap-2">
        {!isAdminMode ? (
          <>
            <button
              type="button"
              onClick={() => {
                setAdminLoginOpen((prev) => !prev);
                setAdminPinError(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Chế độ Quản trị viên</span>
            </button>

            {adminLoginOpen && (
              <form
                onSubmit={handleAdminUnlock}
                className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm flex flex-wrap items-center gap-2 max-w-md"
              >
                <input
                  type="password"
                  value={adminPinInput}
                  onChange={(e) => setAdminPinInput(e.target.value)}
                  placeholder="Nhập mã PIN giáo viên (1234)"
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                >
                  Kích hoạt
                </button>
                {adminPinError && (
                  <p className="w-full text-xs text-red-600">{adminPinError}</p>
                )}
              </form>
            )}
          </>
        ) : (
          <button
            type="button"
            onClick={() => setIsAdminMode(false)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-900 cursor-pointer"
          >
            <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Tắt chế độ Quản trị viên</span>
          </button>
        )}
      </div>
    </div>
  );
}
