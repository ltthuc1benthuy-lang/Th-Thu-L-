import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import {
  GRADES,
  LEVEL_CONFIG,
  TOPIC_LIST,
  formatGradeFullLabel,
  formatGradeLabel,
  getTopicMeta,
} from '../constants.ts';
import type {
  CompetencyLevel,
  Grade,
  Lesson,
  PdfDocument,
  PublicUser,
  TopicId,
} from '../types.ts';
import {
  bulkUpdateStudents,
  createStudent,
  deleteLesson,
  deletePdf,
  deleteStudent,
  downloadStudentsCsv,
  fetchLessons,
  fetchPdfs,
  fetchStudents,
  fetchSubmissions,
  generateAiDraftFromPdf,
  importStudentsCsvRows,
  updateLesson,
  updateMainTeacherAccount,
  updateStudent,
  uploadPdf,
  type EnrichedSubmission,
  type StudentWithStats,
} from '../utils/api.ts';
import {
  getLeaderboardEntries,
  type LeaderboardEntry,
} from '../utils/communityStorage.ts';
import { LeaderboardPanel } from './LeaderboardPanel.tsx';
import { PdfViewerModal } from './PdfViewerModal.tsx';
import { QaForumPanel } from './QaForumPanel.tsx';
import { SubmissionReviewModal } from './SubmissionReviewModal.tsx';
import {
  TeacherLessonEditor,
  type LessonDraftInput,
} from './TeacherLessonEditor.tsx';
import { TopBar } from './TopBar.tsx';

interface TeacherDashboardProps {
  token: string;
  user: PublicUser;
  onLogout: () => void;
}

type TeacherTab =
  | 'overview'
  | 'students'
  | 'ai-pdf'
  | 'lessons'
  | 'leaderboard'
  | 'qa';

