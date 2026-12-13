import React from 'react';
import { motion } from 'motion/react';
import {
  LayoutDashboard,
  BookOpen,
  FileText,
  Calendar,
  CheckSquare,
  GraduationCap,
  Timer,
  Sparkles,
  BarChart3,
  Settings,
  ChevronRight,
  ChevronLeft,
  Flame,
  LogOut,
  User,
} from 'lucide-react';
import { ViewType } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useStudyData } from '../../context/StudyDataContext';
import { cn } from '../../lib/utils';
import { sound } from '../../lib/sound';

interface SidebarProps {
  currentView: ViewType;
  onNavigate: (view: ViewType) => void;
  isOpen: boolean;
  onClose: () => void;
  onOpenProfile: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onNavigate,
  isOpen,
  onClose,
  onOpenProfile,
  isCollapsed = false,
  onToggleCollapse,
}) => {
  const { user, logout } = useAuth();
  const { tasks, exams, notes } = useStudyData();

  const pendingTasksCount = tasks.filter(t => t.status !== 'completed').length;
  const upcomingExamsCount = exams.length;

  const navGroups: {
    group: string;
    items: { id: ViewType; label: string; icon: React.ReactNode; badge?: number | string }[];
  }[] = [
    {
      group: 'Learn',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
        { id: 'subjects', label: 'My Subjects', icon: <BookOpen className="w-4 h-4" /> },
        { id: 'notes', label: 'Smart Notes', icon: <FileText className="w-4 h-4" />, badge: notes.length || undefined },
        { id: 'ai', label: 'AI Assistant', icon: <Sparkles className="w-4 h-4" />, badge: 'AI' },
      ],
    },
    {
      group: 'Plan',
      items: [
        { id: 'timetable', label: 'Timetable', icon: <Calendar className="w-4 h-4" /> },
        { id: 'tasks', label: 'Tasks', icon: <CheckSquare className="w-4 h-4" />, badge: pendingTasksCount || undefined },
        { id: 'exams', label: 'Exam Planner', icon: <GraduationCap className="w-4 h-4" />, badge: upcomingExamsCount || undefined },
      ],
    },
    {
      group: 'Perform',
      items: [
        { id: 'focus', label: 'Focus Mode', icon: <Timer className="w-4 h-4" /> },
        { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="w-4 h-4" /> },
        { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
      ],
    },
  ];

  const handleSelect = (view: ViewType) => {
    sound.playTick();
    onNavigate(view);
    onClose();
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-[#05060A]/60 z-30 lg:hidden backdrop-blur-sm transition-opacity"
          onClick={onClose}
        />
      )}

      <motion.aside
        animate={{ width: isCollapsed ? 76 : 256 }}
        transition={{ type: 'spring', stiffness: 320, damping: 32 }}
        className={cn(
          'fixed top-0 bottom-0 left-0 z-40 apple-glass border-r border-border flex flex-col lg:translate-x-0 transition-transform duration-200',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Brand / Logo */}
        <div
          className={cn(
            'h-16 flex items-center border-b border-border/70 shrink-0 transition-all',
            isCollapsed ? 'justify-center px-2' : 'justify-between px-5'
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-primary/15 border border-primary/50 shadow-hud-cyan flex items-center justify-center shrink-0">
              <span className="font-heading font-bold text-xs tracking-tight text-hud-gradient">
                S•
              </span>
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <h1 className="font-heading font-bold text-sm tracking-tight text-foreground truncate">
                  AI StudyOS
                </h1>
                <p className="text-[10px] font-mono text-primary/80 tracking-wide">Command HUD</p>
              </div>
            )}
          </div>

          {onToggleCollapse && !isCollapsed && (
            <button
              onClick={onToggleCollapse}
              className="hidden lg:flex p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        {onToggleCollapse && isCollapsed && (
          <div className="hidden lg:flex justify-center pt-2.5 pb-1">
            <button
              onClick={onToggleCollapse}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Navigation list with shared layoutId active pill */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
          {navGroups.map(section => (
            <div key={section.group} className="space-y-1">
              {!isCollapsed && (
                <div className="px-3 pb-1 text-[10px] font-mono font-semibold uppercase tracking-widest text-muted-foreground/70">
                  {section.group}
                </div>
              )}
              {section.items.map(item => {
                const isActive = currentView === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelect(item.id)}
                    title={isCollapsed ? item.label : undefined}
                    className={cn(
                      'relative w-full flex items-center rounded-xl text-xs font-medium transition-colors duration-150 group',
                      isCollapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2',
                      isActive ? 'text-foreground font-semibold' : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="sidebar-active-pill"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                        className="absolute inset-0 rounded-xl bg-primary/15 border border-primary/35 shadow-hud-cyan/40"
                      />
                    )}
                    {!isActive && (
                      <span className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 bg-primary/5 border border-primary/15 transition-opacity duration-150" />
                    )}

                    <div className="relative z-10 flex items-center gap-2.5 min-w-0">
                      <motion.span
                        whileHover={{ scale: 1.12, rotate: 3 }}
                        transition={{ duration: 0.14 }}
                        className={cn(
                          'shrink-0',
                          isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-primary'
                        )}
                      >
                        {item.icon}
                      </motion.span>
                      {!isCollapsed && <span className="truncate">{item.label}</span>}
                    </div>

                    {!isCollapsed && item.badge !== undefined && (
                      <span
                        className={cn(
                          'relative z-10 text-[10px] px-2 py-0.5 rounded-full font-mono transition-colors shrink-0',
                          item.badge === 'AI'
                            ? 'bg-accent/20 text-accent border border-accent/35 font-semibold'
                            : isActive
                            ? 'bg-primary/25 text-foreground'
                            : 'bg-muted text-muted-foreground'
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Streak widget */}
        {!isCollapsed && (
          <div className="p-3 mx-3 mb-3 bg-card/70 border border-border rounded-2xl space-y-2 shadow-subtle">
            <div className="flex items-center justify-between">
              <span className="text-xs text-foreground/90 flex items-center gap-1.5 font-medium">
                <motion.span
                  animate={{ scale: [1, 1.15, 1] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                  className="inline-flex"
                >
                  <Flame className="w-3.5 h-3.5 text-accent fill-accent/40" />
                </motion.span>
                Study Streak
              </span>
              <span className="text-xs font-bold text-foreground font-mono">
                {user?.streak || 1} Days
              </span>
            </div>
            <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-gradient-to-r from-primary to-accent h-full rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, ((user?.streak || 1) / 30) * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* User profile footer */}
        <div className="p-3 border-t border-border/70">
          <div
            onClick={onOpenProfile}
            title={isCollapsed ? user?.name || 'Profile' : undefined}
            className={cn(
              'flex items-center p-2 rounded-xl hover:bg-muted/70 cursor-pointer transition-colors group',
              isCollapsed ? 'justify-center' : 'justify-between'
            )}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-primary/15 border border-primary/35 flex items-center justify-center text-foreground font-semibold text-xs overflow-hidden shrink-0">
                {user?.avatar ? (
                  <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                ) : (
                  <User className="w-4 h-4 text-primary" />
                )}
              </div>
              {!isCollapsed && (
                <div className="min-w-0">
                  <p className="text-xs font-medium text-foreground truncate">{user?.name || 'Student'}</p>
                  <p className="text-[10px] text-muted-foreground truncate">{user?.major || 'Undergraduate'}</p>
                </div>
              )}
            </div>
            {!isCollapsed && (
              <ChevronRight className="w-4 h-4 text-muted-foreground/60 group-hover:text-foreground transition-colors shrink-0" />
            )}
          </div>

          {!isCollapsed && (
            <div className="mt-1 flex items-center justify-between px-2 pt-1">
              <button
                onClick={logout}
                className="text-[11px] text-muted-foreground hover:text-danger flex items-center gap-1 transition-colors"
              >
                <LogOut className="w-3 h-3" />
                Sign Out
              </button>
              <span className="text-[10px] font-mono text-primary/70">HUD v3.0</span>
            </div>
          )}
        </div>
      </motion.aside>
    </>
  );
};
