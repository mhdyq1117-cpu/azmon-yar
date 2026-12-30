# استقرار روی Cloudflare Workers

این پروژه با `@opennextjs/cloudflare` روی Cloudflare Workers اجرا می‌شود و
داده‌های آزمون‌ها در Cloudflare D1 ذخیره می‌شوند (به‌جای Prisma/SQLite محلی).

## تنظیمات Workers Builds (اتصال گیت‌هاب)

- Build command: `npx opennextjs-cloudflare build`
- Deploy command: `npx wrangler deploy`
- Root directory: `/`
- Production branch: `main`

## متغیرهای محیطی لازم

در بخش Build variables و همچنین Variables ورکر این دو مقدار را تنظیم کنید:

- `NEXT_PUBLIC_SUPABASE_URL` = آدرس پروژه Supabase
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` = کلید publishable/anon پروژه Supabase
  (از پنل Supabase بخش Settings → API؛ این کلید عمومی است)

> توجه: متغیرهای `NEXT_PUBLIC_*` هنگام build داخل باندل مرورگر قرار می‌گیرند،
> پس حتماً باید در Build variables هم باشند و بعد از تنظیم، یک build جدید بگیرید.

## دیتابیس D1

- نام دیتابیس: `azmon-yar` (binding: `DB`)
- اسکیما: `migrations/0001_init.sql`
- اعمال مایگریشن روی ریموت: `npm run db:migrate:remote`

## اجرای محلی

```bash
npm install
npm run db:migrate:local
npm run preview
```
