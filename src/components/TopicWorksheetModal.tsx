import { useState } from 'react';
import { Download, Printer, Sparkles, X } from 'lucide-react';
import { formatGradeFullLabel, getTopicMeta } from '../constants.ts';
import type { TopicWorksheet } from '../utils/api.ts';
import { sanitizeSvgMarkup } from '../utils/svgSafety.ts';

interface TopicWorksheetModalProps {
  worksheet: TopicWorksheet | null;
  onClose: () => void;
  onRegenerateAi?: () => void;
  regenerating?: boolean;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function TopicWorksheetModal({
  worksheet,
  onClose,
  onRegenerateAi,
  regenerating = false,
}: TopicWorksheetModalProps) {
  const [includeAnswers, setIncludeAnswers] = useState(true);
  const [bilingual, setBilingual] = useState(true);

  if (!worksheet) return null;

  const topicMeta = getTopicMeta(worksheet.topic);
  const gradeLabel = formatGradeFullLabel(worksheet.grade);

  const handleDownloadWord = () => {
    const rowsHtml = worksheet.questions
      .map((q, idx) => {
        const cleanSvg = sanitizeSvgMarkup(q.svgDiagram);
        const optsHtml =
          q.type === 'mcq' && q.options
            ? `<div style="margin-top:8px;">${q.options
                .map(
                  (o) =>
                    `<div style="margin:4px 0;"><strong>${escapeHtml(o.id)}.</strong> ${escapeHtml(o.textVi)}${
                      bilingual && o.textEn
                        ? ` <span style="color:#475569;">(${escapeHtml(o.textEn)})</span>`
                        : ''
                    }</div>`
                )
                .join('')}</div>`
            : `<p style="margin-top:8px;color:#475569;"><em>Đáp số: ...........................................</em></p>`;

        const answerHtml = includeAnswers
          ? `<div style="margin-top:10px;padding:8px 12px;background:#f0f9ff;border:1px solid #bae6fd;border-radius:6px;">
              <strong>Đáp án:</strong> ${escapeHtml(
                q.type === 'mcq'
                  ? q.correctOption || ''
                  : q.acceptableAnswers?.[0] || ''
              )}<br/>
              <span>${escapeHtml(q.explanationVi)}</span>
            </div>`
          : '';

        return `<div style="margin-bottom:20px;padding-bottom:14px;border-bottom:1px solid #e2e8f0;">
          <p style="margin:0 0 6px 0;"><strong>Câu ${idx + 1}:</strong> ${escapeHtml(q.promptVi)}</p>
          ${
            bilingual && q.promptEn
              ? `<p style="margin:0 0 6px 0;color:#475569;font-size:13px;">${escapeHtml(q.promptEn)}</p>`
              : ''
          }
          ${cleanSvg ? `<div style="margin:8px 0;max-width:340px;">${cleanSvg}</div>` : ''}
          ${optsHtml}
          ${answerHtml}
        </div>`;
      })
      .join('');

    const docHtml = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(worksheet.titleVi)}</title>
</head>
<body style="font-family:Arial,sans-serif;color:#0f172a;max-width:760px;margin:24px auto;line-height:1.5;">
  <h2 style="margin:0 0 4px 0;color:#0369a1;">Toán tư duy tiểu học – Phiếu bài tập theo chủ đề</h2>
  <h3 style="margin:0 0 6px 0;">${escapeHtml(topicMeta.nameVi)} (${escapeHtml(topicMeta.nameEn)}) · ${escapeHtml(gradeLabel)}</h3>
  <p style="margin:0 0 18px 0;font-size:13px;color:#475569;">Nguồn trích xuất &amp; bài tập tương tự từ: ${escapeHtml(worksheet.sourcePdfTitle)}</p>
  ${rowsHtml}
</body>
</html>`;

    const blob = new Blob(['\uFEFF', docHtml], {
      type: 'application/msword;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `phieu_bai_tap_${worksheet.topic}_khoi_${worksheet.grade}.doc`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Phiếu bài tập theo chủ đề"
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full max-h-[90vh] flex flex-col shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-sky-700">
              {gradeLabel} · {topicMeta.nameVi} ({topicMeta.nameEn})
            </p>
            <h3 className="font-display text-lg font-bold text-slate-900 truncate">
              {worksheet.titleVi}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onRegenerateAi && (
              <button
                type="button"
                disabled={regenerating}
                onClick={onRegenerateAi}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg cursor-pointer disabled:opacity-60"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{regenerating ? 'Đang trích tạo...' : 'Tạo bộ tương tự mới (AI)'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleDownloadWord}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Tải file Word (.doc)</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>In / Xuất PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Display Options Bar */}
        <div className="px-6 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-5 text-xs font-medium text-slate-700">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeAnswers}
              onChange={(e) => setIncludeAnswers(e.target.checked)}
              className="rounded border-slate-300 text-sky-600"
            />
            <span>Kèm đáp án &amp; lời giải chi tiết</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={bilingual}
              onChange={(e) => setBilingual(e.target.checked)}
              className="rounded border-slate-300 text-sky-600"
            />
            <span>Hiển thị Song ngữ Anh – Việt</span>
          </label>
        </div>

        {/* Printable Sheet Content */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-white">
          <div className="print-worksheet-sheet space-y-6">
            <div className="pb-4 border-b border-slate-200">
              <p className="text-xs font-semibold text-sky-700">
                Toán tư duy tiểu học · Phiếu bài tập tương tự theo chủ đề
              </p>
              <h2 className="font-display text-xl font-bold text-slate-900 mt-1">
                {topicMeta.nameVi} ({topicMeta.nameEn}) — {gradeLabel}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Nguồn trích xuất &amp; phát triển bài tập tương tự: {worksheet.sourcePdfTitle}
                {worksheet.generatedByAi ? ' · Tạo mới bằng AI' : ''}
              </p>
            </div>

            {worksheet.questions.length === 0 ? (
              <p className="text-sm text-slate-600">
                Chưa có bài tập cho chủ đề này. Hãy nhấn &ldquo;Tạo bộ tương tự mới (AI)&rdquo; để trích xuất trực tiếp từ tài liệu PDF!
              </p>
            ) : (
              <div className="space-y-6">
                {worksheet.questions.map((q, idx) => {
                  const cleanSvg = sanitizeSvgMarkup(q.svgDiagram);
                  return (
                    <div
                      key={q.id}
                      className="pb-5 border-b border-slate-100 last:border-b-0 space-y-3"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-900 whitespace-pre-line">
                          Câu {idx + 1}. {q.promptVi}
                        </p>
                        {bilingual && q.promptEn && (
                          <p className="text-xs text-slate-600 mt-1 whitespace-pre-line">{q.promptEn}</p>
                        )}
                      </div>

                      {cleanSvg && (
                        <div
                          className="max-w-xs rounded-lg border border-slate-100 p-2 bg-slate-50"
                          dangerouslySetInnerHTML={{ __html: cleanSvg }}
                        />
                      )}

                      {q.type === 'mcq' && q.options ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                          {q.options.map((opt) => (
                            <div
                              key={opt.id}
                              className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200"
                            >
                              <span className="font-bold mr-1.5">{opt.id}.</span>
                              <span>{opt.textVi}</span>
                              {bilingual && opt.textEn && (
                                <span className="text-xs text-slate-500 ml-1">
                                  ({opt.textEn})
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 italic">
                          Phần tự luận — Đáp số: .............................................
                        </p>
                      )}

                      {includeAnswers && (
                        <div className="p-3 rounded-lg bg-sky-50/70 border border-sky-200 text-xs text-slate-800 space-y-1">
                          <p className="font-bold text-sky-900">
                            Đáp án đúng:{' '}
                            {q.type === 'mcq'
                              ? q.correctOption
                              : q.acceptableAnswers?.[0] ?? ''}
                          </p>
                          <p>{q.explanationVi}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
