import React, { useState, useMemo } from 'react';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import MatchingPage from './pages/MatchingPage';
import RoadmapPage from './pages/RoadmapPage';
import Header from './components/Header';
import { AppContext } from './contexts/AppContext';
import type { UserProfile, Job, Roadmap, ProgressRecord } from './types';
import { Page } from './types';
import { MOCK_JOBS, MOCK_USER_PROFILE } from './constants';

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<Page>(Page.Dashboard);
  const [userProfile, setUserProfile] = useState<UserProfile>(MOCK_USER_PROFILE);
  const [jobs] = useState<Job[]>(MOCK_JOBS);
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null);
  const [savedJobs, setSavedJobs] = useState<Job[]>([]);
  const [pendingRoadmapGaps, setPendingRoadmapGaps] = useState<string[] | null>(null);
  const [progressHistory, setProgressHistory] = useState<ProgressRecord[]>([]);


  const handleLogin = (name: string, email: string) => {
    setUserProfile(prev => ({ ...prev, fullName: name, email }));
    setIsAuthenticated(true);
    setCurrentPage(Page.Dashboard);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setCurrentPage(Page.Auth);
  };

  const appContextValue = useMemo(() => ({
    userProfile,
    setUserProfile,
    jobs,
    roadmap,
    setRoadmap,
    navigateTo: setCurrentPage,
    savedJobs,
    setSavedJobs,
    pendingRoadmapGaps,
    setPendingRoadmapGaps,
    progressHistory,
    setProgressHistory,
  }), [userProfile, jobs, roadmap, savedJobs, pendingRoadmapGaps, progressHistory]);

  const renderPage = () => {
    switch (currentPage) {
      case Page.Dashboard:
        return <DashboardPage />;
      case Page.Profile:
        return <ProfilePage />;
      case Page.Matching:
        return <MatchingPage />;
      case Page.Roadmap:
        return <RoadmapPage />;
      default:
        return <DashboardPage />;
    }
  };

  if (!isAuthenticated) {
    return <AuthPage onLogin={handleLogin} />;
  }

  return (
    <AppContext.Provider value={appContextValue}>
      <div className="min-h-screen bg-gray-50 text-gray-800">
        <Header currentPage={currentPage} onLogout={handleLogout} />
        <main className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
          {renderPage()}
        </main>
      </div>
    </AppContext.Provider>
  );
};

export default App;