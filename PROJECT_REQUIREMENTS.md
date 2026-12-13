# Project Requirements Specification (SRS)
## AI StudyOS – Personalized AI Learning & Exam Assistant

**Institution:** A J Institute of Engineering and Technology (AJIET), Mangaluru (Affiliated to Visvesvaraya Technological University, Belagavi)  
**Department:** Computer Science & Engineering (Artificial Intelligence & Machine Learning)  
**Academic Year:** 2026–2027  
**Project Guide:** Mr. Sharad Shandhi Ravi, Assistant Professor, Dept. of CSE (AI & ML)  
**Mini Project Coordinator:** Mrs. Deeptha Hegde  
**HOD:** Dr. Chanchal Antony  

**Submitted By:**
- **Harshith** (`4JK23CI026`)
- **Raghavendra** (`4JK24CI083`)
- **Rohit G Shet** (`4JK24CI090`)
- **Karan S Shetty** (`4JK24CI098`)

---

## 1. Introduction & Problem Statement

### 1.1 Overview
**AI StudyOS** is an AI-powered personalized learning and examination preparation platform that unifies syllabus management, adaptive study planning, PDF document-based learning, interactive quizzes, flashcards, and performance analytics into a single web application.

### 1.2 Problem Statement
Students preparing for academic examinations face four core challenges:
1. **Fragmented Tooling:** Using separate tools for notes, timetables, flashcards, quizzes, and progress tracking breaks study continuity.
2. **Static Study Schedules:** Conventional study plans do not adapt to changing exam deadlines, missed sessions, or topic-wise mastery.
3. **Information Overload in Study Materials:** Extracting relevant concepts and exam-focused explanations from lengthy PDF notes and textbooks is time-consuming.
4. **Lack of Weak-Area Diagnostics:** Without topic-level assessment tracking, students struggle to identify which syllabus topics need additional revision.

---

## 2. Objectives

1. Develop a centralized AI-based web platform to support student learning and examination preparation.
2. Enable management of subjects, syllabus topics, examination dates, learning preferences, and available daily study time.
3. Generate personalized study schedules based on syllabus coverage, exam deadlines, topic priorities, and student availability.
4. Support uploading text-based academic PDF notes and generating document-grounded summaries, explanations, and Q&A.
5. Generate topic-wise quizzes (MCQs), flashcards, and practice questions with automated scoring and explanations.
6. Evaluate quiz performance, maintain topic-wise learning records, and identify weak topics using configurable performance thresholds.
7. Dynamically adapt upcoming study and revision plans based on missed sessions and assessment results.
8. Visualize study-plan completion, topic mastery, and assessment history through an interactive dashboard.
9. Validate the system through functional testing and evaluation of AI-generated responses against reference materials.

---

## 3. Scope

### 3.1 In Scope
- Web-based application accessible on desktop, tablet, and mobile browsers.
- Student authentication, academic profile, and daily study-time preferences.
- Subject, syllabus topic, timetable, task, and exam countdown management.
- Text-based PDF upload, text extraction, passage chunking, and retrieval-augmented Q&A.
- AI-assisted tutoring, objective quiz generation/evaluation, and spaced-repetition flashcards.
- Rule-based weak-topic detection and adaptive revision scheduling.
- Progress dashboard and analytics visualizations.

### 3.2 Future Enhancements (Out of Initial Scope)
- Voice-based AI interaction.
- OCR for scanned/handwritten PDFs and images.
- External calendar synchronization (Google Calendar / Outlook).

---

## 4. Functional Requirements

### FR-1: Student Authentication & Profile Management
- **FR-1.1:** Students shall be able to register, sign in, and reset passwords.
- **FR-1.2:** Students shall be able to configure academic metadata (university, major, semester, target GPA) and daily available study time (minutes/day).

### FR-2: Subject & Syllabus Management
- **FR-2.1:** Students shall be able to create, edit, filter, search, and delete subjects with course codes, credits, faculty, room, and target grade.
- **FR-2.2:** Each subject shall maintain a syllabus topic checklist with completion status and overall mastery percentage.

### FR-3: Study Material Upload & Document Processing (PDF RAG)
- **FR-3.1:** Students shall be able to upload text-based PDF study materials and associate them with a subject/topic.
- **FR-3.2:** The backend shall extract readable text using **PyMuPDF**, split text into manageable passages/chunks, and store document metadata in MySQL.
- **FR-3.3:** When answering document-based queries, the system shall retrieve relevant passages and provide source references alongside AI-generated summaries or explanations.

