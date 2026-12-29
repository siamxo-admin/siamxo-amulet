-- 013: Phase 3 — Articles CMS, Direct Sponsor Ads & Inquiries, Site Settings, Boost Orders, and Auto Slip Ref.

-- 1. Articles CMS (replaces static mock-knowledge.ts)
create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  excerpt text not null default '',
  cover_url text,
  entity_slug text not null default 'phra-somdej',
  read_time_minutes integer not null default 3,
  sections jsonb not null default '[]'::jsonb,
  faqs jsonb not null default '[]'::jsonb,
  seo_title text,
  seo_description text,
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  author_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_articles_status_published on public.articles(status, published_at desc);

alter table public.articles enable row level security;
revoke all on public.articles from anon, authenticated;
grant select, insert, update, delete on public.articles to service_role;

-- Seed existing 3 knowledge articles idempotently
insert into public.articles (slug, title, excerpt, entity_slug, read_time_minutes, sections, faqs, status, published_at)
values
  (
    'how-to-check-phra-somdej-100-years',
    'คู่มือดูเบื้องต้น พระสมเด็จวัดระฆัง รุ่นอนุสรณ์ 100 ปี ปี 2515 และช่วงราคากลาง',
    'สรุปจุดสังเกตพิมพ์นิยม กล่องเดิม ตรายาง และช่วงราคากลางตลาดปัจจุบันสำหรับมือใหม่ที่กำลังมองหาพระสมเด็จยุคหลังยอดนิยม',
    'phra-somdej',
    4,
    '[{"heading":"1. ทำไมรุ่นอนุสรณ์ 100 ปีถึงเหมาะกับนักสะสมรุ่นใหม่","body":"จัดสร้างโดยวัดระฆังโฆสิตารามในปี พ.ศ. 2515 มีบันทึกประวัติชัดเจน มีมวลสารเก่าและพิธีพุทธาภิเษกใหญ่ จึงเป็นรุ่นที่ซื้อง่ายขายคล่องและมีสถาบันรับออกบัตรรองรับแพร่หลาย"},{"heading":"2. หลักเช็กเบื้องต้นก่อนเช่าบูชา","body":"ดูความคมของเส้นซุ้ม ผิวผงที่แห้งเป็นธรรมชาติ ไม่มันเงาผิดปกติ ร่องรอยตรายางด้านหลัง (ถ้ามี) และกล่องกำมะหยี่เดิม หากราคาสูงกว่า 10,000 บาทแนะนำเลือกองค์ที่มีบัตรรับรองหรือซื้อจากผู้ขายที่ยืนยันตัวตนแล้ว"},{"heading":"3. ช่วงราคากลางอ้างอิง","body":"สภาพใช้หรือมีซ่อมอยู่ที่ประมาณ 8,000–15,000 บาท ส่วนสภาพสวยเดิมพร้อมกล่องและบัตรรับรองจะอยู่ที่ 22,000–45,000 บาท (ไม่รวมราคาตลับทองหรือกรอบทอง)"}]'::jsonb,
    '[{"question":"ไม่มีกล่องเดิมราคาต่างกันเยอะไหม?","answer":"ต่างกันประมาณ 15–25% แต่ปัจจัยหลักยังอยู่ที่ความสวยสมบูรณ์ขององค์พระและพิมพ์นิยม"}]'::jsonb,
    'published',
    '2026-12-20T00:00:00+07:00'
  ),
  (
    'luang-phor-koon-2536-price-guide',
    'รวมเหรียญหลวงพ่อคูณ ปี 2536–2537 รุ่นยอดนิยมที่น่าเก็บสะสม',
    'เทียบความนิยมและช่วงราคากลางของรุ่นเจริญพรบน–ล่าง นั่งพาน และเสมา ปี 2536 พร้อมทริกเลือกเนื้อโลหะให้คุ้มงบ',
    'luang-phor-koon',
    3,
    '[{"heading":"1. เสน่ห์เหรียญยุคทองปี 2536","body":"เป็นช่วงที่งานแกะบล็อกเหรียญคมชัดมาก มีจำนวนการสร้างชัดเจนแยกตามเนื้อ (ทองคำ เงิน นวะโลหะ ทองแดง) ทำให้นักสะสมเก็บครบชุดได้สนุกและซื้อง่ายขายคล่อง"},{"heading":"2. เช็กสภาพก่อนจ่ายเงิน","body":"สังเกตความโด่งของจมูก ขอบเหรียญ รอยตอกโค้ด และผิวไฟ/รมดำเดิม หากเป็นพระไม่เคยใช้และมีกล่องเดิมราคาจะสูงกว่าองค์ผ่านการแขวนพอสมควร"}]'::jsonb,
    '[{"question":"งบ 5,000–10,000 บาท เก็บรุ่นไหนดี?","answer":"เนื้อทองแดงสภาพสวยเดิมของรุ่นเจริญพรล่าง รุ่นนั่งพาน หรือรุ่นเสมาปี 2536–2537 ยังหาเช่าได้ในงบนี้"}]'::jsonb,
    'published',
    '2026-12-22T00:00:00+07:00'
  ),
  (
    'how-to-buy-amulet-online-safely',
    '7 เช็กลิสต์เช่าพระออนไลน์ไม่ให้โดนโกง (ฉบับ SiamXO)',
    'วิธีคัดกรองมิจฉาชีพ สังเกตราคาถูกผิดปกติ การขอดูรูปหลายมุม และเหตุผลที่ไม่ควรโอนเงินให้บัญชีที่ไม่ตรงชื่อผู้ขาย',
    'luang-pu-thuat',
    3,
    '[{"heading":"1. ระวังราคาถูกกว่าราคากลางเกิน 60–70%","body":"บน SiamXO ระบบ AI จะแจ้งเตือนอัตโนมัติเมื่อพบประกาศราคาต่ำกว่าราคากลางผิดปกติจากบัญชีที่ยังไม่ยืนยันตัวตน (KYC) เพราะมักเป็นกลุ่มเอารูปคนอื่นมาหลอกให้รีบโอน"},{"heading":"2. ชื่อบัญชีโอนต้องตรงกับชื่อผู้ยืนยันตัวตน","body":"หลีกเลี่ยงการโอนเงินเข้าบัญชีบุคคลที่สามทุกกรณี และควรถ่ายวิดีโอตอนแกะกล่องแบบต่อเนื่องทุกครั้งที่รับพัสดุ"}]'::jsonb,
    '[]'::jsonb,
    'published',
    '2026-12-24T00:00:00+07:00'
  )
