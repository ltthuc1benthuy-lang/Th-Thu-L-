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
  createdAt: string;
}

export interface DatabaseState {
  users: ServerUserRecord[];
  pdfs: PdfDocument[];
  lessons: Lesson[];
  deletedSeedStudentIds?: string[];
  submissions: AttemptSubmission[];
}

export { buildSeedStudents } from '../src/data/seedStudents.ts';

export function buildBundledPdfs(): PdfDocument[] {
  const candidates: {
    id: string;
    grade: Grade;
    title: string;
    fileName: string;
    storageFileName: string;
  }[] = [
    {
      id: 'pdf-math-g1',
      grade: 1,
      title: 'Bộ đề ôn luyện Toán tư duy Khối 1 (Bản gốc PDF)',
      fileName: 'Toan Tu Duy Khoi 1.pdf',
      storageFileName: 'TIMO_Kh_i_1__61ab4873.pdf',
    },
    {
      id: 'pdf-math-g2',
      grade: 2,
      title: 'Bộ đề ôn luyện Toán tư duy Khối 2 (Bản gốc PDF)',
      fileName: 'Toan Tu Duy Khoi 2.pdf',
      storageFileName: 'TIMO_Kh_i_2_bf128744.pdf',
    },
    {
      id: 'pdf-math-g3',
      grade: 3,
      title: 'Bộ đề ôn luyện Toán tư duy Khối 3 (Bản gốc PDF)',
      fileName: 'Toan Tu Duy Khoi 3.pdf',
      storageFileName: 'TIMO_Kh_i_3_bfaf6ac5.pdf',
    },
    {
      id: 'pdf-math-g4',
      grade: 4,
      title: 'Bộ đề ôn luyện Toán tư duy Khối 4 (Bản gốc PDF)',
      fileName: 'Toan Tu Duy Khoi 4.pdf',
      storageFileName: 'TIMO_Kh_i_4_9ac77626.pdf',
    },
    {
      id: 'pdf-math-g5',
      grade: 5,
      title: 'Bộ đề ôn luyện Toán tư duy Khối 5 (Bản gốc PDF)',
      fileName: 'Toan Tu Duy Khoi 5.pdf',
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
      uploadedBy: 'system',
      createdAt: now,
    };
  });
}

export { buildSeedLessons } from "../src/data/seedLessons.ts";
