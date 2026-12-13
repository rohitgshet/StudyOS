import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  BookOpen,
  FileText,
  Calendar,
  CheckSquare,
  GraduationCap,
  Timer,
  Sparkles,
  BarChart3,
  Settings,
  ArrowRight,
} from 'lucide-react';
import { ViewType } from '../../types';
import { useStudyData } from '../../context/StudyDataContext';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (view: ViewType) => void;
  onOpenSubject?: (subjectId: string) => void;
}

const highlightMatch = (text: string, query: string): React.ReactNode => {
  const q = query.trim();
  if (!q) return text;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-primary/25 text-primary rounded px-0.5 font-semibold">
        {text.slice(idx, idx + q.length)}
      </mark>
      {text.slice(idx + q.length)}
    </>
  );
};

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const { subjects, notes, tasks } = useStudyData();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
        else setSelectedIndex(0);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  const baseNavigation: { title: string; category: string; icon: React.ReactNode; action: () => void }[] = [
    { title: 'Overview Dashboard', category: 'Navigation', icon: <Search className="w-4 h-4 text-primary" />, action: () => { onNavigate('dashboard'); onClose(); } },
    { title: 'My Subjects', category: 'Navigation', icon: <BookOpen className="w-4 h-4 text-primary" />, action: () => { onNavigate('subjects'); onClose(); } },
    { title: 'Smart Notes', category: 'Navigation', icon: <FileText className="w-4 h-4 text-accent" />, action: () => { onNavigate('notes'); onClose(); } },
    { title: 'Weekly Timetable', category: 'Navigation', icon: <Calendar className="w-4 h-4 text-primary" />, action: () => { onNavigate('timetable'); onClose(); } },
    { title: 'Task Manager', category: 'Navigation', icon: <CheckSquare className="w-4 h-4 text-success" />, action: () => { onNavigate('tasks'); onClose(); } },
    { title: 'Exam Planner', category: 'Navigation', icon: <GraduationCap className="w-4 h-4 text-accent" />, action: () => { onNavigate('exams'); onClose(); } },
    { title: 'Focus Timer', category: 'Navigation', icon: <Timer className="w-4 h-4 text-primary" />, action: () => { onNavigate('focus'); onClose(); } },
    { title: 'AI Study Assistant', category: 'Navigation', icon: <Sparkles className="w-4 h-4 text-accent" />, action: () => { onNavigate('ai'); onClose(); } },
    { title: 'Analytics', category: 'Navigation', icon: <BarChart3 className="w-4 h-4 text-primary" />, action: () => { onNavigate('analytics'); onClose(); } },
    { title: 'Settings', category: 'Navigation', icon: <Settings className="w-4 h-4 text-muted-foreground" />, action: () => { onNavigate('settings'); onClose(); } },
  ];

  const subjectItems = subjects.map(s => ({
    title: `${s.code}: ${s.name}`,
    category: 'Subjects',
    icon: <BookOpen className="w-4 h-4" style={{ color: s.color }} />,
    action: () => { onNavigate('subjects'); onClose(); },
  }));

  const noteItems = notes.map(n => ({
    title: n.title,
    category: 'Notes',
    icon: <FileText className="w-4 h-4 text-accent" />,
    action: () => { onNavigate('notes'); onClose(); },
  }));

  const taskItems = tasks.filter(t => t.status !== 'completed').map(t => ({
    title: t.title,
    category: 'Tasks',
    icon: <CheckSquare className="w-4 h-4 text-primary" />,
    action: () => { onNavigate('tasks'); onClose(); },
  }));

  const allItems = [...baseNavigation, ...subjectItems, ...noteItems, ...taskItems];

  const filteredItems = query.trim() === ''
    ? baseNavigation
    : allItems.filter(item =>
        item.title.toLowerCase().includes(query.toLowerCase()) ||
        item.category.toLowerCase().includes(query.toLowerCase())
      ).slice(0, 8);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % Math.max(1, filteredItems.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + Math.max(1, filteredItems.length)) % Math.max(1, filteredItems.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredItems[selectedIndex]) {
        filteredItems[selectedIndex].action();
      }
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="fixed inset-0 bg-[#05060A]/65 backdrop-blur-md"
            onClick={onClose}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -6 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="relative w-full max-w-lg apple-glass rounded-[20px] shadow-2xl overflow-hidden z-10 border border-primary/30"
          >
            <div className="flex items-center px-4 py-3.5 border-b border-border/70 bg-transparent">
              <Search className="w-4 h-4 text-primary mr-3 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={e => {
                  setQuery(e.target.value);
                  setSelectedIndex(0);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Jump to notes, subjects, tasks, or views..."
                className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground/60 outline-none"
              />
              <kbd className="text-[10px] bg-muted border border-border px-2 py-0.5 rounded-lg font-mono text-muted-foreground shrink-0">
                ESC
              </kbd>
            </div>

            <div className="max-h-80 overflow-y-auto p-2.5 space-y-1">
              {filteredItems.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  No results found for "{query}"
                </div>
              ) : (
                filteredItems.map((item, idx) => {
                  const isSelected = idx === selectedIndex;
                  return (
                    <div
                      key={idx}
                      onClick={item.action}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs cursor-pointer transition-colors ${
                        isSelected ? 'bg-primary/15 text-foreground font-semibold border border-primary/25' : 'text-foreground hover:bg-muted/60 border border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="shrink-0">{item.icon}</span>
                        <span className="truncate">{highlightMatch(item.title, query)}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-mono">
                          {item.category}
                        </span>
                        {isSelected && <ArrowRight className="w-3.5 h-3.5 text-primary" />}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="px-4 py-2.5 border-t border-border/70 bg-muted/30 flex items-center justify-between text-[11px] text-muted-foreground">
              <span>Navigate with <kbd className="font-mono bg-card px-1.5 py-0.5 rounded border border-border">↑</kbd> <kbd className="font-mono bg-card px-1.5 py-0.5 rounded border border-border">↓</kbd></span>
              <span>Open with <kbd className="font-mono bg-card px-1.5 py-0.5 rounded border border-border">↵ Enter</kbd></span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
