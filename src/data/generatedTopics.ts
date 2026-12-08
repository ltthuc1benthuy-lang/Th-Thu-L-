import type {
  CompetencyLevel,
  Grade,
  Lesson,
  OptionId,
  Question,
  TopicId,
} from '../types.ts';
import { TOPIC_SUBTYPES } from '../constants.ts';

const OPTION_IDS: readonly OptionId[] = ['A', 'B', 'C', 'D'] as const;

export interface HandcraftedVisuals {
  balanceG1: string;
  trianglesG1: string;
  cubesG1: string;
  gridPathG1: string;
  symmetryG2: string;
  perimeterG3: string;
  gridG4: string;
  shadedG5: string;
  preschoolApples: string;
  preschoolOddOne: string;
  preschoolHeight: string;
}

function roundSmart(n: number, decimals = 2): number {
  const f = 10 ** decimals;
  return Math.round(n * f) / f;
}

function fmtViNum(n: number): string {
  const rounded = roundSmart(n, 2);
  return String(rounded).replace('.', ',');
}

function fmtEnNum(n: number): string {
  return String(roundSmart(n, 2));
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function lcm(a: number, b: number): number {
  return Math.abs(a * b) / gcd(a, b);
}

function fmtFrac(num: number, den: number): string {
  if (den === 1) return String(num);
  const g = gcd(num, den);
  const sn = num / g;
  const sd = den / g;
  return sd === 1 ? String(sn) : `${sn}/${sd}`;
}

function makeMcq(params: {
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

  let fallbackCounter = 1;
  while (uniqueWrongs.length < 3) {
    const numMatch = params.correctVi.match(/-?\d+/);
    const base = numMatch ? Number(numMatch[0]) : 10;
    const alt = Math.max(1, base + fallbackCounter * 3);
    const candidateVi = numMatch
      ? params.correctVi.replace(numMatch[0], String(alt))
      : `${params.correctVi} (${fallbackCounter})`;
    const candidateEn = numMatch
      ? params.correctEn.replace(numMatch[0], String(alt))
      : `${params.correctEn} (${fallbackCounter})`;
    if (!seen.has(candidateVi.trim())) {
      seen.add(candidateVi.trim());
      uniqueWrongs.push([candidateVi, candidateEn]);
    }
    fallbackCounter += 1;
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

function makeNumericMcq(params: {
  id: string;
  promptVi: string;
  promptEn: string;
  answer: number;
  deltas?: number[];
  unitVi?: string;
  unitEn?: string;
  explanationVi: string;
  explanationEn: string;
  points: number;
  rotateIdx: number;
  svgDiagram?: string;
  allowDecimal?: boolean;
}): Question {
  const uVi = params.unitVi ? ` ${params.unitVi}` : '';
  const uEn = params.unitEn ? ` ${params.unitEn}` : '';
  const ansRounded = params.allowDecimal ? roundSmart(params.answer, 2) : Math.round(params.answer);
  const correctVi = `${params.allowDecimal ? fmtViNum(ansRounded) : ansRounded}${uVi}`;
  const correctEn = `${params.allowDecimal ? fmtEnNum(ansRounded) : ansRounded}${uEn}`;

  const rawDeltas = params.deltas ?? [-2, 2, 4, -1, 3, 5, -3, 6, 10];
  const wrongs: Array<[string, string]> = [];
  const used = new Set<number>([ansRounded]);

  for (const d of rawDeltas) {
    const cand = params.allowDecimal ? roundSmart(ansRounded + d, 2) : Math.round(ansRounded + d);
    if (cand >= 0 && !used.has(cand)) {
      used.add(cand);
      wrongs.push([
        `${params.allowDecimal ? fmtViNum(cand) : cand}${uVi}`,
        `${params.allowDecimal ? fmtEnNum(cand) : cand}${uEn}`,
      ]);
    }
    if (wrongs.length === 3) break;
  }

  let step = 1;
  while (wrongs.length < 3) {
    const cand = Math.max(0, ansRounded + step * (params.allowDecimal ? 0.5 : 1));
    const rounded = params.allowDecimal ? roundSmart(cand, 2) : Math.round(cand);
    if (!used.has(rounded)) {
      used.add(rounded);
      wrongs.push([
        `${params.allowDecimal ? fmtViNum(rounded) : rounded}${uVi}`,
        `${params.allowDecimal ? fmtEnNum(rounded) : rounded}${uEn}`,
      ]);
    }
    step += 1;
  }

  return makeMcq({
    id: params.id,
    promptVi: params.promptVi,
    promptEn: params.promptEn,
    correctVi,
    correctEn,
    wrongs,
    explanationVi: params.explanationVi,
    explanationEn: params.explanationEn,
    points: params.points,
    rotateIdx: params.rotateIdx,
    svgDiagram: params.svgDiagram,
  });
}

function makeEssay(params: {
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

function gradeLabelVi(grade: Grade): string {
  return grade === 0 ? 'Mầm non' : `Khối ${grade}`;
}

function gradeLabelEn(grade: Grade): string {
  return grade === 0 ? 'Preschool' : `Grade ${grade}`;
}

function pdfForGrade(grade: Grade): string {
  return grade === 0 ? 'pdf-math-g1' : `pdf-math-g${grade}`;
}

// =========================================================================
// TOPIC 1: CALCULATIONS (+ - × ÷) — 10 QUESTIONS PER FORM, GRADE-CALIBRATED
// Levels 1 & 2: Addition, Subtraction, Multiplication, Division
// Levels 3 & 4: MIXED (+ - × ÷) tailored to each Grade (0..5)
// =========================================================================
function generateCalculationsQuestions(
  grade: Grade,
  level: CompetencyLevel,
  formIdx: 0 | 1,
  baseId: string
): Question[] {
  const qs: Question[] = [];
  const pts = level === 4 ? 15 : 10;

  // LEVEL 1: Form 0 = Phép cộng | Form 1 = Phép trừ (10 MCQ)
  if (level === 1 && formIdx === 0) {
    for (let i = 0; i < 10; i += 1) {
      const id = `${baseId}-q${i + 1}`;
      if (grade === 0) {
        const a = 1 + (i % 5);
        const b = 1 + ((i * 2 + 1) % 5);
        const ans = a + b;
        const itemsVi = ['quả táo', 'bông hoa', 'viên kẹo', 'ngôi sao', 'chiếc bánh'];
        const itemsEn = ['apples', 'flowers', 'candies', 'stars', 'cookies'];
        const item = itemsVi[i % itemsVi.length];
        const itemEn = itemsEn[i % itemsEn.length];
        qs.push(
          makeNumericMcq({
            id,
            promptVi:
              i % 2 === 0
                ? `Bé có ${a} ${item}, được tặng thêm ${b} ${item}. Bé có tất cả bao nhiêu ${item}?`
                : `Tính phép cộng: ${a} + ${b} = ?`,
            promptEn:
              i % 2 === 0
                ? `You have ${a} ${itemEn} and receive ${b} more. How many ${itemEn} in total?`
                : `Calculate: ${a} + ${b} = ?`,
            answer: ans,
            deltas: [-1, 1, 2, 3],
            explanationVi: `${a} + ${b} = ${ans}.`,
            explanationEn: `${a} + ${b} = ${ans}.`,
            points: pts,
            rotateIdx: i,
          })
        );
      } else if (grade === 5) {
        if (i < 5) {
          const a = roundSmart(1.5 + i * 2.3, 1);
          const b = roundSmart(2.4 + i * 1.2, 1);
          const ans = roundSmart(a + b, 1);
          qs.push(
            makeNumericMcq({
              id,
              promptVi: `Tính tổng hai số thập phân: ${fmtViNum(a)} + ${fmtViNum(b)} = ?`,
              promptEn: `Add the decimals: ${fmtEnNum(a)} + ${fmtEnNum(b)} = ?`,
              answer: ans,
              deltas: [-1, 0.5, 1, 1.5],
              allowDecimal: true,
              explanationVi: `${fmtViNum(a)} + ${fmtViNum(b)} = ${fmtViNum(ans)}.`,
              explanationEn: `${fmtEnNum(a)} + ${fmtEnNum(b)} = ${fmtEnNum(ans)}.`,
              points: pts,
              rotateIdx: i,
            })
          );
        } else {
          const d1 = 2 + (i % 3);
          const d2 = d1 + 1;
          const n1 = 1 + (i % 2);
          const n2 = 1;
          const num = n1 * d2 + n2 * d1;
          const den = d1 * d2;
          const g = gcd(num, den);
          const ansStr = fmtFrac(num, den);
          qs.push(
            makeMcq({
              id,
              promptVi: `Tính tổng hai phân số: ${n1}/${d1} + ${n2}/${d2} = ?`,
              promptEn: `Add the fractions: ${n1}/${d1} + ${n2}/${d2} = ?`,
              correctVi: ansStr,
              correctEn: ansStr,
              wrongs: [
                [`${n1 + n2}/${d1 + d2}`, `${n1 + n2}/${d1 + d2}`],
                [fmtFrac(num + g, den), fmtFrac(num + g, den)],
                [fmtFrac(Math.max(1, num - g), den), fmtFrac(Math.max(1, num - g), den)],
              ],
              explanationVi: `Quy đồng mẫu số chung ${den}: (${n1 * d2} + ${n2 * d1})/${den} = ${ansStr}.`,
              explanationEn: `Common denominator ${den}: (${n1 * d2} + ${n2 * d1})/${den} = ${ansStr}.`,
              points: pts,
              rotateIdx: i,
            })
          );
        }
      } else {
        const scale = [1, 3, 18, 85, 420][grade] ?? 10;
        const a = (i + 2) * scale + grade * 3 + i;
        const b = (i + 3) * Math.max(2, Math.floor(scale * 0.7)) + i * 2 + 1;
        const ans = a + b;
        const deltaScale = grade >= 3 ? 10 : 2;
        qs.push(
          makeNumericMcq({
            id,
            promptVi:
              i % 3 === 2
                ? `Thư viện có ${a} quyển sách, nhập thêm ${b} quyển nữa. Tổng số sách là bao nhiêu?`
                : `Thực hiện phép cộng: ${a} + ${b} = ?`,
            promptEn:
              i % 3 === 2
                ? `A library has ${a} books and receives ${b} more. How many books in total?`
                : `Calculate: ${a} + ${b} = ?`,
            answer: ans,
            deltas: [-deltaScale, deltaScale, deltaScale * 2, 1],
            explanationVi: `${a} + ${b} = ${ans}.`,
            explanationEn: `${a} + ${b} = ${ans}.`,
            points: pts,
            rotateIdx: i,
          })
        );
      }
    }
    return qs;
  }

  if (level === 1 && formIdx === 1) {
    for (let i = 0; i < 10; i += 1) {
      const id = `${baseId}-q${i + 1}`;
      if (grade === 0) {
        const b = 1 + (i % 4);
        const ans = 2 + ((i * 3) % 5);
        const a = b + ans;
        qs.push(
          makeNumericMcq({
            id,
            promptVi:
              i % 2 === 0
                ? `Có ${a} chú chim trên cây, ${b} chú chim bay đi. Còn lại mấy chú chim?`
                : `Tính phép trừ: ${a} - ${b} = ?`,
            promptEn:
              i % 2 === 0
                ? `${a} birds sit on a tree and ${b} fly away. How many remain?`
                : `Calculate: ${a} - ${b} = ?`,
            answer: ans,
            deltas: [-1, 1, 2, 3],
            explanationVi: `${a} - ${b} = ${ans}.`,
            explanationEn: `${a} - ${b} = ${ans}.`,
            points: pts,
            rotateIdx: i + 1,
          })
        );
      } else if (grade === 5) {
        if (i < 5) {
          const b = roundSmart(2.3 + i * 1.1, 1);
          const ans = roundSmart(3.4 + i * 1.5, 1);
          const a = roundSmart(b + ans, 1);
          qs.push(
            makeNumericMcq({
              id,
              promptVi: `Tính hiệu hai số thập phân: ${fmtViNum(a)} - ${fmtViNum(b)} = ?`,
              promptEn: `Subtract the decimals: ${fmtEnNum(a)} - ${fmtEnNum(b)} = ?`,
              answer: ans,
              deltas: [-0.5, 0.5, 1, -1],
              allowDecimal: true,
              explanationVi: `${fmtViNum(a)} - ${fmtViNum(b)} = ${fmtViNum(ans)}.`,
              explanationEn: `${fmtEnNum(a)} - ${fmtEnNum(b)} = ${fmtEnNum(ans)}.`,
              points: pts,
              rotateIdx: i + 1,
            })
          );
        } else {
          const d1 = 2 + (i % 3);
          const d2 = d1 + 2;
          const n1 = d1 - 1;
          const n2 = 1;
          const num = n1 * d2 - n2 * d1;
          const den = d1 * d2;
          const ansStr = fmtFrac(num, den);
          qs.push(
            makeMcq({
              id,
              promptVi: `Tính hiệu hai phân số: ${n1}/${d1} - ${n2}/${d2} = ?`,
              promptEn: `Subtract the fractions: ${n1}/${d1} - ${n2}/${d2} = ?`,
              correctVi: ansStr,
              correctEn: ansStr,
              wrongs: [
                [`${Math.max(1, n1 - n2)}/${Math.max(2, d2 - d1)}`, `${Math.max(1, n1 - n2)}/${Math.max(2, d2 - d1)}`],
                [fmtFrac(num + 1, den), fmtFrac(num + 1, den)],
                [fmtFrac(num + 2, den), fmtFrac(num + 2, den)],
              ],
              explanationVi: `Quy đồng mẫu số ${den}: (${n1 * d2} - ${n2 * d1})/${den} = ${ansStr}.`,
              explanationEn: `Common denominator ${den}: (${n1 * d2} - ${n2 * d1})/${den} = ${ansStr}.`,
              points: pts,
              rotateIdx: i + 1,
            })
          );
        }
      } else {
        const scale = [1, 2, 12, 70, 350][grade] ?? 10;
        const b = (i + 2) * scale + i + 3;
        const ans = (i + 3) * scale + grade * 2 + 4;
        const a = b + ans;
        const dScale = grade >= 3 ? 10 : 2;
        qs.push(
          makeNumericMcq({
            id,
            promptVi:
              i % 3 === 2
                ? `Một cửa hàng có ${a} kg gạo, đã bán ${b} kg. Còn lại bao nhiêu kg gạo?`
                : `Thực hiện phép trừ: ${a} - ${b} = ?`,
            promptEn:
              i % 3 === 2
                ? `A store had ${a} kg of rice and sold ${b} kg. How many kg remain?`
                : `Calculate: ${a} - ${b} = ?`,
            answer: ans,
            deltas: [-dScale, dScale, dScale * 2, 1],
            explanationVi: `${a} - ${b} = ${ans}.`,
            explanationEn: `${a} - ${b} = ${ans}.`,
            points: pts,
            rotateIdx: i + 1,
          })
        );
      }
    }
    return qs;
  }

  // LEVEL 2: Form 0 = Phép nhân | Form 1 = Phép chia (10 MCQ)
  if (level === 2 && formIdx === 0) {
    for (let i = 0; i < 10; i += 1) {
      const id = `${baseId}-q${i + 1}`;
      if (grade <= 1) {
        const groups = 2 + (i % 3);
        const perGroup = grade === 0 ? 2 + (i % 3) : 2 + (i % 4);
        const ans = groups * perGroup;
        const expr = Array.from({ length: groups }, () => perGroup).join(' + ');
        qs.push(
          makeNumericMcq({
            id,
            promptVi: `Có ${groups} giỏ táo, mỗi giỏ có ${perGroup} quả táo. Hỏi có tất cả bao nhiêu quả táo?`,
            promptEn: `There are ${groups} baskets with ${perGroup} apples each. How many apples in total?`,
            answer: ans,
            deltas: [-2, 2, 3, -1],
            explanationVi: `Gộp ${groups} nhóm bằng nhau: ${expr} = ${ans} quả táo (${groups} × ${perGroup} = ${ans}).`,
            explanationEn: `${groups} equal groups: ${expr} = ${ans} apples (${groups} × ${perGroup} = ${ans}).`,
            points: pts,
            rotateIdx: i + 2,
          })
        );
      } else if (grade === 2) {
        const a = 2 + (i % 4); // bảng nhân 2..5
        const b = 3 + ((i * 2) % 7);
        const ans = a * b;
        qs.push(
          makeNumericMcq({
            id,
            promptVi:
              i % 3 === 0
                ? `Mỗi hộp có ${b} chiếc bút chì. Hỏi ${a} hộp như thế có bao nhiêu chiếc bút chì?`
                : `Tính tích: ${a} × ${b} = ?`,
            promptEn:
              i % 3 === 0
                ? `Each box has ${b} pencils. How many pencils are in ${a} boxes?`
                : `Multiply: ${a} × ${b} = ?`,
            answer: ans,
            deltas: [-a, a, 2, -2],
            explanationVi: `${a} × ${b} = ${ans}.`,
            explanationEn: `${a} × ${b} = ${ans}.`,
            points: pts,
            rotateIdx: i + 2,
          })
        );
      } else if (grade === 3) {
        const a = 14 + i * 9;
        const b = 3 + (i % 6);
        const ans = a * b;
        qs.push(
          makeNumericMcq({
            id,
            promptVi: `Tính phép nhân: ${a} × ${b} = ?`,
            promptEn: `Multiply: ${a} × ${b} = ?`,
            answer: ans,
            deltas: [-b, b, 10, -10],
            explanationVi: `${a} × ${b} = ${ans}.`,
            explanationEn: `${a} × ${b} = ${ans}.`,
            points: pts,
            rotateIdx: i + 2,
          })
        );
      } else if (grade === 4) {
        const pairs: Array<[number, number]> = [
          [24, 15], [35, 12], [42, 11], [25, 16], [18, 25],
          [125, 8], [64, 15], [53, 11], [45, 22], [75, 12],
        ];
        const [a, b] = pairs[i];
        const ans = a * b;
        qs.push(
          makeNumericMcq({
            id,
            promptVi: `Tính giá trị phép nhân: ${a} × ${b} = ?`,
            promptEn: `Compute the product: ${a} × ${b} = ?`,
            answer: ans,
            deltas: [-10, 10, 20, -20],
            explanationVi: `${a} × ${b} = ${ans}.`,
            explanationEn: `${a} × ${b} = ${ans}.`,
            points: pts,
            rotateIdx: i + 2,
          })
        );
      } else {
        if (i < 5) {
          const a = roundSmart(1.5 + i * 0.5, 1);
          const b = 2 + i;
          const ans = roundSmart(a * b, 1);
          qs.push(
            makeNumericMcq({
              id,
              promptVi: `Tính tích: ${fmtViNum(a)} × ${b} = ?`,
              promptEn: `Multiply: ${fmtEnNum(a)} × ${b} = ?`,
              answer: ans,
              deltas: [-1, 1, 0.5, 2],
              allowDecimal: true,
              explanationVi: `${fmtViNum(a)} × ${b} = ${fmtViNum(ans)}.`,
              explanationEn: `${fmtEnNum(a)} × ${b} = ${fmtEnNum(ans)}.`,
              points: pts,
              rotateIdx: i + 2,
            })
          );
        } else {
          const n1 = 2 + (i % 3);
          const d1 = n1 + 2;
          const n2 = 3;
          const d2 = 4 + (i % 2);
          const ansStr = fmtFrac(n1 * n2, d1 * d2);
          qs.push(
            makeMcq({
              id,
              promptVi: `Tính tích hai phân số (rút gọn): ${n1}/${d1} × ${n2}/${d2} = ?`,
              promptEn: `Multiply and simplify: ${n1}/${d1} × ${n2}/${d2} = ?`,
              correctVi: ansStr,
              correctEn: ansStr,
              wrongs: [
                [fmtFrac(n1 * n2 + 1, d1 * d2), fmtFrac(n1 * n2 + 1, d1 * d2)],
                [fmtFrac(n1 * d2, d1 * n2), fmtFrac(n1 * d2, d1 * n2)],
                [fmtFrac(n1 + n2, d1 + d2), fmtFrac(n1 + n2, d1 + d2)],
              ],
              explanationVi: `(${n1}×${n2})/(${d1}×${d2}) rút gọn được ${ansStr}.`,
              explanationEn: `(${n1}×${n2})/(${d1}×${d2}) simplifies to ${ansStr}.`,
              points: pts,
              rotateIdx: i + 2,
            })
          );
        }
      }
    }
    return qs;
  }

  if (level === 2 && formIdx === 1) {
    for (let i = 0; i < 10; i += 1) {
      const id = `${baseId}-q${i + 1}`;
      if (grade <= 1) {
        const d = 2 + (i % 2);
        const q = 2 + (i % (grade === 0 ? 3 : 5));
        const total = d * q;
        qs.push(
          makeNumericMcq({
            id,
            promptVi: `Chia đều ${total} viên kẹo cho ${d} bạn. Mỗi bạn nhận được mấy viên kẹo?`,
            promptEn: `Share ${total} candies equally among ${d} friends. How many candies does each get?`,
            answer: q,
            deltas: [-1, 1, 2, 3],
            explanationVi: `${total} chia đều thành ${d} phần bằng nhau được ${q} viên (${total} ÷ ${d} = ${q}).`,
            explanationEn: `${total} ÷ ${d} = ${q} candies each.`,
            points: pts,
            rotateIdx: i + 3,
          })
        );
      } else if (grade === 2) {
        const d = 2 + (i % 4);
        const q = 3 + ((i * 2) % 7);
        const total = d * q;
        qs.push(
          makeNumericMcq({
            id,
            promptVi: `Tính phép chia: ${total} ÷ ${d} = ?`,
            promptEn: `Divide: ${total} ÷ ${d} = ?`,
            answer: q,
            deltas: [-1, 1, 2, -2],
            explanationVi: `${total} ÷ ${d} = ${q} (vì ${d} × ${q} = ${total}).`,
            explanationEn: `${total} ÷ ${d} = ${q}.`,
            points: pts,
            rotateIdx: i + 3,
          })
        );
      } else if (grade === 3) {
        if (i % 3 === 2) {
          const d = 4 + (i % 4);
          const q = 11 + i;
          const r = 1 + (i % (d - 1));
          const total = d * q + r;
          qs.push(
            makeNumericMcq({
              id,
              promptVi: `Phép chia ${total} ÷ ${d} có số dư là bao nhiêu?`,
              promptEn: `What is the remainder of ${total} ÷ ${d}?`,
              answer: r,
              deltas: [1, 2, -1, 3],
              explanationVi: `${total} = ${d} × ${q} + ${r}, nên số dư là ${r}.`,
              explanationEn: `${total} = ${d} × ${q} + ${r}, remainder is ${r}.`,
              points: pts,
              rotateIdx: i + 3,
            })
          );
        } else {
          const d = 3 + (i % 5);
          const q = 16 + i * 4;
          const total = d * q;
          qs.push(
            makeNumericMcq({
              id,
              promptVi: `Tính thương: ${total} ÷ ${d} = ?`,
              promptEn: `Find the quotient: ${total} ÷ ${d} = ?`,
              answer: q,
              deltas: [-2, 2, 4, -4],
              explanationVi: `${total} ÷ ${d} = ${q}.`,
              explanationEn: `${total} ÷ ${d} = ${q}.`,
              points: pts,
              rotateIdx: i + 3,
            })
          );
        }
      } else if (grade === 4) {
        const d = 12 + (i % 5) * 3;
        const q = 15 + i * 4;
        const total = d * q;
        qs.push(
          makeNumericMcq({
            id,
            promptVi: `Thực hiện phép chia: ${total} ÷ ${d} = ?`,
            promptEn: `Divide: ${total} ÷ ${d} = ?`,
            answer: q,
            deltas: [-2, 2, 5, -5],
            explanationVi: `${total} ÷ ${d} = ${q}.`,
            explanationEn: `${total} ÷ ${d} = ${q}.`,
            points: pts,
            rotateIdx: i + 3,
          })
        );
      } else {
        if (i < 5) {
          const d = roundSmart(0.5 + (i % 3) * 0.5, 1);
          const q = 4 + i * 3;
          const total = roundSmart(d * q, 1);
          qs.push(
            makeNumericMcq({
              id,
              promptVi: `Tính phép chia số thập phân: ${fmtViNum(total)} ÷ ${fmtViNum(d)} = ?`,
              promptEn: `Divide the decimals: ${fmtEnNum(total)} ÷ ${fmtEnNum(d)} = ?`,
              answer: q,
              deltas: [-2, 2, 4, -1],
              explanationVi: `${fmtViNum(total)} ÷ ${fmtViNum(d)} = ${q}.`,
              explanationEn: `${fmtEnNum(total)} ÷ ${fmtEnNum(d)} = ${q}.`,
              points: pts,
              rotateIdx: i + 3,
            })
          );
        } else {
          const n1 = 3;
          const d1 = 4 + (i % 2);
          const n2 = 2;
          const d2 = 5;
          const ansStr = fmtFrac(n1 * d2, d1 * n2);
          qs.push(
            makeMcq({
              id,
              promptVi: `Tính phép chia phân số (rút gọn): ${n1}/${d1} ÷ ${n2}/${d2} = ?`,
              promptEn: `Divide and simplify: ${n1}/${d1} ÷ ${n2}/${d2} = ?`,
              correctVi: ansStr,
              correctEn: ansStr,
              wrongs: [
                [fmtFrac(n1 * n2, d1 * d2), fmtFrac(n1 * n2, d1 * d2)],
                [fmtFrac(d1 * n2, n1 * d2), fmtFrac(d1 * n2, n1 * d2)],
                [fmtFrac(n1 * d2 + 1, d1 * n2), fmtFrac(n1 * d2 + 1, d1 * n2)],
              ],
              explanationVi: `Nhân nghịch đảo: ${n1}/${d1} × ${d2}/${n2} = ${ansStr}.`,
              explanationEn: `Multiply by reciprocal: ${n1}/${d1} × ${d2}/${n2} = ${ansStr}.`,
              points: pts,
              rotateIdx: i + 3,
            })
          );
        }
      }
    }
    return qs;
  }

  // LEVEL 3 (GIỎI): 5 MCQ + 5 ESSAY = 10 QUESTIONS — MIXING ALL 4 OPS (+ − × ÷)
  if (level === 3) {
    const isWordMix = formIdx === 1;
    for (let i = 0; i < 10; i += 1) {
      const id = `${baseId}-q${i + 1}`;
      const isEssay = i >= 5;
      let promptVi = '';
      let promptEn = '';
      let answer = 0;
      let expVi = '';
      let expEn = '';
      let allowDecimal = false;

      if (grade === 0) {
        // Mầm non Giỏi: trộn thêm (+), bớt (-), gộp nhóm bằng nhau (×), chia đều (÷) trực quan
        const a = 2 + (i % 3);
        const b = 2;
        const c = 1 + (i % 3);
        const d = 2;
        if (!isWordMix) {
          // Biểu thức/tình huống trộn +, -, ×, ÷ nhẹ nhàng
          if (i % 2 === 0) {
            const p = a * b; // gộp a nhóm 2
            const half = p / 2; // chia đều cho 2
            answer = half + c - 1;
            promptVi = `Có ${a} đôi giày (mỗi đôi 2 chiếc). Bé cất đi một nửa số chiếc, rồi lấy thêm ${c} chiếc và bớt 1 chiếc. Hỏi có tất cả mấy chiếc giày?`;
            promptEn = `${a} pairs of shoes (2 each). Keep half, add ${c}, then take away 1. How many shoes?`;
            expVi = `Gộp: ${a}×2 = ${p}; chia đều 2 nửa còn ${half}; thêm bớt: ${half} + ${c} - 1 = ${answer}.`;
            expEn = `${a}×2 = ${p}, half is ${half}, ${half} + ${c} - 1 = ${answer}.`;
          } else {
            const start = 4 + (i % 3) * 2;
            answer = start / d + c + 2 - 1;
            promptVi = `Chia đều ${start} cái bánh cho ${d} bạn, sau đó bạn An được thêm ${c + 2} cái rồi ăn 1 cái. Bạn An còn mấy cái bánh?`;
            promptEn = `Share ${start} cookies equally between ${d} kids. An gets ${c + 2} more and eats 1. How many left?`;
            expVi = `${start} ÷ ${d} = ${start / d}; ${start / d} + ${c + 2} - 1 = ${answer}.`;
            expEn = `${start} ÷ ${d} + ${c + 2} - 1 = ${answer}.`;
          }
        } else {
          const boxes = 2 + (i % 2);
          const each = 3;
          const share = 2;
          answer = (boxes * each + 2 - 2) / share + 1;
          promptVi = `Có ${boxes} hộp, mỗi hộp ${each} viên bi. Thêm 2 viên rồi bớt 2 viên, đem chia đều cho ${share} bạn, mỗi bạn lại nhặt thêm 1 viên. Mỗi bạn có mấy viên?`;
          promptEn = `${boxes} boxes of ${each} marbles. Add 2, remove 2, share equally among ${share} friends, each picks 1 more. How many each?`;
          expVi = `${boxes}×${each} = ${boxes * each}; chia ${share} được ${boxes * each / share}; thêm 1 = ${answer} viên.`;
          expEn = `(${boxes}×${each}) ÷ ${share} + 1 = ${answer}.`;
        }
      } else if (grade === 1) {
        const gCount = 2 + (i % 3);
        const per = 3 + (i % 2);
        const add = 4 + i;
        const sub = 2 + (i % 3);
        if (!isWordMix) {
          if (i < 5) {
            answer = gCount * per + add - sub;
            promptVi = `Tính kết quả hỗn hợp (+ − ×): ${gCount} × ${per} + ${add} - ${sub} = ?`;
            promptEn = `Compute mixed expression: ${gCount} × ${per} + ${add} - ${sub} = ?`;
            expVi = `Nhân trước: ${gCount} × ${per} = ${gCount * per}, rồi ${gCount * per} + ${add} - ${sub} = ${answer}.`;
            expEn = `${gCount * per} + ${add} - ${sub} = ${answer}.`;
          } else {
            const total = 2 * (4 + (i % 4));
            answer = total / 2 + add - sub;
            promptVi = `Tính giá trị biểu thức (+ − ÷): ${total} ÷ 2 + ${add} - ${sub} = ?`;
            promptEn = `Evaluate: ${total} ÷ 2 + ${add} - ${sub} = ?`;
            expVi = `Chia trước: ${total} ÷ 2 = ${total / 2}, rồi ${total / 2} + ${add} - ${sub} = ${answer}.`;
            expEn = `${total / 2} + ${add} - ${sub} = ${answer}.`;
          }
        } else {
          const groups = 2 + (i % 2);
          const each = 4;
          const total = groups * each + 4;
          answer = total / 2 - 1;
          promptVi = `Lan có ${groups} túi, mỗi túi ${each} viên kẹo và thêm 4 viên rời. Lan chia đều tất cả cho 2 bạn rồi ăn 1 viên ở phần mình. Lan còn mấy viên?`;
          promptEn = `Lan has ${groups} bags of ${each} candies plus 4 loose ones. She splits all equally for 2 friends then eats 1. How many left?`;
          expVi = `Tổng kẹo: ${groups}×${each} + 4 = ${total}. Chia 2 được ${total / 2}, ăn 1 còn ${answer}.`;
          expEn = `(${groups}×${each} + 4) ÷ 2 - 1 = ${answer}.`;
        }
      } else if (grade === 2) {
        const a = 3 + (i % 3);
        const b = 4 + (i % 5);
        const d = 2 + (i % 3);
        const q = 3 + (i % 4);
        const c = d * q;
        if (!isWordMix) {
          if (i % 2 === 0) {
            answer = a * b + c / d - 2;
            promptVi = `Tính giá trị (+ − × ÷): ${a} × ${b} + ${c} ÷ ${d} - 2 = ?`;
            promptEn = `Evaluate (+ − × ÷): ${a} × ${b} + ${c} ÷ ${d} - 2 = ?`;
            expVi = `Nhân chia trước: ${a}×${b}=${a * b} và ${c}÷${d}=${q}. Sau đó ${a * b} + ${q} - 2 = ${answer}.`;
            expEn = `${a * b} + ${q} - 2 = ${answer}.`;
          } else {
            const rhs = a * b + 5 - 3;
            answer = b;
            promptVi = `Tìm X biết: X × ${a} + 5 - 3 = ${rhs}`;
            promptEn = `Find X: X × ${a} + 5 - 3 = ${rhs}`;
            expVi = `X × ${a} + 2 = ${rhs} => X × ${a} = ${a * b} => X = ${b}.`;
            expEn = `X × ${a} = ${a * b} => X = ${b}.`;
          }
        } else {
          answer = (a * b + c) / d - 1;
          // ensure exact integer
          const k = 2 + (i % 4);
          const totalItems = d * k + 6;
          const xVal = totalItems - 6;
          answer = (xVal + 6) / d + 4 - 2;
          promptVi = `Có ${a} gói bánh, mỗi gói ${b} chiếc. Lấy bớt ${a * b - xVal} chiếc, số còn lại thêm 6 chiếc rồi chia đều vào ${d} đĩa, mỗi đĩa cộng thêm 4 rồi bớt 2. Mỗi đĩa có mấy chiếc?`;
          promptEn = `From ${a} packs of ${b} cakes, remove ${a * b - xVal}, add 6, divide equally into ${d} plates, then add 4 and subtract 2 per plate. How many per plate?`;
          expVi = `Còn ${xVal} + 6 = ${xVal + 6} chiếc; chia ${d} được ${(xVal + 6) / d}; cộng 4 trừ 2 = ${answer}.`;
          expEn = `(${xVal} + 6) ÷ ${d} + 4 - 2 = ${answer}.`;
        }
      } else if (grade === 3) {
        const a = 12 + i * 3;
        const b = 4 + (i % 4);
        const d = 3 + (i % 4);
        const q = 8 + i * 2;
        const c = d * q;
        if (!isWordMix) {
          if (i % 2 === 0) {
            answer = a * b - c / d + 15;
            promptVi = `Tính giá trị (+ − × ÷): ${a} × ${b} - ${c} ÷ ${d} + 15 = ?`;
            promptEn = `Calculate (+ − × ÷): ${a} × ${b} - ${c} ÷ ${d} + 15 = ?`;
            expVi = `${a}×${b}=${a * b}; ${c}÷${d}=${q}. Vậy ${a * b} - ${q} + 15 = ${answer}.`;
            expEn = `${a * b} - ${q} + 15 = ${answer}.`;
          } else {
            const x = 14 + i * 2;
            const rhs = (x + 6) * 3 - 10;
            answer = x;
            promptVi = `Tìm X biết: (X + 6) × 3 - 10 = ${rhs}`;
            promptEn = `Solve for X: (X + 6) × 3 - 10 = ${rhs}`;
            expVi = `(X + 6) × 3 = ${rhs + 10} => X + 6 = ${x + 6} => X = ${x}.`;
            expEn = `(X + 6) = ${(rhs + 10) / 3}, so X = ${x}.`;
          }
        } else {
          const packs = 5 + (i % 4);
          const each = 12 + i;
          const sold = 10 + i;
          const boxes = 2 + (i % 3);
          const rem = (packs * each - sold) % boxes;
          const adjSold = sold + rem;
          answer = (packs * each - adjSold) / boxes + 5;
          promptVi = `Cửa hàng có ${packs} thùng, mỗi thùng ${each} quyển vở. Đã bán ${adjSold} quyển, số còn lại xếp đều vào ${boxes} kệ rồi đặt thêm 5 quyển lên mỗi kệ. Mỗi kệ có bao nhiêu quyển vở?`;
          promptEn = `A shop has ${packs} boxes of ${each} notebooks, sells ${adjSold}, divides the rest evenly onto ${boxes} shelves, and adds 5 more to each shelf. Notebooks per shelf?`;
          expVi = `(${packs}×${each} - ${adjSold}) ÷ ${boxes} + 5 = ${answer} quyển.`;
          expEn = `(${packs}×${each} - ${adjSold}) ÷ ${boxes} + 5 = ${answer}.`;
        }
      } else if (grade === 4) {
        const m = 15 + i * 5;
        const p1 = 6 + (i % 4);
        const p2 = 10 - p1;
        const d = 12;
        const c = d * (14 + i);
        if (!isWordMix) {
          if (i % 2 === 0) {
            answer = m * p1 + m * p2 - c / d;
            promptVi = `Tính hợp lý (+ − × ÷): ${m} × ${p1} + ${m} × ${p2} - ${c} ÷ ${d} = ?`;
            promptEn = `Compute smartly (+ − × ÷): ${m} × ${p1} + ${m} × ${p2} - ${c} ÷ ${d} = ?`;
            expVi = `${m}×(${p1}+${p2}) = ${m * 10}; ${c}÷${d} = ${c / d}. Kết quả: ${m * 10} - ${c / d} = ${answer}.`;
            expEn = `${m * 10} - ${c / d} = ${answer}.`;
          } else {
            const x = 18 + i * 3;
            const rhs = x * 12 + 120 / 4 - 18;
            answer = x;
            promptVi = `Tìm X biết: X × 12 + 120 ÷ 4 - 18 = ${rhs}`;
            promptEn = `Find X: X × 12 + 120 ÷ 4 - 18 = ${rhs}`;
            expVi = `120 ÷ 4 - 18 = 12 => X × 12 = ${rhs - 12} => X = ${x}.`;
            expEn = `X × 12 + 12 = ${rhs} => X = ${x}.`;
          }
        } else {
          const avg = 36 + i * 4;
          const n = 4;
          const first = 20 + i * 2;
          const second = first * 2;
          const third = 24;
          answer = avg * n - (first + second + third);
          promptVi = `Trung bình cộng của 4 số là ${avg}. Số thứ nhất là ${first}, số thứ hai gấp đôi số thứ nhất, số thứ ba là ${third}. Tìm số thứ tư.`;
          promptEn = `The average of 4 numbers is ${avg}. First is ${first}, second is twice the first, third is ${third}. Find the fourth number.`;
          expVi = `Tổng 4 số = ${avg} × 4 = ${avg * 4}. Số thứ tư = ${avg * 4} - (${first} + ${second} + ${third}) = ${answer}.`;
          expEn = `Sum = ${avg * 4}. Fourth = ${avg * 4} - (${first} + ${second} + ${third}) = ${answer}.`;
        }
      } else {
        // Grade 5 Giỏi: mix decimals/fractions/+ - × ÷
        allowDecimal = true;
        if (!isWordMix) {
          if (i % 2 === 0) {
            const x = roundSmart(2.5 + i * 0.5, 1);
            const y = roundSmart(1.5 + (i % 3) * 0.5, 1);
            const factor = 4;
            const sub = roundSmart(6 / 1.5, 1);
            answer = roundSmart((x + y) * factor - sub, 1);
            promptVi = `Tính giá trị biểu thức (+ − × ÷): (${fmtViNum(x)} + ${fmtViNum(y)}) × ${factor} - 6 ÷ 1,5 = ?`;
            promptEn = `Evaluate (+ − × ÷): (${fmtEnNum(x)} + ${fmtEnNum(y)}) × ${factor} - 6 ÷ 1.5 = ?`;
            expVi = `(${fmtViNum(x + y)}) × ${factor} - 4 = ${fmtViNum((x + y) * factor)} - 4 = ${fmtViNum(answer)}.`;
            expEn = `${fmtEnNum((x + y) * factor)} - 4 = ${fmtEnNum(answer)}.`;
          } else {
            const x = 4 + i * 2;
            const rhs = roundSmart(x * 2.5 + 10 / 2 - 3, 1);
            answer = x;
            allowDecimal = false;
            promptVi = `Tìm X biết: X × 2,5 + 10 ÷ 2 - 3 = ${fmtViNum(rhs)}`;
            promptEn = `Find X: X × 2.5 + 10 ÷ 2 - 3 = ${fmtEnNum(rhs)}`;
            expVi = `10 ÷ 2 - 3 = 2 => X × 2,5 = ${fmtViNum(rhs - 2)} => X = ${x}.`;
            expEn = `X × 2.5 + 2 = ${fmtEnNum(rhs)} => X = ${x}.`;
          }
        } else {
          const basePrice = 20 + i * 5; // nghìn đồng
          const qty = 4;
          const total = basePrice * qty;
          const discount = total * 0.2;
          const friends = 2;
          answer = (total - discount + 8) / friends;
          allowDecimal = false;
          promptVi = `Mua ${qty} quyển sách giá ${basePrice} nghìn đồng/quyển, được giảm 20% tổng tiền rồi cộng thêm 8 nghìn đồng phí bọc sách. Hai bạn chia đều số tiền phải trả, mỗi bạn trả bao nhiêu nghìn đồng?`;
          promptEn = `Buy ${qty} books at ${basePrice}k each with 20% discount, plus 8k wrapping fee. Split equally between 2 friends. How many k each pays?`;
          expVi = `(${qty}×${basePrice} - 20% + 8) ÷ 2 = (${total} - ${discount} + 8) ÷ 2 = ${answer} nghìn đồng.`;
          expEn = `(${total} - ${discount} + 8) ÷ 2 = ${answer}k.`;
        }
      }

      if (isEssay) {
        const strVi = allowDecimal ? fmtViNum(answer) : String(Math.round(answer));
        const strEn = allowDecimal ? fmtEnNum(answer) : String(Math.round(answer));
        const accept = Array.from(new Set([strVi, strEn]));
        qs.push(
          makeEssay({
            id,
            promptVi,
            promptEn,
            acceptableAnswers: accept,
            explanationVi: expVi,
            explanationEn: expEn,
            points: 15,
          })
        );
      } else {
        qs.push(
          makeNumericMcq({
            id,
            promptVi,
            promptEn,
            answer,
            allowDecimal,
            deltas: allowDecimal ? [-1, 1, 2, -0.5] : [-2, 2, 4, -1],
            explanationVi: expVi,
            explanationEn: expEn,
            points: 10,
            rotateIdx: i,
          })
        );
      }
    }
    return qs;
  }

  // LEVEL 4 (XUẤT SẮC): 10 ADVANCED MCQ — MIXING ALL 4 OPS (+ − × ÷)
  for (let i = 0; i < 10; i += 1) {
    const id = `${baseId}-q${i + 1}`;
    if (formIdx === 0) {
      // Biểu thức hỗn hợp (+ − × ÷) & Điền dấu
      if (grade === 0) {
        const target = 5 + i;
        const a = 2 + (i % 3);
        const b = 2;
        const prod = a * b;
        const diff = target - prod;
        if (i % 2 === 0) {
          qs.push(
            makeMcq({
              id,
              promptVi: `Chọn dấu phép tính (+, −, ×, ÷) thích hợp điền vào ô trống: ${a} □ ${b} + ${Math.abs(diff)} = ${a * b + Math.abs(diff)}`,
              promptEn: `Choose the right sign (+, −, ×, ÷): ${a} □ ${b} + ${Math.abs(diff)} = ${a * b + Math.abs(diff)}`,
              correctVi: 'Dấu nhân (×)',
              correctEn: 'Multiplication (×)',
              wrongs: [
                ['Dấu cộng (+)', 'Addition (+)'],
                ['Dấu trừ (−)', 'Subtraction (−)'],
                ['Dấu chia (÷)', 'Division (÷)'],
              ],
              explanationVi: `${a} × ${b} + ${Math.abs(diff)} = ${prod + Math.abs(diff)}.`,
              explanationEn: `${a} × ${b} + ${Math.abs(diff)} = ${prod + Math.abs(diff)}.`,
              points: 15,
              rotateIdx: i,
            })
          );
        } else {
          const even = 4 + (i % 4) * 2;
          const ans = even / 2 + 4 - 1;
          qs.push(
            makeNumericMcq({
              id,
              promptVi: `Thử thách phép tính tổng hợp: (${even} ÷ 2) + (2 × 2) - 1 = ?`,
              promptEn: `Mixed challenge: (${even} ÷ 2) + (2 × 2) - 1 = ?`,
              answer: ans,
              deltas: [-1, 1, 2, 3],
              explanationVi: `${even} ÷ 2 = ${even / 2}; 2 × 2 = 4; ${even / 2} + 4 - 1 = ${ans}.`,
              explanationEn: `${even / 2} + 4 - 1 = ${ans}.`,
              points: 15,
              rotateIdx: i,
            })
          );
        }
      } else {
        const mult = grade === 1 ? 2 : grade === 2 ? 4 : grade === 3 ? 8 : grade === 4 ? 15 : 2.5;
        const k = 3 + (i % 5);
        const div = grade <= 2 ? 2 : 3;
        const rightQ = 4 + i;
        const leftPart = roundSmart(mult * k + mult * (6 - k), 1);
        const val = roundSmart(leftPart - rightQ + 5, 1);
        const isDecimal = grade === 5;
        if (i % 3 === 1) {
          // Điền dấu phép tính
          const x = 4 + grade + (i % 4);
          const y = 2 + (i % 3);
          const z = 5 + i;
          const targetVal = x * y + z - 3;
          qs.push(
            makeMcq({
              id,
              promptVi: `Điền dấu phép tính thích hợp thay cho dấu ?: (${x} ? ${y}) + ${z} - 3 = ${targetVal}`,
              promptEn: `Choose the missing operator: (${x} ? ${y}) + ${z} - 3 = ${targetVal}`,
              correctVi: 'Dấu nhân (×)',
              correctEn: '×',
              wrongs: [
                ['Dấu cộng (+)', '+'],
                ['Dấu trừ (−)', '−'],
                ['Dấu chia (÷)', '÷'],
              ],
              explanationVi: `${x} × ${y} = ${x * y}; ${x * y} + ${z} - 3 = ${targetVal}.`,
              explanationEn: `${x} × ${y} + ${z} - 3 = ${targetVal}.`,
              points: 15,
              rotateIdx: i,
            })
          );
        } else {
          qs.push(
            makeNumericMcq({
              id,
              promptVi: `Tính nhanh biểu thức hỗn hợp (+ − × ÷): ${fmtViNum(mult)} × ${k} + ${fmtViNum(mult)} × ${6 - k} - ${rightQ * div} ÷ ${div} + 5 = ?`,
              promptEn: `Evaluate smartly (+ − × ÷): ${fmtEnNum(mult)} × ${k} + ${fmtEnNum(mult)} × ${6 - k} - ${rightQ * div} ÷ ${div} + 5 = ?`,
              answer: val,
              allowDecimal: isDecimal,
              deltas: isDecimal ? [-2, 2, 5, -1] : [-4, 4, 6, -2],
              explanationVi: `Nhóm ${fmtViNum(mult)}×(${k}+${6 - k}) = ${fmtViNum(leftPart)}; trừ ${rightQ} cộng 5 = ${fmtViNum(val)}.`,
              explanationEn: `${fmtEnNum(leftPart)} - ${rightQ} + 5 = ${fmtEnNum(val)}.`,
              points: 15,
              rotateIdx: i,
            })
          );
        }
      }
    } else {
      // Form 1: Tính ngược & Khôi phục phép tính (+ − × ÷)
      const start = (grade === 0 ? 3 : grade * 3 + 4) + i;
      const mul = grade === 0 ? 2 : 2 + (i % 3);
      const add = 4 + (i % 4) * mul;
      const div = mul;
      // Check exact division: (start * mul + add) / div is integer because add is multiple of mul!
      const afterMul = start * mul;
      const afterAdd = afterMul + add;
      const afterDiv = afterAdd / div;
      const sub = 2 + (i % 3);
      const finalRes = afterDiv - sub;
      qs.push(
        makeNumericMcq({
          id,
          promptVi: `Cỗ máy phép tính (+ − × ÷): Lấy số X nhân với ${mul}, cộng thêm ${add}, chia cho ${div}, rồi trừ đi ${sub} thì được kết quả ${finalRes}. Tìm số X ban đầu.`,
          promptEn: `Number machine (+ − × ÷): Take X, multiply by ${mul}, add ${add}, divide by ${div}, then subtract ${sub} to get ${finalRes}. Find X.`,
          answer: start,
          deltas: [-2, 2, 3, -1],
          explanationVi: `Tính ngược từ cuối: (${finalRes} + ${sub}) × ${div} = ${afterAdd}; (${afterAdd} - ${add}) ÷ ${mul} = ${start}.`,
          explanationEn: `Work backwards: ((${finalRes} + ${sub}) × ${div} - ${add}) ÷ ${mul} = ${start}.`,
          points: 15,
          rotateIdx: i + 1,
        })
      );
    }
  }
  return qs;
}

// =========================================================================
// TOPICS 2..6: LOGIC, ARITHMETIC, NUMBER THEORY, GEOMETRY, COMBINATORICS
// Each topic & level has 2 distinct subType forms, 10 questions per form!
// =========================================================================
function generateThinkingTopicQuestions(
  grade: Grade,
  topic: Exclude<TopicId, 'calculations'>,
  level: CompetencyLevel,
  formIdx: 0 | 1,
  baseId: string,
  visuals: HandcraftedVisuals
): Question[] {
  const qs: Question[] = [];
  const pts = level === 4 ? 15 : 10;

  for (let i = 0; i < 10; i += 1) {
    const id = `${baseId}-q${i + 1}`;
    const isEssay = level === 3 && i >= 5;
    const diffScale = (grade + 1) * level;

    // Default container populated per topic/form
    let promptVi = '';
    let promptEn = '';
    let expVi = '';
    let expEn = '';
    let svg: string | undefined;

    if (topic === 'logic') {
      if (formIdx === 0) {
        // Quy luật hình / dãy chu kỳ / lập bảng
        const mcqCycles = [
          ['●', '▲', '■'],
          ['⭐', '❤️', '🌙'],
          ['A', 'B', 'C', 'D'],
          ['1', '3', '5', '7'],
          ['Đỏ', 'Vàng', 'Xanh', 'Tím'],
        ];
        const essayCycles = [
          ['A', 'B', 'C', 'D'],
          ['1', '3', '5', '7'],
          ['2', '4', '6', '8'],
          ['M', 'N', 'P', 'Q'],
          ['1', '2', '3'],
        ];
        const pool = isEssay ? essayCycles : mcqCycles;
        const cyc = pool[(i + grade) % pool.length];
        const pos = 7 + grade * 4 + i * 2 + level * 3;
        const ansItem = cyc[(pos - 1) % cyc.length];
        if (grade === 0 && i === 0) svg = visuals.preschoolOddOne;
        if (isEssay) {
          promptVi = `Dãy ký tự lặp lại theo chu kỳ: ${cyc.join(' , ')} , ${cyc.join(' , ')} , ... Phần tử đứng ở vị trí thứ ${pos} là gì?`;
          promptEn = `Symbols repeat in cycle ${cyc.join(' , ')}. What is the ${pos}th element?`;
          expVi = `Chu kỳ gồm ${cyc.length} phần tử. Vị trí thứ ${pos} tương ứng với "${ansItem}".`;
          expEn = `Cycle length ${cyc.length}. Position ${pos} corresponds to "${ansItem}".`;
          qs.push(
            makeEssay({
              id,
              promptVi,
              promptEn,
              acceptableAnswers: [ansItem, ansItem.toLowerCase()],
              explanationVi: expVi,
              explanationEn: expEn,
              points: 15,
              svgDiagram: svg,
            })
          );
        } else {
          const wrongs: Array<[string, string]> = cyc
            .filter((x) => x !== ansItem)
            .slice(0, 3)
            .map((x) => [x, x]);
          qs.push(
            makeMcq({
              id,
              promptVi: `Quan sát dãy lặp lại theo quy luật: ${cyc.join(' , ')} , ${cyc.join(' , ')} , ... Phần tử ở vị trí thứ ${pos} là gì?`,
              promptEn: `Repeating pattern: ${cyc.join(' , ')} , ${cyc.join(' , ')} , ... What is the ${pos}th element?`,
              correctVi: ansItem,
              correctEn: ansItem,
              wrongs,
              explanationVi: `Nhóm ${cyc.length} phần tử lặp lại liên tiếp. Vị trí thứ ${pos} ứng với "${ansItem}".`,
              explanationEn: `Cycle of ${cyc.length}: position ${pos} gives "${ansItem}".`,
              points: pts,
              rotateIdx: i,
              svgDiagram: svg,
            })
          );
        }
      } else {
        // Cân thăng bằng / xếp hàng / ngày trong tuần
        if (i === 0 && grade <= 1) svg = visuals.balanceG1;
        if (i % 3 === 0) {
          const totalInLine = 6 + grade * 2 + i;
          const posLeft = 2 + Math.floor((i + grade) / 2);
          const posRight = totalInLine - posLeft + 1;
          promptVi = `Có ${totalInLine} bạn xếp thành một hàng ngang. Bạn Minh đứng thứ ${posLeft} tính từ bên trái sang. Hỏi tính từ bên phải sang thì bạn Minh đứng thứ mấy?`;
          promptEn = `${totalInLine} students stand in a line. Minh is ${posLeft}th from the left. What position is Minh from the right?`;
          expVi = `Số thứ tự từ phải sang = ${totalInLine} - ${posLeft} + 1 = ${posRight}.`;
          expEn = `${totalInLine} - ${posLeft} + 1 = ${posRight}th.`;
          if (isEssay) {
            qs.push(
              makeEssay({
                id,
                promptVi,
                promptEn,
                acceptableAnswers: [String(posRight), `thứ ${posRight}`],
                explanationVi: expVi,
                explanationEn: expEn,
                points: 15,
              })
            );
          } else {
            qs.push(
              makeNumericMcq({
                id,
                promptVi,
                promptEn,
                answer: posRight,
                deltas: [-1, 1, 2, -2],
                explanationVi: expVi,
                explanationEn: expEn,
                points: pts,
                rotateIdx: i,
              })
            );
          }
        } else if (i % 3 === 1) {
          const sqWeight = 2 + grade + (i % 4);
          const squares = 2 + (i % 2);
          const ansW = squares * sqWeight;
          promptVi = `Trên một chiếc cân thăng bằng, đĩa trái có ${squares} hình vuông (mỗi hình nặng ${sqWeight} kg), đĩa phải có 1 quả cân hình tròn. Vậy 1 quả cân hình tròn nặng bao nhiêu kg?`;
          promptEn = `On a balanced scale, ${squares} squares of ${sqWeight} kg each balance 1 circle weight. How heavy is 1 circle?`;
          expVi = `Đĩa trái nặng ${squares} × ${sqWeight} = ${ansW} kg nên hình tròn nặng ${ansW} kg.`;
          expEn = `${squares} × ${sqWeight} = ${ansW} kg.`;
          if (isEssay) {
            qs.push(
              makeEssay({
                id,
                promptVi,
                promptEn,
                acceptableAnswers: [String(ansW), `${ansW} kg`],
                explanationVi: expVi,
                explanationEn: expEn,
                points: 15,
                svgDiagram: svg,
              })
            );
          } else {
            qs.push(
              makeNumericMcq({
                id,
                promptVi,
                promptEn,
                answer: ansW,
                unitVi: 'kg',
                unitEn: 'kg',
                deltas: [-2, 2, 3, -1],
                explanationVi: expVi,
                explanationEn: expEn,
                points: pts,
                rotateIdx: i,
                svgDiagram: svg,
              })
            );
          }
        } else {
          const daysVi = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật'];
          const daysEn = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
          const startIdx = i % 7;
          const addDays = (grade + 1) * 3 + i * 2;
          const endIdx = (startIdx + addDays) % 7;
          promptVi = `Hôm nay là ${daysVi[startIdx]}. Hỏi ${addDays} ngày nữa sẽ là thứ mấy trong tuần?`;
          promptEn = `Today is ${daysEn[startIdx]}. What day of the week will it be in ${addDays} days?`;
          expVi = `${addDays} chia 7 dư ${addDays % 7}. Cộng thêm ${addDays % 7} ngày từ ${daysVi[startIdx]} được ${daysVi[endIdx]}.`;
          expEn = `${addDays} mod 7 = ${addDays % 7}. ${addDays % 7} days after ${daysEn[startIdx]} is ${daysEn[endIdx]}.`;
          if (isEssay) {
            qs.push(
              makeEssay({
                id,
                promptVi,
                promptEn,
                acceptableAnswers: [daysVi[endIdx], daysEn[endIdx]],
                explanationVi: expVi,
                explanationEn: expEn,
                points: 15,
              })
            );
          } else {
            const wrongs = daysVi
              .map((dv, idx) => [dv, daysEn[idx]] as [string, string])
              .filter((_, idx) => idx !== endIdx)
              .slice(0, 3);
            qs.push(
              makeMcq({
                id,
                promptVi,
                promptEn,
                correctVi: daysVi[endIdx],
                correctEn: daysEn[endIdx],
                wrongs,
                explanationVi: expVi,
                explanationEn: expEn,
                points: pts,
                rotateIdx: i,
              })
            );
          }
        }
      }
    } else if (topic === 'arithmetic') {
      if (formIdx === 0) {
        // Tính nhanh & ghép cặp thông minh
        if (grade <= 1) {
          const a = 1 + (i % 5);
          const b = 10 - a;
          const c = 2 + (i % 4);
          const d = (grade === 0 ? 5 : 10) - c;
          const ans = a + b + c + d;
          promptVi = `Tính nhanh tổng sau: ${a} + ${c} + ${b} + ${d} = ?`;
          promptEn = `Calculate quickly: ${a} + ${c} + ${b} + ${d} = ?`;
          expVi = `Ghép cặp (${a} + ${b}) + (${c} + ${d}) = 10 + ${c + d} = ${ans}.`;
          expEn = `Group (${a} + ${b}) + (${c} + ${d}) = ${ans}.`;
          if (isEssay) {
            qs.push(makeEssay({ id, promptVi, promptEn, acceptableAnswers: [String(ans)], explanationVi: expVi, explanationEn: expEn, points: 15 }));
          } else {
            qs.push(makeNumericMcq({ id, promptVi, promptEn, answer: ans, deltas: [-2, 2, 1, -1], explanationVi: expVi, explanationEn: expEn, points: pts, rotateIdx: i }));
          }
        } else {
          const base = grade * 10;
          const a = base + (i + 1);
          const b = base * 2 - (i + 1);
          const c = 15 + i * 2;
          const d = 35 - i * 2;
          const ans = a + b + c + d;
          promptVi = `Tính nhanh bằng cách ghép cặp tròn chục: ${a} + ${c} + ${b} + ${d} = ?`;
          promptEn = `Calculate by pairing into tens: ${a} + ${c} + ${b} + ${d} = ?`;
          expVi = `(${a} + ${b}) + (${c} + ${d}) = ${a + b} + ${c + d} = ${ans}.`;
          expEn = `(${a} + ${b}) + (${c} + ${d}) = ${ans}.`;
          if (isEssay) {
            qs.push(makeEssay({ id, promptVi, promptEn, acceptableAnswers: [String(ans)], explanationVi: expVi, explanationEn: expEn, points: 15 }));
          } else {
            qs.push(makeNumericMcq({ id, promptVi, promptEn, answer: ans, deltas: [-10, 10, 2, -2], explanationVi: expVi, explanationEn: expEn, points: pts, rotateIdx: i }));
          }
        }
      } else {
        // Dãy số có quy luật & Tổng - Hiệu
        if (i % 2 === 0) {
          const step = grade === 0 ? 1 + (i % 2) : 2 + (i % 4) + grade;
          const start = 1 + i + grade;
          const seq = [0, 1, 2, 3, 4, 5].map((k) => start + k * step);
          const ans = seq[4];
          promptVi = `Tìm số thích hợp điền vào dấu ?: ${seq[0]} , ${seq[1]} , ${seq[2]} , ${seq[3]} , ? , ${seq[5]}`;
          promptEn = `Find the missing number: ${seq[0]} , ${seq[1]} , ${seq[2]} , ${seq[3]} , ? , ${seq[5]}`;
          expVi = `Quy luật cộng thêm ${step} vào số đứng trước: ${seq[3]} + ${step} = ${ans}.`;
          expEn = `Add ${step} each step: ${seq[3]} + ${step} = ${ans}.`;
          if (isEssay) {
            qs.push(makeEssay({ id, promptVi, promptEn, acceptableAnswers: [String(ans)], explanationVi: expVi, explanationEn: expEn, points: 15 }));
          } else {
            qs.push(makeNumericMcq({ id, promptVi, promptEn, answer: ans, deltas: [-step, step, 1, -1], explanationVi: expVi, explanationEn: expEn, points: pts, rotateIdx: i }));
          }
        } else {
          const small = (grade + 1) * 2 + i;
          const diff = 2 + (i % 4) * 2;
          const large = small + diff;
          const sum = small + large;
          promptVi = `Tổng của hai số là ${sum}, số lớn hơn số bé ${diff} đơn vị. Tìm số lớn.`;
          promptEn = `The sum of two numbers is ${sum} and their difference is ${diff}. Find the larger number.`;
          expVi = `Số lớn = (${sum} + ${diff}) ÷ 2 = ${large}.`;
          expEn = `Larger number = (${sum} + ${diff}) ÷ 2 = ${large}.`;
          if (isEssay) {
            qs.push(makeEssay({ id, promptVi, promptEn, acceptableAnswers: [String(large)], explanationVi: expVi, explanationEn: expEn, points: 15 }));
          } else {
            qs.push(makeNumericMcq({ id, promptVi, promptEn, answer: large, deltas: [-2, 2, -diff, 4], explanationVi: expVi, explanationEn: expEn, points: pts, rotateIdx: i }));
          }
        }
      }
    } else if (topic === 'number_theory') {
      if (formIdx === 0) {
        // Tính chẵn lẻ & Cấu tạo số
        if (i % 2 === 0) {
          const targetSum = 3 + (i % 6);
          const count = targetSum; // tens digit 1..targetSum -> targetSum numbers!
          promptVi =
            grade === 0
              ? `Trong các số từ 1 đến ${10 + i}, có bao nhiêu số CHẴN?`
              : `Có tất cả bao nhiêu số có hai chữ số mà tổng hai chữ số của nó bằng ${targetSum}?`;
          promptEn =
            grade === 0
              ? `From 1 to ${10 + i}, how many EVEN numbers are there?`
              : `How many 2-digit numbers have a digit sum equal to ${targetSum}?`;
          const ans = grade === 0 ? Math.floor((10 + i) / 2) : count;
          expVi =
            grade === 0
              ? `Các số chẵn từ 1 đến ${10 + i} gồm ${ans} số.`
              : `Chữ số hàng chục chạy từ 1 đến ${targetSum} (hàng đơn vị = ${targetSum} - hàng chục), nên có ${ans} số.`;
          expEn =
            grade === 0
              ? `There are ${ans} even numbers from 1 to ${10 + i}.`
              : `Tens digit goes from 1 to ${targetSum}, giving ${ans} numbers.`;
          if (isEssay) {
            qs.push(makeEssay({ id, promptVi, promptEn, acceptableAnswers: [String(ans)], explanationVi: expVi, explanationEn: expEn, points: 15 }));
          } else {
            qs.push(makeNumericMcq({ id, promptVi, promptEn, answer: ans, deltas: [-1, 1, 2, -2], explanationVi: expVi, explanationEn: expEn, points: pts, rotateIdx: i }));
          }
        } else {
          const oddCnt = 3 + (i % 3) * 2;
          const evenCnt = 2 + (i % 3);
          const isOdd = oddCnt % 2 === 1;
          promptVi = `Tổng của ${oddCnt} số lẻ và ${evenCnt} số chẵn là số chẵn hay số lẻ?`;
          promptEn = `Is the sum of ${oddCnt} odd numbers and ${evenCnt} even numbers even or odd?`;
          const ansVi = isOdd ? 'Số lẻ' : 'Số chẵn';
          const ansEn = isOdd ? 'Odd' : 'Even';
          expVi = `Tổng ${evenCnt} số chẵn là chẵn; tổng ${oddCnt} (số lẻ) các số lẻ là ${ansVi}.`;
          expEn = `Sum of ${oddCnt} odd numbers is ${ansEn}.`;
          if (isEssay) {
            qs.push(makeEssay({ id, promptVi, promptEn, acceptableAnswers: [ansVi, ansEn, isOdd ? 'lẻ' : 'chẵn'], explanationVi: expVi, explanationEn: expEn, points: 15 }));
          } else {
            qs.push(
              makeMcq({
                id,
                promptVi,
                promptEn,
                correctVi: ansVi,
                correctEn: ansEn,
                wrongs: [
                  [isOdd ? 'Số chẵn' : 'Số lẻ', isOdd ? 'Even' : 'Odd'],
                  ['Không xác định', 'Cannot determine'],
                  ['Bằng 0', 'Zero'],
                ],
                explanationVi: expVi,
                explanationEn: expEn,
                points: pts,
                rotateIdx: i,
              })
            );
          }
        }
      } else {
        // Chia hết, số dư & chữ số tận cùng
        if (i % 2 === 0) {
          const d = grade <= 1 ? 2 : grade === 2 ? 3 : 9;
          const prefix = 2 + (i % 5);
          const mid = 1 + (i % 4);
          // Find smallest digit X (0..9) so that prefix-mid-X is divisible by d
          let xAns = 0;
          for (let x = 0; x <= 9; x += 1) {
            const val = prefix * 100 + mid * 10 + x;
            if (val % d === 0) {
              xAns = x;
              break;
            }
          }
          promptVi = `Tìm chữ số X nhỏ nhất (từ 0 đến 9) để số ${prefix}${mid}X chia hết cho ${d}.`;
          promptEn = `Find the smallest digit X (0 to 9) so that the 3-digit number ${prefix}${mid}X is divisible by ${d}.`;
          expVi = `Thử lần lượt X từ 0: ${prefix}${mid}${xAns} chia hết cho ${d}.`;
          expEn = `${prefix}${mid}${xAns} is divisible by ${d}.`;
          if (isEssay) {
            qs.push(makeEssay({ id, promptVi, promptEn, acceptableAnswers: [String(xAns)], explanationVi: expVi, explanationEn: expEn, points: 15 }));
          } else {
            qs.push(makeNumericMcq({ id, promptVi, promptEn, answer: xAns, deltas: [1, 2, 3, -1], explanationVi: expVi, explanationEn: expEn, points: pts, rotateIdx: i }));
          }
        } else {
          const b = 10 + i * 2 + 1;
          const a = 2 + (i % 4);
          const ansDigit = ((b % 10) * (a % 10)) % 10;
          promptVi = `Chữ số tận cùng (hàng đơn vị) của tích ${b} × ${a} × 11 là chữ số nào?`;
          promptEn = `What is the units digit of the product ${b} × ${a} × 11?`;
          expVi = `Nhân các chữ số tận cùng: ${b % 10} × ${a % 10} × 1 = ${(b % 10) * (a % 10)}, chữ số tận cùng là ${ansDigit}.`;
          expEn = `Multiply units digits: ${b % 10} × ${a % 10} × 1 -> ends in ${ansDigit}.`;
          if (isEssay) {
            qs.push(makeEssay({ id, promptVi, promptEn, acceptableAnswers: [String(ansDigit)], explanationVi: expVi, explanationEn: expEn, points: 15 }));
          } else {
            qs.push(makeNumericMcq({ id, promptVi, promptEn, answer: ansDigit, deltas: [1, 2, -1, 3], explanationVi: expVi, explanationEn: expEn, points: pts, rotateIdx: i }));
          }
        }
      }
    } else if (topic === 'geometry') {
      if (formIdx === 0) {
        // Đếm hình & Nhận diện đối xứng
        if (i === 0 && grade <= 1) svg = visuals.trianglesG1;
        if (i === 0 && grade === 2) svg = visuals.symmetryG2;
        if (i % 2 === 0) {
          const rays = 2 + (i % 3) + (grade >= 2 ? 1 : 0);
          const segs = rays;
          const totalTri = (segs * (segs + 1)) / 2;
          promptVi = `Từ đỉnh của một hình tam giác lớn, vẽ các đoạn thẳng xuống cạnh đáy chia cạnh đáy thành ${segs} phần bằng nhau. Có tất cả bao nhiêu hình tam giác tạo thành?`;
          promptEn = `Lines from the top vertex divide the base of a triangle into ${segs} equal segments. How many triangles are formed in total?`;
          expVi = `Số tam giác = 1 + 2 + ... + ${segs} = ${totalTri} hình tam giác.`;
          expEn = `Total triangles = 1 + 2 + ... + ${segs} = ${totalTri}.`;
          if (isEssay) {
            qs.push(makeEssay({ id, promptVi, promptEn, acceptableAnswers: [String(totalTri)], explanationVi: expVi, explanationEn: expEn, points: 15, svgDiagram: svg }));
          } else {
            qs.push(makeNumericMcq({ id, promptVi, promptEn, answer: totalTri, unitVi: 'hình', unitEn: 'triangles', deltas: [-1, 1, 2, -2], explanationVi: expVi, explanationEn: expEn, points: pts, rotateIdx: i, svgDiagram: svg }));
          }
        } else {
          const parts = 3 + (i % 5) + grade;
          const cuts = parts - 1;
          promptVi = `Một sợi dây dài ${parts * 5} cm được cắt thành ${parts} đoạn bằng nhau. Hỏi cần cắt ít nhất mấy nhát cắt thẳng?`;
          promptEn = `A ${parts * 5} cm ribbon is cut into ${parts} equal pieces. How many cuts are needed?`;
          expVi = `Số nhát cắt = số đoạn - 1 = ${parts} - 1 = ${cuts} nhát.`;
          expEn = `Cuts needed = ${parts} - 1 = ${cuts}.`;
          if (isEssay) {
            qs.push(makeEssay({ id, promptVi, promptEn, acceptableAnswers: [String(cuts), `${cuts} nhát`], explanationVi: expVi, explanationEn: expEn, points: 15 }));
          } else {
            qs.push(makeNumericMcq({ id, promptVi, promptEn, answer: cuts, unitVi: 'nhát', unitEn: 'cuts', deltas: [1, -1, 2, 3], explanationVi: expVi, explanationEn: expEn, points: pts, rotateIdx: i }));
          }
        }
      } else {
        // Chu vi, Diện tích & Khối lập phương
        if (i === 0 && grade <= 1) svg = visuals.cubesG1;
        if (i === 0 && grade === 3) svg = visuals.perimeterG3;
        if (i === 0 && grade >= 4) svg = visuals.shadedG5;
        if (grade <= 2 || i % 2 === 0) {
          const side = 2 + grade + (i % 5);
          const isRect = i % 2 === 1 && grade >= 1;
          const width = side;
          const length = side + 2 + (i % 3);
          const perim = isRect ? (length + width) * 2 : side * 4;
          promptVi = isRect
            ? `Một hình chữ nhật có chiều dài ${length} cm và chiều rộng ${width} cm. Chu vi hình chữ nhật đó là bao nhiêu cm?`
            : `Một hình vuông có độ dài cạnh là ${side} cm. Chu vi của hình vuông đó là bao nhiêu cm?`;
          promptEn = isRect
            ? `A rectangle is ${length} cm long and ${width} cm wide. What is its perimeter in cm?`
            : `A square has side length ${side} cm. What is its perimeter in cm?`;
          expVi = isRect
            ? `Chu vi = (${length} + ${width}) × 2 = ${perim} cm.`
            : `Chu vi = ${side} × 4 = ${perim} cm.`;
          expEn = isRect ? `(${length} + ${width}) × 2 = ${perim} cm.` : `${side} × 4 = ${perim} cm.`;
          if (isEssay) {
            qs.push(makeEssay({ id, promptVi, promptEn, acceptableAnswers: [String(perim), `${perim} cm`], explanationVi: expVi, explanationEn: expEn, points: 15, svgDiagram: svg }));
          } else {
            qs.push(makeNumericMcq({ id, promptVi, promptEn, answer: perim, unitVi: 'cm', unitEn: 'cm', deltas: [-2, 2, 4, -4], explanationVi: expVi, explanationEn: expEn, points: pts, rotateIdx: i, svgDiagram: svg }));
          }
        } else {
          const base = 6 + grade + (i % 4) * 2;
          const h = 4 + (i % 3) * 2;
          const area = (base * h) / 2;
          promptVi = `Một hình tam giác có đáy ${base} cm và chiều cao ${h} cm. Diện tích tam giác là bao nhiêu cm²?`;
          promptEn = `A triangle has base ${base} cm and height ${h} cm. What is its area in cm²?`;
          expVi = `Diện tích = (${base} × ${h}) ÷ 2 = ${area} cm².`;
          expEn = `Area = (${base} × ${h}) ÷ 2 = ${area} cm².`;
          if (isEssay) {
            qs.push(makeEssay({ id, promptVi, promptEn, acceptableAnswers: [String(area), `${area} cm2`, `${area} cm²`], explanationVi: expVi, explanationEn: expEn, points: 15, svgDiagram: svg }));
          } else {
            qs.push(makeNumericMcq({ id, promptVi, promptEn, answer: area, unitVi: 'cm²', unitEn: 'cm²', deltas: [-4, 4, base, -2], explanationVi: expVi, explanationEn: expEn, points: pts, rotateIdx: i, svgDiagram: svg }));
          }
        }
      }
    } else {
      // COMBINATORICS
      if (formIdx === 0) {
        // Liệt kê số & Ghép cặp chọn lựa
        if (i % 2 === 0) {
          const shirts = 2 + (i % 3) + (grade >= 3 ? 1 : 0);
          const pants = 2 + ((i + grade) % 3);
          const ways = shirts * pants;
          promptVi = `Bé có ${shirts} chiếc áo khác màu và ${pants} chiếc quần khác kiểu. Có bao nhiêu cách chọn một bộ đồ gồm 1 áo và 1 quần?`;
          promptEn = `You have ${shirts} shirts and ${pants} pants. How many different outfits (1 shirt + 1 pair of pants) can you make?`;
          expVi = `Theo quy tắc nhân: ${shirts} × ${pants} = ${ways} cách chọn.`;
          expEn = `By multiplication principle: ${shirts} × ${pants} = ${ways} outfits.`;
          if (isEssay) {
            qs.push(makeEssay({ id, promptVi, promptEn, acceptableAnswers: [String(ways), `${ways} cách`], explanationVi: expVi, explanationEn: expEn, points: 15 }));
          } else {
            qs.push(makeNumericMcq({ id, promptVi, promptEn, answer: ways, unitVi: 'cách', unitEn: 'ways', deltas: [-1, 1, 2, shirts + pants - ways], explanationVi: expVi, explanationEn: expEn, points: pts, rotateIdx: i }));
          }
        } else {
          const nDigits = grade <= 1 ? 3 : 4;
          const cards = nDigits === 3 ? '1, 2, 5' : '1, 3, 5, 7';
          const count2Digit = nDigits * (nDigits - 1);
          promptVi = `Từ các thẻ số ${cards}, có thể lập được bao nhiêu số có hai chữ số KHÁC NHAU?`;
          promptEn = `Using digit cards ${cards}, how many 2-digit numbers with DISTINCT digits can be formed?`;
          expVi = `Hàng chục có ${nDigits} cách chọn, hàng đơn vị có ${nDigits - 1} cách chọn: ${nDigits} × ${nDigits - 1} = ${count2Digit} số.`;
          expEn = `${nDigits} × ${nDigits - 1} = ${count2Digit} numbers.`;
          if (isEssay) {
            qs.push(makeEssay({ id, promptVi, promptEn, acceptableAnswers: [String(count2Digit), `${count2Digit} số`], explanationVi: expVi, explanationEn: expEn, points: 15 }));
          } else {
            qs.push(makeNumericMcq({ id, promptVi, promptEn, answer: count2Digit, unitVi: 'số', unitEn: 'numbers', deltas: [-2, 2, 3, -1], explanationVi: expVi, explanationEn: expEn, points: pts, rotateIdx: i }));
          }
        }
      } else {
        // Đếm đường đi / Dirichlet / Bắt tay
        if (i === 0 && grade <= 1) svg = visuals.gridPathG1;
        if (i === 0 && grade >= 3) svg = visuals.gridG4;
        if (i % 2 === 0) {
          const players = 4 + (i % 4) + (grade >= 3 ? 2 : 0);
          const matches = (players * (players - 1)) / 2;
          promptVi = `Có ${players} bạn thi đấu cờ vua vòng tròn 1 lượt (mỗi cặp đấu với nhau đúng 1 ván). Có tất cả bao nhiêu ván đấu?`;
          promptEn = `${players} players compete in a round-robin chess tournament where every pair plays once. How many games are played?`;
          expVi = `Số ván = ${players} × ${players - 1} ÷ 2 = ${matches} ván.`;
          expEn = `${players} × ${players - 1} ÷ 2 = ${matches} games.`;
          if (isEssay) {
            qs.push(makeEssay({ id, promptVi, promptEn, acceptableAnswers: [String(matches), `${matches} ván`], explanationVi: expVi, explanationEn: expEn, points: 15, svgDiagram: svg }));
          } else {
            qs.push(makeNumericMcq({ id, promptVi, promptEn, answer: matches, unitVi: 'ván', unitEn: 'games', deltas: [-2, 2, 3, -1], explanationVi: expVi, explanationEn: expEn, points: pts, rotateIdx: i, svgDiagram: svg }));
          }
        } else {
          const colors = 2 + (i % 3) + (grade >= 4 ? 1 : 0);
          const minDraw = colors + 1;
          promptVi = `Trong hộp có bi gồm ${colors} màu khác nhau (mỗi màu có ít nhất 5 viên). Lấy ngẫu nhiên không nhìn ít nhất bao nhiêu viên để CHẮC CHẮN có 2 viên cùng màu?`;
          promptEn = `A box contains marbles of ${colors} different colors (at least 5 of each). At least how many marbles must be drawn blindly to guarantee 2 of the same color?`;
          expVi = `Theo nguyên lý chuồng bồ câu: trường hợp xấu nhất lấy ${colors} viên khác màu. Viên thứ ${minDraw} chắc chắn trùng màu.`;
          expEn = `Worst case: ${colors} different colors. The ${minDraw}th marble guarantees a pair.`;
          if (isEssay) {
            qs.push(makeEssay({ id, promptVi, promptEn, acceptableAnswers: [String(minDraw), `${minDraw} viên`], explanationVi: expVi, explanationEn: expEn, points: 15 }));
          } else {
            qs.push(makeNumericMcq({ id, promptVi, promptEn, answer: minDraw, unitVi: 'viên', unitEn: 'marbles', deltas: [-1, 1, 2, 3], explanationVi: expVi, explanationEn: expEn, points: pts, rotateIdx: i }));
          }
        }
      }
    }

    // Keep unused helper quiet
    void diffScale;
    void lcm;
  }

  return qs;
}

const TOPIC_META_MINI: Record<TopicId, { nameVi: string; nameEn: string }> = {
  calculations: { nameVi: 'Phép tính (+ − × ÷)', nameEn: 'Arithmetic Operations' },
  logic: { nameVi: 'Tư duy logic', nameEn: 'Logical Thinking' },
  arithmetic: { nameVi: 'Số học', nameEn: 'Arithmetic' },
  number_theory: { nameVi: 'Lý thuyết số', nameEn: 'Number Theory' },
  geometry: { nameVi: 'Hình học', nameEn: 'Geometry' },
  combinatorics: { nameVi: 'Tổ hợp', nameEn: 'Combinatorics' },
};

const FORM_PAIRS_BY_LEVEL: Record<Exclude<TopicId, 'calculations'>, Record<CompetencyLevel, [number, number]>> = {
  logic: { 1: [0, 1], 2: [2, 3], 3: [0, 2], 4: [1, 3] },
  arithmetic: { 1: [0, 1], 2: [2, 3], 3: [0, 2], 4: [1, 3] },
  number_theory: { 1: [0, 1], 2: [2, 3], 3: [0, 2], 4: [1, 3] },
  geometry: { 1: [0, 1], 2: [2, 3], 3: [0, 2], 4: [1, 3] },
  combinatorics: { 1: [0, 1], 2: [2, 3], 3: [0, 2], 4: [1, 3] },
};

const CALC_FORMS_BY_LEVEL: Record<CompetencyLevel, [string, string]> = {
  1: ['Phép cộng', 'Phép trừ'],
  2: ['Phép nhân', 'Phép chia'],
  3: ['Trộn 4 phép tính (+ − × ÷) & Tìm X', 'Toán lời văn phối hợp (+ − × ÷)'],
  4: ['Biểu thức hỗn hợp (+ − × ÷) & Điền dấu', 'Tính ngược & Khôi phục phép tính (+ − × ÷)'],
};

const CALC_FORMS_EN_BY_LEVEL: Record<CompetencyLevel, [string, string]> = {
  1: ['Addition', 'Subtraction'],
  2: ['Multiplication', 'Division'],
  3: ['Mixed (+ − × ÷) & Find X', 'Multi-Step Mixed Word Problems'],
  4: ['Mixed Expressions & Operators', 'Working Backwards (+ − × ÷)'],
};

export function generateFullCurriculumLessons(
  now: string,
  visuals: HandcraftedVisuals
): Lesson[] {
  const grades: Grade[] = [0, 1, 2, 3, 4, 5];
  const topics: TopicId[] = [
    'calculations',
    'logic',
    'arithmetic',
    'number_theory',
    'geometry',
    'combinatorics',
  ];
  const levels: CompetencyLevel[] = [1, 2, 3, 4];

  const lessons: Lesson[] = [];

  for (const grade of grades) {
    for (const topic of topics) {
      for (const level of levels) {
        for (const formIdx of [0, 1] as const) {
          const baseId = `lesson-g${grade}-${topic}-l${level}-f${formIdx + 1}`;
          let subTypeVi = '';
          let subTypeEn = '';
          let questions: Question[];

          if (topic === 'calculations') {
            subTypeVi = CALC_FORMS_BY_LEVEL[level][formIdx];
            subTypeEn = CALC_FORMS_EN_BY_LEVEL[level][formIdx];
            questions = generateCalculationsQuestions(grade, level, formIdx, baseId);
          } else {
            const pair = FORM_PAIRS_BY_LEVEL[topic][level];
            subTypeVi = TOPIC_SUBTYPES[topic][pair[formIdx]];
            subTypeEn = subTypeVi;
            questions = generateThinkingTopicQuestions(
              grade,
              topic,
              level,
              formIdx,
              baseId,
              visuals
            );
          }

          const gVi = gradeLabelVi(grade);
          const gEn = gradeLabelEn(grade);
          const tMeta = TOPIC_META_MINI[topic];

          lessons.push({
            id: baseId,
            titleVi: `${gVi} · Cấp độ ${level}: ${subTypeVi}`,
            titleEn: `${gEn} · Level ${level}: ${subTypeEn}`,
            descriptionVi: `Chủ đề ${tMeta.nameVi} — Dạng: ${subTypeVi} (10 bài tập rèn luyện chuẩn cấp độ ${level}).`,
            descriptionEn: `${tMeta.nameEn} — Form: ${subTypeEn} (10 calibrated exercises).`,
            grade,
            topic,
            subType: subTypeVi,
            level,
            defaultLanguage: 'bilingual',
            sourcePdfId: pdfForGrade(grade),
            published: true,
            questions,
            createdBy: 'system',
            createdAt: now,
            updatedAt: now,
          });
        }
      }
    }
  }

  return lessons;
}
