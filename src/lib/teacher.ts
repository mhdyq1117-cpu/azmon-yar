import { cookies } from "next/headers";
import { SESSION_COOKIE, teacherFromSessionToken } from "@/lib/auth";
import type { TeacherRow } from "@/lib/db";

export async function requireTeacher(): Promise<TeacherRow | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  try {
    return await teacherFromSessionToken(token);
  } catch {
    return null;
  }
}

export const UNAUTHORIZED_MESSAGE =
  "نشست شما منقضی شده است؛ لطفاً دوباره وارد حساب خود شوید.";
