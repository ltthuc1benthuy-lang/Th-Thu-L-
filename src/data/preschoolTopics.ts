import type { CompetencyLevel, OptionId, Question, TopicId } from '../types.ts';

const OPTION_IDS: readonly OptionId[] = ['A', 'B', 'C', 'D'] as const;

export const PRESCHOOL_CALC_FORMS_BY_LEVEL: Record<
  CompetencyLevel,
  { vi: [string, string]; en: [string, string] }
> = {
  1: {
    vi: ['Thêm vào (Phạm vi 1–5)', 'Bớt đi (Phạm vi 1–5)'],
    en: ['Adding Within 1–5', 'Taking Away Within 1–5'],
  },
  2: {
    vi: ['Đếm hình trực quan (1–10)', 'Thêm bớt với tranh (1–5)'],
    en: ['Picture Counting (1–10)', 'Visual Add & Take Away (1–5)'],
  },
  3: {
    vi: ['Vui tính nhẩm (Phạm vi 1–5)', 'Đếm hình & Điền số (1–5)'],
    en: ['Mental Count (1–5)', 'Count & Write Number (1–5)'],
  },
  4: {
    vi: ['Thêm mấy để đủ 5?', 'Thử thách thêm bớt tranh (1–5)'],
    en: ['Make 5 Visually', 'Picture Add & Subtract (1–5)'],
  },
};

export const PRESCHOOL_THINKING_FORMS: Record<
  Exclude<TopicId, 'calculations'>,
  { vi: [string, string]; en: [string, string] }
> = {
  logic: {
    vi: ['Quy luật xen kẽ 2 hình', 'Tìm hình khác biệt'],
    en: ['2-Item Alternating Pattern', 'Odd One Out'],
  },
  arithmetic: {
    vi: ['Đếm đồ vật (1–5)', 'So sánh & Đếm tiếp (1–5)'],
    en: ['Count Objects (1–5)', 'Compare & Next Number (1–5)'],
  },
  number_theory: {
    vi: ['Số lớn hơn – Số bé hơn (1–5)', 'Nhiều hơn – Ít hơn (1–5)'],
    en: ['Bigger & Smaller (1–5)', 'More & Less (1–5)'],
  },
  geometry: {
    vi: ['Hình tròn, Vuông, Tam giác', 'So sánh To – Nhỏ & Cao – Thấp'],
    en: ['Circle, Square & Triangle', 'Big–Small & Tall–Short'],
  },
  combinatorics: {
    vi: ['Ghép đôi tương ứng', 'Mỗi bạn một món (1–5)'],
    en: ['Simple 1-to-1 Matching', 'One Each Counting (1–5)'],
  },
};

export const PRESCHOOL_TOPIC_NAMES: Record<
  TopicId,
  { nameVi: string; nameEn: string }
> = {
  calculations: { nameVi: 'Thêm & Bớt (1–5)', nameEn: 'Add & Subtract (1–5)' },
  logic: { nameVi: 'Tư duy logic', nameEn: 'Preschool Logic' },
  arithmetic: { nameVi: 'Đếm số (1–5)', nameEn: 'Counting (1–5)' },
  number_theory: {
    nameVi: 'Nhiều – Ít & Lớn – Bé (1–5)',
    nameEn: 'More – Less & Compare (1–5)',
  },
  geometry: { nameVi: 'Hình cơ bản & To – Nhỏ', nameEn: 'Basic Shapes & Sizes' },
  combinatorics: { nameVi: 'Ghép đôi tương ứng', nameEn: 'Simple Matching' },
};

// =========================================================================
// CLEAN PRESCHOOL SVG ILLUSTRATIONS (NO SCRIPTS, SAFE FOR SANITIZER)
// =========================================================================

type BasicShapeKind = 'circle' | 'square' | 'triangle' | 'star';

function renderSvgShape(
  kind: BasicShapeKind,
  cx: number,
  cy: number,
  size: number,
  fill: string,
  stroke = '#0F172A'
): string {
  if (kind === 'circle') {
    return `<circle cx="${cx}" cy="${cy}" r="${size}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
  }
  if (kind === 'square') {
    const x = Math.round(cx - size);
    const y = Math.round(cy - size);
    const w = Math.round(size * 2);
    return `<rect x="${x}" y="${y}" width="${w}" height="${w}" rx="5" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
  }
  if (kind === 'triangle') {
    const topY = Math.round(cy - size);
    const botY = Math.round(cy + size);
    const leftX = Math.round(cx - size);
    const rightX = Math.round(cx + size);
    return `<polygon points="${cx},${topY} ${leftX},${botY} ${rightX},${botY}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
  }
  // 5-point star
  const outer = size;
  const inner = Math.round(size * 0.45);
  const pts: string[] = [];
  for (let k = 0; k < 10; k += 1) {
    const angle = (-Math.PI / 2) + (k * Math.PI) / 5;
    const r = k % 2 === 0 ? outer : inner;
    pts.push(`${Math.round(cx + r * Math.cos(angle))},${Math.round(cy + r * Math.sin(angle))}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
}

function makePreschoolCountSvg(
  count: number,
  kind: BasicShapeKind,
  fill: string,
  bg = '#F0FDF4'
): string {
  const safeCount = Math.max(1, Math.min(10, count));
  const perRow = safeCount <= 5 ? safeCount : 5;
  const rows = safeCount <= 5 ? 1 : 2;
  const height = rows === 1 ? 110 : 160;
  const width = 360;
  const items: string[] = [];

  for (let idx = 0; idx < safeCount; idx += 1) {
    const row = Math.floor(idx / 5);
    const col = idx % 5;
    const rowCount = row === 0 ? perRow : safeCount - 5;
    const spacing = Math.min(64, Math.floor(300 / Math.max(1, rowCount)));
    const startX = Math.round((width - (rowCount - 1) * spacing) / 2);
    const cx = startX + col * spacing;
    const cy = rows === 1 ? 55 : row === 0 ? 50 : 112;
    items.push(renderSvgShape(kind, cx, cy, 18, fill));
  }

  return `<svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto"><rect width="${width}" height="${height}" rx="14" fill="${bg}"/>${items.join('')}</svg>`;
}

function makePreschoolSingleShapeSvg(
  kind: BasicShapeKind,
  fill: string,
  bg = '#F8FAFC'
): string {
  return `<svg viewBox="0 0 280 140" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto"><rect width="280" height="140" rx="14" fill="${bg}"/>${renderSvgShape(kind, 140, 70, 42, fill)}</svg>`;
}

function makePreschoolOddOneSvg(
  items: Array<{ kind: BasicShapeKind; fill: string; size: number; label: string }>,
  bg = '#EFF6FF'
): string {
  const width = 360;
  const height = 140;
  const step = Math.floor(width / items.length);
  const shapes = items
    .map((item, idx) => {
      const cx = Math.round(step * idx + step / 2);
      const cy = 58;
      return `${renderSvgShape(item.kind, cx, cy, item.size, item.fill)}<text x="${cx}" y="122" text-anchor="middle" font-size="16" font-weight="700" fill="#1E293B">${item.label}</text>`;
    })
    .join('');

  return `<svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto"><rect width="${width}" height="${height}" rx="14" fill="${bg}"/>${shapes}</svg>`;
}

function makePreschoolMixedShapesSvg(
  shapesList: Array<{ kind: BasicShapeKind; fill: string }>,
  bg = '#F8FAFC'
): string {
  const width = 360;
  const height = 130;
  const n = Math.min(6, shapesList.length);
  const spacing = Math.floor(310 / Math.max(1, n));
  const startX = Math.round((width - (n - 1) * spacing) / 2);
  const rendered = shapesList
    .slice(0, n)
    .map((s, idx) => renderSvgShape(s.kind, startX + idx * spacing, 65, 20, s.fill))
    .join('');
  return `<svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto"><rect width="${width}" height="${height}" rx="14" fill="${bg}"/>${rendered}</svg>`;
}

function makePreschoolSizeSvg(
  mode: 'height' | 'size',
  items: Array<{ val: number; fill: string; label: string }>,
  bg = '#FFFBEB'
): string {
  const width = 360;
  const height = 155;
  const step = Math.floor(width / items.length);

  if (mode === 'height') {
    const bars = items
      .map((item, idx) => {
        const cx = Math.round(step * idx + step / 2);
        const h = item.val;
        const w = 32;
        const x = cx - w / 2;
        const y = 115 - h;
        return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${item.fill}" stroke="#0F172A" stroke-width="2"/><text x="${cx}" y="140" text-anchor="middle" font-size="16" font-weight="700" fill="#1E293B">${item.label}</text>`;
      })
      .join('');
    return `<svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto"><rect width="${width}" height="${height}" rx="14" fill="${bg}"/><line x1="25" y1="115" x2="335" y2="115" stroke="#94A3B8" stroke-width="3" stroke-linecap="round"/>${bars}</svg>`;
  }

  const circles = items
    .map((item, idx) => {
      const cx = Math.round(step * idx + step / 2);
      const r = item.val;
      const cy = 62;
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${item.fill}" stroke="#0F172A" stroke-width="2"/><text x="${cx}" y="136" text-anchor="middle" font-size="16" font-weight="700" fill="#1E293B">${item.label}</text>`;
    })
    .join('');

  return `<svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto"><rect width="${width}" height="${height}" rx="14" fill="${bg}"/>${circles}</svg>`;
}

function makePreschoolDotCompareSvg(
  countA: number,
  countB: number,
  fillA = '#EF4444',
  fillB = '#0284C7'
): string {
  const drawDots = (count: number, boxX: number, fill: string) => {
    const n = Math.max(1, Math.min(5, count));
    const dots: string[] = [];
    for (let i = 0; i < n; i += 1) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const cx = boxX + 34 + col * 38;
      const cy = 50 + row * 34;
      dots.push(`<circle cx="${cx}" cy="${cy}" r="12" fill="${fill}" stroke="#0F172A" stroke-width="1.5"/>`);
    }
    return dots.join('');
  };

  return `<svg viewBox="0 0 360 140" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto"><rect width="360" height="140" rx="14" fill="#F8FAFC"/><rect x="18" y="18" width="146" height="94" rx="12" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/><rect x="196" y="18" width="146" height="94" rx="12" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>${drawDots(countA, 18, fillA)}${drawDots(countB, 196, fillB)}<text x="91" y="131" text-anchor="middle" font-size="15" font-weight="700" fill="#0F172A">Khay A</text><text x="269" y="131" text-anchor="middle" font-size="15" font-weight="700" fill="#0F172A">Khay B</text></svg>`;
}

