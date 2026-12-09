import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  BookOpen,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  UserCog,
  UserPlus,
} from 'lucide-react';
import { formatGradeLabel } from '../constants.ts';
import type { Grade } from '../types.ts';
import {
  fetchTeacherSetupStatus,
  loginWithPassword,
  registerMainTeacherAccount,
  type AuthResponse,
  type TeacherSetupStatus,
} from '../utils/api.ts';
import {
  ensurePlayerInLeaderboard,
  getLeaderboardEntries,
  getSavedPlayerProfile,
  savePlayerProfile,
  type LeaderboardEntry,
  type QuickPlayerProfile,
} from '../utils/communityStorage.ts';
import { LeaderboardPanel } from './LeaderboardPanel.tsx';
import { QaForumPanel } from './QaForumPanel.tsx';
import { StudentIdentityModal } from './StudentIdentityModal.tsx';
import { TopBar } from './TopBar.tsx';

interface LoginViewProps {
  onAuthenticated: (auth: AuthResponse) => void;
  onQuickStart: (profile?: QuickPlayerProfile | null) => void;
}

type PublicNavTab = 'login' | 'leaderboard' | 'qa';

export function LoginView({ onAuthenticated, onQuickStart }: LoginViewProps) {
  const [activeNav, setActiveNav] = useState<PublicNavTab>('login');
  const [quickPlayer, setQuickPlayer] = useState<QuickPlayerProfile | null>(
    () => getSavedPlayerProfile()
  );
  const [leaderboardEntries, setLeaderboardEntries] = useState<
    LeaderboardEntry[]
  >(() => getLeaderboardEntries());

  const [identityModalOpen, setIdentityModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<
    'practice' | 'qa' | 'switch' | null
  >(null);
  const [pendingQaCallback, setPendingQaCallback] = useState<
    ((player: { fullName: string; grade: Grade }) => void) | null
  >(null);

  const [roleTab, setRoleTab] = useState<'student' | 'teacher'>('student');
  const [teacherMode, setTeacherMode] = useState<'login' | 'register'>('login');
  const [setupStatus, setSetupStatus] = useState<TeacherSetupStatus | null>(null);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  // Main admin teacher setup fields (only 1 account allowed)
  const [regFullName, setRegFullName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    fetchTeacherSetupStatus()
      .then((status) => {
        setSetupStatus(status);
        setTeacherMode(
          status.hasMainAdmin || status.hasLocalAdmin ? 'login' : 'register'
        );
      })
      .catch(() => {
        // Non-blocking fallback if status check fails temporarily
      });
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await loginWithPassword(username, password);
      if (roleTab === 'teacher' && res.user.role !== 'teacher') {
        throw new Error('Tài khoản này thuộc vai trò Học sinh. Vui lòng chuyển sang tab Học sinh.');
      }
      if (roleTab === 'student' && res.user.role !== 'student') {
        throw new Error('Tài khoản này thuộc vai trò Giáo viên. Vui lòng chuyển sang tab Giáo viên.');
      }
      onAuthenticated(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Đăng nhập không thành công.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterTeacher = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (regPassword !== regConfirmPassword) {
      setError('Mật khẩu xác nhận chưa trùng khớp.');
      return;
    }
    setLoading(true);
    try {
      const res = await registerMainTeacherAccount({
        fullName: regFullName,
        username: regUsername,
        password: regPassword,
      });
      onAuthenticated(res);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Không thể thiết lập tài khoản quản trị.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSelectNav = (id: string) => {
    if (id === 'practice') {
      if (quickPlayer) {
        onQuickStart(quickPlayer);
      } else {
        setPendingAction('practice');
        setIdentityModalOpen(true);
      }
      return;
    }
    if (id === 'qa') {
      if (quickPlayer) {
        setActiveNav('qa');
      } else {
        setPendingAction('qa');
        setIdentityModalOpen(true);
      }
      return;
    }
    if (id === 'leaderboard') {
      setLeaderboardEntries(getLeaderboardEntries());
      setActiveNav('leaderboard');
      return;
    }
    setActiveNav('login');
  };

  const handleOpenSwitchPlayer = () => {
    setPendingAction('switch');
    setIdentityModalOpen(true);
  };

  const handleSaveIdentity = (data: { fullName: string; grade: Grade }) => {
    const saved = savePlayerProfile(data);
    setQuickPlayer(saved);
    const updatedBoard = ensurePlayerInLeaderboard(saved);
    setLeaderboardEntries(updatedBoard);
    setIdentityModalOpen(false);

    if (pendingQaCallback) {
      pendingQaCallback({ fullName: saved.fullName, grade: saved.grade });
      setPendingQaCallback(null);
      setPendingAction(null);
      return;
    }

    const next = pendingAction;
    setPendingAction(null);
    if (next === 'practice') {
      onQuickStart(saved);
    } else if (next === 'qa') {
      setActiveNav('qa');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <TopBar
        navItems={[
          { id: 'login', label: 'Đăng nhập' },
          { id: 'practice', label: 'Vào học ngay' },
          { id: 'leaderboard', label: '🏆 Bảng xếp hạng' },
          { id: 'qa', label: '💬 Góc Hỏi - Đáp' },
        ]}
        activeNavId={activeNav}
        onSelectNav={handleSelectNav}
        onSwitchPlayer={quickPlayer ? handleOpenSwitchPlayer : undefined}
        switchPlayerLabel="Đổi người chơi"
        onAction={() => setActiveNav('login')}
        actionLabel={activeNav === 'login' ? 'Mầm non – Khối 5' : 'Về Đăng nhập'}
        actionIcon={activeNav === 'login' ? 'none' : 'login'}
      />

      {activeNav === 'leaderboard' ? (
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-8">
          <LeaderboardPanel
            entries={leaderboardEntries}
            currentPlayer={
              quickPlayer
                ? {
                    id: quickPlayer.id,
                    fullName: quickPlayer.fullName,
                    grade: quickPlayer.grade,
                  }
                : null
            }
            onSwitchPlayer={handleOpenSwitchPlayer}
          />
        </main>
      ) : activeNav === 'qa' ? (
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-8">
          <QaForumPanel
            currentPlayer={
              quickPlayer
                ? {
                    fullName: quickPlayer.fullName,
                    grade: quickPlayer.grade,
                  }
                : null
            }
            onRequestIdentity={(cb) => {
              setPendingQaCallback(() => cb);
              setIdentityModalOpen(true);
            }}
            onSwitchPlayer={handleOpenSwitchPlayer}
          />
        </main>
      ) : (
      /* Main 2-column balanced split */
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 sm:px-10 py-10 lg:py-14 flex items-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch w-full">
          {/* Left Hero & Cartoon Visual */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <p className="text-xs font-semibold tracking-wide text-sky-700">
                Nền tảng ôn luyện tư duy toán học Mầm non &amp; Tiểu học
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-900 leading-tight text-balance">
                Toán tư duy tiểu học
              </h1>
              <p className="text-base text-slate-600 max-w-2xl leading-relaxed">
                Chương trình Toán tư duy phân tầng 4 cấp độ năng lực dành cho trẻ Mầm non và học sinh Khối 1 đến Khối 5 qua 6 chủ đề: Phép tính (+ − × ÷), Tư duy logic, Số học, Lý thuyết số, Hình học và Tổ hợp.
              </p>
            </div>

            <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-white flex-1 min-h-[260px] lg:min-h-[340px]">
              {!imgFailed ? (
                <img
                  src="/src/assets/images/cartoon_math_hero_1796622709400.jpg"
                  alt="Hình minh họa hoạt hình các bạn nhỏ vui học Toán tư duy tiểu học và hình học tangram"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-slate-100 text-slate-600">
                  <BookOpen className="w-10 h-10 text-sky-600 mb-3" />
                  <p className="font-display font-semibold text-slate-900">
                    Toán tư duy tiểu học
                  </p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900/80 via-slate-900/40 to-transparent p-6">
                <p className="text-sm font-medium text-white">
                  Mầm non &amp; Khối 1–5 · Trắc nghiệm &amp; Tự luận · Bảng nháp vẽ tay · Xuất đề theo chủ đề
                </p>
              </div>
            </div>
          </div>

          {/* Right Role-Segmented Login Card */}
          <div className="lg:col-span-5 flex flex-col">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 flex-1 flex flex-col justify-between">
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-2xl font-bold text-slate-900">
                    Đăng nhập hệ thống
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Chọn đúng vai trò của bạn để vào không gian học tập hoặc quản lý.
                  </p>
                </div>

                {/* Role Segmented Control */}
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setRoleTab('student');
                      setError(null);
                    }}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      roleTab === 'student'
                        ? 'bg-white text-sky-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <GraduationCap className="w-4 h-4" />
                    <span>Học sinh</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRoleTab('teacher');
                      setError(null);
                    }}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      roleTab === 'teacher'
                        ? 'bg-white text-sky-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Giáo viên</span>
                  </button>
                </div>

                {roleTab === 'teacher' && !setupStatus?.hasMainAdmin && (
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                    <button
                      type="button"
                      onClick={() => {
                        setTeacherMode('login');
                        setError(null);
                      }}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                        teacherMode === 'login'
                          ? 'bg-sky-50 text-sky-700'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Đăng nhập Quản trị
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTeacherMode('register');
                        setError(null);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                        teacherMode === 'register'
                          ? 'bg-sky-50 text-sky-700'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Thiết lập tài khoản Quản trị chính</span>
                    </button>
                  </div>
                )}

                {error && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
                    {error}
                  </div>
                )}

                {roleTab === 'teacher' &&
                teacherMode === 'register' &&
                !setupStatus?.hasMainAdmin ? (
                    <form onSubmit={handleRegisterTeacher} className="space-y-3.5">
                      <p className="text-xs text-slate-600 bg-sky-50/70 border border-sky-200 rounded-xl p-3">
                        Hệ thống chỉ dùng <strong>1 tài khoản Giáo viên quản trị chính duy nhất</strong> để quản lý học sinh, tài liệu PDF và bộ đề.
                      </p>
                      <div>
                        <label
                          htmlFor="reg-fullname"
                          className="block text-xs font-semibold text-slate-700 mb-1"
                        >
                          Họ và tên Giáo viên quản trị
                        </label>
                        <input
                          id="reg-fullname"
                          type="text"
                          value={regFullName}
                          onChange={(e) => setRegFullName(e.target.value)}
                          placeholder="Ví dụ: Cô Lê Thị Thu"
                          className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                          required
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="reg-username"
                          className="block text-xs font-semibold text-slate-700 mb-1"
                        >
                          Tên đăng nhập hoặc Email
                        </label>
                        <input
                          id="reg-username"
                          type="text"
                          value={regUsername}
                          onChange={(e) => setRegUsername(e.target.value)}
                          placeholder="Ví dụ: giaovien_thu hoặc email@truong.edu.vn"
                          className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                          required
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="reg-password"
                            className="block text-xs font-semibold text-slate-700 mb-1"
                          >
                            Mật khẩu (từ 6 ký tự)
                          </label>
                          <input
                            id="reg-password"
                            type="password"
                            value={regPassword}
                            onChange={(e) => setRegPassword(e.target.value)}
                            placeholder="Nhập mật khẩu"
                            minLength={6}
                            className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                            required
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="reg-confirm"
                            className="block text-xs font-semibold text-slate-700 mb-1"
                          >
                            Xác nhận mật khẩu
                          </label>
                          <input
                            id="reg-confirm"
                            type="password"
                            value={regConfirmPassword}
                            onChange={(e) => setRegConfirmPassword(e.target.value)}
                            placeholder="Nhập lại mật khẩu"
                            minLength={6}
                            className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                            required
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-3 px-4 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>{loading ? 'Đang thiết lập...' : 'Tạo tài khoản Quản trị & Đăng nhập'}</span>
                      </button>
                    </form>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label
                        htmlFor="login-username"
                        className="block text-sm font-medium text-slate-700 mb-1.5"
                      >
                        {roleTab === 'student'
                          ? 'Mã học sinh / Tên đăng nhập'
                          : 'Tên đăng nhập giáo viên'}
                      </label>
                      <input
                        id="login-username"
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder={roleTab === 'student' ? 'Ví dụ: hs_khoi1' : 'Ví dụ: giaovien_thu'}
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                        required
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="login-password"
                        className="block text-sm font-medium text-slate-700 mb-1.5"
                      >
                        Mật khẩu / Mã PIN
                      </label>
                      <input
                        id="login-password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={
                          roleTab === 'student'
                            ? 'Nhập mật khẩu do giáo viên cấp'
                            : 'Nhập mật khẩu tài khoản giáo viên'
                        }
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3 px-4 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                    >
                      <span>{loading ? 'Đang đăng nhập...' : 'Đăng nhập'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                )}
              </div>

              <div className="mt-6 pt-5 border-t border-slate-100 space-y-3">
                {roleTab === 'student' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleSelectNav('practice')}
                      className="w-full py-2.5 px-4 bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 text-amber-600" />
                      <span>
                        {quickPlayer
                          ? `Vào học nhanh: ${quickPlayer.fullName} (${formatGradeLabel(quickPlayer.grade)})`
                          : 'Vào học nhanh (Chỉ cần nhập Tên & Lớp)'}
                      </span>
                    </button>
                    {quickPlayer && (
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>Đang lưu tên bạn trên máy này</span>
                        <button
                          type="button"
                          onClick={handleOpenSwitchPlayer}
                          className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:underline cursor-pointer"
                        >
                          <UserCog className="w-3.5 h-3.5" />
                          <span>Đổi người chơi</span>
                        </button>
                      </div>
                    )}
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Hoặc đăng nhập bằng tài khoản do <strong>Giáo viên quản trị</strong> cấp ở phía trên.
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {setupStatus?.hasMainAdmin
                      ? 'Hệ thống sử dụng duy nhất 1 tài khoản Giáo viên quản trị chính đã thiết lập.'
                      : 'Chưa có tài khoản Quản trị chính. Chọn "Thiết lập tài khoản Quản trị chính" ở trên để khởi tạo và tạo tài khoản cho học sinh.'}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
      )}

      <StudentIdentityModal
        open={identityModalOpen}
        initialName={pendingAction === 'switch' ? '' : (quickPlayer?.fullName ?? '')}
        initialGrade={quickPlayer?.grade ?? 1}
        title={
          pendingAction === 'switch'
            ? 'Đổi người chơi mới'
            : 'Chào bạn nhỏ! Nhập tên để bắt đầu nhé'
        }
        onClose={() => {
          setIdentityModalOpen(false);
          setPendingAction(null);
          setPendingQaCallback(null);
        }}
        onSave={handleSaveIdentity}
      />
    </div>
  );
}
