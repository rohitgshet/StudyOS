import {
  DocumentChunk,
  Exam,
  QuizAttempt,
  StudyDocument,
  StudyPlanItem,
  Subject,
} from '../types';
import { generateId } from './utils';

/**
 * Extracts readable text from an uploaded study file (.txt, .md, or text-based .pdf).
 * For binary/compressed PDFs, falls back gracefully to readable text streams or prompts
 * the user to pair with the FastAPI + PyMuPDF backend when needed.
 */
export async function extractTextFromStudyFile(file: File): Promise<string> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.txt') || lower.endsWith('.md') || lower.endsWith('.csv')) {
    return await file.text();
  }

  // Basic client-side PDF text-stream extraction for uncompressed/readable PDFs
  const buffer = await file.arrayBuffer();
  const raw = new TextDecoder('latin1').decode(buffer);

  const extractedParts: string[] = [];
  // Extract text inside PDF parenthesized string literals (...) in text blocks
  const textBlockRegex = /BT[\s\S]*?ET/g;
  const blocks = raw.match(textBlockRegex) || [];
  for (const block of blocks) {
    const literalRegex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)/g;
    let match: RegExpExecArray | null;
    while ((match = literalRegex.exec(block)) !== null) {
      const cleaned = match[1]
        .replace(/\\n/g, '\n')
        .replace(/\\r/g, ' ')
        .replace(/\\t/g, ' ')
        .replace(/\\\(/g, '(')
        .replace(/\\\)/g, ')')
        .replace(/\\\\/g, '\\')
        .replace(/[^\x20-\x7E\n]/g, ' ')
        .trim();
      if (cleaned.length >= 2) {
        extractedParts.push(cleaned);
      }
    }
  }

  const combined = extractedParts.join(' ').replace(/\s+/g, ' ').trim();
  if (combined.length >= 40) {
    return combined;
  }

  // Fallback: extract printable ASCII runs if PDF uses non-standard text operators
  const asciiRuns = raw.match(/[A-Za-z0-9][A-Za-z0-9 ,.;:!?()\-/'"]{25,}/g) || [];
  const filteredRuns = asciiRuns.filter(
    r => !r.includes('endobj') && !r.includes('stream') && !r.includes('/Type') && !r.includes('/Filter')
  );
  return filteredRuns.join('\n').trim();
}

/**
 * Splits document text into overlapping chunks for passage retrieval.
 */
export function chunkDocumentText(
  text: string,
  documentId: string,
  documentTitle: string,
  chunkSize = 650,
  overlap = 100
): DocumentChunk[] {
  const normalized = text.replace(/\r\n/g, '\n').replace(/\s+/g, ' ').trim();
  if (!normalized) return [];

  const chunks: DocumentChunk[] = [];
  let start = 0;
  let index = 0;

  while (start < normalized.length) {
    const end = Math.min(normalized.length, start + chunkSize);
    const slice = normalized.slice(start, end).trim();
    if (slice.length > 0) {
      chunks.push({
        id: `chk_${documentId}_${index}`,
        documentId,
        documentTitle,
        chunkIndex: index,
        content: slice,
      });
      index += 1;
    }
    if (end >= normalized.length) break;
    start = Math.max(start + 1, end - overlap);
  }

  return chunks;
}

/**
 * Retrieves top-K relevant document passages using keyword overlap scoring.
 */
export function retrieveRelevantChunks(
  query: string,
  documents: StudyDocument[],
  topK = 4,
  subjectId?: string
): DocumentChunk[] {
  const tokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(t => t.length >= 3);

  const pool = documents
    .filter(d => !subjectId || !d.subjectId || d.subjectId === subjectId)
    .flatMap(d => d.chunks);

  if (pool.length === 0) return [];
  if (tokens.length === 0) return pool.slice(0, topK);

  const scored = pool.map(chunk => {
    const lower = chunk.content.toLowerCase();
    let score = 0;
    for (const tok of tokens) {
      if (lower.includes(tok)) {
        score += 1;
        // Bonus for exact word boundary match
        const wordMatches = lower.split(tok).length - 1;
        score += Math.min(3, wordMatches * 0.5);
      }
    }
    return { chunk, score };
  });

  const nonZero = scored
    .filter(s => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .map(s => s.chunk);

  return nonZero.length > 0 ? nonZero : pool.slice(0, Math.min(2, topK));
}

export interface TopicPerformanceSummary {
  topic: string;
  subjectId?: string;
  attemptsCount: number;
  averagePercentage: number;
  lastPercentage: number;
  isWeakArea: boolean;
}

/**
 * Deterministic Learning Engine: aggregates quiz attempts and flags weak topics
 * below the configurable mastery threshold.
 */
export function analyzeTopicPerformance(
  attempts: QuizAttempt[],
  weakThresholdPercent = 60
): TopicPerformanceSummary[] {
  const map = new Map<string, QuizAttempt[]>();

  for (const attempt of attempts) {
    const key = attempt.topic.trim().toLowerCase();
    const list = map.get(key) || [];
    list.push(attempt);
    map.set(key, list);
  }

  const summaries: TopicPerformanceSummary[] = [];
  for (const [, list] of map.entries()) {
    const sorted = [...list].sort(
      (a, b) => new Date(a.attemptedAt).getTime() - new Date(b.attemptedAt).getTime()
    );
    const avg = Math.round(
      sorted.reduce((sum, item) => sum + item.percentage, 0) / sorted.length
    );
    const last = sorted[sorted.length - 1];
    summaries.push({
      topic: last.topic,
      subjectId: last.subjectId,
      attemptsCount: sorted.length,
      averagePercentage: avg,
      lastPercentage: last.percentage,
      isWeakArea: avg < weakThresholdPercent,
    });
  }

  return summaries.sort((a, b) => a.averagePercentage - b.averagePercentage);
}

/**
 * Generates an adaptive multi-day study plan prioritizing:
 * 1. Flagged weak topics from quiz performance
 * 2. Incomplete exam topics with nearest exam deadlines
 * 3. Incomplete syllabus topics
 */
export function generateAdaptiveStudyPlan(
  subjects: Subject[],
  exams: Exam[],
  attempts: QuizAttempt[],
  dailyStudyMinutes = 180,
  weakThresholdPercent = 60
): StudyPlanItem[] {
  const weakTopics = analyzeTopicPerformance(attempts, weakThresholdPercent).filter(
    t => t.isWeakArea
  );

  const candidates: Omit<StudyPlanItem, 'id' | 'scheduledDate' | 'status'>[] = [];

  // 1. Weak topics get critical priority
  for (const weak of weakTopics) {
    const subject = subjects.find(s => s.id === weak.subjectId);
    candidates.push({
      subjectId: weak.subjectId,
      subjectCode: subject?.code || 'REVIEW',
      topicTitle: weak.topic,
      durationMinutes: 45,
      priority: 'critical',
      reason: `Weak area (${weak.averagePercentage}% avg < ${weakThresholdPercent}% threshold)`,
    });
  }

  // 2. Upcoming exams' unmastered topics sorted by soonest exam date
  const sortedExams = [...exams].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );
  for (const exam of sortedExams) {
    const subject = subjects.find(s => s.id === exam.subjectId);
    for (const topic of exam.topics) {
      if (topic.status !== 'mastered') {
        const alreadyAdded = candidates.some(
          c => c.topicTitle.toLowerCase() === topic.name.toLowerCase()
        );
        if (!alreadyAdded) {
          candidates.push({
            subjectId: exam.subjectId,
            subjectCode: subject?.code || 'EXAM',
            topicTitle: topic.name,
            durationMinutes: topic.status === 'not_started' ? 60 : 40,
            priority: 'high',
            reason: `Upcoming ${exam.title} (${exam.date})`,
          });
        }
      }
    }
  }

  // 3. Remaining incomplete syllabus topics
  for (const subject of subjects) {
    for (const topic of subject.syllabusTopics) {
      if (!topic.completed) {
        const alreadyAdded = candidates.some(
          c => c.topicTitle.toLowerCase() === topic.title.toLowerCase()
        );
        if (!alreadyAdded) {
          candidates.push({
            subjectId: subject.id,
            subjectCode: subject.code,
            topicTitle: topic.title,
            durationMinutes: 45,
            priority: 'normal',
            reason: 'Pending syllabus topic',
          });
        }
      }
    }
  }

  // Allocate across days respecting dailyStudyMinutes
  const plan: StudyPlanItem[] = [];
  let dayOffset = 0;
  let usedMinutesToday = 0;
  const maxDaily = Math.max(45, dailyStudyMinutes);

  for (const item of candidates.slice(0, 14)) {
    if (usedMinutesToday + item.durationMinutes > maxDaily) {
      dayOffset += 1;
      usedMinutesToday = 0;
    }
    const date = new Date(Date.now() + dayOffset * 86400000).toISOString().split('T')[0];
    usedMinutesToday += item.durationMinutes;
    plan.push({
      ...item,
      id: 'plan_' + generateId(),
      scheduledDate: date,
      status: 'pending',
    });
  }

  return plan;
}

/**
 * Reschedules a missed session to tomorrow with elevated priority.
 */
export function rescheduleMissedPlanItem(
  plan: StudyPlanItem[],
  itemId: string
): StudyPlanItem[] {
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const target = plan.find(p => p.id === itemId);
  if (!target) return plan;

  const updated = plan.map(p => (p.id === itemId ? { ...p, status: 'missed' as const } : p));
  const rescheduled: StudyPlanItem = {
    ...target,
    id: 'plan_' + generateId(),
    scheduledDate: tomorrow,
    priority: 'critical',
    reason: `Rescheduled missed session (${target.scheduledDate})`,
    status: 'pending',
  };

  return [rescheduled, ...updated];
}
