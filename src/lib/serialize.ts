import type { QuestionRow, QuizRow, SubmissionRow } from "@/lib/db";

function parseJson(value: string | null): unknown {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export function serializeSubmission(s: SubmissionRow) {
  return {
    id: s.id,
    quiz_id: s.quiz_id,
    student_name: s.student_name,
    answers_data: parseJson(s.answers_data) ?? [],
    auto_score: s.auto_score,
    teacher_score: s.teacher_score,
    grades_data: parseJson(s.grades_data),
    status: s.status,
    started_at: s.started_at,
    submitted_at: s.submitted_at,
  };
}

export function serializeFullQuestion(q: QuestionRow) {
  return {
    id: q.id,
    quiz_id: q.quiz_id,
    question_type: q.question_type,
    question_text: q.question_text,
    options: parseJson(q.options),
    correct_option: q.correct_option,
    has_canvas: q.has_canvas === 1,
    image_data: q.image_data,
    allow_annotation: q.allow_annotation === 1,
    order_index: q.order_index,
  };
}

export function serializePublicQuestion(q: QuestionRow) {
  return {
    id: q.id,
    quiz_id: q.quiz_id,
    question_type: q.question_type,
    question_text: q.question_text,
    options: parseJson(q.options),
    has_canvas: q.has_canvas === 1,
    image_data: q.image_data,
    allow_annotation: q.allow_annotation === 1,
    order_index: q.order_index,
  };
}

export function serializeTeacherQuiz(q: QuizRow) {
  return {
    id: q.id,
    teacher_id: q.teacher_id,
    title: q.title,
    description: q.description,
    is_timed: q.is_timed === 1,
    duration_minutes: q.duration_minutes,
    start_at: q.start_at,
    end_at: q.end_at,
    created_at: q.created_at,
  };
}