### FR-4: Personalized & Adaptive Study-Plan Generation
- **FR-4.1:** The system shall generate prioritized study schedules based on exam dates, syllabus topic coverage, topic priority, and daily study availability.
- **FR-4.2:** The learning engine shall adapt upcoming study sessions when sessions are missed or when quiz scores fall below a configurable threshold.

### FR-5: AI Tutor & Content Generation
- **FR-5.1:** Students shall be able to request concept explanations, document summaries, and Q&A grounded in their syllabus and uploaded PDFs.
- **FR-5.2:** The AI Services Layer shall integrate with approved LLM APIs (Google Gemini API, OpenAI, Groq, DeepSeek, or Sarvam AI).

### FR-6: Quiz, Assessment & Flashcard Engine
- **FR-6.1:** The system shall generate topic-wise multiple-choice quizzes and practice questions.
- **FR-6.2:** Quiz scoring and topic-level performance calculation shall be handled deterministically by application logic (not solely by LLM judgment).
- **FR-6.3:** All quiz attempts, scores, and explanations shall be persisted in `QuizAttempts` and `TopicProgress`.
- **FR-6.4:** Students shall be able to generate and review active-recall flashcards with spaced-repetition ratings (*Again*, *Hard*, *Good*, *Easy*).

### FR-7: Weak-Area Identification
- **FR-7.1:** The Learning Engine shall analyze topic-wise quiz history against a configurable mastery threshold (e.g., `< 60%`) to flag weak topics.
- **FR-7.2:** Flagged weak topics shall automatically receive higher priority in the adaptive revision plan and dashboard recommendations.

### FR-8: Progress Dashboard & Analytics
- **FR-8.1:** The dashboard shall display today's schedule, priority tasks, upcoming exam countdowns, study streak, and daily goal progress.
- **FR-8.2:** The analytics view shall display study hours (7-day trend), subject-wise time allocation, task completion rate, quiz performance, and consistency heatmap.

### FR-9: Notes, Timetable, Focus Mode & Data Portability
- **FR-9.1:** Provide a Markdown Smart Notes workspace with folders, tags, pinning, and `.md` export.
- **FR-9.2:** Provide a Monday–Sunday academic timetable and task/subtask manager.
- **FR-9.3:** Provide a Pomodoro Focus Timer with synthesized ambient audio.
- **FR-9.4:** Support JSON workspace export/import and Light/Dark theme switching.

---

## 5. Non-Functional Requirements

| Category | Requirement |
| --- | --- |
| **Usability** | Clean, distraction-free UI with consistent typography (`Manrope`, `Inter`, `JetBrains Mono`), Light/Dark themes, and keyboard Command Palette (`⌘K`). |
| **Responsiveness** | Fully responsive across desktop (`1440px+`), tablet (`768px`), and mobile (`390px`) with zero horizontal overflow. |
| **Performance** | Route-based lazy loading (`React.lazy` + `Suspense`), sub-second UI navigation, and fast PDF chunk retrieval. |
| **Reliability & Determinism** | Quiz grading, readiness percentages, and weak-topic thresholds must be computed deterministically in code/backend logic. |
| **Security & Privacy** | Password hashing, authenticated API routes, sanitized PDF uploads, and no hardcoded production secrets in client bundles. |
| **Accessibility** | Semantic HTML, visible focus rings, and `prefers-reduced-motion` support. |

---

## 6. Hardware & Software Requirements

### 6.1 Hardware Requirements
- **Processor:** Intel Core i3 or equivalent and above
- **RAM:** Minimum 8 GB
- **Storage:** Minimum 256 GB
- **Network:** Active internet connection for AI API calls and testing
- **Mobile Device:** Smartphone for responsive UI verification

### 6.2 Software Requirements
- **Operating System:** Windows 11 (or compatible OS)
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Lucide React
- **Backend (Target Architecture):** Python 3.10+, FastAPI, Uvicorn
- **Database (Target Architecture):** MySQL 8.0+
- **PDF Processing:** PyMuPDF (`fitz`)
- **Document Retrieval:** Text chunking & passage retrieval (with optional vector embeddings)
- **AI Integration:** Google Gemini API / OpenAI / Groq / DeepSeek / Sarvam AI
- **Data Visualization:** Recharts / Custom SVG & responsive bar/heatmap charts
- **Tools & Browser:** VS Code, Git, GitHub, Google Chrome

---

## 7. System Architecture & Data Flow

