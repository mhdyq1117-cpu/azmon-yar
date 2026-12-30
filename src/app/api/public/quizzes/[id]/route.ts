import { NextResponse } from "next/server";
import { getQuestions, getQuizById } from "@/lib/db";
import { serializePublicQuestion } from "@/lib/serialize";

export const dynamic = "force-dynamic";

/**
 * GET /api/public/quizzes/[id] — اطلاعات عمومی آزمون برای دانش‌آموز
 * ⚠️ گزینه صحیح سوالات هرگز در این پاسخ ارسال نمی‌شود.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const quizId = Number(id);
  if (!Number.isInteger(quizId)) {
    return NextResponse.json({ error: "آزمونی با این لینک پیدا نشد." }, { status: 404 });
  }
  const quiz = await getQuizById(quizId);
  if (!quiz) {
    return NextResponse.json(
      { error: "آزمونی با این لینک پیدا نشد. لطفاً لینک را از معلم خود دوباره دریافت کنید." },
      { status: 404 }
    );
  }
  const questions = await getQuestions(quizId);
  return NextResponse.json({
    quiz: {
      id: quiz.id,
      title: quiz.title,
      description: quiz.description,
      is_timed: quiz.is_timed === 1,
      duration_minutes: quiz.duration_minutes,
      start_at: quiz.start_at,
      end_at: quiz.end_at,
    },
    questions: questions.map(serializePublicQuestion),
    counts: {
      mcq: questions.filter((q) => q.question_type === "multiple_choice").length,
      descriptive: questions.filter((q) => q.question_type === "descriptive").length,
    },
  });
}