export function TeacherDashboard({
  token,
  user,
  onLogout,
}: TeacherDashboardProps) {
  const [activeTab, setActiveTab] = useState<TeacherTab>('overview');
  const [adminUser, setAdminUser] = useState<PublicUser>(user);
  const [leaderboardEntries, setLeaderboardEntries] = useState<
    LeaderboardEntry[]
  >(() => getLeaderboardEntries());
  const [students, setStudents] = useState<StudentWithStats[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [pdfs, setPdfs] = useState<PdfDocument[]>([]);
  const [submissions, setSubmissions] = useState<EnrichedSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Filters (-1 = All Grades including Mầm non 0 and Khối 1–5)
  const [gradeFilter, setGradeFilter] = useState<Grade | -1>(-1);
  const [classFilter, setClassFilter] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [lessonLevelFilter, setLessonLevelFilter] = useState<CompetencyLevel | 0>(0);
  const [lessonTopicFilter, setLessonTopicFilter] = useState<TopicId | 'all'>('all');

  // Modals / Editors
  const [viewingPdf, setViewingPdf] = useState<PdfDocument | null>(null);
  const [reviewingSubmission, setReviewingSubmission] =
    useState<EnrichedSubmission | null>(null);
  const [editingDraft, setEditingDraft] = useState<LessonDraftInput | null>(null);

  // Student CRUD Modal
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentWithStats | null>(
    null
  );
  const [stFullName, setStFullName] = useState('');
  const [stUsername, setStUsername] = useState('');
  const [stGrade, setStGrade] = useState<Grade>(1);
  const [stClassName, setStClassName] = useState('1A');
  const [stPassword, setStPassword] = useState('');
  const [savingStudent, setSavingStudent] = useState(false);

  // Bulk Update & CSV Import State
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkScope, setBulkScope] = useState<'all' | 'filtered' | 'selected'>('all');
  const [bulkGrade, setBulkGrade] = useState<string>('');
  const [bulkClassName, setBulkClassName] = useState('');
  const [bulkPassword, setBulkPassword] = useState('');
  const [savingBulk, setSavingBulk] = useState(false);
  const [importingCsv, setImportingCsv] = useState(false);

  // Single Main Admin Account Settings Modal
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminFullName, setAdminFullName] = useState(user.fullName);
  const [adminCurrentPwd, setAdminCurrentPwd] = useState('');
  const [adminNewPwd, setAdminNewPwd] = useState('');
  const [savingAdmin, setSavingAdmin] = useState(false);

  // PDF Upload Form
  const [pdfTitle, setPdfTitle] = useState('');
  const [pdfGrade, setPdfGrade] = useState<Grade>(1);
  const [pdfTopic, setPdfTopic] = useState<TopicId | 'all'>('all');
  const [pdfLevel, setPdfLevel] = useState<CompetencyLevel | 0>(0);
  const [pdfFileName, setPdfFileName] = useState('');
  const [pdfBase64, setPdfBase64] = useState('');
  const [uploadingPdf, setUploadingPdf] = useState(false);

  // AI Generator State
  const [aiPdfId, setAiPdfId] = useState('');
  const [aiGrade, setAiGrade] = useState<Grade>(1);
  const [aiTopic, setAiTopic] = useState<TopicId>('logic');
  const [aiLevel, setAiLevel] = useState<CompetencyLevel>(1);
  const [aiCount, setAiCount] = useState(10);
  const [aiPageNote, setAiPageNote] = useState('');
  const [generatingAi, setGeneratingAi] = useState(false);

  const loadAllData = async (silent = false) => {
    if (!silent) {
      setLoading(true);
      setErrorMsg(null);
    }
    try {
      const [stList, lsnList, pdfList, subList] = await Promise.all([
        fetchStudents(token),
        fetchLessons(token),
        fetchPdfs(token),
        fetchSubmissions(token),
      ]);
      setStudents(stList);
      setLessons(lsnList);
      setPdfs(pdfList);
      setSubmissions(subList);
      if (pdfList.length > 0 && !aiPdfId) {
        setAiPdfId(pdfList[0].id);
      }
    } catch (err: unknown) {
      if (!silent) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Không thể tải dữ liệu quản trị.'
        );
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadAllData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const openCreateStudent = () => {
    const defaultGrade: Grade = gradeFilter === -1 ? 1 : gradeFilter;
    setEditingStudent(null);
    setStFullName('');
    setStUsername('');
    setStGrade(defaultGrade);
    setStClassName(defaultGrade === 0 ? 'Mầm 1' : `${defaultGrade}A`);
    setStPassword('');
    setStudentModalOpen(true);
  };

  const openEditStudent = (st: StudentWithStats) => {
    setEditingStudent(st);
    setStFullName(st.fullName);
    setStUsername(st.username);
    setStGrade(st.grade ?? 1);
    setStClassName(st.className ?? '');
    setStPassword('');
    setStudentModalOpen(true);
  };

  const handleSaveStudent = async (e: FormEvent) => {
    e.preventDefault();
    setSavingStudent(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      let saved: PublicUser;
      if (editingStudent) {
        saved = await updateStudent(token, editingStudent.id, {
          fullName: stFullName,
          username: stUsername,
          grade: stGrade,
          className: stClassName,
          password: stPassword || undefined,
        });
        setStudents((prev) =>
          prev.map((item) => (item.id === saved.id ? { ...item, ...saved } : item))
        );
        setSuccessMsg(`Đã cập nhật tài khoản học sinh "${saved.fullName}" (${saved.username}).`);
      } else {
        saved = await createStudent(token, {
          fullName: stFullName,
          username: stUsername,
          password: stPassword,
          grade: stGrade,
          className: stClassName,
        });
        setStudents((prev) => [
          {
            ...saved,
            completedCount: 0,
            averageScore: null,
            lastActiveAt: null,
          },
          ...prev.filter((item) => item.id !== saved.id),
        ]);
        if (activeTab === 'overview') {
          setActiveTab('students');
        }
        setSuccessMsg(`Đã tạo tài khoản học sinh "${saved.fullName}" (Mã đăng nhập: ${saved.username}).`);
      }

      if (gradeFilter !== -1 && saved.grade !== gradeFilter) {
        setGradeFilter(-1);
      }
      if (classFilter && saved.className?.toLowerCase() !== classFilter.toLowerCase()) {
        setClassFilter('');
      }
      if (studentSearch.trim()) {
        const q = studentSearch.trim().toLowerCase();
        if (
          !saved.fullName.toLowerCase().includes(q) &&
          !saved.username.toLowerCase().includes(q) &&
          !(saved.className ?? '').toLowerCase().includes(q)
        ) {
          setStudentSearch('');
        }
      }

      setStudentModalOpen(false);
      void loadAllData(true);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Không thể lưu tài khoản học sinh.'
      );
    } finally {
      setSavingStudent(false);
    }
  };

  const handleDeleteStudent = async (st: StudentWithStats) => {
    setErrorMsg(null);
    try {
      await deleteStudent(token, st.id);
      setStudents((prev) => prev.filter((item) => item.id !== st.id));
      setSelectedStudentIds((prev) => prev.filter((id) => id !== st.id));
      setSubmissions((prev) => prev.filter((item) => item.studentId !== st.id));
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể xóa học sinh.');
    }
  };

  const openBulkUpdateModal = () => {
    if (selectedStudentIds.length > 0) {
      setBulkScope('selected');
    } else if (gradeFilter !== -1 || classFilter || studentSearch.trim()) {
      setBulkScope('filtered');
    } else {
      setBulkScope('all');
    }
    setBulkGrade('');
    setBulkClassName('');
    setBulkPassword('');
    setBulkModalOpen(true);
  };

  const handleBulkUpdateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSavingBulk(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const targetIds =
        bulkScope === 'selected'
          ? selectedStudentIds
          : bulkScope === 'filtered'
            ? filteredStudents.map((st) => st.id)
            : undefined;
      const res = await bulkUpdateStudents(token, {
        studentIds: targetIds,
        applyToAll: bulkScope === 'all',
        grade: bulkGrade === '' ? null : (Number(bulkGrade) as Grade),
        className: bulkClassName.trim() || undefined,
        password: bulkPassword.trim() || undefined,
      });
      setStudents(res.students);
      setBulkModalOpen(false);
      setSelectedStudentIds([]);
      setSuccessMsg(`Đã cập nhật thành công ${res.updatedCount} tài khoản học sinh.`);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Không thể cập nhật hàng loạt tài khoản học sinh.'
      );
    } finally {
      setSavingBulk(false);
    }
  };

  const handleCsvStudentUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImportingCsv(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const text = (await file.text()).replace(/^\uFEFF/, '');
      const lines = text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
      if (lines.length === 0) {
        throw new Error('Tệp CSV không có dữ liệu.');
      }

      const parseCsvLine = (line: string): string[] => {
        const delimiter =
          line.includes(';') && !line.includes(',') ? ';' : ',';
        const cells: string[] = [];
        let current = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i += 1) {
          const ch = line[i];
          if (ch === '"') {
            if (inQuotes && line[i + 1] === '"') {
              current += '"';
              i += 1;
            } else {
              inQuotes = !inQuotes;
            }
          } else if (ch === delimiter && !inQuotes) {
            cells.push(current.trim());
            current = '';
          } else {
            current += ch;
          }
        }
        cells.push(current.trim());
        return cells.map((c) => c.replace(/^'/, ''));
      };

      const parseGradeCell = (raw: string): Grade => {
        const lower = raw.trim().toLowerCase();
        if (lower.includes('mầm') || lower === '0') return 0;
        const match = lower.match(/[0-5]/);
        if (match) return Number(match[0]) as Grade;
        return 1;
      };

      const rows: Array<{
        username: string;
        fullName: string;
        grade: Grade;
        className: string;
        password?: string;
      }> = [];

      lines.forEach((line, idx) => {
        const cols = parseCsvLine(line);
        if (cols.length < 4) return;
        const firstLower = cols[0].toLowerCase();
        if (
          idx === 0 &&
          (firstLower.includes('mã') ||
            firstLower.includes('tên đăng nhập') ||
            firstLower === 'username')
        ) {
          return;
        }
        const username = cols[0]?.trim();
        const fullName = cols[1]?.trim();
        const grade = parseGradeCell(cols[2] ?? '1');
        const className = cols[3]?.trim() || (grade === 0 ? 'Mầm 1' : `${grade}A`);
        const password = cols[4]?.trim() || undefined;
        if (username && fullName) {
          rows.push({ username, fullName, grade, className, password });
        }
      });

      if (rows.length === 0) {
        throw new Error(
          'Không đọc được dòng học sinh hợp lệ. Định dạng cột: Mã HS, Họ tên, Khối, Lớp, Mật khẩu (tùy chọn).'
        );
      }

      const res = await importStudentsCsvRows(token, rows);
      setStudents(res.students);
      setSuccessMsg(
        `Đã đồng bộ danh sách CSV: tạo mới ${res.createdCount}, cập nhật ${res.updatedCount} tài khoản học sinh.`
      );
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Không thể nhập danh sách CSV.'
      );
    } finally {
      setImportingCsv(false);
    }
  };

  const handleUpdateMainAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setSavingAdmin(true);
    setErrorMsg(null);
    try {
      const updated = await updateMainTeacherAccount(token, {
        fullName: adminFullName,
        currentPassword: adminCurrentPwd || undefined,
        newPassword: adminNewPwd || undefined,
      });
      setAdminUser(updated);
      setAdminModalOpen(false);
      setAdminCurrentPwd('');
      setAdminNewPwd('');
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Không thể cập nhật tài khoản quản trị.'
      );
    } finally {
      setSavingAdmin(false);
    }
  };

  const handlePdfFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setErrorMsg('Vui lòng chọn tệp có định dạng PDF.');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setErrorMsg('Tệp PDF tối đa 20 MB.');
      return;
    }
    setPdfFileName(file.name);
    if (!pdfTitle) {
      setPdfTitle(file.name.replace(/\.pdf$/i, ''));
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPdfBase64(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadPdf = async (e: FormEvent) => {
    e.preventDefault();
    if (!pdfBase64 || !pdfTitle.trim()) {
      setErrorMsg('Vui lòng nhập tiêu đề và chọn tệp PDF.');
      return;
    }
    setUploadingPdf(true);
    setErrorMsg(null);
    try {
      const created = await uploadPdf(token, {
        title: pdfTitle.trim(),
        fileName: pdfFileName || 'tai_lieu.pdf',
        grade: pdfGrade,
        topic: pdfTopic,
        level: pdfLevel,
        base64Data: pdfBase64,
      });
      setPdfs((prev) => [created, ...prev]);
      setAiPdfId(created.id);
      setPdfTitle('');
      setPdfFileName('');
      setPdfBase64('');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tải lên PDF.');
    } finally {
      setUploadingPdf(false);
    }
  };

  const handleGenerateAi = async (e: FormEvent) => {
    e.preventDefault();
    if (!aiPdfId) {
      setErrorMsg('Vui lòng chọn một tài liệu PDF nguồn.');
      return;
    }
    setGeneratingAi(true);
    setErrorMsg(null);
    try {
      const draft = await generateAiDraftFromPdf(token, {
        pdfId: aiPdfId,
        grade: aiGrade,
        topic: aiTopic,
        level: aiLevel,
        questionCount: aiCount,
        pageNote: aiPageNote,
      });
      setEditingDraft({
        titleVi: draft.titleVi,
        titleEn: draft.titleEn,
        descriptionVi: draft.descriptionVi,
        descriptionEn: draft.descriptionEn,
        grade: aiGrade,
        topic: aiTopic,
        level: aiLevel,
        defaultLanguage: 'bilingual',
        sourcePdfId: aiPdfId,
        published: true,
        questions: draft.questions,
      });
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Không thể sinh bộ câu hỏi bằng AI.'
      );
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleOpenManualLesson = () => {
    setEditingDraft({
      titleVi: '',
      titleEn: '',
      descriptionVi: '',
      descriptionEn: '',
      grade: gradeFilter === -1 ? 1 : gradeFilter,
      topic: lessonTopicFilter === 'all' ? 'logic' : lessonTopicFilter,
      level: lessonLevelFilter || 1,
      defaultLanguage: 'bilingual',
      published: true,
      questions: [
        {
          id: `q-${Date.now()}-1`,
          type: 'mcq',
          promptVi: '',
          promptEn: '',
          options: [
            { id: 'A', textVi: '', textEn: '' },
            { id: 'B', textVi: '', textEn: '' },
            { id: 'C', textVi: '', textEn: '' },
            { id: 'D', textVi: '', textEn: '' },
          ],
          correctOption: 'A',
          explanationVi: '',
          explanationEn: '',
          points: 10,
        },
      ],
    });
  };

  const filteredStudents = students.filter((st) => {
    if (gradeFilter !== -1 && st.grade !== gradeFilter) return false;
    if (classFilter && st.className?.toLowerCase() !== classFilter.toLowerCase()) {
      return false;
    }
    if (studentSearch.trim()) {
      const q = studentSearch.trim().toLowerCase();
      if (
        !st.fullName.toLowerCase().includes(q) &&
        !st.username.toLowerCase().includes(q) &&
        !(st.className ?? '').toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  const filteredSubmissions = submissions.filter((sub) => {
    if (gradeFilter !== -1 && sub.grade !== gradeFilter) return false;
    if (classFilter && sub.className?.toLowerCase() !== classFilter.toLowerCase()) {
      return false;
    }
    return true;
  });

  const filteredLessons = lessons.filter((l) => {
    if (lessonLevelFilter && l.level !== lessonLevelFilter) return false;
    if (gradeFilter !== -1 && l.grade !== gradeFilter) return false;
    if (lessonTopicFilter !== 'all' && l.topic !== lessonTopicFilter) return false;
    return true;
  });

  const uniqueClasses = Array.from(
    new Set(students.map((s) => s.className).filter(Boolean) as string[])
  ).sort();

  const avgAllScore =
    filteredSubmissions.length > 0
      ? Math.round(
          filteredSubmissions.reduce((s, item) => s + item.score, 0) /
            filteredSubmissions.length
        )
      : 0;

  const essaySubmissionsCount = filteredSubmissions.filter((s) =>
    s.answers.some((a) => a.questionType === 'essay')
  ).length;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <TopBar
        navItems={[
          { id: 'overview', label: 'Tổng quan' },
          { id: 'students', label: 'Học sinh & Lớp' },
          { id: 'ai-pdf', label: 'PDF & AI Tạo Đề' },
          { id: 'lessons', label: 'Ngân hàng Bài học' },
          { id: 'leaderboard', label: '🏆 Bảng xếp hạng' },
          { id: 'qa', label: '💬 Góc Hỏi - Đáp' },
        ]}
        activeNavId={activeTab}
        onSelectNav={(id) => {
          setEditingDraft(null);
          if (id === 'leaderboard') {
            setLeaderboardEntries(getLeaderboardEntries());
          }
          setActiveTab(id as TeacherTab);
        }}
        onAction={onLogout}
        actionLabel="Đăng xuất"
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-8 space-y-8">
        {/* Page Header + Global Grade/Class Filter */}
        {!editingDraft && (
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
            <div>
              <p className="text-xs font-semibold text-sky-700">
                Tài khoản Quản trị chính · {adminUser.fullName}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
                {activeTab === 'overview' && 'Theo dõi tiến độ & Chấm bài'}
                {activeTab === 'students' && 'Quản lý tài khoản Học sinh & Lớp'}
                {activeTab === 'ai-pdf' && 'Thư viện PDF & AI Tạo đề tương tự'}
                {activeTab === 'lessons' && 'Ngân hàng Bài học & 4 Cấp độ'}
                {activeTab === 'leaderboard' && 'Bảng xếp hạng Học sinh'}
                {activeTab === 'qa' && 'Góc Hỏi - Đáp & Giải đáp thắc mắc'}
              </h1>
            </div>

            {activeTab !== 'leaderboard' && activeTab !== 'qa' && (
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  aria-label="Lọc theo Khối lớp"
                  value={gradeFilter}
                  onChange={(e) => setGradeFilter(Number(e.target.value) as Grade | -1)}
                  className="px-3 py-2 text-sm font-medium border border-slate-200 rounded-xl bg-white text-slate-800"
                >
                  <option value={-1}>Tất cả Khối (Mầm non – Khối 5)</option>
                  {GRADES.map((g) => (
                    <option key={g} value={g}>
                      {formatGradeFullLabel(g)}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Lọc theo Lớp"
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                  className="px-3 py-2 text-sm font-medium border border-slate-200 rounded-xl bg-white text-slate-800"
                >
                  <option value="">Tất cả Lớp</option>
                  {uniqueClasses.map((cls) => (
                    <option key={cls} value={cls}>
                      Lớp {cls}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        {errorMsg && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-center justify-between gap-4">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="text-red-500 hover:text-red-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {successMsg && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center justify-between gap-4">
            <span className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </span>
            <button
              type="button"
              onClick={() => setSuccessMsg(null)}
              className="text-emerald-600 hover:text-emerald-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2 className="w-7 h-7 animate-spin text-sky-600" />
            <p className="text-sm">Đang tải dữ liệu lớp học...</p>
          </div>
        ) : editingDraft ? (
          <TeacherLessonEditor
            token={token}
            initialDraft={editingDraft}
            onCancel={() => setEditingDraft(null)}
            onSaved={(saved) => {
              setLessons((prev) => {
                const exists = prev.some((l) => l.id === saved.id);
                return exists
                  ? prev.map((l) => (l.id === saved.id ? saved : l))
                  : [saved, ...prev];
              });
              setEditingDraft(null);
              setActiveTab('lessons');
            }}
          />
        ) : activeTab === 'overview' ? (
          <div className="space-y-8">
            {/* Admin Account Panel with Direct Create Student Action */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-sky-600" />
                  <span>Tài khoản Quản trị chính (Giáo viên)</span>
                </h2>
                <p className="text-xs text-slate-600">
                  Tên đăng nhập:{' '}
                  <span className="font-mono font-semibold text-slate-800">
                    {adminUser.username}
                  </span>{' '}
                  · {adminUser.fullName} · Quản trị chính thức
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={openCreateStudent}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-xl cursor-pointer whitespace-nowrap"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Tạo tài khoản học sinh</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminFullName(adminUser.fullName);
                    setAdminCurrentPwd('');
                    setAdminNewPwd('');
                    setAdminModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer whitespace-nowrap"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Đổi tên / Mật khẩu Quản trị</span>
                </button>
              </div>
            </div>

            {/* 4-column KPI strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <p className="text-xs font-medium text-slate-500">Số học sinh</p>
                <p className="font-display text-3xl font-bold text-slate-900 tabular-nums mt-2">
                  {filteredStudents.length}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <p className="text-xs font-medium text-slate-500">Bài đã nộp</p>
                <p className="font-display text-3xl font-bold text-sky-700 tabular-nums mt-2">
                  {filteredSubmissions.length}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <p className="text-xs font-medium text-slate-500">Điểm trung bình</p>
                <p className="font-display text-3xl font-bold text-emerald-700 tabular-nums mt-2">
                  {avgAllScore}%
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <p className="text-xs font-medium text-slate-500">Bài có Tự luận (Cấp 3)</p>
                <p className="font-display text-3xl font-bold text-amber-700 tabular-nums mt-2">
                  {essaySubmissionsCount}
                </p>
              </div>
            </div>

            {/* Submissions & Grading Table */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Bài làm gần đây của học sinh
                </h2>
                <span className="text-xs text-slate-500">
                  Nhấn &ldquo;Xem &amp; Nhận xét&rdquo; để kiểm tra bài làm và hình nháp
                </span>
              </div>

              {filteredSubmissions.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  Chưa có bài nộp nào trong bộ lọc hiện tại.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                        <th className="py-3 px-6">Học sinh</th>
                        <th className="py-3 px-4">Khối / Lớp</th>
                        <th className="py-3 px-4">Bài học &amp; Cấp độ</th>
                        <th className="py-3 px-4 text-right">Kết quả</th>
                        <th className="py-3 px-4 text-right">Thời gian</th>
                        <th className="py-3 px-6 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {filteredSubmissions.map((sub) => (
                        <tr key={sub.id} className="hover:bg-slate-50/60">
                          <td className="py-3.5 px-6 font-semibold text-slate-900">
                            {sub.studentName}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600 tabular-nums">
                            {formatGradeLabel(sub.grade)} · {sub.className || '—'}
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-medium text-slate-900">
                              {sub.lessonTitleVi}
                            </p>
                            <p className="text-xs text-slate-500">
                              {getTopicMeta(sub.topic).nameVi} · {LEVEL_CONFIG[sub.level].nameVi}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-right font-semibold tabular-nums text-slate-900">
                            {sub.score}% ({sub.correctCount}/{sub.totalCount})
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-600 tabular-nums">
                            {Math.floor(sub.durationSeconds / 60)}p{' '}
                            {sub.durationSeconds % 60}s
                          </td>
                          <td className="py-3.5 px-6 text-right">
                            <button
                              type="button"
                              onClick={() => setReviewingSubmission(sub)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg cursor-pointer whitespace-nowrap"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Xem &amp; Nhận xét</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : activeTab === 'students' ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="relative flex-1 min-w-[240px] max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Tìm theo họ tên, mã học sinh hoặc lớp..."
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {students.length > 0 && (
                  <button
                    type="button"
                    onClick={openBulkUpdateModal}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-sky-700 bg-sky-50 border border-sky-200 hover:bg-sky-100 rounded-xl cursor-pointer whitespace-nowrap"
                  >
                    <Pencil className="w-4 h-4" />
                    <span>
                      {selectedStudentIds.length > 0
                        ? `Cập nhật ${selectedStudentIds.length} đã chọn`
                        : 'Cập nhật hàng loạt'}
                    </span>
                  </button>
                )}
                <label className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl cursor-pointer whitespace-nowrap">
                  <Upload className="w-4 h-4" />
                  <span>{importingCsv ? 'Đang nhập...' : 'Nhập / Cập nhật CSV'}</span>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleCsvStudentUpload}
                    disabled={importingCsv}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => downloadStudentsCsv(token)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  <span>Xuất danh sách CSV</span>
                </button>
                <button
                  type="button"
                  onClick={openCreateStudent}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-xl cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>Thêm học sinh</span>
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              {filteredStudents.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <p className="text-sm font-medium text-slate-700">
                    {students.length === 0
                      ? 'Chưa có tài khoản học sinh nào trong hệ thống hiện tại.'
                      : 'Không tìm thấy học sinh phù hợp với bộ lọc.'}
                  </p>
                  <p className="text-xs text-slate-500">
                    Nhấn &ldquo;Thêm học sinh&rdquo; để tạo mới hoặc dùng &ldquo;Nhập / Cập nhật CSV&rdquo; để đồng bộ hàng loạt tài khoản.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                        <th className="py-3 pl-5 pr-2 w-10">
                          <input
                            type="checkbox"
                            aria-label="Chọn tất cả học sinh"
                            checked={
                              filteredStudents.length > 0 &&
                              filteredStudents.every((st) =>
                                selectedStudentIds.includes(st.id)
                              )
                            }
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedStudentIds(
                                  filteredStudents.map((st) => st.id)
                                );
                              } else {
                                setSelectedStudentIds([]);
                              }
                            }}
                            className="w-4 h-4 rounded border-slate-300 text-sky-600 cursor-pointer"
                          />
                        </th>
                        <th className="py-3 px-4">Mã HS / Đăng nhập</th>
                        <th className="py-3 px-4">Họ và tên</th>
                        <th className="py-3 px-4">Khối / Lớp</th>
                        <th className="py-3 px-4 text-right">Sao tích lũy</th>
                        <th className="py-3 px-4 text-right">Bài đã làm</th>
                        <th className="py-3 px-4 text-right">Điểm TB</th>
                        <th className="py-3 px-6 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {filteredStudents.map((st) => {
                        const isChecked = selectedStudentIds.includes(st.id);
                        return (
                          <tr
                            key={st.id}
                            className={`hover:bg-slate-50/60 ${
                              isChecked ? 'bg-sky-50/40' : ''
                            }`}
                          >
                            <td className="py-3.5 pl-5 pr-2">
                              <input
                                type="checkbox"
                                aria-label={`Chọn học sinh ${st.fullName}`}
                                checked={isChecked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedStudentIds((prev) =>
                                      prev.includes(st.id) ? prev : [...prev, st.id]
                                    );
                                  } else {
                                    setSelectedStudentIds((prev) =>
                                      prev.filter((id) => id !== st.id)
                                    );
                                  }
                                }}
                                className="w-4 h-4 rounded border-slate-300 text-sky-600 cursor-pointer"
                              />
                            </td>
                            <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-800">
                              {st.username}
                            </td>
                            <td className="py-3.5 px-4 font-semibold text-slate-900">
                              {st.fullName}
                            </td>
                            <td className="py-3.5 px-4 text-slate-600">
                              {formatGradeLabel(st.grade ?? 1)} · Lớp {st.className}
                            </td>
                            <td className="py-3.5 px-4 text-right font-semibold text-amber-700 tabular-nums">
                              {st.stars}
                            </td>
                            <td className="py-3.5 px-4 text-right tabular-nums text-slate-700">
                              {st.completedCount}
                            </td>
                            <td className="py-3.5 px-4 text-right tabular-nums font-semibold text-slate-900">
                              {st.averageScore !== null ? `${st.averageScore}%` : '—'}
                            </td>
                            <td className="py-3.5 px-6 text-right">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => openEditStudent(st)}
                                  className="p-1.5 text-slate-500 hover:text-sky-700 hover:bg-sky-50 rounded-lg cursor-pointer"
                                  title="Chỉnh sửa / Đổi mật khẩu"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteStudent(st)}
                                  className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                                  title="Xóa tài khoản"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Single Main Admin Account Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-sky-600" />
                  <span>Tài khoản Giáo viên quản trị chính (Duy nhất 1 tài khoản)</span>
                </h2>
                <p className="text-xs text-slate-600">
                  Tên đăng nhập: <span className="font-mono font-semibold text-slate-800">{adminUser.username}</span> ·{' '}
                  {adminUser.fullName} · Quản trị chính thức
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={openCreateStudent}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-xl cursor-pointer whitespace-nowrap"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Tạo tài khoản học sinh</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminFullName(adminUser.fullName);
                    setAdminCurrentPwd('');
                    setAdminNewPwd('');
                    setAdminModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer whitespace-nowrap"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Đổi tên / Mật khẩu Quản trị</span>
                </button>
              </div>
            </div>
          </div>
        ) : activeTab === 'ai-pdf' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: AI PDF Question Generator */}
            <form
              onSubmit={handleGenerateAi}
              className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-5"
            >
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-sky-600" />
                  <span>AI Tạo bộ câu hỏi từ PDF</span>
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  AI phân tích dạng toán từ file PDF gốc và sinh bộ câu hỏi tương tự mới kèm lời giải chi tiết, tuân thủ tỷ lệ Trắc nghiệm / Tự luận của từng cấp độ.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Chọn tài liệu PDF nguồn
                </label>
                <select
                  value={aiPdfId}
                  onChange={(e) => setAiPdfId(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-xl bg-white"
                  required
                >
                  {pdfs.map((p) => (
                    <option key={p.id} value={p.id}>
                      [{formatGradeLabel(p.grade)}] {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Khối lớp mục tiêu
                  </label>
                  <select
                    value={aiGrade}
                    onChange={(e) => setAiGrade(Number(e.target.value) as Grade)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
                  >
                    {GRADES.map((g) => (
                      <option key={g} value={g}>
                        {formatGradeFullLabel(g)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Số lượng câu hỏi
                  </label>
                  <select
                    value={aiCount}
                    onChange={(e) => setAiCount(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
                  >
                    <option value={4}>4 câu hỏi</option>
                    <option value={6}>6 câu hỏi</option>
                    <option value={8}>8 câu hỏi</option>
                    <option value={10}>10 câu hỏi</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Chủ đề Toán tư duy
                </label>
                <select
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value as TopicId)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
                >
                  {TOPIC_LIST.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nameVi} ({t.nameEn})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Cấp độ năng lực (tự động chia tỷ lệ TN/TL)
                </label>
                <select
                  value={aiLevel}
                  onChange={(e) =>
                    setAiLevel(Number(e.target.value) as CompetencyLevel)
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
                >
                  {([1, 2, 3, 4] as CompetencyLevel[]).map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {LEVEL_CONFIG[lvl].nameVi} · {LEVEL_CONFIG[lvl].formatLabelVi}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-slate-500 mt-1.5">
                  {LEVEL_CONFIG[aiLevel].formatRuleVi}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Trang hoặc dạng bài trọng tâm (tùy chọn)
                </label>
                <input
                  type="text"
                  value={aiPageNote}
                  onChange={(e) => setAiPageNote(e.target.value)}
                  placeholder="Ví dụ: Trang 2-5, bài toán đếm hình hoặc dãy số"
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>

              <button
                type="submit"
                disabled={generatingAi}
                className="w-full py-3 px-4 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {generatingAi ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>AI đang phân tích PDF &amp; tạo bộ đề...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Tạo bộ câu hỏi tương tự bằng AI</span>
                  </>
                )}
              </button>
            </form>

            {/* Right: Upload PDF + PDF Library */}
            <div className="lg:col-span-7 space-y-6">
              <form
                onSubmit={handleUploadPdf}
                className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
              >
                <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Upload className="w-5 h-5 text-slate-700" />
                  <span>Tải lên tài liệu PDF mới</span>
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Tên hiển thị tài liệu
                    </label>
                    <input
                      type="text"
                      value={pdfTitle}
                      onChange={(e) => setPdfTitle(e.target.value)}
                      placeholder="Ví dụ: Đề luyện Toán tư duy Khối 3 tuần 4"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Chọn tệp PDF
                    </label>
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      onChange={handlePdfFileChange}
                      className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-sky-50 file:text-sky-700 hover:file:bg-sky-100"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <select
                    value={pdfGrade}
                    onChange={(e) => setPdfGrade(Number(e.target.value) as Grade)}
                    className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
                  >
                    {GRADES.map((g) => (
                      <option key={g} value={g}>
                        {formatGradeFullLabel(g)}
                      </option>
                    ))}
                  </select>
                  <select
                    value={pdfTopic}
                    onChange={(e) => setPdfTopic(e.target.value as TopicId | 'all')}
                    className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="all">Tổng hợp chủ đề</option>
                    {TOPIC_LIST.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nameVi}
                      </option>
                    ))}
                  </select>
                  <select
                    value={pdfLevel}
                    onChange={(e) =>
                      setPdfLevel(Number(e.target.value) as CompetencyLevel | 0)
                    }
                    className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
                  >
                    <option value={0}>Mọi cấp độ</option>
                    {([1, 2, 3, 4] as CompetencyLevel[]).map((lvl) => (
                      <option key={lvl} value={lvl}>
                        Cấp độ {lvl}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={uploadingPdf}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl cursor-pointer disabled:opacity-60"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingPdf ? 'Đang lưu...' : 'Lưu PDF vào thư viện'}</span>
                  </button>
                </div>
              </form>

              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100">
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Kho tài liệu PDF đã lưu ({pdfs.length})
                  </h3>
                </div>
                <div className="divide-y divide-slate-100">
                  {pdfs.map((pdf) => (
                    <div
                      key={pdf.id}
                      className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {pdf.title}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                          {formatGradeLabel(pdf.grade)} ·{' '}
                          {pdf.topic === 'all'
                            ? 'Tổng hợp 6 chủ đề'
                            : getTopicMeta(pdf.topic).nameVi}{' '}
                          · {(pdf.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setViewingPdf(pdf)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Mở PDF</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAiPdfId(pdf.id);
                            setAiGrade(pdf.grade);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Chọn tạo đề</span>
                        </button>
                        {pdf.fileType === 'uploaded' && (
                          <button
                            type="button"
                            onClick={() =>
                              deletePdf(token, pdf.id).then(() =>
                                setPdfs((prev) => prev.filter((p) => p.id !== pdf.id))
                              )
                            }
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg cursor-pointer"
                            title="Xóa PDF"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : activeTab === 'lessons' ? (
          /* LESSONS BANK TAB: Level -> Grade -> Topic */
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              {/* Level Segmented Control */}
              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/70 rounded-xl">
                <button
                  type="button"
                  onClick={() => setLessonLevelFilter(0)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    lessonLevelFilter === 0
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Tất cả 4 cấp độ
                </button>
                {([1, 2, 3, 4] as CompetencyLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLessonLevelFilter(lvl)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      lessonLevelFilter === lvl
                        ? 'bg-white text-sky-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Cấp {lvl}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <select
                  aria-label="Lọc chủ đề"
                  value={lessonTopicFilter}
                  onChange={(e) =>
                    setLessonTopicFilter(e.target.value as TopicId | 'all')
                  }
                  className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-xl bg-white"
                >
                  <option value="all">Tất cả 6 chủ đề</option>
                  {TOPIC_LIST.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nameVi}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={handleOpenManualLesson}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-xl cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tạo bài học mới</span>
                </button>
              </div>
            </div>

            {filteredLessons.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                Chưa có bài học nào khớp bộ lọc. Hãy chọn &ldquo;Tạo bài học mới&rdquo; hoặc dùng &ldquo;PDF &amp; AI Tạo Đề&rdquo;.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredLessons.map((lesson) => {
                  const topicMeta = getTopicMeta(lesson.topic);
                  const levelMeta = LEVEL_CONFIG[lesson.level];
                  const mcq = lesson.questions.filter((q) => q.type === 'mcq').length;
                  const essay = lesson.questions.filter((q) => q.type === 'essay').length;

                  return (
                    <div
                      key={lesson.id}
                      className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <p className="text-xs font-medium text-slate-500">
                          {levelMeta.nameVi} · {formatGradeLabel(lesson.grade)} · {topicMeta.nameVi}
                        </p>
                        <h3 className="font-display text-base font-bold text-slate-900">
                          {lesson.titleVi}
                        </h3>
                        {lesson.subType && (
                          <p className="text-xs font-semibold text-sky-700">
                            Dạng: {lesson.subType}
                          </p>
                        )}
                        <p className="text-xs text-slate-600 line-clamp-2">
                          {lesson.descriptionVi}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums pt-1">
                          {mcq} Trắc nghiệm · {essay} Tự luận ·{' '}
                          {lesson.published ? 'Đang xuất bản' : 'Bản nháp'}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={async () => {
                            const updated = await updateLesson(token, lesson.id, {
                              published: !lesson.published,
                            });
                            setLessons((prev) =>
                              prev.map((l) => (l.id === updated.id ? updated : l))
                            );
                          }}
                          className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          {lesson.published ? 'Chuyển về nháp' : 'Xuất bản ngay'}
                        </button>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setEditingDraft({
                                id: lesson.id,
                                titleVi: lesson.titleVi,
                                titleEn: lesson.titleEn,
                                descriptionVi: lesson.descriptionVi,
                                descriptionEn: lesson.descriptionEn,
                                grade: lesson.grade,
                                topic: lesson.topic,
                                subType: lesson.subType,
                                level: lesson.level,
                                defaultLanguage: lesson.defaultLanguage,
                                sourcePdfId: lesson.sourcePdfId,
                                published: lesson.published,
                                questions: lesson.questions,
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg cursor-pointer"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>Chỉnh sửa</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              deleteLesson(token, lesson.id).then(() =>
                                setLessons((prev) =>
                                  prev.filter((l) => l.id !== lesson.id)
                                )
                              )
                            }
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg cursor-pointer"
                            title="Xóa bài học"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : activeTab === 'leaderboard' ? (
          <LeaderboardPanel entries={leaderboardEntries} />
        ) : (
          <QaForumPanel
            currentPlayer={{
              fullName: adminUser.fullName,
              grade: 1,
            }}
            defaultAdminMode={true}
            adminDisplayName={`${adminUser.fullName} (Quản trị viên)`}
            onRequestIdentity={() => {}}
          />
        )}
      </main>

      {/* Student Create / Edit Modal */}
      {studentModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setStudentModalOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900">
                {editingStudent ? 'Cập nhật tài khoản Học sinh' : 'Tạo tài khoản Học sinh mới'}
              </h3>
              <button
                type="button"
                onClick={() => setStudentModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Họ và tên học sinh
                </label>
                <input
                  type="text"
                  value={stFullName}
                  onChange={(e) => setStFullName(e.target.value)}
                  placeholder="Ví dụ: Nguyễn Gia Bảo"
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Khối lớp
                  </label>
                  <select
                    value={stGrade}
                    onChange={(e) => setStGrade(Number(e.target.value) as Grade)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
                  >
                    {GRADES.map((g) => (
                      <option key={g} value={g}>
                        {formatGradeFullLabel(g)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tên lớp
                  </label>
                  <input
                    type="text"
                    value={stClassName}
                    onChange={(e) => setStClassName(e.target.value)}
                    placeholder="Ví dụ: 3A"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tên đăng nhập / Mã học sinh
                </label>
                <input
                  type="text"
                  value={stUsername}
                  onChange={(e) => setStUsername(e.target.value)}
                  placeholder="Ví dụ: hs3a_01"
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {editingStudent
                    ? 'Mật khẩu / Mã PIN mới (để trống nếu giữ nguyên)'
                    : 'Mật khẩu / Mã PIN đăng nhập'}
                </label>
                <input
                  type="password"
                  value={stPassword}
                  onChange={(e) => setStPassword(e.target.value)}
                  placeholder="Ví dụ: 123456"
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                  required={!editingStudent}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStudentModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={savingStudent}
                  className="px-5 py-2 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-xl cursor-pointer disabled:opacity-60"
                >
                  {savingStudent ? 'Đang lưu...' : 'Lưu tài khoản'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Update Students Modal */}
      {bulkModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setBulkModalOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Cập nhật hàng loạt tài khoản Học sinh
              </h3>
              <button
                type="button"
                onClick={() => setBulkModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleBulkUpdateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Phạm vi tài khoản cập nhật
                </label>
                <select
                  value={bulkScope}
                  onChange={(e) =>
                    setBulkScope(e.target.value as 'all' | 'filtered' | 'selected')
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
                >
                  <option value="all">
                    Toàn bộ tài khoản học sinh ({students.length} học sinh)
                  </option>
                  <option value="filtered">
                    Danh sách đang lọc hiện tại ({filteredStudents.length} học sinh)
                  </option>
                  {selectedStudentIds.length > 0 && (
                    <option value="selected">
                      Các học sinh đã tích chọn ({selectedStudentIds.length} học sinh)
                    </option>
                  )}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Đổi Khối lớp (tùy chọn)
                  </label>
                  <select
                    value={bulkGrade}
                    onChange={(e) => setBulkGrade(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="">Giữ nguyên khối cũ</option>
                    {GRADES.map((g) => (
                      <option key={g} value={String(g)}>
                        {formatGradeFullLabel(g)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Đổi Tên lớp (tùy chọn)
                  </label>
                  <input
                    type="text"
                    value={bulkClassName}
                    onChange={(e) => setBulkClassName(e.target.value)}
                    placeholder="Để trống nếu giữ nguyên"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Đặt lại Mật khẩu / Mã PIN mới (tùy chọn)
                </label>
                <input
                  type="password"
                  value={bulkPassword}
                  onChange={(e) => setBulkPassword(e.target.value)}
                  placeholder="Để trống nếu giữ nguyên mật khẩu hiện tại"
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBulkModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={savingBulk}
                  className="px-5 py-2 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-xl cursor-pointer disabled:opacity-60"
                >
                  {savingBulk ? 'Đang cập nhật...' : 'Cập nhật tất cả'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Single Main Admin Profile Update Modal */}
      {adminModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setAdminModalOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Cập nhật tài khoản Quản trị chính
              </h3>
              <button
                type="button"
                onClick={() => setAdminModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateMainAdmin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Họ và tên hiển thị
                </label>
                <input
                  type="text"
                  value={adminFullName}
                  onChange={(e) => setAdminFullName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mật khẩu hiện tại (chỉ nhập nếu muốn đổi mật khẩu)
                </label>
                <input
                  type="password"
                  value={adminCurrentPwd}
                  onChange={(e) => setAdminCurrentPwd(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mật khẩu mới (tối thiểu 6 ký tự)
                </label>
                <input
                  type="password"
                  value={adminNewPwd}
                  onChange={(e) => setAdminNewPwd(e.target.value)}
                  minLength={6}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdminModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={savingAdmin}
                  className="px-5 py-2 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-xl cursor-pointer disabled:opacity-60"
                >
                  {savingAdmin ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <PdfViewerModal
        token={token}
        pdf={viewingPdf}
        onClose={() => setViewingPdf(null)}
      />

      <SubmissionReviewModal
        token={token}
        submission={reviewingSubmission}
        isTeacher={true}
        onClose={() => setReviewingSubmission(null)}
        onSubmissionUpdated={(updated) => {
          setSubmissions((prev) =>
            prev.map((s) => (s.id === updated.id ? updated : s))
          );
          setReviewingSubmission(updated);
        }}
      />
    </div>
  );
}
