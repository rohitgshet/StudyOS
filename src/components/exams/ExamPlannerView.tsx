import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useStudyData } from '../../context/StudyDataContext';
import { Exam } from '../../types';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { EmptyState } from '../common/EmptyState';
import { useToast } from '../common/Toast';
import {
  GraduationCap,
  Plus,
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Trash2,
  Sparkles,
} from 'lucide-react';
import { formatDate, formatTime, generateId } from '../../lib/utils';
import confetti from 'canvas-confetti';

export const ExamPlannerView: React.FC = () => {
  const { exams, subjects, addExam, updateExam, deleteExam, updateExamTopicStatus } = useStudyData();
  const toast = useToast();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedExam, setSelectedExam] = useState<Exam | null>(exams[0] || null);

  const [formData, setFormData] = useState({
    title: '',
    subjectId: subjects[0]?.id || '',
    date: new Date(Date.now() + 86400000 * 14).toISOString().split('T')[0],
    startTime: '09:00',
    durationMinutes: 120,
    room: 'Hall 200',
    weightagePercent: 30,
    targetScore: 90,
    notes: '',
  });

  const [newTopicInput, setNewTopicInput] = useState('');

  const handleCreateExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) return;

    const created = addExam({
      ...formData,
      topics: [
        { id: 'top_e1', name: 'Core Foundations & Definitions', status: 'mastered' },
        { id: 'top_e2', name: 'Major Theorems & Formula Derivations', status: 'reviewing' },
        { id: 'top_e3', name: 'Past Paper Problems & Edge Cases', status: 'not_started' },
      ],
    });

    toast.success('Exam registered to planner');
    setIsAddModalOpen(false);
    setSelectedExam(created);
  };

  const handleAddTopicToExam = (examId: string) => {
    if (!newTopicInput.trim()) return;
    const exam = exams.find(e => e.id === examId);
    if (!exam) return;

    updateExam(examId, {
      topics: [
        ...exam.topics,
        { id: 'et_' + generateId(), name: newTopicInput.trim(), status: 'not_started' },
      ],
    });
    setNewTopicInput('');
    toast.success('Topic added to checklist');
  };

  const handleDeleteExam = (id: string) => {
    if (confirm('Delete this exam entry?')) {
      deleteExam(id);
      toast.info('Exam removed');
      const remaining = exams.filter(e => e.id !== id);
      setSelectedExam(remaining[0] || null);
    }
  };

  const handleTopicCycle = (examId: string, topicId: string, currentStatus: string) => {
    const nextStatus =
      currentStatus === 'not_started'
        ? 'reviewing'
        : currentStatus === 'reviewing'
        ? 'mastered'
        : 'not_started';

    updateExamTopicStatus(examId, topicId, nextStatus as 'not_started' | 'reviewing' | 'mastered');

    if (nextStatus === 'mastered') {
      try {
        confetti({ particleCount: 30, spread: 50, origin: { y: 0.7 } });
      } catch {}
    }
  };

  // Always read the live exam object from context so topic toggles reflect immediately
  const currentSelectedExam = selectedExam ? exams.find(e => e.id === selectedExam.id) || exams[0] || null : null;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-fade-in">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-accent" />
            Exam Planner & Countdown
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Track countdowns, exam weightage, and topic-by-topic mastery.
          </p>
        </div>

        <Button
          icon={<Plus className="w-4 h-4" />}
          onClick={() => setIsAddModalOpen(true)}
        >
          Add Exam
        </Button>
      </div>

      {exams.length === 0 ? (
        <EmptyState
          icon={<GraduationCap className="w-8 h-8" />}
          title="No exams scheduled"
          description="Register your midterms, finals, or quizzes to track countdowns and topic mastery."
          actionLabel="Schedule Exam"
          onAction={() => setIsAddModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Exams List */}
          <div className="lg:col-span-5 space-y-3">
            <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground px-1">
              Upcoming Exams ({exams.length})
            </h3>

            {exams.map(exam => {
              const subject = subjects.find(s => s.id === exam.subjectId);
              const isSelected = currentSelectedExam?.id === exam.id;

              const examDate = new Date(exam.date);
              const today = new Date();
              today.setHours(0, 0, 0, 0);
              const daysLeft = Math.ceil((examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

              const masteredTopics = exam.topics.filter(t => t.status === 'mastered').length;
              const readiness = exam.topics.length > 0 ? Math.round((masteredTopics / exam.topics.length) * 100) : 0;

              return (
                <div
                  key={exam.id}
                  onClick={() => setSelectedExam(exam)}
                  className={`p-4 rounded-[20px] border cursor-pointer transition-all duration-150 space-y-2.5 ${
                    isSelected
                      ? 'apple-glass border-primary/50 ring-1 ring-primary/25 shadow-card-hover'
                      : 'apple-glass-card hover:border-primary/40'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span
                        className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border"
                        style={{
                          backgroundColor: `${subject?.color || '#A3A68B'}15`,
                          color: subject?.color || '#A3A68B',
                          borderColor: `${subject?.color || '#A3A68B'}30`,
                        }}
                      >
                        {subject?.code || 'EXAM'}
                      </span>
                      <h4 className="font-heading text-sm font-semibold text-foreground mt-1.5">{exam.title}</h4>
                      <p className="text-[11px] text-muted-foreground">
                        {formatDate(exam.date)} at {formatTime(exam.startTime)}
                      </p>
                    </div>

                    <div className="text-right">
                      <motion.span
                        key={daysLeft}
                        initial={{ rotateX: -70, opacity: 0 }}
                        animate={{ rotateX: 0, opacity: 1 }}
                        transition={{ duration: 0.25 }}
                        className={`inline-block px-2.5 py-1 rounded-xl bg-muted/80 border border-border text-xl font-bold font-mono ${daysLeft <= 7 ? 'text-danger shadow-hud-crimson/40' : 'text-primary'}`}
                      >
                        {daysLeft <= 0 ? 'Today!' : `${daysLeft}d`}
                      </motion.span>
                      <p className="text-[10px] text-muted-foreground mt-0.5">remaining</p>
                    </div>
                  </div>

                  <div className="space-y-1 pt-1 border-t border-border/60">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>Topic Mastery</span>
                      <span className="font-mono font-medium text-foreground">{readiness}%</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-primary to-success h-full rounded-full transition-all duration-300"
                        style={{ width: `${readiness}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column: Selected Exam Detail */}
          {currentSelectedExam && (
            <div className="lg:col-span-7 apple-glass-card rounded-[20px] p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-muted/40 border border-border">
                <div className="space-y-1">
                  <span className="text-xs font-mono font-bold text-accent">
                    {subjects.find(s => s.id === currentSelectedExam.subjectId)?.name || 'Course Examination'}
                  </span>
                  <h3 className="font-heading text-lg font-bold text-foreground">{currentSelectedExam.title}</h3>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground pt-1">
                    <span className="flex items-center gap-1 font-mono">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatDate(currentSelectedExam.date)}
                    </span>
                    <span className="flex items-center gap-1 font-mono">
                      <Clock className="w-3.5 h-3.5" />
                      {currentSelectedExam.durationMinutes} mins
                    </span>
                    {currentSelectedExam.room && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {currentSelectedExam.room}
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-right sm:border-l sm:border-border sm:pl-4">
                  <span className="text-xs text-muted-foreground">Weightage</span>
                  <div className="text-lg font-bold font-mono text-foreground">
                    {currentSelectedExam.weightagePercent}% <span className="text-xs font-normal text-muted-foreground">of Grade</span>
                  </div>
                  {currentSelectedExam.targetScore && (
                    <span className="text-[11px] font-mono text-success">
                      Target: {currentSelectedExam.targetScore}%
                    </span>
                  )}
                </div>
              </div>

              {currentSelectedExam.notes && (
                <div className="p-3.5 bg-accent/10 border border-accent/25 rounded-2xl text-xs text-foreground space-y-1">
                  <span className="font-semibold text-foreground block">Exam Instructions & Notes:</span>
                  <p className="text-muted-foreground">{currentSelectedExam.notes}</p>
                </div>
              )}

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-accent" />
                    Topic Mastery Checklist
                  </h4>
                  <span className="text-[11px] text-muted-foreground">Click to cycle status</span>
                </div>

                <div className="space-y-2">
                  {currentSelectedExam.topics.map(topic => {
                    const statusConfig = {
                      mastered: { label: 'Mastered', color: 'bg-success/15 text-success border-success/40 shadow-[0_0_14px_-2px_rgba(52,211,153,0.45)]' },
                      reviewing: { label: 'Reviewing', color: 'bg-accent/20 text-accent border-accent/45 shadow-[0_0_14px_-2px_rgba(245,185,66,0.4)]' },
                      not_started: { label: 'Not Started', color: 'bg-muted text-muted-foreground border-border' },
                    }[topic.status];

                    return (
                      <motion.div
                        key={topic.id}
                        whileTap={{ scale: 0.985 }}
                        onClick={() => handleTopicCycle(currentSelectedExam.id, topic.id, topic.status)}
                        className="flex items-center justify-between p-3.5 rounded-2xl border border-border bg-card/60 hover:bg-card hover:border-primary/40 cursor-pointer transition-colors"
                      >
                        <div className="flex items-center gap-2.5">
                          {topic.status === 'mastered' ? (
                            <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                          ) : topic.status === 'reviewing' ? (
                            <AlertCircle className="w-4 h-4 text-accent shrink-0" />
                          ) : (
                            <HelpCircle className="w-4 h-4 text-muted-foreground shrink-0" />
                          )}
                          <span className="text-xs font-medium text-foreground select-none">{topic.name}</span>
                        </div>

                        <span className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full border ${statusConfig.color}`}>
                          {statusConfig.label}
                        </span>
                      </motion.div>
                    );
                  })}
                </div>

                <div className="flex gap-2 pt-2">
                  <Input
                    placeholder="Add topic to exam revision checklist..."
                    value={newTopicInput}
                    onChange={e => setNewTopicInput(e.target.value)}
                    className="text-xs"
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTopicToExam(currentSelectedExam.id);
                      }
                    }}
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleAddTopicToExam(currentSelectedExam.id)}
                  >
                    Add Topic
                  </Button>
                </div>
              </div>

              <div className="flex justify-between items-center pt-4 border-t border-border/70">
                <Button
                  variant="danger"
                  size="sm"
                  icon={<Trash2 className="w-3.5 h-3.5" />}
                  onClick={() => handleDeleteExam(currentSelectedExam.id)}
                >
                  Delete Exam
                </Button>

                <div className="text-xs text-muted-foreground font-mono">
                  Auto-saved locally
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Add Exam Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Schedule Examination"
        description="Add examination date, room, and syllabus weightage"
        maxWidth="md"
      >
        <form onSubmit={handleCreateExam} className="space-y-3.5">
          <Input
            label="Exam Title"
            placeholder="e.g. CS 301 Midterm Examination"
            value={formData.title}
            onChange={e => setFormData({ ...formData, title: e.target.value })}
            required
            autoFocus
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Subject</label>
              <select
                value={formData.subjectId}
                onChange={e => setFormData({ ...formData, subjectId: e.target.value })}
                className="w-full bg-card/80 dark:bg-white/[0.04] border border-border text-foreground text-xs rounded-xl px-3 py-2.5 outline-none"
                required
              >
                <option value="">Select subject...</option>
                {subjects.map(s => (
                  <option key={s.id} value={s.id}>{s.code}: {s.name}</option>
                ))}
              </select>
            </div>

            <Input
              label="Exam Date"
              type="date"
              value={formData.date}
              onChange={e => setFormData({ ...formData, date: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Input
              label="Start Time"
              type="time"
              value={formData.startTime}
              onChange={e => setFormData({ ...formData, startTime: e.target.value })}
              required
            />
            <Input
              label="Duration (mins)"
              type="number"
              value={formData.durationMinutes}
              onChange={e => setFormData({ ...formData, durationMinutes: Number(e.target.value) })}
              required
            />
            <Input
              label="Hall / Room"
              placeholder="e.g. Hall 200"
              value={formData.room}
              onChange={e => setFormData({ ...formData, room: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Grade Weightage (%)"
              type="number"
              min="1"
              max="100"
              value={formData.weightagePercent}
              onChange={e => setFormData({ ...formData, weightagePercent: Number(e.target.value) })}
            />
            <Input
              label="Target Score (%)"
              type="number"
              min="1"
              max="100"
              value={formData.targetScore}
              onChange={e => setFormData({ ...formData, targetScore: Number(e.target.value) })}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Notes / Permitted Materials</label>
            <textarea
              rows={2}
              placeholder="e.g. 1 cheat sheet allowed, bring non-programmable calculator..."
              value={formData.notes}
              onChange={e => setFormData({ ...formData, notes: e.target.value })}
              className="w-full bg-card/80 dark:bg-white/[0.04] border border-border text-foreground text-xs rounded-xl p-3 outline-none focus:border-primary"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border/70">
            <Button type="button" variant="outline" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Schedule Exam</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
