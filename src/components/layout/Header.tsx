import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Menu,
  Search,
  Sun,
  Moon,
  Plus,
  Flame,
  Bell,
  User,
} from 'lucide-react';
import { ViewType } from '../../types';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useStudyData } from '../../context/StudyDataContext';
import { Button } from '../common/Button';

interface HeaderProps {
  currentView: ViewType;
  onOpenSidebar: () => void;
  onOpenCommandPalette: () => void;
  onOpenQuickActions: () => void;
  onOpenProfile?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  onOpenSidebar,
  onOpenCommandPalette,
  onOpenQuickActions,
  onOpenProfile,
}) => {
  const { theme, toggleTheme, reduceEffects } = useTheme();
  const { user } = useAuth();
  const { tasks, exams } = useStudyData();
  const [showNotifications, setShowNotifications] = useState(false);

  const titles: Record<ViewType, { title: string; subtitle: string }> = {
    dashboard: { title: 'Dashboard', subtitle: 'Academic Command Center' },
    subjects: { title: 'My Subjects', subtitle: 'Curriculum & Syllabus' },
    notes: { title: 'Smart Notes', subtitle: 'Markdown Knowledge Base' },
    timetable: { title: 'Timetable', subtitle: 'Weekly Class Schedule' },
    tasks: { title: 'Tasks & Deadlines', subtitle: 'Assignments & Projects' },
    exams: { title: 'Exam Planner', subtitle: 'Countdown & Readiness' },
    focus: { title: 'Focus Mode', subtitle: 'Pomodoro & Ambient Audio' },
    ai: { title: 'AI Study Assistant', subtitle: 'Intelligent Tutor & Flashcards' },
    analytics: { title: 'Analytics', subtitle: 'Productivity Trends' },
    settings: { title: 'Settings', subtitle: 'Workspace & Cloud Sync' },
  };

  const current = titles[currentView] || { title: 'StudyOS', subtitle: 'Workspace' };

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const pendingTasks = tasks.filter(t => t.status !== 'completed');
  const upcomingExams = exams.filter(e => new Date(e.date).getTime() >= Date.now() - 86400000);
  const notificationCount = pendingTasks.filter(t => t.priority === 'high').length + upcomingExams.length;

  /** Circular clip-path reveal using View Transitions API when supported. */
  const handleCircularThemeToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };
    if (!doc.startViewTransition || reduceEffects) {
      toggleTheme();
      return;
    }

    const x = e.clientX;
    const y = e.clientY;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = doc.startViewTransition(() => {
      toggleTheme();
    });

    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 380,
          easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    });
  };

  return (
    <header className="sticky top-0 z-20 h-16 apple-glass border-b border-border/80 px-4 lg:px-8 flex items-center justify-between transition-colors">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenSidebar}
          className="lg:hidden p-2 text-muted-foreground hover:text-foreground rounded-xl hover:bg-muted/70 transition-colors"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <div className="items-center gap-1.5 text-[11px] font-mono text-muted-foreground hidden sm:flex">
            <span className="text-primary/80">AI-STUDYOS</span>
            <span>/</span>
            <AnimatePresence mode="wait">
              <motion.span
                key={currentView}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.14 }}
                className="text-foreground/90 font-medium uppercase"
              >
                {current.title}
              </motion.span>
            </AnimatePresence>
          </div>
          <h2 className="font-heading text-sm font-semibold text-foreground tracking-tight truncate">
            {current.title}
          </h2>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={onOpenCommandPalette}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-border bg-card/60 hover:bg-card hover:border-primary/40 text-xs text-muted-foreground hover:text-foreground transition-all duration-150 shadow-subtle"
        >
          <Search className="w-3.5 h-3.5 text-primary" />
          <span className="hidden md:inline">Search</span>
          <kbd className="hidden md:inline-flex items-center gap-0.5 text-[10px] bg-muted border border-border px-1.5 py-0.5 rounded-md font-mono text-muted-foreground">
            ⌘K
          </kbd>
        </button>

        <div className="hidden xl:flex items-center px-2.5 py-1.5 text-xs font-mono text-muted-foreground border border-border rounded-xl bg-card/50">
          {todayFormatted}
        </div>

        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-accent/15 text-accent border border-accent/30 text-xs font-semibold font-mono">
          <Flame className="w-3.5 h-3.5 text-accent fill-accent/40" />
          <span>{user?.streak || 1}d</span>
        </div>

        {/* Notifications with ripple */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(prev => !prev)}
            aria-label="Notifications"
            className="relative p-2 text-muted-foreground hover:text-foreground rounded-xl hover:bg-muted/70 transition-colors"
          >
            <Bell className="w-4 h-4" />
            {notificationCount > 0 && (
              <>
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-danger animate-ping" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-danger ring-2 ring-background" />
              </>
            )}
          </button>

          {showNotifications && (
            <>
              <div className="fixed inset-0 z-20" onClick={() => setShowNotifications(false)} />
              <div className="absolute right-0 mt-2 w-72 apple-glass rounded-2xl shadow-card-hover p-3 z-30 animate-pop-in">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-border/70">
                  <span className="font-heading text-xs font-semibold text-foreground">Academic Alerts</span>
                  <span className="text-[10px] font-mono text-primary">{notificationCount} active</span>
                </div>
                <div className="space-y-1.5 max-h-60 overflow-y-auto">
                  {notificationCount === 0 ? (
                    <p className="text-xs text-muted-foreground py-4 text-center">You're all caught up.</p>
                  ) : (
                    <>
                      {upcomingExams.slice(0, 3).map(exam => (
                        <div key={exam.id} className="p-2 rounded-xl bg-muted/50 text-xs">
                          <p className="font-medium text-foreground truncate">{exam.title}</p>
                          <p className="text-[11px] text-muted-foreground font-mono mt-0.5">Exam • {exam.date}</p>
                        </div>
                      ))}
                      {pendingTasks
                        .filter(t => t.priority === 'high')
                        .slice(0, 3)
                        .map(task => (
                          <div key={task.id} className="p-2 rounded-xl bg-muted/50 text-xs">
                            <p className="font-medium text-foreground truncate">{task.title}</p>
                            <p className="text-[11px] text-muted-foreground mt-0.5">High Priority • Due {task.dueDate}</p>
                          </div>
                        ))}
                    </>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        <button
          onClick={handleCircularThemeToggle}
          aria-label="Toggle Theme"
          className="p-2 text-muted-foreground hover:text-foreground rounded-xl hover:bg-muted/70 transition-colors"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-accent" /> : <Moon className="w-4 h-4 text-primary" />}
        </button>

        <Button
          size="sm"
          icon={<Plus className="w-3.5 h-3.5" />}
          onClick={onOpenQuickActions}
          className="hidden sm:inline-flex"
        >
          Quick Add
        </Button>

        {onOpenProfile && (
          <button
            onClick={onOpenProfile}
            aria-label="Open profile"
            className="w-8 h-8 rounded-full bg-primary/15 border border-primary/35 flex items-center justify-center overflow-hidden hover:ring-2 hover:ring-primary/40 transition-all shrink-0"
          >
            {user?.avatar ? (
              <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              <User className="w-4 h-4 text-primary" />
            )}
          </button>
        )}
      </div>
    </header>
  );
};
