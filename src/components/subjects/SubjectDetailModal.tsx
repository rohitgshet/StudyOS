import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Subject, SyllabusTopic } from '../../types';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { useStudyData } from '../../context/StudyDataContext';
import { useToast } from '../common/Toast';
import {
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  FileText,
  CheckSquare,
  GraduationCap,
} from 'lucide-react';
import { generateId } from '../../lib/utils';

interface SubjectDetailModalProps {
  subject: Subject | null;
  isOpen: boolean;
  onClose: () => void;
}

export const SubjectDetailModal: React.FC<SubjectDetailModalProps> = ({
  subject,
  isOpen,
  onClose,
}) => {
  const { toggleSyllabusTopic, updateSubject, deleteSubject, notes, tasks, exams } = useStudyData();
  const toast = useToast();
  const [newTopicTitle, setNewTopicTitle] = useState('');

  if (!subject) return null;

  const subjectNotes = notes.filter(n => n.subjectId === subject.id);
  const subjectTasks = tasks.filter(t => t.subjectId === subject.id);
  const subjectExams = exams.filter(e => e.subjectId === subject.id);

  const completedTopics = subject.syllabusTopics.filter(t => t.completed).length;
  const totalTopics = subject.syllabusTopics.length;
  const progressPct = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  const handleAddTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicTitle.trim()) return;
    const newTopic: SyllabusTopic = {
      id: 'top_' + generateId(),
      title: newTopicTitle.trim(),
      completed: false,
    };
    updateSubject(subject.id, {
      syllabusTopics: [...subject.syllabusTopics, newTopic],
    });
    setNewTopicTitle('');
    toast.success('Added syllabus topic');
  };

  const handleDelete = () => {
    if (confirm(`Are you sure you want to delete ${subject.code}: ${subject.name}? This will unassign linked notes and tasks.`)) {
      deleteSubject(subject.id);
      toast.info(`Deleted ${subject.code}`);
      onClose();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${subject.code}: ${subject.name}`}
      description={`${subject.semester} • ${subject.credits} Credits • Room: ${subject.room || 'TBD'} • Faculty: ${subject.faculty || 'TBD'}`}
      maxWidth="xl"
    >
      <div className="space-y-6">
        <div className="p-5 rounded-2xl border border-border bg-muted/40 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs text-muted-foreground">Syllabus Completion</span>
              <div className="text-xl font-bold font-mono text-foreground">
                {progressPct}% <span className="text-xs font-normal text-muted-foreground">({completedTopics}/{totalTopics} topics)</span>
              </div>
            </div>
            {subject.targetGrade && (
              <div className="text-right">
                <span className="text-xs text-muted-foreground">Target Grade</span>
                <div className="text-xl font-bold font-mono text-foreground">
                  {subject.targetGrade}
                </div>
              </div>
            )}
          </div>

          <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%`, backgroundColor: subject.color }}
            />
          </div>

          {subject.description && (
            <p className="text-xs text-muted-foreground pt-1 border-t border-border/70">
              {subject.description}
            </p>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-success" />
              Syllabus Checklist
            </h4>
            <span className="text-[11px] font-mono text-muted-foreground">{completedTopics}/{totalTopics} Mastered</span>
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {subject.syllabusTopics.map(topic => (
              <motion.div
                key={topic.id}
                whileTap={{ scale: 0.985 }}
                onClick={() => toggleSyllabusTopic(subject.id, topic.id)}
                className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs cursor-pointer transition-colors ${
                  topic.completed
                    ? 'border-success/25 bg-success/10 text-muted-foreground line-through'
                    : 'border-border bg-card/60 hover:bg-card hover:border-primary/40 text-foreground'
                }`}
              >
                <motion.span
                  initial={false}
                  animate={{ scale: topic.completed ? [1, 1.25, 1] : 1 }}
                  transition={{ duration: 0.2 }}
                  className="shrink-0 inline-flex"
                >
                  {topic.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-success" />
                  ) : (
                    <Circle className="w-4 h-4 text-muted-foreground" />
                  )}
                </motion.span>
                <span className="font-medium select-none">{topic.title}</span>
              </motion.div>
            ))}
          </div>

          <form onSubmit={handleAddTopic} className="flex gap-2 pt-1">
            <Input
              placeholder="Add new unit or syllabus topic..."
              value={newTopicTitle}
              onChange={e => setNewTopicTitle(e.target.value)}
              className="text-xs py-2"
            />
            <Button type="submit" size="sm" icon={<Plus className="w-3.5 h-3.5" />}>
              Add
            </Button>
          </form>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-border/70">
          <div className="p-3.5 bg-muted/40 border border-border rounded-2xl space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
              <FileText className="w-3.5 h-3.5 text-primary" />
              <span>Notes ({subjectNotes.length})</span>
            </div>
            <p className="text-[11px] text-muted-foreground truncate">
              {subjectNotes.length > 0 ? subjectNotes[0].title : 'No notes yet'}
            </p>
          </div>

          <div className="p-3.5 bg-muted/40 border border-border rounded-2xl space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
              <CheckSquare className="w-3.5 h-3.5 text-success" />
              <span>Tasks ({subjectTasks.length})</span>
            </div>
            <p className="text-[11px] text-muted-foreground truncate">
              {subjectTasks.filter(t => t.status !== 'completed').length} pending
            </p>
          </div>

          <div className="p-3.5 bg-muted/40 border border-border rounded-2xl space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
              <GraduationCap className="w-3.5 h-3.5 text-accent" />
              <span>Exams ({subjectExams.length})</span>
            </div>
            <p className="text-[11px] text-muted-foreground truncate">
              {subjectExams[0] ? subjectExams[0].title : 'No exams'}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-border/70">
          <Button variant="danger" size="sm" icon={<Trash2 className="w-3.5 h-3.5" />} onClick={handleDelete}>
            Delete Subject
          </Button>
          <Button variant="outline" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </Modal>
  );
};
