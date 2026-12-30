import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * لایه داده روی Cloudflare D1 (SQLite مدیریت‌شده کلادفلر).
 * جایگزین Prisma + فایل SQLite محلی شده است تا داده‌ها روی Workers
 * پایدار بمانند. اسکیما در migrations/0001_init.sql قرار دارد.
 */

export interface TeacherRow {
  id: string;
  email: string;
  created_at: string;
}

export interface QuizRow {
  id: number;
  teacher_id: string;
  title: string;
  description: string | null;
  is_timed: number;
  duration_minutes: number | null;
  start_at: string | null;
  end_at: string | null;
  created_at: string;
}

export interface QuestionRow {
  id: number;
  quiz_id: number;
  question_type: string;
  question_text: string;
  options: string | null;
  correct_option: number | null;
  has_canvas: number;
  image_data: string | null;
  allow_annotation: number;
  order_index: number;
}

export interface SubmissionRow {
  id: number;
  quiz_id: number;
  student_name: string;
  answers_data: string;
  auto_score: number | null;
  teacher_score: number | null;
  grades_data: string | null;
  status: string;
  started_at: string | null;
  submitted_at: string;
}

interface D1Result<T> {
  results: T[];
  success: boolean;
  meta: { last_row_id?: number; changes?: number };
}

interface D1Prepared {
  bind(...values: unknown[]): D1Prepared;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<D1Result<T>>;
  run(): Promise<D1Result<unknown>>;
}

export interface D1DatabaseLike {
  prepare(sql: string): D1Prepared;
  batch(statements: D1Prepared[]): Promise<D1Result<unknown>[]>;
}

export async function getDb(): Promise<D1DatabaseLike> {
  const { env } = await getCloudflareContext({ async: true });
  const db = (env as { DB?: D1DatabaseLike }).DB;
  if (!db) throw new Error("D1 binding (DB) is not configured");
  return db;
}

export async function upsertTeacher(id: string, email: string): Promise<TeacherRow> {
  const db = await getDb();
  await db
    .prepare(
      `INSERT INTO teachers (id, email) VALUES (?, ?)
       ON CONFLICT(id) DO UPDATE SET email = excluded.email`
    )
    .bind(id, email)
    .run();
  const row = await db.prepare(`SELECT * FROM teachers WHERE id = ?`).bind(id).first<TeacherRow>();
  return row as TeacherRow;
}

export async function listQuizzesWithCounts(
  teacherId: string
): Promise<(QuizRow & { submissions_count: number })[]> {
  const db = await getDb();
  const { results } = await db
    .prepare(
      `SELECT q.*, COUNT(s.id) AS submissions_count
       FROM quizzes q LEFT JOIN submissions s ON s.quiz_id = q.id
       WHERE q.teacher_id = ?
       GROUP BY q.id
       ORDER BY q.created_at DESC, q.id DESC`
    )
    .bind(teacherId)
    .all<QuizRow & { submissions_count: number }>();
  return results;
}

export interface NewQuestion {
  questionType: string;
  questionText: string;
  options?: string[];
  correctOption: number | null;
  hasCanvas: boolean;
  imageData: string | null;
  allowAnnotation: boolean;
  orderIndex: number;
}

export async function createQuizWithQuestions(input: {
  teacherId: string;
  title: string;
  description: string | null;
  isTimed: boolean;
  durationMinutes: number | null;
  startAt: Date | null;
  endAt: Date | null;
  questions: NewQuestion[];
}): Promise<number> {
  const db = await getDb();
  const inserted = await db
    .prepare(
      `INSERT INTO quizzes (teacher_id, title, description, is_timed, duration_minutes, start_at, end_at)
       VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id`
    )
    .bind(
      input.teacherId,
      input.title,
      input.description,
      input.isTimed ? 1 : 0,
      input.durationMinutes,
      input.startAt ? input.startAt.toISOString() : null,
      input.endAt ? input.endAt.toISOString() : null
    )
    .first<{ id: number }>();
  const quizId = (inserted as { id: number }).id;
  await db.batch(
    input.questions.map((q) =>
      db
        .prepare(
          `INSERT INTO questions
             (quiz_id, question_type, question_text, options, correct_option, has_canvas, image_data, allow_annotation, order_index)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          quizId,
          q.questionType,
          q.questionText,
          q.options ? JSON.stringify(q.options) : null,
          q.correctOption,
          q.hasCanvas ? 1 : 0,
          q.imageData,
          q.allowAnnotation ? 1 : 0,
          q.orderIndex
        )
    )
  );
  return quizId;
}

export async function getQuizById(quizId: number): Promise<QuizRow | null> {
  const db = await getDb();
  return db.prepare(`SELECT * FROM quizzes WHERE id = ?`).bind(quizId).first<QuizRow>();
}

export async function getQuestions(quizId: number): Promise<QuestionRow[]> {
  const db = await getDb();
  const { results } = await db
    .prepare(`SELECT * FROM questions WHERE quiz_id = ? ORDER BY order_index ASC, id ASC`)
    .bind(quizId)
    .all<QuestionRow>();
  return results;
}

export async function getSubmissions(quizId: number): Promise<SubmissionRow[]> {
  const db = await getDb();
  const { results } = await db
    .prepare(`SELECT * FROM submissions WHERE quiz_id = ? ORDER BY submitted_at DESC, id DESC`)
    .bind(quizId)
    .all<SubmissionRow>();
  return results;
}

export async function deleteQuiz(quizId: number, teacherId: string): Promise<number> {
  const db = await getDb();
  const res = await db
    .prepare(`DELETE FROM quizzes WHERE id = ? AND teacher_id = ?`)
    .bind(quizId, teacherId)
    .run();
  return res.meta.changes ?? 0;
}

export async function createSubmission(input: {
  quizId: number;
  studentName: string;
  answersData: unknown;
  autoScore: number | null;
  startedAt: Date | null;
}): Promise<number> {
  const db = await getDb();
  const inserted = await db
    .prepare(
      `INSERT INTO submissions (quiz_id, student_name, answers_data, auto_score, status, started_at)
       VALUES (?, ?, ?, ?, 'pending', ?) RETURNING id`
    )
    .bind(
      input.quizId,
      input.studentName,
      JSON.stringify(input.answersData),
      input.autoScore,
      input.startedAt ? input.startedAt.toISOString() : null
    )
    .first<{ id: number }>();
  return (inserted as { id: number }).id;
}

export async function getSubmissionById(
  submissionId: number
): Promise<(SubmissionRow & { quiz_teacher_id: string }) | null> {
  const db = await getDb();
  return db
    .prepare(
      `SELECT s.*, q.teacher_id AS quiz_teacher_id
       FROM submissions s JOIN quizzes q ON q.id = s.quiz_id
       WHERE s.id = ?`
    )
    .bind(submissionId)
    .first<SubmissionRow & { quiz_teacher_id: string }>();
}

export async function gradeSubmission(
  submissionId: number,
  teacherScore: number | null,
  gradesData: Record<string, number> | null
): Promise<void> {
  const db = await getDb();
  await db
    .prepare(`UPDATE submissions SET teacher_score = ?, grades_data = ?, status = 'graded' WHERE id = ?`)
    .bind(teacherScore, gradesData ? JSON.stringify(gradesData) : null, submissionId)
    .run();
}
