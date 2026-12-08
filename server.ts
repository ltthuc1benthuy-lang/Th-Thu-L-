import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import type {
  AttemptAnswer,
  AttemptSubmission,
  CompetencyLevel,
  Grade,
  LanguageMode,
  Lesson,
  OptionId,
  PdfDocument,
  Question,
  TopicId,
} from './src/types.ts';
import {
  computeAdaptiveRecommendation,
  getBundledPdfDir,
  getUploadDir,
  hashPassword,
  loadDatabase,
  saveDatabase,
  toPublicUser,
  verifyPassword,
} from './server/storage.ts';
import { generateQuestionsFromPdf } from './server/geminiPdf.ts';
import { isSafeMediaUrl, sanitizeSvgMarkup } from './src/utils/svgSafety.ts';
import { buildSeedStudents, type ServerUserRecord } from './server/seedData.ts';

const PORT = 3000;
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

interface SessionPayload {
  uid: string;
  role: 'teacher' | 'student';
  exp: number;
}

interface AuthedRequest extends Request {
  authUser?: ServerUserRecord;
}

const VALID_GRADES = new Set<number>([0, 1, 2, 3, 4, 5]);
const VALID_LEVELS = new Set<number>([1, 2, 3, 4]);
const VALID_TOPICS = new Set<string>([
  'calculations',
  'logic',
  'arithmetic',
  'number_theory',
  'geometry',
  'combinatorics',
]);
const VALID_OPTIONS = new Set<string>(['A', 'B', 'C', 'D']);

function signToken(payload: SessionPayload): string {
  const data = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(data)
    .digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  if (!data || !sig) return null;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(data)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(data, 'base64url').toString('utf-8')
    ) as SessionPayload;
    if (!parsed.uid || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Vui lòng đăng nhập để tiếp tục.' });
    return;
  }
  const token = header.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ.' });
    return;
  }
  const db = loadDatabase();
  const user = db.users.find((u) => u.id === payload.uid);
  if (!user) {
    res.status(401).json({ error: 'Tài khoản không tồn tại.' });
    return;
  }
  req.authUser = user;
  next();
}

function requireTeacher(req: AuthedRequest, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (req.authUser?.role !== 'teacher') {
      res.status(403).json({ error: 'Chỉ tài khoản Giáo viên mới có quyền thực hiện thao tác này.' });
      return;
    }
    next();
  });
}

function resolvePdfFilePath(pdf: PdfDocument): string | null {
  const baseDir =
    pdf.fileType === 'bundled' ? getBundledPdfDir() : getUploadDir();
  const resolved = path.resolve(baseDir, path.basename(pdf.storageFileName));
  if (!resolved.startsWith(baseDir + path.sep)) {
    return null;
  }
  if (!fs.existsSync(resolved)) {
    return null;
  }
  return resolved;
}

