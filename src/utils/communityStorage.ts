import type { Grade, TopicId } from '../types.ts';

const PLAYER_PROFILE_KEY = 'toan_tu_duy_player_profile_v1';
const LEADERBOARD_KEY = 'toan_tu_duy_leaderboard_v1';
const QA_FORUM_KEY = 'toan_tu_duy_qa_forum_v1';

export const ADMIN_FORUM_PIN = '1234';

export const PLAYER_AVATARS = [
  '🦁',
  '🦊',
  '🐼',
  '🐰',
  '🐯',
  '🐨',
  '🐸',
  '🦉',
  '🐥',
  '🦄',
] as const;

export const QA_MATH_EMOJIS = [
  '➕',
  '➖',
  '✖️',
  '➗',
  '❓',
  '🔺',
  '🔵',
  '🟦',
  '🍎',
  '⭐',
  '📏',
  '💡',
  '🎉',
  '🐰',
] as const;

export type QaTopicKey = TopicId | 'general';

export interface QuickPlayerProfile {
  id: string;
  fullName: string;
  grade: Grade;
  avatarEmoji: string;
  createdAt: string;
}

export interface LeaderboardEntry {
  id: string;
  fullName: string;
  grade: Grade;
  avatarEmoji: string;
  totalScore: number;
  completedCount: number;
  updatedAt: string;
  isSample?: boolean;
}

export interface QaReply {
  id: string;
  authorName: string;
  authorRole: 'student' | 'admin';
  authorGrade?: Grade;
  content: string;
  createdAt: string;
}

export interface QaQuestion {
  id: string;
  authorName: string;
  authorGrade: Grade;
  topic: QaTopicKey;
  content: string;
  createdAt: string;
  replies: QaReply[];
}

const memoryFallback: Record<string, string> = {};

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memoryFallback[key] ?? null;
  }
}

function writeStorage(key: string, value: string): void {
  memoryFallback[key] = value;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota / privacy mode errors cleanly
  }
}

export function pickAvatarEmoji(name: string, grade: Grade): string {
  const clean = name.trim();
  let sum = grade * 7;
  for (let i = 0; i < clean.length; i += 1) {
    sum += clean.charCodeAt(i);
  }
  return PLAYER_AVATARS[Math.abs(sum) % PLAYER_AVATARS.length];
}

// =========================================================================
// 1. LIGHTWEIGHT STUDENT IDENTITY (LOCALSTORAGE)
// =========================================================================

export function getSavedPlayerProfile(): QuickPlayerProfile | null {
  const raw = readStorage(PLAYER_PROFILE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<QuickPlayerProfile>;
    if (
      parsed &&
      typeof parsed.fullName === 'string' &&
      parsed.fullName.trim().length >= 1 &&
      typeof parsed.grade === 'number'
    ) {
      return {
        id:
          typeof parsed.id === 'string' && parsed.id
            ? parsed.id
            : `player-${parsed.grade}-${parsed.fullName.trim().toLowerCase()}`,
        fullName: parsed.fullName.trim(),
        grade: parsed.grade as Grade,
        avatarEmoji:
          typeof parsed.avatarEmoji === 'string' && parsed.avatarEmoji
            ? parsed.avatarEmoji
            : pickAvatarEmoji(parsed.fullName, parsed.grade as Grade),
        createdAt:
          typeof parsed.createdAt === 'string'
            ? parsed.createdAt
            : new Date().toISOString(),
      };
    }
  } catch {
    // Ignore malformed profile
  }
  return null;
}

