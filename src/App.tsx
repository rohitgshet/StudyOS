import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import Lenis from 'lenis';
import { ViewType } from './types';
import { useAuth } from './context/AuthContext';
import { useTheme } from './context/ThemeContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { CommandPalette } from './components/layout/CommandPalette';
import { QuickActionsModal } from './components/dashboard/QuickActionsModal';
import { UserProfileModal } from './components/auth/UserProfileModal';
import { AuthModal } from './components/auth/AuthModal';
import { AmbientHudBackground } from './components/common/AmbientHudBackground';
import { CinematicIntro } from './components/common/CinematicIntro';
import { CursorGlow, ScrollProgress, PageTransition } from './components/motion';
import { cn } from './lib/utils';

const VIEW_ORDER: ViewType[] = [
  'dashboard',
  'subjects',
  'notes',
  'ai',
  'timetable',
  'tasks',
  'exams',
  'focus',
  'analytics',
  'settings',
];

// Lazy-loaded Views for route-based code splitting
const DashboardView = lazy(() =>
  import('./components/dashboard/DashboardView').then(m => ({ default: m.DashboardView }))
);
const SubjectsView = lazy(() =>
  import('./components/subjects/SubjectsView').then(m => ({ default: m.SubjectsView }))
);
const NotesView = lazy(() =>
  import('./components/notes/NotesView').then(m => ({ default: m.NotesView }))
);
const TimetableView = lazy(() =>
  import('./components/timetable/TimetableView').then(m => ({ default: m.TimetableView }))
);
const TasksView = lazy(() =>
  import('./components/tasks/TasksView').then(m => ({ default: m.TasksView }))
);
const ExamPlannerView = lazy(() =>
  import('./components/exams/ExamPlannerView').then(m => ({ default: m.ExamPlannerView }))
);
const FocusModeView = lazy(() =>
  import('./components/focus/FocusModeView').then(m => ({ default: m.FocusModeView }))
);
const AIAssistantView = lazy(() =>
  import('./components/ai/AIAssistantView').then(m => ({ default: m.AIAssistantView }))
);
const AnalyticsView = lazy(() =>
  import('./components/analytics/AnalyticsView').then(m => ({ default: m.AnalyticsView }))
);
const SettingsView = lazy(() =>
  import('./components/settings/SettingsView').then(m => ({ default: m.SettingsView }))
);

const ViewFallback: React.FC = () => (
  <div className="max-w-7xl mx-auto py-12 flex items-center justify-center">
    <div className="flex items-center gap-2.5 text-xs font-mono text-muted-foreground">
      <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
      <span>Loading workspace view...</span>
    </div>
  </div>
);

export const AppContent: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewType>('dashboard');
  const [navDirection, setNavDirection] = useState<number>(1);
  const mainRef = useRef<HTMLElement>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isQuickActionsOpen, setIsQuickActionsOpen] = useState(false);
  const [quickActionsDefaultTab, setQuickActionsDefaultTab] = useState<'task' | 'note' | 'focus'>('task');
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const { isAuthenticated } = useAuth();
  const { reduceEffects } = useTheme();
  const [showSplash, setShowSplash] = useState(() => {
    const alreadyPlayed = sessionStorage.getItem('studyos_intro_played') === 'true';
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return !alreadyPlayed && !prefersReduced && !reduceEffects;
  });

  const handleNavigate = (nextView: ViewType) => {
    const prevIdx = VIEW_ORDER.indexOf(currentView);
    const nextIdx = VIEW_ORDER.indexOf(nextView);
    setNavDirection(nextIdx >= prevIdx ? 1 : -1);
    setCurrentView(nextView);
    mainRef.current?.scrollTo({ top: 0 });
  };

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceEffects || prefersReduced) return;

    const lenis = new Lenis({
      duration: 0.9,
      smoothWheel: true,
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [reduceEffects]);

  const handleOpenQuickActions = (tab: 'task' | 'note' | 'focus' = 'task') => {
    setQuickActionsDefaultTab(tab);
    setIsQuickActionsOpen(true);
  };

  if (showSplash) {
    return <CinematicIntro onComplete={() => setShowSplash(false)} />;
  }

  if (!isAuthenticated) {
    return <AuthModal isOpen={true} onClose={() => setIsAuthModalOpen(false)} fullScreen />;
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex antialiased relative">
      <AmbientHudBackground />
      <CursorGlow />
      <ScrollProgress />
      {/* Sidebar Navigation */}
      <Sidebar
        currentView={currentView}
        onNavigate={handleNavigate}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onOpenProfile={() => setIsProfileModalOpen(true)}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(prev => !prev)}
      />

      {/* Main Content Area */}
      <div
        className={cn(
          'flex-1 flex flex-col min-w-0 transition-all duration-300',
          isSidebarCollapsed ? 'lg:pl-[76px]' : 'lg:pl-64'
        )}
      >
        <Header
          currentView={currentView}
          onOpenSidebar={() => setIsSidebarOpen(true)}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onOpenQuickActions={() => handleOpenQuickActions('task')}
          onOpenProfile={() => setIsProfileModalOpen(true)}
        />

        <main ref={mainRef} className="flex-1 p-4 lg:p-8 overflow-y-auto relative z-10">
          <PageTransition viewKey={currentView} direction={navDirection}>
            <Suspense fallback={<ViewFallback />}>
              {currentView === 'dashboard' && (
                <DashboardView
                  onNavigate={handleNavigate}
                  onOpenQuickActions={handleOpenQuickActions}
                />
              )}
              {currentView === 'subjects' && <SubjectsView />}
              {currentView === 'notes' && <NotesView />}
              {currentView === 'timetable' && <TimetableView />}
              {currentView === 'tasks' && <TasksView />}
              {currentView === 'exams' && <ExamPlannerView />}
              {currentView === 'focus' && <FocusModeView />}
              {currentView === 'ai' && <AIAssistantView />}
              {currentView === 'analytics' && <AnalyticsView />}
              {currentView === 'settings' && (
                <SettingsView onOpenProfileModal={() => setIsProfileModalOpen(true)} />
              )}
            </Suspense>
          </PageTransition>
        </main>
      </div>

      {/* Global Modals */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onNavigate={handleNavigate}
      />

      <QuickActionsModal
        isOpen={isQuickActionsOpen}
        onClose={() => setIsQuickActionsOpen(false)}
        defaultTab={quickActionsDefaultTab}
      />

      <UserProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
      />
    </div>
  );
};
