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

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || 'Đã xảy ra lỗi khi kết nối máy chủ.');
  }
  return data as T;
}

export async function loginWithPassword(
  username: string,
  password: string
): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/login', null, {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export interface TeacherSetupStatus {
  canSetupMainAdmin: boolean;
  hasMainAdmin: boolean;
}

export async function fetchTeacherSetupStatus(): Promise<TeacherSetupStatus> {
  return apiRequest<TeacherSetupStatus>('/api/auth/teacher-setup-status', null);
}

export async function registerMainTeacherAccount(payload: {
  fullName: string;
  username: string;
  password: string;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/register-teacher', null, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateMainTeacherAccount(
  token: string,
  payload: {
    fullName: string;
    currentPassword?: string;
    newPassword?: string;
  }
): Promise<PublicUser> {
  const data = await apiRequest<{ user: PublicUser }>(
    '/api/teacher/account',
    token,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
  return data.user;
}

export async function loginDemoAccount(
  role: 'teacher' | 'student',
  grade?: Grade
): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/demo', null, {
    method: 'POST',
    body: JSON.stringify({ role, grade }),
  });
}

export async function fetchLessons(token: string): Promise<Lesson[]> {
  const data = await apiRequest<{ lessons: Lesson[] }>('/api/lessons', token);
  return data.lessons;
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
    level: CompetencyLevel;
    defaultLanguage: LanguageMode;
    sourcePdfId?: string;
    published: boolean;
    questions: Question[];
  }
): Promise<Lesson> {
  const data = await apiRequest<{ lesson: Lesson }>('/api/lessons', token, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.lesson;
}

export async function updateLesson(
  token: string,
  id: string,
  payload: Partial<Lesson>
): Promise<Lesson> {
  const data = await apiRequest<{ lesson: Lesson }>(`/api/lessons/${id}`, token, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return data.lesson;
}

export async function deleteLesson(token: string, id: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(`/api/lessons/${id}`, token, {
    method: 'DELETE',
  });
}

export async function fetchPdfs(token: string): Promise<PdfDocument[]> {
  const data = await apiRequest<{ pdfs: PdfDocument[] }>('/api/pdfs', token);
  return data.pdfs;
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
  const data = await apiRequest<{ pdf: PdfDocument }>('/api/pdfs', token, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.pdf;
}

export async function deletePdf(token: string, id: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(`/api/pdfs/${id}`, token, {
    method: 'DELETE',
  });
}

export async function fetchPdfBlobUrl(token: string, pdfId: string): Promise<string> {
  const res = await fetch(`/api/pdfs/${pdfId}/file`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    throw new Error('Không thể tải tệp PDF từ máy chủ.');
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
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

export async function fetchTopicWorksheet(
  token: string,
  payload: {
    grade: Grade;
    topic: TopicId;
    useAi?: boolean;
    count?: number;
  }
): Promise<TopicWorksheet> {
  const data = await apiRequest<{ worksheet: TopicWorksheet }>(
    '/api/materials/topic-worksheet',
    token,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return data.worksheet;
}

export async function fetchStudents(token: string): Promise<StudentWithStats[]> {
  const data = await apiRequest<{ students: StudentWithStats[] }>(
    '/api/teacher/students',
    token
  );
  return data.students;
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
  const data = await apiRequest<{ student: PublicUser }>(
    '/api/teacher/students',
    token,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return data.student;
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
  const data = await apiRequest<{ student: PublicUser }>(
    `/api/teacher/students/${id}`,
    token,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
  return data.student;
}

export async function deleteStudent(token: string, id: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(`/api/teacher/students/${id}`, token, {
    method: 'DELETE',
  });
}

export async function downloadStudentsCsv(token: string): Promise<void> {
  const res = await fetch('/api/teacher/students/export', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    throw new Error('Không thể xuất danh sách học sinh.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'danh_sach_hoc_sinh_timo.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function fetchSubmissions(token: string): Promise<EnrichedSubmission[]> {
  const data = await apiRequest<{ submissions: EnrichedSubmission[] }>(
    '/api/submissions',
    token
  );
  return data.submissions;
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
  return apiRequest('/api/submissions', token, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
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
  const data = await apiRequest<{ submission: EnrichedSubmission }>(
    `/api/teacher/submissions/${submissionId}/review`,
    token,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return data.submission;
}
