import React, { useState, useMemo } from 'react';
import { Reorder } from 'motion/react';
import confetti from 'canvas-confetti';
import { useStudyData } from '../../context/StudyDataContext';
import { Task, Priority, TaskCategory, TaskStatus } from '../../types';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Badge } from '../common/Badge';
import { useToast } from '../common/Toast';
import {
  CheckSquare,
  Plus,
  LayoutGrid,
  List,
  Calendar,
  Trash2,
  CheckCircle2,
  Circle,
  Tag,
  ArrowUpDown,
} from 'lucide-react';
import { formatDate, getRelativeTimeString, generateId } from '../../lib/utils';

type ScopeTab = 'all' | 'today' | 'upcoming' | 'in_progress' | 'completed';

export const TasksView: React.FC = () => {
  const { tasks, subjects, addTask, updateTask, deleteTask, toggleTaskStatus, toggleSubtask } = useStudyData();
  const toast = useToast();

  const [viewMode, setViewMode] = useState<'list' | 'board'>('list');
  const [scopeTab, setScopeTab] = useState<ScopeTab>('all');
  const [filterSubject, setFilterSubject] = useState<string>('All');
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [filterPriority, setFilterPriority] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'dueDate' | 'priority'>('dueDate');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    subjectId: subjects[0]?.id || '',
    category: 'assignment' as TaskCategory,
    priority: 'medium' as Priority,
    status: 'todo' as TaskStatus,
    dueDate: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
    estimatedMinutes: 60,
    subtasks: [] as { id: string; title: string; completed: boolean }[],
  });

  const [newSubtaskInput, setNewSubtaskInput] = useState('');

  const todayStr = new Date().toISOString().split('T')[0];

  const priorityRank: Record<Priority, number> = { urgent: 0, high: 1, medium: 2, low: 3 };

  const filteredTasks = useMemo(() => {
    return tasks
      .filter(t => {
        if (scopeTab === 'today' && t.dueDate !== todayStr) return false;
        if (scopeTab === 'upcoming' && (t.status === 'completed' || t.dueDate < todayStr)) return false;
        if (scopeTab === 'in_progress' && t.status !== 'in_progress') return false;
        if (scopeTab === 'completed' && t.status !== 'completed') return false;

        const matchSubject = filterSubject === 'All' || t.subjectId === filterSubject;
        const matchCategory = filterCategory === 'All' || t.category === filterCategory;
        const matchPriority = filterPriority === 'All' || t.priority === filterPriority;
        return matchSubject && matchCategory && matchPriority;
      })
      .sort((a, b) => {
        if (sortBy === 'priority') return priorityRank[a.priority] - priorityRank[b.priority];
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      });
  }, [tasks, scopeTab, filterSubject, filterCategory, filterPriority, sortBy, todayStr]);

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) return;

    addTask({
      ...formData,
    });

    toast.success('Task created');
    setIsAddModalOpen(false);
    setFormData({
      title: '',
      description: '',
      subjectId: subjects[0]?.id || '',
      category: 'assignment',
      priority: 'medium',
      status: 'todo',
      dueDate: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
      estimatedMinutes: 60,
      subtasks: [],
    });
  };

  const handleAddSubtaskToForm = () => {
    if (!newSubtaskInput.trim()) return;
    setFormData(prev => ({
      ...prev,
      subtasks: [
        ...prev.subtasks,
        { id: 'st_' + generateId(), title: newSubtaskInput.trim(), completed: false },
      ],
    }));
    setNewSubtaskInput('');
  };

  const handleDelete = (id: string) => {
    if (confirm('Delete this task?')) {
      deleteTask(id);
      toast.info('Task deleted');
      if (activeTask?.id === id) setActiveTask(null);
    }
  };

  const priorityColors: Record<Priority, { label: string; badge: 'danger' | 'warning' | 'primary' | 'default' }> = {
    urgent: { label: 'Urgent', badge: 'danger' },
    high: { label: 'High', badge: 'warning' },
    medium: { label: 'Medium', badge: 'primary' },
    low: { label: 'Low', badge: 'default' },
  };

  const columns: { id: TaskStatus; label: string; count: number }[] = [
    { id: 'todo', label: 'To Do', count: filteredTasks.filter(t => t.status === 'todo').length },
    { id: 'in_progress', label: 'In Progress', count: filteredTasks.filter(t => t.status === 'in_progress').length },
    { id: 'completed', label: 'Completed', count: filteredTasks.filter(t => t.status === 'completed').length },
  ];

  const scopeTabs: { id: ScopeTab; label: string }[] = [
    { id: 'all', label: 'All Tasks' },
    { id: 'today', label: 'Today' },
    { id: 'upcoming', label: 'Upcoming' },
    { id: 'in_progress', label: 'In Progress' },
    { id: 'completed', label: 'Completed' },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-fade-in">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-primary" />
            Tasks & Deadlines
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Track assignments, milestones, and priorities across all courses.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <div className="flex items-center bg-muted/70 border border-border p-1 rounded-xl">
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'list' ? 'bg-card text-foreground shadow-subtle' : 'text-muted-foreground hover:text-foreground'
              }`}
              title="List View"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('board')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'board' ? 'bg-card text-foreground shadow-subtle' : 'text-muted-foreground hover:text-foreground'
              }`}
              title="Board View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>

          <Button
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setIsAddModalOpen(true)}
          >
            Add Task
          </Button>
        </div>
      </div>

      {/* Scope Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {scopeTabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setScopeTab(tab.id)}
            className={`px-3.5 py-1.5 text-xs rounded-full font-medium whitespace-nowrap transition-all ${
              scopeTab === tab.id
                ? 'bg-[#252522] text-[#F7F5F0] dark:bg-[#B3B69A] dark:text-[#111210] shadow-subtle'
                : 'bg-card/70 text-muted-foreground hover:text-foreground border border-border'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filter & Sort Bar */}
      <div className="flex flex-wrap items-center gap-2.5 apple-glass p-3 rounded-2xl text-xs">
        <div className="flex items-center gap-1.5 text-muted-foreground mr-1">
          <Tag className="w-3.5 h-3.5 text-accent" />
          <span className="font-medium">Filters:</span>
        </div>

        <select
          value={filterSubject}
          onChange={e => setFilterSubject(e.target.value)}
          className="bg-card/80 dark:bg-white/[0.04] border border-border rounded-xl px-3 py-1.5 text-foreground outline-none"
        >
          <option value="All">All Subjects</option>
          {subjects.map(s => (
            <option key={s.id} value={s.id}>{s.code}</option>
          ))}
        </select>

        <select
          value={filterCategory}
          onChange={e => setFilterCategory(e.target.value)}
          className="bg-card/80 dark:bg-white/[0.04] border border-border rounded-xl px-3 py-1.5 text-foreground outline-none"
        >
          <option value="All">All Categories</option>
          <option value="assignment">Assignments</option>
          <option value="homework">Homework</option>
          <option value="project">Projects</option>
          <option value="study">Study</option>
          <option value="reading">Reading</option>
        </select>

        <select
          value={filterPriority}
          onChange={e => setFilterPriority(e.target.value)}
          className="bg-card/80 dark:bg-white/[0.04] border border-border rounded-xl px-3 py-1.5 text-foreground outline-none"
        >
          <option value="All">All Priorities</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <div className="flex items-center gap-1.5 ml-auto">
          <ArrowUpDown className="w-3.5 h-3.5 text-muted-foreground" />
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value as 'dueDate' | 'priority')}
            className="bg-card/80 dark:bg-white/[0.04] border border-border rounded-xl px-2.5 py-1.5 text-foreground outline-none"
          >
            <option value="dueDate">Sort: Due Date</option>
            <option value="priority">Sort: Priority</option>
          </select>
        </div>
      </div>

      {/* Board vs List View */}
      {viewMode === 'board' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {columns.map(col => {
            const colTasks = filteredTasks.filter(t => t.status === col.id);

            return (
              <div key={col.id} className="apple-glass-card rounded-[20px] p-5 flex flex-col min-h-[480px]">
                <div className="flex items-center justify-between pb-3 mb-3.5 border-b border-border/70">
                  <div className="flex items-center gap-2">
                    <span className="font-heading text-xs font-bold uppercase tracking-wider text-foreground">
                      {col.label}
                    </span>
                    <span className="text-xs font-mono font-medium px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground">
                      {col.count}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setFormData(prev => ({ ...prev, status: col.id }));
                      setIsAddModalOpen(true);
                    }}
                    className="p-1.5 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted/70"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <Reorder.Group
                  axis="y"
                  values={colTasks}
                  onReorder={() => {}}
                  className="flex-1 space-y-3"
                >
                  {colTasks.length === 0 ? (
                    <div className="h-36 flex items-center justify-center text-center p-4 border border-dashed border-border rounded-2xl text-xs text-muted-foreground">
                      No tasks in {col.label}
                    </div>
                  ) : (
                    colTasks.map(task => {
                      const subject = subjects.find(s => s.id === task.subjectId);
                      const completedSubtasks = task.subtasks.filter(st => st.completed).length;

                      return (
                        <Reorder.Item
                          key={task.id}
                          value={task}
                          whileDrag={{ scale: 1.03, boxShadow: '0 12px 32px rgba(56,189,248,0.22)' }}
                          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                          className="border border-border bg-card/70 hover:border-primary/40 p-4 rounded-2xl shadow-subtle transition-colors space-y-2.5 group cursor-grab active:cursor-grabbing"
                          onClick={() => setActiveTask(task)}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full border"
                              style={{
                                backgroundColor: `${subject?.color || '#38BDF8'}15`,
                                color: subject?.color || '#38BDF8',
                                borderColor: `${subject?.color || '#38BDF8'}30`,
                              }}
                            >
                              {subject?.code || 'GENERAL'}
                            </span>

                            <Badge variant={priorityColors[task.priority].badge} size="sm">
                              {priorityColors[task.priority].label}
                            </Badge>
                          </div>

                          <h4 className="font-heading text-xs font-semibold text-foreground leading-snug">
                            {task.title}
                          </h4>

                          {task.description && (
                            <p className="text-[11px] text-muted-foreground line-clamp-2">
                              {task.description}
                            </p>
                          )}

                          {task.subtasks.length > 0 && (
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                                <span>Subtasks</span>
                                <span className="font-mono">{completedSubtasks}/{task.subtasks.length}</span>
                              </div>
                              <div className="w-full bg-muted rounded-full h-1 overflow-hidden">
                                <div
                                  className="bg-primary h-full rounded-full"
                                  style={{ width: `${(completedSubtasks / task.subtasks.length) * 100}%` }}
                                />
                              </div>
                            </div>
                          )}

                          <div className="pt-2 border-t border-border/60 flex items-center justify-between text-[11px]">
                            <span className="text-muted-foreground font-mono flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-muted-foreground/70" />
                              {getRelativeTimeString(task.dueDate)}
                            </span>

                            <button
                              onClick={e => {
                                e.stopPropagation();
                                const wasIncomplete = task.status !== 'completed';
                                toggleTaskStatus(task.id);
                                if (wasIncomplete) {
                                  try { confetti({ particleCount: 25, spread: 50, origin: { y: 0.7 } }); } catch {}
                                }
                              }}
                              className="text-xs text-muted-foreground hover:text-foreground p-1 rounded-full hover:bg-muted/70"
                            >
                              {task.status === 'completed' ? (
                                <CheckCircle2 className="w-4 h-4 text-success" />
                              ) : (
                                <Circle className="w-4 h-4 text-muted-foreground" />
                              )}
                            </button>
                          </div>
                        </Reorder.Item>
                      );
                    })
                  )}
                </Reorder.Group>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="apple-glass-card rounded-[20px] overflow-hidden">
          <div className="divide-y divide-border/70">
            {filteredTasks.length === 0 ? (
              <div className="p-10 text-center text-xs text-muted-foreground">
                No tasks match current filters.
              </div>
            ) : (
              filteredTasks.map(task => {
                const subject = subjects.find(s => s.id === task.subjectId);
                const isCompleted = task.status === 'completed';
                const completedSubtasks = task.subtasks.filter(st => st.completed).length;

                return (
                  <div
                    key={task.id}
                    onClick={() => setActiveTask(task)}
                    className="p-4 flex items-center justify-between gap-4 hover:bg-muted/40 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        onClick={e => {
                          e.stopPropagation();
                          toggleTaskStatus(task.id);
                        }}
                        className="p-1 hover:scale-110 transition-transform"
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="w-4 h-4 text-success" />
                        ) : (
                          <Circle className="w-4 h-4 text-muted-foreground" />
                        )}
                      </button>

                      <div className="min-w-0">
                        <p className={`text-xs font-semibold ${isCompleted ? 'text-muted-foreground line-through' : 'text-foreground'}`}>
                          {task.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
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
                          <span className="text-[10px] text-muted-foreground capitalize">
                            {task.category}
                          </span>
                          {task.subtasks.length > 0 && (
                            <span className="text-[10px] font-mono text-muted-foreground">
                              • {completedSubtasks}/{task.subtasks.length} subtasks
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <select
                        value={task.status}
                        onClick={e => e.stopPropagation()}
                        onChange={e => updateTask(task.id, { status: e.target.value as TaskStatus })}
                        className="hidden sm:block text-[11px] bg-card border border-border rounded-lg px-2 py-1 text-muted-foreground outline-none"
                      >
                        <option value="todo">To Do</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                      </select>
                      <Badge variant={priorityColors[task.priority].badge} size="sm">
                        {priorityColors[task.priority].label}
                      </Badge>
                      <span className="text-xs font-mono text-muted-foreground">
                        {formatDate(task.dueDate)}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Add Task Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add Academic Task"
        description="Set assignment deadlines, priority, and subtask milestones"
        maxWidth="md"
      >
        <form onSubmit={handleCreateTask} className="space-y-3.5">
          <Input
            label="Task Title"
            placeholder="e.g. Implement Ford-Fulkerson algorithm"
            value={formData.title}
            onChange={e => setFormData({ ...formData, title: e.target.value })}
            required
            autoFocus
          />

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Description / Spec</label>
            <textarea
              rows={2}
              placeholder="Instructions, requirements or links..."
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
              className="w-full bg-card/80 dark:bg-white/[0.04] border border-border text-foreground text-xs rounded-xl p-3 outline-none focus:border-primary"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Subject</label>
              <select
                value={formData.subjectId}
                onChange={e => setFormData({ ...formData, subjectId: e.target.value })}
                className="w-full bg-card/80 dark:bg-white/[0.04] border border-border text-foreground text-xs rounded-xl px-3 py-2.5 outline-none"
              >
                <option value="">No Subject</option>
                {subjects.map(s => (
                  <option key={s.id} value={s.id}>{s.code} - {s.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Priority</label>
              <select
                value={formData.priority}
                onChange={e => setFormData({ ...formData, priority: e.target.value as Priority })}
                className="w-full bg-card/80 dark:bg-white/[0.04] border border-border text-foreground text-xs rounded-xl px-3 py-2.5 outline-none"
              >
                <option value="urgent">Urgent (P1)</option>
                <option value="high">High (P2)</option>
                <option value="medium">Medium (P3)</option>
                <option value="low">Low (P4)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Due Date"
              type="date"
              value={formData.dueDate}
              onChange={e => setFormData({ ...formData, dueDate: e.target.value })}
              required
            />
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Category</label>
              <select
                value={formData.category}
                onChange={e => setFormData({ ...formData, category: e.target.value as TaskCategory })}
                className="w-full bg-card/80 dark:bg-white/[0.04] border border-border text-foreground text-xs rounded-xl px-3 py-2.5 outline-none"
              >
                <option value="assignment">Assignment</option>
                <option value="homework">Homework</option>
                <option value="project">Project</option>
                <option value="study">Study</option>
                <option value="reading">Reading</option>
              </select>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-border/70">
            <label className="block text-xs font-medium text-muted-foreground">Subtasks Checklist</label>
            <div className="space-y-1.5 max-h-32 overflow-y-auto">
              {formData.subtasks.map(st => (
                <div key={st.id} className="flex items-center justify-between text-xs p-2 bg-muted/50 border border-border rounded-xl">
                  <span>{st.title}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData(prev => ({
                        ...prev,
                        subtasks: prev.subtasks.filter(s => s.id !== st.id),
                      }))
                    }
                    className="text-muted-foreground hover:text-danger font-bold"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <Input
                placeholder="Add subtask milestone..."
                value={newSubtaskInput}
                onChange={e => setNewSubtaskInput(e.target.value)}
                className="text-xs py-1.5"
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubtaskToForm();
                  }
                }}
              />
              <Button type="button" size="sm" variant="secondary" onClick={handleAddSubtaskToForm}>
                Add
              </Button>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border/70">
            <Button type="button" variant="outline" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Task</Button>
          </div>
        </form>
      </Modal>

      {/* Task Details Modal */}
      {(() => {
        const currentActiveTask = activeTask ? tasks.find(t => t.id === activeTask.id) || null : null;
        if (!currentActiveTask) return null;
        return (
          <Modal
            isOpen={true}
            onClose={() => setActiveTask(null)}
            title={currentActiveTask.title}
            description={`Due: ${formatDate(currentActiveTask.dueDate)} • ${currentActiveTask.category}`}
            maxWidth="md"
          >
            <div className="space-y-4">
              {currentActiveTask.description && (
                <p className="text-xs text-foreground bg-muted/40 p-3.5 rounded-2xl border border-border">
                  {currentActiveTask.description}
                </p>
              )}

              <div className="space-y-2">
                <h4 className="font-heading text-xs font-semibold text-muted-foreground uppercase">Subtasks Checklist</h4>
                <div className="space-y-1.5">
                  {currentActiveTask.subtasks.map(st => (
                    <div
                      key={st.id}
                      onClick={() => toggleSubtask(currentActiveTask.id, st.id)}
                      className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                        st.completed
                          ? 'border-success/25 bg-success/10 line-through text-muted-foreground'
                          : 'border-border bg-card/60 text-foreground'
                      }`}
                    >
                      {st.completed ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-success" />
                      ) : (
                        <Circle className="w-3.5 h-3.5 text-muted-foreground" />
                      )}
                      <span>{st.title}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-border/70">
                <Button
                  variant="danger"
                  size="sm"
                  icon={<Trash2 className="w-3.5 h-3.5" />}
                  onClick={() => handleDelete(currentActiveTask.id)}
                >
                  Delete
                </Button>

                <Button
                  variant={currentActiveTask.status === 'completed' ? 'secondary' : 'primary'}
                  size="sm"
                  onClick={() => {
                    toggleTaskStatus(currentActiveTask.id);
                    setActiveTask(null);
                  }}
                >
                  {currentActiveTask.status === 'completed' ? 'Mark Incomplete' : 'Mark Completed'}
                </Button>
              </div>
            </div>
          </Modal>
        );
      })()}
    </div>
  );
};
