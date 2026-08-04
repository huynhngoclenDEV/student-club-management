# Student Club Management — setup nhanh

## Stack
- Frontend: React + Vite + Supabase JS
- Database / Auth / Storage: Supabase (`ap-southeast-1`)

## Chạy local

```powershell
cd frontend
copy .env.example .env.local
# Điền VITE_SUPABASE_URL và VITE_SUPABASE_ANON_KEY (đã có sẵn nếu dùng project hiện tại)
npm install
npm run dev
```

## Schema
SQL nằm ở `supabase/migrations/20260325000000_init.sql` (đã apply lên project).

## Tạo admin
1. Đăng ký tài khoản tại `/auth?mode=register`
2. Trong Supabase SQL Editor:

```sql
update public.profiles
set role = 'ADMIN'
where email = 'your@email.com';
```

3. Đăng xuất / đăng nhập lại.

## Auth settings (khuyến nghị khi dev)
Dashboard → Authentication → Providers → Email → tắt **Confirm email** để đăng ký dùng ngay được.
