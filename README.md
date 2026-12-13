# AI StudyOS — Personalized AI Learning & Exam Assistant

> A VTU / AJIET Mini Project (2026–2027) unifying **syllabus management, personalized study planning, document-based AI learning, interactive quizzes, spaced-repetition flashcards, and performance analytics** into a single academic workspace.

---

## Academic Project Details

- **Project Title:** AI StudyOS – Personalized AI Learning & Exam Assistant
- **Institution:** A J Institute of Engineering and Technology (AJIET), Mangaluru (Affiliated to VTU Belagavi)
- **Department:** Computer Science & Engineering (Artificial Intelligence & Machine Learning)
- **Guide:** Mr. Sharad Shandhi Ravi (Assistant Professor, Dept. of CSE – AI & ML)
- **Team Members:**
  - Harshith (`4JK23CI026`)
  - Raghavendra (`4JK24CI083`)
  - Rohit G Shet (`4JK24CI090`)
  - Karan S Shetty (`4JK24CI098`)

See [PROJECT_REQUIREMENTS.md](./PROJECT_REQUIREMENTS.md) for the complete Software Requirements Specification (SRS), 5-layer architecture, MySQL schema, and FastAPI endpoint plan.

---

## Key Capabilities

- **Personalized Dashboard:** Daily class schedule, priority tasks, upcoming exam countdowns, study streak, and 7-day study activity chart.
- **Subjects & Syllabus Tracking:** Course library with credits, faculty, target grades, and interactive syllabus topic checklists.
- **Smart Notes Workspace:** Markdown editor with folders, tags, pinning, live preview, and `.md` export.
- **Weekly Timetable & Task Manager:** Monday–Sunday schedule plus List/Board task views with subtasks and priority filters.
- **Exam Planner:** Countdown timers, grade weightage, target scores, and topic mastery states (*Not Started*, *Reviewing*, *Mastered*).
- **Focus Mode:** Pomodoro & custom timer with synthesized Web Audio ambient soundscapes (Rain, Binaural, White Noise).
- **AI Study Assistant & Flashcards:** Concept explanations, practice MCQ quizzes, 7-day revision plans, and spaced-repetition flashcards.
- **Analytics & Data Portability:** Study hours, subject time allocation, 28-day consistency heatmap, Light/Dark themes, and JSON backup/restore.

---

## Quick Start

### 1. Run Frontend Development Server
```bash
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 2. Production Build
```bash
npm run build
npm run preview
```

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Lucide React
- **Target Backend (Synopsis Architecture):** Python FastAPI, PyMuPDF (PDF text extraction & chunking), MySQL
- **AI Integration:** Google Gemini API, Groq LPU, DeepSeek, Sarvam AI, OpenAI
