import { useState } from 'react';
import { LoginView } from './components/LoginView.tsx';
import { StudentDashboard } from './components/StudentDashboard.tsx';
import { TeacherDashboard } from './components/TeacherDashboard.tsx';
import type { AdaptiveRecommendation, PublicUser } from './types.ts';
import type { AuthResponse } from './utils/api.ts';

export default function App() {
  // Keep auth Bearer token strictly in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [recommendation, setRecommendation] =
    useState<AdaptiveRecommendation | null>(null);

  const handleAuthenticated = (auth: AuthResponse) => {
    setToken(auth.token);
    setUser(auth.user);
    setRecommendation(auth.recommendation);
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setRecommendation(null);
  };

  if (!token || !user) {
    return <LoginView onAuthenticated={handleAuthenticated} />;
  }

  if (user.role === 'teacher') {
    return (
      <TeacherDashboard token={token} user={user} onLogout={handleLogout} />
    );
  }

  return (
    <StudentDashboard
      token={token}
      initialUser={user}
      initialRecommendation={recommendation}
      onLogout={handleLogout}
    />
  );
}