export function savePlayerProfile(input: {
  fullName: string;
  grade: Grade;
  id?: string;
}): QuickPlayerProfile {
  const fullName = input.fullName.trim();
  const grade = input.grade;
  const board = loadLeaderboardRaw();
  const existing = board.find(
    (entry) =>
      (input.id && entry.id === input.id) ||
      (entry.fullName.trim().toLowerCase() === fullName.toLowerCase() &&
        entry.grade === grade)
  );

  const profile: QuickPlayerProfile = {
    id:
      existing?.id ??
      input.id ??
      `player-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    fullName,
    grade,
    avatarEmoji: existing?.avatarEmoji ?? pickAvatarEmoji(fullName, grade),
    createdAt: new Date().toISOString(),
  };

  writeStorage(PLAYER_PROFILE_KEY, JSON.stringify(profile));
  ensurePlayerInLeaderboard(profile);
  return profile;
}

export function clearSavedPlayerProfile(): void {
  delete memoryFallback[PLAYER_PROFILE_KEY];
  try {
    window.localStorage.removeItem(PLAYER_PROFILE_KEY);
  } catch {
    // Ignore
  }
}

// =========================================================================
// 2. LEADERBOARD (SAMPLE STUDENTS + AUTO-INCREMENT ON COMPLETION)
// =========================================================================

function buildSeedLeaderboard(): LeaderboardEntry[] {
  const now = Date.now();
  return [
    {
      id: 'sample-lb-1',
      fullName: 'Nguyễn Minh Khôi',
      grade: 3,
      avatarEmoji: '🦁',
      totalScore: 480,
      completedCount: 5,
      updatedAt: new Date(now - 3600_000 * 2).toISOString(),
      isSample: true,
    },
    {
      id: 'sample-lb-2',
      fullName: 'Trần Bảo Ngọc',
      grade: 5,
      avatarEmoji: '🦊',
      totalScore: 440,
      completedCount: 5,
      updatedAt: new Date(now - 3600_000 * 4).toISOString(),
      isSample: true,
    },
    {
      id: 'sample-lb-3',
      fullName: 'Lê Gia Huy',
      grade: 2,
      avatarEmoji: '🐼',
      totalScore: 380,
      completedCount: 4,
      updatedAt: new Date(now - 3600_000 * 6).toISOString(),
      isSample: true,
    },
    {
      id: 'sample-lb-4',
      fullName: 'Phạm Khánh An',
      grade: 4,
      avatarEmoji: '🐰',
      totalScore: 320,
      completedCount: 4,
      updatedAt: new Date(now - 3600_000 * 8).toISOString(),
      isSample: true,
    },
    {
      id: 'sample-lb-5',
      fullName: 'Hoàng Gia Bảo',
      grade: 1,
      avatarEmoji: '🐯',
      totalScore: 260,
      completedCount: 3,
      updatedAt: new Date(now - 3600_000 * 12).toISOString(),
      isSample: true,
    },
    {
      id: 'sample-lb-6',
      fullName: 'Vũ Thảo My',
      grade: 0,
      avatarEmoji: '🐨',
      totalScore: 210,
      completedCount: 3,
      updatedAt: new Date(now - 3600_000 * 18).toISOString(),
      isSample: true,
    },
    {
      id: 'sample-lb-7',
      fullName: 'Đặng Hải Đăng',
      grade: 3,
      avatarEmoji: '🐸',
      totalScore: 150,
      completedCount: 2,
      updatedAt: new Date(now - 3600_000 * 24).toISOString(),
      isSample: true,
    },
  ];
}

function loadLeaderboardRaw(): LeaderboardEntry[] {
  const raw = readStorage(LEADERBOARD_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as LeaderboardEntry[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    } catch {
      // fallback to seed
    }
  }
  const seeded = buildSeedLeaderboard();
  writeStorage(LEADERBOARD_KEY, JSON.stringify(seeded));
  return seeded;
}

function sortLeaderboard(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (b.completedCount !== a.completedCount) {
      return b.completedCount - a.completedCount;
    }
    return a.fullName.localeCompare(b.fullName, 'vi');
  });
}

export function getLeaderboardEntries(gradeFilter: Grade | -1 = -1): LeaderboardEntry[] {
  const all = loadLeaderboardRaw();
  const filtered =
    gradeFilter === -1 ? all : all.filter((item) => item.grade === gradeFilter);
  return sortLeaderboard(filtered);
}

export function ensurePlayerInLeaderboard(profile: {
  id: string;
  fullName: string;
  grade: Grade;
  avatarEmoji?: string;
}): LeaderboardEntry[] {
  const name = profile.fullName.trim();
  if (!name) return getLeaderboardEntries();
  const list = loadLeaderboardRaw();
  const exists = list.some(
    (entry) =>
      entry.id === profile.id ||
      (entry.fullName.trim().toLowerCase() === name.toLowerCase() &&
        entry.grade === profile.grade)
  );
  if (!exists) {
    list.push({
      id: profile.id,
      fullName: name,
      grade: profile.grade,
      avatarEmoji: profile.avatarEmoji ?? pickAvatarEmoji(name, profile.grade),
      totalScore: 0,
      completedCount: 0,
      updatedAt: new Date().toISOString(),
    });
    writeStorage(LEADERBOARD_KEY, JSON.stringify(list));
  }
  return sortLeaderboard(list);
}

export function recordLeaderboardScore(params: {
  id?: string;
  fullName: string;
  grade: Grade;
  pointsEarned: number;
}): { entries: LeaderboardEntry[]; updatedEntry: LeaderboardEntry } {
  const cleanName = params.fullName.trim() || 'Học sinh';
  const list = loadLeaderboardRaw();
  const now = new Date().toISOString();
  const pts = Math.max(0, Math.round(params.pointsEarned));

  let idx = list.findIndex(
    (entry) =>
      (params.id && entry.id === params.id) ||
      (entry.fullName.trim().toLowerCase() === cleanName.toLowerCase() &&
        entry.grade === params.grade)
  );

  if (idx === -1) {
    const created: LeaderboardEntry = {
      id: params.id ?? `player-${Date.now().toString(36)}`,
      fullName: cleanName,
      grade: params.grade,
      avatarEmoji: pickAvatarEmoji(cleanName, params.grade),
      totalScore: pts,
      completedCount: 1,
      updatedAt: now,
    };
    list.push(created);
    writeStorage(LEADERBOARD_KEY, JSON.stringify(list));
    return { entries: sortLeaderboard(list), updatedEntry: created };
  }

  const updated: LeaderboardEntry = {
    ...list[idx],
    fullName: cleanName,
    grade: params.grade,
    totalScore: list[idx].totalScore + pts,
    completedCount: list[idx].completedCount + 1,
    updatedAt: now,
  };
  list[idx] = updated;
  writeStorage(LEADERBOARD_KEY, JSON.stringify(list));
  return { entries: sortLeaderboard(list), updatedEntry: updated };
}

// =========================================================================
// 3. Q&A FORUM (QUESTIONS + REPLIES + SAMPLE DATA IN LOCALSTORAGE)
// =========================================================================

function buildSeedQaQuestions(): QaQuestion[] {
  const now = Date.now();
  return [
    {
      id: 'qa-seed-1',
      authorName: 'Nguyễn Minh Khôi',
      authorGrade: 3,
      topic: 'geometry',
      content:
        'Cô ơi cho em hỏi bài đếm hình tam giác 🔺: nếu từ đỉnh tam giác lớn vẽ 2 đoạn thẳng chia cạnh đáy thành 3 phần thì đếm sao cho khỏi sót ạ? ❓',
      createdAt: new Date(now - 3600_000 * 3).toISOString(),
      replies: [
        {
          id: 'qa-rep-1',
          authorName: 'Cô Thu (Quản trị viên)',
          authorRole: 'admin',
          content:
            'Mẹo hay cho em nè 💡: Em đánh số 1, 2, 3 vào từng phần nhỏ ở đáy rồi cộng lại: 1 ➕ 2 ➕ 3 = 6 hình tam giác nhé! Đếm theo quy tắc này không bao giờ sót đâu ⭐.',
          createdAt: new Date(now - 3600_000 * 2).toISOString(),
        },
      ],
    },
    {
      id: 'qa-seed-2',
      authorName: 'Lê Gia Huy',
      authorGrade: 1,
      topic: 'logic',
      content:
        'Các bạn ơi giúp mình câu cân thăng bằng ⚖️: 1 hình vuông 🟦 nặng bằng 2 hình tròn 🔵, vậy 2 hình vuông bằng mấy hình tròn ạ? 🤔',
      createdAt: new Date(now - 3600_000 * 8).toISOString(),
      replies: [
        {
          id: 'qa-rep-2',
          authorName: 'Trần Bảo Ngọc',
          authorRole: 'student',
          authorGrade: 5,
          content:
            '1 hình vuông bằng 2 hình tròn, vậy 2 hình vuông là 2 ➕ 2 = 4 hình tròn 🔵🔵🔵🔵 nha bạn ơi! 🎉',
          createdAt: new Date(now - 3600_000 * 7).toISOString(),
        },
        {
          id: 'qa-rep-3',
          authorName: 'Cô Thu (Quản trị viên)',
          authorRole: 'admin',
          content:
            'Bạn Bảo Ngọc giải thích rất chính xác và dễ hiểu! Tặng hai bạn một ngôi sao khen thưởng nhé ⭐👏.',
          createdAt: new Date(now - 3600_000 * 6).toISOString(),
        },
      ],
    },
    {
      id: 'qa-seed-3',
      authorName: 'Vũ Thảo My',
      authorGrade: 0,
      topic: 'calculations',
      content:
        'Con có 3 quả táo 🍎🍎🍎, mẹ cho thêm 2 quả táo 🍎🍎 nữa thì tất cả có mấy quả ạ? 🐰',
      createdAt: new Date(now - 3600_000 * 18).toISOString(),
      replies: [
        {
          id: 'qa-rep-4',
          authorName: 'Cô Thu (Quản trị viên)',
          authorRole: 'admin',
          content:
            'Con đếm cùng cô nhé: 1, 2, 3 rồi thêm 4, 5! Tất cả có 5 quả táo 🍎🍎🍎🍎🍎 nha bé Thảo My giỏi quá 🎉.',
          createdAt: new Date(now - 3600_000 * 16).toISOString(),
        },
      ],
    },
  ];
}

export function getQaQuestions(): QaQuestion[] {
  const raw = readStorage(QA_FORUM_KEY);
  let list: QaQuestion[] | null = null;
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as QaQuestion[];
      if (Array.isArray(parsed)) {
        list = parsed;
      }
    } catch {
      list = null;
    }
  }
  if (!list) {
    list = buildSeedQaQuestions();
    writeStorage(QA_FORUM_KEY, JSON.stringify(list));
  }
  return [...list].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function addQaQuestion(params: {
  authorName: string;
  authorGrade: Grade;
  topic: QaTopicKey;
  content: string;
}): QaQuestion[] {
  const list = getQaQuestions();
  const created: QaQuestion = {
    id: `qa-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    authorName: params.authorName.trim() || 'Bạn nhỏ',
    authorGrade: params.authorGrade,
    topic: params.topic,
    content: params.content.trim(),
    createdAt: new Date().toISOString(),
    replies: [],
  };
  const next = [created, ...list];
  writeStorage(QA_FORUM_KEY, JSON.stringify(next));
  return next;
}

