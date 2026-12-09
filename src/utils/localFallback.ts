import { buildSeedLessons } from '../data/seedLessons.ts';
import { buildSeedStudents } from '../data/seedStudents.ts';
import type {
  AdaptiveRecommendation,
  AttemptAnswer,
  AttemptSubmission,
  CompetencyLevel,
  Grade,
  LanguageMode,
  Lesson,
  OptionId,
  PdfDocument,
  PublicUser,
  Question,
  TopicId,
} from '../types.ts';
import type {
  AuthResponse,
  EnrichedSubmission,
  StudentWithStats,
  TeacherSetupStatus,
  TopicWorksheet,
} from './api.ts';
import { isSafeMediaUrl, sanitizeSvgMarkup } from './svgSafety.ts';
import { getSavedPlayerProfile } from './communityStorage.ts';

const quickUsersMap = new Map<string, LocalUserRecord>();

const STORAGE_KEY = 'toan_tu_duy_local_db_v1';
const UPLOADED_PDF_KEY = 'toan_tu_duy_local_pdf_data_v1';
const TOKEN_PREFIX = 'local-session:';

interface LocalUserRecord extends PublicUser {
  passwordHash: string;
}

interface LocalDbState {
  users: LocalUserRecord[];
  pdfs: PdfDocument[];
  lessons: Lesson[];
  deletedSeedLessonIds?: string[];
  deletedSeedStudentIds?: string[];
  submissions: AttemptSubmission[];
}

let inMemoryFallbackDb: LocalDbState | null = null;
let cachedSeedLessons: Lesson[] | null = null;

function getSeedLessons(): Lesson[] {
  if (!cachedSeedLessons) {
    cachedSeedLessons = buildSeedLessons();
  }
  return cachedSeedLessons;
}

function getMergedLocalLessons(db: LocalDbState): Lesson[] {
  const deletedSet = new Set(db.deletedSeedLessonIds ?? []);
  const customById = new Map(db.lessons.map((l) => [l.id, l]));
  const seedLessons = getSeedLessons().filter(
    (l) => !deletedSet.has(l.id) && !customById.has(l.id)
  );
  return [...db.lessons, ...seedLessons];
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function hashLocalPassword(plain: string): Promise<string> {
  const saltBytes = new Uint8Array(16);
  window.crypto.getRandomValues(saltBytes);
  const salt = toHex(saltBytes);
  const encoded = new TextEncoder().encode(`${salt}:${plain}`);
  const digest = await window.crypto.subtle.digest('SHA-256', encoded);
  return `${salt}:${toHex(new Uint8Array(digest))}`;
}

async function verifyLocalPassword(plain: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split(':');
  const [salt, expectedHex] =
    parts.length === 3 && parts[0] === 'sha256'
      ? [parts[1], parts[2]]
      : parts.length === 2
        ? [parts[0], parts[1]]
        : ['', ''];
  if (!salt || !expectedHex || expectedHex.length !== 64) return false;
  const encoded = new TextEncoder().encode(`${salt}:${plain}`);
  const digest = await window.crypto.subtle.digest('SHA-256', encoded);
  const actualHex = toHex(new Uint8Array(digest));
  if (actualHex.length !== expectedHex.length) return false;
  let diff = 0;
  for (let i = 0; i < actualHex.length; i += 1) {
    diff |= actualHex.charCodeAt(i) ^ expectedHex.charCodeAt(i);
  }
  return diff === 0;
}

function toPublicUser(user: LocalUserRecord): PublicUser {
  const { passwordHash: _ignored, ...pub } = user;
  return pub;
}

function buildInitialBundledPdfs(now: string): PdfDocument[] {
  const items: Array<{
    id: string;
    grade: Grade;
    title: string;
    fileName: string;
    storageFileName: string;
    size: number;
  }> = [
    {
      id: 'pdf-math-g1',
      grade: 1,
      title: 'Bộ đề ôn luyện Toán tư duy Khối 1 (Bản gốc PDF)',
      fileName: 'Toan Tu Duy Khoi 1.pdf',
      storageFileName: 'TIMO_Kh_i_1__61ab4873.pdf',
      size: 2_600_000,
    },
    {
      id: 'pdf-math-g2',
      grade: 2,
      title: 'Bộ đề ôn luyện Toán tư duy Khối 2 (Bản gốc PDF)',
      fileName: 'Toan Tu Duy Khoi 2.pdf',
      storageFileName: 'TIMO_Kh_i_2_bf128744.pdf',
      size: 2_400_000,
    },
    {
      id: 'pdf-math-g3',
      grade: 3,
      title: 'Bộ đề ôn luyện Toán tư duy Khối 3 (Bản gốc PDF)',
      fileName: 'Toan Tu Duy Khoi 3.pdf',
      storageFileName: 'TIMO_Kh_i_3_bfaf6ac5.pdf',
      size: 2_500_000,
    },
    {
      id: 'pdf-math-g4',
      grade: 4,
      title: 'Bộ đề ôn luyện Toán tư duy Khối 4 (Bản gốc PDF)',
      fileName: 'Toan Tu Duy Khoi 4.pdf',
      storageFileName: 'TIMO_Kh_i_4_9ac77626.pdf',
      size: 2_700_000,
    },
    {
      id: 'pdf-math-g5',
      grade: 5,
      title: 'Bộ đề ôn luyện Toán tư duy Khối 5 (Bản gốc PDF)',
      fileName: 'Toan Tu Duy Khoi 5.pdf',
      storageFileName: 'TIMO_Kh_i_5_f4468ac0.pdf',
      size: 2_800_000,
    },
  ];

  return items.map((item) => ({
    id: item.id,
    title: item.title,
    fileName: item.fileName,
    grade: item.grade,
    topic: 'all',
    level: 0,
    fileType: 'bundled',
    storageFileName: item.storageFileName,
    fileSizeBytes: item.size,
    uploadedBy: 'system',
    createdAt: now,
  }));
}

function buildInitialLocalDb(): LocalDbState {
  const now = new Date().toISOString();
  return {
    users: buildSeedStudents(),
    pdfs: buildInitialBundledPdfs(now),
    lessons: [],
    deletedSeedLessonIds: [],
    deletedSeedStudentIds: [],
    submissions: [],
  };
}

function loadLocalDb(): LocalDbState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Omit<LocalDbState, 'users'> & {
        users: Array<LocalUserRecord & { isDemo?: boolean }>;
      };
      if (parsed && Array.isArray(parsed.users)) {
        const now = new Date().toISOString();
        const freshPdfs = buildInitialBundledPdfs(now);
        let changed = false;

        if (!Array.isArray(parsed.lessons)) {
          parsed.lessons = [];
          changed = true;
        }
        if (!Array.isArray(parsed.deletedSeedLessonIds)) {
          parsed.deletedSeedLessonIds = [];
          changed = true;
        }
        if (!Array.isArray(parsed.deletedSeedStudentIds)) {
          parsed.deletedSeedStudentIds = [];
          changed = true;
        }

        // Remove legacy demo accounts and demo submissions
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

        // Ensure all hardcoded seed students exist unless explicitly deleted
        const deletedSeedStudentSet = new Set(parsed.deletedSeedStudentIds);
        for (const seedStudent of buildSeedStudents()) {
          if (deletedSeedStudentSet.has(seedStudent.id)) continue;
          const existing = parsed.users.find(
            (u) => u.username.toLowerCase() === seedStudent.username.toLowerCase()
          );
          if (!existing) {
            parsed.users.push(seedStudent);
            changed = true;
          } else if (existing.passwordHash === 'remote-only') {
            existing.passwordHash = seedStudent.passwordHash;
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

        // Sync bundled PDFs
        parsed.pdfs = (parsed.pdfs || []).filter((p) => !p.id.startsWith('pdf-timo-'));
        for (const seedPdf of freshPdfs) {
          const idx = parsed.pdfs.findIndex((p) => p.id === seedPdf.id);
          if (idx === -1) {
            parsed.pdfs.push(seedPdf);
            changed = true;
          } else if (
            parsed.pdfs[idx].title !== seedPdf.title ||
            parsed.pdfs[idx].fileName !== seedPdf.fileName
          ) {
            parsed.pdfs[idx] = {
              ...parsed.pdfs[idx],
              title: seedPdf.title,
              fileName: seedPdf.fileName,
              uploadedBy: 'system',
            };
            changed = true;
          }
        }

        // Strip unmodified static seed lessons from localStorage to prevent quota overflow
        const seedById = new Map(getSeedLessons().map((l) => [l.id, l]));
        const compactedLessons = parsed.lessons.filter((l) => {
          if (l.createdBy !== 'system' && l.createdBy !== 'teacher-demo') {
            return true;
          }
          // Keep only if teacher explicitly modified an existing seed lesson
          return Boolean(seedById.has(l.id) && l.updatedAt && l.updatedAt !== l.createdAt);
        });
        if (compactedLessons.length !== parsed.lessons.length) {
          parsed.lessons = compactedLessons;
          changed = true;
        }

        if (changed) {
          try {
            saveLocalDb(parsed);
          } catch {
            // Never wipe parsed users/submissions if background compaction fails
          }
        }
        inMemoryFallbackDb = parsed;
        return parsed;
      }
    }
  } catch {
    // Fallback to initial seed or in-memory state if storage is empty/unavailable
  }
  if (inMemoryFallbackDb) {
    return inMemoryFallbackDb;
  }
  const initial = buildInitialLocalDb();
  inMemoryFallbackDb = initial;
  try {
    saveLocalDb(initial);
  } catch {
    // Works completely without localStorage if browser restricts storage
  }
  return initial;
}

