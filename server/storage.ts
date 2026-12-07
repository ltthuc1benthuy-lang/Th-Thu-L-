import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  AdaptiveRecommendation,
  AttemptSubmission,
  CompetencyLevel,
  Grade,
  Lesson,
  PdfDocument,
  PublicUser,
} from '../src/types.ts';
import {
  buildBundledPdfs,
  buildSeedLessons,
  type DatabaseState,
  type ServerUserRecord,
} from './seedData.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOAD_DIR = path.resolve(DATA_DIR, 'uploads');
const DB_FILE = path.resolve(DATA_DIR, 'db.json');

export function ensureDataDirectories() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
}

export function getUploadDir(): string {
  ensureDataDirectories();
  return UPLOAD_DIR;
}

export function getBundledPdfDir(): string {
  return path.resolve(process.cwd(), 'public', 'assets', 'aistudio');
}

export function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(plain: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derivedBuf = crypto.scryptSync(plain, salt, 64);
    if (keyBuf.length !== derivedBuf.length) return false;
    return crypto.timingSafeEqual(keyBuf, derivedBuf);
  } catch {
    return false;
  }
}

export function toPublicUser(user: ServerUserRecord): PublicUser {
  return {
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    role: user.role,
    grade: user.grade,
    className: user.className,
    stars: user.stars,
    badges: user.badges,
    isDemo: user.isDemo,
    createdAt: user.createdAt,
  };
}

function buildInitialState(): DatabaseState {
  const now = new Date().toISOString();
  const demoSecret = crypto.randomBytes(24).toString('hex');

  const users: ServerUserRecord[] = [
    {
      id: 'teacher-demo',
      username: 'giaovien',
      fullName: 'Cô Minh Anh',
      role: 'teacher',
      passwordHash: hashPassword(demoSecret),
      stars: 0,
      badges: [],
      isDemo: true,
      createdAt: now,
    },
    {
      id: 'student-demo-0',
      username: 'hs_mamnon',
      fullName: 'Bé Bông',
      role: 'student',
      grade: 0,
      className: 'Lá 1',
      passwordHash: hashPassword('123456'),
      stars: 18,
      badges: ['first_step'],
      isDemo: true,
      createdAt: now,
    },
    {
      id: 'student-demo-1',
      username: 'hs_khoi1',
      fullName: 'Bé An Nhiên',
      role: 'student',
      grade: 1,
      className: '1A',
      passwordHash: hashPassword('123456'),
      stars: 28,
      badges: ['first_step', 'logic_explorer'],
      isDemo: true,
      createdAt: now,
    },
    {
      id: 'student-demo-2',
      username: 'hs_khoi2',
      fullName: 'Lê Gia Huy',
      role: 'student',
      grade: 2,
      className: '2A',
      passwordHash: hashPassword('123456'),
      stars: 20,
      badges: ['first_step'],
      isDemo: true,
      createdAt: now,
    },
    {
      id: 'student-demo-3',
      username: 'hs_khoi3',
      fullName: 'Nguyễn Minh Khôi',
      role: 'student',
      grade: 3,
      className: '3B',
      passwordHash: hashPassword('123456'),
      stars: 42,
      badges: ['first_step', 'level3_writer', 'geometry_star'],
      isDemo: true,
      createdAt: now,
    },
    {
      id: 'student-demo-4',
      username: 'hs_khoi4',
      fullName: 'Phạm Khánh Linh',
      role: 'student',
      grade: 4,
      className: '4A',
      passwordHash: hashPassword('123456'),
      stars: 30,
      badges: ['first_step'],
      isDemo: true,
      createdAt: now,
    },
    {
      id: 'student-demo-5',
      username: 'hs_khoi5',
      fullName: 'Trần Bảo Ngọc',
      role: 'student',
      grade: 5,
      className: '5A',
      passwordHash: hashPassword('123456'),
      stars: 55,
      badges: ['first_step', 'perfect_score', 'timo_champion'],
      isDemo: true,
      createdAt: now,
    },
  ];

  const pdfs: PdfDocument[] = buildBundledPdfs();
  const lessons: Lesson[] = buildSeedLessons();

  const submissions: AttemptSubmission[] = [
    {
      id: 'sub-seed-1',
      studentId: 'student-demo-1',
      studentName: 'Bé An Nhiên',
      studentUsername: 'hs_khoi1',
      grade: 1,
      className: '1A',
      lessonId: 'lesson-g1-l1-logic',
      lessonTitleVi: 'Khối 1 · Cấp độ 1: Tư duy logic & Quy luật cơ bản',
      lessonTitleEn: 'Grade 1 · Level 1: Basic Logic & Patterns',
      topic: 'logic',
      level: 1,
      languageUsed: 'bilingual',
      durationSeconds: 185,
      submittedAt: new Date(Date.now() - 86400000).toISOString(),
      score: 100,
      correctCount: 4,
      totalCount: 4,
      starsFromQuestions: 8,
      bonusPerfectStars: 10,
      starsEarned: 18,
      answers: [
        { questionId: 'q-g1-l1-1', questionType: 'mcq', selectedOption: 'B', isCorrect: true },
        { questionId: 'q-g1-l1-2', questionType: 'mcq', selectedOption: 'B', isCorrect: true },
        { questionId: 'q-g1-l1-3', questionType: 'mcq', selectedOption: 'B', isCorrect: true },
        { questionId: 'q-g1-l1-4', questionType: 'mcq', selectedOption: 'B', isCorrect: true },
      ],
    },
    {
      id: 'sub-seed-2',
      studentId: 'student-demo-3',
      studentName: 'Nguyễn Minh Khôi',
      studentUsername: 'hs_khoi3',
      grade: 3,
      className: '3B',
      lessonId: 'lesson-g3-l3-geom',
      lessonTitleVi: 'Khối 3 · Cấp độ 3: Hình học & Chu vi (50% TN / 50% TL)',
      lessonTitleEn: 'Grade 3 · Level 3: Perimeter & Geometry Essay',
      topic: 'geometry',
      level: 3,
      languageUsed: 'bilingual',
      durationSeconds: 312,
      submittedAt: new Date(Date.now() - 43200000).toISOString(),
      score: 100,
      correctCount: 4,
      totalCount: 4,
      starsFromQuestions: 8,
      bonusPerfectStars: 10,
      starsEarned: 18,
      answers: [
        { questionId: 'q-g3-l3-1', questionType: 'mcq', selectedOption: 'C', isCorrect: true },
        { questionId: 'q-g3-l3-2', questionType: 'mcq', selectedOption: 'B', isCorrect: true },
        {
          questionId: 'q-g3-l3-3',
          questionType: 'essay',
          shortAnswer: '64',
          essayWork: 'Cạnh hình vuông = 32 : 4 = 8 (m). Diện tích = 8 × 8 = 64 (m²).',
          isCorrect: true,
          teacherComment: 'Trình bày rõ ràng, tính toán rất chính xác!',
          teacherReviewedAt: new Date(Date.now() - 21600000).toISOString(),
        },
        {
          questionId: 'q-g3-l3-4',
          questionType: 'essay',
          shortAnswer: '16',
          essayWork: 'Hình vuông cạnh 4 cm gồm 4 hàng, mỗi hàng 4 ô nên cần 4 × 4 = 16 hình.',
          isCorrect: true,
        },
      ],
    },
  ];

  return { users, pdfs, lessons, submissions };
}

