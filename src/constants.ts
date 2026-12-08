import type { CompetencyLevel, Grade, LanguageMode, TopicId } from './types.ts';

export const GRADES: readonly Grade[] = [0, 1, 2, 3, 4, 5] as const;

export function formatGradeLabel(grade: Grade | number | undefined): string {
  if (grade === 0) return 'Mầm non';
  return `Khối ${grade ?? 1}`;
}

export function formatGradeFullLabel(grade: Grade | number | undefined): string {
  if (grade === 0) return 'Mầm non (4–5 tuổi)';
  return `Khối ${grade ?? 1}`;
}

export const TOPIC_LIST: readonly {
  id: TopicId;
  nameVi: string;
  nameEn: string;
  shortDescVi: string;
  accentHex: string;
}[] = [
  {
    id: 'calculations',
    nameVi: 'Phép tính (+ − × ÷)',
    nameEn: 'Arithmetic Operations',
    shortDescVi: 'Cộng, trừ, nhân, chia và biểu thức trộn 4 phép tính theo từng khối lớp',
    accentHex: '#4F46E5',
  },
  {
    id: 'logic',
    nameVi: 'Tư duy logic',
    nameEn: 'Logical Thinking',
    shortDescVi: 'Suy luận, quy luật dãy hình, cân thăng bằng, giải mã dữ kiện',
    accentHex: '#0284C7',
  },
  {
    id: 'arithmetic',
    nameVi: 'Số học',
    nameEn: 'Arithmetic',
    shortDescVi: 'Tính nhanh, dãy số có quy luật, bài toán lời văn tư duy',
    accentHex: '#059669',
  },
  {
    id: 'number_theory',
    nameVi: 'Lý thuyết số',
    nameEn: 'Number Theory',
    shortDescVi: 'Tính chẵn lẻ, chia hết, chữ số tận cùng, ước bội & số dư',
    accentHex: '#D97706',
  },
  {
    id: 'geometry',
    nameVi: 'Hình học',
    nameEn: 'Geometry',
    shortDescVi: 'Đếm hình, chu vi, diện tích, xếp khối lập phương, đối xứng',
    accentHex: '#0F766E',
  },
  {
    id: 'combinatorics',
    nameVi: 'Tổ hợp',
    nameEn: 'Combinatorics',
    shortDescVi: 'Đếm đường đi, sắp xếp, nguyên lý Dirichlet, xác suất sơ cấp',
    accentHex: '#B45309',
  },
] as const;

export const TOPIC_SUBTYPES: Record<TopicId, readonly string[]> = {
  calculations: [
    'Phép cộng',
    'Phép trừ',
    'Phép nhân',
    'Phép chia',
    'Trộn 4 phép tính (+ − × ÷) & Tìm X',
    'Toán lời văn phối hợp (+ − × ÷)',
    'Biểu thức hỗn hợp (+ − × ÷) & Điền dấu',
    'Tính ngược & Khôi phục phép tính (+ − × ÷)',
  ],
  logic: [
    'Quy luật hình & Dãy logic',
    'Cân thăng bằng & Suy luận vị trí',
    'Suy luận mệnh đề & Thời gian',
    'Suy luận loại trừ & Lập bảng',
  ],
  arithmetic: [
    'Tính nhanh & Ghép cặp thông minh',
    'Dãy số có quy luật & Tìm số còn thiếu',
    'Toán có lời văn & Tổng – Hiệu',
    'Biểu thức chữ & Tìm X tư duy',
  ],
  number_theory: [
    'Tính chẵn lẻ & Cấu tạo số',
    'Dấu hiệu chia hết & Phép chia có dư',
    'Chữ số tận cùng & Lũy thừa quy luật',
    'Ước – Bội & Phân tích thừa số',
  ],
  geometry: [
    'Đếm hình & Nhận diện đối xứng',
    'Chu vi & Diện tích hình phẳng',
    'Hình khối lập phương & Tưởng tượng không gian',
    'Cắt ghép & Tỷ số diện tích',
  ],
  combinatorics: [
    'Liệt kê số & Ghép cặp chọn lựa',
    'Đếm đường đi & Nguyên lý cộng – nhân',
    'Nguyên lý chuồng bồ câu (Dirichlet)',
    'Bắt tay, Thi đấu & Xác suất sơ cấp',
  ],
};

export const LEVEL_CONFIG: Record<
  CompetencyLevel,
  {
    level: CompetencyLevel;
    nameVi: string;
    nameEn: string;
    formatLabelVi: string;
    formatRuleVi: string;
    descriptionVi: string;
    mcqRatio: number;
    essayRatio: number;
  }