function saveLocalDb(state: LocalDbState): void {
  const seedIds = new Set(getSeedLessons().map((l) => l.id));
  const compactState: LocalDbState = {
    ...state,
    lessons: state.lessons.filter(
      (l) =>
        (l.createdBy !== 'system' && l.createdBy !== 'teacher-demo') ||
        Boolean(seedIds.has(l.id) && l.updatedAt && l.updatedAt !== l.createdAt)
    ),
  };
  inMemoryFallbackDb = compactState;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(compactState));
  } catch {
    throw new Error('Bộ nhớ trình duyệt đã đầy, không thể lưu thêm dữ liệu.');
  }
}

function makeLocalToken(user: LocalUserRecord): string {
  return `${TOKEN_PREFIX}${user.id}`;
}

function resolveLocalUser(token: string | null): LocalUserRecord {
  if (!token || !token.startsWith(TOKEN_PREFIX)) {
    throw new Error('Phiên đăng nhập chưa hợp lệ. Vui lòng đăng nhập lại.');
  }
  const uid = token.slice(TOKEN_PREFIX.length);
  const db = loadLocalDb();
  const found = db.users.find((u) => u.id === uid);
  if (found) return found;

  if (uid.startsWith('quick-')) {
    const cached = quickUsersMap.get(uid);
    if (cached) return cached;
    const saved = getSavedPlayerProfile();
    const synth: LocalUserRecord = {
      id: uid,
      username: 'quick_player',
      fullName: saved?.fullName ?? 'Bạn nhỏ mới',
      role: 'student',
      grade: saved?.grade ?? 1,
      className: 'Tự do',
      stars: 0,
      badges: [],
      createdAt: new Date().toISOString(),
      passwordHash: '',
    };
    quickUsersMap.set(uid, synth);
    return synth;
  }

  throw new Error('Không tìm thấy tài khoản trong bộ nhớ trình duyệt.');
}

