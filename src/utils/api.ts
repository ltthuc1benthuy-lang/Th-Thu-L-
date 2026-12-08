import type {
  AdaptiveRecommendation,
  AttemptSubmission,
  CompetencyLevel,
  Grade,
  LanguageMode,
  Lesson,
  PdfDocument,
  PublicUser,
  Question,
  TopicId,
} from '../types.ts';
import {
  isLocalToken,
  localBulkUpdateStudents,
  localCreateLesson,
  localCreateStudent,
  localDeleteLesson,
  localDeletePdf,
  localDeleteStudent,
  localDownloadStudentsCsv,
  localExportStudentsForSync,
  localExportWorkspaceBundle,
  localFetchLessons,
  localFetchPdfBlobUrl,
  localFetchPdfs,
  localFetchStudents,
  localFetchSubmissions,
  localFetchTopicWorksheet,
  localGenerateAiDraftFromPdf,
  localGetTeacherSetupStatus,
  localImportStudents,
  localLoginWithPassword,
  localMirrorBulkCredentials,
  localMirrorUserCredentials,
  localRegisterMainTeacherAccount,
  localRemoveStudentById,
  localSubmitPracticeAttempt,
  localUpdateLesson,
  localUpdateMainTeacherAccount,
  localUpdateStudent,
  localUploadPdf,
  localReviewSubmissionAnswer,
} from './localFallback.ts';

export interface EnrichedSubmission extends AttemptSubmission {
  lessonSnapshot: Lesson | null;
}

export interface StudentWithStats extends PublicUser {
  completedCount: number;
  averageScore: number | null;
  lastActiveAt: string | null;
}

export interface AuthResponse {
  token: string;
  user: PublicUser;
  recommendation: AdaptiveRecommendation | null;
}

export interface TeacherSetupStatus {
  canSetupMainAdmin: boolean;
  hasMainAdmin: boolean;
  hasLocalAdmin?: boolean;
}

export interface TopicWorksheet {
  grade: Grade;
  topic: TopicId;
  sourcePdfTitle: string;
  generatedByAi: boolean;
  titleVi: string;
  titleEn: string;
  questions: Question[];
}

class BackendUnreachableError extends Error {
  constructor(message = 'Backend unavailable') {
    super(message);
    this.name = 'BackendUnreachableError';
  }
}

async function apiRequest<T>(
  url: string,
  token: string | null,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let res: Response;
  try {
    res = await fetch(url, {
      ...options,
      headers,
    });
  } catch {
    throw new BackendUnreachableError();
  }

  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new BackendUnreachableError();
  }

  const data = await res.json().catch(() => null);
  if (data === null) {
    throw new BackendUnreachableError();
  }

  if (!res.ok) {
    throw new Error(
      (data as { error?: string }).error || 'Đã xảy ra lỗi khi xử lý yêu cầu.'
    );
  }
  return data as T;
}

async function withFallback<T>(
  token: string | null,
  serverCall: () => Promise<T>,
  localCall: () => T | Promise<T>
): Promise<T> {
  if (isLocalToken(token)) {
    return await localCall();
  }
  try {
    return await serverCall();
  } catch (err) {
    if (err instanceof BackendUnreachableError) {
      return await localCall();
    }
    throw err;
  }
}