// =========================================================================
// QUESTION BUILDERS STRICTLY BOUNDED FOR 4-5 YEAR OLDS
// =========================================================================

function makePreMcq(params: {
  id: string;
  promptVi: string;
  promptEn: string;
  correctVi: string;
  correctEn: string;
  wrongs: Array<[string, string]>;
  explanationVi: string;
  explanationEn: string;
  points: number;
  rotateIdx: number;
  svgDiagram?: string;
}): Question {
  const seen = new Set<string>([params.correctVi.trim()]);
  const uniqueWrongs: Array<[string, string]> = [];

  for (const [wVi, wEn] of params.wrongs) {
    const key = wVi.trim();
    if (!seen.has(key)) {
      seen.add(key);
      uniqueWrongs.push([wVi, wEn]);
    }
    if (uniqueWrongs.length === 3) break;
  }

  let fallback = 1;
  while (uniqueWrongs.length < 3) {
    const cand = `${fallback}`;
    if (!seen.has(cand)) {
      seen.add(cand);
      uniqueWrongs.push([cand, cand]);
    }
    fallback += 1;
  }

  const slot = ((params.rotateIdx % 4) + 4) % 4;
  const combined: Array<[string, string]> = [];
  let wIdx = 0;
  for (let i = 0; i < 4; i += 1) {
    if (i === slot) {
      combined.push([params.correctVi, params.correctEn]);
    } else {
      combined.push(uniqueWrongs[wIdx]);
      wIdx += 1;
    }
  }

  return {
    id: params.id,
    type: 'mcq',
    promptVi: params.promptVi,
    promptEn: params.promptEn,
    svgDiagram: params.svgDiagram,
    options: OPTION_IDS.map((oid, idx) => ({
      id: oid,
      textVi: combined[idx][0],
      textEn: combined[idx][1],
    })),
    correctOption: OPTION_IDS[slot],
    explanationVi: params.explanationVi,
    explanationEn: params.explanationEn,
    points: params.points,
  };
}

function makePreNumMcq(params: {
  id: string;
  promptVi: string;
  promptEn: string;
  answer: number;
  maxVal?: number;
  emoji?: string;
  explanationVi: string;
  explanationEn: string;
  points: number;
  rotateIdx: number;
  svgDiagram?: string;
}): Question {
  const maxN = params.maxVal ?? 5;
  const ans = Math.max(1, Math.min(maxN, Math.round(params.answer)));
  const suffix = params.emoji ? ` ${params.emoji}` : '';

  const candidates: number[] = [];
  for (const delta of [-1, 1, 2, -2, 3, -3, 4]) {
    const v = ans + delta;
    if (v >= 1 && v <= maxN && v !== ans && !candidates.includes(v)) {
      candidates.push(v);
    }
  }
  for (let v = 1; v <= maxN && candidates.length < 3; v += 1) {
    if (v !== ans && !candidates.includes(v)) {
      candidates.push(v);
    }
  }

  return makePreMcq({
    id: params.id,
    promptVi: params.promptVi,
    promptEn: params.promptEn,
    correctVi: `${ans}${suffix}`,
    correctEn: `${ans}${suffix}`,
    wrongs: candidates.slice(0, 3).map((v) => [`${v}${suffix}`, `${v}${suffix}`]),
    explanationVi: params.explanationVi,
    explanationEn: params.explanationEn,
    points: params.points,
    rotateIdx: params.rotateIdx,
    svgDiagram: params.svgDiagram,
  });
}

function makePreEssay(params: {
  id: string;
  promptVi: string;
  promptEn: string;
  acceptableAnswers: string[];
  explanationVi: string;
  explanationEn: string;
  points: number;
  svgDiagram?: string;
}): Question {
  return {
    id: params.id,
    type: 'essay',
    promptVi: params.promptVi,
    promptEn: params.promptEn,
    svgDiagram: params.svgDiagram,
    acceptableAnswers: params.acceptableAnswers,
    explanationVi: params.explanationVi,
    explanationEn: params.explanationEn,
    points: params.points,
  };
}

function repeatEmoji(emoji: string, count: number): string {
  return Array.from({ length: count }, () => emoji).join(' ');
}

