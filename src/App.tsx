import { useState } from 'react';
import { LoginView } from './components/LoginView.tsx';
import { StudentDashboard } from './components/StudentDashboard.tsx';
import { TeacherDashboard } from './components/TeacherDashboard.tsx';
import type { AdaptiveRecommendation, PublicUser } from './types.ts';
import type { AuthResponse } from './utils/api.ts';
import {
  getSavedPlayerProfile,
  savePlayerProfile,
  type QuickPlayerProfile,
} from './utils/communityStorage.ts';
import { startQuickPlayerSession } from './utils/localFallback.ts';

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

  const handleQuickStart = (profile?: QuickPlayerProfile | null) => {
    const resolved = profile ?? getSavedPlayerProfile();
    const auth = startQuickPlayerSession(resolved);
    handleAuthenticated(auth);
  };

  const handleSwitchToQuickPlayer = (data: {
    fullName: string;
    grade: QuickPlayerProfile['grade'];
  }) => {
    const saved = savePlayerProfile(data);
    const auth = startQuickPlayerSession(saved);
    handleAuthenticated(auth);
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setRecommendation(null);
  };

  if (!token || !user) {
    return (
      <LoginView
        onAuthenticated={handleAuthenticated}
        onQuickStart={handleQuickStart}
      />
    );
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
      onSwitchToQuickPlayer={handleSwitchToQuickPlayer}
    />
  );
}
