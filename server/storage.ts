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
  buildSeedStudents,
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
  if (parts.length === 3 && parts[0] === 'sha256') {
    const [, salt, keyHex] = parts;
    if (!salt || !keyHex || keyHex.length !== 64) return false;
    try {
      const keyBuf = Buffer.from(keyHex, 'hex');
      const derivedBuf = crypto
        .createHash('sha256')
        .update(`${salt}:${plain}`)
        .digest();
      if (keyBuf.length !== derivedBuf.length) return false;
      return crypto.timingSafeEqual(keyBuf, derivedBuf);
    } catch {
      return false;
    }
  }
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, 'hex');
    if (keyHex.length === 64) {
      const derivedBuf = crypto
        .createHash('sha256')
        .update(`${salt}:${plain}`)
        .digest();
      if (keyBuf.length !== derivedBuf.length) return false;
      return crypto.timingSafeEqual(keyBuf, derivedBuf);
    }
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
    createdAt: user.createdAt,
  };
}

function buildInitialState(): DatabaseState {
  return {
    users: buildSeedStudents(),
    pdfs: buildBundledPdfs(),
    lessons: buildSeedLessons(),
    deletedSeedStudentIds: [],
    submissions: [],
  };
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
      const parsed = JSON.parse(raw) as Omit<DatabaseState, 'users'> & {
        users: Array<ServerUserRecord & { isDemo?: boolean }>;
      };
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.lessons)) {
        let changed = false;

        // Remove any legacy demo accounts & seeded demo submissions
        const removedDemoIds = new Set(
          parsed.users
            .filter(
              (u) =>
                u.isDemo === true ||
                u.id === 'teacher-demo' ||
                u.id.startsWith('student-demo-')
            )
            .map((u) => u.id)
        );
        if (removedDemoIds.size > 0) {
          parsed.users = parsed.users.filter((u) => !removedDemoIds.has(u.id));
          changed = true;
        }
        parsed.users = parsed.users.map((u) => {
          if ('isDemo' in u) {
            delete u.isDemo;
            changed = true;
          }
          if (u.badges?.includes('timo_champion')) {
            u.badges = u.badges.map((b) =>
              b === 'timo_champion' ? 'math_champion' : b
            );
            changed = true;
          }
          return u;
        });

        if (!Array.isArray(parsed.deletedSeedStudentIds)) {
          parsed.deletedSeedStudentIds = [];
          changed = true;
        }
        const deletedSeedStudentSet = new Set(parsed.deletedSeedStudentIds);
        for (const seedStudent of buildSeedStudents()) {
          if (deletedSeedStudentSet.has(seedStudent.id)) continue;
          const exists = parsed.users.some(
            (u) => u.username.toLowerCase() === seedStudent.username.toLowerCase()
          );
          if (!exists) {
            parsed.users.push(seedStudent);
            changed = true;
          }
        }

        if (Array.isArray(parsed.submissions)) {
          const nextSubs = parsed.submissions.filter(
            (s) =>
              !removedDemoIds.has(s.studentId) &&
              s.id !== 'sub-seed-1' &&
              s.id !== 'sub-seed-2'
          );
          if (nextSubs.length !== parsed.submissions.length) {
            parsed.submissions = nextSubs;
            changed = true;
          }
        } else {
          parsed.submissions = [];
          changed = true;
        }

        // Migrate bundled PDFs & remove old TIMO titles/IDs
        const bundled = buildBundledPdfs();
        parsed.pdfs = parsed.pdfs.filter((p) => !p.id.startsWith('pdf-timo-'));
        for (const item of bundled) {
          const existingIdx = parsed.pdfs.findIndex((p) => p.id === item.id);
          if (existingIdx === -1) {
            parsed.pdfs.push(item);
            changed = true;
          } else if (
            parsed.pdfs[existingIdx].title !== item.title ||
            parsed.pdfs[existingIdx].fileName !== item.fileName
          ) {
            parsed.pdfs[existingIdx] = {
              ...parsed.pdfs[existingIdx],
              title: item.title,
              fileName: item.fileName,
              uploadedBy: 'system',
            };
            changed = true;
          }
        }

        // Sync system seed lessons to 10-question subType curriculum without overwriting teacher-created lessons
        const freshSeed = buildInitialState();
        const seedById = new Map(freshSeed.lessons.map((l) => [l.id, l]));
        const customLessons = parsed.lessons.filter(
          (l) => l.createdBy !== 'system' && l.createdBy !== 'teacher-demo'
        );
        const oldSystemLessons = parsed.lessons.filter(
          (l) => l.createdBy === 'system' || l.createdBy === 'teacher-demo'
        );
        const needsSeedUpgrade =
          oldSystemLessons.length !== freshSeed.lessons.length ||
          oldSystemLessons.some((l) => {
            const target = seedById.get(l.id);
            return (
              !target ||
              l.questions.length !== target.questions.length ||
              l.subType !== target.subType ||
              l.titleVi !== target.titleVi ||
              l.questions[0]?.promptVi !== target.questions[0]?.promptVi ||
              l.questions[5]?.promptVi !== target.questions[5]?.promptVi ||
              l.questions[0]?.svgDiagram !== target.questions[0]?.svgDiagram
            );
          });
        if (needsSeedUpgrade) {
          parsed.lessons = [...freshSeed.lessons, ...customLessons];
          changed = true;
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
