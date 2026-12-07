import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Eraser, PenTool, RotateCcw, Trash2, Check } from 'lucide-react';

interface ScratchpadCanvasProps {
  onAttachSketch?: (dataUrl: string) => void;
  attachLabel?: string;
}

const PEN_COLORS = [
  { id: 'slate', hex: '#0F172A', label: 'Đen mực' },
  { id: 'cobalt', hex: '#0284C7', label: 'Xanh dương' },
  { id: 'coral', hex: '#DC2626', label: 'Đỏ' },
  { id: 'emerald', hex: '#059669', label: 'Xanh lá' },
  { id: 'amber', hex: '#D97706', label: 'Vàng cam' },
];

export function ScratchpadCanvas({
  onAttachSketch,
  attachLabel = 'Đính kèm hình nháp vào bài tự luận',
}: ScratchpadCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [color, setColor] = useState('#0284C7');
  const [lineWidth, setLineWidth] = useState(3);
  const [isDrawing, setIsDrawing] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [attachedFlash, setAttachedFlash] = useState(false);

  const resetCanvasToGrid = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#F1F5F9';
    ctx.lineWidth = 1;
    for (let x = 24; x < w; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 24; y < h; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    resetCanvasToGrid(ctx, canvas.width, canvas.height);
    setHistory([canvas.toDataURL('image/png')]);
  }, []);

  const getCoords = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const { x, y } = getCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = tool === 'eraser' ? '#FFFFFF' : color;
    ctx.lineWidth = tool === 'eraser' ? 18 : lineWidth;
    setIsDrawing(true);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const snap = canvas.toDataURL('image/png');
    setHistory((prev) => [...prev.slice(-15), snap]);
  };

  const handleUndo = () => {
    if (history.length <= 1) return;
    const next = history.slice(0, -1);
    const prevSnap = next[next.length - 1];
    setHistory(next);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !prevSnap) return;
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
    };
    img.src = prevSnap;
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    resetCanvasToGrid(ctx, canvas.width, canvas.height);
    setHistory([canvas.toDataURL('image/png')]);
  };

  const handleAttach = () => {
    if (!onAttachSketch || !canvasRef.current) return;
    onAttachSketch(canvasRef.current.toDataURL('image/png'));
    setAttachedFlash(true);
    setTimeout(() => setAttachedFlash(false), 1800);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col">
      <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTool('pen')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              tool === 'pen'
                ? 'bg-sky-600 text-white'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            <span>Bút vẽ</span>
          </button>
          <button
            type="button"
            onClick={() => setTool('eraser')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              tool === 'eraser'
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Eraser className="w-3.5 h-3.5" />
            <span>Tẩy</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {PEN_COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setColor(c.hex);
                setTool('pen');
              }}
              aria-label={c.label}
              className={`w-5 h-5 rounded-full transition-transform cursor-pointer ${
                tool === 'pen' && color === c.hex
                  ? 'ring-2 ring-offset-2 ring-slate-900 scale-110'
                  : 'hover:scale-105'
              }`}
              style={{ backgroundColor: c.hex }}
            />
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <select
            aria-label="Độ dày nét vẽ"
            value={lineWidth}
            onChange={(e) => setLineWidth(Number(e.target.value))}
            className="text-xs border border-slate-200 rounded-md px-2 py-1 bg-white text-slate-700"
          >
            <option value={2}>Mảnh</option>
            <option value={3}>Vừa</option>
            <option value={6}>Đậm</option>
          </select>
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length <= 1}
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg disabled:opacity-40 cursor-pointer"
            title="Hoàn tác"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="p-1.5 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
            title="Xóa toàn bộ bảng nháp"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="p-2 bg-slate-50">
        <canvas
          ref={canvasRef}
          width={560}
          height={360}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="w-full h-auto bg-white rounded-lg border border-slate-200 touch-none cursor-crosshair"
        />
      </div>

      {onAttachSketch && (
        <div className="px-4 py-2.5 border-t border-slate-100 bg-white flex items-center justify-between gap-2">
          <span className="text-xs text-slate-500">
            Vẽ sơ đồ hoặc tính nhẩm trực tiếp trên bảng
          </span>
          <button
            type="button"
            onClick={handleAttach}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{attachedFlash ? 'Đã đính kèm hình nháp!' : attachLabel}</span>
          </button>
        </div>
      )}
    </div>
  );
}
