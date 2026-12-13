import React, { useMemo, lazy, Suspense } from 'react';
import { motion } from 'motion/react';
import confetti from 'canvas-confetti';
import {
  Calendar,
  Clock,
  CheckCircle2,
  FileText,
  Timer,
  ArrowRight,
  Plus,
  GraduationCap,
  Sparkles,
  Flame,
  BarChart3,
} from 'lucide-react';
import { ViewType, Task } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useStudyData } from '../../context/StudyDataContext';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { Interactive3DCore } from '../common/Interactive3DCore';
import { Tilt3DCard } from '../common/Tilt3DCard';
import { GlowCard, CountUp, StaggerChildren, StaggerItem, MagneticButton } from '../motion';
import { formatDate, getRelativeTimeString, formatTime } from '../../lib/utils';

const MasteryCoreScene = lazy(() => import('../three/MasteryCoreScene'));

interface DashboardViewProps {
  onNavigate: (view: ViewType) => void;
  onOpenQuickActions: (tab?: 'task' | 'note' | 'focus') => void;
}

const MiniSparkline: React.FC<{ values: number[]; color: string }> = ({ values, color }) => {
  const max = Math.max(1, ...values);
  const pts = values
    .map((v, i) => {
      const x = (i / Math.max(1, values.length - 1)) * 72;
      const y = 20 - (v / max) * 16;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg width="72" height="22" viewBox="0 0 72 22" className="overflow-visible shrink-0">
      <motion.polyline
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts}
        initial={{ pathLength: 0, opacity: 0.4 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.65, ease: 'easeOut' }}
      />
    </svg>
  );
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onOpenQuickActions,
}) => {
  const { user } = useAuth();
  const { reduceEffects } = useTheme();
  const {
    subjects,
    tasks,
    timetable,
    exams,
    notes,
    focusSessions,
    studyPlan,
    toggleTaskStatus,
    regenerateStudyPlan,
    updateStudyPlanStatus,
  } = useStudyData();

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
  const todayDayName = daysOfWeek[new Date().getDay()];

  const todayClasses = timetable
    .filter(c => c.day === todayDayName)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const activeOrUpcomingClass = todayClasses.find(c => {
    const [endH, endM] = c.endTime.split(':').map(Number);
    return currentMinutes <= endH * 60 + endM;
  });

  const todayStr = new Date().toISOString().split('T')[0];
  const todayFocusMinutes = focusSessions
    .filter(s => s.completedAt.startsWith(todayStr))
    .reduce((acc, s) => acc + s.durationMinutes, 0);

  const totalFocusHours = useMemo(() => {
    const totalMins = focusSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
    return Number((totalMins / 60).toFixed(1));
  }, [focusSessions]);

  const dailyGoal = user?.studyGoalMinutesPerDay || 180;
  const focusGoalPercent = Math.min(100, Math.round((todayFocusMinutes / dailyGoal) * 100));

  const completedTasksCount = tasks.filter(t => t.status === 'completed').length;
  const upcomingTasks = [...tasks]
    .filter(t => t.status !== 'completed')
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 5);

  const upcomingExams = [...exams]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 3);

  const recentNotes = [...notes]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 4);

  const weeklyActivity = useMemo(() => {
    const days: { label: string; minutes: number; isToday: boolean }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const label = d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2);
      const minutes = focusSessions
        .filter(s => s.completedAt.startsWith(dateStr))
        .reduce((acc, s) => acc + s.durationMinutes, 0);
      days.push({ label, minutes, isToday: i === 0 });
    }
    return days;
  }, [focusSessions]);

  const maxWeeklyMinutes = Math.max(60, ...weeklyActivity.map(d => d.minutes));

  const totalTopics = subjects.reduce((acc, s) => acc + s.syllabusTopics.length, 0);
  const completedTopics = subjects.reduce(
    (acc, s) => acc + s.syllabusTopics.filter(t => t.completed).length,
    0
  );
  const overallMastery = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  const handleToggleTaskWithBurst = (task: Task) => {
    const wasIncomplete = task.status !== 'completed';
    toggleTaskStatus(task.id);
    if (wasIncomplete && !reduceEffects) {
      try {
        confetti({ particleCount: 28, spread: 55, origin: { y: 0.7 } });
      } catch {}
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* 1. Holographic Bento Hero with 3D Mastery Core */}
      <GlowCard accent="cyan" animatedBorder className="p-6 sm:p-7 rounded-[24px]">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-muted-foreground">
              <span className="text-primary">{todayFormatted}</span>
              <span>•</span>
              <span>{user?.university || 'Academic Workspace'}</span>
            </div>
            <h1 className="font-heading text-2xl sm:text-4xl font-bold tracking-tight text-hud-gradient">
              {greeting}, {user?.name?.split(' ')[0] || 'Student'}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-xl">
              You have{' '}
              <span className="text-foreground font-semibold font-mono">{todayClasses.length} classes</span> today,{' '}
              <span className="text-foreground font-semibold font-mono">{upcomingTasks.length} pending tasks</span>, and{' '}
              <span className="text-primary font-semibold font-mono">{overallMastery}%</span> syllabus mastery.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <MagneticButton
                onClick={() => onOpenQuickActions('task')}
                className="px-3.5 py-2 rounded-xl text-xs font-medium border border-border bg-card/70 hover:border-primary/40 text-foreground gap-1.5"
              >
                <Plus className="w-3.5 h-3.5 text-primary" />
                Quick Add
              </MagneticButton>

              <MagneticButton
                onClick={() => onNavigate('focus')}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-primary text-primary-foreground shadow-hud-cyan gap-1.5"
              >
                <Timer className="w-3.5 h-3.5" />
                Start Focus
              </MagneticButton>

              <MagneticButton
                onClick={() => onNavigate('ai')}
                className="px-3.5 py-2 rounded-xl text-xs font-medium bg-accent/15 border border-accent/35 text-accent gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                AI Tutor
              </MagneticButton>
            </div>
          </div>

          <div className="flex items-center justify-center md:justify-end shrink-0">
            {reduceEffects ? (
              <Interactive3DCore
                size={150}
                label={`${overallMastery}% Mastery`}
                sublabel="Click to Focus"
                onClick={() => onNavigate('focus')}
              />
            ) : (
              <Suspense
                fallback={
                  <Interactive3DCore
                    size={150}
                    label={`${overallMastery}% Mastery`}
                    sublabel="Loading 3D Core..."
                    onClick={() => onNavigate('focus')}
                  />
                }
              >
                <MasteryCoreScene
                  masteryPercent={overallMastery}
                  onActivate={() => onNavigate('focus')}
                />
              </Suspense>
            )}
          </div>
        </div>
      </GlowCard>

      {/* 2. Four Interactive 3D-Tilt + Glow KPI Cards with CountUp & Sparklines */}
      <StaggerChildren className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StaggerItem>
          <Tilt3DCard onClick={() => onNavigate('analytics')} className="cursor-pointer rounded-[20px]">
            <GlowCard accent="cyan" className="p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Study Hours</span>
                <div className="w-8 h-8 rounded-xl bg-primary/15 flex items-center justify-center text-primary">
                  <Clock className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-end justify-between gap-2">
                <div className="text-2xl font-bold font-mono text-foreground">
                  <CountUp value={totalFocusHours} decimals={1} suffix="h" />
                </div>
                <MiniSparkline values={weeklyActivity.map(d => d.minutes)} color="#38BDF8" />
              </div>
              <p className="text-[11px] text-muted-foreground">
                <span className="font-mono text-foreground font-medium">{todayFocusMinutes}m</span> logged today
              </p>
            </GlowCard>
          </Tilt3DCard>
        </StaggerItem>

        <StaggerItem>
          <Tilt3DCard onClick={() => onNavigate('tasks')} className="cursor-pointer rounded-[20px]">
            <GlowCard accent="cyan" className="p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Tasks Completed</span>
                <div className="w-8 h-8 rounded-xl bg-success/15 flex items-center justify-center text-success">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-bold font-mono text-foreground">
                <CountUp value={completedTasksCount} />
                <span className="text-xs font-normal text-muted-foreground"> / {tasks.length}</span>
              </div>
              <p className="text-[11px] text-muted-foreground truncate">
                {upcomingTasks[0] ? `Next: ${upcomingTasks[0].title}` : 'All tasks completed'}
              </p>
            </GlowCard>
          </Tilt3DCard>
        </StaggerItem>

        <StaggerItem>
          <Tilt3DCard className="rounded-[20px]">
            <GlowCard accent="gold" className="p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Current Streak</span>
                <div className="w-8 h-8 rounded-xl bg-accent/20 flex items-center justify-center text-accent">
                  <Flame className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-bold font-mono text-foreground">
                <CountUp value={user?.streak || 1} />{' '}
                <span className="text-xs font-normal text-muted-foreground">Days</span>
              </div>
              <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, ((user?.streak || 1) / 30) * 100)}%` }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                  className="bg-gradient-to-r from-primary to-accent h-full rounded-full"
                />
              </div>
            </GlowCard>
          </Tilt3DCard>
        </StaggerItem>

        <StaggerItem>
          <Tilt3DCard onClick={() => onNavigate('exams')} className="cursor-pointer rounded-[20px]">
            <GlowCard accent="crimson" className="p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Upcoming Exams</span>
                <div className="w-8 h-8 rounded-xl bg-danger/15 flex items-center justify-center text-danger">
                  <GraduationCap className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-bold font-mono text-foreground">
                <CountUp value={exams.length} />
              </div>
              <p className="text-[11px] text-muted-foreground truncate">
                {upcomingExams[0] ? `Next: ${upcomingExams[0].title}` : 'No exams scheduled'}
              </p>
            </GlowCard>
          </Tilt3DCard>
        </StaggerItem>
      </StaggerChildren>

      {/* 3. Main Responsive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Section (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          <GlowCard accent="cyan" className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" />
                <h2 className="font-heading text-sm font-semibold text-foreground">Today's Schedule ({todayDayName})</h2>
              </div>
              <Button variant="ghost" size="sm" onClick={() => onNavigate('timetable')} className="text-xs">
                Full Week <ArrowRight className="w-3 h-3 ml-1" />
              </Button>
            </div>

            {todayClasses.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground border border-dashed border-border rounded-2xl">
                No classes scheduled for today.
              </div>
            ) : (
              <div className="space-y-2.5">
                {todayClasses.map(cls => {
                  const subject = subjects.find(s => s.id === cls.subjectId);
                  const isCurrent = activeOrUpcomingClass?.id === cls.id;

                  return (
                    <div
                      key={cls.id}
                      className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all ${
                        isCurrent
                          ? 'border-primary/50 bg-primary/10 shadow-hud-cyan/30'
                          : 'border-border/70 bg-card/50 hover:bg-card'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-1.5 h-10 rounded-full shrink-0"
                          style={{ backgroundColor: subject?.color || '#38BDF8' }}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-foreground truncate">
                              {subject?.code}: {subject?.name}
                            </span>
                            {isCurrent && (
                              <Badge variant="primary" size="sm" className="font-mono animate-pulse">
                                Up Next
                              </Badge>
                            )}
                          </div>
                          <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                            {cls.room} • {cls.faculty} ({cls.type})
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0 pl-3">
                        <span className="text-xs font-mono font-semibold text-foreground">
                          {formatTime(cls.startTime)} - {formatTime(cls.endTime)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </GlowCard>

          <GlowCard accent="cyan" className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-success" />
                <h2 className="font-heading text-sm font-semibold text-foreground">Priority Tasks</h2>
              </div>
              <Button variant="ghost" size="sm" onClick={() => onNavigate('tasks')} className="text-xs">
                All Tasks ({tasks.length}) <ArrowRight className="w-3 h-3 ml-1" />
              </Button>
            </div>

            {upcomingTasks.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground border border-dashed border-border rounded-2xl">
                All assignments completed.
              </div>
            ) : (
              <div className="space-y-2">
                {upcomingTasks.map((t: Task) => {
                  const subject = subjects.find(s => s.id === t.subjectId);
                  const isUrgent = t.priority === 'urgent' || t.priority === 'high';

                  return (
                    <div
                      key={t.id}
                      className="flex items-center justify-between p-3.5 rounded-2xl border border-border/70 bg-card/50 hover:border-primary/40 transition-colors group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={t.status === 'completed'}
                          onChange={() => handleToggleTaskWithBurst(t)}
                          className="w-4 h-4 rounded-md border-border cursor-pointer accent-primary"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-foreground truncate">{t.title}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            {subject && (
                              <span
                                className="text-[10px] font-mono px-2 py-0.5 rounded-full border"
                                style={{
                                  backgroundColor: `${subject.color}15`,
                                  color: subject.color,
                                  borderColor: `${subject.color}30`,
                                }}
                              >
                                {subject.code}
                              </span>
                            )}
                            <span className="text-[10px] text-muted-foreground capitalize">{t.category}</span>
                          </div>
                        </div>
                      </div>

                      <Badge variant={isUrgent ? 'danger' : 'default'} size="sm" className="font-mono shrink-0">
                        {getRelativeTimeString(t.dueDate)}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </GlowCard>
        </div>

        {/* Right Section (1 col) */}
        <div className="space-y-6">
          <GlowCard accent="cyan" className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-primary" />
                <h2 className="font-heading text-sm font-semibold text-foreground">Weekly Study Activity</h2>
              </div>
              <span className="text-[11px] font-mono text-primary">{focusGoalPercent}% daily goal</span>
            </div>

            <div className="flex items-end justify-between gap-2 h-28 pt-2">
              {weeklyActivity.map((day, i) => {
                const heightPct = day.minutes > 0 ? Math.max(12, Math.round((day.minutes / maxWeeklyMinutes) * 100)) : 6;
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group">
                    <span className="text-[10px] font-mono text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                      {day.minutes}m
                    </span>
                    <div className="w-full bg-muted/60 rounded-lg h-full flex items-end overflow-hidden p-0.5">
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${heightPct}%` }}
                        transition={{ type: 'spring', stiffness: 220, damping: 24, delay: i * 0.03 }}
                        className={`w-full rounded-md ${
                          day.isToday ? 'bg-accent shadow-hud-gold' : day.minutes > 0 ? 'bg-primary' : 'bg-border/60'
                        }`}
                      />
                    </div>
                    <span className={`text-[10px] font-mono ${day.isToday ? 'font-bold text-foreground' : 'text-muted-foreground'}`}>
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-border/70 flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Daily Goal Progress</span>
              <span className="font-mono font-semibold text-foreground">
                {todayFocusMinutes} / {dailyGoal}m
              </span>
            </div>
          </GlowCard>

          <GlowCard accent="crimson" className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-accent" />
                <h2 className="font-heading text-sm font-semibold text-foreground">Upcoming Exams</h2>
              </div>
              <Button variant="ghost" size="sm" onClick={() => onNavigate('exams')} className="text-xs">
                Plan <ArrowRight className="w-3 h-3 ml-1" />
              </Button>
            </div>

            {upcomingExams.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted-foreground border border-dashed border-border rounded-2xl">
                No upcoming exams registered.
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingExams.map(exam => {
                  const subject = subjects.find(s => s.id === exam.subjectId);
                  const examDate = new Date(exam.date);
                  const today = new Date();
                  today.setHours(0, 0, 0, 0);
                  const diffDays = Math.ceil((examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
                  const masteredCount = exam.topics.filter(t => t.status === 'mastered').length;
                  const readinessPct = exam.topics.length > 0 ? Math.round((masteredCount / exam.topics.length) * 100) : 0;

                  return (
                    <div
                      key={exam.id}
                      onClick={() => onNavigate('exams')}
                      className="p-3.5 rounded-2xl border border-border/70 bg-card/50 hover:border-primary/40 transition-colors cursor-pointer space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span
                            className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border"
                            style={{
                              backgroundColor: `${subject?.color || '#38BDF8'}15`,
                              color: subject?.color || '#38BDF8',
                              borderColor: `${subject?.color || '#38BDF8'}30`,
                            }}
                          >
                            {subject?.code || 'EXAM'}
                          </span>
                          <h3 className="text-xs font-semibold text-foreground mt-1.5 truncate">{exam.title}</h3>
                          <p className="text-[11px] text-muted-foreground">
                            {formatDate(exam.date)} • {formatTime(exam.startTime)}
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          <span className={`text-lg font-bold font-mono ${diffDays <= 7 ? 'text-danger' : 'text-foreground'}`}>
                            {diffDays <= 0 ? 'Today' : `${diffDays}d`}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1 pt-1 border-t border-border/60">
                        <div className="flex justify-between text-[10px] text-muted-foreground">
                          <span>Mastery</span>
                          <span className="font-mono font-medium text-foreground">{readinessPct}%</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-1 overflow-hidden">
                          <div className="bg-primary h-full rounded-full transition-all" style={{ width: `${readinessPct}%` }} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </GlowCard>

          <GlowCard accent="cyan" className="p-6 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" />
                <h2 className="font-heading text-sm font-semibold text-foreground">Quick Notes</h2>
              </div>
              <Button variant="ghost" size="sm" onClick={() => onNavigate('notes')} className="text-xs">
                All <ArrowRight className="w-3 h-3 ml-1" />
              </Button>
            </div>

            {recentNotes.length === 0 ? (
              <div className="py-5 text-center text-xs text-muted-foreground border border-dashed border-border rounded-2xl">
                No notes yet.
              </div>
            ) : (
              <div className="space-y-2">
                {recentNotes.map(n => {
                  const subject = subjects.find(s => s.id === n.subjectId);
                  return (
                    <div
                      key={n.id}
                      onClick={() => onNavigate('notes')}
                      className="p-3 rounded-xl border border-border/60 bg-card/50 hover:bg-card transition-colors cursor-pointer flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-foreground truncate">{n.title}</p>
                        <p className="text-[10px] text-muted-foreground truncate">
                          {subject ? subject.code : 'General'} • {n.tags.slice(0, 2).join(', ')}
                        </p>
                      </div>
                      <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                        {formatDate(n.updatedAt)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <Button
              size="sm"
              variant="secondary"
              className="w-full mt-2"
              icon={<Sparkles className="w-3.5 h-3.5 text-accent" />}
              onClick={() => onNavigate('ai')}
            >
              Ask AI Study Assistant
            </Button>
          </GlowCard>

          <GlowCard accent="gold" className="p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-accent" />
                <h2 className="font-heading text-sm font-semibold text-foreground">Adaptive Study Plan</h2>
              </div>
              <button
                onClick={() => regenerateStudyPlan()}
                className="text-[11px] font-medium text-primary hover:underline"
              >
                {studyPlan.length > 0 ? 'Refresh' : 'Generate'}
              </button>
            </div>

            {studyPlan.filter(p => p.status === 'pending').length === 0 ? (
              <div className="py-5 text-center text-xs text-muted-foreground border border-dashed border-border rounded-2xl space-y-2">
                <p>No active adaptive sessions.</p>
                <Button size="sm" variant="outline" onClick={() => regenerateStudyPlan()}>
                  Generate Personalized Plan
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {studyPlan
                  .filter(p => p.status === 'pending')
                  .slice(0, 3)
                  .map(item => (
                    <div key={item.id} className="p-3 rounded-xl border border-border/70 bg-card/50 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-muted text-foreground">
                          {item.subjectCode} • {item.durationMinutes}m
                        </span>
                        <span className="text-[10px] font-mono text-muted-foreground">{item.scheduledDate}</span>
                      </div>
                      <p className="text-xs font-medium text-foreground truncate">{item.topicTitle}</p>
                      <p className="text-[10px] text-muted-foreground truncate">{item.reason}</p>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          onClick={() => updateStudyPlanStatus(item.id, 'completed')}
                          className="text-[10px] px-2.5 py-1 rounded-lg bg-success/15 text-success font-semibold hover:bg-success/25"
                        >
                          Done
                        </button>
                        <button
                          onClick={() => updateStudyPlanStatus(item.id, 'missed')}
                          className="text-[10px] px-2.5 py-1 rounded-lg bg-danger/10 text-danger font-semibold hover:bg-danger/20"
                        >
                          Missed (Reschedule)
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </GlowCard>
        </div>
      </div>
    </div>
  );
};