export async function loginWithPassword(
  username: string,
  password: string
): Promise<AuthResponse> {
  try {
    const serverRes = await apiRequest<AuthResponse>('/api/auth/login', null, {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    await localMirrorUserCredentials(serverRes.user, password);
    if (serverRes.user.role === 'teacher') {
      const localStudents = localExportStudentsForSync();
      if (localStudents.length > 0) {
        try {
          await apiRequest('/api/teacher/students/sync', serverRes.token, {
            method: 'POST',
            body: JSON.stringify({ students: localStudents }),
          });
        } catch {
          // Ignore non-critical background sync errors
        }
      }
    }
    return serverRes;
  } catch (serverErr) {
    try {
      const localRes = await localLoginWithPassword(username, password);
      if (localRes.user.role === 'teacher') {
        const bundle = localExportWorkspaceBundle();
        if (bundle) {
          try {
            const synced = await apiRequest<AuthResponse>(
              '/api/auth/sync-local-bundle',
              null,
              {
                method: 'POST',
                body: JSON.stringify(bundle),
              }
            );
            return synced;
          } catch {
            // Server already has an admin or is unreachable — keep working with local session
          }
        }
      }
      return localRes;
    } catch (localErr) {
      if (serverErr instanceof BackendUnreachableError) {
        throw localErr;
      }
      throw serverErr;
    }
  }
}

export async function fetchTeacherSetupStatus(): Promise<TeacherSetupStatus> {
  const localStatus = localGetTeacherSetupStatus();
  try {
    const serverStatus = await apiRequest<TeacherSetupStatus>(
      '/api/auth/teacher-setup-status',
      null
    );
    return {
      ...serverStatus,
      hasLocalAdmin: localStatus.hasMainAdmin,
    };
  } catch (err) {
    if (err instanceof BackendUnreachableError) {
      return {
        ...localStatus,
        hasLocalAdmin: localStatus.hasMainAdmin,
      };
    }
    throw err;
  }
}

export async function registerMainTeacherAccount(payload: {
  fullName: string;
  username: string;
  password: string;
}): Promise<AuthResponse> {
  return withFallback(
    null,
    async () => {
      const res = await apiRequest<AuthResponse>('/api/auth/register-teacher', null, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      await localMirrorUserCredentials(res.user, payload.password);
      return res;
    },
    () => localRegisterMainTeacherAccount(payload)
  );
}

export async function updateMainTeacherAccount(
  token: string,
  payload: {
    fullName: string;
    currentPassword?: string;
    newPassword?: string;
  }
): Promise<PublicUser> {
  return withFallback(
    token,
    async () => {
      const data = await apiRequest<{ user: PublicUser }>(
        '/api/teacher/account',
        token,
        {
          method: 'PUT',
          body: JSON.stringify(payload),
        }
      );
      await localMirrorUserCredentials(data.user, payload.newPassword);
      return data.user;
    },
    () => localUpdateMainTeacherAccount(token, payload)
  );
}


export async function fetchLessons(token: string): Promise<Lesson[]> {
  return withFallback(
    token,
    async () => {
      const data = await apiRequest<{ lessons: Lesson[] }>('/api/lessons', token);
      return data.lessons;
    },
    () => localFetchLessons(token)
  );
}

export async function createLesson(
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
): Promise<Lesson> {
  return withFallback(
    token,
    async () => {
      const data = await apiRequest<{ lesson: Lesson }>('/api/lessons', token, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return data.lesson;
    },
    () => localCreateLesson(token, payload)
  );
}

export async function updateLesson(
  token: string,
  id: string,
  payload: Partial<Lesson>
): Promise<Lesson> {
  return withFallback(
    token,
    async () => {
      const data = await apiRequest<{ lesson: Lesson }>(
        `/api/lessons/${id}`,
        token,
        {
          method: 'PUT',
          body: JSON.stringify(payload),
        }
      );
      return data.lesson;
    },
    () => localUpdateLesson(token, id, payload)
  );
}

export async function deleteLesson(token: string, id: string): Promise<void> {
  await withFallback<void>(
    token,
    async () => {
      await apiRequest<{ ok: boolean }>(`/api/lessons/${id}`, token, {
        method: 'DELETE',
      });
    },
    () => localDeleteLesson(token, id)
  );
}

export async function fetchPdfs(token: string): Promise<PdfDocument[]> {
  return withFallback(
    token,
    async () => {
      const data = await apiRequest<{ pdfs: PdfDocument[] }>('/api/pdfs', token);
      return data.pdfs;
    },
    () => localFetchPdfs(token)
  );
}

export async function uploadPdf(
  token: string,
  payload: {
    title: string;
    fileName: string;
    grade: Grade;
    topic: TopicId | 'all';
    level: CompetencyLevel | 0;
    base64Data: string;
  }
): Promise<PdfDocument> {
  return withFallback(
    token,
    async () => {
      const data = await apiRequest<{ pdf: PdfDocument }>('/api/pdfs', token, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return data.pdf;
    },
    () => localUploadPdf(token, payload)
  );
}

export async function deletePdf(token: string, id: string): Promise<void> {
  await withFallback<void>(
    token,
    async () => {
      await apiRequest<{ ok: boolean }>(`/api/pdfs/${id}`, token, {
        method: 'DELETE',
      });
    },
    () => localDeletePdf(token, id)
  );
}

export async function fetchPdfBlobUrl(
  token: string,
  pdfId: string
): Promise<string> {
  if (isLocalToken(token)) {
    return localFetchPdfBlobUrl(token, pdfId);
  }
  try {
    const res = await fetch(`/api/pdfs/${pdfId}/file`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    const contentType = res.headers.get('content-type') ?? '';
    if (!res.ok) {
      if (!contentType.includes('application/json')) {
        return localFetchPdfBlobUrl(token, pdfId);
      }
      throw new Error('Không thể tải tệp PDF từ máy chủ.');
    }
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  } catch {
    return localFetchPdfBlobUrl(token, pdfId);
  }
}

export async function generateAiDraftFromPdf(
  token: string,
  payload: {
    pdfId: string;
    grade: Grade;
    topic: TopicId;
    level: CompetencyLevel;
    questionCount: number;
    pageNote?: string;
  }
): Promise<{
  titleVi: string;
  titleEn: string;
  descriptionVi: string;
  descriptionEn: string;
  questions: Question[];
}> {
  return withFallback(
    token,
    async () => {
      const data = await apiRequest<{
        draft: {
          titleVi: string;
          titleEn: string;
          descriptionVi: string;
          descriptionEn: string;
          questions: Question[];
        };
      }>('/api/teacher/ai/generate-from-pdf', token, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return data.draft;
    },
    () => localGenerateAiDraftFromPdf(token, payload)
  );
}

export async function fetchTopicWorksheet(
  token: string,
  payload: {
    grade: Grade;
    topic: TopicId;
    useAi?: boolean;
    count?: number;
  }
): Promise<TopicWorksheet> {
  return withFallback(
    token,
    async () => {
      const data = await apiRequest<{ worksheet: TopicWorksheet }>(
        '/api/materials/topic-worksheet',
        token,
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      );
      return data.worksheet;
    },
    () => localFetchTopicWorksheet(token, payload)
  );
}

export async function fetchStudents(token: string): Promise<StudentWithStats[]> {
  return withFallback(
    token,
    async () => {
      const localStudents = localExportStudentsForSync();
      if (localStudents.length > 0) {
        try {
          const synced = await apiRequest<{
            syncedCount: number;
            students: StudentWithStats[];
          }>('/api/teacher/students/sync', token, {
            method: 'POST',
            body: JSON.stringify({ students: localStudents }),
          });
          await localMirrorBulkCredentials(synced.students);
          return synced.students;
        } catch {
          // Fall back to standard fetch below
        }
      }
      const data = await apiRequest<{ students: StudentWithStats[] }>(
        '/api/teacher/students',
        token
      );
      await localMirrorBulkCredentials(data.students);
      return data.students;
    },
    () => localFetchStudents(token)
  );
}

export async function createStudent(
  token: string,
  payload: {
    fullName: string;
    username: string;
    password: string;
    grade: Grade;
    className: string;
  }
): Promise<PublicUser> {
  return withFallback(
    token,
    async () => {
      const data = await apiRequest<{ student: PublicUser }>(
        '/api/teacher/students',
        token,
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      );
      await localMirrorUserCredentials(data.student, payload.password);
      return data.student;
    },
    () => localCreateStudent(token, payload)
  );
}

export async function updateStudent(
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
  return withFallback(
    token,
    async () => {
      const data = await apiRequest<{ student: PublicUser }>(
        `/api/teacher/students/${id}`,
        token,
        {
          method: 'PUT',
          body: JSON.stringify(payload),
        }
      );
      await localMirrorUserCredentials(data.student, payload.password);
      return data.student;
    },
    () => localUpdateStudent(token, id, payload)
  );
}

export async function bulkUpdateStudents(
  token: string,
  payload: {
    studentIds?: string[];
    applyToAll?: boolean;
    grade?: Grade | null;
    className?: string;
    password?: string;
  }
): Promise<{ updatedCount: number; students: StudentWithStats[] }> {
  return withFallback(
    token,
    async () => {
      const data = await apiRequest<{
        updatedCount: number;
        students: StudentWithStats[];
      }>('/api/teacher/students/bulk-update', token, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      await localMirrorBulkCredentials(
        payload.applyToAll
          ? data.students
          : data.students.filter((st) => payload.studentIds?.includes(st.id)),
        payload.password
      );
      return data;
    },
    () => localBulkUpdateStudents(token, payload)
  );
}

export async function importStudentsCsvRows(
  token: string,
  rows: Array<{
    username: string;
    fullName: string;
    grade: Grade;
    className: string;
    password?: string;
  }>
): Promise<{
  createdCount: number;
  updatedCount: number;
  students: StudentWithStats[];
}> {
  return withFallback(
    token,
    async () => {
      const data = await apiRequest<{
        createdCount: number;
        updatedCount: number;
        students: StudentWithStats[];
      }>('/api/teacher/students/import', token, {
        method: 'POST',
        body: JSON.stringify({ rows }),
      });
      for (const row of rows) {
        const matched = data.students.find(
          (st) => st.username.toLowerCase() === row.username.trim().toLowerCase()
        );
        if (matched) {
          await localMirrorUserCredentials(matched, row.password || '123456');
        }
      }
      return data;
    },
    () => localImportStudents(token, rows)
  );
}

export async function deleteStudent(token: string, id: string): Promise<void> {
  await withFallback<void>(
    token,
    async () => {
      await apiRequest<{ ok: boolean }>(`/api/teacher/students/${id}`, token, {
        method: 'DELETE',
      });
      localRemoveStudentById(id);
    },
    () => localDeleteStudent(token, id)
  );
}

export async function downloadStudentsCsv(token: string): Promise<void> {
  if (isLocalToken(token)) {
    localDownloadStudentsCsv(token);
    return;
  }
  try {
    const res = await fetch('/api/teacher/students/export', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    const ct = res.headers.get('content-type') ?? '';
    if (!res.ok || ct.includes('text/html')) {
      localDownloadStudentsCsv(token);
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'danh_sach_hoc_sinh.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  } catch {
    localDownloadStudentsCsv(token);
  }
}

export async function fetchSubmissions(
  token: string
): Promise<EnrichedSubmission[]> {
  return withFallback(
    token,
    async () => {
      const data = await apiRequest<{ submissions: EnrichedSubmission[] }>(
        '/api/submissions',
        token
      );
      return data.submissions;
    },
    () => localFetchSubmissions(token)
  );
}

export async function submitPracticeAttempt(
  token: string,
  payload: {
    lessonId: string;
    languageUsed: LanguageMode;
    durationSeconds: number;
    answers: Array<{
      questionId: string;
      selectedOption?: 'A' | 'B' | 'C' | 'D';
      shortAnswer?: string;
      essayWork?: string;
      sketchDataUrl?: string;
    }>;
  }
): Promise<{
  submission: EnrichedSubmission;
  user: PublicUser;
  recommendation: AdaptiveRecommendation | null;
}> {
  return withFallback(
    token,
    () =>
      apiRequest('/api/submissions', token, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    () => localSubmitPracticeAttempt(token, payload)
  );
}

export async function reviewSubmissionAnswer(
  token: string,
  submissionId: string,
  payload: {
    questionId: string;
    teacherComment: string;
    isCorrect?: boolean;
  }
): Promise<EnrichedSubmission> {
  return withFallback(
    token,
    async () => {
      const data = await apiRequest<{ submission: EnrichedSubmission }>(
        `/api/teacher/submissions/${submissionId}/review`,
        token,
        {
          method: 'PATCH',
          body: JSON.stringify(payload),
        }
      );
      return data.submission;
    },
    () => localReviewSubmissionAnswer(token, submissionId, payload)
  );
}