function normalizeAnswerText(val: string): string {
  return val
    .trim()
    .toLowerCase()
    .replace(/,/g, '.')
    .replace(/\s+/g, ' ');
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

function sanitizeQuestionsForStorage(
  rawQuestions: Question[],
  level: CompetencyLevel
): Question[] {
  return rawQuestions.map((q, idx) => {
    const type = level === 3 ? (q.type === 'essay' ? 'essay' : 'mcq') : 'mcq';
    const cleanSvg = sanitizeSvgMarkup(q.svgDiagram);
    const cleanImage = q.imageUrl && isSafeMediaUrl(q.imageUrl) ? q.imageUrl : undefined;

    if (type === 'essay') {
      return {
        id: q.id || `q-${Date.now()}-${idx + 1}`,
        type: 'essay',
        promptVi: String(q.promptVi || '').trim(),
        promptEn: String(q.promptEn || '').trim(),
        svgDiagram: cleanSvg || undefined,
        imageUrl: cleanImage,
        acceptableAnswers: Array.isArray(q.acceptableAnswers)
          ? q.acceptableAnswers.map((a) => String(a).trim()).filter(Boolean)
          : ['0'],
        explanationVi: String(q.explanationVi || '').trim(),
        explanationEn: String(q.explanationEn || '').trim(),
        points: Number(q.points) > 0 ? Number(q.points) : 15,
      };
    }

    const optionIds: OptionId[] = ['A', 'B', 'C', 'D'];
    const rawOptions = Array.isArray(q.options) ? q.options : [];
    const options = optionIds.map((oid, optIdx) => {
      const found = rawOptions.find((o) => o.id === oid) ?? rawOptions[optIdx];
      const optImg =
        found?.imageUrl && isSafeMediaUrl(found.imageUrl) ? found.imageUrl : undefined;
      return {
        id: oid,
        textVi: String(found?.textVi ?? '').trim() || `Đáp án ${oid}`,
        textEn: String(found?.textEn ?? '').trim() || `Option ${oid}`,
        imageUrl: optImg,
      };
    });

    const correctOption: OptionId = VALID_OPTIONS.has(String(q.correctOption))
      ? (q.correctOption as OptionId)
      : 'A';

    return {
      id: q.id || `q-${Date.now()}-${idx + 1}`,
      type: 'mcq',
      promptVi: String(q.promptVi || '').trim(),
      promptEn: String(q.promptEn || '').trim(),
      svgDiagram: cleanSvg || undefined,
      imageUrl: cleanImage,
      options,
      correctOption,
      explanationVi: String(q.explanationVi || '').trim(),
      explanationEn: String(q.explanationEn || '').trim(),
      points: Number(q.points) > 0 ? Number(q.points) : level === 4 ? 15 : 10,
    };
  });
}

function stripLessonAnswersForStudent(lesson: Lesson): Lesson {
  return {
    ...lesson,
    questions: lesson.questions.map((q) => ({
      ...q,
      correctOption: undefined,
      acceptableAnswers: undefined,
      explanationVi: '',
      explanationEn: '',
    })),
  };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function isValidSyncedHash(hash: string): boolean {
  return (
    /^[a-f0-9]{16,64}:([a-f0-9]{64}|[a-f0-9]{128})$/i.test(hash) ||
    /^sha256:[a-f0-9]{16,64}:[a-f0-9]{64}$/i.test(hash)
  );
}

function buildEnrichedStudentsList(db: ReturnType<typeof loadDatabase>) {
  return db.users
    .filter((u) => u.role === 'student')
    .map((student) => {
      const subs = db.submissions.filter((s) => s.studentId === student.id);
      const avgScore =
        subs.length > 0
          ? Math.round(subs.reduce((sum, s) => sum + s.score, 0) / subs.length)
          : null;
      return {
        ...toPublicUser(student),
        completedCount: subs.length,
        averageScore: avgScore,
        lastActiveAt: subs[0]?.submittedAt ?? null,
      };
    });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '35mb' }));

  // Initialize DB & upload directories
  loadDatabase();

  // ================= AUTH ROUTES =================
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const username = String(req.body?.username ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!username || !password) {
      res.status(400).json({ error: 'Vui lòng nhập tên đăng nhập và mật khẩu.' });
      return;
    }

    const db = loadDatabase();
    const user = db.users.find((u) => u.username.toLowerCase() === username);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Tên đăng nhập hoặc mật khẩu chưa chính xác.' });
      return;
    }

    const token = signToken({
      uid: user.id,
      role: user.role,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });

    const recommendation =
      user.role === 'student'
        ? computeAdaptiveRecommendation(user.id, db.submissions)
        : null;

    res.json({
      token,
      user: toPublicUser(user),
      recommendation,
    });
  });

  app.get('/api/auth/teacher-setup-status', (_req: Request, res: Response) => {
    const db = loadDatabase();
    const hasMainAdmin = db.users.some((u) => u.role === 'teacher');
    res.json({
      canSetupMainAdmin: !hasMainAdmin,
      hasMainAdmin,
    });
  });

  app.post('/api/auth/register-teacher', (req: Request, res: Response) => {
    const fullName = String(req.body?.fullName ?? '').trim();
    const username = String(req.body?.username ?? '').trim();
    const password = String(req.body?.password ?? '');

    if (fullName.length < 2 || fullName.length > 100) {
      res.status(400).json({ error: 'Họ và tên quản trị viên phải từ 2 đến 100 ký tự.' });
      return;
    }
    if (!/^[a-zA-Z0-9._@-]{3,80}$/.test(username)) {
      res.status(400).json({
        error: 'Tên đăng nhập dài 3–80 ký tự (chỉ gồm chữ, số, dấu chấm, gạch dưới, gạch ngang hoặc @).',
      });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Mật khẩu phải có từ 6 đến 128 ký tự.' });
      return;
    }

    const db = loadDatabase();
    const hasMainAdmin = db.users.some((u) => u.role === 'teacher');

    if (hasMainAdmin) {
      res.status(403).json({
        error:
          'Hệ thống chỉ sử dụng duy nhất 1 tài khoản Giáo viên quản trị chính và tài khoản này đã được thiết lập.',
      });
      return;
    }

    if (db.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
      res.status(409).json({ error: `Tên đăng nhập "${username}" đã tồn tại.` });
      return;
    }

    const mainAdmin: ServerUserRecord = {
      id: `tea-admin-${crypto.randomUUID().slice(0, 8)}`,
      username,
      fullName,
      role: 'teacher',
      passwordHash: hashPassword(password),
      stars: 0,
      badges: [],
      createdAt: new Date().toISOString(),
    };

    db.users.push(mainAdmin);
    saveDatabase(db);

    const token = signToken({
      uid: mainAdmin.id,
      role: mainAdmin.role,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });

    res.status(201).json({
      token,
      user: toPublicUser(mainAdmin),
      recommendation: null,
    });
  });

  app.post('/api/auth/sync-local-bundle', (req: Request, res: Response) => {
    const db = loadDatabase();
    if (db.users.some((u) => u.role === 'teacher')) {
      res.status(409).json({
        error: 'Máy chủ đã có tài khoản Giáo viên quản trị chính.',
      });
      return;
    }

    const rawAdmin = req.body?.admin as
      | {
          id?: string;
          username?: string;
          fullName?: string;
          passwordHash?: string;
          createdAt?: string;
        }
      | undefined;

    const adminFullName = String(rawAdmin?.fullName ?? '').trim();
    const adminUsername = String(rawAdmin?.username ?? '').trim();
    const adminHash = String(rawAdmin?.passwordHash ?? '').trim();

    if (
      adminFullName.length < 2 ||
      !/^[a-zA-Z0-9._@-]{3,80}$/.test(adminUsername) ||
      !isValidSyncedHash(adminHash)
    ) {
      res.status(400).json({ error: 'Thông tin tài khoản quản trị đồng bộ không hợp lệ.' });
      return;
    }

    const mainAdmin: ServerUserRecord = {
      id:
        rawAdmin?.id && /^tea-admin-[a-z0-9-]+$/i.test(rawAdmin.id)
          ? rawAdmin.id
          : `tea-admin-${crypto.randomUUID().slice(0, 8)}`,
      username: adminUsername,
      fullName: adminFullName,
      role: 'teacher',
      passwordHash: adminHash,
      stars: 0,
      badges: [],
      createdAt: rawAdmin?.createdAt || new Date().toISOString(),
    };
    db.users.push(mainAdmin);

    const rawStudents = Array.isArray(req.body?.students) ? req.body.students : [];
    const studentIdMap = new Map<string, string>();
    for (const item of rawStudents) {
      const fullName = String(item?.fullName ?? '').trim();
      const username = String(item?.username ?? '').trim();
      const className = String(item?.className ?? '').trim();
      const gradeNum = Number(item?.grade ?? 1);
      const pwdHash = String(item?.passwordHash ?? '').trim();
      if (
        !fullName ||
        !username ||
        !className ||
        !VALID_GRADES.has(gradeNum) ||
        !isValidSyncedHash(pwdHash)
      ) {
        continue;
      }
      if (db.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
        continue;
      }
      const studentId =
        item?.id && /^stu-[a-z0-9-]+$/i.test(String(item.id))
          ? String(item.id)
          : `stu-${crypto.randomUUID().slice(0, 8)}`;
      if (item?.id) studentIdMap.set(String(item.id), studentId);

      db.users.push({
        id: studentId,
        username,
        fullName,
        role: 'student',
        grade: gradeNum as Grade,
        className,
        passwordHash: pwdHash,
        stars: Math.max(0, Number(item?.stars ?? 0) || 0),
        badges: Array.isArray(item?.badges)
          ? item.badges.map((b: unknown) => String(b)).filter(Boolean)
          : [],
        createdAt: item?.createdAt ? String(item.createdAt) : new Date().toISOString(),
      });
    }

    const rawLessons = Array.isArray(req.body?.customLessons) ? req.body.customLessons : [];
    for (const lsn of rawLessons) {
      if (
        lsn &&
        typeof lsn.id === 'string' &&
        typeof lsn.titleVi === 'string' &&
        Array.isArray(lsn.questions) &&
        !db.lessons.some((x) => x.id === lsn.id)
      ) {
        db.lessons.unshift({
          ...lsn,
          createdBy: mainAdmin.id,
        });
      }
    }

    const rawSubs = Array.isArray(req.body?.submissions) ? req.body.submissions : [];
    for (const sub of rawSubs) {
      if (
        sub &&
        typeof sub.id === 'string' &&
        typeof sub.studentId === 'string' &&
        !db.submissions.some((x) => x.id === sub.id)
      ) {
        const mappedStudentId = studentIdMap.get(sub.studentId) ?? sub.studentId;
        if (db.users.some((u) => u.id === mappedStudentId)) {
          db.submissions.push({
            ...sub,
            studentId: mappedStudentId,
          });
        }
      }
    }

    saveDatabase(db);

    const token = signToken({
      uid: mainAdmin.id,
      role: mainAdmin.role,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });

    res.status(201).json({
      token,
      user: toPublicUser(mainAdmin),
      recommendation: null,
    });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const db = loadDatabase();
    const recommendation =
      user.role === 'student'
        ? computeAdaptiveRecommendation(user.id, db.submissions)
        : null;
    res.json({
      user: toPublicUser(user),
      recommendation,
    });
  });

  // ================= TEACHER: SINGLE ADMIN PROFILE UPDATE =================
  app.put('/api/teacher/account', requireTeacher, (req: AuthedRequest, res: Response) => {
    const db = loadDatabase();
    const admin = db.users.find((u) => u.id === req.authUser!.id && u.role === 'teacher');
    if (!admin) {
      res.status(404).json({ error: 'Không tìm thấy tài khoản quản trị.' });
      return;
    }

    const fullName = String(req.body?.fullName ?? admin.fullName).trim();
    const currentPassword = String(req.body?.currentPassword ?? '');
    const newPassword = String(req.body?.newPassword ?? '');

    if (fullName.length < 2 || fullName.length > 100) {
      res.status(400).json({ error: 'Họ và tên phải từ 2 đến 100 ký tự.' });
      return;
    }

    if (newPassword.length > 0) {
      if (!verifyPassword(currentPassword, admin.passwordHash)) {
        res.status(403).json({ error: 'Mật khẩu hiện tại chưa chính xác.' });
        return;
      }
      if (newPassword.length < 6 || newPassword.length > 128) {
        res.status(400).json({ error: 'Mật khẩu mới phải có từ 6 đến 128 ký tự.' });
        return;
      }
      admin.passwordHash = hashPassword(newPassword);
    }

    admin.fullName = fullName;
    saveDatabase(db);
    res.json({ user: toPublicUser(admin) });
  });

  // ================= TEACHER: STUDENT ACCOUNTS =================
  app.get('/api/teacher/students', requireTeacher, (_req: AuthedRequest, res: Response) => {
    const db = loadDatabase();
    res.json({ students: buildEnrichedStudentsList(db) });
  });

  app.post('/api/teacher/students', requireTeacher, (req: AuthedRequest, res: Response) => {
    const fullName = String(req.body?.fullName ?? '').trim();
    const username = String(req.body?.username ?? '').trim();
    const password = String(req.body?.password ?? '').trim();
    const className = String(req.body?.className ?? '').trim();
    const gradeNum = Number(req.body?.grade);

    if (!fullName || !username || !password || !className || !VALID_GRADES.has(gradeNum)) {
      res.status(400).json({ error: 'Vui lòng điền đầy đủ Họ tên, Mã học sinh, Khối (Mầm non – Khối 5), Lớp và Mật khẩu.' });
      return;
    }

    const db = loadDatabase();
    if (db.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
      res.status(409).json({ error: `Tên đăng nhập "${username}" đã tồn tại.` });
      return;
    }

    const newStudent: ServerUserRecord = {
      id: `stu-${crypto.randomUUID().slice(0, 8)}`,
      username,
      fullName,
      role: 'student',
      grade: gradeNum as Grade,
      className,
      passwordHash: hashPassword(password),
      stars: 0,
      badges: [],
      createdAt: new Date().toISOString(),
    };

    db.users.push(newStudent);
    saveDatabase(db);
    res.status(201).json({ student: toPublicUser(newStudent) });
  });

  app.post('/api/teacher/students/sync', requireTeacher, (req: AuthedRequest, res: Response) => {
    const incoming = Array.isArray(req.body?.students) ? req.body.students : [];
    const db = loadDatabase();
    let syncedCount = 0;

    for (const item of incoming) {
      const fullName = String(item?.fullName ?? '').trim();
      const username = String(item?.username ?? '').trim();
      const className = String(item?.className ?? '').trim();
      const gradeNum = Number(item?.grade ?? 1);
      const passwordHash = String(item?.passwordHash ?? '').trim();

      if (!fullName || !username || !className || !VALID_GRADES.has(gradeNum)) {
        continue;
      }

      const existing = db.users.find(
        (u) => u.username.toLowerCase() === username.toLowerCase()
      );
      if (existing) {
        if (existing.role === 'student') {
          existing.fullName = fullName;
          existing.className = className;
          existing.grade = gradeNum as Grade;
          const incomingStars = Math.max(0, Number(item?.stars ?? 0) || 0);
          existing.stars = Math.max(existing.stars, incomingStars);
          if (Array.isArray(item?.badges)) {
            existing.badges = Array.from(
              new Set([
                ...existing.badges,
                ...item.badges.map((b: unknown) => String(b)).filter(Boolean),
              ])
            );
          }
          syncedCount += 1;
        }
        continue;
      }

      if (!isValidSyncedHash(passwordHash)) {
        continue;
      }

      db.users.push({
        id:
          item?.id && /^stu-[a-z0-9-]+$/i.test(String(item.id))
            ? String(item.id)
            : `stu-${crypto.randomUUID().slice(0, 8)}`,
        username,
        fullName,
        role: 'student',
        grade: gradeNum as Grade,
        className,
        passwordHash,
        stars: Math.max(0, Number(item?.stars ?? 0) || 0),
        badges: Array.isArray(item?.badges)
          ? item.badges.map((b: unknown) => String(b)).filter(Boolean)
          : [],
        createdAt: item?.createdAt ? String(item.createdAt) : new Date().toISOString(),
      });
      syncedCount += 1;
    }

    if (syncedCount > 0) {
      saveDatabase(db);
    }

    res.json({
      syncedCount,
      students: buildEnrichedStudentsList(db),
    });
  });

  app.put('/api/teacher/students/bulk-update', requireTeacher, (req: AuthedRequest, res: Response) => {
    const rawIds = Array.isArray(req.body?.studentIds)
      ? req.body.studentIds.map((id: unknown) => String(id))
      : [];
    const applyToAll = Boolean(req.body?.applyToAll);
    const hasGrade = req.body?.grade !== undefined && req.body?.grade !== null && req.body?.grade !== '';
    const gradeNum = hasGrade ? Number(req.body.grade) : null;
    const className =
      typeof req.body?.className === 'string' ? req.body.className.trim() : '';
    const newPassword =
      typeof req.body?.password === 'string' ? req.body.password.trim() : '';

    if (gradeNum !== null && !VALID_GRADES.has(gradeNum)) {
      res.status(400).json({ error: 'Khối lớp cập nhật không hợp lệ.' });
      return;
    }
    if (gradeNum === null && !className && !newPassword) {
      res.status(400).json({ error: 'Vui lòng chọn ít nhất một trường thông tin cần cập nhật.' });
      return;
    }
    if (!applyToAll && rawIds.length === 0) {
      res.status(400).json({ error: 'Vui lòng chọn ít nhất một tài khoản học sinh để cập nhật.' });
      return;
    }

    const db = loadDatabase();
    const idSet = new Set(rawIds);
    let updatedCount = 0;

    for (const user of db.users) {
      if (user.role !== 'student') continue;
      if (!applyToAll && !idSet.has(user.id)) continue;

      if (gradeNum !== null) {
        user.grade = gradeNum as Grade;
      }
      if (className) {
        user.className = className;
      }
      if (newPassword) {
        user.passwordHash = hashPassword(newPassword);
      }
      updatedCount += 1;
    }

    if (updatedCount > 0) {
      saveDatabase(db);
    }

    res.json({
      updatedCount,
      students: buildEnrichedStudentsList(db),
    });
  });

  app.post('/api/teacher/students/import', requireTeacher, (req: AuthedRequest, res: Response) => {
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    if (rows.length === 0) {
      res.status(400).json({ error: 'Danh sách học sinh nhập vào đang trống.' });
      return;
    }

    const db = loadDatabase();
    let createdCount = 0;
    let updatedCount = 0;

    for (const row of rows) {
      const username = String(row?.username ?? '').trim();
      const fullName = String(row?.fullName ?? '').trim();
      const className = String(row?.className ?? '').trim();
      const gradeNum = Number(row?.grade ?? 1);
      const rawPassword = String(row?.password ?? '').trim();

      if (!username || !fullName || !className || !VALID_GRADES.has(gradeNum)) {
        continue;
      }

      const existing = db.users.find(
        (u) => u.username.toLowerCase() === username.toLowerCase()
      );
      if (existing) {
        if (existing.role === 'student') {
          existing.fullName = fullName;
          existing.grade = gradeNum as Grade;
          existing.className = className;
          if (rawPassword) {
            existing.passwordHash = hashPassword(rawPassword);
          }
          updatedCount += 1;
        }
        continue;
      }

      db.users.push({
        id: `stu-${crypto.randomUUID().slice(0, 8)}`,
        username,
        fullName,
        role: 'student',
        grade: gradeNum as Grade,
        className,
        passwordHash: hashPassword(rawPassword || '123456'),
        stars: 0,
        badges: [],
        createdAt: new Date().toISOString(),
      });
      createdCount += 1;
    }

    saveDatabase(db);
    res.json({
      createdCount,
      updatedCount,
      students: buildEnrichedStudentsList(db),
    });
  });

  app.put('/api/teacher/students/:id', requireTeacher, (req: AuthedRequest, res: Response) => {
    const { id } = req.params;
    const db = loadDatabase();
    const student = db.users.find((u) => u.id === id && u.role === 'student');
    if (!student) {
      res.status(404).json({ error: 'Không tìm thấy tài khoản học sinh.' });
      return;
    }

    const fullName = String(req.body?.fullName ?? student.fullName).trim();
    const username = String(req.body?.username ?? student.username).trim();
    const className = String(req.body?.className ?? student.className ?? '').trim();
    const gradeNum = Number(req.body?.grade ?? student.grade);
    const newPassword = String(req.body?.password ?? '').trim();

    if (!fullName || !username || !className || !VALID_GRADES.has(gradeNum)) {
      res.status(400).json({ error: 'Thông tin học sinh không hợp lệ.' });
      return;
    }

    if (
      db.users.some(
        (u) => u.id !== id && u.username.toLowerCase() === username.toLowerCase()
      )
    ) {
      res.status(409).json({ error: `Tên đăng nhập "${username}" đã được sử dụng.` });
      return;
    }

    student.fullName = fullName;
    student.username = username;
    student.className = className;
    student.grade = gradeNum as Grade;
    if (newPassword.length > 0) {
      student.passwordHash = hashPassword(newPassword);
    }

    saveDatabase(db);
    res.json({ student: toPublicUser(student) });
  });

  app.delete('/api/teacher/students/:id', requireTeacher, (req: AuthedRequest, res: Response) => {
    const { id } = req.params;
    const db = loadDatabase();
    const idx = db.users.findIndex((u) => u.id === id && u.role === 'student');
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy tài khoản học sinh.' });
      return;
    }
    db.users.splice(idx, 1);
    db.submissions = db.submissions.filter((s) => s.studentId !== id);
    if (buildSeedStudents().some((s) => s.id === id)) {
      const deleted = new Set(db.deletedSeedStudentIds ?? []);
      deleted.add(id);
      db.deletedSeedStudentIds = Array.from(deleted);
    }
    saveDatabase(db);
    res.json({ ok: true });
  });

  app.get('/api/teacher/students/export', requireTeacher, (_req: AuthedRequest, res: Response) => {
    const db = loadDatabase();
    const students = db.users.filter((u) => u.role === 'student');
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
    const rows = students.map((st) => {
      const subs = db.submissions.filter((s) => s.studentId === st.id);
      const avg =
        subs.length > 0
          ? Math.round(subs.reduce((sum, item) => sum + item.score, 0) / subs.length)
          : 0;
      return [
        escapeCsvCell(st.username),
        escapeCsvCell(st.fullName),
        escapeCsvCell(st.grade === 0 ? 'Mầm non' : `Khối ${st.grade ?? 1}`),
        escapeCsvCell(st.className ?? ''),
        escapeCsvCell(st.stars),
        escapeCsvCell(subs.length),
        escapeCsvCell(subs.length > 0 ? avg : ''),
        escapeCsvCell(st.createdAt.slice(0, 10)),
      ].join(',');
    });

    const csvContent = '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="danh_sach_hoc_sinh.csv"');
    res.send(csvContent);
  });

  // ================= PDF LIBRARY & STREAMING =================
  app.get('/api/pdfs', requireAuth, (_req: AuthedRequest, res: Response) => {
    const db = loadDatabase();
    res.json({ pdfs: db.pdfs });
  });

  app.post('/api/pdfs', requireTeacher, (req: AuthedRequest, res: Response) => {
    const title = String(req.body?.title ?? '').trim();
    const fileName = String(req.body?.fileName ?? 'tai_lieu_toan_tu_duy.pdf').trim();
    const gradeNum = Number(req.body?.grade ?? 1);
    const topicRaw = String(req.body?.topic ?? 'all');
    const levelNum = Number(req.body?.level ?? 0);
    const base64Data = String(req.body?.base64Data ?? '');

    if (!title || !base64Data || !VALID_GRADES.has(gradeNum)) {
      res.status(400).json({ error: 'Vui lòng chọn tệp PDF, nhập tiêu đề và chọn Khối lớp hợp lệ.' });
      return;
    }

    const cleanBase64 = base64Data.includes(',')
      ? base64Data.split(',')[1]
      : base64Data;
    const buffer = Buffer.from(cleanBase64, 'base64');

    if (buffer.length < 100 || buffer.length > 25 * 1024 * 1024) {
      res.status(400).json({ error: 'Tệp PDF phải có dung lượng từ 100 B đến 25 MB.' });
      return;
    }

    // Verify PDF magic header %PDF-
    if (buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
      res.status(400).json({ error: 'Tệp tải lên không đúng định dạng PDF hợp lệ.' });
      return;
    }

    const safeFileName = `pdf_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.pdf`;
    const uploadDir = getUploadDir();
    const destPath = path.resolve(uploadDir, safeFileName);
    if (!destPath.startsWith(uploadDir + path.sep)) {
      res.status(400).json({ error: 'Đường dẫn tệp không hợp lệ.' });
      return;
    }

    fs.writeFileSync(destPath, buffer);

    const newPdf: PdfDocument = {
      id: `pdf-${crypto.randomUUID().slice(0, 8)}`,
      title,
      fileName: path.basename(fileName),
      grade: gradeNum as Grade,
      topic: VALID_TOPICS.has(topicRaw) ? (topicRaw as TopicId) : 'all',
      level: VALID_LEVELS.has(levelNum) ? (levelNum as CompetencyLevel) : 0,
      fileType: 'uploaded',
      storageFileName: safeFileName,
      fileSizeBytes: buffer.length,
      uploadedBy: req.authUser!.id,
      createdAt: new Date().toISOString(),
    };

    const db = loadDatabase();
    db.pdfs.unshift(newPdf);
    saveDatabase(db);
    res.status(201).json({ pdf: newPdf });
  });

  app.delete('/api/pdfs/:id', requireTeacher, (req: AuthedRequest, res: Response) => {
    const { id } = req.params;
    const db = loadDatabase();
    const idx = db.pdfs.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy tài liệu PDF.' });
      return;
    }
    const target = db.pdfs[idx];
    if (target.fileType === 'bundled') {
      res.status(400).json({ error: 'Không thể xóa bộ đề PDF gốc đi kèm hệ thống.' });
      return;
    }
    const filePath = resolvePdfFilePath(target);
    if (filePath && fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch {
        // ignore
      }
    }
    db.pdfs.splice(idx, 1);
    saveDatabase(db);
    res.json({ ok: true });
  });

  app.get('/api/pdfs/:id/file', requireAuth, (req: AuthedRequest, res: Response) => {
    const { id } = req.params;
    const db = loadDatabase();
    const pdf = db.pdfs.find((p) => p.id === id);
    if (!pdf) {
      res.status(404).json({ error: 'Không tìm thấy tài liệu PDF.' });
      return;
    }
    const filePath = resolvePdfFilePath(pdf);
    if (!filePath) {
      res.status(404).json({ error: 'Không tìm thấy tệp PDF trên máy chủ.' });
      return;
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${encodeURIComponent(pdf.fileName)}"`
    );
    fs.createReadStream(filePath).pipe(res);
  });

  // ================= AI PDF QUESTION GENERATOR =================
  app.post(
    '/api/teacher/ai/generate-from-pdf',
    requireTeacher,
    async (req: AuthedRequest, res: Response) => {
      try {
        const pdfId = String(req.body?.pdfId ?? '').trim();
        const gradeNum = Number(req.body?.grade ?? 1);
        const topicRaw = String(req.body?.topic ?? 'logic');
        const levelNum = Number(req.body?.level ?? 1);
        const questionCount = Number(req.body?.questionCount ?? 4);
        const pageNote = String(req.body?.pageNote ?? '').trim();

        if (!pdfId || !VALID_GRADES.has(gradeNum) || !VALID_LEVELS.has(levelNum) || !VALID_TOPICS.has(topicRaw)) {
          res.status(400).json({ error: 'Tham số tạo đề AI không hợp lệ.' });
          return;
        }

        const db = loadDatabase();
        const pdf = db.pdfs.find((p) => p.id === pdfId);
        if (!pdf) {
          res.status(404).json({ error: 'Không tìm thấy tài liệu PDF đã chọn.' });
          return;
        }

        const pdfPath = resolvePdfFilePath(pdf);
        if (!pdfPath) {
          res.status(404).json({ error: 'Không tìm thấy tệp PDF trên hệ thống lưu trữ.' });
          return;
        }

        const draft = await generateQuestionsFromPdf({
          pdfPath,
          pdfTitle: pdf.title,
          grade: gradeNum as Grade,
          topic: topicRaw as TopicId,
          level: levelNum as CompetencyLevel,
          questionCount,
          pageNote: pageNote || undefined,
        });

        res.json({ draft });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Không thể sinh câu hỏi từ PDF.';
        res.status(500).json({ error: msg });
      }
    }
  );

  // ================= TOPIC WORKSHEETS FROM THINKING MATH BOOKS =================
  app.post(
    '/api/materials/topic-worksheet',
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      try {
        const gradeNum = Number(req.body?.grade ?? 1);
        const topicRaw = String(req.body?.topic ?? 'logic');
        const useAi = req.body?.useAi === true;
        const count = Math.max(4, Math.min(10, Number(req.body?.count ?? 10)));

        if (!VALID_GRADES.has(gradeNum) || !VALID_TOPICS.has(topicRaw)) {
          res.status(400).json({ error: 'Khối lớp hoặc chủ đề không hợp lệ.' });
          return;
        }

        const grade = gradeNum as Grade;
        const topic = topicRaw as TopicId;
        const db = loadDatabase();
        const targetPdfGrade = grade === 0 ? 1 : grade;
        const sourcePdf =
          db.pdfs.find((p) => p.grade === grade) ??
          db.pdfs.find((p) => p.grade === targetPdfGrade) ??
          db.pdfs[0];

        if (useAi && sourcePdf) {
          const pdfPath = resolvePdfFilePath(sourcePdf);
          if (!pdfPath) {
            res.status(404).json({ error: 'Không tìm thấy tệp tài liệu PDF nguồn.' });
            return;
          }
          const draft = await generateQuestionsFromPdf({
            pdfPath,
            pdfTitle: sourcePdf.title,
            grade,
            topic,
            level: grade === 0 ? 1 : 2,
            questionCount: count,
            pageNote: `Trích xuất và tạo ${count} bài tập tương tự chuyên sâu cho chủ đề này từ tài liệu tham khảo.`,
          });
          res.json({
            worksheet: {
              grade,
              topic,
              sourcePdfTitle: sourcePdf.title,
              generatedByAi: true,
              titleVi: draft.titleVi,
              titleEn: draft.titleEn,
              questions: draft.questions,
            },
          });
          return;
        }

        // Instant extraction from curated bank for this Grade & Topic
        const exactQuestions = db.lessons
          .filter((l) => l.published && l.grade === grade && l.topic === topic)
          .flatMap((l) => l.questions);

        const fallbackQuestions =
          exactQuestions.length >= 3
            ? exactQuestions
            : [
                ...exactQuestions,
                ...db.lessons
                  .filter(
                    (l) =>
                      l.published &&
                      l.topic === topic &&
                      l.grade !== grade &&
                      Math.abs(l.grade - grade) <= 1
                  )
                  .flatMap((l) => l.questions)
                  .slice(0, Math.max(0, 4 - exactQuestions.length)),
              ];

        res.json({
          worksheet: {
            grade,
            topic,
            sourcePdfTitle: sourcePdf?.title ?? 'Bộ đề ôn luyện Toán tư duy',
            generatedByAi: false,
            titleVi: `Phiếu bài tập tương tự Toán tư duy · ${
              grade === 0 ? 'Mầm non' : `Khối ${grade}`
            }`,
            titleEn: `Thinking Math Topic Practice Worksheet · ${
              grade === 0 ? 'Preschool' : `Grade ${grade}`
            }`,
            questions: fallbackQuestions,
          },
        });
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Không thể tạo phiếu bài tập theo chủ đề.';
        res.status(500).json({ error: msg });
      }
    }
  );

  // ================= LESSONS & QUESTION BANK =================
  app.get('/api/lessons', requireAuth, (req: AuthedRequest, res: Response) => {
    const db = loadDatabase();
    const isTeacher = req.authUser!.role === 'teacher';
    const gradeFilter =
      req.query.grade !== undefined && req.query.grade !== ''
        ? Number(req.query.grade)
        : null;
    const levelFilter =
      req.query.level !== undefined && req.query.level !== ''
        ? Number(req.query.level)
        : null;
    const topicFilter = req.query.topic ? String(req.query.topic) : null;

    let items = db.lessons.filter((l) => (isTeacher ? true : l.published));
    if (gradeFilter !== null && VALID_GRADES.has(gradeFilter)) {
      items = items.filter((l) => l.grade === gradeFilter);
    }
    if (levelFilter !== null && VALID_LEVELS.has(levelFilter)) {
      items = items.filter((l) => l.level === levelFilter);
    }
    if (topicFilter && VALID_TOPICS.has(topicFilter)) {
      items = items.filter((l) => l.topic === topicFilter);
    }

    const payload = isTeacher ? items : items.map(stripLessonAnswersForStudent);
    res.json({ lessons: payload });
  });

  app.post('/api/lessons', requireTeacher, (req: AuthedRequest, res: Response) => {
    const titleVi = String(req.body?.titleVi ?? '').trim();
    const titleEn = String(req.body?.titleEn ?? '').trim() || titleVi;
    const descriptionVi = String(req.body?.descriptionVi ?? '').trim();
    const descriptionEn = String(req.body?.descriptionEn ?? '').trim();
    const gradeNum = Number(req.body?.grade ?? 1);
    const levelNum = Number(req.body?.level ?? 1);
    const topicRaw = String(req.body?.topic ?? 'logic');
    const subType = String(req.body?.subType ?? '').trim() || undefined;
    const defaultLanguage: LanguageMode =
      req.body?.defaultLanguage === 'vi' || req.body?.defaultLanguage === 'en'
        ? req.body.defaultLanguage
        : 'bilingual';
    const sourcePdfId = req.body?.sourcePdfId ? String(req.body.sourcePdfId) : undefined;
    const published = req.body?.published !== false;
    const rawQuestions = Array.isArray(req.body?.questions) ? (req.body.questions as Question[]) : [];

    if (!titleVi || !VALID_GRADES.has(gradeNum) || !VALID_LEVELS.has(levelNum) || !VALID_TOPICS.has(topicRaw) || rawQuestions.length === 0) {
      res.status(400).json({ error: 'Vui lòng nhập đầy đủ tên bài học, phân loại và ít nhất 1 câu hỏi.' });
      return;
    }

    const level = levelNum as CompetencyLevel;
    const sanitizedQuestions = sanitizeQuestionsForStorage(rawQuestions, level);
    const now = new Date().toISOString();

    const newLesson: Lesson = {
      id: `lesson-${crypto.randomUUID().slice(0, 8)}`,
      titleVi,
      titleEn,
      descriptionVi,
      descriptionEn,
      grade: gradeNum as Grade,
      topic: topicRaw as TopicId,
      subType,
      level,
      defaultLanguage,
      sourcePdfId,
      published,
      questions: sanitizedQuestions,
      createdBy: req.authUser!.id,
      createdAt: now,
      updatedAt: now,
    };

    const db = loadDatabase();
    db.lessons.unshift(newLesson);
    saveDatabase(db);
    res.status(201).json({ lesson: newLesson });
  });

  app.put('/api/lessons/:id', requireTeacher, (req: AuthedRequest, res: Response) => {
    const { id } = req.params;
    const db = loadDatabase();
    const idx = db.lessons.findIndex((l) => l.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy bài học.' });
      return;
    }

    const existing = db.lessons[idx];
    const levelNum = Number(req.body?.level ?? existing.level);
    const gradeNum = Number(req.body?.grade ?? existing.grade);
    const topicRaw = String(req.body?.topic ?? existing.topic);
    const level = VALID_LEVELS.has(levelNum) ? (levelNum as CompetencyLevel) : existing.level;

    const rawQuestions = Array.isArray(req.body?.questions)
      ? (req.body.questions as Question[])
      : existing.questions;

    const subTypeRaw =
      req.body?.subType !== undefined
        ? String(req.body.subType).trim() || undefined
        : existing.subType;

    const updated: Lesson = {
      ...existing,
      titleVi: String(req.body?.titleVi ?? existing.titleVi).trim(),
      titleEn: String(req.body?.titleEn ?? existing.titleEn).trim(),
      descriptionVi: String(req.body?.descriptionVi ?? existing.descriptionVi).trim(),
      descriptionEn: String(req.body?.descriptionEn ?? existing.descriptionEn).trim(),
      grade: VALID_GRADES.has(gradeNum) ? (gradeNum as Grade) : existing.grade,
      topic: VALID_TOPICS.has(topicRaw) ? (topicRaw as TopicId) : existing.topic,
      subType: subTypeRaw,
      level,
      defaultLanguage:
        req.body?.defaultLanguage === 'vi' ||
        req.body?.defaultLanguage === 'en' ||
        req.body?.defaultLanguage === 'bilingual'
          ? req.body.defaultLanguage
          : existing.defaultLanguage,
      published:
        typeof req.body?.published === 'boolean' ? req.body.published : existing.published,
      questions: sanitizeQuestionsForStorage(rawQuestions, level),
      updatedAt: new Date().toISOString(),
    };

    db.lessons[idx] = updated;
    saveDatabase(db);
    res.json({ lesson: updated });
  });

  app.delete('/api/lessons/:id', requireTeacher, (req: AuthedRequest, res: Response) => {
    const { id } = req.params;
    const db = loadDatabase();
    const idx = db.lessons.findIndex((l) => l.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy bài học.' });
      return;
    }
    db.lessons.splice(idx, 1);
    saveDatabase(db);
    res.json({ ok: true });
  });

  // ================= SUBMISSIONS & GRADING =================
  app.get('/api/submissions', requireAuth, (req: AuthedRequest, res: Response) => {
    const db = loadDatabase();
    const user = req.authUser!;
    let list = db.submissions;

    if (user.role === 'student') {
      list = list.filter((s) => s.studentId === user.id);
    } else if (req.query.studentId) {
      list = list.filter((s) => s.studentId === String(req.query.studentId));
    }

    if (req.query.grade && VALID_GRADES.has(Number(req.query.grade))) {
      list = list.filter((s) => s.grade === Number(req.query.grade));
    }

    // Attach lesson explanations for review
    const enriched = list.map((sub) => {
      const lesson = db.lessons.find((l) => l.id === sub.lessonId) ?? null;
      return {
        ...sub,
        lessonSnapshot: lesson,
      };
    });

    res.json({ submissions: enriched });
  });

  app.post('/api/submissions', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const lessonId = String(req.body?.lessonId ?? '').trim();
    const languageUsed: LanguageMode =
      req.body?.languageUsed === 'vi' || req.body?.languageUsed === 'en'
        ? req.body.languageUsed
        : 'bilingual';
    const durationSeconds = Math.max(1, Math.round(Number(req.body?.durationSeconds ?? 1)));
    const rawAnswers = Array.isArray(req.body?.answers) ? req.body.answers : [];

    const db = loadDatabase();
    const lesson = db.lessons.find((l) => l.id === lessonId);
    if (!lesson) {
      res.status(404).json({ error: 'Không tìm thấy bài học để chấm điểm.' });
      return;
    }

    let correctCount = 0;
    const gradedAnswers: AttemptAnswer[] = lesson.questions.map((q) => {
      const found = rawAnswers.find(
        (a: Record<string, unknown>) => a && String(a.questionId) === q.id
      ) as Record<string, unknown> | undefined;

      if (q.type === 'mcq') {
        const selected = found?.selectedOption
          ? (String(found.selectedOption) as OptionId)
          : undefined;
        const isCorrect = Boolean(selected && selected === q.correctOption);
        if (isCorrect) correctCount += 1;
        return {
          questionId: q.id,
          questionType: 'mcq',
          selectedOption: selected,
          isCorrect,
        };
      } else {
        const shortAnswer = found?.shortAnswer ? String(found.shortAnswer).trim() : '';
        const essayWork = found?.essayWork ? String(found.essayWork).trim() : '';
        const rawSketch = found?.sketchDataUrl ? String(found.sketchDataUrl) : '';
        const sketchDataUrl =
          rawSketch && isSafeMediaUrl(rawSketch) && rawSketch.length < 2_500_000
            ? rawSketch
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
      }
    });

    const totalCount = lesson.questions.length;
    const score = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
    const starsFromQuestions = correctCount * 2;
    const bonusPerfectStars = totalCount > 0 && correctCount === totalCount ? 10 : 0;
    const starsEarned = starsFromQuestions + bonusPerfectStars;

    const submission: AttemptSubmission = {
      id: `sub-${crypto.randomUUID().slice(0, 8)}`,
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
      languageUsed,
      durationSeconds,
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

    // Update student stars and unlocked badges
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

    saveDatabase(db);

    const recommendation =
      user.role === 'student'
        ? computeAdaptiveRecommendation(user.id, db.submissions)
        : null;

    res.status(201).json({
      submission: {
        ...submission,
        lessonSnapshot: lesson,
      },
      user: toPublicUser(user),
      recommendation,
    });
  });

  app.patch(
    '/api/teacher/submissions/:id/review',
    requireTeacher,
    (req: AuthedRequest, res: Response) => {
      const { id } = req.params;
      const questionId = String(req.body?.questionId ?? '').trim();
      const teacherComment = String(req.body?.teacherComment ?? '').trim();
      const overrideCorrect =
        typeof req.body?.isCorrect === 'boolean' ? req.body.isCorrect : undefined;

      const db = loadDatabase();
      const sub = db.submissions.find((s) => s.id === id);
      if (!sub) {
        res.status(404).json({ error: 'Không tìm thấy bài nộp.' });
        return;
      }

      const ans = sub.answers.find((a) => a.questionId === questionId);
      if (!ans) {
        res.status(404).json({ error: 'Không tìm thấy câu trả lời cần nhận xét.' });
        return;
      }

      ans.teacherComment = teacherComment;
      ans.teacherReviewedAt = new Date().toISOString();
      if (overrideCorrect !== undefined) {
        ans.isCorrect = overrideCorrect;
        sub.correctCount = sub.answers.filter((a) => a.isCorrect).length;
        sub.score =
          sub.totalCount > 0
            ? Math.round((sub.correctCount / sub.totalCount) * 100)
            : 0;
      }

      saveDatabase(db);
      const lesson = db.lessons.find((l) => l.id === sub.lessonId) ?? null;
      res.json({
        submission: {
          ...sub,
          lessonSnapshot: lesson,
        },
      });
    }
  );

  // ================= VITE / STATIC =================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