export function startQuickPlayerSession(profile?: {
  id: string;
  fullName: string;
  grade: Grade;
} | null): AuthResponse {
  const db = loadLocalDb();
  const quickId = profile ? `quick-${profile.id}` : 'quick-guest';
  const priorSubs = db.submissions.filter((s) => s.studentId === quickId);
  const stars = priorSubs.reduce((sum, s) => sum + (s.starsEarned ?? 0), 0);
  const badgeSet = new Set<string>();
  for (const s of priorSubs) {
    badgeSet.add('first_step');
    if (s.score === 100) badgeSet.add('perfect_score');
    if (s.topic === 'calculations' && s.score >= 80) badgeSet.add('calculations_master');
    if (s.topic === 'logic' && s.score >= 80) badgeSet.add('logic_explorer');
    if (s.topic === 'geometry' && s.score >= 80) badgeSet.add('geometry_star');
    if (s.level === 3) badgeSet.add('level3_writer');
    if (s.level === 4 && s.score >= 80) badgeSet.add('math_champion');
  }

  const record: LocalUserRecord = {
    id: quickId,
    username: 'quick_player',
    fullName: profile?.fullName?.trim() || 'Bạn nhỏ mới',
    role: 'student',
    grade: profile?.grade ?? 1,
    className: 'Tự do',
    stars,
    badges: Array.from(badgeSet),
    createdAt: new Date().toISOString(),
    passwordHash: '',
  };
  quickUsersMap.set(quickId, record);

  return {
    token: makeLocalToken(record),
    user: toPublicUser(record),
    recommendation: computeLocalRecommendation(quickId, db.submissions),
  };
}

function requireLocalTeacher(token: string | null): LocalUserRecord {
  const user = resolveLocalUser(token);
  if (user.role !== 'teacher') {
    throw new Error('Chỉ tài khoản Giáo viên mới có quyền thực hiện thao tác này.');
  }
  return user;
}

