import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  ImagePlus,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  GRADES,
  LANGUAGE_MODES,
  LEVEL_CONFIG,
  TOPIC_LIST,
  TOPIC_SUBTYPES,
  formatGradeFullLabel,
} from '../constants.ts';
import type {
  CompetencyLevel,
  Grade,
  LanguageMode,
  Lesson,
  OptionId,
  Question,
  TopicId,
} from '../types.ts';
import { createLesson, updateLesson } from '../utils/api.ts';
import { isSafeMediaUrl, sanitizeSvgMarkup } from '../utils/svgSafety.ts';

export interface LessonDraftInput {
  id?: string;
  titleVi: string;
  titleEn: string;
  descriptionVi: string;
  descriptionEn: string;
  grade: Grade;
  topic: TopicId;
  subType?: string;
  level: CompetencyLevel;
  defaultLanguage: LanguageMode;
  sourcePdfId?: string;
  published: boolean;
  questions: Question[];
}

interface TeacherLessonEditorProps {
  token: string;
  initialDraft: LessonDraftInput;
  onCancel: () => void;
  onSaved: (lesson: Lesson) => void;
}

const OPTION_IDS: readonly OptionId[] = ['A', 'B', 'C', 'D'] as const;

function createEmptyQuestion(type: 'mcq' | 'essay', level: CompetencyLevel): Question {
  const id = `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  if (type === 'essay' && level === 3) {
    return {
      id,
      type: 'essay',
      promptVi: '',
      promptEn: '',
      acceptableAnswers: [''],
      explanationVi: '',
      explanationEn: '',
      points: 15,
    };
  }
  return {
    id,
    type: 'mcq',
    promptVi: '',
    promptEn: '',
    options: OPTION_IDS.map((oid) => ({
      id: oid,
      textVi: '',
      textEn: '',
    })),
    correctOption: 'A',
    explanationVi: '',
    explanationEn: '',
    points: level === 4 ? 15 : 10,
  };
}

export function TeacherLessonEditor({
  token,
  initialDraft,
  onCancel,
  onSaved,
}: TeacherLessonEditorProps) {
  const [titleVi, setTitleVi] = useState(initialDraft.titleVi);
  const [titleEn, setTitleEn] = useState(initialDraft.titleEn);
  const [descriptionVi, setDescriptionVi] = useState(initialDraft.descriptionVi);
  const [descriptionEn, setDescriptionEn] = useState(initialDraft.descriptionEn);
  const [grade, setGrade] = useState<Grade>(initialDraft.grade);
  const [topic, setTopic] = useState<TopicId>(initialDraft.topic);
  const [subType, setSubType] = useState(initialDraft.subType ?? '');
  const [level, setLevel] = useState<CompetencyLevel>(initialDraft.level);
  const [defaultLanguage, setDefaultLanguage] = useState<LanguageMode>(
    initialDraft.defaultLanguage
  );
  const [published, setPublished] = useState(initialDraft.published);
  const [questions, setQuestions] = useState<Question[]>(initialDraft.questions);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const levelMeta = LEVEL_CONFIG[level];
  const mcqCount = questions.filter((q) => q.type === 'mcq').length;
  const essayCount = questions.filter((q) => q.type === 'essay').length;

  const handleLevelChange = (nextLevel: CompetencyLevel) => {
    setLevel(nextLevel);
    if (nextLevel !== 3) {
      // Levels 1, 2, 4 require 100% MCQ
      setQuestions((prev) =>
        prev.map((q) =>
          q.type === 'essay'
            ? {
                ...q,
                type: 'mcq',
                options:
                  q.options && q.options.length === 4
                    ? q.options
                    : OPTION_IDS.map((oid) => ({
                        id: oid,
                        textVi: oid === 'A' ? q.acceptableAnswers?.[0] || '' : '',
                        textEn: oid === 'A' ? q.acceptableAnswers?.[0] || '' : '',
                      })),
                correctOption: 'A',
              }
            : q
        )
      );
    }
  };

  const updateQuestionField = (index: number, patch: Partial<Question>) => {
    setQuestions((prev) =>
      prev.map((q, idx) => (idx === index ? { ...q, ...patch } : q))
    );
  };

  const updateOptionField = (
    qIndex: number,
    optId: OptionId,
    field: 'textVi' | 'textEn' | 'imageUrl',
    value: string | undefined
  ) => {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIndex) return q;
        const currentOpts =
          q.options && q.options.length === 4
            ? q.options
            : OPTION_IDS.map((oid) => ({ id: oid, textVi: '', textEn: '' }));
        return {
          ...q,
          options: currentOpts.map((opt) =>
            opt.id === optId ? { ...opt, [field]: value } : opt
          ),
        };
      })
    );
  };

  const handleImageUpload = (
    e: ChangeEvent<HTMLInputElement>,
    onLoaded: (dataUrl: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Vui lòng chọn tệp hình ảnh (PNG, JPG, WebP).');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setError('Hình ảnh minh họa phải nhỏ hơn 3 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLoaded(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!titleVi.trim()) {
      setError('Vui lòng nhập tên bài học.');
      return;
    }
    if (questions.length === 0) {
      setError('Bài học cần có ít nhất 1 câu hỏi.');
      return;
    }
    if (questions.some((q) => !q.promptVi.trim())) {
      setError('Vui lòng nhập đầy đủ nội dung Tiếng Việt cho tất cả câu hỏi.');
      return;
    }

    setSaving(true);
    try {
      let saved: Lesson;
      if (initialDraft.id) {
        saved = await updateLesson(token, initialDraft.id, {
          titleVi,
          titleEn: titleEn || titleVi,
          descriptionVi,
          descriptionEn,
          grade,
          topic,
          subType: subType.trim() || undefined,
          level,
          defaultLanguage,
          published,
          questions,
        });
      } else {
        saved = await createLesson(token, {
          titleVi,
          titleEn: titleEn || titleVi,
          descriptionVi,
          descriptionEn,
          grade,
          topic,
          subType: subType.trim() || undefined,
          level,
          defaultLanguage,
          sourcePdfId: initialDraft.sourcePdfId,
          published,
          questions,
        });
      }
      onSaved(saved);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Không thể lưu bài học.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại danh sách</span>
        </button>

        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => setPublished(e.target.checked)}
              className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            />
            <span>Xuất bản ngay cho học sinh</span>
          </label>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Đang lưu...' : 'Lưu & Xuất bản'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Lesson Metadata Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              {initialDraft.id ? 'Chỉnh sửa bài học & câu hỏi' : 'Xem trước & Chỉnh sửa bộ đề'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {levelMeta.nameVi} · {levelMeta.formatLabelVi}
            </p>
          </div>
          <span className="text-xs font-medium text-slate-600 tabular-nums">
            Hiện có: {mcqCount} Trắc nghiệm · {essayCount} Tự luận
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tên bài học (Tiếng Việt)
            </label>
            <input
              type="text"
              value={titleVi}
              onChange={(e) => setTitleVi(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tên bài học (Tiếng Anh)
            </label>
            <input
              type="text"
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Mô tả ngắn (Tiếng Việt)
            </label>
            <input
              type="text"
              value={descriptionVi}
              onChange={(e) => setDescriptionVi(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Mô tả ngắn (Tiếng Anh)
            </label>
            <input
              type="text"
              value={descriptionEn}
              onChange={(e) => setDescriptionEn(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Cấp độ năng lực
            </label>
            <select
              value={level}
              onChange={(e) =>
                handleLevelChange(Number(e.target.value) as CompetencyLevel)
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
            >
              {([1, 2, 3, 4] as CompetencyLevel[]).map((lvl) => (
                <option key={lvl} value={lvl}>
                  {LEVEL_CONFIG[lvl].nameVi}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Khối lớp
            </label>
            <select
              value={grade}
              onChange={(e) => setGrade(Number(e.target.value) as Grade)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
            >
              {GRADES.map((g) => (
                <option key={g} value={g}>
                  {formatGradeFullLabel(g)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Chủ đề Toán tư duy
            </label>
            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value as TopicId)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
            >
              {TOPIC_LIST.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nameVi}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Ngôn ngữ mặc định
            </label>
            <select
              value={defaultLanguage}
              onChange={(e) => setDefaultLanguage(e.target.value as LanguageMode)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
            >
              {LANGUAGE_MODES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.labelVi}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Dạng bài tập (tách dạng trong chủ đề)
          </label>
          <input
            type="text"
            list="topic-subtypes-suggestions"
            value={subType}
            onChange={(e) => setSubType(e.target.value)}
            placeholder="Ví dụ: Phép cộng, Trộn 4 phép tính (+ − × ÷), Quy luật hình..."
            className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          <datalist id="topic-subtypes-suggestions">
            {(TOPIC_SUBTYPES[topic] ?? []).map((st) => (
              <option key={st} value={st} />
            ))}
          </datalist>
        </div>
      </div>

      {/* Question Cards */}
      <div className="space-y-5">
        {questions.map((q, qIdx) => {
          const cleanSvg = sanitizeSvgMarkup(q.svgDiagram);
          const validImg = q.imageUrl && isSafeMediaUrl(q.imageUrl) ? q.imageUrl : '';

          return (
            <div
              key={q.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <span className="font-display text-sm font-bold text-slate-900">
                    Câu hỏi {qIdx + 1}
                  </span>
                  {level === 3 ? (
                    <select
                      value={q.type}
                      onChange={(e) => {
                        const nextType = e.target.value as 'mcq' | 'essay';
                        updateQuestionField(qIdx, {
                          type: nextType,
                          options:
                            nextType === 'mcq'
                              ? q.options ??
                                OPTION_IDS.map((oid) => ({
                                  id: oid,
                                  textVi: '',
                                  textEn: '',
                                }))
                              : undefined,
                          correctOption:
                            nextType === 'mcq' ? q.correctOption ?? 'A' : undefined,
                          acceptableAnswers:
                            nextType === 'essay'
                              ? q.acceptableAnswers ?? ['']
                              : undefined,
                        });
                      }}
                      className="text-xs font-semibold border border-slate-200 rounded-lg px-2.5 py-1 bg-slate-50"
                    >
                      <option value="mcq">Trắc nghiệm (A, B, C, D)</option>
                      <option value="essay">Tự luận (Đáp án ngắn + Lời giải)</option>
                    </select>
                  ) : (
                    <span className="text-xs text-slate-500">
                      Trắc nghiệm (A, B, C, D)
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg cursor-pointer">
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>Ảnh câu hỏi</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleImageUpload(e, (url) =>
                          updateQuestionField(qIdx, { imageUrl: url })
                        )
                      }
                    />
                  </label>
                  {questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setQuestions((prev) => prev.filter((_, i) => i !== qIdx))
                      }
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg cursor-pointer"
                      title="Xóa câu hỏi"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Đề bài (Tiếng Việt)
                  </label>
                  <textarea
                    rows={3}
                    value={q.promptVi}
                    onChange={(e) =>
                      updateQuestionField(qIdx, { promptVi: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Đề bài (Tiếng Anh)
                  </label>
                  <textarea
                    rows={3}
                    value={q.promptEn}
                    onChange={(e) =>
                      updateQuestionField(qIdx, { promptEn: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              {(validImg || cleanSvg) && (
                <div className="flex items-start gap-4 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="w-48 shrink-0">
                    {validImg ? (
                      <img
                        src={validImg}
                        alt={`Minh họa câu ${qIdx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-auto rounded-lg"
                      />
                    ) : (
                      <div dangerouslySetInnerHTML={{ __html: cleanSvg }} />
                    )}
                  </div>
                  <div className="flex-1 text-xs text-slate-500 space-y-2">
                    <p>Hình minh họa đính kèm cho câu hỏi {qIdx + 1}.</p>
                    <button
                      type="button"
                      onClick={() =>
                        updateQuestionField(qIdx, {
                          imageUrl: undefined,
                          svgDiagram: undefined,
                        })
                      }
                      className="inline-flex items-center gap-1 text-red-600 hover:underline cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Gỡ hình minh họa</span>
                    </button>
                  </div>
                </div>
              )}

              {q.type === 'mcq' ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">
                      Các lựa chọn A, B, C, D (Chọn đáp án đúng)
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {OPTION_IDS.map((oid) => {
                      const opt = q.options?.find((o) => o.id === oid) ?? {
                        id: oid,
                        textVi: '',
                        textEn: '',
                      };
                      const isCorrect = q.correctOption === oid;
                      const optImg =
                        opt.imageUrl && isSafeMediaUrl(opt.imageUrl)
                          ? opt.imageUrl
                          : '';

                      return (
                        <div
                          key={oid}
                          className={`p-3 rounded-xl border space-y-2 ${
                            isCorrect
                              ? 'border-emerald-300 bg-emerald-50/40'
                              : 'border-slate-200 bg-slate-50/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-900 cursor-pointer">
                              <input
                                type="radio"
                                name={`correct-${q.id}`}
                                checked={isCorrect}
                                onChange={() =>
                                  updateQuestionField(qIdx, { correctOption: oid })
                                }
                                className="text-emerald-600 focus:ring-emerald-500"
                              />
                              <span>Đáp án {oid}</span>
                            </label>

                            <label className="inline-flex items-center gap-1 text-xs text-sky-700 hover:underline cursor-pointer">
                              <ImagePlus className="w-3.5 h-3.5" />
                              <span>Ảnh {oid}</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) =>
                                  handleImageUpload(e, (url) =>
                                    updateOptionField(qIdx, oid, 'imageUrl', url)
                                  )
                                }
                              />
                            </label>
                          </div>

                          <input
                            type="text"
                            value={opt.textVi}
                            onChange={(e) =>
                              updateOptionField(qIdx, oid, 'textVi', e.target.value)
                            }
                            placeholder={`Nội dung Tiếng Việt (${oid})`}
                            className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg bg-white"
                          />
                          <input
                            type="text"
                            value={opt.textEn}
                            onChange={(e) =>
                              updateOptionField(qIdx, oid, 'textEn', e.target.value)
                            }
                            placeholder={`English option (${oid})`}
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                          />
                          {optImg && (
                            <div className="flex items-center gap-2 pt-1">
                              <img
                                src={optImg}
                                alt={`Ảnh đáp án ${oid}`}
                                referrerPolicy="no-referrer"
                                className="h-14 w-auto rounded border border-slate-200 bg-white"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateOptionField(qIdx, oid, 'imageUrl', undefined)
                                }
                                className="text-xs text-red-600 hover:underline cursor-pointer"
                              >
                                Xóa ảnh
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-200 space-y-2">
                  <label className="block text-xs font-semibold text-amber-900">
                    Đáp án ngắn chấp nhận chấm tự động (ngăn cách bởi dấu phẩy)
                  </label>
                  <input
                    type="text"
                    value={(q.acceptableAnswers ?? []).join(', ')}
                    onChange={(e) =>
                      updateQuestionField(qIdx, {
                        acceptableAnswers: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="Ví dụ: 24, 24 cm"
                    className="w-full px-3 py-2 text-sm border border-amber-200 rounded-lg bg-white"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Lời giải chi tiết (Tiếng Việt)
                  </label>
                  <textarea
                    rows={2}
                    value={q.explanationVi}
                    onChange={(e) =>
                      updateQuestionField(qIdx, { explanationVi: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Lời giải chi tiết (Tiếng Anh)
                  </label>
                  <textarea
                    rows={2}
                    value={q.explanationEn}
                    onChange={(e) =>
                      updateQuestionField(qIdx, { explanationEn: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Question Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() =>
            setQuestions((prev) => [...prev, createEmptyQuestion('mcq', level)])
          }
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-sm font-semibold rounded-xl cursor-pointer"
        >
          <Plus className="w-4 h-4 text-sky-600" />
          <span>Thêm câu Trắc nghiệm</span>
        </button>

        {level === 3 && (
          <button
            type="button"
            onClick={() =>
              setQuestions((prev) => [...prev, createEmptyQuestion('essay', level)])
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-sm font-semibold rounded-xl cursor-pointer"
          >
            <Plus className="w-4 h-4 text-amber-600" />
            <span>Thêm câu Tự luận (Cấp độ 3)</span>
          </button>
        )}
      </div>
    </form>
  );
}
