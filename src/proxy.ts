import { NextResponse, type NextRequest } from "next/server";

/**
 * Proxy (پیشرفته‌ی middleware در Next 16): محافظت از مسیرهای داشبورد معلم
 * بر اساس کوکی نشست داخلی (azmon_session). اعتبار واقعی نشست در سرور
 * (requireTeacher) بررسی می‌شود؛ اینجا فقط وجود کوکی چک می‌شود.
 * دانش‌آموزان بدون احراز هویت به مسیر /quiz/* دسترسی عمومی دارند.
 */
export function proxy(request: NextRequest) {
  const hasSession = Boolean(request.cookies.get("azmon_session")?.value);
  const { pathname } = request.nextUrl;

  // داشبورد فقط برای معلمِ واردشده
  if (!hasSession && pathname.startsWith("/dashboard")) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth";
    url.search = "";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // معلمِ واردشده نیازی به صفحه ورود ندارد
  if (hasSession && pathname === "/auth") {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next({ request });
}

export const config = {
  matcher: ["/dashboard/:path*", "/auth"],
};
