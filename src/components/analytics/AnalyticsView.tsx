import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { useStudyData } from '../../context/StudyDataContext';
import { useAuth } from '../../context/AuthContext';
import { analyzeTopicPerformance } from '../../lib/learningEngine';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { useToast } from '../common/Toast';
import {
  BarChart3,
  Clock,
  CheckCircle2,
  Flame,
  Calendar,
  Award,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';

export const AnalyticsView: React.FC = () => {
  const {
    focusSessions,
    tasks,
    subjects,
    quizAttempts,
    weakTopicThreshold,
    setWeakTopicThreshold,
    regenerateStudyPlan,
  } = useStudyData();
  const { user } = useAuth();
  const toast = useToast();

  const topicPerformance = useMemo(
    () => analyzeTopicPerformance(quizAttempts, weakTopicThreshold),
    [quizAttempts, weakTopicThreshold]
  );
  const weakAreasCount = topicPerformance.filter(t => t.isWeakArea).length;

  const totalFocusMinutes = useMemo(() => {
    return focusSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  }, [focusSessions]);

  const totalFocusHours = (totalFocusMinutes / 60).toFixed(1);
  const averageSessionMins = focusSessions.length > 0 ? Math.round(totalFocusMinutes / focusSessions.length) : 0;

  const completedTasks = tasks.filter(t => t.status === 'completed').length;
  const taskCompletionRate = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

  const weeklyData = useMemo(() => {
    const days: { day: string; date: string; minutes: number }[] = [];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const dateStr = d.toISOString().split('T')[0];
      const dayName = dayNames[d.getDay()];

      const dayMins = focusSessions
        .filter(s => s.completedAt.startsWith(dateStr))
        .reduce((acc, s) => acc + s.durationMinutes, 0);

      days.push({
        day: dayName,
        date: dateStr,
        minutes: dayMins,
      });
    }
    return days;
  }, [focusSessions]);

  const maxWeeklyMins = Math.max(...weeklyData.map(d => d.minutes), 60);

  const subjectDistribution = useMemo(() => {
    const map = new Map<string, number>();

    focusSessions.forEach(s => {
      const key = s.subjectId || 'general';
      map.set(key, (map.get(key) || 0) + s.durationMinutes);
    });

    return Array.from(map.entries()).map(([subId, mins]) => {
      const subject = subjects.find(s => s.id === subId);
      return {
        id: subId,
        name: subject ? `${subject.code}: ${subject.name}` : 'General Study',
        color: subject?.color || '#A3A68B',
        minutes: mins,
        hours: (mins / 60).toFixed(1),
        percentage: totalFocusMinutes > 0 ? Math.round((mins / totalFocusMinutes) * 100) : 0,
      };
    });
  }, [focusSessions, subjects, totalFocusMinutes]);

  const heatmapDays = useMemo(() => {
    const days: { date: string; count: number }[] = [];
    for (let i = 27; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const dateStr = d.toISOString().split('T')[0];
      const count = focusSessions.filter(s => s.completedAt.startsWith(dateStr)).length;
      days.push({ date: dateStr, count });
    }
    return days;
  }, [focusSessions]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-fade-in">
      <div>
        <h1 className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-primary" />
          Academic Productivity & Trends
        </h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Real metrics on study hours, subject allocation, and daily consistency.
        </p>
      </div>

      {/* 4 Stat Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="apple-glass-card p-5 rounded-[20px] space-y-2">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Total Focus Hours</span>
            <Clock className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-bold font-mono text-foreground">
            {totalFocusHours} <span className="text-xs font-normal text-muted-foreground">hours</span>
          </div>
          <p className="text-[11px] text-muted-foreground">
            {focusSessions.length} logged sessions
          </p>
        </div>

        <div className="apple-glass-card p-5 rounded-[20px] space-y-2">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Task Completion</span>
            <CheckCircle2 className="w-4 h-4 text-success" />
          </div>
          <div className="text-2xl font-bold font-mono text-foreground">
            {taskCompletionRate}%
          </div>
          <p className="text-[11px] text-muted-foreground">
            {completedTasks} of {tasks.length} tasks completed
          </p>
        </div>

        <div className="apple-glass-card p-5 rounded-[20px] space-y-2">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Study Streak</span>
            <Flame className="w-4 h-4 text-accent fill-accent/40" />
          </div>
          <div className="text-2xl font-bold font-mono text-foreground">
            {user?.streak || 1} Days
          </div>
          <p className="text-[11px] text-muted-foreground">
            Consistent daily learning
          </p>
        </div>

        <div className="apple-glass-card p-5 rounded-[20px] space-y-2">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Avg Session Length</span>
            <Award className="w-4 h-4 text-accent" />
          </div>
          <div className="text-2xl font-bold font-mono text-foreground">
            {averageSessionMins} <span className="text-xs font-normal text-muted-foreground">mins</span>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Concentration interval
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 apple-glass-card rounded-[20px] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-heading text-sm font-semibold text-foreground">Daily Focus Time (Last 7 Days)</h3>
              <p className="text-xs text-muted-foreground">Minutes studied per day</p>
            </div>
            <span className="text-xs font-mono text-foreground font-medium">
              Goal: {user?.studyGoalMinutesPerDay || 180}m/day
            </span>
          </div>

          <div className="h-64 pt-8 flex items-end justify-between gap-4">
            {weeklyData.map(d => {
              const heightPercent = Math.max(8, Math.round((d.minutes / maxWeeklyMins) * 100));
              const isGoalMet = d.minutes >= (user?.studyGoalMinutesPerDay || 180);

              return (
                <div key={d.date} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                  <span className="text-[10px] font-mono text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                    {d.minutes}m
                  </span>
                  <motion.div
                    initial={{ height: 0 }}
                    whileInView={{ height: `${heightPercent}%` }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ type: 'spring', stiffness: 210, damping: 24 }}
                    className={`w-full max-w-[38px] rounded-t-xl ${
                      isGoalMet ? 'bg-success shadow-hud-cyan/30' : 'bg-primary'
                    }`}
                  />
                  <div className="text-center pt-1.5">
                    <span className="text-xs font-bold font-mono text-foreground block">
                      {d.day}
                    </span>
                    <span className="text-[9px] text-muted-foreground block">
                      {d.date.substring(5)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 apple-glass-card rounded-[20px] p-6 space-y-4">
          <h3 className="font-heading text-sm font-semibold text-foreground">Subject Time Allocation</h3>

          {subjectDistribution.length === 0 ? (
            <p className="text-xs text-muted-foreground">No focus sessions logged yet.</p>
          ) : (
            <div className="space-y-4">
              {subjectDistribution.map(item => (
                <div key={item.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground truncate pr-2">{item.name}</span>
                    <span className="font-mono text-muted-foreground shrink-0">{item.hours}h ({item.percentage}%)</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${item.percentage}%`, backgroundColor: item.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Consistency Heatmap */}
      <div className="apple-glass-card rounded-[20px] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            <h3 className="font-heading text-sm font-semibold text-foreground">Study Consistency Heatmap (Past 4 Weeks)</h3>
          </div>
          <span className="text-xs text-muted-foreground font-mono">
            {heatmapDays.filter(d => d.count > 0).length} of 28 Active Days
          </span>
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          {heatmapDays.map(d => {
            let bg = 'bg-muted/70 text-muted-foreground';
            if (d.count === 1) bg = 'bg-primary/30 text-foreground font-bold';
            else if (d.count === 2) bg = 'bg-primary/65 text-foreground font-bold';
            else if (d.count >= 3) bg = 'bg-primary text-primary-foreground font-bold';

            return (
              <div
                key={d.date}
                className={`w-7 h-7 rounded-lg ${bg} flex items-center justify-center text-[10px] font-mono hover:scale-110 transition-transform cursor-pointer border border-border/50`}
                title={`${d.date}: ${d.count} study sessions`}
              >
                {d.count > 0 ? d.count : ''}
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-end gap-2 text-[10px] text-muted-foreground pt-1">
          <span>Less</span>
          <div className="w-3 h-3 rounded bg-muted/70" />
          <div className="w-3 h-3 rounded bg-primary/30" />
          <div className="w-3 h-3 rounded bg-primary/65" />
          <div className="w-3 h-3 rounded bg-primary" />
          <span>More</span>
        </div>
      </div>

      {/* Synopsis Learning Engine: Quiz Performance & Weak-Area Identification */}
      <div className="apple-glass-card rounded-[20px] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-heading text-sm font-semibold text-foreground flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-accent" />
              Quiz Performance & Weak-Area Diagnostics
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Topics scoring below <span className="font-mono font-semibold text-foreground">{weakTopicThreshold}%</span> are flagged for adaptive revision ({weakAreasCount} flagged).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-muted-foreground">Threshold:</span>
              <input
                type="range"
                min={40}
                max={85}
                step={5}
                value={weakTopicThreshold}
                onChange={e => setWeakTopicThreshold(Number(e.target.value))}
                className="w-24 accent-primary cursor-pointer"
              />
              <span className="font-mono font-semibold text-foreground">{weakTopicThreshold}%</span>
            </div>

            <Button
              size="sm"
              variant="secondary"
              icon={<Sparkles className="w-3.5 h-3.5 text-accent" />}
              onClick={() => {
                const plan = regenerateStudyPlan();
                toast.success(`Generated ${plan.length}-session Adaptive Study Plan`);
              }}
            >
              Update Study Plan
            </Button>
          </div>
        </div>

        {topicPerformance.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground border border-dashed border-border rounded-2xl">
            No quiz attempts recorded yet. Take a Practice Quiz in the AI Study Assistant and click "Save Score" to track topic mastery.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {topicPerformance.map(item => (
              <div
                key={item.topic}
                className="p-4 rounded-2xl border border-border bg-card/60 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground truncate">{item.topic}</p>
                  <p className="text-[11px] text-muted-foreground font-mono mt-0.5">
                    {item.attemptsCount} {item.attemptsCount === 1 ? 'attempt' : 'attempts'} • Last: {item.lastPercentage}%
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-bold font-mono text-foreground">{item.averagePercentage}%</span>
                  <Badge
                    variant={item.isWeakArea ? 'danger' : 'success'}
                    size="sm"
                    className={item.isWeakArea ? 'animate-pulse shadow-hud-crimson/40' : ''}
                  >
                    {item.isWeakArea ? 'Weak Area' : 'On Track'}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
