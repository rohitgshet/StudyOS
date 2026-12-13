import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { useStudyData } from '../../context/StudyDataContext';
import { useTheme } from '../../context/ThemeContext';
import { Button } from '../common/Button';
import { Interactive3DCore } from '../common/Interactive3DCore';

const FocusOrbScene = lazy(() => import('../three/FocusOrbScene'));
import { useToast } from '../common/Toast';
import { sound } from '../../lib/sound';
import {
  Timer,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  CloudRain,
  Radio,
  Waves,
} from 'lucide-react';
import { formatDate } from '../../lib/utils';
import confetti from 'canvas-confetti';

type SessionType = 'pomodoro' | 'short_break' | 'long_break' | 'custom';

export const FocusModeView: React.FC = () => {
  const { subjects, tasks, focusSessions, logFocusSession } = useStudyData();
  const { reduceEffects } = useTheme();
  const toast = useToast();

  const [sessionType, setSessionType] = useState<SessionType>('pomodoro');
  const [customMinutes, setCustomMinutes] = useState<number>(50);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(subjects[0]?.id || '');
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');

  const durations: Record<SessionType, number> = {
    pomodoro: 25 * 60,
    short_break: 5 * 60,
    long_break: 15 * 60,
    custom: customMinutes * 60,
  };

  const [timeLeft, setTimeLeft] = useState<number>(durations.pomodoro);
  const [isActive, setIsActive] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const [ambientSound, setAmbientSound] = useState<'off' | 'rain' | 'whitenoise' | 'binaural'>('off');
  const [volume, setVolume] = useState<number>(0.2);

  const containerRef = useRef<HTMLDivElement>(null);

  const handleSelectSessionType = (type: SessionType) => {
    setIsActive(false);
    setSessionType(type);
    setTimeLeft(durations[type]);
  };

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;

    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isActive) {
      setIsActive(false);
      sound.playTimerComplete();
      sound.stopAmbient();
      setAmbientSound('off');

      try {
        confetti({ particleCount: 70, spread: 70, origin: { y: 0.6 } });
      } catch {}

      const durationMins = Math.round(durations[sessionType] / 60);

      if (sessionType === 'pomodoro' || sessionType === 'custom') {
        logFocusSession({
          durationMinutes: durationMins,
          type: sessionType,
          subjectId: selectedSubjectId || undefined,
          taskId: selectedTaskId || undefined,
          notes: 'Focused study block',
        });
        toast.success(`Completed ${durationMins}m focus session`);
      } else {
        toast.info('Break completed! Ready for another study block?');
      }

      setTimeLeft(durations[sessionType]);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive, timeLeft, sessionType]);

  useEffect(() => {
    if (ambientSound === 'off') {
      sound.stopAmbient();
    } else {
      sound.startAmbient(ambientSound as 'rain' | 'whitenoise' | 'binaural', volume);
    }
    return () => {
      sound.stopAmbient();
    };
  }, [ambientSound]);

  const handleVolumeChange = (newVol: number) => {
    setVolume(newVol);
    sound.setAmbientVolume(newVol);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const timeFormatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const totalDur = Math.max(1, durations[sessionType]);
  const progressPercent = ((totalDur - timeLeft) / totalDur) * 100;

  const todayStr = new Date().toISOString().split('T')[0];
  const todaySessions = focusSessions.filter(s => s.completedAt.startsWith(todayStr));
  const todayMinutes = todaySessions.reduce((acc, s) => acc + s.durationMinutes, 0);

  return (
    <div
      ref={containerRef}
      className={`space-y-6 max-w-7xl mx-auto pb-12 animate-fade-in ${
        isFullscreen ? 'fixed inset-0 z-50 bg-background p-8 overflow-y-auto' : ''
      }`}
    >
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Timer className="w-5 h-5 text-primary" />
            Focus Mode
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Calm, distraction-free Pomodoro timer with synthesized ambient soundscapes.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          icon={isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          onClick={toggleFullscreen}
          className="self-start sm:self-auto"
        >
          {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
        </Button>
      </div>

      {/* Main Focus Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Timer Core (8 Cols) */}
        <div className="lg:col-span-8 apple-glass-card rounded-[24px] p-8 sm:p-10 flex flex-col items-center justify-center relative overflow-hidden space-y-7">
          {/* Session Mode Selector */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 p-1.5 bg-muted/70 border border-border rounded-full">
            {[
              { id: 'pomodoro' as const, label: 'Focus (25m)' },
              { id: 'short_break' as const, label: 'Short Break (5m)' },
              { id: 'long_break' as const, label: 'Long Break (15m)' },
              { id: 'custom' as const, label: `Custom (${customMinutes}m)` },
            ].map(m => (
              <button
                key={m.id}
                onClick={() => handleSelectSessionType(m.id)}
                className={`px-4 py-1.5 text-xs font-semibold rounded-full transition-all ${
                  sessionType === m.id
                    ? 'bg-[#252522] text-[#F7F5F0] dark:bg-[#B3B69A] dark:text-[#111210] shadow-subtle'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {sessionType === 'custom' && !isActive && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground animate-fade-in">
              <span>Custom duration:</span>
              <input
                type="number"
                min={5}
                max={180}
                value={customMinutes}
                onChange={e => {
                  const val = Math.max(5, Math.min(180, Number(e.target.value) || 25));
                  setCustomMinutes(val);
                  setTimeLeft(val * 60);
                }}
                className="w-16 bg-card border border-border rounded-lg px-2 py-1 text-center font-mono text-foreground outline-none focus:border-primary"
              />
              <span>mins</span>
            </div>
          )}

          {/* Circular Timer Ring with Audio-Reactive 3D Focus Orb */}
          <div className="relative flex items-center justify-center">
            <div className="absolute inset-0 flex items-center justify-center opacity-70">
              {reduceEffects ? (
                <Interactive3DCore size={220} active={isActive} />
              ) : (
                <Suspense fallback={<Interactive3DCore size={220} active={isActive} />}>
                  <FocusOrbScene isActive={isActive} ambientSound={ambientSound} />
                </Suspense>
              )}
            </div>
            <svg className="relative z-10 w-72 h-72 sm:w-80 sm:h-80 -rotate-90 transform pointer-events-none" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r="44"
                className="text-muted stroke-current"
                strokeWidth="3.5"
                fill="transparent"
              />
              <circle
                cx="50"
                cy="50"
                r="44"
                className="text-primary stroke-current transition-all duration-150"
                strokeWidth="3.5"
                strokeDasharray="276.46"
                strokeDashoffset={276.46 - (276.46 * progressPercent) / 100}
                strokeLinecap="round"
                fill="transparent"
              />
            </svg>

            <div className="absolute z-10 flex flex-col items-center justify-center text-center pointer-events-none">
              <span className="text-6xl sm:text-7xl font-bold font-mono tracking-tighter text-foreground">
                {timeFormatted}
              </span>
              <span className="text-[11px] uppercase tracking-widest text-muted-foreground font-mono mt-1.5">
                {isActive ? 'Session in progress' : 'Ready to focus'}
              </span>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-3">
            <Button
              size="lg"
              variant={isActive ? 'secondary' : 'primary'}
              icon={isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              onClick={() => setIsActive(!isActive)}
              className="px-8"
            >
              {isActive ? 'Pause' : 'Start Focus'}
            </Button>

            <Button
              variant="outline"
              size="lg"
              icon={<RotateCcw className="w-4 h-4" />}
              onClick={() => {
                setIsActive(false);
                setTimeLeft(durations[sessionType]);
              }}
              title="Reset Timer"
            >
              Reset
            </Button>
          </div>

          {/* Subject & Task Selector */}
          <div className="w-full max-w-md pt-5 border-t border-border/70 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-muted-foreground mb-1">Subject</label>
              <select
                value={selectedSubjectId}
                onChange={e => setSelectedSubjectId(e.target.value)}
                className="w-full bg-card/80 dark:bg-white/[0.04] border border-border text-foreground rounded-xl px-3 py-2 outline-none"
              >
                <option value="">General Study</option>
                {subjects.map(s => (
                  <option key={s.id} value={s.id}>{s.code}: {s.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-muted-foreground mb-1">Linked Task</label>
              <select
                value={selectedTaskId}
                onChange={e => setSelectedTaskId(e.target.value)}
                className="w-full bg-card/80 dark:bg-white/[0.04] border border-border text-foreground rounded-xl px-3 py-2 outline-none"
              >
                <option value="">None (Free study)</option>
                {tasks.filter(t => t.status !== 'completed').map(t => (
                  <option key={t.id} value={t.id}>{t.title}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Right Ambient Audio & Session Log (4 Cols) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="apple-glass-card rounded-[20px] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-primary" />
                <h3 className="font-heading text-sm font-semibold text-foreground">Ambient Audio</h3>
              </div>
              {ambientSound !== 'off' && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/20 text-foreground font-mono">
                  Active
                </span>
              )}
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Synthesized directly in-browser via Web Audio API for uninterrupted focus.
            </p>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <button
                onClick={() => setAmbientSound(ambientSound === 'rain' ? 'off' : 'rain')}
                className={`p-3 rounded-2xl border flex items-center gap-2 transition-all ${
                  ambientSound === 'rain'
                    ? 'border-primary bg-primary/15 text-foreground font-semibold'
                    : 'border-border bg-card/50 hover:bg-card text-foreground'
                }`}
              >
                <CloudRain className="w-4 h-4 text-primary" />
                Rain
              </button>

              <button
                onClick={() => setAmbientSound(ambientSound === 'binaural' ? 'off' : 'binaural')}
                className={`p-3 rounded-2xl border flex items-center gap-2 transition-all ${
                  ambientSound === 'binaural'
                    ? 'border-primary bg-primary/15 text-foreground font-semibold'
                    : 'border-border bg-card/50 hover:bg-card text-foreground'
                }`}
              >
                <Waves className="w-4 h-4 text-accent" />
                Binaural
              </button>

              <button
                onClick={() => setAmbientSound(ambientSound === 'whitenoise' ? 'off' : 'whitenoise')}
                className={`p-3 rounded-2xl border flex items-center gap-2 transition-all ${
                  ambientSound === 'whitenoise'
                    ? 'border-primary bg-primary/15 text-foreground font-semibold'
                    : 'border-border bg-card/50 hover:bg-card text-foreground'
                }`}
              >
                <Radio className="w-4 h-4 text-success" />
                White Noise
              </button>

              <button
                onClick={() => setAmbientSound('off')}
                className={`p-3 rounded-2xl border flex items-center gap-2 transition-all ${
                  ambientSound === 'off'
                    ? 'border-border bg-muted text-muted-foreground'
                    : 'border-border bg-card/50 hover:bg-card text-foreground'
                }`}
              >
                <VolumeX className="w-4 h-4 text-muted-foreground" />
                Mute
              </button>
            </div>

            {ambientSound !== 'off' && (
              <div className="pt-2 border-t border-border/70 space-y-1.5">
                <div className="flex justify-between text-[11px] text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Volume2 className="w-3 h-3" /> Volume
                  </span>
                  <span className="font-mono">{Math.round(volume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.05"
                  max="0.8"
                  step="0.05"
                  value={volume}
                  onChange={e => handleVolumeChange(Number(e.target.value))}
                  className="w-full accent-primary cursor-pointer"
                />
              </div>
            )}
          </div>

          <div className="apple-glass-card rounded-[20px] p-6 space-y-3.5">
            <h3 className="font-heading text-sm font-semibold text-foreground">Session Progress</h3>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="p-3.5 bg-muted/50 rounded-2xl border border-border">
                <span className="text-2xl font-bold font-mono text-foreground">{todayMinutes}m</span>
                <p className="text-[11px] text-muted-foreground mt-0.5">Focused Today</p>
              </div>
              <div className="p-3.5 bg-muted/50 rounded-2xl border border-border">
                <span className="text-2xl font-bold font-mono text-success">{todaySessions.length}</span>
                <p className="text-[11px] text-muted-foreground mt-0.5">Sessions Done</p>
              </div>
            </div>

            <div className="space-y-2 pt-2 max-h-48 overflow-y-auto">
              {focusSessions.slice(0, 4).map(session => {
                const sub = subjects.find(s => s.id === session.subjectId);
                return (
                  <div
                    key={session.id}
                    className="p-2.5 rounded-xl bg-card/50 border border-border/70 text-xs flex items-center justify-between"
                  >
                    <div>
                      <span className="font-semibold text-foreground">
                        {session.durationMinutes}m {session.type.replace('_', ' ')}
                      </span>
                      <p className="text-[10px] text-muted-foreground">
                        {sub?.code || 'General'}
                      </p>
                    </div>
                    <span className="text-[10px] font-mono text-muted-foreground">
                      {formatDate(session.completedAt)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