> = {
  1: {
    level: 1,
    nameVi: 'Cấp độ 1 – Trung bình',
    nameEn: 'Level 1 – Standard',
    formatLabelVi: '100% Trắc nghiệm (A, B, C, D)',
    formatRuleVi: 'Nhận biết và vận dụng cơ bản, giúp học sinh làm quen Toán tư duy.',
    descriptionVi: 'Câu hỏi nhận biết trực quan, thao tác 1–2 bước nhẹ nhàng.',
    mcqRatio: 1,
    essayRatio: 0,
  },
  2: {
    level: 2,
    nameVi: 'Cấp độ 2 – Khá',
    nameEn: 'Level 2 – Intermediate',
    formatLabelVi: '100% Trắc nghiệm (A, B, C, D)',
    formatRuleVi: 'Vận dụng và suy luận nhiều bước, phát triển tư duy phân tích.',
    descriptionVi: 'Bài toán kết hợp nhiều dữ kiện, cần lập luận cẩn thận.',
    mcqRatio: 1,
    essayRatio: 0,
  },
  3: {
    level: 3,
    nameVi: 'Cấp độ 3 – Giỏi',
    nameEn: 'Level 3 – Proficient',
    formatLabelVi: '50% Trắc nghiệm · 50% Tự luận',
    formatRuleVi: 'Kết hợp chọn đáp án và tự nhập kết quả, trình bày lời giải hoặc vẽ nháp.',
    descriptionVi: 'Rèn luyện trình bày lập luận chặt chẽ và tự tính ra đáp số chính xác.',
    mcqRatio: 0.5,
    essayRatio: 0.5,
  },
  4: {
    level: 4,
    nameVi: 'Cấp độ 4 – Xuất sắc',
    nameEn: 'Level 4 – Olympiad',
    formatLabelVi: '100% Trắc nghiệm nâng cao',
    formatRuleVi: 'Thử thách tư duy sâu theo chuẩn đề thi Olympic Toán tư duy.',
    descriptionVi: 'Câu hỏi phân loại cao, đòi hỏi tư duy sáng tạo và mẹo giải nhanh.',
    mcqRatio: 1,
    essayRatio: 0,
  },
};

export const LANGUAGE_MODES: readonly {
  id: LanguageMode;
  labelVi: string;
}[] = [
  { id: 'vi', labelVi: 'Tiếng Việt' },
  { id: 'en', labelVi: 'Tiếng Anh' },
  { id: 'bilingual', labelVi: 'Song ngữ Anh – Việt' },
] as const;

export const BADGE_CATALOG: Record<
  string,
  {
    id: string;
    nameVi: string;
    criteriaVi: string;
  }
> = {
  first_step: {
    id: 'first_step',
    nameVi: 'Khởi hành Tư Duy',
    criteriaVi: 'Hoàn thành bài luyện tập đầu tiên',
  },
  perfect_score: {
    id: 'perfect_score',
    nameVi: 'Điểm 10 Tư Duy',
    criteriaVi: 'Đạt 100% điểm chính xác trong một bài thi',
  },
  calculations_master: {
    id: 'calculations_master',
    nameVi: 'Vua Phép Tính (+ − × ÷)',
    criteriaVi: 'Đạt từ 80% trở lên ở chủ đề Phép tính (+ − × ÷)',
  },
  logic_explorer: {
    id: 'logic_explorer',
    nameVi: 'Nhà Logic Nhí',
    criteriaVi: 'Đạt từ 80% trở lên ở chủ đề Tư duy logic',
  },
  geometry_star: {
    id: 'geometry_star',
    nameVi: 'Kiện Tướng Hình Học',
    criteriaVi: 'Đạt từ 80% trở lên ở chủ đề Hình học',
  },
  level3_writer: {
    id: 'level3_writer',
    nameVi: 'Cây Bút Tự Luận',
    criteriaVi: 'Hoàn thành bài luyện Cấp độ 3 – Giỏi',
  },
  math_champion: {
    id: 'math_champion',
    nameVi: 'Huy Chương Vàng Tư Duy',
    criteriaVi: 'Đạt từ 80% trở lên ở Cấp độ 4 – Xuất sắc',
  },
};

export function getTopicMeta(topic: TopicId) {
  return TOPIC_LIST.find((t) => t.id === topic) ?? TOPIC_LIST[0];
}
