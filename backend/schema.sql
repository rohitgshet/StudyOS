-- AI StudyOS — MySQL Database Schema (VTU / AJIET Mini Project 2026-2027)

CREATE DATABASE IF NOT EXISTS ai_studyos;
USE ai_studyos;

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  university VARCHAR(160),
  major VARCHAR(160),
  semester VARCHAR(80),
  target_gpa VARCHAR(16),
  study_goal_minutes_per_day INT DEFAULT 180,
  streak INT DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS subjects (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  code VARCHAR(32) NOT NULL,
  name VARCHAR(160) NOT NULL,
  semester VARCHAR(80),
  credits INT DEFAULT 4,
  faculty VARCHAR(120),
  room VARCHAR(80),
  target_grade VARCHAR(8),
  color VARCHAR(16),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS topics (
  id VARCHAR(64) PRIMARY KEY,
  subject_id VARCHAR(64) NOT NULL,
  title VARCHAR(200) NOT NULL,
  priority ENUM('critical', 'high', 'normal') DEFAULT 'normal',
  completed BOOLEAN DEFAULT FALSE,
  mastery_score INT DEFAULT 0,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS documents (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  subject_id VARCHAR(64),
  title VARCHAR(200) NOT NULL,
  filename VARCHAR(255) NOT NULL,
  page_count INT DEFAULT 0,
  chunk_count INT DEFAULT 0,
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS document_chunks (
  id VARCHAR(64) PRIMARY KEY,
  document_id VARCHAR(64) NOT NULL,
  chunk_index INT NOT NULL,
  page_number INT DEFAULT 1,
  content TEXT NOT NULL,
  FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS quiz_attempts (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  subject_id VARCHAR(64),
  topic VARCHAR(200) NOT NULL,
  score INT NOT NULL,
  total_questions INT NOT NULL,
  percentage INT NOT NULL,
  attempted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS flashcards (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  subject_id VARCHAR(64),
  front TEXT NOT NULL,
  back TEXT NOT NULL,
  mastery ENUM('again', 'hard', 'good', 'easy') DEFAULT 'good',
  review_count INT DEFAULT 0,
  last_reviewed_at TIMESTAMP NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS study_plans (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  subject_id VARCHAR(64),
  topic_title VARCHAR(200) NOT NULL,
  scheduled_date DATE NOT NULL,
  duration_minutes INT DEFAULT 45,
  priority ENUM('critical', 'high', 'normal') DEFAULT 'normal',
  reason VARCHAR(255),
  status ENUM('pending', 'completed', 'missed') DEFAULT 'pending',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS topic_progress (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  topic VARCHAR(200) NOT NULL,
  average_score INT NOT NULL,
  attempts_count INT NOT NULL,
  is_weak_area BOOLEAN DEFAULT FALSE,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
