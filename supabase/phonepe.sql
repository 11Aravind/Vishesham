-- For a database made before PhonePe. Run once in Supabase: SQL Editor > New query > paste > Run.
-- It only adds columns and keeps every old payment, so a site still running the older code keeps working.
begin;
alter table public.payments
  add column if not exists order_id text unique,
  add column if not exists payment_id text unique,
  add column if not exists checkout_url text,
  add column if not exists checkout_expires_at timestamptz;
-- New payments no longer fill the old column.
alter table public.payments alter column razorpay_order_id drop not null;
update public.payments set order_id = razorpay_order_id, payment_id = razorpay_payment_id where order_id is null;
commit;
notify pgrst, 'reload schema';
