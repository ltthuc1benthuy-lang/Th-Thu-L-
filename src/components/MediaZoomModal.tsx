import { X } from 'lucide-react';
import { isSafeMediaUrl, sanitizeSvgMarkup } from '../utils/svgSafety.ts';

interface MediaZoomModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  svgDiagram?: string;
  imageUrl?: string;
}

export function MediaZoomModal({
  open,
  onClose,
  title,
  svgDiagram,
  imageUrl,
}: MediaZoomModalProps) {
  if (!open) return null;

  const cleanSvg = sanitizeSvgMarkup(svgDiagram);
  const validImg = imageUrl && isSafeMediaUrl(imageUrl) ? imageUrl : '';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Phóng to hình ảnh minh họa"
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <h3 className="font-display text-lg font-semibold text-slate-900">
            {title || 'Hình minh họa phóng to'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 flex items-center justify-center bg-slate-50 rounded-xl p-6 max-h-[75vh] overflow-auto">
          {validImg ? (
            <img
              src={validImg}
              alt={title || 'Hình minh họa'}
              referrerPolicy="no-referrer"
              className="max-w-full max-h-[65vh] object-contain rounded-lg"
            />
          ) : cleanSvg ? (
            <div
              className="w-full max-w-2xl"
              dangerouslySetInnerHTML={{ __html: cleanSvg }}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