let cachedState: DatabaseState | null = null;

export function loadDatabase(): DatabaseState {
  ensureDataDirectories();
  if (cachedState) {
    return cachedState;
  }
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as DatabaseState;
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.lessons)) {
        let changed = false;
        const bundled = buildBundledPdfs();
        for (const item of bundled) {
          if (!parsed.pdfs.some((p) => p.id === item.id)) {
            parsed.pdfs.push(item);
            changed = true;
          }
        }
        const freshSeed = buildInitialState();
        for (const seedUser of freshSeed.users) {
          if (!parsed.users.some((u) => u.id === seedUser.id)) {
            parsed.users.push(seedUser);
            changed = true;
          }
        }
        for (const seedLesson of freshSeed.lessons) {
          if (!parsed.lessons.some((l) => l.id === seedLesson.id)) {
            parsed.lessons.push(seedLesson);
            changed = true;
          }
        }
        if (changed) {
          saveDatabase(parsed);
        }
        cachedState = parsed;
        return cachedState;
      }
    } catch {
      // Fallback to fresh seed if db.json is corrupted
    }
  }
  cachedState = buildInitialState();
  saveDatabase(cachedState);
  return cachedState;
}

export function saveDatabase(state: DatabaseState): void {
  ensureDataDirectories();
  cachedState = state;
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function computeAdaptiveRecommendation(
  studentId: string,
  submissions: AttemptSubmission[]
): AdaptiveRecommendation {
  const studentSubs = submissions
    .filter((s) => s.studentId === studentId)
    .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());

  if (studentSubs.length === 0) {
    return {
      recommendedLevel: 1,
      reasonVi: 'Em chưa có lịch sử làm bài. Hệ thống gợi ý bắt đầu từ Cấp độ 1 – Trung bình để làm quen.',
      recentAverageScore: null,
      recentAttemptsCount: 0,
    };
  }

  const recent = studentSubs.slice(0, 3);
  const avg = Math.round(recent.reduce((sum, item) => sum + item.score, 0) / recent.length);
  const latest = recent[0];

  let recommendedLevel: CompetencyLevel = 1;
  let reasonVi = '';

  if (avg >= 90) {
    recommendedLevel = latest.level < 4 ? ((latest.level + 1) as CompetencyLevel) : 4;
    reasonVi = `Điểm trung bình gần đây đạt ${avg}%. Em đã sẵn sàng chinh phục Cấp độ ${recommendedLevel}.`;
  } else if (avg >= 75) {
    recommendedLevel = Math.max(2, Math.min(3, latest.level >= 3 ? 3 : 3)) as CompetencyLevel;
    reasonVi = `Điểm trung bình gần đây đạt ${avg}%. Hệ thống gợi ý luyện Cấp độ 3 – Giỏi để rèn thêm tự luận.`;
  } else if (avg >= 60) {
    recommendedLevel = 2;
    reasonVi = `Điểm trung bình gần đây đạt ${avg}%. Hệ thống gợi ý Cấp độ 2 – Khá để củng cố suy luận nhiều bước.`;
  } else {
    recommendedLevel = 1;
    reasonVi = `Điểm trung bình gần đây là ${avg}%. Hệ thống gợi ý ôn tập Cấp độ 1 – Trung bình để nắm chắc nền tảng.`;
  }

  return {
    recommendedLevel,
    reasonVi,
    recentAverageScore: avg,
    recentAttemptsCount: recent.length,
  };
}
