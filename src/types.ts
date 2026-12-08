export type UserRole = 'teacher' | 'student';

export type Grade = 0 | 1 | 2 | 3 | 4 | 5;

export type CompetencyLevel = 1 | 2 | 3 | 4;

export type TopicId =
  | 'calculations'
  | 'logic'
  | 'arithmetic'
  | 'number_theory'
  | 'geometry'
  | 'combinatorics';

export type LanguageMode = 'vi' | 'en' | 'bilingual';

export type QuestionType = 'mcq' | 'essay';

export type OptionId = 'A' | 'B' | 'C' | 'D';

export interface QuestionOption {
  id: OptionId;
  textVi: string;
  textEn: string;
  imageUrl?: string;
}

export interface Question {
  id: string;
  type: QuestionType;
  promptVi: string;
  promptEn: string;
  svgDiagram?: string;
  imageUrl?: string;
  options?: QuestionOption[];
  correctOption?: OptionId;
  acceptableAnswers?: string[];
  explanationVi: string;
  explanationEn: string;
  points: number;
}

export interface Lesson {
  id: string;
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
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface PdfDocument {
  id: string;
  title: string;
  fileName: string;
  grade: Grade;
  topic: TopicId | 'all';
  level: CompetencyLevel | 0;
  fileType: 'bundled' | 'uploaded';
  storageFileName: string;
  fileSizeBytes: number;
  uploadedBy: string;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  username: string;
  fullName: string;
  role: UserRole;
  grade?: Grade;
  className?: string;
  stars: number;
  badges: string[];
  createdAt: string;
}

export interface AttemptAnswer {
  questionId: string;
  questionType: QuestionType;
  selectedOption?: OptionId;
  shortAnswer?: string;
  essayWork?: string;
  sketchDataUrl?: string;
  isCorrect: boolean;
  teacherComment?: string;
  teacherReviewedAt?: string;
}

export interface AttemptSubmission {
  id: string;
  studentId: string;
  studentName: string;
  studentUsername: string;
  grade: Grade;
  className: string;
  lessonId: string;
  lessonTitleVi: string;
  lessonTitleEn: string;
  topic: TopicId;
  level: CompetencyLevel;
  languageUsed: LanguageMode;
  durationSeconds: number;
  submittedAt: string;
  score: number;
  correctCount: number;
  totalCount: number;
  starsFromQuestions?: number;
  bonusPerfectStars?: number;
  starsEarned: number;
  answers: AttemptAnswer[];
}

export interface AdaptiveRecommendation {
  recommendedLevel: CompetencyLevel;
  reasonVi: string;
  recentAverageScore: number | null;
  recentAttemptsCount: number;
}