### 7.1 Five-Layer Architecture
1. **User Layer (Frontend – React + TypeScript):** Registration/login, syllabus & profile setup, PDF upload UI, study plan viewer, AI tutor, quizzes/flashcards, and progress dashboard.
2. **Backend Layer (Python FastAPI):** REST API endpoints, authentication, syllabus/study-plan management, document processing orchestration, quiz grading, and performance analysis.
3. **AI Services Layer:** LLM API integration for summaries, concept explanations, question generation, and study suggestions.
4. **Document Processing Layer (PyMuPDF):** Extracts text from uploaded PDFs, splits into chunks, and retrieves relevant passages for grounded Q&A.
5. **Database Layer (MySQL):** Persists `Users`, `Subjects`, `Topics`, `Documents`, `StudyPlans`, `QuizAttempts`, `Flashcards`, and `TopicProgress`.

### 7.2 Information Flow
```text
Student → AI StudyOS (Frontend) → FastAPI Backend → AI Learning & Assessment Engine
                                        ↓                       ↓
                                  MySQL Database ← Performance Analysis & Weak-Topic Detection
                                        ↓
                          Updated Study Plan & Recommendations → Student
```

---

## 8. MySQL Database Schema (Target Backend)

- **`users`**: `id`, `name`, `email`, `password_hash`, `university`, `major`, `semester`, `target_gpa`, `study_goal_minutes_per_day`, `streak`, `created_at`
- **`subjects`**: `id`, `user_id`, `code`, `name`, `semester`, `credits`, `faculty`, `room`, `target_grade`, `color`
- **`topics`**: `id`, `subject_id`, `title`, `priority`, `completed`, `mastery_score`
- **`documents`**: `id`, `user_id`, `subject_id`, `filename`, `file_path`, `page_count`, `chunk_count`, `uploaded_at`
- **`document_chunks`**: `id`, `document_id`, `chunk_index`, `page_number`, `content`
- **`study_plans`**: `id`, `user_id`, `subject_id`, `topic_id`, `scheduled_date`, `duration_minutes`, `status` (`pending`, `completed`, `missed`), `is_adaptive_revision`
- **`quiz_attempts`**: `id`, `user_id`, `subject_id`, `topic_id`, `score`, `total_questions`, `answers_json`, `attempted_at`
- **`flashcards`**: `id`, `user_id`, `subject_id`, `topic_id`, `front`, `back`, `mastery`, `review_count`, `last_reviewed_at`
- **`topic_progress`**: `id`, `user_id`, `topic_id`, `average_score`, `attempts_count`, `is_weak_area`, `updated_at`

---

## 9. FastAPI REST API Specification (Target Backend)

| Module | Method & Endpoint | Description |
| --- | --- | --- |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | Student registration, JWT login, profile |
| **Subjects & Topics** | `GET/POST /api/subjects`, `PATCH/DELETE /api/subjects/{id}`, `POST /api/subjects/{id}/topics` | CRUD for subjects & syllabus topics |
| **Documents (PDF)** | `POST /api/documents/upload`, `GET /api/documents`, `POST /api/documents/{id}/query` | Upload PDF, PyMuPDF extraction, passage retrieval |
| **AI Tutor** | `POST /api/ai/explain`, `POST /api/ai/summarize`, `POST /api/ai/generate-quiz`, `POST /api/ai/generate-flashcards` | Context- & document-grounded LLM generation |
| **Quizzes & Weak Areas** | `POST /api/quizzes/submit`, `GET /api/quizzes/history`, `GET /api/analytics/weak-topics` | Deterministic grading, history, threshold flagging |
| **Adaptive Study Plan** | `POST /api/study-plan/generate`, `GET /api/study-plan`, `PATCH /api/study-plan/{id}/status` | Schedule generation & missed/weak-topic adaptation |

---

## 10. Current Codebase Status & Implementation Roadmap

| Capability | Current Status in Workspace | Next Step |
| --- | --- | --- |
| **React + TypeScript + Tailwind Frontend** | **Implemented** (All 10 views, responsive layout, Light/Dark themes, `React.lazy` code splitting) | Connect API client to FastAPI endpoints |
| **Subjects, Notes, Timetable, Tasks, Exams, Focus** | **Implemented** (Local-first `localStorage` persistence + JSON export/import) | Sync state with MySQL via FastAPI |
| **AI Tutor, Quizzes & Flashcards** | **Implemented** (Multi-provider LLM integration + MCQ UI + Spaced Repetition deck) | Persist quiz attempts & scores to MySQL |
| **Python FastAPI + MySQL Backend** | **Planned (per Synopsis)** | Scaffold `backend/` FastAPI service & MySQL tables |
| **PDF Upload + PyMuPDF Chunk Retrieval** | **Planned (per Synopsis)** | Implement `/api/documents/upload` with PyMuPDF & PDF upload UI |
| **Weak-Area Threshold Engine & Adaptive Schedule** | **Planned (per Synopsis)** | Add configurable mastery threshold & auto-rescheduling engine |