export function addQaReply(params: {
  questionId: string;
  authorName: string;
  authorRole: 'student' | 'admin';
  authorGrade?: Grade;
  content: string;
}): QaQuestion[] {
  const list = getQaQuestions();
  const next = list.map((q) => {
    if (q.id !== params.questionId) return q;
    const reply: QaReply = {
      id: `rep-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      authorName: params.authorName.trim() || 'Thành viên',
      authorRole: params.authorRole,
      authorGrade: params.authorGrade,
      content: params.content.trim(),
      createdAt: new Date().toISOString(),
    };
    return {
      ...q,
      replies: [...q.replies, reply],
    };
  });
  writeStorage(QA_FORUM_KEY, JSON.stringify(next));
  return next;
}

export function deleteQaQuestion(questionId: string): QaQuestion[] {
  const list = getQaQuestions().filter((q) => q.id !== questionId);
  writeStorage(QA_FORUM_KEY, JSON.stringify(list));
  return list;
}

export function deleteQaReply(questionId: string, replyId: string): QaQuestion[] {
  const list = getQaQuestions().map((q) => {
    if (q.id !== questionId) return q;
    return {
      ...q,
      replies: q.replies.filter((r) => r.id !== replyId),
    };
  });
  writeStorage(QA_FORUM_KEY, JSON.stringify(list));
  return list;
}
