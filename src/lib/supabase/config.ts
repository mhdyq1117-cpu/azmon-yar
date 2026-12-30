/**
 * تنظیمات Supabase.
 * NEXT_PUBLIC_SUPABASE_ANON_KEY یک کلید عمومی (publishable) است و باید
 * در متغیرهای محیطی کلادفلر تنظیم شود تا ورود معلم کار کند.
 * مقدار پیش‌فرض فقط برای این است که سایت بدون آن هم بالا بیاید.
 */
export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://anpsbkvmtjanpnfdiijq.supabase.co";

export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_PLACEHOLDER_SET_ME_IN_CLOUDFLARE";
