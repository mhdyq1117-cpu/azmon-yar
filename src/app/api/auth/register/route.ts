import { NextResponse, type NextRequest } from "next/server";
import { registerTeacher, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";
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

  if (!isValidEmail(email)) {
    return NextResponse.json(
      { message: "ایمیل واردشده معتبر نیست؛ لطفاً ایمیل درستی وارد کنید." },
      { status: 400 }
    );
  }
  if (password.length < 6) {
    return NextResponse.json(
      { message: "رمز عبور باید حداقل ۶ کاراکتر باشد." },
      { status: 400 }
    );
  }

  try {
    const result = await registerTeacher(email, password);
    if (!result.ok) {
      return NextResponse.json({ message: result.message }, { status: result.status });
    }
    const response = NextResponse.json({ ok: true, email: result.teacher.email });
    response.cookies.set(SESSION_COOKIE, result.token, sessionCookieOptions());
    return response;
  } catch {
    return NextResponse.json(
      { message: "ثبت‌نام انجام نشد؛ لطفاً دوباره تلاش کنید." },
      { status: 500 }
    );
  }
}
