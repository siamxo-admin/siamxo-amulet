-- 015: Monthly per-shop review limit (by account & linked LINE ID) + optional Payment Verified slip flag.
-- Never stores raw slip images or raw bank/LINE identifiers — only salted SHA-256 hashes.

alter table public.seller_reviews
  add column if not exists review_month text not null default to_char(timezone('Asia/Bangkok', now()), 'YYYY-MM'),
  add column if not exists payment_verified boolean not null default false,
  add column if not exists trans_ref_hash text,
  add column if not exists sender_hash text,
  add column if not exists reviewer_line_hash text;

-- Backfill any existing rows using Bangkok calendar month of created_at
update public.seller_reviews
set review_month = to_char(timezone('Asia/Bangkok', created_at), 'YYYY-MM')
where review_month is null or review_month = '';

-- 1) Limit 1 review per shop per calendar month per account
create unique index if not exists idx_seller_reviews_unique_seller_reviewer_month
  on public.seller_reviews (seller_id, reviewer_id, review_month);

-- 2) Limit 1 review per shop per calendar month per linked LINE account (hashed)
create unique index if not exists idx_seller_reviews_unique_seller_line_month
  on public.seller_reviews (seller_id, reviewer_line_hash, review_month)
  where reviewer_line_hash is not null;

-- 3) Prevent reusing the same bank transfer slip across multiple reviews (hashed transRef)
create unique index if not exists idx_seller_reviews_unique_trans_ref_hash
  on public.seller_reviews (trans_ref_hash)
  where trans_ref_hash is not null;
