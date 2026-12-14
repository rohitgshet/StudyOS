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

- **Frontend:** React 19, TypeScript 5.6, Vite 5.4, Tailwind CSS 3.4, Lucide React
- **3D & Motion:** Three.js, `@react-three/fiber` v9, `@react-three/drei`, `@react-three/postprocessing` (Bloom & Vignette), `motion` (Framer Motion), `gsap`, `lenis`, `canvas-confetti`
- **Audio Engine:** Native Web Audio API (`AnalyserNode` audio-reactive 3D visuals + synthesized SFX)
- **Target Backend (Synopsis Architecture):** Python FastAPI, PyMuPDF (PDF text extraction & chunking), MySQL
- **AI Integration:** Google Gemini API (`gemini-flash-latest` with auto-fallback), Groq LPU, DeepSeek, Sarvam AI, OpenAI

---

## Visual & Animation Features

- **Holographic Command Center HUD:** Deep space-black (`#05060A`) default theme with electric cyan (`#38BDF8`), arc-reactor gold (`#F5B942`), and crimson (`#E23B4E`) accents, plus a frosted **Stark-Lab White** Light theme with circular View Transitions reveal.
- **Cinematic Opening & 3D Auth Portal:** ~3s GSAP particle-assembly intro (with **Skip Intro** and once-per-session playback) and a split-screen React Three Fiber 3D energy core on login.
- **Interactive 3D Scenes (Lazy-Loaded):**
  - Dashboard **3D Mastery Core** (`MasteryCoreScene.tsx`) with floating mastery crystals, mouse parallax, and click shockwave → Focus Mode.
  - Focus Mode **Audio-Reactive 3D Orb** (`FocusOrbScene.tsx`) driven by live Web Audio `AnalyserNode` frequency data.
  - Spring-physics **3D Flip Flashcards** and **3D Tilt KPI / Subject Cards**.
- **Accessibility & Performance:** Code-split `three`/`motion`/`gsap` bundles, `IntersectionObserver` + tab-visibility pausing on 3D canvases, `prefers-reduced-motion` support, global **Reduce Motion & Visual Effects** toggle, and optional **Holographic UI Sound FX** toggle (default OFF).

---

## Mini-Project Report Screenshots Checklist

- [ ] **1. Cinematic Intro & 3D Auth Portal** — Particle assembly intro & split-screen R3F login screen
- [ ] **2. Dashboard Command Center** — 3D Mastery Core hero, CountUp KPIs with sparklines, Weekly Study Activity, and Adaptive Study Plan
- [ ] **3. Subjects & Syllabus Mastery** — 3D tilt course grid & live syllabus topic checklist modal
- [ ] **4. Smart Notes & Timetable** — Markdown editor/preview & weekly schedule with live `"Now"` indicator
- [ ] **5. Tasks Kanban & Exam Planner** — Drag-and-drop `Reorder` Kanban board & Exam flip-digit countdown with mastery glow
- [ ] **6. Audio-Reactive Focus Mode** — 3D Focus Orb with Rain / Binaural / White Noise active
- [ ] **7. AI Study Assistant & Study PDFs** — Document-grounded Q&A with citations, deterministic quiz scoring, and 3D Flashcards
- [ ] **8. Analytics & Weak-Area Diagnostics** — 7-day focus chart, 28-day heatmap, and configurable weak-topic threshold
- [ ] **9. Settings (Dark HUD vs Stark-Lab White)** — Theme switcher, Reduce Effects, and Sound FX toggles
