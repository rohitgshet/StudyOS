import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { AIService, AIConfig } from '../../lib/ai';
import { useToast } from '../common/Toast';
import { Key, Sparkles, CheckCircle2, AlertCircle, ExternalLink, Eye, EyeOff, Bot, Languages, Brain, Zap } from 'lucide-react';

interface AIConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: (config: AIConfig) => void;
}

export const AIConfigModal: React.FC<AIConfigModalProps> = ({ isOpen, onClose, onSaved }) => {
  const toast = useToast();
  const [config, setConfig] = useState<AIConfig>(() => AIService.getConfig());
  const [showKey, setShowKey] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string; updatedModel?: string } | null>(null);
  const [availableGeminiModels, setAvailableGeminiModels] = useState<{ name: string; version: 'v1' | 'v1beta' }[]>([]);

  useEffect(() => {
    if (isOpen) {
      const current = AIService.getConfig();
      setConfig(current);
      setTestResult(null);

      if (current.provider === 'gemini' && current.apiKey.trim().length > 5) {
        AIService.fetchAvailableGeminiModels(current.apiKey).then(models => {
          if (models.length > 0) setAvailableGeminiModels(models);
        });
      }
    }
  }, [isOpen]);

  const handleTest = async () => {
    setIsTesting(true);
    setTestResult(null);
    const result = await AIService.testConnection(config);
    setIsTesting(false);
    setTestResult(result);
    if (result.success) {
      if (result.updatedModel && result.updatedModel !== config.model) {
        setConfig(prev => ({ ...prev, model: result.updatedModel! }));
      }
      toast.success('Live AI connection verified');
    } else {
      toast.error('Connection test failed: ' + result.message);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    AIService.saveConfig(config);
    toast.success('Saved live AI configuration');
    onSaved(config);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Connect Live Academic AI"
      description="Configure Groq LPU, DeepSeek, Google Gemini, Sarvam AI, or OpenAI"
      maxWidth="md"
    >
      <form onSubmit={handleSave} className="space-y-4">
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            AI Provider
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() =>
                setConfig({
                  ...config,
                  provider: 'groq',
                  apiKey: config.apiKey?.startsWith('gsk_') ? config.apiKey : '',
                  model: 'openai/gpt-oss-120b',
                })
              }
              className={`p-3 rounded-2xl border text-left transition-all ${
                config.provider === 'groq'
                  ? 'border-primary bg-primary/15 text-foreground ring-1 ring-primary font-semibold'
                  : 'border-border bg-card/60 text-foreground hover:bg-card'
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1">
                <Zap className="w-3.5 h-3.5 text-accent" />
                <span className="text-xs">Groq LPU</span>
              </div>
              <span className="text-[10px] text-muted-foreground block">Ultra-Fast</span>
            </button>

            <button
              type="button"
              onClick={() => setConfig({ ...config, provider: 'deepseek', model: 'deepseek-chat' })}
              className={`p-3 rounded-2xl border text-left transition-all ${
                config.provider === 'deepseek'
                  ? 'border-primary bg-primary/15 text-foreground ring-1 ring-primary font-semibold'
                  : 'border-border bg-card/60 text-foreground hover:bg-card'
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1">
                <Brain className="w-3.5 h-3.5 text-primary" />
                <span className="text-xs">DeepSeek AI</span>
              </div>
              <span className="text-[10px] text-muted-foreground block">V3 & R1</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setConfig({
                  ...config,
                  provider: 'gemini',
                  apiKey: config.apiKey?.startsWith('AIza') ? config.apiKey : (import.meta.env.VITE_GEMINI_API_KEY || ''),
                  model: config.model.includes('gemini') ? config.model : 'gemini-flash-latest',
                  apiVersion: 'v1beta',
                })
              }
              className={`p-3 rounded-2xl border text-left transition-all ${
                config.provider === 'gemini'
                  ? 'border-primary bg-primary/15 text-foreground ring-1 ring-primary font-semibold'
                  : 'border-border bg-card/60 text-foreground hover:bg-card'
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1">
                <Sparkles className="w-3.5 h-3.5 text-primary" />
                <span className="text-xs">Google Gemini</span>
              </div>
              <span className="text-[10px] text-success block">Free Tier</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setConfig({
                  ...config,
                  provider: 'sarvam',
                  model: config.model.includes('sarvam') ? config.model : 'sarvam-105b',
                })
              }
              className={`p-3 rounded-2xl border text-left transition-all ${
                config.provider === 'sarvam'
                  ? 'border-primary bg-primary/15 text-foreground ring-1 ring-primary font-semibold'
                  : 'border-border bg-card/60 text-foreground hover:bg-card'
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1">
                <Languages className="w-3.5 h-3.5 text-accent" />
                <span className="text-xs">Sarvam AI</span>
              </div>
              <span className="text-[10px] text-muted-foreground block">Indic & English</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setConfig({
                  ...config,
                  provider: 'openai',
                  model: config.model.includes('gpt') ? config.model : 'gpt-4o-mini',
                })
              }
              className={`p-3 rounded-2xl border text-left transition-all ${
                config.provider === 'openai'
                  ? 'border-primary bg-primary/15 text-foreground ring-1 ring-primary font-semibold'
                  : 'border-border bg-card/60 text-foreground hover:bg-card'
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1">
                <Bot className="w-3.5 h-3.5 text-primary" />
                <span className="text-xs">OpenAI</span>
              </div>
              <span className="text-[10px] text-muted-foreground block">GPT-4o / Mini</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setConfig({
                  ...config,
                  provider: 'custom',
                  customBaseUrl: config.customBaseUrl || 'https://openrouter.ai/api/v1',
                })
              }
              className={`p-3 rounded-2xl border text-left transition-all ${
                config.provider === 'custom'
                  ? 'border-primary bg-primary/15 text-foreground ring-1 ring-primary font-semibold'
                  : 'border-border bg-card/60 text-foreground hover:bg-card'
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1">
                <Key className="w-3.5 h-3.5 text-accent" />
                <span className="text-xs">Custom / Local</span>
              </div>
              <span className="text-[10px] text-muted-foreground block">Ollama / Router</span>
            </button>
          </div>
        </div>

        {config.provider === 'groq' && (
          <div className="p-3 bg-muted/50 border border-border rounded-2xl flex items-center justify-between text-xs text-foreground">
            <div>
              <p className="font-semibold">Groq LPU Inference</p>
              <p className="text-[11px] text-muted-foreground">High-speed API key pre-configured for instant answers.</p>
            </div>
            <a
              href="https://console.groq.com/keys"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-card border border-border text-foreground font-medium text-xs hover:bg-muted shrink-0"
            >
              <span>Console</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}

        {config.provider !== 'antigravity' && (
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-muted-foreground">
              {config.provider === 'groq'
                ? 'Groq API Key (gsk_...)'
                : config.provider === 'deepseek'
                ? 'DeepSeek API Key'
                : config.provider === 'gemini'
                ? 'Gemini API Key'
                : config.provider === 'sarvam'
                ? 'Sarvam API Subscription Key'
                : config.provider === 'openai'
                ? 'OpenAI API Key'
                : 'API Key'}
            </label>
            <div className="relative flex items-center">
              <input
                type={showKey ? 'text' : 'password'}
                placeholder="Enter API key..."
                value={config.apiKey}
                onChange={e => {
                  const newKey = e.target.value;
                  setConfig({ ...config, apiKey: newKey });
                  setTestResult(null);
                  if (config.provider === 'gemini' && newKey.trim().length > 10) {
                    AIService.fetchAvailableGeminiModels(newKey).then(models => {
                      if (models.length > 0) setAvailableGeminiModels(models);
                    });
                  }
                }}
                required
                className="w-full bg-card/80 dark:bg-white/[0.04] border border-border text-foreground text-sm rounded-xl pl-3.5 pr-10 py-2 outline-none focus:border-primary font-mono"
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-3 text-muted-foreground hover:text-foreground p-0.5"
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-muted-foreground">Model</label>
          {config.provider === 'groq' ? (
            <select
              value={config.model}
              onChange={e => setConfig({ ...config, model: e.target.value })}
              className="w-full bg-card/80 dark:bg-white/[0.04] border border-border text-foreground text-xs rounded-xl px-3 py-2.5 outline-none focus:border-primary"
            >
              <option value="openai/gpt-oss-120b">openai/gpt-oss-120b (Recommended — Fast & Accurate)</option>
              <option value="qwen/qwen3.8-27b">qwen/qwen3.8-27b (Qwen 3.8 27B)</option>
              <option value="openai/gpt-oss-20b">openai/gpt-oss-20b (Lightweight Fast)</option>
              <option value="llama-3.3-70b-versatile">llama-3.3-70b-versatile (Llama 3.3 70B)</option>
            </select>
          ) : config.provider === 'deepseek' ? (
            <select
              value={config.model}
              onChange={e => setConfig({ ...config, model: e.target.value })}
              className="w-full bg-card/80 dark:bg-white/[0.04] border border-border text-foreground text-xs rounded-xl px-3 py-2.5 outline-none focus:border-primary"
            >
              <option value="deepseek-chat">deepseek-chat (DeepSeek-V3)</option>
              <option value="deepseek-reasoner">deepseek-reasoner (DeepSeek-R1)</option>
            </select>
          ) : config.provider === 'gemini' ? (
            <select
              value={config.model}
              onChange={e => {
                const selected = e.target.value;
                const match = availableGeminiModels.find(m => m.name === selected);
                setConfig({
                  ...config,
                  model: selected,
                  apiVersion: match ? match.version : 'v1beta',
                });
              }}
              className="w-full bg-card/80 dark:bg-white/[0.04] border border-border text-foreground text-xs rounded-xl px-3 py-2.5 outline-none focus:border-primary"
            >
              <option value="gemini-flash-latest">gemini-flash-latest (Recommended — Verified Live)</option>
              <option value="gemini-flash-lite-latest">gemini-flash-lite-latest (Ultra-Fast)</option>
              <option value="gemini-pro-latest">gemini-pro-latest (Deep Reasoning)</option>
              <option value="gemma-4-31b-it">gemma-4-31b-it</option>
              {availableGeminiModels
                .filter(m => !['gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-pro-latest', 'gemma-4-31b-it'].includes(m.name))
                .map(m => (
                  <option key={m.name} value={m.name}>
                    {m.name} ({m.version})
                  </option>
                ))}
            </select>
          ) : config.provider === 'sarvam' ? (
            <select
              value={config.model}
              onChange={e => setConfig({ ...config, model: e.target.value })}
              className="w-full bg-card/80 dark:bg-white/[0.04] border border-border text-foreground text-xs rounded-xl px-3 py-2.5 outline-none focus:border-primary"
            >
              <option value="sarvam-105b">sarvam-105b (Flagship Indic & English)</option>
              <option value="sarvam-105b-conversations">sarvam-105b-conversations (Tutoring & Dialogue)</option>
            </select>
          ) : config.provider === 'openai' ? (
            <select
              value={config.model}
              onChange={e => setConfig({ ...config, model: e.target.value })}
              className="w-full bg-card/80 dark:bg-white/[0.04] border border-border text-foreground text-xs rounded-xl px-3 py-2.5 outline-none focus:border-primary"
            >
              <option value="gpt-4o-mini">gpt-4o-mini (Fast & Affordable)</option>
              <option value="gpt-4o">gpt-4o (Flagship)</option>
            </select>
          ) : (
            <div className="space-y-2">
              <Input
                label="Custom Base URL"
                placeholder="https://openrouter.ai/api/v1"
                value={config.customBaseUrl || ''}
                onChange={e => setConfig({ ...config, customBaseUrl: e.target.value })}
              />
              <Input
                label="Model Identifier"
                placeholder="e.g. meta-llama/llama-3.2-3b-instruct"
                value={config.model}
                onChange={e => setConfig({ ...config, model: e.target.value })}
              />
            </div>
          )}
        </div>

        {testResult && (
          <div
            className={`p-3 rounded-2xl text-xs flex items-center gap-2 border ${
              testResult.success
                ? 'bg-success/15 border-success/30 text-[#45664B] dark:text-[#9BC4A2]'
                : 'bg-danger/15 border-danger/30 text-danger'
            }`}
          >
            {testResult.success ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span className="font-medium truncate">{testResult.message}</span>
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-border/70">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleTest}
            disabled={isTesting || (!config.apiKey.trim() && config.provider !== 'antigravity')}
          >
            {isTesting ? 'Verifying...' : 'Test Connection'}
          </Button>

          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Save & Connect
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
