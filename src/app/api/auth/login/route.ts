import { NextResponse, type NextRequest } from "next/server";
import { loginTeacher, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";
import { isValidEmail } from "@/lib/fa";

export async function POST(request: NextRequest) {
  let body: { email?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "درخواست نامعتبر است." }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!isValidEmail(email) || !password) {
    return NextResponse.json({ message: "ایمیل یا رمز عبور اشتباه است." }, { status: 401 });
  }

  try {
    const result = await loginTeacher(email, password);
    if (!result.ok) {
      return NextResponse.json({ message: result.message }, { status: result.status });
    }
    const response = NextResponse.json({ ok: true, email: result.teacher.email });
    response.cookies.set(SESSION_COOKIE, result.token, sessionCookieOptions());
    return response;
  } catch {
    return NextResponse.json(
      { message: "ورود انجام نشد؛ لطفاً دوباره تلاش کنید." },
      { status: 500 }
    );
  }
}
