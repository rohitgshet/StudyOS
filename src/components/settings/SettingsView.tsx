import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useStudyData } from '../../context/StudyDataContext';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { useToast } from '../common/Toast';
import { SupabaseService } from '../../lib/supabase';
import { AIService, AIConfig } from '../../lib/ai';
import { sound } from '../../lib/sound';
import { AIConfigModal } from '../ai/AIConfigModal';
import {
  Settings,
  User,
  Sun,
  Moon,
  Database,
  Download,
  Upload,
  RefreshCw,
  Copy,
  Check,
  Sparkles,
  ExternalLink,
  Key,
} from 'lucide-react';

export const SettingsView: React.FC<{ onOpenProfileModal: () => void }> = ({ onOpenProfileModal }) => {
  const { user } = useAuth();
  const { theme, setTheme, reduceEffects, toggleReduceEffects } = useTheme();
  const { exportData, importData, resetAllData } = useStudyData();
  const toast = useToast();

  const [copiedSql, setCopiedSql] = useState(false);
  const [supabaseConfig, setSupabaseConfig] = useState(() => SupabaseService.getConfig());
  const [aiConfig, setAiConfig] = useState<AIConfig>(() => AIService.getConfig());
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(() => sound.getSoundEnabled());

  const isAIConfigured = AIService.isConfigured();

  const handleCopySql = () => {
    navigator.clipboard.writeText(SupabaseService.getSqlSchema());
    setCopiedSql(true);
    toast.success('PostgreSQL Schema copied to clipboard');
    setTimeout(() => setCopiedSql(false), 2000);
  };

  const handleExportBackup = () => {
    const json = exportData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `studyos-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Exported StudyOS backup JSON');
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const content = ev.target?.result as string;
      if (content) {
        const success = importData(content);
        if (success) {
          toast.success('Successfully restored your StudyOS workspace');
        } else {
          toast.error('Invalid backup file format');
        }
      }
    };
    reader.readAsText(file);
  };

  const handleReset = () => {
    if (confirm('Are you sure you want to reset StudyOS data to initial defaults? All changes will be re-seeded.')) {
      resetAllData();
      toast.info('Workspace reset to defaults');
    }
  };

  const handleSaveSupabase = (e: React.FormEvent) => {
    e.preventDefault();
    SupabaseService.saveConfig(supabaseConfig);
    toast.success('Saved Supabase configuration');
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12 animate-fade-in">
      <div>
        <h1 className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Settings className="w-5 h-5 text-primary" />
          Settings & Preferences
        </h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Manage your profile, theme, AI provider, database sync, and data backups.
        </p>
      </div>

      {/* 1. Profile Section */}
      <div className="apple-glass-card rounded-[20px] p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-14 h-14 rounded-full bg-primary/15 border border-primary/25 flex items-center justify-center text-primary font-bold text-lg overflow-hidden shrink-0">
              {user?.avatar ? (
                <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <User className="w-6 h-6" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="font-heading text-sm font-semibold text-foreground truncate">{user?.name}</h3>
              <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
              <p className="text-[11px] text-muted-foreground pt-0.5 truncate">{user?.university} • {user?.major}</p>
            </div>
          </div>

          <Button size="sm" variant="outline" onClick={onOpenProfileModal}>
            Edit Profile
          </Button>
        </div>
      </div>

      {/* 2. Theme & Appearance */}
      <div className="apple-glass-card rounded-[20px] p-6 space-y-4">
        <h3 className="font-heading text-sm font-semibold text-foreground">Appearance</h3>
        <p className="text-xs text-muted-foreground">
          Choose between Warm Parchment Light and Rich Charcoal Dark themes designed for long study sessions.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div
            onClick={() => setTheme('light')}
            className={`p-5 rounded-2xl border cursor-pointer transition-all flex items-center gap-3.5 ${
              theme === 'light'
                ? 'border-primary bg-primary/15 ring-1 ring-primary'
                : 'border-border bg-card/50 hover:bg-card'
            }`}
          >
            <Sun className="w-5 h-5 text-accent shrink-0" />
            <div>
              <p className="text-xs font-semibold text-foreground">Light Mode (Warm Parchment)</p>
              <p className="text-[11px] text-muted-foreground">Soft cream canvas with muted olive accents</p>
            </div>
          </div>

          <div
            onClick={() => setTheme('dark')}
            className={`p-5 rounded-2xl border cursor-pointer transition-all flex items-center gap-3.5 ${
              theme === 'dark'
                ? 'border-primary bg-primary/15 ring-1 ring-primary'
                : 'border-border bg-card/50 hover:bg-card'
            }`}
          >
            <Moon className="w-5 h-5 text-primary shrink-0" />
            <div>
              <p className="text-xs font-semibold text-foreground">Dark Mode (Holographic HUD)</p>
              <p className="text-[11px] text-muted-foreground">Deep space-black with glowing cyan &amp; arc-gold</p>
            </div>
          </div>
        </div>

        {/* Reduce Effects Accessibility Toggle */}
        <div className="pt-3 border-t border-border/70 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-foreground">Reduce Motion &amp; Visual Effects</p>
            <p className="text-[11px] text-muted-foreground">
              Simplifies background particles, cursor glow, and transitions for maximum battery or comfort.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={reduceEffects}
            onClick={toggleReduceEffects}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border border-border transition-colors ${
              reduceEffects ? 'bg-primary' : 'bg-muted'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-background shadow-sm transition-transform ${
                reduceEffects ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Global Sci-Fi Sound FX Toggle (default OFF) */}
        <div className="pt-3 border-t border-border/70 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-foreground">Holographic UI Sound FX</p>
            <p className="text-[11px] text-muted-foreground">
              Synthesized Web Audio interface clicks, transition whooshes, and harmonic chimes (off by default).
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={soundEnabled}
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              sound.setSoundEnabled(next);
            }}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border border-border transition-colors ${
              soundEnabled ? 'bg-primary' : 'bg-muted'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-background shadow-sm transition-transform ${
                soundEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* 3. Live AI Model Integration */}
      <div className="apple-glass-card rounded-[20px] p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-accent" />
            <h3 className="font-heading text-sm font-semibold text-foreground">Live AI Assistant Engine</h3>
          </div>
          <Button
            size="sm"
            onClick={() => setIsAIModalOpen(true)}
            icon={<Key className="w-3.5 h-3.5" />}
          >
            Configure AI Key
          </Button>
        </div>

        <p className="text-xs text-muted-foreground leading-relaxed">
          Connect Groq LPU, DeepSeek, Google Gemini, Sarvam AI, or OpenAI to power real-time explanations, quizzes, and flashcards.
        </p>

        <div className="p-4 bg-muted/40 rounded-2xl border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${isAIConfigured ? 'bg-success animate-pulse' : 'bg-accent'}`} />
              <span className="text-xs font-semibold text-foreground capitalize">
                {aiConfig.provider}
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-card border border-border text-muted-foreground">
                {aiConfig.model}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {isAIConfigured
                ? 'API key stored locally in your browser.'
                : 'No API key configured yet.'}
            </p>
          </div>

          <a
            href="https://aistudio.google.com/app/apikey"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-foreground hover:underline font-medium shrink-0"
          >
            <span>Get Free Gemini Key</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* 4. Cloud Database & Supabase Integration */}
      <div className="apple-glass-card rounded-[20px] p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-primary" />
            <h3 className="font-heading text-sm font-semibold text-foreground">Cloud Sync & Supabase</h3>
          </div>
          <Button size="sm" variant="outline" icon={copiedSql ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />} onClick={handleCopySql}>
            Copy SQL Schema
          </Button>
        </div>

        <p className="text-xs text-muted-foreground leading-relaxed">
          Pair StudyOS with your private Supabase PostgreSQL database for multi-device synchronization.
        </p>

        <form onSubmit={handleSaveSupabase} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Supabase Project URL"
              placeholder="https://xyz.supabase.co"
              value={supabaseConfig.url}
              onChange={e => setSupabaseConfig({ ...supabaseConfig, url: e.target.value })}
            />
            <Input
              label="Supabase Anon Public Key"
              placeholder="eyJhbGciOi..."
              value={supabaseConfig.anonKey}
              onChange={e => setSupabaseConfig({ ...supabaseConfig, anonKey: e.target.value })}
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="supabase-enabled"
                checked={supabaseConfig.enabled}
                onChange={e => setSupabaseConfig({ ...supabaseConfig, enabled: e.target.checked })}
                className="w-4 h-4 rounded accent-primary"
              />
              <label htmlFor="supabase-enabled" className="text-xs text-foreground cursor-pointer">
                Enable cloud sync for this browser session
              </label>
            </div>

            <Button type="submit" size="sm">
              Save Credentials
            </Button>
          </div>
        </form>
      </div>

      {/* 5. Data Backup, Export & Reset */}
      <div className="apple-glass-card rounded-[20px] p-6 space-y-4">
        <h3 className="font-heading text-sm font-semibold text-foreground">Data Portability & Backups</h3>
        <p className="text-xs text-muted-foreground">
          Your data is stored locally in your browser. Export a snapshot anytime or restore from a JSON backup.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button variant="outline" size="sm" icon={<Download className="w-4 h-4" />} onClick={handleExportBackup}>
            Export Data (.json)
          </Button>

          <label className="cursor-pointer">
            <input type="file" accept=".json" onChange={handleImportBackup} className="hidden" />
            <div className="inline-flex items-center justify-center font-medium bg-card/70 text-foreground hover:bg-card text-xs px-3 py-1.5 rounded-xl gap-1.5 border border-border shadow-subtle">
              <Upload className="w-3.5 h-3.5" />
              Import Data (.json)
            </div>
          </label>

          <Button variant="danger" size="sm" icon={<RefreshCw className="w-4 h-4" />} onClick={handleReset} className="ml-auto">
            Reset to Defaults
          </Button>
        </div>
      </div>

      <AIConfigModal
        isOpen={isAIModalOpen}
        onClose={() => setIsAIModalOpen(false)}
        onSaved={newConfig => setAiConfig(newConfig)}
      />
    </div>
  );
};