function computeLocalRecommendation(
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
    recommendedLevel = 3;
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

function normalizeAnswerText(val: string): string {
  return val.trim().toLowerCase().replace(/,/g, '.').replace(/\s+/g, ' ');
}

function isEssayAnswerCorrect(userInput: string, acceptable: string[]): boolean {
  const normUser = normalizeAnswerText(userInput);
  if (!normUser) return false;
  const userNumeric = normUser.match(/^-?\d+(?:\.\d+)?/)?.[0];

  for (const candidate of acceptable) {
    const normCand = normalizeAnswerText(candidate);
    if (normUser === normCand) return true;
    const candNumeric = normCand.match(/^-?\d+(?:\.\d+)?/)?.[0];
    if (
      userNumeric &&
      candNumeric &&
      userNumeric === candNumeric &&
      normUser.replace(userNumeric, '').trim().length <= 10
    ) {
      return true;
    }
  }
  return false;
}

export function isLocalToken(token: string | null): boolean {
  return Boolean(token && token.startsWith(TOKEN_PREFIX));
}

export function localGetTeacherSetupStatus(): TeacherSetupStatus {
  const db = loadLocalDb();
  const hasMainAdmin = db.users.some((u) => u.role === 'teacher');
  return {
    canSetupMainAdmin: !hasMainAdmin,
    hasMainAdmin,
  };
}

export async function localRegisterMainTeacherAccount(payload: {
  fullName: string;
  username: string;
  password: string;
}): Promise<AuthResponse> {
  const fullName = payload.fullName.trim();
  const username = payload.username.trim();
  const password = payload.password;

  if (fullName.length < 2 || fullName.length > 100) {
    throw new Error('Họ và tên quản trị viên phải từ 2 đến 100 ký tự.');
  }
  if (!/^[a-zA-Z0-9._@-]{3,80}$/.test(username)) {
    throw new Error(
      'Tên đăng nhập dài 3–80 ký tự (chỉ gồm chữ, số, dấu chấm, gạch dưới, gạch ngang hoặc @).'
    );
  }
  if (password.length < 6 || password.length > 128) {
    throw new Error('Mật khẩu phải có từ 6 đến 128 ký tự.');
  }

  const db = loadLocalDb();
  const hasMainAdmin = db.users.some((u) => u.role === 'teacher');
  if (hasMainAdmin) {
    throw new Error(
      'Hệ thống chỉ sử dụng duy nhất 1 tài khoản Giáo viên quản trị chính và tài khoản này đã được thiết lập trên trình duyệt.'
    );
  }

  if (db.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
    throw new Error(`Tên đăng nhập "${username}" đã tồn tại.`);
  }

  const mainAdmin: LocalUserRecord = {
    id: `tea-admin-${Math.random().toString(36).slice(2, 10)}`,
    username,
    fullName,
    role: 'teacher',
    passwordHash: await hashLocalPassword(password),
    stars: 0,
    badges: [],
    createdAt: new Date().toISOString(),
  };

  db.users.push(mainAdmin);
  saveLocalDb(db);

  return {
    token: makeLocalToken(mainAdmin),
    user: toPublicUser(mainAdmin),
    recommendation: null,
  };
}

export async function localLoginWithPassword(
  username: string,
  password: string
): Promise<AuthResponse> {
  const cleanUsername = username.trim().toLowerCase();
  if (!cleanUsername || !password) {
    throw new Error('Vui lòng nhập tên đăng nhập và mật khẩu.');
  }
  const db = loadLocalDb();
  const user = db.users.find((u) => u.username.toLowerCase() === cleanUsername);
  if (!user) {
    throw new Error('Tên đăng nhập hoặc mật khẩu chưa chính xác.');
  }
  const valid = await verifyLocalPassword(password, user.passwordHash);
  if (!valid) {
    throw new Error('Tên đăng nhập hoặc mật khẩu chưa chính xác.');
  }
  return {
    token: makeLocalToken(user),
    user: toPublicUser(user),
    recommendation:
      user.role === 'student'
        ? computeLocalRecommendation(user.id, db.submissions)
        : null,
  };
}

export async function localUpdateMainTeacherAccount(
  token: string,
  payload: {
    fullName: string;
    currentPassword?: string;
    newPassword?: string;
  }
): Promise<PublicUser> {
  const current = requireLocalTeacher(token);
  const db = loadLocalDb();
  const admin = db.users.find((u) => u.id === current.id && u.role === 'teacher');
  if (!admin) throw new Error('Không tìm thấy tài khoản quản trị.');

  const fullName = payload.fullName.trim();
  if (fullName.length < 2 || fullName.length > 100) {
    throw new Error('Họ và tên phải từ 2 đến 100 ký tự.');
  }

  if (payload.newPassword && payload.newPassword.length > 0) {
    const valid = await verifyLocalPassword(payload.currentPassword ?? '', admin.passwordHash);
    if (!valid) {
      throw new Error('Mật khẩu hiện tại chưa chính xác.');
    }
    if (payload.newPassword.length < 6 || payload.newPassword.length > 128) {
      throw new Error('Mật khẩu mới phải có từ 6 đến 128 ký tự.');
    }
    admin.passwordHash = await hashLocalPassword(payload.newPassword);
  }

  admin.fullName = fullName;
  saveLocalDb(db);
  return toPublicUser(admin);
}

export function localFetchLessons(token: string): Lesson[] {
  const user = resolveLocalUser(token);
  const db = loadLocalDb();
  const allLessons = getMergedLocalLessons(db);
  if (user.role === 'teacher') return allLessons;
  return allLessons
    .filter((l) => l.published)
    .map((lesson) => ({
      ...lesson,
      questions: lesson.questions.map((q) => ({
        ...q,
        correctOption: undefined,
        acceptableAnswers: undefined,
        explanationVi: '',
        explanationEn: '',
      })),
    }));
}

export function localCreateLesson(
  token: string,
  payload: {
    titleVi: string;
    titleEn: string;
    descriptionVi: string;
    descriptionEn: string;
    grade: Grade;
    topic: TopicId;
    subType?: string;
    level: CompetencyLevel;
    defaultLanguage: LanguageMode;
    sourcePdfId?: string;
    published: boolean;
    questions: Question[];
  }
): Lesson {
  const teacher = requireLocalTeacher(token);
  const db = loadLocalDb();
  const now = new Date().toISOString();
  const sanitizedQuestions = payload.questions.map((q) => ({
    ...q,
    svgDiagram: sanitizeSvgMarkup(q.svgDiagram) || undefined,
    imageUrl: q.imageUrl && isSafeMediaUrl(q.imageUrl) ? q.imageUrl : undefined,
  }));
  const newLesson: Lesson = {
    id: `lesson-${Math.random().toString(36).slice(2, 10)}`,
    titleVi: payload.titleVi.trim(),
    titleEn: payload.titleEn.trim() || payload.titleVi.trim(),
    descriptionVi: payload.descriptionVi.trim(),
    descriptionEn: payload.descriptionEn.trim(),
    grade: payload.grade,
    topic: payload.topic,
    subType: payload.subType?.trim() || undefined,
    level: payload.level,
    defaultLanguage: payload.defaultLanguage,
    sourcePdfId: payload.sourcePdfId,
    published: payload.published,
    questions: sanitizedQuestions,
    createdBy: teacher.id,
    createdAt: now,
    updatedAt: now,
  };
  db.lessons.unshift(newLesson);
  saveLocalDb(db);
  return newLesson;
}

export function localUpdateLesson(
  token: string,
  id: string,
  payload: Partial<Lesson>
): Lesson {
  const teacher = requireLocalTeacher(token);
  const db = loadLocalDb();
  const idx = db.lessons.findIndex((l) => l.id === id);
  const now = new Date().toISOString();
  if (idx !== -1) {
    const updated: Lesson = {
      ...db.lessons[idx],
      ...payload,
      updatedAt: now,
    };
    db.lessons[idx] = updated;
    saveLocalDb(db);
    return updated;
  }

  const seedTarget = getSeedLessons().find((l) => l.id === id);
  if (!seedTarget) throw new Error('Không tìm thấy bài học.');

  const updatedSeed: Lesson = {
    ...seedTarget,
    ...payload,
    createdBy: teacher.id,
    updatedAt: now,
  };
  db.lessons.unshift(updatedSeed);
  db.deletedSeedLessonIds = (db.deletedSeedLessonIds ?? []).filter((d) => d !== id);
  saveLocalDb(db);
  return updatedSeed;
}

export function localDeleteLesson(token: string, id: string): void {
  requireLocalTeacher(token);
  const db = loadLocalDb();
  db.lessons = db.lessons.filter((l) => l.id !== id);
  if (getSeedLessons().some((l) => l.id === id)) {
    const deletedSet = new Set(db.deletedSeedLessonIds ?? []);
    deletedSet.add(id);
    db.deletedSeedLessonIds = Array.from(deletedSet);
  }
  saveLocalDb(db);
}

export function localFetchPdfs(token: string): PdfDocument[] {
  resolveLocalUser(token);
  return loadLocalDb().pdfs;
}

export function localUploadPdf(
  token: string,
  payload: {
    title: string;
    fileName: string;
    grade: Grade;
    topic: TopicId | 'all';
    level: CompetencyLevel | 0;
    base64Data: string;
  }
): PdfDocument {
  const teacher = requireLocalTeacher(token);
  const db = loadLocalDb();
  const id = `pdf-${Math.random().toString(36).slice(2, 10)}`;
  const rawBase64 = payload.base64Data.includes(',')
    ? payload.base64Data.split(',')[1]
    : payload.base64Data;
  const approxSize = Math.round((rawBase64.length * 3) / 4);

  try {
    const blobsRaw = window.localStorage.getItem(UPLOADED_PDF_KEY);
    const blobs = blobsRaw ? (JSON.parse(blobsRaw) as Record<string, string>) : {};
    blobs[id] = payload.base64Data;
    window.localStorage.setItem(UPLOADED_PDF_KEY, JSON.stringify(blobs));
  } catch {
    throw new Error('Tệp PDF quá lớn cho bộ nhớ trình duyệt offline (tối đa khoảng 3 MB).');
  }

  const created: PdfDocument = {
    id,
    title: payload.title.trim(),
    fileName: payload.fileName,
    grade: payload.grade,
    topic: payload.topic,
    level: payload.level,
    fileType: 'uploaded',
    storageFileName: payload.fileName,
    fileSizeBytes: approxSize,
    uploadedBy: teacher.id,
    createdAt: new Date().toISOString(),
  };
  db.pdfs.unshift(created);
  saveLocalDb(db);
  return created;
}

export function localDeletePdf(token: string, id: string): void {
  requireLocalTeacher(token);
  const db = loadLocalDb();
  db.pdfs = db.pdfs.filter((p) => p.id !== id);
  saveLocalDb(db);
  try {
    const blobsRaw = window.localStorage.getItem(UPLOADED_PDF_KEY);
    if (blobsRaw) {
      const blobs = JSON.parse(blobsRaw) as Record<string, string>;
      delete blobs[id];
      window.localStorage.setItem(UPLOADED_PDF_KEY, JSON.stringify(blobs));
    }
  } catch {
    // ignore
  }
}

export async function localFetchPdfBlobUrl(token: string, pdfId: string): Promise<string> {
  resolveLocalUser(token);
  const db = loadLocalDb();
  const pdf = db.pdfs.find((p) => p.id === pdfId);
  if (!pdf) throw new Error('Không tìm thấy tài liệu PDF.');

  if (pdf.fileType === 'bundled') {
    const res = await fetch(`/assets/aistudio/${encodeURIComponent(pdf.storageFileName)}`);
    if (!res.ok) throw new Error('Không thể tải tệp PDF mẫu.');
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  }

  const blobsRaw = window.localStorage.getItem(UPLOADED_PDF_KEY);
  const blobs = blobsRaw ? (JSON.parse(blobsRaw) as Record<string, string>) : {};
  const dataUrl = blobs[pdfId];
  if (!dataUrl) throw new Error('Không tìm thấy dữ liệu tệp PDF trong trình duyệt.');
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export function localFetchTopicWorksheet(
  token: string,
  payload: {
    grade: Grade;
    topic: TopicId;
    useAi?: boolean;
    count?: number;
  }
): TopicWorksheet {
  resolveLocalUser(token);
  const db = loadLocalDb();
  const allLessons = getMergedLocalLessons(db);
  const sourcePdf =
    db.pdfs.find((p) => p.grade === payload.grade) ??
    db.pdfs.find((p) => p.grade === 1);

  const exact = allLessons
    .filter((l) => l.published && l.grade === payload.grade && l.topic === payload.topic)
    .flatMap((l) => l.questions);

  const pool =
    exact.length >= 3
      ? exact
      : [
          ...exact,
          ...allLessons
            .filter(
              (l) =>
                l.published &&
                l.topic === payload.topic &&
                l.grade !== payload.grade &&
                Math.abs(l.grade - payload.grade) <= 1
            )
            .flatMap((l) => l.questions),
        ];

  const targetCount = payload.count ?? 10;
  const questions = payload.useAi
    ? [...pool].sort(() => Math.random() - 0.5).slice(0, targetCount)
    : pool.slice(0, targetCount);

  const gradeText = payload.grade === 0 ? 'Mầm non' : `Khối ${payload.grade}`;
  const gradeEn = payload.grade === 0 ? 'Preschool' : `Grade ${payload.grade}`;

  return {
    grade: payload.grade,
    topic: payload.topic,
    sourcePdfTitle: sourcePdf?.title ?? 'Bộ đề ôn luyện Toán tư duy',
    generatedByAi: Boolean(payload.useAi),
    titleVi: `Phiếu bài tập tương tự Toán tư duy · ${gradeText}`,
    titleEn: `Thinking Math Topic Practice Worksheet · ${gradeEn}`,
    questions,
  };
}

export function localGenerateAiDraftFromPdf(
  token: string,
  payload: {
    pdfId: string;
    grade: Grade;
    topic: TopicId;
    level: CompetencyLevel;
    questionCount: number;
  }
): {
  titleVi: string;
  titleEn: string;
  descriptionVi: string;
  descriptionEn: string;
  questions: Question[];
} {
  requireLocalTeacher(token);
  const db = loadLocalDb();
  const allLessons = getMergedLocalLessons(db);
  const candidates = allLessons
    .filter((l) => l.topic === payload.topic)
    .flatMap((l) => l.questions)
    .slice(0, payload.questionCount)
    .map((q, idx) => ({
      ...q,
      id: `q-local-${Date.now()}-${idx + 1}`,
      type: payload.level === 3 && idx >= Math.ceil(payload.questionCount / 2) ? 'essay' as const : 'mcq' as const,
      acceptableAnswers: q.acceptableAnswers ?? ['10'],
    }));

  const gradeLabel = payload.grade === 0 ? 'Mầm non' : `Khối ${payload.grade}`;
  return {
    titleVi: `${gradeLabel} · Cấp độ ${payload.level}: Bộ đề luyện tập tương tự từ PDF`,
    titleEn: `Grade ${payload.grade} · Level ${payload.level}: Similar Practice Set from PDF`,
    descriptionVi: 'Bộ câu hỏi trích xuất tham khảo từ kho bài mẫu (chế độ lưu trữ trình duyệt).',
    descriptionEn: 'Practice set prepared in browser storage mode.',
    questions: candidates,
  };
}

export function localFetchStudents(token: string): StudentWithStats[] {
  requireLocalTeacher(token);
  const db = loadLocalDb();
  return db.users
    .filter((u) => u.role === 'student')
    .map((st) => {
      const subs = db.submissions.filter((s) => s.studentId === st.id);
      const avg =
        subs.length > 0
          ? Math.round(subs.reduce((sum, item) => sum + item.score, 0) / subs.length)
          : null;
      return {
        ...toPublicUser(st),
        completedCount: subs.length,
        averageScore: avg,
        lastActiveAt: subs[0]?.submittedAt ?? null,
      };
    });
}

export async function localCreateStudent(
  token: string,
  payload: {
    fullName: string;
    username: string;
    password: string;
    grade: Grade;
    className: string;
  }
): Promise<PublicUser> {
  requireLocalTeacher(token);
  const fullName = payload.fullName.trim();
  const username = payload.username.trim();
  const password = payload.password.trim();
  const className = payload.className.trim();

  if (!fullName || !username || !password || !className) {
    throw new Error('Vui lòng điền đầy đủ Họ tên, Mã học sinh, Khối, Lớp và Mật khẩu.');
  }

  const db = loadLocalDb();
  if (db.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
    throw new Error(`Tên đăng nhập "${username}" đã tồn tại.`);
  }

  const student: LocalUserRecord = {
    id: `stu-${Math.random().toString(36).slice(2, 10)}`,
    username,
    fullName,
    role: 'student',
    grade: payload.grade,
    className,
    passwordHash: await hashLocalPassword(password),
    stars: 0,
    badges: [],
    createdAt: new Date().toISOString(),
  };
  db.users.push(student);
  saveLocalDb(db);
  return toPublicUser(student);
}

export async function localUpdateStudent(
  token: string,
  id: string,
  payload: {
    fullName: string;
    username: string;
    grade: Grade;
    className: string;
    password?: string;
  }
): Promise<PublicUser> {
  requireLocalTeacher(token);
  const db = loadLocalDb();
  const st = db.users.find((u) => u.id === id && u.role === 'student');
  if (!st) throw new Error('Không tìm thấy tài khoản học sinh.');

  if (
    db.users.some(
      (u) => u.id !== id && u.username.toLowerCase() === payload.username.trim().toLowerCase()
    )
  ) {
    throw new Error(`Tên đăng nhập "${payload.username}" đã được sử dụng.`);
  }

  st.fullName = payload.fullName.trim();
  st.username = payload.username.trim();
  st.grade = payload.grade;
  st.className = payload.className.trim();
  if (payload.password && payload.password.trim().length > 0) {
    st.passwordHash = await hashLocalPassword(payload.password.trim());
  }
  saveLocalDb(db);
  return toPublicUser(st);
}

export function localDeleteStudent(token: string, id: string): void {
  requireLocalTeacher(token);
  const db = loadLocalDb();
  db.users = db.users.filter((u) => u.id !== id);
  db.submissions = db.submissions.filter((s) => s.studentId !== id);
  if (buildSeedStudents().some((s) => s.id === id)) {
    const deleted = new Set(db.deletedSeedStudentIds ?? []);
    deleted.add(id);
    db.deletedSeedStudentIds = Array.from(deleted);
  }
  saveLocalDb(db);
}

export async function localBulkUpdateStudents(
  token: string,
  payload: {
    studentIds?: string[];
    applyToAll?: boolean;
    grade?: Grade | null;
    className?: string;
    password?: string;
  }
): Promise<{ updatedCount: number; students: StudentWithStats[] }> {
  requireLocalTeacher(token);
  const db = loadLocalDb();
  const idSet = new Set(payload.studentIds ?? []);
  const applyToAll = Boolean(payload.applyToAll);
  const hasGrade = payload.grade !== undefined && payload.grade !== null;
  const className = payload.className?.trim() ?? '';
  const newPassword = payload.password?.trim() ?? '';

  if (!hasGrade && !className && !newPassword) {
    throw new Error('Vui lòng chọn ít nhất một trường thông tin cần cập nhật.');
  }
  if (!applyToAll && idSet.size === 0) {
    throw new Error('Vui lòng chọn ít nhất một tài khoản học sinh để cập nhật.');
  }

  const nextPasswordHash = newPassword ? await hashLocalPassword(newPassword) : null;
  let updatedCount = 0;

  for (const user of db.users) {
    if (user.role !== 'student') continue;
    if (!applyToAll && !idSet.has(user.id)) continue;

    if (hasGrade && payload.grade !== null && payload.grade !== undefined) {
      user.grade = payload.grade;
    }
    if (className) {
      user.className = className;
    }
    if (nextPasswordHash) {
      user.passwordHash = nextPasswordHash;
    }
    updatedCount += 1;
  }

  if (updatedCount > 0) {
    saveLocalDb(db);
  }

  return {
    updatedCount,
    students: localFetchStudents(token),
  };
}

export async function localImportStudents(
  token: string,
  rows: Array<{
    username: string;
    fullName: string;
    grade: Grade;
    className: string;
    password?: string;
  }>
): Promise<{ createdCount: number; updatedCount: number; students: StudentWithStats[] }> {
  requireLocalTeacher(token);
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('Danh sách học sinh nhập vào đang trống.');
  }

  const db = loadLocalDb();
  let createdCount = 0;
  let updatedCount = 0;

  for (const row of rows) {
    const username = row.username.trim();
    const fullName = row.fullName.trim();
    const className = row.className.trim();
    const grade = row.grade;
    const rawPassword = row.password?.trim() ?? '';
    if (!username || !fullName || !className) continue;

    const existing = db.users.find(
      (u) => u.username.toLowerCase() === username.toLowerCase()
    );
    if (existing) {
      if (existing.role === 'student') {
        existing.fullName = fullName;
        existing.grade = grade;
        existing.className = className;
        if (rawPassword) {
          existing.passwordHash = await hashLocalPassword(rawPassword);
        }
        updatedCount += 1;
      }
      continue;
    }

    db.users.push({
      id: `stu-${Math.random().toString(36).slice(2, 10)}`,
      username,
      fullName,
      role: 'student',
      grade,
      className,
      passwordHash: await hashLocalPassword(rawPassword || '123456'),
      stars: 0,
      badges: [],
      createdAt: new Date().toISOString(),
    });
    createdCount += 1;
  }

  saveLocalDb(db);
  return {
    createdCount,
    updatedCount,
    students: localFetchStudents(token),
  };
}

export function localExportWorkspaceBundle(): {
  admin: LocalUserRecord;
  students: LocalUserRecord[];
  customLessons: Lesson[];
  submissions: AttemptSubmission[];
} | null {
  try {
    const db = loadLocalDb();
    const admin = db.users.find((u) => u.role === 'teacher');
    if (!admin) return null;
    const students = db.users.filter((u) => u.role === 'student');
    const customLessons = db.lessons.filter(
      (l) => l.createdBy !== 'system' && l.createdBy !== 'teacher-demo'
    );
    return {
      admin,
      students,
      customLessons,
      submissions: db.submissions,
    };
  } catch {
    return null;
  }
}

export function localExportStudentsForSync(): LocalUserRecord[] {
  try {
    const db = loadLocalDb();
    return db.users.filter((u) => u.role === 'student');
  } catch {
    return [];
  }
}

export async function localMirrorUserCredentials(
  user: PublicUser,
  plainPassword?: string
): Promise<void> {
  try {
    const db = loadLocalDb();
    const existing = db.users.find(
      (u) => u.id === user.id || u.username.toLowerCase() === user.username.toLowerCase()
    );
    if (existing) {
      existing.username = user.username;
      existing.fullName = user.fullName;
      existing.role = user.role;
      existing.grade = user.grade;
      existing.className = user.className;
      existing.stars = user.stars;
      existing.badges = user.badges;
      if (plainPassword && plainPassword.trim().length > 0) {
        existing.passwordHash = await hashLocalPassword(plainPassword.trim());
      }
    } else {
      const passwordHash =
        plainPassword && plainPassword.trim().length > 0
          ? await hashLocalPassword(plainPassword.trim())
          : 'remote-only';
      db.users.push({
        ...user,
        passwordHash,
      });
    }
    saveLocalDb(db);
  } catch {
    // Ignore background local mirror errors
  }
}

export async function localMirrorBulkCredentials(
  students: StudentWithStats[],
  plainPassword?: string
): Promise<void> {
  try {
    const db = loadLocalDb();
    const pwdHash =
      plainPassword && plainPassword.trim().length > 0
        ? await hashLocalPassword(plainPassword.trim())
        : null;

    for (const st of students) {
      const existing = db.users.find(
        (u) => u.id === st.id || u.username.toLowerCase() === st.username.toLowerCase()
      );
      if (existing) {
        existing.fullName = st.fullName;
        existing.username = st.username;
        existing.grade = st.grade;
        existing.className = st.className;
        existing.stars = st.stars;
        existing.badges = st.badges;
        if (pwdHash) {
          existing.passwordHash = pwdHash;
        }
      } else {
        db.users.push({
          id: st.id,
          username: st.username,
          fullName: st.fullName,
          role: 'student',
          grade: st.grade,
          className: st.className,
          stars: st.stars,
          badges: st.badges,
          createdAt: st.createdAt,
          passwordHash: pwdHash ?? 'remote-only',
        });
      }
    }
    saveLocalDb(db);
  } catch {
    // Ignore background local mirror errors
  }
}

export function localRemoveStudentById(id: string): void {
  try {
    const db = loadLocalDb();
    const nextUsers = db.users.filter((u) => u.id !== id);
    if (nextUsers.length !== db.users.length) {
      db.users = nextUsers;
      db.submissions = db.submissions.filter((s) => s.studentId !== id);
      if (buildSeedStudents().some((s) => s.id === id)) {
        const deleted = new Set(db.deletedSeedStudentIds ?? []);
        deleted.add(id);
        db.deletedSeedStudentIds = Array.from(deleted);
      }
      saveLocalDb(db);
    }
  } catch {
    // Ignore background local mirror errors
  }
}

export function localDownloadStudentsCsv(token: string): void {
  const students = localFetchStudents(token);
  const escapeCell = (v: string | number) => {
    const s = String(v ?? '');
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
    return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const headers = [
    'Mã học sinh / Tên đăng nhập',
    'Họ và tên',
    'Khối',
    'Lớp',
    'Sao tích lũy',
    'Số bài đã làm',
    'Điểm trung bình (%)',
    'Ngày tạo',
  ];
  const rows = students.map((st) =>
    [
      escapeCell(st.username),
      escapeCell(st.fullName),
      escapeCell(st.grade === 0 ? 'Mầm non' : `Khối ${st.grade ?? 1}`),
      escapeCell(st.className ?? ''),
      escapeCell(st.stars),
      escapeCell(st.completedCount),
      escapeCell(st.averageScore !== null ? st.averageScore : ''),
      escapeCell(st.createdAt.slice(0, 10)),
    ].join(',')
  );
  const csv = '\uFEFF' + [headers.map(escapeCell).join(','), ...rows].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'danh_sach_hoc_sinh.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function localFetchSubmissions(token: string): EnrichedSubmission[] {
  const user = resolveLocalUser(token);
  const db = loadLocalDb();
  const allLessons = getMergedLocalLessons(db);
  const list =
    user.role === 'student'
      ? db.submissions.filter((s) => s.studentId === user.id)
      : db.submissions;

  return list.map((sub) => ({
    ...sub,
    lessonSnapshot: allLessons.find((l) => l.id === sub.lessonId) ?? null,
  }));
}

export function localSubmitPracticeAttempt(
  token: string,
  payload: {
    lessonId: string;
    languageUsed: LanguageMode;
    durationSeconds: number;
    answers: Array<{
      questionId: string;
      selectedOption?: OptionId;
      shortAnswer?: string;
      essayWork?: string;
      sketchDataUrl?: string;
    }>;
  }
): {
  submission: EnrichedSubmission;
  user: PublicUser;
  recommendation: AdaptiveRecommendation | null;
} {
  const authUser = resolveLocalUser(token);
  const db = loadLocalDb();
  const user =
    db.users.find((u) => u.id === authUser.id) ??
    (authUser.id.startsWith('quick-') ? authUser : undefined);
  const lesson = getMergedLocalLessons(db).find((l) => l.id === payload.lessonId);
  if (!user || !lesson) throw new Error('Không tìm thấy bài học để chấm điểm.');

  let correctCount = 0;
  const gradedAnswers: AttemptAnswer[] = lesson.questions.map((q) => {
    const found = payload.answers.find((a) => a.questionId === q.id);
    if (q.type === 'mcq') {
      const isCorrect = Boolean(found?.selectedOption && found.selectedOption === q.correctOption);
      if (isCorrect) correctCount += 1;
      return {
        questionId: q.id,
        questionType: 'mcq',
        selectedOption: found?.selectedOption,
        isCorrect,
      };
    }
    const shortAnswer = found?.shortAnswer?.trim() ?? '';
    const essayWork = found?.essayWork?.trim() ?? '';
    const sketchDataUrl =
      found?.sketchDataUrl && isSafeMediaUrl(found.sketchDataUrl)
        ? found.sketchDataUrl
        : undefined;
    const isCorrect = isEssayAnswerCorrect(shortAnswer, q.acceptableAnswers ?? []);
    if (isCorrect) correctCount += 1;
    return {
      questionId: q.id,
      questionType: 'essay',
      shortAnswer,
      essayWork,
      sketchDataUrl,
      isCorrect,
    };
  });

  const totalCount = lesson.questions.length;
  const score = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
  const starsFromQuestions = correctCount * 2;
  const bonusPerfectStars = totalCount > 0 && correctCount === totalCount ? 10 : 0;
  const starsEarned = starsFromQuestions + bonusPerfectStars;

  const submission: AttemptSubmission = {
    id: `sub-${Math.random().toString(36).slice(2, 10)}`,
    studentId: user.id,
    studentName: user.fullName,
    studentUsername: user.username,
    grade: (user.grade ?? lesson.grade) as Grade,
    className: user.className ?? '',
    lessonId: lesson.id,
    lessonTitleVi: lesson.titleVi,
    lessonTitleEn: lesson.titleEn,
    topic: lesson.topic,
    level: lesson.level,
    languageUsed: payload.languageUsed,
    durationSeconds: Math.max(1, Math.round(payload.durationSeconds)),
    submittedAt: new Date().toISOString(),
    score,
    correctCount,
    totalCount,
    starsFromQuestions,
    bonusPerfectStars,
    starsEarned,
    answers: gradedAnswers,
  };

  db.submissions.unshift(submission);
  if (user.role === 'student') {
    user.stars += starsEarned;
    const badgeSet = new Set<string>(user.badges);
    badgeSet.add('first_step');
    if (score === 100) badgeSet.add('perfect_score');
    if (lesson.topic === 'calculations' && score >= 80) badgeSet.add('calculations_master');
    if (lesson.topic === 'logic' && score >= 80) badgeSet.add('logic_explorer');
    if (lesson.topic === 'geometry' && score >= 80) badgeSet.add('geometry_star');
    if (lesson.level === 3) badgeSet.add('level3_writer');
    if (lesson.level === 4 && score >= 80) badgeSet.add('math_champion');
    user.badges = Array.from(badgeSet);
  }
  saveLocalDb(db);

  return {
    submission: {
      ...submission,
      lessonSnapshot: lesson,
    },
    user: toPublicUser(user),
    recommendation:
      user.role === 'student'
        ? computeLocalRecommendation(user.id, db.submissions)
        : null,
  };
}

export function localReviewSubmissionAnswer(
  token: string,
  submissionId: string,
  payload: {
    questionId: string;
    teacherComment: string;
    isCorrect?: boolean;
  }
): EnrichedSubmission {
  requireLocalTeacher(token);
  const db = loadLocalDb();
  const sub = db.submissions.find((s) => s.id === submissionId);
  if (!sub) throw new Error('Không tìm thấy bài nộp.');
  const ans = sub.answers.find((a) => a.questionId === payload.questionId);
  if (!ans) throw new Error('Không tìm thấy câu trả lời.');

  ans.teacherComment = payload.teacherComment.trim();
  ans.teacherReviewedAt = new Date().toISOString();
  if (typeof payload.isCorrect === 'boolean') {
    ans.isCorrect = payload.isCorrect;
    sub.correctCount = sub.answers.filter((a) => a.isCorrect).length;
    sub.score =
      sub.totalCount > 0 ? Math.round((sub.correctCount / sub.totalCount) * 100) : 0;
  }
  saveLocalDb(db);

  const allLessons = getMergedLocalLessons(db);
  return {
    ...sub,
    lessonSnapshot: allLessons.find((l) => l.id === sub.lessonId) ?? null,
  };
}
