import fs from 'fs';
import path from 'path';
import type {
  AttemptSubmission,
  CompetencyLevel,
  Grade,
  Lesson,
  PdfDocument,
  TopicId,
} from '../src/types.ts';

export interface ServerUserRecord {
  id: string;
  username: string;
  fullName: string;
  role: 'teacher' | 'student';
  grade?: Grade;
  className?: string;
  passwordHash: string;
  stars: number;
  badges: string[];
  isDemo?: boolean;
  createdAt: string;
}

export interface DatabaseState {
  users: ServerUserRecord[];
  pdfs: PdfDocument[];
  lessons: Lesson[];
  submissions: AttemptSubmission[];
}

export function buildBundledPdfs(): PdfDocument[] {
  const candidates: {
    id: string;
    grade: Grade;
    title: string;
    fileName: string;
    storageFileName: string;
  }[] = [
    {
      id: 'pdf-timo-g1',
      grade: 1,
      title: 'Bộ đề ôn luyện TIMO Khối 1 (Bản gốc PDF)',
      fileName: 'TIMO Khoi 1.pdf',
      storageFileName: 'TIMO_Kh_i_1__61ab4873.pdf',
    },
    {
      id: 'pdf-timo-g2',
      grade: 2,
      title: 'Bộ đề ôn luyện TIMO Khối 2 (Bản gốc PDF)',
      fileName: 'TIMO Khoi 2.pdf',
      storageFileName: 'TIMO_Kh_i_2_bf128744.pdf',
    },
    {
      id: 'pdf-timo-g3',
      grade: 3,
      title: 'Bộ đề ôn luyện TIMO Khối 3 (Bản gốc PDF)',
      fileName: 'TIMO Khoi 3.pdf',
      storageFileName: 'TIMO_Kh_i_3_bfaf6ac5.pdf',
    },
    {
      id: 'pdf-timo-g4',
      grade: 4,
      title: 'Bộ đề ôn luyện TIMO Khối 4 (Bản gốc PDF)',
      fileName: 'TIMO Khoi 4.pdf',
      storageFileName: 'TIMO_Kh_i_4_9ac77626.pdf',
    },
    {
      id: 'pdf-timo-g5',
      grade: 5,
      title: 'Bộ đề ôn luyện TIMO Khối 5 (Bản gốc PDF)',
      fileName: 'TIMO Khoi 5.pdf',
      storageFileName: 'TIMO_Kh_i_5_f4468ac0.pdf',
    },
  ];

  const baseDir = path.resolve(process.cwd(), 'public', 'assets', 'aistudio');
  const now = new Date().toISOString();

  return candidates.map((item) => {
    const fullPath = path.join(baseDir, item.storageFileName);
    let size = 0;
    try {
      if (fs.existsSync(fullPath)) {
        size = fs.statSync(fullPath).size;
      }
    } catch {
      size = 0;
    }
    return {
      id: item.id,
      title: item.title,
      fileName: item.fileName,
      grade: item.grade,
      topic: 'all',
      level: 0,
      fileType: 'bundled',
      storageFileName: item.storageFileName,
      fileSizeBytes: size,
      uploadedBy: 'teacher-demo',
      createdAt: now,
    };
  });
}

// Reusable clean mathematical SVG diagrams
const SVG_BALANCE_G1 = `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="360" height="150" rx="10" fill="#F8FAFC"/>
  <line x1="60" y1="125" x2="300" y2="125" stroke="#94A3B8" stroke-width="3" stroke-linecap="round"/>
  <polygon points="180,68 165,125 195,125" fill="#CBD5E1" stroke="#475569" stroke-width="2"/>
  <line x1="75" y1="68" x2="285" y2="68" stroke="#334155" stroke-width="4" stroke-linecap="round"/>
  <rect x="75" y="42" width="24" height="24" rx="4" fill="#0284C7"/>
  <rect x="103" y="42" width="24" height="24" rx="4" fill="#0284C7"/>
  <circle cx="242" cy="54" r="13" fill="#D97706"/>
  <circle cx="272" cy="54" r="13" fill="#D97706"/>
  <text x="180" y="26" text-anchor="middle" font-size="13" font-weight="600" fill="#334155">2 hình vuông = 2 hình tròn (Cân thăng bằng)</text>
</svg>`;

const SVG_TRIANGLES_G1 = `<svg viewBox="0 0 280 160" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="280" height="160" rx="10" fill="#F8FAFC"/>
  <polygon points="140,22 45,135 235,135" fill="#E0F2FE" stroke="#0284C7" stroke-width="3"/>
  <line x1="140" y1="22" x2="140" y2="135" stroke="#0284C7" stroke-width="2.5"/>
  <line x1="140" y1="22" x2="92" y2="135" stroke="#0284C7" stroke-width="2" stroke-dasharray="4 3"/>
</svg>`;

const SVG_CUBES_G1 = `<svg viewBox="0 0 260 170" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="260" height="170" rx="10" fill="#F8FAFC"/>
  <!-- Bottom layer: 3 cubes in L-shape -->
  <g stroke="#0F172A" stroke-width="1.5" stroke-linejoin="round">
    <!-- Left front cube -->
    <polygon points="70,105 100,90 130,105 100,120" fill="#BAE6FD"/>
    <polygon points="70,105 100,120 100,150 70,135" fill="#38BDF8"/>
    <polygon points="100,120 130,105 130,135 100,150" fill="#0284C7"/>
    <!-- Right front cube -->
    <polygon points="130,105 160,90 190,105 160,120" fill="#BAE6FD"/>
    <polygon points="130,105 160,120 160,150 130,135" fill="#38BDF8"/>
    <polygon points="160,120 190,105 190,135 160,150" fill="#0284C7"/>
    <!-- Top cube on left -->
    <polygon points="70,75 100,60 130,75 100,90" fill="#FDE68A"/>
    <polygon points="70,75 100,90 100,120 70,105" fill="#FBBF24"/>
    <polygon points="100,90 130,75 130,105 100,120" fill="#D97706"/>
    <!-- Top cube second level on left -->
    <polygon points="70,45 100,30 130,45 100,60" fill="#FDE68A"/>
    <polygon points="70,45 100,60 100,90 70,75" fill="#FBBF24"/>
    <polygon points="100,60 130,45 130,75 100,90" fill="#D97706"/>
  </g>
</svg>`;

const SVG_GRID_PATH_G1 = `<svg viewBox="0 0 260 180" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="260" height="180" rx="10" fill="#F8FAFC"/>
  <g stroke="#94A3B8" stroke-width="2" fill="none">
    <rect x="50" y="35" width="160" height="110"/>
    <line x1="130" y1="35" x2="130" y2="145"/>
    <line x1="50" y1="90" x2="210" y2="90"/>
  </g>
  <circle cx="50" cy="145" r="9" fill="#059669"/>
  <text x="34" y="150" font-size="13" font-weight="700" fill="#059669">A</text>
  <circle cx="210" cy="35" r="9" fill="#DC2626"/>
  <text x="223" y="40" font-size="13" font-weight="700" fill="#DC2626">B</text>
</svg>`;

const SVG_SYMMETRY_G2 = `<svg viewBox="0 0 260 160" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="260" height="160" rx="10" fill="#F8FAFC"/>
  <g stroke="#CBD5E1" stroke-width="1">
    <rect x="65" y="25" width="32" height="32" fill="#FFFFFF"/>
    <rect x="97" y="25" width="32" height="32" fill="#0284C7"/>
    <rect x="129" y="25" width="32" height="32" fill="#FFFFFF"/>
    <rect x="161" y="25" width="32" height="32" fill="#FFFFFF"/>
    <rect x="65" y="57" width="32" height="32" fill="#0284C7"/>
    <rect x="97" y="57" width="32" height="32" fill="#0284C7"/>
    <rect x="129" y="57" width="32" height="32" fill="#FFFFFF"/>
    <rect x="161" y="57" width="32" height="32" fill="#FFFFFF"/>
    <rect x="65" y="89" width="32" height="32" fill="#FFFFFF"/>
    <rect x="97" y="89" width="32" height="32" fill="#FFFFFF"/>
    <rect x="129" y="89" width="32" height="32" fill="#FFFFFF"/>
    <rect x="161" y="89" width="32" height="32" fill="#FFFFFF"/>
  </g>
  <line x1="129" y1="15" x2="129" y2="132" stroke="#DC2626" stroke-width="2.5" stroke-dasharray="5 3"/>
  <text x="129" y="148" text-anchor="middle" font-size="12" font-weight="600" fill="#DC2626">Trục đối xứng</text>
</svg>`;

const SVG_PERIMETER_G3 = `<svg viewBox="0 0 300 170" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="300" height="170" rx="10" fill="#F8FAFC"/>
  <polygon points="60,30 140,30 140,80 230,80 230,135 60,135" fill="#E0F2FE" stroke="#0284C7" stroke-width="3"/>
  <text x="100" y="22" text-anchor="middle" font-size="12" font-weight="600" fill="#0F172A">8 cm</text>
  <text x="185" y="72" text-anchor="middle" font-size="12" font-weight="600" fill="#0F172A">9 cm</text>
  <text x="40" y="88" text-anchor="middle" font-size="12" font-weight="600" fill="#0F172A">10 cm</text>
  <text x="252" y="112" text-anchor="middle" font-size="12" font-weight="600" fill="#0F172A">5 cm</text>
</svg>`;

const SVG_GRID_G4 = `<svg viewBox="0 0 280 180" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="280" height="180" rx="10" fill="#F8FAFC"/>
  <g stroke="#64748B" stroke-width="2" fill="none">
    <rect x="50" y="30" width="180" height="120"/>
    <line x1="110" y1="30" x2="110" y2="150"/>
    <line x1="170" y1="30" x2="170" y2="150"/>
    <line x1="50" y1="90" x2="230" y2="90"/>
  </g>
  <circle cx="50" cy="150" r="8" fill="#059669"/>
  <text x="32" y="155" font-size="13" font-weight="700" fill="#059669">A</text>
  <circle cx="230" cy="30" r="8" fill="#DC2626"/>
  <text x="242" y="35" font-size="13" font-weight="700" fill="#DC2626">B</text>
</svg>`;

const SVG_SHADED_G5 = `<svg viewBox="0 0 260 170" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="260" height="170" rx="10" fill="#F8FAFC"/>
  <rect x="65" y="25" width="130" height="110" fill="#FFFFFF" stroke="#0F172A" stroke-width="2.5"/>
  <polygon points="65,135 130,25 195,135" fill="#0284C7" fill-opacity="0.28" stroke="#0284C7" stroke-width="2.5"/>
  <text x="130" y="155" text-anchor="middle" font-size="12" font-weight="600" fill="#334155">Hình chữ nhật 12 cm × 8 cm</text>
</svg>`;

