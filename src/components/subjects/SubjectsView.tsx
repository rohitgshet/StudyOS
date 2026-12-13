import React, { useState } from 'react';
import { useStudyData } from '../../context/StudyDataContext';
import { Subject } from '../../types';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { EmptyState } from '../common/EmptyState';
import { SubjectDetailModal } from './SubjectDetailModal';
import { Tilt3DCard } from '../common/Tilt3DCard';
import { GlowCard, StaggerChildren, StaggerItem } from '../motion';
import { useToast } from '../common/Toast';
import {
  BookOpen,
  Plus,
  Layers,
  Users,
  MapPin,
  ChevronRight,
  CheckCircle2,
  Search,
  LayoutGrid,
  List,
} from 'lucide-react';
import { SUBJECT_COLORS } from '../../lib/utils';

export const SubjectsView: React.FC = () => {
  const { subjects, addSubject, notes, tasks } = useStudyData();
  const toast = useToast();

  const [selectedSemester, setSelectedSemester] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [activeSubject, setActiveSubject] = useState<Subject | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    code: '',
    name: '',
    semester: 'Semester 5 (Fall 2026)',
    color: '#A3A68B',
    credits: 4,
    faculty: '',
    room: '',
    description: '',
    targetGrade: 'A',
  });

  const semesters = ['All', ...Array.from(new Set(subjects.map(s => s.semester)))];

  const filteredSubjects = subjects.filter(s => {
    const matchesSemester = selectedSemester === 'All' || s.semester === selectedSemester;
    const matchesSearch =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.faculty || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSemester && matchesSearch;
  });

  const handleCreateSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.code || !formData.name) {
      toast.error('Subject code and name are required');
      return;
    }

    addSubject({
      ...formData,
      credits: Number(formData.credits),
      syllabusTopics: [
        { id: 'top_1', title: 'Course Overview & Fundamentals', completed: false },
        { id: 'top_2', title: 'Core Principles & Theory', completed: false },
        { id: 'top_3', title: 'Advanced Applications & Projects', completed: false },
      ],
    });

    toast.success(`Created subject ${formData.code}`);
    setIsAddModalOpen(false);
    setFormData({
      code: '',
      name: '',
      semester: 'Semester 5 (Fall 2026)',
      color: '#A3A68B',
      credits: 4,
      faculty: '',
      room: '',
      description: '',
      targetGrade: 'A',
    });
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-fade-in">
      {/* Top Header & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-primary" />
            Academic Course Library
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Organize coursework, syllabus topics, and completion progress across terms.
          </p>
        </div>

        <Button
          icon={<Plus className="w-4 h-4" />}
          onClick={() => setIsAddModalOpen(true)}
          className="self-start sm:self-auto"
        >
          Add Subject
        </Button>
      </div>

      {/* Search, Filters & View Toggle */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {semesters.map(sem => (
            <button
              key={sem}
              onClick={() => setSelectedSemester(sem)}
              className={`px-3.5 py-1.5 text-xs rounded-full font-medium whitespace-nowrap transition-all ${
                selectedSemester === sem
                  ? 'bg-[#252522] text-[#F7F5F0] dark:bg-[#B3B69A] dark:text-[#111210] shadow-subtle'
                  : 'bg-card/70 text-muted-foreground hover:text-foreground border border-border'
              }`}
            >
              {sem}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-60">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search subjects..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-card/80 dark:bg-white/[0.04] border border-border text-xs rounded-xl pl-8 pr-3 py-2 outline-none focus:border-primary text-foreground placeholder:text-muted-foreground/60"
            />
          </div>

          <div className="flex items-center p-1 bg-muted/70 border border-border rounded-xl">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition-colors ${viewMode === 'grid' ? 'bg-card text-foreground shadow-subtle' : 'text-muted-foreground'}`}
              title="Grid View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg transition-colors ${viewMode === 'list' ? 'bg-card text-foreground shadow-subtle' : 'text-muted-foreground'}`}
              title="List View"
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Subjects Display */}
      {filteredSubjects.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-6 h-6" />}
          title="No subjects found"
          description="Add your university subjects to organize classes, notes, and syllabus tracking."
          actionLabel="Add First Subject"
          onAction={() => setIsAddModalOpen(true)}
        />
      ) : viewMode === 'grid' ? (
        <StaggerChildren className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredSubjects.map(subject => {
            const completedCount = subject.syllabusTopics.filter(t => t.completed).length;
            const totalCount = subject.syllabusTopics.length;
            const progress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
            const subNotesCount = notes.filter(n => n.subjectId === subject.id).length;
            const subTasksCount = tasks.filter(t => t.subjectId === subject.id && t.status !== 'completed').length;

            return (
              <StaggerItem key={subject.id}>
                <Tilt3DCard onClick={() => setActiveSubject(subject)} className="cursor-pointer rounded-[20px] h-full">
                  <GlowCard accent="cyan" className="p-6 flex flex-col justify-between group relative overflow-hidden h-full">
                    <div
                      className="absolute top-0 left-0 right-0 h-1"
                      style={{ backgroundColor: subject.color }}
                    />

                    <div className="space-y-3.5 pt-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span
                            className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border"
                            style={{
                              backgroundColor: `${subject.color}15`,
                              color: subject.color,
                              borderColor: `${subject.color}35`,
                            }}
                          >
                            {subject.code}
                          </span>
                          <h3 className="font-heading text-sm font-semibold text-foreground mt-2 leading-snug">
                            {subject.name}
                          </h3>
                          <p className="text-[11px] text-muted-foreground line-clamp-2 mt-1">
                            {subject.description || 'No description provided.'}
                          </p>
                        </div>

                        {subject.targetGrade && (
                          <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-xl bg-muted/80 text-foreground border border-border shrink-0">
                            {subject.targetGrade}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-muted-foreground pt-1">
                        {subject.faculty && (
                          <span className="flex items-center gap-1">
                            <Users className="w-3 h-3 text-muted-foreground/70" />
                            {subject.faculty}
                          </span>
                        )}
                        {subject.room && (
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-muted-foreground/70" />
                            {subject.room}
                          </span>
                        )}
                        <span className="flex items-center gap-1 font-mono">
                          <Layers className="w-3 h-3 text-muted-foreground/70" />
                          {subject.credits} Credits
                        </span>
                      </div>
                    </div>

                    <div className="pt-4 mt-4 border-t border-border/70 space-y-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-success" />
                          Syllabus Mastery
                        </span>
                        <span className="font-mono font-semibold text-foreground">{progress}%</span>
                      </div>

                      <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${progress}%`, backgroundColor: subject.color }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-1">
                        <span>{subNotesCount} notes • {subTasksCount} open tasks</span>
                        <span className="text-primary flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform font-medium">
                          Details <ChevronRight className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  </GlowCard>
                </Tilt3DCard>
              </StaggerItem>
            );
          })}
        </StaggerChildren>
      ) : (
        <div className="apple-glass-card rounded-[20px] divide-y divide-border/70 overflow-hidden">
          {filteredSubjects.map(subject => {
            const completedCount = subject.syllabusTopics.filter(t => t.completed).length;
            const totalCount = subject.syllabusTopics.length;
            const progress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

            return (
              <div
                key={subject.id}
                onClick={() => setActiveSubject(subject)}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-muted/40 cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-2.5 h-10 rounded-full shrink-0" style={{ backgroundColor: subject.color }} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-foreground">{subject.code}</span>
                      <span className="text-sm font-medium text-foreground truncate">{subject.name}</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {subject.faculty || 'Faculty TBD'} • {subject.room || 'Room TBD'} • {subject.credits} Credits
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="w-28 space-y-1">
                    <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
                      <span>Progress</span>
                      <span className="text-foreground font-semibold">{progress}%</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${progress}%`, backgroundColor: subject.color }} />
                    </div>
                  </div>
                  {subject.targetGrade && (
                    <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-xl bg-muted border border-border">
                      {subject.targetGrade}
                    </span>
                  )}
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Subject Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add New Subject"
        description="Enter course details to track notes, syllabus, and schedules"
        maxWidth="md"
      >
        <form onSubmit={handleCreateSubject} className="space-y-3.5">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-1">
              <Input
                label="Code"
                placeholder="e.g. CS 301"
                value={formData.code}
                onChange={e => setFormData({ ...formData, code: e.target.value })}
                required
                autoFocus
              />
            </div>
            <div className="col-span-2">
              <Input
                label="Subject Name"
                placeholder="e.g. Algorithms & Data Structures"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Semester / Term"
              placeholder="e.g. Semester 5 (Fall 2026)"
              value={formData.semester}
              onChange={e => setFormData({ ...formData, semester: e.target.value })}
              required
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                label="Credits"
                type="number"
                min="1"
                max="10"
                value={formData.credits}
                onChange={e => setFormData({ ...formData, credits: Number(e.target.value) })}
                required
              />
              <Input
                label="Target Grade"
                placeholder="A"
                value={formData.targetGrade}
                onChange={e => setFormData({ ...formData, targetGrade: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Professor / Faculty"
              placeholder="e.g. Prof. David Karger"
              value={formData.faculty}
              onChange={e => setFormData({ ...formData, faculty: e.target.value })}
            />
            <Input
              label="Classroom / Hall"
              placeholder="e.g. Gates Hall 104"
              value={formData.room}
              onChange={e => setFormData({ ...formData, room: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">Color Accent</label>
            <div className="flex items-center gap-2">
              {SUBJECT_COLORS.map(c => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setFormData({ ...formData, color: c.value })}
                  className={`w-7 h-7 rounded-full transition-transform ${
                    formData.color === c.value ? 'scale-125 ring-2 ring-primary ring-offset-2 ring-offset-card' : 'hover:scale-110'
                  }`}
                  style={{ backgroundColor: c.value }}
                  title={c.name}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Course Description</label>
            <textarea
              rows={3}
              placeholder="Brief overview of course topics and objectives..."
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
              className="w-full bg-card/80 dark:bg-white/[0.04] border border-border text-foreground text-xs rounded-xl p-3 outline-none focus:border-primary"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border/70">
            <Button type="button" variant="outline" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Subject</Button>
          </div>
        </form>
      </Modal>

      <SubjectDetailModal
        subject={activeSubject ? subjects.find(s => s.id === activeSubject.id) || null : null}
        isOpen={!!activeSubject}
        onClose={() => setActiveSubject(null)}
      />
    </div>
  );
};
