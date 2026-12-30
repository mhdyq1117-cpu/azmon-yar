import { getSupabaseServerClient } from "@/lib/supabase/server";
import { upsertTeacher, type TeacherRow } from "@/lib/db";

export async function requireTeacher(): Promise<TeacherRow | null> {
  const supabase = await getSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return null;
  return upsertTeacher(user.id, user.email ?? "");
}

export const UNAUTHORIZED_MESSAGE =
  "نشست شما منقضی شده است؛ لطفاً دوباره وارد حساب خود شوید.";
