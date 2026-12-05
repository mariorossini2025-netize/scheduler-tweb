import { useEffect, useState } from 'react';
import { authApi, getStoredToken, setStoredToken } from './api/client';
import { LoginView } from './components/LoginView';
import { Navbar } from './components/Navbar';
import type { LoginResponse, UserSummaryDto } from './types/models';
import { getCurrentWeekMonday } from './utils/dateUtils';

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserSummaryDto | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [selectedWeek, setSelectedWeek] = useState<string>(() => getCurrentWeekMonday());

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setCheckingSession(false);
      return;
    }

    let cancelled = false;
    authApi
        .me()
        .then((user) => {
          if (!cancelled) {
            setCurrentUser(user);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setStoredToken(null);
            setCurrentUser(null);
          }
        })
        .finally(() => {
          if (!cancelled) {
            setCheckingSession(false);
          }
        });

    return () => {
      cancelled = true;
    };
  }, []);

  function handleLoginSuccess(session: LoginResponse) {
    setStoredToken(session.token);
    setCurrentUser(session.user);
  }

  async function handleLogout() {
    try {
      await authApi.logout();
    } catch {
      // Clear client session even if server token already expired
    } finally {
      setStoredToken(null);
      setCurrentUser(null);
    }
  }

  if (checkingSession) {
    return <div className="center-state">Verifying active session...</div>;
  }

  if (!currentUser) {
    return <LoginView onLoginSuccess={handleLoginSuccess} />;
  }

  return (
      <div>
        <Navbar
            user={currentUser}
            selectedWeek={selectedWeek}
            onWeekChange={setSelectedWeek}
            onLogout={handleLogout}
        />
        <main className="page-container">
          <div className="card">
            <h2>
              {currentUser.role === 'COORDINATOR'
                  ? 'Coordinator Workspace (Phase 7)'
                  : 'Student Workspace (Phase 7)'}
            </h2>
            <p>
              Authenticated as <strong>{currentUser.fullName}</strong> ({currentUser.username}) —
              selected week starting <strong>{selectedWeek}</strong>.
            </p>
          </div>
        </main>
      </div>
  );
}