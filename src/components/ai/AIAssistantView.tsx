import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useStudyData } from '../../context/StudyDataContext';
import { AIConversationMessage } from '../../types';
import { Button } from '../common/Button';
import { FlashcardDeck } from './FlashcardDeck';
import { AIConfigModal } from './AIConfigModal';
import { AIService, AIConfig } from '../../lib/ai';
import {
  extractTextFromStudyFile,
  chunkDocumentText,
  retrieveRelevantChunks,
} from '../../lib/learningEngine';
import { MarkdownView } from '../common/MarkdownView';
import { useToast } from '../common/Toast';
import {
  Sparkles,
  Send,
  CheckCircle2,
  Layers,
  User,
  Key,
  ExternalLink,
  Settings,
  Lightbulb,
  FileUp,
  FileText,
  Trash2,
  Award,
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const AIAssistantView: React.FC = () => {
  const {
    subjects,
    notes,
    exams,
    tasks,
    flashcards,
    documents,
    weakTopicThreshold,
    addFlashcard,
    addDocument,
    deleteDocument,
    recordQuizAttempt,
  } = useStudyData();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState<'chat' | 'flashcards' | 'documents'>('chat');
  const [mode, setMode] = useState<'explain' | 'quiz' | 'flashcards' | 'plan'>('explain');
  const [inputQuery, setInputQuery] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [docSubjectId, setDocSubjectId] = useState<string>(subjects[0]?.id || '');
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [aiConfig, setAiConfig] = useState<AIConfig>(() => AIService.getConfig());

  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizTopicsByMsg, setQuizTopicsByMsg] = useState<Record<string, string>>({});
  const [recordedQuizMsgs, setRecordedQuizMsgs] = useState<Record<string, boolean>>({});

  const [messages, setMessages] = useState<AIConversationMessage[]>([
    {
      id: 'msg_welcome',
      role: 'assistant',
      content: `Hello! I am your **StudyOS Academic AI Assistant**.

I am connected to your enrolled subjects, active notes, and upcoming examinations.

Here is how I can help:
- **Concept Explanation**: Break down complex theories, algorithms, and formulas with clear analogies.
- **Practice Quizzes**: Generate exam-style multiple-choice questions with detailed explanations.
- **Smart Flashcards**: Create active-recall flashcard pairs and save them to your deck.
- **Revision Plans**: Build day-by-day exam preparation schedules tailored to your deadlines.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const isConfigured = AIService.isConfigured();

  const dynamicPresets = [
    ...(subjects.length > 0
      ? [
          {
            label: `Explain ${subjects[0].code} Core Topic`,
            mode: 'explain' as const,
            query: `Explain the fundamental concept of ${subjects[0].name} with an intuitive real-world analogy.`,
          },
          {
            label: `Quiz me on ${subjects[0].code}`,
            mode: 'quiz' as const,
            query: `Generate a challenging exam-level quiz on ${subjects[0].name}.`,
          },
        ]
      : []),
    ...(exams.length > 0
      ? [
          {
            label: `Revision Plan for ${exams[0].title}`,
            mode: 'plan' as const,
            query: `Create an intensive 7-day revision roadmap for my upcoming ${exams[0].title} on ${exams[0].date}.`,
          },
        ]
      : [
          {
            label: '7-Day High-Yield Revision Plan',
            mode: 'plan' as const,
            query: 'Create a 7-day exam revision roadmap for high retention.',
          },
        ]),
    {
      label: 'Flashcards: High-Yield Definitions',
      mode: 'flashcards' as const,
      query: subjects[1]
        ? `Generate 3 active-recall flashcards for ${subjects[1].name}.`
        : 'Generate 3 active-recall flashcards on Time Complexity and Master Theorem.',
    },
  ];

  const handleSend = async (overrideQuery?: string, overrideMode?: typeof mode) => {
    const query = overrideQuery || inputQuery;
    const currentMode = overrideMode || mode;
    if (!query.trim() || isGenerating) return;

    const userMsg: AIConversationMessage = {
      id: 'msg_' + Date.now(),
      role: 'user',
      content: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages(prev => [...prev, userMsg]);
    setInputQuery('');
    setIsGenerating(true);

    const contextPayload = { subjects, exams, tasks, notes };
    const matchedChunks =
      documents.length > 0 ? retrieveRelevantChunks(query, documents, 3) : [];
    const groundedPrompt =
      matchedChunks.length > 0
        ? `${query}\n\n[Relevant Study Material Passages]:\n${matchedChunks
            .map(c => `- (${c.documentTitle}, Passage ${c.chunkIndex + 1}): ${c.content}`)
            .join('\n')}`
        : query;
    const sourcesFooter =
      matchedChunks.length > 0
        ? `\n\n---\n**Sources:** ${Array.from(new Set(matchedChunks.map(c => c.documentTitle))).join(', ')}`
        : '';

    try {
      let assistantMsg: AIConversationMessage;

      if (currentMode === 'quiz') {
        const result = await AIService.generateQuiz(groundedPrompt, contextPayload);
        const msgId = 'msg_' + (Date.now() + 1);
        setQuizTopicsByMsg(prev => ({ ...prev, [msgId]: query }));
        assistantMsg = {
          id: msgId,
          role: 'assistant',
          type: 'quiz',
          content: result.text + sourcesFooter,
          quizData: result.quizData,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
      } else if (currentMode === 'flashcards') {
        const result = await AIService.generateFlashcards(groundedPrompt, contextPayload);

        result.cards.forEach(card => {
          addFlashcard({
            front: card.front,
            back: card.back,
            mastery: 'good',
          });
        });

        assistantMsg = {
          id: 'msg_' + (Date.now() + 1),
          role: 'assistant',
          type: 'flashcards',
          content: `Generated **${result.cards.length} new flashcards** on **${query}** and added them to your Spaced Repetition Deck.\n\n${result.cards
            .map((c, i) => `${i + 1}. **${c.front}**`)
            .join('\n')}\n\n*${result.summary}*${sourcesFooter}\n\nReview them in the **Flashcard Deck** tab above.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };

        try {
          confetti({ particleCount: 35, spread: 50, origin: { y: 0.7 } });
        } catch {}
      } else if (currentMode === 'plan') {
        const planText = await AIService.generateRevisionPlan(groundedPrompt, contextPayload);
        assistantMsg = {
          id: 'msg_' + (Date.now() + 1),
          role: 'assistant',
          type: 'plan',
          content: planText + sourcesFooter,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
      } else {
        const explanationText = await AIService.generateExplanation(groundedPrompt, contextPayload);
        assistantMsg = {
          id: 'msg_' + (Date.now() + 1),
          role: 'assistant',
          type: 'explanation',
          content: explanationText + sourcesFooter,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
      }

      setMessages(prev => [...prev, assistantMsg]);
    } catch (err: unknown) {
      const errMsg = (err as Error).message || 'Failed to communicate with AI provider.';
      toast.error('AI Error: ' + errMsg);

      const errorMsg: AIConversationMessage = {
        id: 'msg_' + (Date.now() + 1),
        role: 'assistant',
        type: 'explanation',
        content: `**AI Service Connection Error**\n\n${errMsg}\n\nClick **Configure** to check your API key or test your connection.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSelectQuizOption = (msgId: string, quizIndex: number, optionIndex: number) => {
    setQuizAnswers(prev => ({ ...prev, [`${msgId}_${quizIndex}`]: optionIndex }));
  };

  const handleRecordQuizScore = (msg: AIConversationMessage) => {
    if (!msg.quizData || recordedQuizMsgs[msg.id]) return;
    const total = msg.quizData.length;
    const correct = msg.quizData.reduce((acc, q, idx) => {
      return acc + (quizAnswers[`${msg.id}_${idx}`] === q.correctIndex ? 1 : 0);
    }, 0);
    const topic = quizTopicsByMsg[msg.id] || 'General Practice Quiz';
    const attempt = recordQuizAttempt({
      topic,
      subjectId: subjects[0]?.id,
      score: correct,
      totalQuestions: total,
    });
    setRecordedQuizMsgs(prev => ({ ...prev, [msg.id]: true }));
    if (attempt.percentage < weakTopicThreshold) {
      toast.info(`Score ${attempt.percentage}% saved — flagged as weak area & added to Adaptive Study Plan`);
    } else {
      toast.success(`Score ${attempt.percentage}% saved to Quiz History`);
    }
  };

  const handleUploadStudyFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingDoc(true);
    try {
      const text = await extractTextFromStudyFile(file);
      if (!text || text.length < 20) {
        toast.error('Could not extract readable text from this file. Try a text-based PDF, .txt, or .md file.');
        return;
      }
      const docId = 'doc_' + Date.now();
      const title = file.name.replace(/\.[^/.]+$/, '');
      const chunks = chunkDocumentText(text, docId, title);
      addDocument({
        title,
        fileName: file.name,
        subjectId: docSubjectId || undefined,
        fileSizeBytes: file.size,
        extractedLength: text.length,
        chunks,
      });
      toast.success(`Indexed "${title}" (${chunks.length} passages) for AI Q&A`);
    } catch {
      toast.error('Failed to process uploaded study file');
    } finally {
      setIsUploadingDoc(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-fade-in">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-accent" />
              AI Study Assistant
            </h1>

            <button
              onClick={() => setIsConfigModalOpen(true)}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium transition-all border ${
                isConfigured
                  ? 'bg-success/15 text-[#45664B] dark:text-[#9BC4A2] border-success/30 hover:bg-success/20'
                  : 'bg-accent/15 text-[#7A4F2B] dark:text-[#EBC8A6] border-accent/30 hover:bg-accent/25'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${isConfigured ? 'bg-success animate-pulse' : 'bg-accent'}`} />
              <span>
                {isConfigured
                  ? `Live: ${aiConfig.provider === 'groq' ? 'Groq LPU' : aiConfig.provider === 'deepseek' ? 'DeepSeek AI' : aiConfig.provider === 'gemini' ? 'Google Gemini' : aiConfig.provider === 'sarvam' ? 'Sarvam AI' : aiConfig.provider === 'openai' ? 'OpenAI' : 'Custom LLM'}`
                  : 'Connect Live AI'}
              </span>
              <Settings className="w-3 h-3 ml-0.5 opacity-70" />
            </button>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Context-aware tutor for concept breakdowns, quizzes, and spaced-repetition flashcards.
          </p>
        </div>

        {/* Tab Toggle */}
        <div className="flex flex-wrap items-center bg-muted/70 border border-border p-1 rounded-full self-start sm:self-auto gap-0.5">
          <button
            onClick={() => setActiveTab('chat')}
            className={`px-4 py-1.5 text-xs font-medium rounded-full transition-all ${
              activeTab === 'chat'
                ? 'bg-[#252522] text-[#F7F5F0] dark:bg-[#B3B69A] dark:text-[#111210] font-semibold shadow-subtle'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Assistant Chat
          </button>
          <button
            onClick={() => setActiveTab('documents')}
            className={`px-4 py-1.5 text-xs font-medium rounded-full transition-all flex items-center gap-1.5 ${
              activeTab === 'documents'
                ? 'bg-[#252522] text-[#F7F5F0] dark:bg-[#B3B69A] dark:text-[#111210] font-semibold shadow-subtle'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Study PDFs ({documents.length})
          </button>
          <button
            onClick={() => setActiveTab('flashcards')}
            className={`px-4 py-1.5 text-xs font-medium rounded-full transition-all flex items-center gap-1.5 ${
              activeTab === 'flashcards'
                ? 'bg-[#252522] text-[#F7F5F0] dark:bg-[#B3B69A] dark:text-[#111210] font-semibold shadow-subtle'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Flashcards ({flashcards.length})
          </button>
        </div>
      </div>

      {activeTab === 'flashcards' ? (
        <div className="py-6">
          <FlashcardDeck cards={flashcards} />
        </div>
      ) : activeTab === 'documents' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 apple-glass-card rounded-[20px] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <FileUp className="w-4 h-4 text-primary" />
              <h3 className="font-heading text-sm font-semibold text-foreground">Upload Study Material</h3>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Upload text-based PDF notes, `.md`, or `.txt` files. StudyOS extracts text passages so the AI Assistant can answer questions grounded in your material.
            </p>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Associate Subject</label>
              <select
                value={docSubjectId}
                onChange={e => setDocSubjectId(e.target.value)}
                className="w-full bg-card/80 dark:bg-white/[0.04] border border-border text-foreground text-xs rounded-xl px-3 py-2.5 outline-none"
              >
                <option value="">General Study Material</option>
                {subjects.map(s => (
                  <option key={s.id} value={s.id}>{s.code}: {s.name}</option>
                ))}
              </select>
            </div>

            <label className="block cursor-pointer">
              <input
                type="file"
                accept=".pdf,.txt,.md,.csv"
                onChange={handleUploadStudyFile}
                disabled={isUploadingDoc}
                className="hidden"
              />
              <div className="border-2 border-dashed border-border hover:border-primary/60 rounded-2xl p-8 text-center transition-colors bg-card/40">
                <FileUp className="w-7 h-7 text-primary mx-auto mb-2" />
                <p className="text-xs font-semibold text-foreground">
                  {isUploadingDoc ? 'Extracting & chunking passages...' : 'Click to upload PDF, Markdown, or Text'}
                </p>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Passages are indexed locally for document-grounded Q&A
                </p>
              </div>
            </label>
          </div>

          <div className="lg:col-span-7 apple-glass-card rounded-[20px] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-sm font-semibold text-foreground">Indexed Study Documents ({documents.length})</h3>
              <span className="text-[11px] font-mono text-muted-foreground">
                {documents.reduce((sum, d) => sum + d.chunks.length, 0)} total passages
              </span>
            </div>

            {documents.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground border border-dashed border-border rounded-2xl">
                No study documents uploaded yet. Upload a PDF or notes file to enable document-grounded AI answers.
              </div>
            ) : (
              <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
                {documents.map(doc => {
                  const sub = subjects.find(s => s.id === doc.subjectId);
                  return (
                    <div key={doc.id} className="p-4 rounded-2xl border border-border bg-card/60 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-primary shrink-0" />
                            <h4 className="font-heading text-xs font-semibold text-foreground truncate">{doc.title}</h4>
                            {sub && (
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                                {sub.code}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-muted-foreground font-mono mt-1">
                            {doc.fileName} • {doc.chunks.length} chunks • {Math.round(doc.extractedLength / 100) / 10}k chars
                          </p>
                        </div>

                        <button
                          onClick={() => {
                            deleteDocument(doc.id);
                            toast.info(`Removed "${doc.title}"`);
                          }}
                          className="p-1.5 text-muted-foreground hover:text-danger rounded-lg hover:bg-danger/10 transition-colors"
                          title="Delete document"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {doc.chunks[0] && (
                        <p className="text-[11px] text-muted-foreground line-clamp-2 bg-muted/40 p-2.5 rounded-xl font-mono">
                          {doc.chunks[0].content}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Chat Stream */}
          <div className="lg:col-span-8 apple-glass-card rounded-[20px] flex flex-col h-[670px] overflow-hidden">
            {/* Mode Selector */}
            <div className="p-3.5 border-b border-border/70 bg-muted/30 flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mr-1">
                Mode:
              </span>
              {[
                { id: 'explain' as const, label: 'Explain Concept' },
                { id: 'quiz' as const, label: 'Practice Quiz' },
                { id: 'flashcards' as const, label: 'Flashcard Maker' },
                { id: 'plan' as const, label: 'Study Plan' },
              ].map(m => (
                <button
                  key={m.id}
                  onClick={() => setMode(m.id)}
                  className={`px-3 py-1 text-xs rounded-full font-medium transition-all ${
                    mode === m.id
                      ? 'bg-[#252522] text-[#F7F5F0] dark:bg-[#B3B69A] dark:text-[#111210] shadow-subtle font-semibold'
                      : 'bg-card/60 border border-border text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {!isConfigured && (
              <div className="mx-4 mt-3 p-3 bg-primary/10 border border-primary/25 rounded-2xl flex items-center justify-between text-xs gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Sparkles className="w-4 h-4 text-primary shrink-0" />
                  <span className="text-foreground text-[11px] truncate">
                    <strong>Connect Live AI:</strong> Configure Groq LPU, DeepSeek, Gemini, or OpenAI for live responses.
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href="https://aistudio.google.com/app/apikey"
                    target="_blank"
                    rel="noreferrer"
                    className="hidden sm:inline-flex items-center gap-1 text-[11px] text-foreground hover:underline font-medium px-2 py-1"
                  >
                    <span>Free Key</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <Button size="sm" onClick={() => setIsConfigModalOpen(true)}>
                    Connect
                  </Button>
                </div>
              </div>
            )}

            {/* Messages Scroll Area */}
            <div className="flex-1 p-5 overflow-y-auto space-y-4">
              {messages.map(msg => (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role === 'assistant' && (
                    <div className="w-7 h-7 rounded-full bg-primary/15 border border-primary/25 flex items-center justify-center shrink-0 mt-0.5">
                      <Sparkles className="w-3.5 h-3.5 text-primary" />
                    </div>
                  )}

                  <div
                    className={`max-w-2xl rounded-2xl p-4 sm:p-5 text-xs leading-relaxed space-y-2.5 ${
                      msg.role === 'user'
                        ? 'bg-[#252522] text-[#F7F5F0] dark:bg-[#B3B69A] dark:text-[#111210] font-medium shadow-subtle'
                        : 'bg-card/80 dark:bg-white/[0.04] text-foreground border border-border'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <div className="whitespace-pre-wrap font-sans">{msg.content}</div>
                    ) : (
                      <MarkdownView content={msg.content} />
                    )}

                    {msg.quizData && (
                      <div className="space-y-4 pt-3 border-t border-border/70">
                        {msg.quizData.map((q, qIdx) => {
                          const userSelected = quizAnswers[`${msg.id}_${qIdx}`];
                          const hasAnswered = userSelected !== undefined;

                          return (
                            <div key={qIdx} className="bg-muted/40 border border-border p-4 rounded-2xl space-y-2.5">
                              <p className="font-semibold text-foreground">
                                Q{qIdx + 1}: {q.question}
                              </p>

                              <div className="space-y-2">
                                {q.options.map((opt, optIdx) => {
                                  let optionStyle = 'border-border bg-card/70 hover:bg-card text-foreground';

                                  if (hasAnswered) {
                                    if (optIdx === q.correctIndex) {
                                      optionStyle = 'border-success bg-success/15 text-[#45664B] dark:text-[#9BC4A2] font-semibold';
                                    } else if (optIdx === userSelected) {
                                      optionStyle = 'border-danger bg-danger/15 text-danger';
                                    }
                                  }

                                  return (
                                    <motion.button
                                      key={optIdx}
                                      animate={
                                        hasAnswered && optIdx === userSelected && optIdx !== q.correctIndex
                                          ? { x: [0, -6, 6, -4, 4, 0] }
                                          : hasAnswered && optIdx === q.correctIndex
                                          ? { scale: [1, 1.02, 1] }
                                          : {}
                                      }
                                      transition={{ duration: 0.28 }}
                                      onClick={() => handleSelectQuizOption(msg.id, qIdx, optIdx)}
                                      disabled={hasAnswered}
                                      className={`w-full text-left p-2.5 rounded-xl border text-xs transition-colors flex items-center justify-between ${optionStyle}`}
                                    >
                                      <span>{opt}</span>
                                      {hasAnswered && optIdx === q.correctIndex && (
                                        <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
                                      )}
                                    </motion.button>
                                  );
                                })}
                              </div>

                              {hasAnswered && (
                                <div className="p-3 rounded-xl bg-muted/70 text-[11px] text-muted-foreground border border-border">
                                  <span className="font-semibold text-foreground block mb-0.5">Explanation:</span>
                                  {q.explanation}
                                </div>
                              )}
                            </div>
                          );
                        })}

                        {msg.quizData.every((_, idx) => quizAnswers[`${msg.id}_${idx}`] !== undefined) && (
                          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-primary/10 border border-primary/25">
                            <div className="flex items-center gap-2 text-xs">
                              <Award className="w-4 h-4 text-primary" />
                              <span className="font-semibold text-foreground">
                                Score:{' '}
                                {msg.quizData.reduce(
                                  (acc, q, idx) => acc + (quizAnswers[`${msg.id}_${idx}`] === q.correctIndex ? 1 : 0),
                                  0
                                )}{' '}
                                / {msg.quizData.length}
                              </span>
                            </div>
                            <Button
                              size="sm"
                              variant={recordedQuizMsgs[msg.id] ? 'outline' : 'primary'}
                              disabled={!!recordedQuizMsgs[msg.id]}
                              onClick={() => handleRecordQuizScore(msg)}
                            >
                              {recordedQuizMsgs[msg.id] ? 'Score Recorded' : 'Save Score & Update Plan'}
                            </Button>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="text-[10px] opacity-60 text-right font-mono">
                      {msg.timestamp}
                    </div>
                  </div>

                  {msg.role === 'user' && (
                    <div className="w-7 h-7 rounded-full bg-accent/20 border border-accent/30 flex items-center justify-center text-accent shrink-0 mt-0.5">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              ))}

              {isGenerating && (
                <div className="flex gap-3">
                  <div className="w-7 h-7 rounded-full bg-primary/15 border border-primary/25 flex items-center justify-center shrink-0 animate-spin">
                    <Sparkles className="w-3.5 h-3.5 text-primary" />
                  </div>
                  <div className="p-3.5 bg-card/80 rounded-2xl border border-border text-xs text-muted-foreground flex items-center gap-2">
                    <span className="animate-pulse">
                      {isConfigured ? `Querying ${aiConfig.model} with course context...` : 'Analyzing concepts & syllabus...'}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Chat Input Bar */}
            <form
              onSubmit={e => {
                e.preventDefault();
                handleSend();
              }}
              className="p-3.5 border-t border-border/70 bg-card/50 flex gap-2"
            >
              <input
                type="text"
                value={inputQuery}
                onChange={e => setInputQuery(e.target.value)}
                placeholder={
                  mode === 'explain'
                    ? 'Ask to explain any concept, formula, or algorithm...'
                    : mode === 'quiz'
                    ? 'Enter topic for quiz (e.g. Graph Algorithms)...'
                    : mode === 'flashcards'
                    ? 'Topic to turn into flashcards...'
                    : 'Exam or subject for revision plan...'
                }
                className="flex-1 bg-card dark:bg-white/[0.04] border border-border text-xs text-foreground rounded-xl px-4 py-2.5 outline-none focus:border-primary placeholder:text-muted-foreground/60"
              />
              <Button
                type="submit"
                size="sm"
                icon={<Send className="w-3.5 h-3.5" />}
                disabled={isGenerating}
              >
                Ask
              </Button>
            </form>
          </div>

          {/* Right Presets Sidebar */}
          <div className="lg:col-span-4 space-y-4">
            <div className="apple-glass-card rounded-[20px] p-6 space-y-3.5">
              <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-accent" />
                  Context-Aware Prompts
                </span>
                <span className="text-[10px] font-normal">Active Courses</span>
              </h3>

              <div className="space-y-2">
                {dynamicPresets.map((preset, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setMode(preset.mode);
                      handleSend(preset.query, preset.mode);
                    }}
                    className="w-full text-left p-3 rounded-2xl border border-border bg-card/50 hover:bg-card hover:border-primary/40 text-xs transition-colors"
                  >
                    <span className="font-semibold text-foreground block">
                      {preset.label}
                    </span>
                    <span className="text-[11px] text-muted-foreground truncate block mt-0.5">
                      {preset.query}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="apple-glass-card rounded-[20px] p-5 space-y-2 text-xs text-muted-foreground">
              <span className="font-heading font-semibold text-foreground flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-accent" />
                Enrolled Academic Context
              </span>
              <p className="text-[11px] leading-relaxed">
                Connected to {subjects.length} subjects ({subjects.map(s => s.code).join(', ')}), {exams.length} scheduled exams, and your notes library.
              </p>
            </div>

            <div className="apple-glass-card rounded-[20px] p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-heading text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-primary" />
                  Active Model Engine
                </span>
                <button
                  onClick={() => setIsConfigModalOpen(true)}
                  className="text-[11px] text-foreground hover:underline font-medium"
                >
                  Configure
                </button>
              </div>

              <div className="p-3 bg-muted/40 rounded-2xl border border-border text-xs space-y-1">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Provider:</span>
                  <span className="font-semibold text-foreground capitalize">{aiConfig.provider}</span>
                </div>
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Model:</span>
                  <span className="font-mono text-[11px] text-foreground">{aiConfig.model}</span>
                </div>
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Status:</span>
                  <span className={`font-semibold ${isConfigured ? 'text-success' : 'text-accent'}`}>
                    {isConfigured ? 'Live Connected' : 'Offline Mode'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <AIConfigModal
        isOpen={isConfigModalOpen}
        onClose={() => setIsConfigModalOpen(false)}
        onSaved={newConfig => setAiConfig(newConfig)}
      />
    </div>
  );
};
