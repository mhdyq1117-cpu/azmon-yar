# استقرار روی Cloudflare Workers

این پروژه با `@opennextjs/cloudflare` روی Cloudflare Workers اجرا می‌شود و
داده‌های آزمون‌ها در Cloudflare D1 ذخیره می‌شوند (به‌جای Prisma/SQLite محلی).

## تنظیمات Workers Builds (اتصال گیت‌هاب)

- Build command: `npx opennextjs-cloudflare build`
- Deploy command: `npx wrangler deploy`
- Root directory: `/`
- Production branch: `main`

## احراز هویت معلم

ورود و ثبت‌نام معلم داخلی است (ایمیل + رمز عبور) و در همان دیتابیس D1 ذخیره می‌شود؛ هیچ متغیر محیطی یا سرویس بیرونی لازم نیست. جدول‌های `auth_users` و `sessions` هنگام اجرا به‌صورت خودکار ساخته می‌شوند (اسکیما: `migrations/0002_auth.sql`).

## دیتابیس D1

- نام دیتابیس: `azmon-yar` (binding: `DB`)
- اسکیما: `migrations/0001_init.sql` و `migrations/0002_auth.sql`
- اعمال مایگریشن روی ریموت: `npm run db:migrate:remote`

## اجرای محلی

```bash
npm install
npm run db:migrate:local
npm run preview
```
