import { NextResponse } from "next/server";
import { getQuestions, getSubmissionById, gradeSubmission } from "@/lib/db";
import { requireTeacher, UNAUTHORIZED_MESSAGE } from "@/lib/teacher";
import { serializeSubmission, serializeFullQuestion } from "@/lib/serialize";

export const dynamic = "force-dynamic";

/** GET /api/submissions/[sid] — پاسخ یک دانش‌آموز + سوالات کامل آزمون (ویژه معلم) */
export async function GET(_request: Request, { params }: { params: Promise<{ sid: string }> }) {
  const teacher = await requireTeacher();
  if (!teacher) return NextResponse.json({ error: UNAUTHORIZED_MESSAGE }, { status: 401 });
  const { sid } = await params;
  const submissionId = Number(sid);
  if (!Number.isInteger(submissionId)) {
    return NextResponse.json({ error: "پاسخ موردنظر یافت نشد." }, { status: 404 });
  }
  const submission = await getSubmissionById(submissionId);
  if (!submission || submission.quiz_teacher_id !== teacher.id) {
    return NextResponse.json({ error: "پاسخ موردنظر یافت نشد." }, { status: 404 });
  }
  const questions = await getQuestions(submission.quiz_id);
  return NextResponse.json({
    submission: serializeSubmission(submission),
    questions: questions.map(serializeFullQuestion),
  });
}

/** PATCH /api/submissions/[sid] — ثبت نمره دستی معلم برای پاسخ تشریحی */
export async function PATCH(request: Request, { params }: { params: Promise<{ sid: string }> }) {
  const teacher = await requireTeacher();
  if (!teacher) return NextResponse.json({ error: UNAUTHORIZED_MESSAGE }, { status: 401 });
  const { sid } = await params;
  const submissionId = Number(sid);
  if (!Number.isInteger(submissionId)) {
    return NextResponse.json({ error: "پاسخ موردنظر یافت نشد." }, { status: 404 });
  }
  let body: { teacher_score?: unknown; grades_data?: unknown };
  try {
    body = (await request.json()) as { teacher_score?: unknown; grades_data?: unknown };
  } catch {
    return NextResponse.json({ error: "داده ارسالی نامعتبر است." }, { status: 400 });
  }
  const submission = await getSubmissionById(submissionId);
  if (!submission || submission.quiz_teacher_id !== teacher.id) {
    return NextResponse.json({ error: "پاسخ موردنظر یافت نشد." }, { status: 404 });
  }
  let teacherScore: number | null = null;
  if (body.teacher_score !== null && body.teacher_score !== undefined) {
    const n = Number(body.teacher_score);
    if (!Number.isFinite(n)) {
      return NextResponse.json({ error: "نمره واردشده نامعتبر است." }, { status: 400 });
    }
    teacherScore = n;
  }
  let gradesData: Record<string, number> | null = null;
  if (body.grades_data && typeof body.grades_data === "object") {
    gradesData = {};
    for (const [k, v] of Object.entries(body.grades_data as Record<string, unknown>)) {
      const n = Number(v);
      if (Number.isFinite(n)) gradesData[k] = n;
    }
  }
  await gradeSubmission(submissionId, teacherScore, gradesData);
  return NextResponse.json({ ok: true });
}