export function buildSeedLessons(): Lesson[] {
  const now = new Date().toISOString();

  const SVG_PRESCHOOL_APPLES = `<svg viewBox="0 0 340 150" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="340" height="150" rx="12" fill="#F0FDF4"/>
  <g transform="translate(30,45)">
    <circle cx="25" cy="30" r="18" fill="#EF4444"/><path d="M25,12 Q30,2 38,6" stroke="#16A34A" stroke-width="3" fill="none"/>
    <circle cx="75" cy="30" r="18" fill="#EF4444"/><path d="M75,12 Q80,2 88,6" stroke="#16A34A" stroke-width="3" fill="none"/>
    <circle cx="125" cy="30" r="18" fill="#EF4444"/><path d="M125,12 Q130,2 138,6" stroke="#16A34A" stroke-width="3" fill="none"/>
    <circle cx="175" cy="30" r="18" fill="#EF4444"/><path d="M175,12 Q180,2 188,6" stroke="#16A34A" stroke-width="3" fill="none"/>
    <circle cx="225" cy="30" r="18" fill="#EF4444"/><path d="M225,12 Q230,2 238,6" stroke="#16A34A" stroke-width="3" fill="none"/>
    <circle cx="275" cy="30" r="18" fill="#EF4444"/><path d="M275,12 Q280,2 288,6" stroke="#16A34A" stroke-width="3" fill="none"/>
  </g>
  <text x="170" y="128" text-anchor="middle" font-size="13" font-weight="600" fill="#166534">Bé hãy đếm xem có tất cả bao nhiêu quả táo đỏ?</text>
</svg>`;

  const SVG_PRESCHOOL_ODD_ONE = `<svg viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="360" height="150" rx="12" fill="#EFF6FF"/>
  <circle cx="60" cy="68" r="24" fill="#0284C7"/>
  <text x="60" y="118" text-anchor="middle" font-size="13" font-weight="700" fill="#0F172A">A</text>
  <circle cx="140" cy="68" r="24" fill="#0284C7"/>
  <text x="140" y="118" text-anchor="middle" font-size="13" font-weight="700" fill="#0F172A">B</text>
  <polygon points="220,42 194,92 246,92" fill="#F59E0B"/>
  <text x="220" y="118" text-anchor="middle" font-size="13" font-weight="700" fill="#0F172A">C</text>
  <circle cx="300" cy="68" r="24" fill="#0284C7"/>
  <text x="300" y="118" text-anchor="middle" font-size="13" font-weight="700" fill="#0F172A">D</text>
</svg>`;

  const SVG_PRESCHOOL_HEIGHT = `<svg viewBox="0 0 320 160" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto">
  <rect width="320" height="160" rx="12" fill="#FFFBEB"/>
  <line x1="30" y1="130" x2="290" y2="130" stroke="#D97706" stroke-width="3"/>
  <rect x="55" y="75" width="32" height="55" rx="4" fill="#38BDF8"/>
  <text x="71" y="148" text-anchor="middle" font-size="12" font-weight="700" fill="#0F172A">Tháp 1</text>
  <rect x="144" y="35" width="32" height="95" rx="4" fill="#F59E0B"/>
  <text x="160" y="148" text-anchor="middle" font-size="12" font-weight="700" fill="#0F172A">Tháp 2</text>
  <rect x="233" y="90" width="32" height="40" rx="4" fill="#10B981"/>
  <text x="249" y="148" text-anchor="middle" font-size="12" font-weight="700" fill="#0F172A">Tháp 3</text>
</svg>`;

  const makeLesson = (
    id: string,
    grade: Grade,
    topic: TopicId,
    level: CompetencyLevel,
    titleVi: string,
    titleEn: string,
    descriptionVi: string,
    descriptionEn: string,
    sourcePdfId: string,
    questions: Lesson['questions']
  ): Lesson => ({
    id,
    titleVi,
    titleEn,
    descriptionVi,
    descriptionEn,
    grade,
    topic,
    level,
    defaultLanguage: 'bilingual',
    sourcePdfId,
    published: true,
    questions,
    createdBy: 'teacher-demo',
    createdAt: now,
    updatedAt: now,
  });

  return [
    // ================= MẦM NON (4–5 TUỔI) =================
    makeLesson(
      'lesson-g0-l1-logic',
      0,
      'logic',
      1,
      'Mầm non · Cấp độ 1: Nhận biết hình khối & Tìm điểm khác biệt',
      'Preschool · Level 1: Shapes & Odd One Out',
      'Giúp bé nhận biết hình tròn, tam giác, so sánh cao thấp và tìm hình khác loại.',
      'Help young learners recognize shapes, compare heights, and spot the odd one out.',
      'pdf-timo-g1',
      [
        {
          id: 'q-g0-l1-1',
          type: 'mcq',
          promptVi: 'Bé hãy quan sát 4 hình dưới đây. Hình nào KHÁC với các hình còn lại?',
          promptEn: 'Look at the 4 shapes below. Which one is DIFFERENT from the others?',
          svgDiagram: SVG_PRESCHOOL_ODD_ONE,
          options: [
            { id: 'A', textVi: 'Hình A (Hình tròn)', textEn: 'Shape A (Circle)' },
            { id: 'B', textVi: 'Hình B (Hình tròn)', textEn: 'Shape B (Circle)' },
            { id: 'C', textVi: 'Hình C (Hình tam giác)', textEn: 'Shape C (Triangle)' },
            { id: 'D', textVi: 'Hình D (Hình tròn)', textEn: 'Shape D (Circle)' },
          ],
          correctOption: 'C',
          explanationVi: 'Hình A, B, D đều là hình tròn màu xanh dương. Chỉ có Hình C là hình tam giác màu vàng!',
          explanationEn: 'A, B, and D are blue circles, while C is a yellow triangle.',
          points: 10,
        },
        {
          id: 'q-g0-l1-2',
          type: 'mcq',
          promptVi: 'Quan sát 3 tòa tháp bên dưới. Tòa tháp nào CAO NHẤT?',
          promptEn: 'Look at the 3 towers below. Which tower is the TALLEST?',
          svgDiagram: SVG_PRESCHOOL_HEIGHT,
          options: [
            { id: 'A', textVi: 'Tháp 1 (màu xanh dương)', textEn: 'Tower 1 (Blue)' },
            { id: 'B', textVi: 'Tháp 2 (màu vàng cam)', textEn: 'Tower 2 (Orange)' },
            { id: 'C', textVi: 'Tháp 3 (màu xanh lá)', textEn: 'Tower 3 (Green)' },
            { id: 'D', textVi: 'Cả 3 tháp bằng nhau', textEn: 'All equal' },
          ],
          correctOption: 'B',
          explanationVi: 'Tháp 2 màu vàng cam vươn lên cao nhất so với Tháp 1 và Tháp 3.',
          explanationEn: 'Tower 2 (orange) is clearly the tallest of the three.',
          points: 10,
        },
        {
          id: 'q-g0-l1-3',
          type: 'mcq',
          promptVi: 'Bé đếm xem trong hình có tất cả bao nhiêu quả táo đỏ?',
          promptEn: 'Count how many red apples there are in total.',
          svgDiagram: SVG_PRESCHOOL_APPLES,
          options: [
            { id: 'A', textVi: '4 quả táo', textEn: '4 apples' },
            { id: 'B', textVi: '5 quả táo', textEn: '5 apples' },
            { id: 'C', textVi: '6 quả táo', textEn: '6 apples' },
            { id: 'D', textVi: '7 quả táo', textEn: '7 apples' },
          ],
          correctOption: 'C',
          explanationVi: 'Đếm lần lượt từ trái sang phải: 1, 2, 3, 4, 5, 6 quả táo đỏ.',
          explanationEn: 'Counting left to right gives 6 red apples.',
          points: 10,
        },
        {
          id: 'q-g0-l1-4',
          type: 'mcq',
          promptVi: 'Dãy hình vui vẻ: ⭐ , ❤️ , ⭐ , ❤️ , ⭐ , ? . Hình tiếp theo là hình nào?',
          promptEn: 'Fun pattern: ⭐ , ❤️ , ⭐ , ❤️ , ⭐ , ? . Which icon comes next?',
          options: [
            { id: 'A', textVi: 'Ngôi sao (⭐)', textEn: 'Star (⭐)' },
            { id: 'B', textVi: 'Trái tim (❤️)', textEn: 'Heart (❤️)' },
            { id: 'C', textVi: 'Mặt trăng (🌙)', textEn: 'Moon (🌙)' },
            { id: 'D', textVi: 'Bông hoa (🌸)', textEn: 'Flower (🌸)' },
          ],
          correctOption: 'B',
          explanationVi: 'Quy luật xen kẽ: Sao rồi đến Tim. Sau Ngôi sao (⭐) là Trái tim (❤️).',
          explanationEn: 'The pattern alternates Star, Heart. After Star comes Heart.',
          points: 10,
        },
      ]
    ),
    makeLesson(
      'lesson-g0-l2-arith',
      0,
      'arithmetic',
      2,
      'Mầm non · Cấp độ 2: Tập đếm & Thêm bớt trong phạm vi 10',
      'Preschool · Level 2: Counting & Simple Sums up to 10',
      'Làm quen thêm bớt đồ vật gần gũi và ghép đôi số lượng.',
      'Practice adding and subtracting everyday objects up to 10.',
      'pdf-timo-g1',
      [
        {
          id: 'q-g0-l2-1',
          type: 'mcq',
          promptVi: 'Thỏ Trắng có 3 củ cà rốt. Mẹ cho Thỏ Trắng thêm 2 củ cà rốt nữa. Thỏ Trắng có tất cả mấy củ cà rốt?',
          promptEn: 'White Bunny has 3 carrots. Mom gives 2 more carrots. How many carrots does Bunny have now?',
          options: [
            { id: 'A', textVi: '4 củ cà rốt', textEn: '4 carrots' },
            { id: 'B', textVi: '5 củ cà rốt', textEn: '5 carrots' },
            { id: 'C', textVi: '6 củ cà rốt', textEn: '6 carrots' },
            { id: 'D', textVi: '7 củ cà rốt', textEn: '7 carrots' },
          ],
          correctOption: 'B',
          explanationVi: '3 củ thêm 2 củ là: 3 + 2 = 5 củ cà rốt.',
          explanationEn: '3 + 2 = 5 carrots.',
          points: 10,
        },
        {
          id: 'q-g0-l2-2',
          type: 'mcq',
          promptVi: 'Trên cành cây có 5 chú chim. Có 2 chú chim bay đi mất. Trên cành còn lại mấy chú chim?',
          promptEn: 'There are 5 birds on a branch. 2 birds fly away. How many birds are left?',
          options: [
            { id: 'A', textVi: '2 chú chim', textEn: '2 birds' },
            { id: 'B', textVi: '3 chú chim', textEn: '3 birds' },
            { id: 'C', textVi: '4 chú chim', textEn: '4 birds' },
            { id: 'D', textVi: '7 chú chim', textEn: '7 birds' },
          ],
          correctOption: 'B',
          explanationVi: '5 chú chim bớt đi 2 chú chim còn lại: 5 - 2 = 3 chú chim.',
          explanationEn: '5 - 2 = 3 birds remain.',
          points: 10,
        },
        {
          id: 'q-g0-l2-3',
          type: 'mcq',
          promptVi: 'Trong các số 4, 8, 2, 6, số nào là số LỚN NHẤT?',
          promptEn: 'Among 4, 8, 2, 6, which number is the GREATEST?',
          options: [
            { id: 'A', textVi: '2', textEn: '2' },
            { id: 'B', textVi: '4', textEn: '4' },
            { id: 'C', textVi: '6', textEn: '6' },
            { id: 'D', textVi: '8', textEn: '8' },
          ],
          correctOption: 'D',
          explanationVi: 'So sánh các số: 2 < 4 < 6 < 8, nên số 8 lớn nhất.',
          explanationEn: '8 is the largest among 2, 4, 6, 8.',
          points: 10,
        },
        {
          id: 'q-g0-l2-4',
          type: 'mcq',
          promptVi: 'Mỗi bàn tay có 5 ngón tay. Hỏi 2 bàn tay của bé có tất cả bao nhiêu ngón tay?',
          promptEn: 'Each hand has 5 fingers. How many fingers are on 2 hands in total?',
          options: [
            { id: 'A', textVi: '5 ngón tay', textEn: '5 fingers' },
            { id: 'B', textVi: '8 ngón tay', textEn: '8 fingers' },
            { id: 'C', textVi: '10 ngón tay', textEn: '10 fingers' },
            { id: 'D', textVi: '12 ngón tay', textEn: '12 fingers' },
          ],
          correctOption: 'C',
          explanationVi: 'Hai bàn tay có: 5 + 5 = 10 ngón tay.',
          explanationEn: '5 + 5 = 10 fingers.',
          points: 10,
        },
      ]
    ),
    makeLesson(
      'lesson-g0-l3-geom',
      0,
      'geometry',
      3,
      'Mầm non · Cấp độ 3: Đếm hình & Tự luận vẽ vui (50% TN / 50% TL)',
      'Preschool · Level 3: Counting Shapes & Drawing',
      'Kết hợp chọn đáp án và tự gõ số đếm, bé có thể vẽ thêm trên bảng nháp.',
      '50% multiple-choice and 50% easy number typing with drawing board.',
      'pdf-timo-g1',
      [
        {
          id: 'q-g0-l3-1',
          type: 'mcq',
          promptVi: 'Một chiếc xe ô tô đồ chơi có 4 bánh xe. Hỏi 2 chiếc xe ô tô như thế có bao nhiêu bánh xe?',
          promptEn: 'One toy car has 4 wheels. How many wheels do 2 toy cars have?',
          options: [
            { id: 'A', textVi: '6 bánh xe', textEn: '6 wheels' },
            { id: 'B', textVi: '8 bánh xe', textEn: '8 wheels' },
            { id: 'C', textVi: '10 bánh xe', textEn: '10 wheels' },
            { id: 'D', textVi: '12 bánh xe', textEn: '12 wheels' },
          ],
          correctOption: 'B',
          explanationVi: '4 + 4 = 8 bánh xe.',
          explanationEn: '4 + 4 = 8 wheels.',
          points: 10,
        },
        {
          id: 'q-g0-l3-2',
          type: 'mcq',
          promptVi: 'Hình vuông có mấy cạnh bằng nhau?',
          promptEn: 'How many equal sides does a square have?',
          options: [
            { id: 'A', textVi: '2 cạnh', textEn: '2 sides' },
            { id: 'B', textVi: '3 cạnh', textEn: '3 sides' },
            { id: 'C', textVi: '4 cạnh', textEn: '4 sides' },
            { id: 'D', textVi: '5 cạnh', textEn: '5 sides' },
          ],
          correctOption: 'C',
          explanationVi: 'Hình vuông có 4 cạnh dài bằng nhau.',
          explanationEn: 'A square has 4 equal sides.',
          points: 10,
        },
        {
          id: 'q-g0-l3-3',
          type: 'essay',
          promptVi: 'Bé đếm xem có mấy quả táo ở hình bên trên? Hãy gõ số thích hợp và vẽ thêm quả táo trên bảng nháp nhé!',
          promptEn: 'How many red apples are shown above? Type the number!',
          svgDiagram: SVG_PRESCHOOL_APPLES,
          acceptableAnswers: ['6', '6 quả', '6 apples'],
          explanationVi: 'Có tất cả 6 quả táo đỏ.',
          explanationEn: 'There are 6 red apples in total.',
          points: 15,
        },
        {
          id: 'q-g0-l3-4',
          type: 'essay',
          promptVi: 'Bé có 4 viên kẹo, bạn Bi cho bé thêm 3 viên kẹo nữa. Bây giờ bé có tất cả bao nhiêu viên kẹo?',
          promptEn: 'You have 4 candies and Bi gives you 3 more. How many candies do you have now?',
          acceptableAnswers: ['7', '7 viên', '7 candies'],
          explanationVi: '4 + 3 = 7 viên kẹo.',
          explanationEn: '4 + 3 = 7 candies.',
          points: 15,
        },
      ]
    ),
    makeLesson(
      'lesson-g0-l4-combo',
      0,
      'combinatorics',
      4,
      'Mầm non · Cấp độ 4: Thử thách Tư duy Sáng tạo',
      'Preschool · Level 4: Creative Thinking Challenge',
      'Câu hỏi suy luận thông minh dành cho các bé mầm non yêu thích khám phá.',
      'Fun logic and combination puzzles for curious preschoolers.',
      'pdf-timo-g1',
      [
        {
          id: 'q-g0-l4-1',
          type: 'mcq',
          promptVi: 'Bé có 1 chiếc áo Đỏ, 1 chiếc áo Vàng và 1 chiếc quần Xanh. Bé có mấy cách chọn bộ đồ gồm 1 áo và 1 quần?',
          promptEn: 'You have 1 Red shirt, 1 Yellow shirt, and 1 Blue pair of pants. How many outfits (1 shirt + 1 pants) can you make?',
          options: [
            { id: 'A', textVi: '1 cách', textEn: '1 outfit' },
            { id: 'B', textVi: '2 cách', textEn: '2 outfits' },
            { id: 'C', textVi: '3 cách', textEn: '3 outfits' },
            { id: 'D', textVi: '4 cách', textEn: '4 outfits' },
          ],
          correctOption: 'B',
          explanationVi: 'Bé có 2 bộ: (Áo Đỏ + Quần Xanh) và (Áo Vàng + Quần Xanh) => có 2 cách chọn.',
          explanationEn: 'Red+Blue and Yellow+Blue make 2 outfits.',
          points: 15,
        },
        {
          id: 'q-g0-l4-2',
          type: 'mcq',
          promptVi: 'Cáo Con, Thỏ Trắng và Gấu Nâu xếp hàng chụp ảnh. Gấu Nâu đứng đầu hàng, Thỏ Trắng đứng cuối hàng. Hỏi ai đứng ở giữa?',
          promptEn: 'Fox, Bunny, and Bear stand in a line. Bear is first and Bunny is last. Who stands in the middle?',
          options: [
            { id: 'A', textVi: 'Cáo Con', textEn: 'Fox' },
            { id: 'B', textVi: 'Thỏ Trắng', textEn: 'Bunny' },
            { id: 'C', textVi: 'Gấu Nâu', textEn: 'Bear' },
            { id: 'D', textVi: 'Không ai cả', textEn: 'No one' },
          ],
          correctOption: 'A',
          explanationVi: 'Gấu Nâu đầu hàng, Thỏ Trắng cuối hàng nên Cáo Con đứng chính giữa.',
          explanationEn: 'Bear is first and Bunny is last, so Fox is in the middle.',
          points: 15,
        },
        {
          id: 'q-g0-l4-3',
          type: 'mcq',
          promptVi: 'Trong giỏ có 2 quả cam và 2 quả táo. Mẹ muốn lấy 3 quả bất kỳ. Chắc chắn trong 3 quả lấy ra có ít nhất 1 quả loại nào?',
          promptEn: 'A basket has 2 oranges and 2 apples. If Mom picks 3 fruits, what is guaranteed?',
          options: [
            { id: 'A', textVi: 'Cả 3 quả đều là cam', textEn: 'All 3 are oranges' },
            { id: 'B', textVi: 'Cả 3 quả đều là táo', textEn: 'All 3 are apples' },
            { id: 'C', textVi: 'Có cả cam và táo', textEn: 'Both oranges and apples' },
            { id: 'D', textVi: 'Không có quả táo nào', textEn: 'No apples at all' },
          ],
          correctOption: 'C',
          explanationVi: 'Vì mỗi loại chỉ có 2 quả nên khi lấy 3 quả, chắc chắn phải có cả cam lẫn táo!',
          explanationEn: 'Since there are only 2 of each fruit, picking 3 must include both oranges and apples.',
          points: 15,
        },
        {
          id: 'q-g0-l4-4',
          type: 'mcq',
          promptVi: 'Số bí ẩn nào đứng giữa số 7 và số 9?',
          promptEn: 'Which mystery number is right between 7 and 9?',
          options: [
            { id: 'A', textVi: '6', textEn: '6' },
            { id: 'B', textVi: '8', textEn: '8' },
            { id: 'C', textVi: '10', textEn: '10' },
            { id: 'D', textVi: '5', textEn: '5' },
          ],
          correctOption: 'B',
          explanationVi: 'Khi đếm: 7, 8, 9 nên số ở giữa là số 8.',
          explanationEn: 'Counting 7, 8, 9 puts 8 right in the middle.',
          points: 15,
        },
      ]
    ),

    // ================= KHỐI 1 =================
    makeLesson(
      'lesson-g1-l1-logic',
      1,
      'logic',
      1,
      'Khối 1 · Cấp độ 1: Tư duy logic & Quy luật cơ bản',
      'Grade 1 · Level 1: Basic Logic & Patterns',
      'Làm quen suy luận logic qua hình vẽ, cân thăng bằng và quy luật lặp lại.',
      'Explore visual logic puzzles, balance scales, and repeating patterns.',
      'pdf-timo-g1',
      [
        {
          id: 'q-g1-l1-1',
          type: 'mcq',
          promptVi: 'Quan sát quy luật dãy hình: ● , ▲ , ■ , ● , ▲ , ■ , ● , ? . Hình tiếp theo ở dấu ? là hình nào?',
          promptEn: 'Look at the pattern: ● , ▲ , ■ , ● , ▲ , ■ , ● , ? . Which shape comes next?',
          options: [
            { id: 'A', textVi: 'Hình tròn (●)', textEn: 'Circle (●)' },
            { id: 'B', textVi: 'Hình tam giác (▲)', textEn: 'Triangle (▲)' },
            { id: 'C', textVi: 'Hình vuông (■)', textEn: 'Square (■)' },
            { id: 'D', textVi: 'Hình ngôi sao (★)', textEn: 'Star (★)' },
          ],
          correctOption: 'B',
          explanationVi: 'Nhóm 3 hình (● , ▲ , ■) lặp lại liên tục. Sau hình tròn (●) là hình tam giác (▲).',
          explanationEn: 'The group of 3 shapes (● , ▲ , ■) repeats. After ● comes ▲.',
          points: 10,
        },
        {
          id: 'q-g1-l1-2',
          type: 'mcq',
          promptVi: 'Quan sát chiếc cân thăng bằng dưới đây. Nếu 1 hình vuông nặng 3 kg thì 1 hình tròn nặng bao nhiêu kg?',
          promptEn: 'Look at the balanced scale below. If 1 square weighs 3 kg, how much does 1 circle weigh?',
          svgDiagram: SVG_BALANCE_G1,
          options: [
            { id: 'A', textVi: '2 kg', textEn: '2 kg' },
            { id: 'B', textVi: '3 kg', textEn: '3 kg' },
            { id: 'C', textVi: '4 kg', textEn: '4 kg' },
            { id: 'D', textVi: '6 kg', textEn: '6 kg' },
          ],
          correctOption: 'B',
          explanationVi: '2 hình vuông cân bằng với 2 hình tròn nên 1 hình vuông nặng bằng 1 hình tròn = 3 kg.',
          explanationEn: '2 squares balance 2 circles, so 1 circle weighs the same as 1 square = 3 kg.',
          points: 10,
        },
        {
          id: 'q-g1-l1-3',
          type: 'mcq',
          promptVi: 'Xếp hàng từ trái sang phải: Bạn An đứng thứ 3 từ trái sang. Có bao nhiêu bạn đứng bên trái bạn An?',
          promptEn: 'Students line up from left to right. An is 3rd from the left. How many students are to the left of An?',
          options: [
            { id: 'A', textVi: '1 bạn', textEn: '1 student' },
            { id: 'B', textVi: '2 bạn', textEn: '2 students' },
            { id: 'C', textVi: '3 bạn', textEn: '3 students' },
            { id: 'D', textVi: '4 bạn', textEn: '4 students' },
          ],
          correctOption: 'B',
          explanationVi: 'An đứng ở vị trí thứ 3 nên phía trước (bên trái) An có: 3 - 1 = 2 bạn.',
          explanationEn: 'Since An is 3rd from the left, there are 3 - 1 = 2 students on the left.',
          points: 10,
        },
        {
          id: 'q-g1-l1-4',
          type: 'mcq',
          promptVi: 'Hôm nay là Thứ Tư. Ngày kia (2 ngày sau hôm nay) là thứ mấy?',
          promptEn: 'Today is Wednesday. What day will it be the day after tomorrow (2 days from today)?',
          options: [
            { id: 'A', textVi: 'Thứ Năm', textEn: 'Thursday' },
            { id: 'B', textVi: 'Thứ Sáu', textEn: 'Friday' },
            { id: 'C', textVi: 'Thứ Bảy', textEn: 'Saturday' },
            { id: 'D', textVi: 'Chủ Nhật', textEn: 'Sunday' },
          ],
          correctOption: 'B',
          explanationVi: 'Ngày mai là Thứ Năm, ngày kia (sau 2 ngày) là Thứ Sáu.',
          explanationEn: 'Tomorrow is Thursday, so 2 days after Wednesday is Friday.',
          points: 10,
        },
      ]
    ),
    makeLesson(
      'lesson-g1-l2-arith',
      1,
      'arithmetic',
      2,
      'Khối 1 · Cấp độ 2: Số học & Đếm hình suy luận',
      'Grade 1 · Level 2: Arithmetic & Counting',
      'Rèn kỹ năng tính nhẩm thông minh và đếm hình tam giác lồng nhau.',
      'Practice smart addition and counting overlapping triangles.',
      'pdf-timo-g1',
      [
        {
          id: 'q-g1-l2-1',
          type: 'mcq',
          promptVi: 'Tìm số thích hợp thay cho dấu ?:  2 , 5 , 8 , 11 , ? , 17',
          promptEn: 'Find the missing number:  2 , 5 , 8 , 11 , ? , 17',
          options: [
            { id: 'A', textVi: '12', textEn: '12' },
            { id: 'B', textVi: '13', textEn: '13' },
            { id: 'C', textVi: '14', textEn: '14' },
            { id: 'D', textVi: '15', textEn: '15' },
          ],
          correctOption: 'C',
          explanationVi: 'Mỗi số tăng thêm 3 đơn vị: 11 + 3 = 14 (và 14 + 3 = 17).',
          explanationEn: 'Each number increases by 3: 11 + 3 = 14.',
          points: 10,
        },
        {
          id: 'q-g1-l2-2',
          type: 'mcq',
          promptVi: 'Tính nhanh giá trị biểu thức: 4 + 7 + 6 + 3 = ?',
          promptEn: 'Compute quickly: 4 + 7 + 6 + 3 = ?',
          options: [
            { id: 'A', textVi: '18', textEn: '18' },
            { id: 'B', textVi: '19', textEn: '19' },
            { id: 'C', textVi: '20', textEn: '20' },
            { id: 'D', textVi: '21', textEn: '21' },
          ],
          correctOption: 'C',
          explanationVi: 'Ghép cặp tròn chục: (4 + 6) + (7 + 3) = 10 + 10 = 20.',
          explanationEn: 'Group into tens: (4 + 6) + (7 + 3) = 10 + 10 = 20.',
          points: 10,
        },
        {
          id: 'q-g1-l2-3',
          type: 'mcq',
          promptVi: 'Đếm xem trong hình dưới đây có tất cả bao nhiêu hình tam giác?',
          promptEn: 'How many triangles are there in total in the figure below?',
          svgDiagram: SVG_TRIANGLES_G1,
          options: [
            { id: 'A', textVi: '3 hình tam giác', textEn: '3 triangles' },
            { id: 'B', textVi: '4 hình tam giác', textEn: '4 triangles' },
            { id: 'C', textVi: '5 hình tam giác', textEn: '5 triangles' },
            { id: 'D', textVi: '6 hình tam giác', textEn: '6 triangles' },
          ],
          correctOption: 'D',
          explanationVi: 'Từ đỉnh trên có 4 tia xuống đáy chia thành 3 phần nhỏ. Tổng số tam giác = 3 + 2 + 1 = 6 hình.',
          explanationEn: 'There are 3 single small triangles, 2 pairs, and 1 whole triangle: 3 + 2 + 1 = 6 triangles.',
          points: 10,
        },
        {
          id: 'q-g1-l2-4',
          type: 'mcq',
          promptVi: 'Lan có 12 nhãn vở, Minh có 6 nhãn vở. Lan cần cho Minh bao nhiêu nhãn vở để hai bạn có số nhãn vở bằng nhau?',
          promptEn: 'Lan has 12 stickers and Minh has 6 stickers. How many stickers must Lan give Minh so they have the same number?',
          options: [
            { id: 'A', textVi: '2 nhãn vở', textEn: '2 stickers' },
            { id: 'B', textVi: '3 nhãn vở', textEn: '3 stickers' },
            { id: 'C', textVi: '4 nhãn vở', textEn: '4 stickers' },
            { id: 'D', textVi: '6 nhãn vở', textEn: '6 stickers' },
          ],
          correctOption: 'B',
          explanationVi: 'Tổng số nhãn vở là 12 + 6 = 18. Khi bằng nhau mỗi bạn có 9 nhãn. Lan cho Minh: 12 - 9 = 3 nhãn.',
          explanationEn: 'Total is 18, so each should have 9. Lan gives 12 - 9 = 3 stickers.',
          points: 10,
        },
      ]
    ),
    makeLesson(
      'lesson-g1-l3-geom',
      1,
      'geometry',
      3,
      'Khối 1 · Cấp độ 3: Hình học & Tự luận (50% TN / 50% TL)',
      'Grade 1 · Level 3: Geometry & Mixed Essay',
      'Kết hợp trắc nghiệm và tự luận: đếm khối lập phương và giải thích cách tìm đáp án.',
      '50% multiple-choice and 50% short-answer essay with step-by-step reasoning.',
      'pdf-timo-g1',
      [
        {
          id: 'q-g1-l3-1',
          type: 'mcq',
          promptVi: 'Hình dưới đây được xếp bởi các khối lập phương giống hệt nhau. Có tất cả bao nhiêu khối lập phương?',
          promptEn: 'The figure below is made of identical cubes. How many cubes are there in total?',
          svgDiagram: SVG_CUBES_G1,
          options: [
            { id: 'A', textVi: '3 khối', textEn: '3 cubes' },
            { id: 'B', textVi: '4 khối', textEn: '4 cubes' },
            { id: 'C', textVi: '5 khối', textEn: '5 cubes' },
            { id: 'D', textVi: '6 khối', textEn: '6 cubes' },
          ],
          correctOption: 'B',
          explanationVi: 'Cột bên trái cao 3 khối, cột bên phải có 1 khối. Tổng cộng: 3 + 1 = 4 khối.',
          explanationEn: 'Left column has 3 cubes stacked, right column has 1 cube: 3 + 1 = 4 cubes.',
          points: 10,
        },
        {
          id: 'q-g1-l3-2',
          type: 'mcq',
          promptVi: 'Một sợi dây dài 16 cm được gấp thành một hình vuông có 4 cạnh bằng nhau. Độ dài mỗi cạnh là bao nhiêu cm?',
          promptEn: 'A 16 cm wire is bent into a square with 4 equal sides. What is the length of each side?',
          options: [
            { id: 'A', textVi: '2 cm', textEn: '2 cm' },
            { id: 'B', textVi: '4 cm', textEn: '4 cm' },
            { id: 'C', textVi: '6 cm', textEn: '6 cm' },
            { id: 'D', textVi: '8 cm', textEn: '8 cm' },
          ],
          correctOption: 'B',
          explanationVi: 'Vì 4 + 4 + 4 + 4 = 16 nên mỗi cạnh hình vuông dài 4 cm.',
          explanationEn: '4 equal sides sum to 16 cm, so each side is 16 ÷ 4 = 4 cm.',
          points: 10,
        },
        {
          id: 'q-g1-l3-3',
          type: 'essay',
          promptVi: 'Một hàng có 9 bạn. Bạn Nam đứng chính giữa hàng. Hỏi đứng phía trước bạn Nam có bao nhiêu bạn? (Em hãy nhập đáp số và viết cách làm)',
          promptEn: 'There are 9 students in a line. Nam stands right in the middle. How many students stand in front of Nam?',
          acceptableAnswers: ['4', '4 bạn', '4 students'],
          explanationVi: 'Trừ bạn Nam ở giữa còn 9 - 1 = 8 bạn chia đều 2 phía, nên phía trước có 4 bạn.',
          explanationEn: 'Excluding Nam leaves 8 students split equally on both sides: 4 students in front.',
          points: 15,
        },
        {
          id: 'q-g1-l3-4',
          type: 'essay',
          promptVi: 'Có 2 hình vuông cạnh 2 cm ghép sát cạnh nhau thành một hình chữ nhật. Chu vi của hình chữ nhật mới là bao nhiêu cm?',
          promptEn: 'Two 2 cm squares are placed side by side to form a rectangle. What is the perimeter of the new rectangle in cm?',
          acceptableAnswers: ['12', '12 cm', '12cm'],
          explanationVi: 'Hình chữ nhật mới dài 2 + 2 = 4 cm và rộng 2 cm. Chu vi là 4 + 2 + 4 + 2 = 12 cm.',
          explanationEn: 'The rectangle is 4 cm long and 2 cm wide. Perimeter = 4 + 2 + 4 + 2 = 12 cm.',
          points: 15,
        },
      ]
    ),
    makeLesson(
      'lesson-g1-l4-combo',
      1,
      'combinatorics',
      4,
      'Khối 1 · Cấp độ 4: Đấu trường Tổ hợp TIMO',
      'Grade 1 · Level 4: TIMO Combinatorics Challenge',
      'Câu hỏi chuẩn Olympic TIMO về đếm đường đi và kết hợp đồ vật.',
      'Olympiad-style path counting and combination puzzles.',
      'pdf-timo-g1',
      [
        {
          id: 'q-g1-l4-1',
          type: 'mcq',
          promptVi: 'Bạn Kiến đi từ điểm A đến điểm B theo các đường lưới, chỉ được đi sang phải hoặc đi lên trên. Có bao nhiêu cách đi khác nhau?',
          promptEn: 'An ant walks from A to B along the grid lines, moving only right or up. How many different paths are there?',
          svgDiagram: SVG_GRID_PATH_G1,
          options: [
            { id: 'A', textVi: '4 cách', textEn: '4 paths' },
            { id: 'B', textVi: '5 cách', textEn: '5 paths' },
            { id: 'C', textVi: '6 cách', textEn: '6 paths' },
            { id: 'D', textVi: '8 cách', textEn: '8 paths' },
          ],
          correctOption: 'C',
          explanationVi: 'Trên lưới 2×2, số cách đi tới các nút tăng dần theo tam giác Pascal: góc trên phải có 3 + 3 = 6 cách.',
          explanationEn: 'On a 2×2 grid moving only right and up, there are 6 distinct shortest paths.',
          points: 15,
        },
        {
          id: 'q-g1-l4-2',
          type: 'mcq',
          promptVi: 'Từ 3 thẻ số 1, 2, 5, có thể ghép được bao nhiêu số có hai chữ số khác nhau?',
          promptEn: 'Using digit cards 1, 2, 5, how many different 2-digit numbers with distinct digits can be formed?',
          options: [
            { id: 'A', textVi: '4 số', textEn: '4 numbers' },
            { id: 'B', textVi: '6 số', textEn: '6 numbers' },
            { id: 'C', textVi: '8 số', textEn: '8 numbers' },
            { id: 'D', textVi: '9 số', textEn: '9 numbers' },
          ],
          correctOption: 'B',
          explanationVi: 'Các số lập được là: 12, 15, 21, 25, 51, 52. Tổng cộng có 6 số.',
          explanationEn: 'The valid numbers are 12, 15, 21, 25, 51, 52 — 6 numbers in total.',
          points: 15,
        },
        {
          id: 'q-g1-l4-3',
          type: 'mcq',
          promptVi: 'Trong hộp có 4 viên bi xanh và 4 viên bi đỏ. Cần lấy ra ít nhất bao nhiêu viên bi (không nhìn) để chắc chắn có 2 viên bi cùng màu?',
          promptEn: 'A box has 4 blue and 4 red marbles. At least how many marbles must be drawn blindly to be certain of getting 2 of the same color?',
          options: [
            { id: 'A', textVi: '2 viên', textEn: '2 marbles' },
            { id: 'B', textVi: '3 viên', textEn: '3 marbles' },
            { id: 'C', textVi: '4 viên', textEn: '4 marbles' },
            { id: 'D', textVi: '5 viên', textEn: '5 marbles' },
          ],
          correctOption: 'B',
          explanationVi: 'Theo nguyên lý chuồng bồ câu: trường hợp xấu nhất lấy 1 xanh + 1 đỏ (2 viên). Lấy thêm 1 viên nữa (viên thứ 3) chắc chắn trùng màu.',
          explanationEn: 'Worst case is 1 blue + 1 red. The 3rd marble guarantees a matching pair.',
          points: 15,
        },
        {
          id: 'q-g1-l4-4',
          type: 'mcq',
          promptVi: 'Có 4 bạn nhỏ bắt tay nhau, mỗi bạn bắt tay với tất cả các bạn còn lại đúng 1 lần. Có tất cả bao nhiêu cái bắt tay?',
          promptEn: '4 children shake hands with each other once. How many handshakes take place in total?',
          options: [
            { id: 'A', textVi: '4 cái', textEn: '4 handshakes' },
            { id: 'B', textVi: '6 cái', textEn: '6 handshakes' },
            { id: 'C', textVi: '8 cái', textEn: '8 handshakes' },
            { id: 'D', textVi: '12 cái', textEn: '12 handshakes' },
          ],
          correctOption: 'B',
          explanationVi: 'Số cái bắt tay = 3 + 2 + 1 = 6 cái bắt tay.',
          explanationEn: 'Total handshakes = 3 + 2 + 1 = 6.',
          points: 15,
        },
      ]
    ),

    // ================= KHỐI 2 =================
    makeLesson(
      'lesson-g2-l1-arith',
      2,
      'arithmetic',
      1,
      'Khối 2 · Cấp độ 1: Số học & Quy luật dãy số',
      'Grade 2 · Level 1: Arithmetic & Sequences',
      'Cộng trừ có nhớ thông minh và tìm quy luật dãy số quen thuộc.',
      'Smart addition/subtraction and classic number sequences.',
      'pdf-timo-g2',
      [
        {
          id: 'q-g2-l1-1',
          type: 'mcq',
          promptVi: 'Tính giá trị: 18 + 25 + 12 + 15 = ?',
          promptEn: 'Calculate: 18 + 25 + 12 + 15 = ?',
          options: [
            { id: 'A', textVi: '60', textEn: '60' },
            { id: 'B', textVi: '70', textEn: '70' },
            { id: 'C', textVi: '75', textEn: '75' },
            { id: 'D', textVi: '80', textEn: '80' },
          ],
          correctOption: 'B',
          explanationVi: 'Nhóm (18 + 12) + (25 + 15) = 30 + 40 = 70.',
          explanationEn: 'Group (18 + 12) + (25 + 15) = 30 + 40 = 70.',
          points: 10,
        },
        {
          id: 'q-g2-l1-2',
          type: 'mcq',
          promptVi: 'Tìm số tiếp theo của dãy số: 1 , 2 , 4 , 7 , 11 , ?',
          promptEn: 'Find the next number: 1 , 2 , 4 , 7 , 11 , ?',
          options: [
            { id: 'A', textVi: '14', textEn: '14' },
            { id: 'B', textVi: '15', textEn: '15' },
            { id: 'C', textVi: '16', textEn: '16' },
            { id: 'D', textVi: '17', textEn: '17' },
          ],
          correctOption: 'C',
          explanationVi: 'Hiệu tăng dần: +1, +2, +3, +4, +5. Do đó số tiếp theo là 11 + 5 = 16.',
          explanationEn: 'Differences increase by 1 each step (+1, +2, +3, +4, +5): 11 + 5 = 16.',
          points: 10,
        },
        {
          id: 'q-g2-l1-3',
          type: 'mcq',
          promptVi: 'Mỗi con thỏ có 2 cái tai và 4 cái chân. Hỏi 5 con thỏ có tất cả bao nhiêu cái chân?',
          promptEn: 'Each rabbit has 2 ears and 4 legs. How many legs do 5 rabbits have in total?',
          options: [
            { id: 'A', textVi: '10 chân', textEn: '10 legs' },
            { id: 'B', textVi: '16 chân', textEn: '16 legs' },
            { id: 'C', textVi: '20 chân', textEn: '20 legs' },
            { id: 'D', textVi: '30 chân', textEn: '30 legs' },
          ],
          correctOption: 'C',
          explanationVi: '5 con thỏ có số chân là: 4 × 5 = 20 cái chân.',
          explanationEn: '5 rabbits have 4 × 5 = 20 legs.',
          points: 10,
        },
        {
          id: 'q-g2-l1-4',
          type: 'mcq',
          promptVi: 'Hiện nay anh 11 tuổi, em 5 tuổi. Hỏi 3 năm nữa anh hơn em bao nhiêu tuổi?',
          promptEn: 'The older brother is 11 and the younger is 5. In 3 years, how many years older will the brother be?',
          options: [
            { id: 'A', textVi: '3 tuổi', textEn: '3 years' },
            { id: 'B', textVi: '6 tuổi', textEn: '6 years' },
            { id: 'C', textVi: '8 tuổi', textEn: '8 years' },
            { id: 'D', textVi: '9 tuổi', textEn: '9 years' },
          ],
          correctOption: 'B',
          explanationVi: 'Hiệu số tuổi không thay đổi theo thời gian: 11 - 5 = 6 tuổi.',
          explanationEn: 'Age difference stays constant over time: 11 - 5 = 6 years.',
          points: 10,
        },
      ]
    ),
    makeLesson(
      'lesson-g2-l2-geom',
      2,
      'geometry',
      2,
      'Khối 2 · Cấp độ 2: Hình học & Đối xứng',
      'Grade 2 · Level 2: Symmetry & Spatial Geometry',
      'Nhận diện hình đối xứng qua trục và tính chu vi hình ghép.',
      'Identify mirror symmetry and find perimeters of composite shapes.',
      'pdf-timo-g2',
      [
        {
          id: 'q-g2-l2-1',
          type: 'mcq',
          promptVi: 'Cần tô màu thêm ít nhất bao nhiêu ô vuông màu trắng ở bên phải để hình nhận đường nét đứt màu đỏ làm trục đối xứng?',
          promptEn: 'At least how many white squares on the right must be shaded so the red dashed line becomes a line of symmetry?',
          svgDiagram: SVG_SYMMETRY_G2,
          options: [
            { id: 'A', textVi: '2 ô', textEn: '2 squares' },
            { id: 'B', textVi: '3 ô', textEn: '3 squares' },
            { id: 'C', textVi: '4 ô', textEn: '4 squares' },
            { id: 'D', textVi: '5 ô', textEn: '5 squares' },
          ],
          correctOption: 'B',
          explanationVi: 'Bên trái trục đỏ có 3 ô đã tô xanh (1 ô ở hàng 1 và 2 ô ở hàng 2), nên bên phải cần tô đối xứng đúng 3 ô.',
          explanationEn: 'There are 3 shaded squares on the left, so 3 mirror squares on the right must be shaded.',
          points: 10,
        },
        {
          id: 'q-g2-l2-2',
          type: 'mcq',
          promptVi: 'Một hình tam giác đều có 3 cạnh bằng nhau và mỗi cạnh dài 7 cm. Chu vi hình tam giác đó là bao nhiêu?',
          promptEn: 'An equilateral triangle has 3 equal sides of 7 cm each. What is its perimeter?',
          options: [
            { id: 'A', textVi: '14 cm', textEn: '14 cm' },
            { id: 'B', textVi: '21 cm', textEn: '21 cm' },
            { id: 'C', textVi: '24 cm', textEn: '24 cm' },
            { id: 'D', textVi: '28 cm', textEn: '28 cm' },
          ],
          correctOption: 'B',
          explanationVi: 'Chu vi = 7 + 7 + 7 = 21 cm.',
          explanationEn: 'Perimeter = 7 × 3 = 21 cm.',
          points: 10,
        },
        {
          id: 'q-g2-l2-3',
          type: 'mcq',
          promptVi: 'Một băng giấy hình chữ nhật dài 20 cm được cắt thành 4 đoạn bằng nhau. Hỏi phải cắt mấy nhát cắt?',
          promptEn: 'A 20 cm paper strip is cut into 4 equal pieces. How many cuts are needed?',
          options: [
            { id: 'A', textVi: '2 nhát', textEn: '2 cuts' },
            { id: 'B', textVi: '3 nhát', textEn: '3 cuts' },
            { id: 'C', textVi: '4 nhát', textEn: '4 cuts' },
            { id: 'D', textVi: '5 nhát', textEn: '5 cuts' },
          ],
          correctOption: 'B',
          explanationVi: 'Để chia thành 4 đoạn thẳng cần 4 - 1 = 3 nhát cắt.',
          explanationEn: 'Cutting a strip into 4 pieces requires 4 - 1 = 3 cuts.',
          points: 10,
        },
        {
          id: 'q-g2-l2-4',
          type: 'mcq',
          promptVi: 'Đồng hồ chỉ 3 giờ đúng. Góc tạo bởi kim giờ và kim phút lúc này là góc gì?',
          promptEn: 'A clock shows 3:00. What type of angle is formed by the hour and minute hands?',
          options: [
            { id: 'A', textVi: 'Góc nhọn', textEn: 'Acute angle' },
            { id: 'B', textVi: 'Góc vuông', textEn: 'Right angle' },
            { id: 'C', textVi: 'Góc tù', textEn: 'Obtuse angle' },
            { id: 'D', textVi: 'Góc bẹt', textEn: 'Straight angle' },
          ],
          correctOption: 'B',
          explanationVi: 'Kim phút chỉ số 12, kim giờ chỉ số 3 tạo thành góc vuông (90 độ).',
          explanationEn: 'At 3:00, the hands point to 12 and 3, forming a right angle (90°).',
          points: 10,
        },
      ]
    ),
    makeLesson(
      'lesson-g2-l3-nt',
      2,
      'number_theory',
      3,
      'Khối 2 · Cấp độ 3: Lý thuyết số & Tự luận',
      'Grade 2 · Level 3: Number Theory & Essay',
      'Tính chẵn lẻ, cấu tạo số và giải bài toán tự luận có lời giải.',
      'Parity (odd/even), digit structure, and written explanation problems.',
      'pdf-timo-g2',
      [
        {
          id: 'q-g2-l3-1',
          type: 'mcq',
          promptVi: 'Tổng của 3 số lẻ bất kỳ là số chẵn hay số lẻ?',
          promptEn: 'Is the sum of any 3 odd numbers even or odd?',
          options: [
            { id: 'A', textVi: 'Luôn là số chẵn', textEn: 'Always even' },
            { id: 'B', textVi: 'Luôn là số lẻ', textEn: 'Always odd' },
            { id: 'C', textVi: 'Có thể chẵn hoặc lẻ', textEn: 'Can be either' },
            { id: 'D', textVi: 'Bằng 0', textEn: 'Equals 0' },
          ],
          correctOption: 'B',
          explanationVi: 'Lẻ + Lẻ = Chẵn; Chẵn + Lẻ = Lẻ. Vì vậy tổng 3 số lẻ luôn là số lẻ.',
          explanationEn: 'Odd + Odd = Even, and Even + Odd = Odd.',
          points: 10,
        },
        {
          id: 'q-g2-l3-2',
          type: 'mcq',
          promptVi: 'Có bao nhiêu số có hai chữ số mà chữ số hàng chục bằng chữ số hàng đơn vị?',
          promptEn: 'How many 2-digit numbers have equal tens and ones digits?',
          options: [
            { id: 'A', textVi: '8 số', textEn: '8 numbers' },
            { id: 'B', textVi: '9 số', textEn: '9 numbers' },
            { id: 'C', textVi: '10 số', textEn: '10 numbers' },
            { id: 'D', textVi: '11 số', textEn: '11 numbers' },
          ],
          correctOption: 'B',
          explanationVi: 'Gồm: 11, 22, 33, 44, 55, 66, 77, 88, 99. Có 9 số.',
          explanationEn: '11, 22, 33, 44, 55, 66, 77, 88, 99 — 9 numbers total.',
          points: 10,
        },
        {
          id: 'q-g2-l3-3',
          type: 'essay',
          promptVi: 'Tìm tổng của số lớn nhất có hai chữ số khác nhau và số bé nhất có hai chữ số.',
          promptEn: 'Find the sum of the greatest 2-digit number with distinct digits and the smallest 2-digit number.',
          acceptableAnswers: ['108'],
          explanationVi: 'Số lớn nhất có 2 chữ số khác nhau là 98. Số bé nhất có 2 chữ số là 10. Tổng = 98 + 10 = 108.',
          explanationEn: 'Greatest 2-digit number with distinct digits is 98; smallest 2-digit number is 10. Sum = 98 + 10 = 108.',
          points: 15,
        },
        {
          id: 'q-g2-l3-4',
          type: 'essay',
          promptVi: 'Khi viết các số từ 1 đến 20, chữ số 1 xuất hiện tất cả bao nhiêu lần?',
          promptEn: 'When writing all integers from 1 to 20, how many times does the digit 1 appear?',
          acceptableAnswers: ['12', '12 lần', '12 times'],
          explanationVi: 'Gồm: 1 (1), 10 (1), 11 (2), 12 (1), 13 (1), 14 (1), 15 (1), 16 (1), 17 (1), 18 (1), 19 (1). Tổng = 12 lần.',
          explanationEn: 'Count in 1, 10, 11 (twice), 12..19: 1 + 1 + 2 + 8 = 12 times.',
          points: 15,
        },
      ]
    ),
    makeLesson(
      'lesson-g2-l4-logic',
      2,
      'logic',
      4,
      'Khối 2 · Cấp độ 4: Đấu trường Logic TIMO',
      'Grade 2 · Level 4: TIMO Logic Olympiad',
      'Các bài toán suy luận ngược và suy luận bảng chuẩn TIMO Khối 2.',
      'Reverse reasoning and truth-table logic puzzles.',
      'pdf-timo-g2',
      [
        {
          id: 'q-g2-l4-1',
          type: 'mcq',
          promptVi: 'Bình nghĩ ra một số. Lấy số đó cộng thêm 7, rồi trừ đi 5, cuối cùng nhân với 2 thì được 18. Số Bình nghĩ là số nào?',
          promptEn: 'Binh thinks of a number. He adds 7, subtracts 5, and multiplies by 2 to get 18. What is the original number?',
          options: [
            { id: 'A', textVi: '5', textEn: '5' },
            { id: 'B', textVi: '7', textEn: '7' },
            { id: 'C', textVi: '9', textEn: '9' },
            { id: 'D', textVi: '11', textEn: '11' },
          ],
          correctOption: 'B',
          explanationVi: 'Tính ngược từ cuối: 18 ÷ 2 = 9; 9 + 5 = 14; 14 - 7 = 7.',
          explanationEn: 'Work backwards: 18 ÷ 2 = 9; 9 + 5 = 14; 14 - 7 = 7.',
          points: 15,
        },
        {
          id: 'q-g2-l4-2',
          type: 'mcq',
          promptVi: 'Ba bạn Tùng, Cúc, Mai mặc 3 chiếc áo màu Đỏ, Vàng, Xanh. Tùng không mặc áo Đỏ. Mai mặc áo Xanh. Hỏi Tùng mặc áo màu gì?',
          promptEn: 'Tung, Cuc, and Mai wear Red, Yellow, and Blue shirts. Tung does not wear Red. Mai wears Blue. What color does Tung wear?',
          options: [
            { id: 'A', textVi: 'Màu Đỏ', textEn: 'Red' },
            { id: 'B', textVi: 'Màu Vàng', textEn: 'Yellow' },
            { id: 'C', textVi: 'Màu Xanh', textEn: 'Blue' },
            { id: 'D', textVi: 'Không xác định được', textEn: 'Cannot be determined' },
          ],
          correctOption: 'B',
          explanationVi: 'Mai mặc Xanh nên Tùng chỉ có thể mặc Đỏ hoặc Vàng. Vì Tùng không mặc Đỏ nên Tùng mặc màu Vàng.',
          explanationEn: 'Mai wears Blue, and Tung does not wear Red, so Tung wears Yellow.',
          points: 15,
        },
        {
          id: 'q-g2-l4-3',
          type: 'mcq',
          promptVi: 'Trên đường thẳng trồng 8 cây cách đều nhau, hai cây liên tiếp cách nhau 5 m. Khoảng cách từ cây đầu tiên đến cây cuối cùng là bao nhiêu mét?',
          promptEn: '8 trees are planted in a straight line at equal 5 m intervals. What is the distance from the 1st tree to the 8th tree?',
          options: [
            { id: 'A', textVi: '30 m', textEn: '30 m' },
            { id: 'B', textVi: '35 m', textEn: '35 m' },
            { id: 'C', textVi: '40 m', textEn: '40 m' },
            { id: 'D', textVi: '45 m', textEn: '45 m' },
          ],
          correctOption: 'B',
          explanationVi: '8 cây tạo ra 8 - 1 = 7 khoảng cách. Khoảng cách = 7 × 5 = 35 m.',
          explanationEn: '8 trees have 7 gaps between them: 7 × 5 = 35 m.',
          points: 15,
        },
        {
          id: 'q-g2-l4-4',
          type: 'mcq',
          promptVi: '18 học sinh xếp thành một vòng tròn. Đếm theo chiều kim đồng hồ từ An, bạn Bảo đứng thứ 7 kể từ An (tính An là 1). Nếu đếm ngược chiều kim đồng hồ từ An thì Bảo đứng thứ mấy?',
          promptEn: '18 students stand in a circle. Counting clockwise starting at An (1st), Bao is 7th. What position is Bao if counting counter-clockwise from An (1st)?',
          options: [
            { id: 'A', textVi: 'Thứ 11', textEn: '11th' },
            { id: 'B', textVi: 'Thứ 12', textEn: '12th' },
            { id: 'C', textVi: 'Thứ 13', textEn: '13th' },
            { id: 'D', textVi: 'Thứ 14', textEn: '14th' },
          ],
          correctOption: 'C',
          explanationVi: 'Giữa An và Bảo theo chiều kim đồng hồ có 5 bạn, nên theo chiều ngược lại có 18 - 2 - 5 = 11 bạn ở giữa. Do đó Bảo đứng thứ 11 + 2 = 13.',
          explanationEn: 'From 1st to 7th clockwise covers 6 steps; going counter-clockwise takes 18 - 6 = 12 steps, placing Bao at 1 + 12 = 13th.',
          points: 15,
        },
      ]
    ),

    // ================= KHỐI 3 =================
    makeLesson(
      'lesson-g3-l1-logic',
      3,
      'logic',
      1,
      'Khối 3 · Cấp độ 1: Tư duy logic & Lịch ngày',
      'Grade 3 · Level 1: Logic & Calendar Reasoning',
      'Bài toán ngày tháng, quy luật lặp chu kỳ và suy luận cơ bản.',
      'Calendar puzzles, cyclic remainders, and foundational logic.',
      'pdf-timo-g3',
      [
        {
          id: 'q-g3-l1-1',
          type: 'mcq',
          promptVi: 'Ngày 1 tháng 6 là Thứ Ba. Hỏi ngày 15 tháng 6 cùng năm đó là thứ mấy?',
          promptEn: 'June 1st is a Tuesday. What day of the week is June 15th in the same year?',
          options: [
            { id: 'A', textVi: 'Thứ Hai', textEn: 'Monday' },
            { id: 'B', textVi: 'Thứ Ba', textEn: 'Tuesday' },
            { id: 'C', textVi: 'Thứ Tư', textEn: 'Wednesday' },
            { id: 'D', textVi: 'Thứ Năm', textEn: 'Thursday' },
          ],
          correctOption: 'B',
          explanationVi: 'Từ ngày 1 đến ngày 15 cách nhau 14 ngày = đúng 2 tuần, nên vẫn là Thứ Ba.',
          explanationEn: '15 - 1 = 14 days = exactly 2 weeks, so it is also Tuesday.',
          points: 10,
        },
        {
          id: 'q-g3-l1-2',
          type: 'mcq',
          promptVi: 'Một dãy chữ viết lặp lại: T I M O T I M O T I M O ... Chữ cái thứ 25 là chữ nào?',
          promptEn: 'Letters repeat as T I M O T I M O ... What is the 25th letter?',
          options: [
            { id: 'A', textVi: 'T', textEn: 'T' },
            { id: 'B', textVi: 'I', textEn: 'I' },
            { id: 'C', textVi: 'M', textEn: 'M' },
            { id: 'D', textVi: 'O', textEn: 'O' },
          ],
          correctOption: 'A',
          explanationVi: 'Chu kỳ 4 chữ cái (T, I, M, O). 25 ÷ 4 = 6 dư 1, nên chữ thứ 25 là chữ đầu tiên của chu kỳ: T.',
          explanationEn: 'Cycle of 4 (T, I, M, O). 25 mod 4 = 1, so the 25th letter is T.',
          points: 10,
        },
        {
          id: 'q-g3-l1-3',
          type: 'mcq',
          promptVi: 'Mỗi con gà có 2 chân, mỗi con mèo có 4 chân. Trong sân có 3 con gà và 4 con mèo. Tổng số chân là bao nhiêu?',
          promptEn: 'Chickens have 2 legs and cats have 4 legs. There are 3 chickens and 4 cats. How many legs in total?',
          options: [
            { id: 'A', textVi: '18 chân', textEn: '18 legs' },
            { id: 'B', textVi: '20 chân', textEn: '20 legs' },
            { id: 'C', textVi: '22 chân', textEn: '22 legs' },
            { id: 'D', textVi: '24 chân', textEn: '24 legs' },
          ],
          correctOption: 'C',
          explanationVi: '3 × 2 + 4 × 4 = 6 + 16 = 22 chân.',
          explanationEn: '3 × 2 + 4 × 4 = 6 + 16 = 22 legs.',
          points: 10,
        },
        {
          id: 'q-g3-l1-4',
          type: 'mcq',
          promptVi: 'An cao hơn Bình, Cường thấp hơn Bình, Dũng cao hơn An. Hỏi ai là người cao nhất?',
          promptEn: 'An is taller than Binh, Cuong is shorter than Binh, and Dung is taller than An. Who is the tallest?',
          options: [
            { id: 'A', textVi: 'An', textEn: 'An' },
            { id: 'B', textVi: 'Bình', textEn: 'Binh' },
            { id: 'C', textVi: 'Cường', textEn: 'Cuong' },
            { id: 'D', textVi: 'Dũng', textEn: 'Dung' },
          ],
          correctOption: 'D',
          explanationVi: 'Thứ tự từ cao đến thấp: Dũng > An > Bình > Cường. Dũng cao nhất.',
          explanationEn: 'Order from tallest: Dung > An > Binh > Cuong.',
          points: 10,
        },
      ]
    ),
    makeLesson(
      'lesson-g3-l2-arith',
      3,
      'arithmetic',
      2,
      'Khối 3 · Cấp độ 2: Tính nhanh & Dãy số cách đều',
      'Grade 3 · Level 2: Fast Calculation & Arithmetic Series',
      'Áp dụng tính chất phân phối và ghép cặp dãy số.',
      'Apply distributive property and pairing tricks.',
      'pdf-timo-g3',
      [
        {
          id: 'q-g3-l2-1',
          type: 'mcq',
          promptVi: 'Tính nhanh giá trị: 25 × 17 × 4 = ?',
          promptEn: 'Calculate quickly: 25 × 17 × 4 = ?',
          options: [
            { id: 'A', textVi: '170', textEn: '170' },
            { id: 'B', textVi: '1700', textEn: '1700' },
            { id: 'C', textVi: '1400', textEn: '1400' },
            { id: 'D', textVi: '1800', textEn: '1800' },
          ],
          correctOption: 'B',
          explanationVi: '25 × 4 = 100, sau đó 100 × 17 = 1700.',
          explanationEn: '(25 × 4) × 17 = 100 × 17 = 1700.',
          points: 10,
        },
        {
          id: 'q-g3-l2-2',
          type: 'mcq',
          promptVi: 'Tính tổng: 1 + 2 + 3 + ... + 19 + 20 = ?',
          promptEn: 'Find the sum: 1 + 2 + 3 + ... + 19 + 20 = ?',
          options: [
            { id: 'A', textVi: '190', textEn: '190' },
            { id: 'B', textVi: '200', textEn: '200' },
            { id: 'C', textVi: '210', textEn: '210' },
            { id: 'D', textVi: '220', textEn: '220' },
          ],
          correctOption: 'C',
          explanationVi: 'Có 10 cặp tổng bằng 21: (1+20) + (2+19) + ... = 21 × 10 = 210.',
          explanationEn: 'Pair 1+20, 2+19... giving 10 pairs of 21: 21 × 10 = 210.',
          points: 10,
        },
        {
          id: 'q-g3-l2-3',
          type: 'mcq',
          promptVi: 'Tính giá trị: 36 × 7 + 36 × 3 = ?',
          promptEn: 'Evaluate: 36 × 7 + 36 × 3 = ?',
          options: [
            { id: 'A', textVi: '300', textEn: '300' },
            { id: 'B', textVi: '360', textEn: '360' },
            { id: 'C', textVi: '390', textEn: '390' },
            { id: 'D', textVi: '420', textEn: '420' },
          ],
          correctOption: 'B',
          explanationVi: '36 × (7 + 3) = 36 × 10 = 360.',
          explanationEn: '36 × (7 + 3) = 36 × 10 = 360.',
          points: 10,
        },
        {
          id: 'q-g3-l2-4',
          type: 'mcq',
          promptVi: 'Hai số có tổng là 45, hiệu của chúng là 9. Số lớn hơn là số nào?',
          promptEn: 'The sum of two numbers is 45 and their difference is 9. What is the larger number?',
          options: [
            { id: 'A', textVi: '18', textEn: '18' },
            { id: 'B', textVi: '24', textEn: '24' },
            { id: 'C', textVi: '27', textEn: '27' },
            { id: 'D', textVi: '36', textEn: '36' },
          ],
          correctOption: 'C',
          explanationVi: 'Số lớn = (Tổng + Hiệu) ÷ 2 = (45 + 9) ÷ 2 = 27.',
          explanationEn: 'Larger number = (45 + 9) ÷ 2 = 27.',
          points: 10,
        },
      ]
    ),
    makeLesson(
      'lesson-g3-l3-geom',
      3,
      'geometry',
      3,
      'Khối 3 · Cấp độ 3: Hình học & Chu vi (50% TN / 50% TL)',
      'Grade 3 · Level 3: Perimeter & Geometry Essay',
      'Kỹ thuật dời cạnh tính chu vi hình chữ L và bài toán tự luận.',
      'Edge-shifting perimeter technique and short-answer geometry problems.',
      'pdf-timo-g3',
      [
        {
          id: 'q-g3-l3-1',
          type: 'mcq',
          promptVi: 'Tính chu vi hình chữ L dưới đây (tất cả các góc đều là góc vuông).',
          promptEn: 'Find the perimeter of the L-shaped figure below (all angles are right angles).',
          svgDiagram: SVG_PERIMETER_G3,
          options: [
            { id: 'A', textVi: '44 cm', textEn: '44 cm' },
            { id: 'B', textVi: '48 cm', textEn: '48 cm' },
            { id: 'C', textVi: '54 cm', textEn: '54 cm' },
            { id: 'D', textVi: '64 cm', textEn: '64 cm' },
          ],
          correctOption: 'C',
          explanationVi: 'Dời các cạnh bậc thang ra ngoài, hình có chu vi bằng hình chữ nhật rộng 10 cm, dài (8 + 9) = 17 cm. Chu vi = (17 + 10) × 2 = 54 cm.',
          explanationEn: 'By shifting edges outward, the perimeter equals a 17 cm × 10 cm rectangle: (17 + 10) × 2 = 54 cm.',
          points: 10,
        },
        {
          id: 'q-g3-l3-2',
          type: 'mcq',
          promptVi: 'Một hình chữ nhật có chiều dài gấp đôi chiều rộng và chu vi là 36 cm. Chiều dài hình chữ nhật là bao nhiêu?',
          promptEn: 'A rectangle has length twice its width and a perimeter of 36 cm. What is its length?',
          options: [
            { id: 'A', textVi: '6 cm', textEn: '6 cm' },
            { id: 'B', textVi: '12 cm', textEn: '12 cm' },
            { id: 'C', textVi: '18 cm', textEn: '18 cm' },
            { id: 'D', textVi: '24 cm', textEn: '24 cm' },
          ],
          correctOption: 'B',
          explanationVi: 'Nửa chu vi = 36 ÷ 2 = 18 cm. Chiều dài 2 phần, chiều rộng 1 phần -> tổng 3 phần = 18 cm -> 1 phần = 6 cm, chiều dài = 12 cm.',
          explanationEn: 'Semi-perimeter = 18 cm. Width + 2×Width = 18 -> Width = 6 cm, Length = 12 cm.',
          points: 10,
        },
        {
          id: 'q-g3-l3-3',
          type: 'essay',
          promptVi: 'Một mảnh vườn hình vuông có chu vi 32 m. Diện tích mảnh vườn đó là bao nhiêu m²? (Nhập đáp số và viết cách làm)',
          promptEn: 'A square garden has a perimeter of 32 m. What is its area in m²?',
          acceptableAnswers: ['64', '64 m2', '64 m²'],
          explanationVi: 'Cạnh hình vuông = 32 ÷ 4 = 8 m. Diện tích = 8 × 8 = 64 m².',
          explanationEn: 'Side = 32 ÷ 4 = 8 m. Area = 8 × 8 = 64 m².',
          points: 15,
        },
        {
          id: 'q-g3-l3-4',
          type: 'essay',
          promptVi: 'Cần dùng ít nhất bao nhiêu hình vuông nhỏ cạnh 1 cm để ghép thành một hình vuông lớn cạnh 4 cm?',
          promptEn: 'How many 1 cm × 1 cm unit squares are needed to form a 4 cm × 4 cm square?',
          acceptableAnswers: ['16', '16 hình', '16 squares'],
          explanationVi: 'Diện tích hình vuông lớn là 4 × 4 = 16 cm², nên cần 16 hình vuông nhỏ cạnh 1 cm.',
          explanationEn: '4 × 4 = 16 unit squares.',
          points: 15,
        },
      ]
    ),
    makeLesson(
      'lesson-g3-l4-combo',
      3,
      'combinatorics',
      4,
      'Khối 3 · Cấp độ 4: Đấu trường Tổ hợp TIMO',
      'Grade 3 · Level 4: TIMO Combinatorics Olympiad',
      'Nguyên lý Dirichlet và bài toán ghép cặp nâng cao.',
      'Pigeonhole principle and Olympiad combinatorics.',
      'pdf-timo-g3',
      [
        {
          id: 'q-g3-l4-1',
          type: 'mcq',
          promptVi: 'Trong ngăn kéo có 6 chiếc tất trắng, 5 chiếc tất đen và 4 chiếc tất xanh. Lấy ngẫu nhiên trong bóng tối ít nhất bao nhiêu chiếc tất để chắc chắn có 1 đôi tất cùng màu?',
          promptEn: 'A drawer contains 6 white, 5 black, and 4 blue socks. At least how many socks must be drawn in the dark to guarantee a matching pair?',
          options: [
            { id: 'A', textVi: '3 chiếc', textEn: '3 socks' },
            { id: 'B', textVi: '4 chiếc', textEn: '4 socks' },
            { id: 'C', textVi: '6 chiếc', textEn: '6 socks' },
            { id: 'D', textVi: '7 chiếc', textEn: '7 socks' },
          ],
          correctOption: 'B',
          explanationVi: 'Có 3 màu tất. Trường hợp xấu nhất lấy 3 chiếc khác màu nhau (1 trắng, 1 đen, 1 xanh). Chiếc thứ 4 chắc chắn tạo thành 1 đôi cùng màu.',
          explanationEn: 'With 3 colors, 3 socks could all differ. The 4th sock guarantees a matching pair.',
          points: 15,
        },
        {
          id: 'q-g3-l4-2',
          type: 'mcq',
          promptVi: 'Từ 4 chữ số 0, 2, 5, 7 có thể lập được bao nhiêu số có 3 chữ số khác nhau?',
          promptEn: 'How many 3-digit numbers with distinct digits can be formed from 0, 2, 5, 7?',
          options: [
            { id: 'A', textVi: '12 số', textEn: '12 numbers' },
            { id: 'B', textVi: '18 số', textEn: '18 numbers' },
            { id: 'C', textVi: '24 số', textEn: '24 numbers' },
            { id: 'D', textVi: '36 số', textEn: '36 numbers' },
          ],
          correctOption: 'B',
          explanationVi: 'Chữ số hàng trăm có 3 cách chọn (khác 0), hàng chục có 3 cách, hàng đơn vị có 2 cách: 3 × 3 × 2 = 18 số.',
          explanationEn: 'Hundreds digit: 3 choices (non-zero), tens: 3 choices, ones: 2 choices -> 3 × 3 × 2 = 18.',
          points: 15,
        },
        {
          id: 'q-g3-l4-3',
          type: 'mcq',
          promptVi: 'Có 5 đội bóng thi đấu vòng tròn 1 lượt (mỗi đội gặp nhau đúng 1 lần). Có tất cả bao nhiêu trận đấu?',
          promptEn: '5 teams play in a round-robin tournament where every pair plays once. How many matches are played in total?',
          options: [
            { id: 'A', textVi: '8 trận', textEn: '8 matches' },
            { id: 'B', textVi: '10 trận', textEn: '10 matches' },
            { id: 'C', textVi: '15 trận', textEn: '15 matches' },
            { id: 'D', textVi: '20 trận', textEn: '20 matches' },
          ],
          correctOption: 'B',
          explanationVi: 'Số trận đấu = 4 + 3 + 2 + 1 = 10 trận.',
          explanationEn: 'Total matches = 5 × 4 ÷ 2 = 10.',
          points: 15,
        },
        {
          id: 'q-g3-l4-4',
          type: 'mcq',
          promptVi: 'Một con ốc sên bò lên cột cao 10 m. Ban ngày bò lên 3 m, ban đêm tụt xuống 1 m. Hỏi sau bao nhiêu ngày ốc sên lên tới đỉnh cột?',
          promptEn: 'A snail climbs a 10 m pole. Each day it climbs 3 m and each night it slips down 1 m. On which day does it reach the top?',
          options: [
            { id: 'A', textVi: 'Ngày thứ 4', textEn: 'Day 4' },
            { id: 'B', textVi: 'Ngày thứ 5', textEn: 'Day 5' },
            { id: 'C', textVi: 'Ngày thứ 6', textEn: 'Day 6' },
            { id: 'D', textVi: 'Ngày thứ 7', textEn: 'Day 7' },
          ],
          correctOption: 'B',
          explanationVi: 'Sau 4 ngày đêm ốc sên lên được 4 × (3 - 1) = 8 m? Khoan: sau ngày 1: 3->2; ngày 2: 5->4; ngày 3: 7->6; ngày 4: 9->8; sang ban ngày thứ 5 bò 8 + 3 = 11 >= 10, chạm đỉnh luôn vào ngày thứ 5!',
          explanationEn: 'After 4 full days and nights it is at 8 m. On Day 5 it climbs 3 m to reach the 10 m top before night.',
          points: 15,
        },
      ]
    ),

    // ================= KHỐI 4 =================
    makeLesson(
      'lesson-g4-l1-nt',
      4,
      'number_theory',
      1,
      'Khối 4 · Cấp độ 1: Lý thuyết số & Dấu hiệu chia hết',
      'Grade 4 · Level 1: Number Theory & Divisibility',
      'Vận dụng dấu hiệu chia hết cho 2, 3, 5, 9 và tính chất số học.',
      'Divisibility rules for 2, 3, 5, 9 and digit reasoning.',
      'pdf-timo-g4',
      [
        {
          id: 'q-g4-l1-1',
          type: 'mcq',
          promptVi: 'Tìm chữ số A để số có 4 chữ số 35A4 chia hết cho 9.',
          promptEn: 'Find digit A so that the 4-digit number 35A4 is divisible by 9.',
          options: [
            { id: 'A', textVi: '4', textEn: '4' },
            { id: 'B', textVi: '5', textEn: '5' },
            { id: 'C', textVi: '6', textEn: '6' },
            { id: 'D', textVi: '7', textEn: '7' },
          ],
          correctOption: 'C',
          explanationVi: 'Tổng các chữ số là 3 + 5 + A + 4 = 12 + A. Để chia hết cho 9 thì 12 + A = 18 => A = 6.',
          explanationEn: 'Sum of digits = 12 + A must be a multiple of 9, so A = 6.',
          points: 10,
        },
        {
          id: 'q-g4-l1-2',
          type: 'mcq',
          promptVi: 'Tìm chữ số tận cùng của tích: 1 × 3 × 5 × 7 × 9 × 11.',
          promptEn: 'What is the units digit of the product 1 × 3 × 5 × 7 × 9 × 11?',
          options: [
            { id: 'A', textVi: '0', textEn: '0' },
            { id: 'B', textVi: '1', textEn: '1' },
            { id: 'C', textVi: '5', textEn: '5' },
            { id: 'D', textVi: '9', textEn: '9' },
          ],
          correctOption: 'C',
          explanationVi: 'Tích của các số lẻ có chứa thừa số 5 nên luôn có chữ số tận cùng là 5.',
          explanationEn: 'A product of odd numbers containing 5 always ends in 5.',
          points: 10,
        },
        {
          id: 'q-g4-l1-3',
          type: 'mcq',
          promptVi: 'Số nguyên tố chẵn duy nhất là số nào?',
          promptEn: 'What is the only even prime number?',
          options: [
            { id: 'A', textVi: '0', textEn: '0' },
            { id: 'B', textVi: '2', textEn: '2' },
            { id: 'C', textVi: '4', textEn: '4' },
            { id: 'D', textVi: '6', textEn: '6' },
          ],
          correctOption: 'B',
          explanationVi: 'Số 2 chỉ có đúng hai ước là 1 và chính nó nên là số nguyên tố chẵn duy nhất.',
          explanationEn: '2 has exactly two divisors (1 and 2) and is the only even prime.',
          points: 10,
        },
        {
          id: 'q-g4-l1-4',
          type: 'mcq',
          promptVi: 'Trong các số sau, số nào chia hết cho cả 2, 5 và 3?',
          promptEn: 'Which of the following numbers is divisible by 2, 3, and 5?',
          options: [
            { id: 'A', textVi: '125', textEn: '125' },
            { id: 'B', textVi: '240', textEn: '240' },
            { id: 'C', textVi: '250', textEn: '250' },
            { id: 'D', textVi: '315', textEn: '315' },
          ],
          correctOption: 'B',
          explanationVi: '240 tận cùng là 0 (chia hết cho 2 và 5) và tổng chữ số 2 + 4 + 0 = 6 (chia hết cho 3).',
          explanationEn: '240 ends in 0 (divisible by 2 and 5) and digit sum 2+4+0 = 6 (divisible by 3).',
          points: 10,
        },
      ]
    ),
    makeLesson(
      'lesson-g4-l2-combo',
      4,
      'combinatorics',
      2,
      'Khối 4 · Cấp độ 2: Tổ hợp & Đếm đường đi',
      'Grade 4 · Level 2: Grid Paths & Combinatorics',
      'Phương pháp cộng nút đếm đường đi ngắn nhất trên lưới ô vuông.',
      'Node-addition method for shortest paths on rectangular grids.',
      'pdf-timo-g4',
      [
        {
          id: 'q-g4-l2-1',
          type: 'mcq',
          promptVi: 'Bạn robot đi từ A đến B theo các cạnh ô vuông, chỉ được đi sang phải hoặc đi lên trên. Có tất cả bao nhiêu đường đi?',
          promptEn: 'A robot moves from A to B along grid lines, only right or up. How many shortest paths are there?',
          svgDiagram: SVG_GRID_G4,
          options: [
            { id: 'A', textVi: '6 đường đi', textEn: '6 paths' },
            { id: 'B', textVi: '8 đường đi', textEn: '8 paths' },
            { id: 'C', textVi: '10 đường đi', textEn: '10 paths' },
            { id: 'D', textVi: '12 đường đi', textEn: '12 paths' },
          ],
          correctOption: 'C',
          explanationVi: 'Lưới gồm 3 bước sang phải và 2 bước lên trên. Số đường đi = (5×4) ÷ (2×1) = 10 đường đi.',
          explanationEn: 'Grid requires 3 right steps and 2 up steps: C(5,2) = 10 paths.',
          points: 10,
        },
        {
          id: 'q-g4-l2-2',
          type: 'mcq',
          promptVi: 'Từ nhà đến trường có 3 con đường, từ trường đến thư viện có 4 con đường. Có bao nhiêu cách đi từ nhà đến thư viện qua trường?',
          promptEn: 'There are 3 roads from home to school and 4 roads from school to the library. How many routes go from home to the library via school?',
          options: [
            { id: 'A', textVi: '7 cách', textEn: '7 ways' },
            { id: 'B', textVi: '10 cách', textEn: '10 ways' },
            { id: 'C', textVi: '12 cách', textEn: '12 ways' },
            { id: 'D', textVi: '16 cách', textEn: '16 ways' },
          ],
          correctOption: 'C',
          explanationVi: 'Theo quy tắc nhân: 3 × 4 = 12 cách.',
          explanationEn: 'By multiplication principle: 3 × 4 = 12 ways.',
          points: 10,
        },
        {
          id: 'q-g4-l2-3',
          type: 'mcq',
          promptVi: 'Trong lớp có 31 học sinh. Hỏi có ít nhất bao nhiêu bạn có cùng tháng sinh?',
          promptEn: 'There are 31 students in a class. At least how many students share the same birth month?',
          options: [
            { id: 'A', textVi: '2 bạn', textEn: '2 students' },
            { id: 'B', textVi: '3 bạn', textEn: '3 students' },
            { id: 'C', textVi: '4 bạn', textEn: '4 students' },
            { id: 'D', textVi: '5 bạn', textEn: '5 students' },
          ],
          correctOption: 'B',
          explanationVi: '1 năm có 12 tháng. Nếu mỗi tháng tối đa 2 bạn thì chỉ được 24 bạn. Vì có 31 > 24 nên ít nhất 3 bạn cùng tháng sinh.',
          explanationEn: '31 ÷ 12 = 2 remainder 7, so by Pigeonhole Principle at least 2 + 1 = 3 share a month.',
          points: 10,
        },
        {
          id: 'q-g4-l2-4',
          type: 'mcq',
          promptVi: 'Có bao nhiêu số chẵn có 2 chữ số khác nhau lập từ các chữ số 1, 2, 3, 4?',
          promptEn: 'How many even 2-digit numbers with distinct digits can be formed from 1, 2, 3, 4?',
          options: [
            { id: 'A', textVi: '4 số', textEn: '4 numbers' },
            { id: 'B', textVi: '6 số', textEn: '6 numbers' },
            { id: 'C', textVi: '8 số', textEn: '8 numbers' },
            { id: 'D', textVi: '12 số', textEn: '12 numbers' },
          ],
          correctOption: 'B',
          explanationVi: 'Chữ số hàng đơn vị chọn 2 hoặc 4 (2 cách), hàng chục chọn 3 chữ số còn lại (3 cách) => 2 × 3 = 6 số.',
          explanationEn: 'Ones digit has 2 choices (2 or 4); tens digit has 3 remaining choices: 2 × 3 = 6.',
          points: 10,
        },
      ]
    ),
    makeLesson(
      'lesson-g4-l3-geom',
      4,
      'geometry',
      3,
      'Khối 4 · Cấp độ 3: Hình học & Tự luận (50% TN / 50% TL)',
      'Grade 4 · Level 3: Area Geometry & Essay',
      'Giải toán diện tích hình ghép và tự luận trình bày bước giải.',
      'Composite area problems with 50% MCQ and 50% essay reasoning.',
      'pdf-timo-g4',
      [
        {
          id: 'q-g4-l3-1',
          type: 'mcq',
          promptVi: 'Một hình chữ nhật có chiều dài 15 cm, chiều rộng 8 cm. Nếu tăng chiều rộng thêm 4 cm thì diện tích tăng thêm bao nhiêu cm²?',
          promptEn: 'A rectangle is 15 cm long and 8 cm wide. If its width increases by 4 cm, by how many cm² does its area increase?',
          options: [
            { id: 'A', textVi: '32 cm²', textEn: '32 cm²' },
            { id: 'B', textVi: '48 cm²', textEn: '48 cm²' },
            { id: 'C', textVi: '60 cm²', textEn: '60 cm²' },
            { id: 'D', textVi: '120 cm²', textEn: '120 cm²' },
          ],
          correctOption: 'C',
          explanationVi: 'Phần diện tích tăng thêm là hình chữ nhật có chiều dài 15 cm và chiều rộng 4 cm: 15 × 4 = 60 cm².',
          explanationEn: 'Increase in area = 15 × 4 = 60 cm².',
          points: 10,
        },
        {
          id: 'q-g4-l3-2',
          type: 'mcq',
          promptVi: 'Tổng số đo 3 góc trong một tam giác bất kỳ bằng bao nhiêu độ?',
          promptEn: 'What is the sum of the three interior angles of any triangle?',
          options: [
            { id: 'A', textVi: '90°', textEn: '90°' },
            { id: 'B', textVi: '180°', textEn: '180°' },
            { id: 'C', textVi: '270°', textEn: '270°' },
            { id: 'D', textVi: '360°', textEn: '360°' },
          ],
          correctOption: 'B',
          explanationVi: 'Tổng ba góc trong của mọi tam giác luôn bằng 180°.',
          explanationEn: 'The interior angles of any triangle always sum to 180°.',
          points: 10,
        },
        {
          id: 'q-g4-l3-3',
          type: 'essay',
          promptVi: 'Một hình vuông có diện tích bằng 81 cm². Chu vi của hình vuông đó là bao nhiêu cm?',
          promptEn: 'A square has an area of 81 cm². What is its perimeter in cm?',
          acceptableAnswers: ['36', '36 cm', '36cm'],
          explanationVi: 'Vì 9 × 9 = 81 nên cạnh hình vuông là 9 cm. Chu vi = 9 × 4 = 36 cm.',
          explanationEn: 'Since 9 × 9 = 81, side = 9 cm, and perimeter = 9 × 4 = 36 cm.',
          points: 15,
        },
        {
          id: 'q-g4-l3-4',
          type: 'essay',
          promptVi: 'Đoạn đường dài 120 m, người ta trồng cây ở cả hai đầu đường, cứ 10 m trồng 1 cây (trồng ở một bên lề đường). Hỏi trồng được tất cả bao nhiêu cây?',
          promptEn: 'Along one side of a 120 m road, trees are planted every 10 m including both ends. How many trees are planted?',
          acceptableAnswers: ['13', '13 cây', '13 trees'],
          explanationVi: 'Số khoảng là 120 ÷ 10 = 12 khoảng. Vì trồng cả hai đầu nên số cây = 12 + 1 = 13 cây.',
          explanationEn: '120 ÷ 10 = 12 intervals. Including both ends gives 12 + 1 = 13 trees.',
          points: 15,
        },
      ]
    ),
    makeLesson(
      'lesson-g4-l4-logic',
      4,
      'logic',
      4,
      'Khối 4 · Cấp độ 4: Đấu trường Olympic TIMO',
      'Grade 4 · Level 4: TIMO Olympiad Challenge',
      'Thử thách tư duy tổng hợp chuẩn đề thi Quốc tế TIMO Khối 4.',
      'Challenging multi-step TIMO Olympiad questions for Grade 4.',
      'pdf-timo-g4',
      [
        {
          id: 'q-g4-l4-1',
          type: 'mcq',
          promptVi: 'Tổng của 5 số tự nhiên liên tiếp bằng 105. Số lớn nhất trong 5 số đó là bao nhiêu?',
          promptEn: 'The sum of 5 consecutive integers is 105. What is the greatest of these 5 numbers?',
          options: [
            { id: 'A', textVi: '21', textEn: '21' },
            { id: 'B', textVi: '22', textEn: '22' },
            { id: 'C', textVi: '23', textEn: '23' },
            { id: 'D', textVi: '24', textEn: '24' },
          ],
          correctOption: 'C',
          explanationVi: 'Số ở giữa (trung bình cộng) là 105 ÷ 5 = 21. Năm số là 19, 20, 21, 22, 23 => số lớn nhất là 23.',
          explanationEn: 'The middle number is 105 ÷ 5 = 21, so the numbers are 19, 20, 21, 22, 23. Greatest is 23.',
          points: 15,
        },
        {
          id: 'q-g4-l4-2',
          type: 'mcq',
          promptVi: 'Một phép chia có số chia là 7, thương là 18 và số dư là số dư lớn nhất có thể. Số bị chia là bao nhiêu?',
          promptEn: 'In a division by 7, the quotient is 18 and the remainder is the largest possible. What is the dividend?',
          options: [
            { id: 'A', textVi: '126', textEn: '126' },
            { id: 'B', textVi: '131', textEn: '131' },
            { id: 'C', textVi: '132', textEn: '132' },
            { id: 'D', textVi: '133', textEn: '133' },
          ],
          correctOption: 'C',
          explanationVi: 'Số dư lớn nhất khi chia cho 7 là 6. Số bị chia = 18 × 7 + 6 = 126 + 6 = 132.',
          explanationEn: 'Largest remainder for divisor 7 is 6. Dividend = 18 × 7 + 6 = 132.',
          points: 15,
        },
        {
          id: 'q-g4-l4-3',
          type: 'mcq',
          promptVi: 'Có cả gà và thỏ nhốt chung một chuồng. Đếm thấy có 10 cái đầu và 28 cái chân. Hỏi có bao nhiêu con thỏ?',
          promptEn: 'Chickens and rabbits are in a cage with 10 heads and 28 legs in total. How many rabbits are there?',
          options: [
            { id: 'A', textVi: '4 con thỏ', textEn: '4 rabbits' },
            { id: 'B', textVi: '5 con thỏ', textEn: '5 rabbits' },
            { id: 'C', textVi: '6 con thỏ', textEn: '6 rabbits' },
            { id: 'D', textVi: '7 con thỏ', textEn: '7 rabbits' },
          ],
          correctOption: 'A',
          explanationVi: 'Giả sử cả 10 con đều là gà thì có 20 chân. Dư 28 - 20 = 8 chân. Mỗi con thỏ hơn gà 2 chân nên số thỏ = 8 ÷ 2 = 4 con.',
          explanationEn: 'If all 10 were chickens, there would be 20 legs. Extra 8 legs ÷ (4 - 2) = 4 rabbits.',
          points: 15,
        },
        {
          id: 'q-g4-l4-4',
          type: 'mcq',
          promptVi: 'Tìm chữ số tận cùng của tổng: 2024 + 2025 + 2026 + 2027 + 2028.',
          promptEn: 'Find the units digit of the sum: 2024 + 2025 + 2026 + 2027 + 2028.',
          options: [
            { id: 'A', textVi: '0', textEn: '0' },
            { id: 'B', textVi: '2', textEn: '2' },
            { id: 'C', textVi: '5', textEn: '5' },
            { id: 'D', textVi: '8', textEn: '8' },
          ],
          correctOption: 'A',
          explanationVi: 'Cộng các chữ số hàng đơn vị: 4 + 5 + 6 + 7 + 8 = 30, tận cùng là 0.',
          explanationEn: 'Units digits sum: 4 + 5 + 6 + 7 + 8 = 30, ending in 0.',
          points: 15,
        },
      ]
    ),

    // ================= KHỐI 5 =================
    makeLesson(
      'lesson-g5-l1-arith',
      5,
      'arithmetic',
      1,
      'Khối 5 · Cấp độ 1: Số học & Phân số tư duy',
      'Grade 5 · Level 1: Smart Arithmetic & Fractions',
      'Tính giá trị biểu thức phân số và số thập phân theo quy luật.',
      'Telescoping fractions and decimal calculation tricks.',
      'pdf-timo-g5',
      [
        {
          id: 'q-g5-l1-1',
          type: 'mcq',
          promptVi: 'Tính nhanh: 12,5 × 4,8 + 12,5 × 5,2 = ?',
          promptEn: 'Calculate: 12.5 × 4.8 + 12.5 × 5.2 = ?',
          options: [
            { id: 'A', textVi: '120', textEn: '120' },
            { id: 'B', textVi: '125', textEn: '125' },
            { id: 'C', textVi: '130', textEn: '130' },
            { id: 'D', textVi: '1250', textEn: '1250' },
          ],
          correctOption: 'B',
          explanationVi: '12,5 × (4,8 + 5,2) = 12,5 × 10 = 125.',
          explanationEn: '12.5 × (4.8 + 5.2) = 12.5 × 10 = 125.',
          points: 10,
        },
        {
          id: 'q-g5-l1-2',
          type: 'mcq',
          promptVi: 'Tính tổng: 1/(1×2) + 1/(2×3) + 1/(3×4) + 1/(4×5) = ?',
          promptEn: 'Evaluate: 1/(1×2) + 1/(2×3) + 1/(3×4) + 1/(4×5) = ?',
          options: [
            { id: 'A', textVi: '3/4', textEn: '3/4' },
            { id: 'B', textVi: '4/5', textEn: '4/5' },
            { id: 'C', textVi: '5/6', textEn: '5/6' },
            { id: 'D', textVi: '1', textEn: '1' },
          ],
          correctOption: 'B',
          explanationVi: 'Khử liên tiếp: (1 - 1/2) + (1/2 - 1/3) + (1/3 - 1/4) + (1/4 - 1/5) = 1 - 1/5 = 4/5.',
          explanationEn: 'Telescoping sum: (1 - 1/2) + (1/2 - 1/3) + (1/3 - 1/4) + (1/4 - 1/5) = 1 - 1/5 = 4/5.',
          points: 10,
        },
        {
          id: 'q-g5-l1-3',
          type: 'mcq',
          promptVi: 'Một cửa hàng giảm giá 20% cho một chiếc ba lô có giá gốc 250 000 đồng. Giá sau khi giảm là bao nhiêu?',
          promptEn: 'A backpack originally costs 250,000 VND and is discounted by 20%. What is the sale price?',
          options: [
            { id: 'A', textVi: '180 000 đồng', textEn: '180,000 VND' },
            { id: 'B', textVi: '200 000 đồng', textEn: '200,000 VND' },
            { id: 'C', textVi: '210 000 đồng', textEn: '210,000 VND' },
            { id: 'D', textVi: '230 000 đồng', textEn: '230,000 VND' },
          ],
          correctOption: 'B',
          explanationVi: 'Số tiền giảm là 20% × 250 000 = 50 000 đồng. Giá mới là 250 000 - 50 000 = 200 000 đồng.',
          explanationEn: '20% of 250,000 = 50,000. Sale price = 200,000 VND.',
          points: 10,
        },
        {
          id: 'q-g5-l1-4',
          type: 'mcq',
          promptVi: 'Trung bình cộng của 3 số là 24. Nếu thêm một số thứ tư là 36 thì trung bình cộng của 4 số là bao nhiêu?',
          promptEn: 'The average of 3 numbers is 24. If a 4th number 36 is added, what is the new average of the 4 numbers?',
          options: [
            { id: 'A', textVi: '26', textEn: '26' },
            { id: 'B', textVi: '27', textEn: '27' },
            { id: 'C', textVi: '28', textEn: '28' },
            { id: 'D', textVi: '30', textEn: '30' },
          ],
          correctOption: 'B',
          explanationVi: 'Tổng 3 số = 24 × 3 = 72. Tổng 4 số = 72 + 36 = 108. Trung bình mới = 108 ÷ 4 = 27.',
          explanationEn: 'Sum of 3 is 72; sum of 4 is 72 + 36 = 108. Average = 108 ÷ 4 = 27.',
          points: 10,
        },
      ]
    ),
    makeLesson(
      'lesson-g5-l2-nt',
      5,
      'number_theory',
      2,
      'Khối 5 · Cấp độ 2: Lý thuyết số & Chia hết nâng cao',
      'Grade 5 · Level 2: Advanced Divisibility & Primes',
      'Ước chung, bội chung, số chính phương và chia hết cho 4, 8, 11.',
      'LCM, GCD, squares, and divisibility by 4, 8, and 11.',
      'pdf-timo-g5',
      [
        {
          id: 'q-g5-l2-1',
          type: 'mcq',
          promptVi: 'Tìm số tự nhiên nhỏ nhất khác 0 chia hết cho cả 4, 6 và 9.',
          promptEn: 'Find the smallest positive integer divisible by 4, 6, and 9.',
          options: [
            { id: 'A', textVi: '18', textEn: '18' },
            { id: 'B', textVi: '24', textEn: '24' },
            { id: 'C', textVi: '36', textEn: '36' },
            { id: 'D', textVi: '72', textEn: '72' },
          ],
          correctOption: 'C',
          explanationVi: 'Bội chung nhỏ nhất của 4, 6, 9 là 36.',
          explanationEn: 'LCM(4, 6, 9) = 36.',
          points: 10,
        },
        {
          id: 'q-g5-l2-2',
          type: 'mcq',
          promptVi: 'Một số chia cho 12 dư 5. Hỏi số đó chia cho 4 dư bao nhiêu?',
          promptEn: 'A number leaves a remainder of 5 when divided by 12. What remainder does it leave when divided by 4?',
          options: [
            { id: 'A', textVi: '0', textEn: '0' },
            { id: 'B', textVi: '1', textEn: '1' },
            { id: 'C', textVi: '2', textEn: '2' },
            { id: 'D', textVi: '3', textEn: '3' },
          ],
          correctOption: 'B',
          explanationVi: 'Số có dạng 12k + 5 = 4×(3k) + 4 + 1 = 4×(3k+1) + 1. Vậy chia 4 dư 1.',
          explanationEn: '12k + 5 = 4(3k + 1) + 1, so the remainder when divided by 4 is 1.',
          points: 10,
        },
        {
          id: 'q-g5-l2-3',
          type: 'mcq',
          promptVi: 'Tích từ 1 × 2 × 3 × ... × 25 tận cùng có bao nhiêu chữ số 0 liên tiếp?',
          promptEn: 'How many trailing zeros does 1 × 2 × 3 × ... × 25 have?',
          options: [
            { id: 'A', textVi: '4 chữ số 0', textEn: '4 zeros' },
            { id: 'B', textVi: '5 chữ số 0', textEn: '5 zeros' },
            { id: 'C', textVi: '6 chữ số 0', textEn: '6 zeros' },
            { id: 'D', textVi: '7 chữ số 0', textEn: '7 zeros' },
          ],
          correctOption: 'C',
          explanationVi: 'Số thừa số 5 trong 25! là: ⌊25/5⌋ + ⌊25/25⌋ = 5 + 1 = 6. Vậy có 6 chữ số 0 tận cùng.',
          explanationEn: 'Number of factors of 5 in 25! is 5 + 1 = 6, giving 6 trailing zeros.',
          points: 10,
        },
        {
          id: 'q-g5-l2-4',
          type: 'mcq',
          promptVi: 'Số 36 có tất cả bao nhiêu ước số tự nhiên?',
          promptEn: 'How many positive divisors does 36 have?',
          options: [
            { id: 'A', textVi: '6 ước', textEn: '6 divisors' },
            { id: 'B', textVi: '8 ước', textEn: '8 divisors' },
            { id: 'C', textVi: '9 ước', textEn: '9 divisors' },
            { id: 'D', textVi: '10 ước', textEn: '10 divisors' },
          ],
          correctOption: 'C',
          explanationVi: '36 = 2² × 3². Số ước = (2 + 1) × (2 + 1) = 9 ước (1, 2, 3, 4, 6, 9, 12, 18, 36).',
          explanationEn: '36 = 2² × 3², so it has (2+1)(2+1) = 9 divisors.',
          points: 10,
        },
      ]
    ),
    makeLesson(
      'lesson-g5-l3-geom',
      5,
      'geometry',
      3,
      'Khối 5 · Cấp độ 3: Hình học & Tự luận (50% TN / 50% TL)',
      'Grade 5 · Level 3: Shaded Area & Geometry Essay',
      'Tính diện tích phần tô đậm, tỷ số diện tích tam giác và bài tự luận.',
      'Shaded triangle areas and written step-by-step geometry solutions.',
      'pdf-timo-g5',
      [
        {
          id: 'q-g5-l3-1',
          type: 'mcq',
          promptVi: 'Cho hình chữ nhật kích thước 12 cm × 8 cm như hình vẽ. Tính diện tích phần tam giác được tô màu xanh.',
          promptEn: 'Given the 12 cm × 8 cm rectangle below, find the area of the shaded blue triangle.',
          svgDiagram: SVG_SHADED_G5,
          options: [
            { id: 'A', textVi: '24 cm²', textEn: '24 cm²' },
            { id: 'B', textVi: '36 cm²', textEn: '36 cm²' },
            { id: 'C', textVi: '48 cm²', textEn: '48 cm²' },
            { id: 'D', textVi: '96 cm²', textEn: '96 cm²' },
          ],
          correctOption: 'C',
          explanationVi: 'Tam giác có đáy bằng chiều dài 12 cm và chiều cao bằng chiều rộng 8 cm => Diện tích = (12 × 8) ÷ 2 = 48 cm².',
          explanationEn: 'Triangle has base 12 cm and height 8 cm: Area = (12 × 8) ÷ 2 = 48 cm².',
          points: 10,
        },
        {
          id: 'q-g5-l3-2',
          type: 'mcq',
          promptVi: 'Một hình lập phương có cạnh 5 cm. Diện tích toàn phần của hình lập phương đó là bao nhiêu cm²?',
          promptEn: 'A cube has an edge length of 5 cm. What is its total surface area in cm²?',
          options: [
            { id: 'A', textVi: '100 cm²', textEn: '100 cm²' },
            { id: 'B', textVi: '125 cm²', textEn: '125 cm²' },
            { id: 'C', textVi: '150 cm²', textEn: '150 cm²' },
            { id: 'D', textVi: '180 cm²', textEn: '180 cm²' },
          ],
          correctOption: 'C',
          explanationVi: '6 mặt vuông cạnh 5 cm: 6 × (5 × 5) = 150 cm².',
          explanationEn: '6 square faces of area 25 cm² each: 6 × 25 = 150 cm².',
          points: 10,
        },
        {
          id: 'q-g5-l3-3',
          type: 'essay',
          promptVi: 'Một hình thang có đáy lớn 14 cm, đáy nhỏ 10 cm và chiều cao 6 cm. Tính diện tích hình thang đó (đơn vị cm²).',
          promptEn: 'A trapezoid has bases of 14 cm and 10 cm, and height 6 cm. Find its area in cm².',
          acceptableAnswers: ['72', '72 cm2', '72 cm²'],
          explanationVi: 'Diện tích hình thang = (14 + 10) × 6 ÷ 2 = 24 × 3 = 72 cm².',
          explanationEn: 'Area = (14 + 10) × 6 ÷ 2 = 72 cm².',
          points: 15,
        },
        {
          id: 'q-g5-l3-4',
          type: 'essay',
          promptVi: 'Một bể cá hình hộp chữ nhật dài 8 dm, rộng 5 dm, cao 4 dm. Bể chứa được tối đa bao nhiêu lít nước? (Biết 1 dm³ = 1 lít)',
          promptEn: 'A rectangular aquarium is 8 dm long, 5 dm wide, and 4 dm high. What is its maximum capacity in liters (1 dm³ = 1 L)?',
          acceptableAnswers: ['160', '160 lít', '160 l', '160 liters'],
          explanationVi: 'Thể tích bể = 8 × 5 × 4 = 160 dm³ = 160 lít.',
          explanationEn: 'Volume = 8 × 5 × 4 = 160 dm³ = 160 liters.',
          points: 15,
        },
      ]
    ),
    makeLesson(
      'lesson-g5-l4-combo',
      5,
      'combinatorics',
      4,
      'Khối 5 · Cấp độ 4: Đấu trường Olympic TIMO Khối 5',
      'Grade 5 · Level 4: TIMO Olympiad Final Challenge',
      'Đề thi phân loại cao chuẩn vòng Chung kết TIMO Khối 5.',
      'TIMO Final-round Olympiad combinatorics and logic challenges.',
      'pdf-timo-g5',
      [
        {
          id: 'q-g5-l4-1',
          type: 'mcq',
          promptVi: 'Có bao nhiêu số tự nhiên có 3 chữ số mà tổng các chữ số bằng 4?',
          promptEn: 'How many 3-digit positive integers have a digit sum equal to 4?',
          options: [
            { id: 'A', textVi: '8 số', textEn: '8 numbers' },
            { id: 'B', textVi: '9 số', textEn: '9 numbers' },
            { id: 'C', textVi: '10 số', textEn: '10 numbers' },
            { id: 'D', textVi: '12 số', textEn: '12 numbers' },
          ],
          correctOption: 'C',
          explanationVi: 'Hàng trăm a ≥ 1: nếu a=1 (4 cặp: 103, 112, 121, 130); a=2 (3 số: 202, 211, 220); a=3 (2 số: 301, 310); a=4 (1 số: 400). Tổng: 4+3+2+1 = 10 số.',
          explanationEn: 'List by hundreds digit: a=1 (4), a=2 (3), a=3 (2), a=4 (1) -> 4+3+2+1 = 10 numbers.',
          points: 15,
        },
        {
          id: 'q-g5-l4-2',
          type: 'mcq',
          promptVi: 'Một giải cờ vua có 7 kỳ thủ đấu vòng tròn 1 lượt (mỗi cặp đấu đúng 1 ván). Có tổng cộng bao nhiêu ván đấu?',
          promptEn: 'In a chess tournament with 7 players, each player plays every other player once. How many games are played?',
          options: [
            { id: 'A', textVi: '14 ván', textEn: '14 games' },
            { id: 'B', textVi: '21 ván', textEn: '21 games' },
            { id: 'C', textVi: '28 ván', textEn: '28 games' },
            { id: 'D', textVi: '42 ván', textEn: '42 games' },
          ],
          correctOption: 'B',
          explanationVi: 'Số ván đấu = 7 × 6 ÷ 2 = 21 ván.',
          explanationEn: '7 × 6 ÷ 2 = 21 games.',
          points: 15,
        },
        {
          id: 'q-g5-l4-3',
          type: 'mcq',
          promptVi: 'Gieo một con xúc xắc cân đối 6 mặt hai lần. Có bao nhiêu khả năng mà tổng số chấm của hai lần gieo bằng 7?',
          promptEn: 'A fair 6-sided die is rolled twice. How many outcomes give a sum of 7?',
          options: [
            { id: 'A', textVi: '4 khả năng', textEn: '4 outcomes' },
            { id: 'B', textVi: '5 khả năng', textEn: '5 outcomes' },
            { id: 'C', textVi: '6 khả năng', textEn: '6 outcomes' },
            { id: 'D', textVi: '7 khả năng', textEn: '7 outcomes' },
          ],
          correctOption: 'C',
          explanationVi: 'Các cặp (lần 1, lần 2) là: (1,6), (2,5), (3,4), (4,3), (5,2), (6,1) — gồm 6 khả năng.',
          explanationEn: '(1,6), (2,5), (3,4), (4,3), (5,2), (6,1) — 6 outcomes.',
          points: 15,
        },
        {
          id: 'q-g5-l4-4',
          type: 'mcq',
          promptVi: 'Cho 6 điểm trên đường tròn. Nối tất cả các cặp điểm với nhau để tạo thành các đoạn thẳng. Hỏi tạo được bao nhiêu đoạn thẳng?',
          promptEn: 'Given 6 points on a circle, every pair is connected by a line segment. How many segments are formed?',
          options: [
            { id: 'A', textVi: '12 đoạn thẳng', textEn: '12 segments' },
            { id: 'B', textVi: '15 đoạn thẳng', textEn: '15 segments' },
            { id: 'C', textVi: '18 đoạn thẳng', textEn: '18 segments' },
            { id: 'D', textVi: '30 đoạn thẳng', textEn: '30 segments' },
          ],
          correctOption: 'B',
          explanationVi: 'Số đoạn thẳng nối 6 điểm = 6 × 5 ÷ 2 = 15 đoạn thẳng.',
          explanationEn: '6 × 5 ÷ 2 = 15 line segments.',
          points: 15,
        },
      ]
    ),
  ];
}
