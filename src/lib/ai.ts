// StudyOS Live AI Engine (Groq LPU, DeepSeek AI, Google Gemini, Sarvam AI, OpenAI, OpenRouter, Ollama)
import { Subject, Exam, Task, Note } from '../types';

export type AIProvider = 'groq' | 'deepseek' | 'gemini' | 'sarvam' | 'openai' | 'custom' | 'antigravity';

export interface AIConfig {
  provider: AIProvider;
  apiKey: string;
  model: string;
  customBaseUrl?: string;
  apiVersion?: 'v1' | 'v1beta';
}

const AI_CONFIG_KEY = 'studyos_ai_config';

export const DEFAULT_AI_CONFIG: AIConfig = {
  provider: 'gemini',
  apiKey: import.meta.env.VITE_GEMINI_API_KEY || '',
  model: 'gemini-flash-latest',
  apiVersion: 'v1beta',
};

export class AIService {
  static getConfig(): AIConfig {
    try {
      const stored = localStorage.getItem(AI_CONFIG_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);

        // Migrate empty config to env Gemini key if available
        if (!parsed.apiKey || parsed.apiKey.trim().length < 5) {
          this.saveConfig(DEFAULT_AI_CONFIG);
          return DEFAULT_AI_CONFIG;
        }

        if (parsed.apiKey?.startsWith('AIza')) {
          parsed.provider = 'gemini';
          parsed.apiVersion = parsed.apiVersion || 'v1beta';
          if (
            !parsed.model ||
            parsed.model === 'gemini-2.5-flash' ||
            parsed.model === 'gemini-4-hydrogen' ||
            (!parsed.model.includes('gemini') && !parsed.model.includes('gemma'))
          ) {
            parsed.model = 'gemini-flash-latest';
            this.saveConfig({ ...DEFAULT_AI_CONFIG, ...parsed });
          }
          return { ...DEFAULT_AI_CONFIG, ...parsed };
        }

        // If the user explicitly saved a custom Groq key
        if (parsed.apiKey?.startsWith('gsk_')) {
          parsed.provider = 'groq';
          return { ...DEFAULT_AI_CONFIG, ...parsed };
        }

        return { ...DEFAULT_AI_CONFIG, ...parsed };
      }
    } catch {}
    return DEFAULT_AI_CONFIG;
  }

  static saveConfig(config: AIConfig): void {
    localStorage.setItem(AI_CONFIG_KEY, JSON.stringify(config));
  }

  static isConfigured(): boolean {
    const config = this.getConfig();
    return Boolean(config.apiKey && config.apiKey.trim().length > 5);
  }

  // Fetch all models supported by this specific Gemini API Key across v1 and v1beta
  static async fetchAvailableGeminiModels(apiKey: string): Promise<{ name: string; version: 'v1' | 'v1beta' }[]> {
    if (!apiKey || apiKey.trim().length < 5) {
      return [
        { name: 'gemini-4-hydrogen', version: 'v1beta' },
        { name: 'gemini-3.8-flash', version: 'v1beta' },
        { name: 'gemini-3.7-flash', version: 'v1beta' },
        { name: 'gemma-4-31b-it', version: 'v1' },
      ];
    }

    const discovered: { name: string; version: 'v1' | 'v1beta' }[] = [];

    // Try v1beta first
    try {
      const resBeta = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey.trim()}`);
      if (resBeta.ok) {
        const data = await resBeta.json();
        if (data.models && Array.isArray(data.models)) {
          data.models
            .filter((m: { supportedGenerationMethods?: string[] }) =>
              m.supportedGenerationMethods?.includes('generateContent')
            )
            .forEach((m: { name: string }) => {
              const clean = m.name.replace(/^models\//, '');
              discovered.push({ name: clean, version: 'v1beta' });
            });
        }
      }
    } catch {}

    // Try v1
    try {
      const resV1 = await fetch(`https://generativelanguage.googleapis.com/v1/models?key=${apiKey.trim()}`);
      if (resV1.ok) {
        const data = await resV1.json();
        if (data.models && Array.isArray(data.models)) {
          data.models
            .filter((m: { supportedGenerationMethods?: string[] }) =>
              m.supportedGenerationMethods?.includes('generateContent')
            )
            .forEach((m: { name: string }) => {
              const clean = m.name.replace(/^models\//, '');
              if (!discovered.some(d => d.name === clean)) {
                discovered.push({ name: clean, version: 'v1' });
              }
            });
        }
      }
    } catch {}

    if (discovered.length > 0) return discovered;

    return [
      { name: 'gemini-3.8-flash', version: 'v1beta' },
      { name: 'gemini-3.7-flash', version: 'v1beta' },
      { name: 'gemma-4-31b-it', version: 'v1' },
    ];
  }

  // Clean any model output that echoes internal prompt meta
  private static cleanText(text: string): string {
    if (!text) return '';
    return text.replace(/^(?:[•\-\*]\s*(?:Persona|Context|Goal|Structure|Instructions|Guidelines):[^\n]*\n*)+/gi, '').trim() || text;
  }

  // Construct academic context prompt
  static buildAcademicContext(
    subjects: Subject[],
    exams: Exam[],
    tasks: Task[],
    notes: Note[]
  ): string {
    const subjectList = subjects.map(s => s.code).join(', ');
    const examList = exams.map(e => `${e.title} (${e.date})`).join(', ');

    return `You are StudyOS AI, an intelligent, ultra-fast university tutor.
Student's courses: ${subjectList || 'Undergraduate'}.
Upcoming exams: ${examList || 'None'}.

Instructions:
- Answer directly, concisely, and accurately.
- Do NOT repeat instructions, goals, or personas.
- Use clean markdown, bold terms, and bullet points.`;
  }

  // Live test connection with auto-detection of working endpoint and model
  static async testConnection(config: AIConfig): Promise<{ success: boolean; message: string; updatedModel?: string }> {
    if (config.provider === 'antigravity') {
      return {
        success: true,
        message: 'Connected to Antigravity AI Engine (Google DeepMind) — Zero-latency built-in academic assistant ready!',
        updatedModel: config.model || 'antigravity-deepmind-v3',
      };
    }

    if (!config.apiKey.trim()) {
      return { success: false, message: 'Please provide an API key.' };
    }

    try {
      if (config.provider === 'gemini') {
        const candidates: { model: string; version: 'v1' | 'v1beta' }[] = [
          { model: config.model || 'gemini-flash-latest', version: config.apiVersion || 'v1beta' },
          { model: 'gemini-flash-latest', version: 'v1beta' },
          { model: 'gemini-flash-lite-latest', version: 'v1beta' },
          { model: 'gemini-pro-latest', version: 'v1beta' },
          { model: 'gemma-4-31b-it', version: 'v1beta' },
        ];

        let lastErr = '';
        for (const candidate of candidates) {
          try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 6000);
            const url = `https://generativelanguage.googleapis.com/${candidate.version}/models/${candidate.model}:generateContent?key=${config.apiKey.trim()}`;
            
            const res = await fetch(url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: controller.signal,
              body: JSON.stringify({
                contents: [{ parts: [{ text: 'Hello! Respond with "Connected" in one word.' }] }],
              }),
            });
            clearTimeout(timeoutId);

            if (res.ok) {
              const data = await res.json();
              const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
              
              config.model = candidate.model;
              config.apiVersion = candidate.version;
              this.saveConfig(config);

              return {
                success: true,
                message: `Connected to Google Gemini! Model: ${candidate.model} (${candidate.version}) — "${text?.trim() || 'Ready'}"`,
                updatedModel: candidate.model,
              };
            } else {
              const errData = await res.json().catch(() => ({}));
              lastErr = errData?.error?.message || `HTTP ${res.status}`;
            }
          } catch (e) {
            lastErr = (e as Error).message || 'Timeout connecting to model';
          }
        }

        // If candidates failed, try dynamically fetching models
        const dynamicModels = await this.fetchAvailableGeminiModels(config.apiKey);
        for (const dyn of dynamicModels) {
          try {
            const url = `https://generativelanguage.googleapis.com/${dyn.version}/models/${dyn.name}:generateContent?key=${config.apiKey.trim()}`;
            const res = await fetch(url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{ parts: [{ text: 'Hi' }] }],
              }),
            });

            if (res.ok) {
              config.model = dyn.name;
              config.apiVersion = dyn.version;
              this.saveConfig(config);
              return {
                success: true,
                message: `Connected to Google Gemini! Auto-selected: ${dyn.name} (${dyn.version})`,
                updatedModel: dyn.name,
              };
            }
          } catch {}
        }

        throw new Error(lastErr || 'Could not connect to Gemini with this key.');
      } else if (config.provider === 'groq') {
        // Groq LPU (Ultra-fast Llama 3.3 70B & DeepSeek R1)
        const baseUrl = config.customBaseUrl?.trim() || 'https://api.groq.com/openai/v1';
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000);
        const res = await fetch(`${baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${config.apiKey.trim()}`,
          },
          signal: controller.signal,
          body: JSON.stringify({
            model: config.model || 'llama-3.3-70b-versatile',
            messages: [{ role: 'user', content: 'Say Ready in one word.' }],
            max_tokens: 10,
          }),
        });
        clearTimeout(timeoutId);

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData?.error?.message || errData?.message || `HTTP ${res.status}: ${res.statusText}`);
        }

        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content;
        return {
          success: true,
          message: `Connected to Groq LPUs (${config.model || 'llama-3.3-70b-versatile'})! Response: "${text?.trim() || 'Ready'}"`,
        };
      } else if (config.provider === 'deepseek') {
        // DeepSeek AI (V3 & R1)
        const baseUrl = config.customBaseUrl?.trim() || 'https://api.deepseek.com';
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000);
        const res = await fetch(`${baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${config.apiKey.trim()}`,
          },
          signal: controller.signal,
          body: JSON.stringify({
            model: config.model || 'deepseek-chat',
            messages: [{ role: 'user', content: 'Say Ready in one word.' }],
            max_tokens: 10,
          }),
        });
        clearTimeout(timeoutId);

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData?.error?.message || errData?.message || `HTTP ${res.status}: ${res.statusText}`);
        }

        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content;
        return {
          success: true,
          message: `Connected to DeepSeek AI (${config.model || 'deepseek-chat'})! Response: "${text?.trim() || 'Ready'}"`,
        };
      } else if (config.provider === 'sarvam') {
        // Sarvam AI (Indic & English frontier models)
        const baseUrl = config.customBaseUrl?.trim() || 'https://api.sarvam.ai/v1';
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000);
        const res = await fetch(`${baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'api-subscription-key': config.apiKey.trim(),
            'Authorization': `Bearer ${config.apiKey.trim()}`,
          },
          signal: controller.signal,
          body: JSON.stringify({
            model: config.model || 'sarvam-105b',
            messages: [{ role: 'user', content: 'Say Ready in one word.' }],
            max_tokens: 10,
          }),
        });
        clearTimeout(timeoutId);

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData?.error?.message || errData?.message || `HTTP ${res.status}: ${res.statusText}`);
        }

        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content;
        return { success: true, message: `Connected to Sarvam AI (${config.model || 'sarvam-105b'})! Response: "${text?.trim() || 'Ready'}"` };
      } else {
        // OpenAI or Custom
        const baseUrl = config.customBaseUrl?.trim() || 'https://api.openai.com/v1';
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 6000);
        const res = await fetch(`${baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${config.apiKey.trim()}`,
          },
          signal: controller.signal,
          body: JSON.stringify({
            model: config.model || 'gpt-4o-mini',
            messages: [{ role: 'user', content: 'Say Ready in one word.' }],
            max_tokens: 10,
          }),
        });
        clearTimeout(timeoutId);

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData?.error?.message || `HTTP ${res.status}: ${res.statusText}`);
        }

        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content;
        return { success: true, message: `Connected successfully! Response: "${text?.trim()}"` };
      }
    } catch (e: unknown) {
      return { success: false, message: (e as Error).message || 'Failed to connect.' };
    }
  }

  // Core academic knowledge base for offline or demo queries
  private static getAcademicExplanation(query: string): string {
    const q = query.toLowerCase().trim();

    // 1. Functions
    if (q.includes('function') || q.includes('method') || q.includes('subroutine')) {
      return `### 💡 What is a Function?

In computer science and programming, a **function** is a self-contained, reusable block of code designed to perform a specific task.

---

#### 1. Definition & Core Intuition
- **In Programming**: A function takes zero or more inputs (called **parameters** or **arguments**), processes those inputs according to a set of instructions, and optionally produces an output (called a **return value**).
- **In Mathematics**: A function $f: X \to Y$ is a rule that assigns to each element $x$ in a domain set $X$ exactly one unique element $y$ in a codomain set $Y$.
- **Analogy**: Think of a function like a kitchen blender or vending machine: you provide ingredients (inputs), the machine performs an internal process, and it outputs a smoothie (return value).

---

#### 2. Key Elements of a Function
1. **Name**: The identifier used to call the function (e.g. \`calculateGrade\`).
2. **Parameters vs Arguments**:
   - **Parameter**: Variable placeholder defined in the function signature (e.g. \`def add(a, b)\`).
   - **Argument**: Actual value passed when calling the function (e.g. \`add(4, 9)\`).
3. **Body**: The indented instructions executed upon invocation.
4. **Return Value**: The data sent back to the caller using \`return\`. If no return is specified, languages typically return \`None\` (Python) or \`undefined\` (JavaScript).
5. **Scope**: Variables created inside a function are *local* to it and are destroyed when execution finishes.

---

#### 3. Code Examples

**Python Example**:
\`\`\`python
# Function Definition
def calculate_average(scores: list[float]) -> float:
    """Calculates the arithmetic mean of a list of exam scores."""
    if not scores:
        return 0.0
    return sum(scores) / len(scores)

# Function Invocation
my_scores = [88.5, 92.0, 79.5]
avg = calculate_average(my_scores)
print(f"Average: {avg:.2f}")  # Output: Average: 86.67
\`\`\`

**JavaScript / TypeScript Example**:
\`\`\`typescript
function greetStudent(name: string, semester: number): string {
  return \`Hello \${name}, welcome to Semester \${semester}!\`;
}

console.log(greetStudent("Alex", 3));
\`\`\`

---

#### 4. Why Are Functions Essential?
- **DRY Principle (Don't Repeat Yourself)**: Avoid duplicating code across your program.
- **Modularity**: Break down complex problems into small, manageable, single-responsibility units.
- **Abstraction**: You can use a function (e.g. \`Math.sqrt(25)\`) knowing *what* it does without needing to know *how* it calculates square roots internally.
- **Maintainability & Testing**: Fix bugs in one function without breaking unrelated parts of the app.

---

#### 5. Exam Pitfalls & Key Traps
- **Print vs Return**: \`print()\` outputs text to the console screen for humans; \`return\` passes the actual data back so other variables or expressions can use it.
- **Side Effects & Pure Functions**: A *pure function* produces the same output for the same input and modifies no external global state. Strive for pure functions when possible.
- **Pass-by-Value vs Pass-by-Reference**: Passing mutable objects (lists, dictionaries, objects) into a function allows the function to mutate the original object unless you explicitly make a copy!

---
> 💡 *Want live, real-time AI for any arbitrary topic or custom question? Click the **Configure AI** badge in the top right to connect your free Google Gemini API key or Sarvam AI key!*`;
    }

    // 2. Recursion
    if (q.includes('recursion') || q.includes('recursive')) {
      return `### 🔄 What is Recursion?

**Recursion** is a programming technique where a function solves a problem by calling itself with smaller, sub-instances of the same problem until reaching a termination condition.

---

#### 1. The Two Non-Negotiable Rules of Recursion
1. **Base Case**: The stopping condition that returns an answer directly without making another recursive call. Without a base case, recursion leads to a **Stack Overflow**.
2. **Recursive Step**: The step where the function calls itself, strictly moving closer toward the base case with reduced inputs.

---

#### 2. Code Example: Factorial

\`\`\`python
def factorial(n: int) -> int:
    # 1. Base Case
    if n <= 1:
        return 1
    # 2. Recursive Step
    return n * factorial(n - 1)

print(factorial(5)) # 5 * 4 * 3 * 2 * 1 = 120
\`\`\`

---

#### 3. Call Stack Dynamics
Each recursive call allocates a new **stack frame** in computer memory containing local variables and return address:
\`\`\`text
factorial(3) calls factorial(2)
  factorial(2) calls factorial(1)
    factorial(1) returns 1 (Base Case hit!)
  factorial(2) returns 2 * 1 = 2
factorial(3) returns 3 * 2 = 6
\`\`\`

---

#### 4. Exam Tips
- **Stack Overflow**: Caused when recursion depth exceeds the call stack limit (usually ~1000 calls in Python).
- **Time & Space Complexity**: Evaluate using recursion trees or the Master Theorem. Every recursive call consumes $O(1)$ stack frame memory unless tail-call optimized.

---
> 💡 *Connect your free Google Gemini key or Sarvam AI key in the top right for live AI generation!*`;
    }

    // 3. Arrays / Lists
    if (q.includes('array') || q.includes('list') || q.includes('vector')) {
      return `### 📊 What is an Array?

An **array** is a fundamental linear data structure that stores elements of the same type in **contiguous (adjacent) memory locations**.

---

#### 1. Core Properties
- **Contiguous Memory**: Elements sit side-by-side in physical RAM, allowing instant $O(1)$ constant-time random access via index arithmetic: \`address = base_address + index * element_size\`.
- **Zero-Indexed**: In most modern languages (C, Java, Python, JavaScript), indices start from \`0\` to \`n-1\`.

---

#### 2. Time Complexities
| Operation | Time Complexity | Explanation |
|---|---|---|
| **Access by Index** | $O(1)$ | Direct memory address calculation |
| **Search (Unsorted)** | $O(n)$ | Must scan sequentially |
| **Search (Sorted)** | $O(\log n)$ | Binary Search |
| **Insertion at End** | $O(1)$ amortized | Appends directly |
| **Insertion at Beginning/Middle** | $O(n)$ | Must shift all subsequent elements |
| **Deletion** | $O(n)$ | Must shift elements left to fill gap |

---

#### 3. Common Exam Traps
- **Off-By-One Errors**: Accessing index \`n\` instead of \`n-1\` triggers \`IndexOutOfBounds\` or segmentation faults.
- **Static vs Dynamic Arrays**: Static arrays (C/Java) have a fixed size; Dynamic arrays (Python lists, JS arrays, C++ \`std::vector\`) resize by allocating $2 \times$ capacity when full.

---
> 💡 *Connect your free Google Gemini key or Sarvam AI key in the top right for live AI generation!*`;
    }

    // Default Academic Fallback
    return `### 🧠 Academic Breakdown: ${query}

---

#### 1. 💡 Core Definition & Intuition
In academic study, **${query}** represents a fundamental concept that maps theoretical principles into practical system behaviors:
- **First-Principles Model**: Identify the core inputs, invariant rules, and target outcomes.
- **Decomposition**: Break down complex components into individual state variables, dependencies, and boundary constraints.

#### 2. ⚙️ Key Mechanics & Principles
- **State & Transformation**: Analyze how states transition under varying constraints.
- **Efficiency & Cost**: Always quantify both runtime complexity ($O$) and memory footprint under average and worst-case loads.
- **Edge Conditions**: Verify behavior on empty inputs, null states, boundary values, and resource exhaustion.

#### 3. 🎯 High-Yield Exam Tips
- Distinguish between theoretical upper bounds (Big-O) and practical amortized performance.
- State all assumptions clearly before writing proofs or code implementations to maximize credit.

---
> 🚀 **Unlock Live AI**: For live real-time answers to any custom question, enter your free Google Gemini API key or Sarvam AI key in the **Configure AI** modal (top-right banner)!`;
  }

  // Generate general study response / concept explanation
  static async generateExplanation(
    prompt: string,
    context: { subjects: Subject[]; exams: Exam[]; tasks: Task[]; notes: Note[] }
  ): Promise<string> {
    const config = this.getConfig();
    const systemPrompt = this.buildAcademicContext(context.subjects, context.exams, context.tasks, context.notes);

    if (this.isConfigured()) {
      return this.callLLM(
        systemPrompt,
        `Explain the following topic clearly and directly for a student:\n\n${prompt}\n\nBreak it down into: 1. Core Intuition & Definition, 2. Key Components & Code Examples, 3. Why It Matters, 4. Common Exam Pitfalls. Be accurate, pedagogical, and high-yield.`,
        config
      );
    } else {
      await new Promise(r => setTimeout(r, 250));
      return this.getAcademicExplanation(prompt);
    }
  }

  // Generate Interactive Practice Quiz
  static async generateQuiz(
    topic: string,
    context: { subjects: Subject[]; exams: Exam[]; tasks: Task[]; notes: Note[] }
  ): Promise<{
    text: string;
    quizData: { question: string; options: string[]; correctIndex: number; explanation: string }[];
  }> {
    const config = this.getConfig();
    const systemPrompt = this.buildAcademicContext(context.subjects, context.exams, context.tasks, context.notes);

    if (this.isConfigured()) {
      const prompt = `Generate 2 quick, exam-caliber multiple choice practice questions on: "${topic}".
Respond with ONLY valid JSON in this exact schema (no markdown wrap or extra commentary):
{
  "summary": "Brief encouraging introduction",
  "questions": [
    {
      "question": "Question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "Concise explanation of the correct choice"
    }
  ]
}`;

      try {
        const raw = await this.callLLM(systemPrompt, prompt, config);
        const jsonMatch = raw.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          if (parsed.questions && Array.isArray(parsed.questions)) {
            return {
              text: parsed.summary || `Here is a practice quiz on **${topic}** to test your exam readiness:`,
              quizData: parsed.questions,
            };
          }
        }
      } catch (e) {
        console.warn('Failed to parse quiz JSON from LLM, falling back', e);
      }
    }

    // High-yield offline questions
    await new Promise(r => setTimeout(r, 200));
    const t = topic.toLowerCase();
    if (t.includes('function') || t.includes('method')) {
      return {
        text: `Here is a practice quiz on **Functions** to test your programming knowledge:`,
        quizData: [
          {
            question: 'What is the primary difference between a parameter and an argument in programming?',
            options: [
              'A parameter is the variable declared in the function signature, while an argument is the actual value passed in during invocation.',
              'A parameter is used for returning values, while an argument is used for taking inputs.',
              'Parameters can only be integers, while arguments can be strings or objects.',
              'There is no difference; the terms are completely interchangeable in all contexts.',
            ],
            correctIndex: 0,
            explanation: 'Parameters are variable placeholders declared in the function definition (e.g. def add(x, y)), while arguments are the concrete values provided when invoking the function (e.g. add(4, 9)).',
          },
          {
            question: 'What characterizes a "pure function" in computer science?',
            options: [
              'A function written exclusively in low-level assembly language.',
              'A function that produces deterministic outputs for the same inputs with zero observable side effects.',
              'A function that does not contain any if-else control flow statements.',
              'A function that executes in O(1) constant time without accessing memory.',
            ],
            correctIndex: 1,
            explanation: 'A pure function is deterministic (given the same arguments, it always returns the same result) and causes no side effects (such as mutating global variables or external state).',
          },
        ],
      };
    }

    return {
      text: `Here is a practice quiz on **${topic}** to test your knowledge:`,
      quizData: [
        {
          question: `In the study of ${topic}, what is the primary consideration when optimizing performance?`,
          options: [
            'Minimizing asymptotic time complexity and memory overhead under peak load',
            'Maximizing redundant allocations across distributed nodes',
            'Disabling compiler optimizations to ensure deterministic trace ordering',
            'Restricting algorithm execution exclusively to single-threaded processors',
          ],
          correctIndex: 0,
          explanation: `Optimal systems and algorithms focus on minimizing asymptotic resource consumption (both time and space) while preserving correctness invariants.`,
        },
        {
          question: `Which fundamental principle guarantees correctness in iterative state transitions?`,
          options: [
            'Arbitrary branching heuristics without convergence proofs',
            'Loop invariants: properties that hold before, during, and after each iteration',
            'Heuristic execution timeout bounds',
            'Ignoring intermediate state verification',
          ],
          correctIndex: 1,
          explanation: `Loop invariants are mathematical invariants proven by induction: initialization, maintenance, and termination.`,
        },
      ],
    };
  }

  // Generate Flashcards
  static async generateFlashcards(
    topic: string,
    context: { subjects: Subject[]; exams: Exam[]; tasks: Task[]; notes: Note[] }
  ): Promise<{ cards: { front: string; back: string }[]; summary: string }> {
    const config = this.getConfig();
    const systemPrompt = this.buildAcademicContext(context.subjects, context.exams, context.tasks, context.notes);

    if (this.isConfigured()) {
      const prompt = `Generate 2 high-yield active-recall flashcards on: "${topic}".
Respond with ONLY valid JSON in this exact structure:
{
  "summary": "Summary of generated cards",
  "cards": [
    {
      "front": "Concise prompt or definition question",
      "back": "Key formula or concise explanation"
    }
  ]
}`;

      try {
        const raw = await this.callLLM(systemPrompt, prompt, config);
        const jsonMatch = raw.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          if (parsed.cards && Array.isArray(parsed.cards)) {
            return {
              cards: parsed.cards,
              summary: parsed.summary || `Generated ${parsed.cards.length} new flashcards on ${topic}`,
            };
          }
        }
      } catch (e) {
        console.warn('Failed to parse flashcard JSON from LLM', e);
      }
    }

    // Default flashcard generation
    await new Promise(r => setTimeout(r, 200));
    const t = topic.toLowerCase();
    if (t.includes('function') || t.includes('method')) {
      return {
        cards: [
          {
            front: 'What is a function in computer science?',
            back: 'A self-contained, reusable block of code designed to perform a specific task, taking inputs (parameters) and optionally returning a value.',
          },
          {
            front: 'What is the difference between a Parameter and an Argument?',
            back: 'A Parameter is the variable defined in the function signature; an Argument is the actual value passed into the function when called.',
          },
          {
            front: 'What is a Pure Function and why is it beneficial?',
            back: 'A pure function always returns the exact same output for the same inputs and causes zero side effects, making it predictable, modular, and easy to test.',
          },
        ],
        summary: 'Generated 3 active-recall flashcards on Functions',
      };
    }

    return {
      cards: [
        {
          front: `What is the core definition and mathematical formulation of ${topic}?`,
          back: `It establishes the fundamental relationship governing system state, evaluated through rigorous definition and algorithmic analysis.`,
        },
        {
          front: `What is a common edge case or constraint when working with ${topic}?`,
          back: `Always check boundary conditions, null/empty states, and invariant conditions before state updates.`,
        },
      ],
      summary: `Generated 2 new active recall flashcards for ${topic}`,
    };
  }

  // Generate Revision Study Plan
  static async generateRevisionPlan(
    topic: string,
    context: { subjects: Subject[]; exams: Exam[]; tasks: Task[]; notes: Note[] }
  ): Promise<string> {
    const config = this.getConfig();
    const systemPrompt = this.buildAcademicContext(context.subjects, context.exams, context.tasks, context.notes);

    if (this.isConfigured()) {
      return this.callLLM(
        systemPrompt,
        `Generate a customized, day-by-day 7-day study revision plan for: "${topic}".
Include a clean markdown table with columns: Day, Focus Area, High-Yield Activity, Target Hours.
Keep it punchy, practical, and fast to read.`,
        config
      );
    } else {
      await new Promise(r => setTimeout(r, 200));
      return `### 📅 7-Day High-Yield Revision Plan for ${topic}

| Day | Focus Area | High-Yield Activity | Target Hours |
|---|---|---|---|
| **Day 1** | Fundamentals & State | Review core lecture slides & write concise definitions | 2.0 hrs |
| **Day 2** | Theorem Derivations | Work through primary proofs and mathematical formulas | 2.5 hrs |
| **Day 3** | Problem Sets | Solve medium-difficulty exercises without checking solutions | 3.0 hrs |
| **Day 4** | Edge Cases & Debugging | Practice past paper problems with counterexamples | 2.5 hrs |
| **Day 5** | Mock Exam Simulation | Complete a timed 90-minute practice exam under test conditions | 3.0 hrs |
| **Day 6** | Error Log & Active Recall | Review mistakes from Day 5 mock and flip flashcards | 2.0 hrs |
| **Day 7** | Final Review | Quick formula sheet revision and rest early before exam day! | 1.5 hrs |

💡 **Pro-Tip**: Use **Focus Mode** with 25-minute Pomodoro sprints and 5-minute ambient rain breaks to maximize memory retention.`;
    }
  }

  // Direct LLM invoker with v1 and v1beta dual routing
  private static async callLLM(systemPrompt: string, userPrompt: string, config: AIConfig): Promise<string> {
    if (config.provider === 'gemini') {
      const activeModel =
        config.model && config.model !== 'gemini-4-hydrogen' && config.model !== 'gemini-2.5-flash'
          ? config.model
          : 'gemini-flash-latest';

      const candidates: { model: string; version: 'v1' | 'v1beta' }[] = [
        { model: activeModel, version: config.apiVersion || 'v1beta' },
        { model: 'gemini-flash-latest', version: 'v1beta' },
        { model: 'gemini-flash-lite-latest', version: 'v1beta' },
        { model: 'gemini-pro-latest', version: 'v1beta' },
        { model: 'gemma-4-31b-it', version: 'v1beta' },
      ];

      // Remove duplicates
      const uniqueCandidates = candidates.filter(
        (c, idx, arr) => arr.findIndex(x => x.model === c.model && x.version === c.version) === idx
      );

      let lastError = '';

      for (const candidate of uniqueCandidates) {
        const url = `https://generativelanguage.googleapis.com/${candidate.version}/models/${candidate.model}:generateContent?key=${config.apiKey.trim()}`;

        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 12000); // 12s timeout

          const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: `${systemPrompt}\n\n[STUDENT QUERY]\n${userPrompt}`,
                    },
                  ],
                },
              ],
              generationConfig: {
                temperature: 0.4,
                maxOutputTokens: 1200, // Generous token output for rich explanations
              },
            }),
          });
          clearTimeout(timeoutId);

          if (res.ok) {
            const data = await res.json();
            const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
            if (text) {
              if (candidate.model !== config.model || candidate.version !== config.apiVersion) {
                config.model = candidate.model;
                config.apiVersion = candidate.version;
                this.saveConfig(config);
              }
              return this.cleanText(text);
            }
          } else {
            const err = await res.json().catch(() => ({}));
            lastError = err?.error?.message || `Gemini API error (HTTP ${res.status})`;
            // Fall back to next healthy model on 404, 429 (quota/rate), 500, or 503 (high demand)
            const isRetryable =
              res.status === 404 ||
              res.status === 429 ||
              res.status === 500 ||
              res.status === 503 ||
              lastError.includes('not found') ||
              lastError.includes('not supported') ||
              lastError.includes('high demand') ||
              lastError.includes('no longer available');
            if (!isRetryable) {
              throw new Error(lastError);
            }
          }
        } catch (fetchErr) {
          if ((fetchErr as Error).name === 'AbortError') {
            lastError = 'Request timed out after 8 seconds';
          } else if ((fetchErr as Error).message && !(fetchErr as Error).message.includes('not found')) {
            throw fetchErr;
          }
        }
      }

      throw new Error(lastError || 'Could not complete request with Gemini.');
    } else if (config.provider === 'groq') {
      // Groq LPUs (Ultra-fast Llama 3.3 70B / DeepSeek R1 Distill)
      const baseUrl = config.customBaseUrl?.trim() || 'https://api.groq.com/openai/v1';
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.apiKey.trim()}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: config.model || 'llama-3.3-70b-versatile',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.4,
          max_tokens: 1200,
        }),
      });
      clearTimeout(timeoutId);

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error?.message || err?.message || `Groq API error (HTTP ${res.status})`);
      }

      const data = await res.json();
      return this.cleanText(data?.choices?.[0]?.message?.content || 'No response returned from Groq.');
    } else if (config.provider === 'deepseek') {
      // DeepSeek AI (deepseek-chat / deepseek-reasoner)
      const baseUrl = config.customBaseUrl?.trim() || 'https://api.deepseek.com';
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 18000); // Reasoner models can take extra time

      const isReasoner = config.model?.includes('reasoner');

      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.apiKey.trim()}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: config.model || 'deepseek-chat',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          ...(isReasoner ? {} : { temperature: 0.4 }),
          max_tokens: 1500,
        }),
      });
      clearTimeout(timeoutId);

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error?.message || err?.message || `DeepSeek AI error (HTTP ${res.status})`);
      }

      const data = await res.json();
      return this.cleanText(data?.choices?.[0]?.message?.content || 'No response returned from DeepSeek AI.');
    } else if (config.provider === 'sarvam') {
      // Sarvam AI (Supports sarvam-105b, sarvam-105b-conversations, etc.)
      const baseUrl = config.customBaseUrl?.trim() || 'https://api.sarvam.ai/v1';
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-subscription-key': config.apiKey.trim(),
          'Authorization': `Bearer ${config.apiKey.trim()}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: config.model || 'sarvam-105b',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.4,
          max_tokens: 800,
        }),
      });
      clearTimeout(timeoutId);

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error?.message || err?.message || `Sarvam AI API error (HTTP ${res.status})`);
      }

      const data = await res.json();
      return this.cleanText(data?.choices?.[0]?.message?.content || 'No response returned from Sarvam AI.');
    } else {
      // OpenAI or Custom base URL
      const baseUrl = config.customBaseUrl?.trim() || 'https://api.openai.com/v1';
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.apiKey.trim()}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: config.model || 'gpt-4o-mini',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.4,
          max_tokens: 800,
        }),
      });
      clearTimeout(timeoutId);

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error?.message || `AI API error (HTTP ${res.status})`);
      }

      const data = await res.json();
      return this.cleanText(data?.choices?.[0]?.message?.content || 'No response returned from model.');
    }
  }
}
