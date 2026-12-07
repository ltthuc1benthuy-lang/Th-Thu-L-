import { useEffect, useState } from 'react';
import { Download, Loader2, X } from 'lucide-react';
import type { PdfDocument } from '../types.ts';
import { formatGradeLabel } from '../constants.ts';
import { fetchPdfBlobUrl } from '../utils/api.ts';

interface PdfViewerModalProps {
  token: string;
  pdf: PdfDocument | null;
  onClose: () => void;
}

export function PdfViewerModal({ token, pdf, onClose }: PdfViewerModalProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!pdf) {
      setBlobUrl(null);
      return;
    }
    let activeUrl: string | null = null;
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchPdfBlobUrl(token, pdf.id)
      .then((url) => {
        if (cancelled) {
          URL.revokeObjectURL(url);
          return;
        }
        activeUrl = url;
        setBlobUrl(url);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Không thể mở tài liệu PDF.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      if (activeUrl) {
        URL.revokeObjectURL(activeUrl);
      }
    };
  }, [pdf, token]);

  if (!pdf) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Trình xem tài liệu PDF"
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 max-w-5xl w-full h-[88vh] flex flex-col shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h3 className="font-display text-base font-semibold text-slate-900 truncate">
              {pdf.title}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {formatGradeLabel(pdf.grade)} · {pdf.fileName}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {blobUrl && (
              <a
                href={blobUrl}
                download={pdf.fileName}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Tải về PDF</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-slate-100 relative">
          {loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-600">
              <Loader2 className="w-6 h-6 animate-spin text-sky-600" />
              <span className="text-sm">Đang tải tài liệu PDF...</span>
            </div>
          )}
          {error && (
            <div className="absolute inset-0 flex items-center justify-center p-6">
              <p className="text-sm text-red-600 bg-white px-4 py-3 rounded-lg border border-red-200">
                {error}
              </p>
            </div>
          )}
          {blobUrl && !loading && !error && (
            <iframe
              src={blobUrl}
              title={pdf.title}
              className="w-full h-full border-0"
            />
          )}
        </div>
      </div>
    </div>
  );
}
