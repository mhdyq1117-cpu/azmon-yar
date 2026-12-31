import { NextResponse, type NextRequest } from "next/server";
import { deleteSession, SESSION_COOKIE } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    await deleteSession(request.cookies.get(SESSION_COOKIE)?.value);
  } catch {
    // حتی اگر حذف نشست در دیتابیس خطا داد، کوکی سمت کاربر پاک می‌شود
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
