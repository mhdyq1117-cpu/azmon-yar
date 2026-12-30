import { NextResponse } from "next/server";
import { deleteQuiz, getQuestions, getQuizById, getSubmissions } from "@/lib/db";
import { requireTeacher, UNAUTHORIZED_MESSAGE } from "@/lib/teacher";
import { serializeSubmission, serializeFullQuestion, serializeTeacherQuiz } from "@/lib/serialize";

export const dynamic = "force-dynamic";

/** GET /api/quizzes/[id] — جزئیات آزمون معلم + سوالات + همه پاسخ‌های دانش‌آموزان */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const teacher = await requireTeacher();
  if (!teacher) return NextResponse.json({ error: UNAUTHORIZED_MESSAGE }, { status: 401 });
  const { id } = await params;
  const quizId = Number(id);
  if (!Number.isInteger(quizId)) {
    return NextResponse.json({ error: "این آزمون یافت نشد یا به حساب شما تعلق ندارد." }, { status: 404 });
  }
  const quiz = await getQuizById(quizId);
  if (!quiz || quiz.teacher_id !== teacher.id) {
    return NextResponse.json({ error: "این آزمون یافت نشد یا به حساب شما تعلق ندارد." }, { status: 404 });
  }
  const [questions, submissions] = await Promise.all([getQuestions(quizId), getSubmissions(quizId)]);
  return NextResponse.json({
    quiz: serializeTeacherQuiz(quiz),
    questions: questions.map(serializeFullQuestion),
    submissions: submissions.map(serializeSubmission),
  });
}

/** DELETE /api/quizzes/[id] — حذف آزمون همراه با سوالات و پاسخ‌ها (CASCADE در D1) */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const teacher = await requireTeacher();
  if (!teacher) return NextResponse.json({ error: UNAUTHORIZED_MESSAGE }, { status: 401 });
  const { id } = await params;
  const quizId = Number(id);
  if (!Number.isInteger(quizId)) {
    return NextResponse.json({ error: "حذف آزمون ناموفق بود؛ دوباره تلاش کنید." }, { status: 400 });
  }
  const deleted = await deleteQuiz(quizId, teacher.id);
  if (deleted === 0) {
    return NextResponse.json({ error: "این آزمون یافت نشد یا به حساب شما تعلق ندارد." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
