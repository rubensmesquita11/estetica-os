import type { ProfessorProfile, Summary } from "@preceptor/shared/client";

export interface Profile {
  id: string;
  full_name: string | null;
  university: string | null;
  semester: number | null;
  plan: "free" | "pro";
  plan_interval: string | null;
  pro_until: string | null;
  stripe_customer_id: string | null;
  streak: number;
  best_streak: number;
  last_active_date: string | null;
  xp: number;
  consent_at: string | null;
  onboarded: boolean;
}

export interface Subject {
  id: string;
  owner_id: string;
  class_id: string | null;
  name: string;
  professor: string | null;
  exam_date: string | null;
}

export interface DocumentRow {
  id: string;
  file_name: string;
  status: "pending" | "extracting" | "generating" | "ready" | "error";
  progress: number;
  stage: string | null;
  error: string | null;
  page_count: number | null;
  kind: "slides" | "past_exam";
}

export interface Material {
  id: string;
  document_id: string;
  subject_id: string;
  uploaded_by: string;
  title: string;
  kind: "slides" | "past_exam";
  created_at: string;
  documents?: DocumentRow;
}

export interface Flashcard {
  id: string;
  document_id: string;
  front: string;
  back: string;
  topic: string;
  source_ref: string | null;
}

export interface Option {
  label: string;
  text: string;
  explanation?: string;
}

export interface Question {
  id: string;
  format: "mcq" | "short" | "case";
  stem: string;
  options: Option[] | null;
  answer?: string;
  explanation?: string;
  topic: string;
  difficulty?: string;
  source_ref: string | null;
}

export interface AnswerResult {
  isCorrect: boolean;
  score: number;
  feedback: string;
  faltou: string[];
  mastery: number;
  correctAnswer: string;
  explanation: string;
  options: Option[] | null;
  sourceRef: string | null;
}

export interface ClassRow {
  id: string;
  name: string;
  invite_code: string;
}

export type { ProfessorProfile, Summary };