on conflict (slug) do nothing;

-- 2. Ad Inquiries (from /advertise)
create table if not exists public.ad_inquiries (
  id uuid primary key default gen_random_uuid(),
  sponsor_name text not null,
  contact_name text not null,
  phone text,
  line_id text,
  email text,
  placement text not null,
  duration_days integer not null default 30,
  budget_thb numeric(12, 2) not null default 0,
  details text not null default '',
  asset_url text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'paid', 'rejected')),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_ad_inquiries_status_created on public.ad_inquiries(status, created_at desc);

alter table public.ad_inquiries enable row level security;
revoke all on public.ad_inquiries from anon, authenticated;
grant select, insert, update, delete on public.ad_inquiries to service_role;

-- 3. Direct Sponsor Banners (managed in /admin/ads, served dynamically in AdSlot)
create table if not exists public.sponsor_banners (
  id uuid primary key default gen_random_uuid(),
  placement text not null,
  sponsor_name text not null,
  headline text not null,
  subline text,
  cta_label text,
  href text not null,
  image_url_desktop text,
  image_url_mobile text,
  badge_text text,
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  impressions integer not null default 0,
  clicks integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_sponsor_banners_placement_active on public.sponsor_banners(placement, is_active);

alter table public.sponsor_banners enable row level security;
revoke all on public.sponsor_banners from anon, authenticated;
grant select, insert, update, delete on public.sponsor_banners to service_role;

-- Atomic banner metric helpers
create or replace function public.increment_banner_metric(
  p_banner_id uuid,
  p_metric text
)
returns void
language plpgsql
security definer
as $$
begin
  if p_metric = 'click' then
    update public.sponsor_banners set clicks = coalesce(clicks, 0) + 1 where id = p_banner_id;
  else
    update public.sponsor_banners set impressions = coalesce(impressions, 0) + 1 where id = p_banner_id;
  end if;
end;
$$;

revoke all on function public.increment_banner_metric(uuid, text) from public, anon, authenticated;
grant execute on function public.increment_banner_metric(uuid, text) to service_role;

-- 4. Central Site Settings (managed in /admin/settings)
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;
revoke all on public.site_settings from anon, authenticated;
grant select, insert, update, delete on public.site_settings to service_role;

insert into public.site_settings (key, value)
values
  ('adsense_slots', '{"home_mid":true,"catalog_bottom":true,"item_bottom":true,"knowledge_bottom":true,"scan_wait":true,"sell_wait":true}'::jsonb),
  ('announcement_bar', '{"enabled":false,"text":"","href":"","tone":"info"}'::jsonb),
  ('launch_promo', '{"enabled":true,"freeListingCap":15,"endsLabelTh":"30 มิ.ย. 2570"}'::jsonb),
  ('extra_monks', '[]'::jsonb)
on conflict (key) do nothing;

-- 5. Featured / Bump Add-on Orders (PromptPay QR + optional SlipOK/EasySlip auto-verify)
create table if not exists public.boost_orders (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  pack_key text not null check (pack_key in ('bump', 'featured_7d', 'featured_14d', 'featured_30d')),
  amount_thb numeric(12, 2) not null,
  slip_path text,
  trans_ref text,
  auto_verified boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_note text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_boost_orders_status_created on public.boost_orders(status, created_at desc);
create index if not exists idx_boost_orders_profile on public.boost_orders(profile_id, created_at desc);
create unique index if not exists idx_boost_orders_trans_ref_unique
  on public.boost_orders (trans_ref)
  where trans_ref is not null;

alter table public.boost_orders enable row level security;
revoke all on public.boost_orders from anon, authenticated;
grant select, insert, update on public.boost_orders to service_role;

-- 6. Auto-verify slip metadata on subscription_payments
alter table public.subscription_payments
  add column if not exists trans_ref text,
  add column if not exists auto_verified boolean not null default false;

create unique index if not exists idx_subscription_payments_trans_ref_unique
  on public.subscription_payments (trans_ref)
  where trans_ref is not null;