const PRE_ITEMS: Array<{
  emoji: string;
  vi: string;
  en: string;
  color: string;
  kind: BasicShapeKind;
}> = [
  { emoji: '🍎', vi: 'quả táo', en: 'apples', color: '#EF4444', kind: 'circle' },
  { emoji: '🍌', vi: 'quả chuối', en: 'bananas', color: '#FACC15', kind: 'circle' },
  { emoji: '🍓', vi: 'quả dâu', en: 'strawberries', color: '#F43F5E', kind: 'circle' },
  { emoji: '🐥', vi: 'chú vịt', en: 'ducks', color: '#F59E0B', kind: 'circle' },
  { emoji: '🌸', vi: 'bông hoa', en: 'flowers', color: '#EC4899', kind: 'circle' },
  { emoji: '🎈', vi: 'bóng bay', en: 'balloons', color: '#0284C7', kind: 'circle' },
  { emoji: '🍪', vi: 'chiếc bánh', en: 'cookies', color: '#D97706', kind: 'square' },
  { emoji: '⭐', vi: 'ngôi sao', en: 'stars', color: '#EAB308', kind: 'star' },
  { emoji: '🐱', vi: 'chú mèo', en: 'cats', color: '#FB923C', kind: 'circle' },
  { emoji: '🐟', vi: 'chú cá', en: 'fish', color: '#0EA5E9', kind: 'triangle' },
];

// =========================================================================
// PRESCHOOL CALCULATIONS (ADD / TAKE AWAY IN 1–5, COUNTING UP TO 10)
// =========================================================================
export function generatePreschoolCalculationsQuestions(
  level: CompetencyLevel,
  formIdx: 0 | 1,
  baseId: string
): Question[] {
  const qs: Question[] = [];
  const pts = level === 4 ? 15 : 10;

  const addPairs: Array<[number, number]> = [
    [1, 1], [2, 1], [1, 2], [2, 2], [3, 1],
    [1, 3], [3, 2], [2, 3], [4, 1], [1, 4],
  ];
  const subPairs: Array<[number, number]> = [
    [2, 1], [3, 1], [3, 2], [4, 1], [4, 2],
    [4, 3], [5, 1], [5, 2], [5, 3], [5, 4],
  ];

  // Level 1 Form 0: Thêm vào (1-5)
  if (level === 1 && formIdx === 0) {
    for (let i = 0; i < 10; i += 1) {
      const [a, b] = addPairs[i];
      const ans = a + b;
      const item = PRE_ITEMS[i % PRE_ITEMS.length];
      qs.push(
        makePreNumMcq({
          id: `${baseId}-q${i + 1}`,
          promptVi: `Có ${a} ${item.emoji}, thêm vào ${b} ${item.emoji}. Tất cả có mấy ${item.emoji}?\n${repeatEmoji(item.emoji, a)}  +  ${repeatEmoji(item.emoji, b)}  = ?`,
          promptEn: `${a} ${item.emoji} plus ${b} ${item.emoji}. How many in all?`,
          answer: ans,
          maxVal: 5,
          emoji: item.emoji,
          explanationVi: `${a} thêm ${b} bằng ${ans} ${item.vi}.`,
          explanationEn: `${a} + ${b} = ${ans}.`,
          points: pts,
          rotateIdx: i,
        })
      );
    }
    return qs;
  }

  // Level 1 Form 1: Bớt đi (1-5)
  if (level === 1 && formIdx === 1) {
    for (let i = 0; i < 10; i += 1) {
      const [a, b] = subPairs[i];
      const ans = a - b;
      const item = PRE_ITEMS[(i + 2) % PRE_ITEMS.length];
      qs.push(
        makePreNumMcq({
          id: `${baseId}-q${i + 1}`,
          promptVi: `Có ${a} ${item.emoji}, bớt đi ${b} ${item.emoji}. Còn lại mấy ${item.emoji}?\n${repeatEmoji(item.emoji, a)}  (bớt ${b})`,
          promptEn: `${a} ${item.emoji}, take away ${b} ${item.emoji}. How many left?`,
          answer: ans,
          maxVal: 5,
          emoji: item.emoji,
          explanationVi: `${a} bớt ${b} còn ${ans} ${item.vi}.`,
          explanationEn: `${a} - ${b} = ${ans}.`,
          points: pts,
          rotateIdx: i + 1,
        })
      );
    }
    return qs;
  }

  // Level 2 Form 0: Đếm hình trực quan (1-10)
  if (level === 2 && formIdx === 0) {
    const counts = [3, 4, 5, 6, 7, 8, 9, 10, 6, 8];
    for (let i = 0; i < 10; i += 1) {
      const cnt = counts[i];
      const item = PRE_ITEMS[i % PRE_ITEMS.length];
      qs.push(
        makePreNumMcq({
          id: `${baseId}-q${i + 1}`,
          promptVi: `Bé hãy đếm xem có tất cả mấy ${item.vi} ${item.emoji}?\n${repeatEmoji(item.emoji, cnt)}`,
          promptEn: `Count all the ${item.en} ${item.emoji}. How many?`,
          answer: cnt,
          maxVal: 10,
          emoji: item.emoji,
          explanationVi: `Đếm lần lượt từ 1 đến ${cnt}, có tất cả ${cnt} ${item.vi}.`,
          explanationEn: `Counting gives ${cnt} ${item.en}.`,
          points: pts,
          rotateIdx: i + 2,
          svgDiagram: makePreschoolCountSvg(cnt, item.kind, item.color),
        })
      );
    }
    return qs;
  }

  // Level 2 Form 1: Thêm & Bớt với tranh (1-5)
  if (level === 2 && formIdx === 1) {
    for (let i = 0; i < 10; i += 1) {
      const item = PRE_ITEMS[(i + 1) % PRE_ITEMS.length];
      if (i % 2 === 0) {
        const [a, b] = addPairs[i];
        const ans = a + b;
        qs.push(
          makePreNumMcq({
            id: `${baseId}-q${i + 1}`,
            promptVi: `Bé có ${a} ${item.emoji}, được tặng thêm ${b} ${item.emoji}.\nBé có tất cả mấy ${item.emoji}?`,
            promptEn: `You have ${a} ${item.emoji} and get ${b} ${item.emoji} more. How many in total?`,
            answer: ans,
            maxVal: 5,
            emoji: item.emoji,
            explanationVi: `${a} thêm ${b} bằng ${ans} ${item.vi}.`,
            explanationEn: `${a} + ${b} = ${ans}.`,
            points: pts,
            rotateIdx: i + 1,
            svgDiagram: makePreschoolCountSvg(ans, item.kind, item.color, '#EFF6FF'),
          })
        );
      } else {
        const [a, b] = subPairs[i];
        const ans = a - b;
        qs.push(
          makePreNumMcq({
            id: `${baseId}-q${i + 1}`,
            promptVi: `Trên đĩa có ${a} ${item.emoji}, bé ăn mất ${b} ${item.emoji}.\nCòn lại mấy ${item.emoji}?`,
            promptEn: `There are ${a} ${item.emoji} and you eat ${b} ${item.emoji}. How many left?`,
            answer: ans,
            maxVal: 5,
            emoji: item.emoji,
            explanationVi: `${a} bớt ${b} còn ${ans} ${item.vi}.`,
            explanationEn: `${a} - ${b} = ${ans}.`,
            points: pts,
            rotateIdx: i + 1,
            svgDiagram: makePreschoolCountSvg(a, item.kind, item.color, '#FFFBEB'),
          })
        );
      }
    }
    return qs;
  }

  // Level 3 (5 MCQ + 5 Essay): strictly 1-5, super simple emoji prompts
  if (level === 3) {
    for (let i = 0; i < 10; i += 1) {
      const id = `${baseId}-q${i + 1}`;
      const isEssay = i >= 5;
      const item = PRE_ITEMS[i % PRE_ITEMS.length];

      if (formIdx === 0) {
        if (i % 2 === 0) {
          const [a, b] = addPairs[i];
          const ans = a + b;
          const promptVi = `Bé có ${a} ${item.emoji}, thêm vào ${b} ${item.emoji}.\n${repeatEmoji(item.emoji, a)}  +  ${repeatEmoji(item.emoji, b)}  = ?`;
          const promptEn = `${a} ${item.emoji} + ${b} ${item.emoji} = ?`;
          const expVi = `${a} thêm ${b} là ${ans}.`;
          const expEn = `${a} + ${b} = ${ans}.`;
          if (isEssay) {
            qs.push(
              makePreEssay({
                id,
                promptVi,
                promptEn,
                acceptableAnswers: [String(ans), `${ans} ${item.vi}`],
                explanationVi: expVi,
                explanationEn: expEn,
                points: 15,
              })
            );
          } else {
            qs.push(
              makePreNumMcq({
                id,
                promptVi,
                promptEn,
                answer: ans,
                maxVal: 5,
                emoji: item.emoji,
                explanationVi: expVi,
                explanationEn: expEn,
                points: 10,
                rotateIdx: i,
              })
            );
          }
        } else {
          const [a, b] = subPairs[i];
          const ans = a - b;
          const promptVi = `Có ${a} ${item.emoji}, bớt đi ${b} ${item.emoji}.\nCòn lại mấy ${item.emoji}?`;
          const promptEn = `${a} ${item.emoji}, take away ${b} ${item.emoji}. How many left?`;
          const expVi = `${a} bớt ${b} còn ${ans}.`;
          const expEn = `${a} - ${b} = ${ans}.`;
          if (isEssay) {
            qs.push(
              makePreEssay({
                id,
                promptVi,
                promptEn,
                acceptableAnswers: [String(ans), `${ans} ${item.vi}`],
                explanationVi: expVi,
                explanationEn: expEn,
                points: 15,
              })
            );
          } else {
            qs.push(
              makePreNumMcq({
                id,
                promptVi,
                promptEn,
                answer: ans,
                maxVal: 5,
                emoji: item.emoji,
                explanationVi: expVi,
                explanationEn: expEn,
                points: 10,
                rotateIdx: i,
              })
            );
          }
        }
      } else {
        // Form 1: Đếm hình & Điền số (1-5)
        const cnt = 1 + (i % 5);
        const promptVi = `Đếm xem trong hình có mấy ${item.vi} ${item.emoji}?\n${repeatEmoji(item.emoji, cnt)}`;
        const promptEn = `How many ${item.en} ${item.emoji} are there?`;
        const expVi = `Đếm từng hình được ${cnt} ${item.vi}.`;
        const expEn = `There are ${cnt} ${item.en}.`;
        const svg = makePreschoolCountSvg(cnt, item.kind, item.color);
        if (isEssay) {
          qs.push(
            makePreEssay({
              id,
              promptVi,
              promptEn,
              acceptableAnswers: [String(cnt), `${cnt} ${item.vi}`],
              explanationVi: expVi,
              explanationEn: expEn,
              points: 15,
              svgDiagram: svg,
            })
          );
        } else {
          qs.push(
            makePreNumMcq({
              id,
              promptVi,
              promptEn,
              answer: cnt,
              maxVal: 5,
              emoji: item.emoji,
              explanationVi: expVi,
              explanationEn: expEn,
              points: 10,
              rotateIdx: i,
              svgDiagram: svg,
            })
          );
        }
      }
    }
    return qs;
  }

  // Level 4 (10 MCQ): Form 0 = Thêm mấy để đủ 5? | Form 1 = Thử thách thêm bớt tranh (1-5)
  for (let i = 0; i < 10; i += 1) {
    const id = `${baseId}-q${i + 1}`;
    const item = PRE_ITEMS[i % PRE_ITEMS.length];
    if (formIdx === 0) {
      const target = 5;
      const have = 1 + (i % 4); // 1..4
      const need = target - have; // 1..4
      qs.push(
        makePreNumMcq({
          id,
          promptVi: `Bé đang có ${have} ${item.emoji}. Thêm mấy ${item.emoji} nữa để đủ 5 ${item.emoji}?\n${repeatEmoji(item.emoji, have)}  +  ?  =  ${repeatEmoji(item.emoji, 5)}`,
          promptEn: `You have ${have} ${item.emoji}. How many more to make 5 ${item.emoji}?`,
          answer: need,
          maxVal: 5,
          emoji: item.emoji,
          explanationVi: `${have} thêm ${need} sẽ đủ 5 ${item.vi}.`,
          explanationEn: `${have} + ${need} = 5.`,
          points: 15,
          rotateIdx: i,
        })
      );
    } else {
      if (i % 2 === 0) {
        const start = 2 + (i % 2); // 2 or 3
        const add = 2;
        const sub = 1 + (i % 2);
        const ans = start + add - sub; // 3 or 4 (always 1..5)
        qs.push(
          makePreNumMcq({
            id,
            promptVi: `Có ${start} ${item.emoji}, thêm ${add} ${item.emoji} rồi bớt đi ${sub} ${item.emoji}.\nCòn lại mấy ${item.emoji}?`,
            promptEn: `${start} ${item.emoji}, add ${add} ${item.emoji}, then take away ${sub}. How many left?`,
            answer: ans,
            maxVal: 5,
            emoji: item.emoji,
            explanationVi: `${start} thêm ${add} bằng ${start + add}, bớt ${sub} còn ${ans}.`,
            explanationEn: `${start} + ${add} - ${sub} = ${ans}.`,
            points: 15,
            rotateIdx: i + 1,
            svgDiagram: makePreschoolCountSvg(ans, item.kind, item.color, '#EFF6FF'),
          })
        );
      } else {
        const a = 1 + (i % 3);
        const b = 5 - a;
        qs.push(
          makePreNumMcq({
            id,
            promptVi: `Đĩa bên trái có ${a} ${item.emoji}, đĩa bên phải có ${b} ${item.emoji}.\nTất cả có mấy ${item.emoji}?`,
            promptEn: `Left plate has ${a} ${item.emoji}, right plate has ${b} ${item.emoji}. How many in all?`,
            answer: a + b,
            maxVal: 5,
            emoji: item.emoji,
            explanationVi: `${a} thêm ${b} bằng ${a + b} ${item.vi}.`,
            explanationEn: `${a} + ${b} = ${a + b}.`,
            points: 15,
            rotateIdx: i + 1,
          })
        );
      }
    }
  }
  return qs;
}

