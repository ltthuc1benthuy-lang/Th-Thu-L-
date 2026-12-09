import { useEffect, useState, type FormEvent } from 'react';
import { Sparkles, UserCheck, X } from 'lucide-react';
import { GRADES, formatGradeFullLabel, formatGradeLabel } from '../constants.ts';
import type { Grade } from '../types.ts';

interface StudentIdentityModalProps {
  open: boolean;
  initialName?: string;
  initialGrade?: Grade;
  title?: string;
  subtitle?: string;
  allowClose?: boolean;
  onClose?: () => void;
  onSave: (data: { fullName: string; grade: Grade }) => void;
}

export function StudentIdentityModal({
  open,
  initialName = '',
  initialGrade = 1,
  title = 'Chào bạn nhỏ! Nhập tên để bắt đầu nhé',
  subtitle = 'Thông tin giúp lưu điểm vào Bảng xếp hạng và tham gia Góc Hỏi - Đáp.',
  allowClose = true,
  onClose,
  onSave,
}: StudentIdentityModalProps) {
  const [fullName, setFullName] = useState(initialName);
  const [grade, setGrade] = useState<Grade>(initialGrade);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setFullName(initialName);
      setGrade(initialGrade);
      setError(null);
    }
  }, [open, initialName, initialGrade]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = fullName.trim();
    if (cleaned.length < 2) {
      setError('Em hãy nhập Họ và tên (ít nhất 2 ký tự) nhé!');
      return;
    }
    setError(null);
    onSave({ fullName: cleaned, grade });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => allowClose && onClose?.()}
      role="dialog"
      aria-modal="true"
      aria-label="Thông tin học sinh"
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 sm:p-8 shadow-xl space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-sky-700 inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Định danh nhanh · Không cần mật khẩu</span>
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
              {title}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">{subtitle}</p>
          </div>
          {allowClose && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="quick-player-name"
              className="block text-sm font-bold text-slate-800 mb-2"
            >
              1. Họ và tên của em
            </label>
            <input
              id="quick-player-name"
              type="text"
              autoFocus
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ví dụ: Nguyễn Minh An"
              maxLength={60}
              className="w-full px-4 py-3 text-base font-semibold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 bg-slate-50/40"
              required
            />
          </div>

          <div>
            <span className="block text-sm font-bold text-slate-800 mb-2">
              2. Chọn Khối / Lớp của em
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {GRADES.map((g) => {
                const active = grade === g;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGrade(g)}
                    className={`py-3 px-3 rounded-xl border text-sm font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                        : 'bg-white text-slate-800 border-slate-200 hover:border-sky-300 hover:bg-sky-50/60'
                    }`}
                  >
                    {g === 0 ? formatGradeFullLabel(g) : formatGradeLabel(g)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            {allowClose && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                Để sau
              </button>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-colors cursor-pointer"
            >
              <UserCheck className="w-4 h-4" aria-hidden="true" />
              <span>Lưu &amp; Tiếp tục</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