// =========================================================================
// PRESCHOOL THINKING TOPICS (LOGIC, ARITHMETIC, COMPARE, GEOMETRY, MATCHING)
// =========================================================================
export function generatePreschoolThinkingQuestions(
  topic: Exclude<TopicId, 'calculations'>,
  level: CompetencyLevel,
  formIdx: 0 | 1,
  baseId: string
): Question[] {
  const qs: Question[] = [];
  const pts = level === 4 ? 15 : 10;

  const altPatterns: Array<{
    a: [string, string, string];
    b: [string, string, string];
    w1: [string, string];
    w2: [string, string];
  }> = [
    { a: ['🍎', '🍎 Táo', '🍎 Apple'], b: ['🍌', '🍌 Chuối', '🍌 Banana'], w1: ['🍇 Nho', '🍇 Grape'], w2: ['🍊 Cam', '🍊 Orange'] },
    { a: ['🐱', '🐱 Mèo', '🐱 Cat'], b: ['🐶', '🐶 Chó', '🐶 Dog'], w1: ['🐰 Thỏ', '🐰 Rabbit'], w2: ['🐥 Vịt', '🐥 Duck'] },
    { a: ['⭐', '⭐ Ngôi sao', '⭐ Star'], b: ['🌙', '🌙 Mặt trăng', '🌙 Moon'], w1: ['☀️ Mặt trời', '☀️ Sun'], w2: ['☁️ Đám mây', '☁️ Cloud'] },
    { a: ['🌸', '🌸 Hoa', '🌸 Flower'], b: ['🦋', '🦋 Bướm', '🦋 Butterfly'], w1: ['🐝 Ong', '🐝 Bee'], w2: ['🍀 Lá', '🍀 Leaf'] },
    { a: ['🚗', '🚗 Ô tô', '🚗 Car'], b: ['🚌', '🚌 Xe buýt', '🚌 Bus'], w1: ['🚲 Xe đạp', '🚲 Bike'], w2: ['✈️ Máy bay', '✈️ Plane'] },
    { a: ['🍓', '🍓 Dâu', '🍓 Strawberry'], b: ['🍉', '🍉 Dưa hấu', '🍉 Watermelon'], w1: ['🍍 Dứa', '🍍 Pineapple'], w2: ['🍒 Anh đào', '🍒 Cherry'] },
    { a: ['🐥', '🐥 Vịt', '🐥 Duck'], b: ['🐰', '🐰 Thỏ', '🐰 Rabbit'], w1: ['🐸 Ếch', '🐸 Frog'], w2: ['🐻 Gấu', '🐻 Bear'] },
    { a: ['⚽', '⚽ Bóng đá', '⚽ Soccer'], b: ['🏀', '🏀 Bóng rổ', '🏀 Basketball'], w1: ['🎈 Bóng bay', '🎈 Balloon'], w2: ['🎁 Hộp quà', '🎁 Gift'] },
    { a: ['🔴', '🔴 Hình tròn đỏ', '🔴 Red circle'], b: ['🟦', '🟦 Hình vuông xanh', '🟦 Blue square'], w1: ['🔺 Tam giác', '🔺 Triangle'], w2: ['⭐ Ngôi sao', '⭐ Star'] },
    { a: ['❤️', '❤️ Tim đỏ', '❤️ Red heart'], b: ['💛', '💛 Tim vàng', '💛 Yellow heart'], w1: ['💚 Tim xanh', '💚 Green heart'], w2: ['⭐ Ngôi sao', '⭐ Star'] },
  ];

  const matchPairs: Array<{
    who: string;
    whoName: string;
    whoEn: string;
    what: string;
    whatLabelVi: string;
    whatLabelEn: string;
    promptVi: string;
    promptEn: string;
  }> = [
    { who: '🐰', whoName: 'Thỏ', whoEn: 'Rabbit', what: '🥕', whatLabelVi: '🥕 Cà rốt', whatLabelEn: '🥕 Carrot', promptVi: 'Bạn Thỏ 🐰 thích ăn gì nhất?', promptEn: 'What does the Rabbit 🐰 eat?' },
    { who: '🐱', whoName: 'Mèo', whoEn: 'Cat', what: '🐟', whatLabelVi: '🐟 Con cá', whatLabelEn: '🐟 Fish', promptVi: 'Bạn Mèo 🐱 thích ăn món nào?', promptEn: 'What does the Cat 🐱 like to eat?' },
    { who: '🐵', whoName: 'Khỉ', whoEn: 'Monkey', what: '🍌', whatLabelVi: '🍌 Quả chuối', whatLabelEn: '🍌 Banana', promptVi: 'Bạn Khỉ 🐵 thích ăn quả gì?', promptEn: 'What fruit does the Monkey 🐵 love?' },
    { who: '🐝', whoName: 'Ong', whoEn: 'Bee', what: '🌸', whatLabelVi: '🌸 Bông hoa', whatLabelEn: '🌸 Flower', promptVi: 'Bạn Ong 🐝 bay tìm gì để hút mật?', promptEn: 'Where does the Bee 🐝 fly for nectar?' },
    { who: '🐶', whoName: 'Cún', whoEn: 'Dog', what: '🦴', whatLabelVi: '🦴 Khúc xương', whatLabelEn: '🦴 Bone', promptVi: 'Bạn Cún 🐶 thích gặm thứ gì?', promptEn: 'What does the Dog 🐶 like?' },
    { who: '🐻', whoName: 'Gấu', whoEn: 'Bear', what: '🍯', whatLabelVi: '🍯 Mật ong', whatLabelEn: '🍯 Honey', promptVi: 'Bạn Gấu 🐻 thích ăn gì nhất?', promptEn: 'What does the Bear 🐻 love to eat?' },
    { who: '🐄', whoName: 'Bò', whoEn: 'Cow', what: '🌿', whatLabelVi: '🌿 Cỏ xanh', whatLabelEn: '🌿 Grass', promptVi: 'Bạn Bò 🐄 ăn gì mỗi ngày?', promptEn: 'What does the Cow 🐄 eat?' },
    { who: '🌧️', whoName: 'Trời mưa', whoEn: 'Rain', what: '☔', whatLabelVi: '☔ Chiếc ô', whatLabelEn: '☔ Umbrella', promptVi: 'Khi trời mưa 🌧️, bé cần dùng gì?', promptEn: 'When it rains 🌧️, what do you need?' },
    { who: '👟', whoName: 'Đôi giày', whoEn: 'Shoes', what: '🧦', whatLabelVi: '🧦 Đôi tất', whatLabelEn: '🧦 Socks', promptVi: 'Đi giày 👟 thì bé thường đi cùng gì?', promptEn: 'What goes together with shoes 👟?' },
    { who: '✏️', whoName: 'Bút chì', whoEn: 'Pencil', what: '📓', whatLabelVi: '📓 Quyển vở', whatLabelEn: '📓 Notebook', promptVi: 'Cầm bút chì ✏️ bé dùng để viết lên đâu?', promptEn: 'What do you use with a pencil ✏️?' },
  ];

  for (let i = 0; i < 10; i += 1) {
    const id = `${baseId}-q${i + 1}`;
    const isEssay = level === 3 && i >= 5;

    if (topic === 'logic') {
      if (formIdx === 0) {
        // Quy luật lặp lại 2 đối tượng xen kẽ
        if (isEssay) {
          const numA = 1 + (i % 4);
          const numB = 2 + ((i + 1) % 4);
          const pairA = numA;
          const pairB = pairA === numB ? (numB % 5) + 1 : numB;
          const askB = i % 2 === 1;
          const seq = askB
            ? `${pairA}   ${pairB}   ${pairA}   ${pairB}   ${pairA}   ?`
            : `${pairA}   ${pairB}   ${pairA}   ${pairB}   ?`;
          const ans = askB ? pairB : pairA;
          qs.push(
            makePreEssay({
              id,
              promptVi: `Tìm số tiếp theo theo quy luật xen kẽ:\n${seq}`,
              promptEn: `What number comes next?\n${seq}`,
              acceptableAnswers: [String(ans)],
              explanationVi: `Hai số ${pairA} và ${pairB} lặp lại xen kẽ nên tiếp theo là ${ans}.`,
              explanationEn: `${pairA} and ${pairB} alternate, so next is ${ans}.`,
              points: 15,
            })
          );
        } else {
          const pat = altPatterns[i % altPatterns.length];
          const askB = i % 2 === 0;
          const seq = askB
            ? `${pat.a[0]}   ${pat.b[0]}   ${pat.a[0]}   ${pat.b[0]}   ${pat.a[0]}   ?`
            : `${pat.a[0]}   ${pat.b[0]}   ${pat.a[0]}   ${pat.b[0]}   ?`;
          const correct = askB ? pat.b : pat.a;
          const other = askB ? pat.a : pat.b;
          qs.push(
            makePreMcq({
              id,
              promptVi: `Hình nào đi vào dấu ? tiếp theo?\n${seq}`,
              promptEn: `Which picture comes next at ?\n${seq}`,
              correctVi: correct[1],
              correctEn: correct[2],
              wrongs: [[other[1], other[2]], pat.w1, pat.w2],
              explanationVi: `Hai hình ${pat.a[0]} và ${pat.b[0]} đứng xen kẽ nhau, nên tiếp theo là ${correct[1]}.`,
              explanationEn: `${pat.a[0]} and ${pat.b[0]} alternate, so next is ${correct[2]}.`,
              points: pts,
              rotateIdx: i,
            })
          );
        }
      } else {
        // Tìm hình khác biệt rõ ràng nhất (màu sắc, kích thước, hình dạng)
        const oddIdx = i % 4; // 0..3
        const labels = isEssay ? ['1', '2', '3', '4'] : ['A', 'B', 'C', 'D'];
        const variant = i % 3;
        let svg = '';
        let promptVi = '';
        let promptEn = '';
        let expVi = '';
        let expEn = '';

        if (variant === 0) {
          // Different color & shape
          svg = makePreschoolOddOneSvg(
            labels.map((lb, idx) => ({
              kind: idx === oddIdx ? 'triangle' : 'circle',
              fill: idx === oddIdx ? '#F59E0B' : '#0284C7',
              size: 24,
              label: lb,
            }))
          );
          promptVi = 'Hình nào KHÁC BIỆT nhất trong nhóm dưới đây?';
          promptEn = 'Which shape is DIFFERENT from the others?';
          expVi = `Có 3 hình tròn xanh, chỉ có hình ${labels[oddIdx]} là tam giác vàng.`;
          expEn = `${labels[oddIdx]} is the yellow triangle among blue circles.`;
        } else if (variant === 1) {
          // Different color only
          svg = makePreschoolOddOneSvg(
            labels.map((lb, idx) => ({
              kind: 'circle',
              fill: idx === oddIdx ? '#10B981' : '#EF4444',
              size: 24,
              label: lb,
            })),
            '#F0FDF4'
          );
          promptVi = 'Hình nào có MÀU SẮC khác biệt nhất?';
          promptEn = 'Which circle has a DIFFERENT color?';
          expVi = `Có 3 hình màu đỏ, chỉ có hình ${labels[oddIdx]} màu xanh lá.`;
          expEn = `Only ${labels[oddIdx]} is green.`;
        } else {
          // Big vs Small
          const isBigOdd = i % 2 === 0;
          svg = makePreschoolOddOneSvg(
            labels.map((lb, idx) => ({
              kind: 'square',
              fill: '#38BDF8',
              size: idx === oddIdx ? (isBigOdd ? 34 : 11) : isBigOdd ? 15 : 28,
              label: lb,
            })),
            '#FFFBEB'
          );
          promptVi = isBigOdd
            ? 'Hình vuông nào TO KHÁC BIỆT so với các hình còn lại?'
            : 'Hình vuông nào NHỎ KHÁC BIỆT so với các hình còn lại?';
          promptEn = isBigOdd
            ? 'Which square is MUCH BIGGER than the rest?'
            : 'Which square is MUCH SMALLER than the rest?';
          expVi = `Hình ${labels[oddIdx]} có kích thước khác hẳn 3 hình kia.`;
          expEn = `Square ${labels[oddIdx]} has a different size.`;
        }

        if (isEssay) {
          qs.push(
            makePreEssay({
              id,
              promptVi: `${promptVi} (Nhập số 1, 2, 3 hoặc 4)`,
              promptEn: `${promptEn} (Enter 1, 2, 3, or 4)`,
              acceptableAnswers: [labels[oddIdx], `Hình ${labels[oddIdx]}`],
              explanationVi: expVi,
              explanationEn: expEn,
              points: 15,
              svgDiagram: svg,
            })
          );
        } else {
          const correctOpt = `Hình ${labels[oddIdx]}`;
          const wrongOpts = labels
            .filter((_, idx) => idx !== oddIdx)
            .map((lb): [string, string] => [`Hình ${lb}`, `Shape ${lb}`]);
          qs.push(
            makePreMcq({
              id,
              promptVi,
              promptEn,
              correctVi: correctOpt,
              correctEn: `Shape ${labels[oddIdx]}`,
              wrongs: wrongOpts,
              explanationVi: expVi,
              explanationEn: expEn,
              points: pts,
              rotateIdx: i,
              svgDiagram: svg,
            })
          );
        }
      }
    } else if (topic === 'arithmetic') {
      if (formIdx === 0) {
        // Đếm số lượng đồ vật (1–5, tối đa 10 ở mức 2/4)
        const item = PRE_ITEMS[i % PRE_ITEMS.length];
        const maxRange = level === 2 || level === 4 ? 10 : 5;
        const cnt = isEssay
          ? 1 + (i % 5)
          : level === 2 || level === 4
          ? 3 + (i % 8)
          : 1 + (i % 5);
        const svg = makePreschoolCountSvg(cnt, item.kind, item.color);
        const promptVi = `Bé hãy đếm xem có mấy ${item.vi} ${item.emoji}?\n${repeatEmoji(item.emoji, cnt)}`;
        const promptEn = `How many ${item.en} ${item.emoji} do you count?`;
        const expVi = `Đếm được tất cả ${cnt} ${item.vi}.`;
        const expEn = `There are ${cnt} ${item.en}.`;
        if (isEssay) {
          qs.push(
            makePreEssay({
              id,
              promptVi,
              promptEn,
              acceptableAnswers: [String(cnt), `${cnt} ${item.vi}`],
              explanationVi: expVi,
              explanationEn: expEn,
              points: 15,
              svgDiagram: svg,
            })
          );
        } else {
          qs.push(
            makePreNumMcq({
              id,
              promptVi,
              promptEn,
              answer: cnt,
              maxVal: maxRange,
              emoji: item.emoji,
              explanationVi: expVi,
              explanationEn: expEn,
              points: pts,
              rotateIdx: i,
              svgDiagram: svg,
            })
          );
        }
      } else {
        // So sánh số & đếm tiếp trong phạm vi 1–5
        const item = PRE_ITEMS[(i + 3) % PRE_ITEMS.length];
        if (i % 2 === 0) {
          const n = 1 + (i % 4); // 1..4 -> next is 2..5
          const nextN = n + 1;
          const promptVi = `Đếm tiếp theo thứ tự (1 đến 5): ${n}, ?\n${repeatEmoji(item.emoji, n)}  →  ?`;
          const promptEn = `What number comes right after ${n}?`;
          const expVi = `Sau số ${n} là số ${nextN}.`;
          const expEn = `After ${n} comes ${nextN}.`;
          if (isEssay) {
            qs.push(
              makePreEssay({
                id,
                promptVi,
                promptEn,
                acceptableAnswers: [String(nextN)],
                explanationVi: expVi,
                explanationEn: expEn,
                points: 15,
              })
            );
          } else {
            qs.push(
              makePreNumMcq({
                id,
                promptVi,
                promptEn,
                answer: nextN,
                maxVal: 5,
                emoji: item.emoji,
                explanationVi: expVi,
                explanationEn: expEn,
                points: pts,
                rotateIdx: i,
              })
            );
          }
        } else {
          const pairs: Array<[number, number]> = [
            [2, 5], [1, 4], [3, 5], [2, 4], [1, 3],
          ];
          const [small, big] = pairs[i % pairs.length];
          const askBig = i % 3 !== 0;
          const ans = askBig ? big : small;
          const promptVi = askBig
            ? `Số nào LỚN HƠN: ${small} hay ${big}?\n${repeatEmoji(item.emoji, small)}   với   ${repeatEmoji(item.emoji, big)}`
            : `Số nào BÉ HƠN: ${big} hay ${small}?\n${repeatEmoji(item.emoji, big)}   với   ${repeatEmoji(item.emoji, small)}`;
          const promptEn = askBig
            ? `Which number is BIGGER: ${small} or ${big}?`
            : `Which number is SMALLER: ${big} or ${small}?`;
          const expVi = askBig
            ? `${big} lớn hơn ${small}.`
            : `${small} bé hơn ${big}.`;
          const expEn = askBig
            ? `${big} is bigger than ${small}.`
            : `${small} is smaller than ${big}.`;
          if (isEssay) {
            qs.push(
              makePreEssay({
                id,
                promptVi,
                promptEn,
                acceptableAnswers: [String(ans)],
                explanationVi: expVi,
                explanationEn: expEn,
                points: 15,
              })
            );
          } else {
            qs.push(
              makePreNumMcq({
                id,
                promptVi,
                promptEn,
                answer: ans,
                maxVal: 5,
                emoji: item.emoji,
                explanationVi: expVi,
                explanationEn: expEn,
                points: pts,
                rotateIdx: i,
              })
            );
          }
        }
      }
    } else if (topic === 'number_theory') {
      // Strictly 1-5 Bigger/Smaller & More/Less — NO parity/divisibility/digits!
      if (formIdx === 0) {
        const triples: Array<[number, number, number]> = [
          [1, 4, 2], [5, 2, 3], [2, 5, 1], [3, 1, 4], [4, 2, 5],
        ];
        const [a, b, c] = triples[i % triples.length];
        const askMax = i % 2 === 0;
        const ans = askMax ? Math.max(a, b, c) : Math.min(a, b, c);
        const item = PRE_ITEMS[i % PRE_ITEMS.length];
        const promptVi = askMax
          ? `Số nào LỚN NHẤT trong các số: ${a}, ${b}, ${c}?`
          : `Số nào BÉ NHẤT trong các số: ${a}, ${b}, ${c}?`;
        const promptEn = askMax
          ? `Which number is the BIGGEST: ${a}, ${b}, ${c}?`
          : `Which number is the SMALLEST: ${a}, ${b}, ${c}?`;
        const expVi = askMax
          ? `Trong ${a}, ${b}, ${c} thì số ${ans} lớn nhất.`
          : `Trong ${a}, ${b}, ${c} thì số ${ans} bé nhất.`;
        const expEn = askMax ? `${ans} is the biggest.` : `${ans} is the smallest.`;
        if (isEssay) {
          qs.push(
            makePreEssay({
              id,
              promptVi,
              promptEn,
              acceptableAnswers: [String(ans)],
              explanationVi: expVi,
              explanationEn: expEn,
              points: 15,
            })
          );
        } else {
          qs.push(
            makePreNumMcq({
              id,
              promptVi,
              promptEn,
              answer: ans,
              maxVal: 5,
              emoji: item.emoji,
              explanationVi: expVi,
              explanationEn: expEn,
              points: pts,
              rotateIdx: i,
            })
          );
        }
      } else {
        // Nhiều hơn – Ít hơn – Bằng nhau (1–5) với Khay A & Khay B
        const pairs: Array<[number, number]> = [
          [4, 2], [1, 5], [3, 1], [2, 4], [5, 3],
        ];
        const [cntA, cntB] = pairs[i % pairs.length];
        const svg = makePreschoolDotCompareSvg(cntA, cntB);
        if (isEssay) {
          const item = PRE_ITEMS[(i + 4) % PRE_ITEMS.length];
          const have = 1 + (i % 4);
          const need = 5 - have;
          qs.push(
            makePreEssay({
              id,
              promptVi: `Bé có ${have} ${item.emoji}, cần thêm mấy ${item.emoji} để BẰNG 5 ${item.emoji}?`,
              promptEn: `You have ${have} ${item.emoji}. How many more to equal 5?`,
              acceptableAnswers: [String(need)],
              explanationVi: `${have} thêm ${need} sẽ bằng 5.`,
              explanationEn: `${have} + ${need} = 5.`,
              points: 15,
              svgDiagram: makePreschoolCountSvg(have, item.kind, item.color),
            })
          );
        } else {
          const askMore = i % 2 === 0;
          const isAMore = cntA > cntB;
          const winTray = askMore ? (isAMore ? 'A' : 'B') : isAMore ? 'B' : 'A';
          const loseTray = winTray === 'A' ? 'B' : 'A';
          const winCount = winTray === 'A' ? cntA : cntB;
          const loseCount = loseTray === 'A' ? cntA : cntB;
          qs.push(
            makePreMcq({
              id,
              promptVi: askMore
                ? 'Khay nào có NHIỀU chấm tròn hơn?'
                : 'Khay nào có ÍT chấm tròn hơn?',
              promptEn: askMore
                ? 'Which tray has MORE dots?'
                : 'Which tray has FEWER dots?',
              correctVi: `Khay ${winTray} (${winCount} chấm)`,
              correctEn: `Tray ${winTray} (${winCount} dots)`,
              wrongs: [
                [`Khay ${loseTray} (${loseCount} chấm)`, `Tray ${loseTray} (${loseCount} dots)`],
                ['Hai khay bằng nhau', 'Both trays are equal'],
                ['Không có chấm nào', 'No dots at all'],
              ],
              explanationVi: `Khay A có ${cntA} chấm, Khay B có ${cntB} chấm. Vậy Khay ${winTray} có ${askMore ? 'nhiều' : 'ít'} chấm hơn.`,
              explanationEn: `Tray A has ${cntA}, Tray B has ${cntB}. Tray ${winTray} has ${askMore ? 'more' : 'fewer'}.`,
              points: pts,
              rotateIdx: i,
              svgDiagram: svg,
            })
          );
        }
      }
    } else if (topic === 'geometry') {
      if (formIdx === 0) {
        // Nhận biết hình cơ bản (tròn, vuông, tam giác) & đếm hình cơ bản (1-5)
        const basicShapes: Array<{
          kind: 'circle' | 'square' | 'triangle';
          vi: string;
          en: string;
          color: string;
        }> = [
          { kind: 'circle', vi: '⭕ Hình tròn', en: '⭕ Circle', color: '#EF4444' },
          { kind: 'square', vi: '⬜ Hình vuông', en: '⬜ Square', color: '#0284C7' },
          { kind: 'triangle', vi: '🔺 Hình tam giác', en: '🔺 Triangle', color: '#F59E0B' },
        ];

        if (!isEssay && i % 2 === 0) {
          const chosen = basicShapes[(i / 2) % basicShapes.length];
          const svg = makePreschoolSingleShapeSvg(chosen.kind, chosen.color);
          const wrongs = basicShapes
            .filter((s) => s.kind !== chosen.kind)
            .map((s): [string, string] => [s.vi, s.en]);
          wrongs.push(['⭐ Ngôi sao', '⭐ Star']);
          qs.push(
            makePreMcq({
              id,
              promptVi: 'Đây là hình gì hả bé?',
              promptEn: 'What shape is this?',
              correctVi: chosen.vi,
              correctEn: chosen.en,
              wrongs,
              explanationVi: `Hình trong tranh là ${chosen.vi}.`,
              explanationEn: `This shape is a ${chosen.en}.`,
              points: pts,
              rotateIdx: i,
              svgDiagram: svg,
            })
          );
        } else {
          // Đếm số lượng hình tròn/vuông/tam giác trong tranh (1-5)
          const target = basicShapes[i % basicShapes.length];
          const distractor = basicShapes[(i + 1) % basicShapes.length];
          const targetCnt = 1 + (i % 4); // 1..4
          const totalShapes = Math.min(6, targetCnt + 2);
          const list: Array<{ kind: BasicShapeKind; fill: string }> = [];
          for (let k = 0; k < targetCnt; k += 1) {
            list.push({ kind: target.kind, fill: target.color });
          }
          while (list.length < totalShapes) {
            list.push({ kind: distractor.kind, fill: distractor.color });
          }
          const svg = makePreschoolMixedShapesSvg(list);
          const promptVi = `Đếm xem trong hình có mấy ${target.vi}?`;
          const promptEn = `How many ${target.en} are in the picture?`;
          const expVi = `Đếm được ${targetCnt} ${target.vi}.`;
          const expEn = `There are ${targetCnt} ${target.en}.`;
          if (isEssay) {
            qs.push(
              makePreEssay({
                id,
                promptVi,
                promptEn,
                acceptableAnswers: [String(targetCnt)],
                explanationVi: expVi,
                explanationEn: expEn,
                points: 15,
                svgDiagram: svg,
              })
            );
          } else {
            qs.push(
              makePreNumMcq({
                id,
                promptVi,
                promptEn,
                answer: targetCnt,
                maxVal: 5,
                explanationVi: expVi,
                explanationEn: expEn,
                points: pts,
                rotateIdx: i,
                svgDiagram: svg,
              })
            );
          }
        }
      } else {
        // So sánh To – Nhỏ & Cao – Thấp
        const labels = isEssay ? ['1', '2', '3', '4'] : ['A', 'B', 'C', 'D'];
        const ansIdx = (i + 1) % 4;
        const isHeight = i % 2 === 0;
        const askMax = i % 3 !== 0;

        const baseVals = isHeight ? [34, 54, 72] : [14, 22, 30];
        const extremeVal = isHeight
          ? askMax
            ? 92
            : 20
          : askMax
          ? 40
          : 9;
        const colors = ['#38BDF8', '#F59E0B', '#10B981', '#F43F5E'];

        let vCursor = 0;
        const svgItems = labels.map((lb, idx) => {
          const val = idx === ansIdx ? extremeVal : baseVals[vCursor++];
          return { val, fill: colors[idx], label: lb };
        });
        const svg = makePreschoolSizeSvg(isHeight ? 'height' : 'size', svgItems);

        const promptVi = isHeight
          ? askMax
            ? 'Cột nào CAO NHẤT?'
            : 'Cột nào THẤP NHẤT?'
          : askMax
          ? 'Hình tròn nào TO NHẤT?'
          : 'Hình tròn nào NHỎ NHẤT?';
        const promptEn = isHeight
          ? askMax
            ? 'Which tower is the TALLEST?'
            : 'Which tower is the SHORTEST?'
          : askMax
          ? 'Which circle is the BIGGEST?'
          : 'Which circle is the SMALLEST?';
        const expVi = `Quan sát kỹ ta thấy ${labels[ansIdx]} là ${isHeight ? (askMax ? 'cao nhất' : 'thấp nhất') : askMax ? 'to nhất' : 'nhỏ nhất'}.`;
        const expEn = `${labels[ansIdx]} is the ${isHeight ? (askMax ? 'tallest' : 'shortest') : askMax ? 'biggest' : 'smallest'}.`;

        if (isEssay) {
          qs.push(
            makePreEssay({
              id,
              promptVi: `${promptVi} (Nhập số 1, 2, 3 hoặc 4)`,
              promptEn: `${promptEn} (Enter 1, 2, 3, or 4)`,
              acceptableAnswers: [labels[ansIdx]],
              explanationVi: expVi,
              explanationEn: expEn,
              points: 15,
              svgDiagram: svg,
            })
          );
        } else {
          const correctVi = `Hình ${labels[ansIdx]}`;
          const wrongs = labels
            .filter((_, idx) => idx !== ansIdx)
            .map((lb): [string, string] => [`Hình ${lb}`, `Item ${lb}`]);
          qs.push(
            makePreMcq({
              id,
              promptVi,
              promptEn,
              correctVi,
              correctEn: `Item ${labels[ansIdx]}`,
              wrongs,
              explanationVi: expVi,
              explanationEn: expEn,
              points: pts,
              rotateIdx: i,
              svgDiagram: svg,
            })
          );
        }
      }
    } else {
      // COMBINATORICS: Simple 1-to-1 matching & counting 1 each (1-5)
      if (formIdx === 0) {
        const pair = matchPairs[i % matchPairs.length];
        if (isEssay) {
          const count = 2 + (i % 4); // 2..5
          qs.push(
            makePreEssay({
              id,
              promptVi: `Có ${count} bạn ${pair.whoName} (${repeatEmoji(pair.who, count)}).\nMỗi bạn cần 1 ${pair.what}. Cần tất cả mấy ${pair.what}?`,
              promptEn: `${count} ${pair.whoEn} (${repeatEmoji(pair.who, count)}). Each gets 1 ${pair.what}. How many ${pair.what} needed?`,
              acceptableAnswers: [String(count)],
              explanationVi: `Mỗi bạn 1 món nên ${count} bạn cần ${count} ${pair.what}.`,
              explanationEn: `${count} friends need ${count} ${pair.what}.`,
              points: 15,
            })
          );
        } else {
          const wrongs: Array<[string, string]> = [
            matchPairs[(i + 1) % matchPairs.length],
            matchPairs[(i + 2) % matchPairs.length],
            matchPairs[(i + 3) % matchPairs.length],
          ].map((m) => [m.whatLabelVi, m.whatLabelEn]);
          qs.push(
            makePreMcq({
              id,
              promptVi: pair.promptVi,
              promptEn: pair.promptEn,
              correctVi: pair.whatLabelVi,
              correctEn: pair.whatLabelEn,
              wrongs,
              explanationVi: `${pair.who} đi cặp với ${pair.whatLabelVi}.`,
              explanationEn: `${pair.who} pairs with ${pair.whatLabelEn}.`,
              points: pts,
              rotateIdx: i,
            })
          );
        }
      } else {
        // Mỗi bạn một món (1-5)
        const pair = matchPairs[(i + 2) % matchPairs.length];
        const count = 1 + (i % 5);
        const promptVi = `Có ${count} bạn ${pair.whoName} (${repeatEmoji(pair.who, count)}).\nMỗi bạn nhận 1 ${pair.what}. Cần tất cả mấy ${pair.what}?`;
        const promptEn = `${count} ${pair.whoEn} (${repeatEmoji(pair.who, count)}). Each gets 1 ${pair.what}. How many needed?`;
        const expVi = `Ghép 1–1 từng bạn với 1 món: cần ${count} ${pair.what}.`;
        const expEn = `1-to-1 matching gives ${count} ${pair.what}.`;
        if (isEssay) {
          qs.push(
            makePreEssay({
              id,
              promptVi,
              promptEn,
              acceptableAnswers: [String(count)],
              explanationVi: expVi,
              explanationEn: expEn,
              points: 15,
            })
          );
        } else {
          qs.push(
            makePreNumMcq({
              id,
              promptVi,
              promptEn,
              answer: count,
              maxVal: 5,
              emoji: pair.what,
              explanationVi: expVi,
              explanationEn: expEn,
              points: pts,
              rotateIdx: i,
            })
          );
        }
      }
    }
  }

  return qs;
}
