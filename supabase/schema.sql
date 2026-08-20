-- ============================================================
-- Packaging Business ERP — Database Schema
-- Target: Supabase (PostgreSQL)
-- Paste this whole file into Supabase → SQL Editor → Run
-- ============================================================

-- ---------- EXTENSIONS ----------
create extension if not exists "uuid-ossp";

-- ---------- ROLES ----------
-- Roles are just a text column checked against this list, kept simple
-- on purpose so you can add a role later without a migration.
-- Admin | csr | accounts | production | management

-- ---------- USERS (profile layer on top of Supabase Auth) ----------
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null check (role in ('admin','csr','accounts','production','management')),
  csr_id uuid, -- null unless role = 'csr'; FK constraint added below once csrs table exists
  created_at timestamptz default now()
);

-- ---------- CSRs ----------
create table csrs (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  active boolean default true,
  created_at timestamptz default now()
);

alter table profiles
  add constraint profiles_csr_fk foreign key (csr_id) references csrs(id);

-- ---------- CUSTOMERS ----------
create table customers (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  created_at timestamptz default now()
);

-- ---------- CONVERSION RATES (historical, so past orders don't reshift) ----------
create table conversion_rates (
  id uuid primary key default uuid_generate_v4(),
  usd_to_pkr numeric(10,4) not null,
  effective_from timestamptz not null default now(),
  created_by uuid references profiles(id)
);
-- The rate used on an order is captured on the order itself (see orders.conversion_rate_used)
-- so historical profit figures never change when you update the rate.

-- ---------- ORDERS ----------
create table orders (
  id uuid primary key default uuid_generate_v4(),
  job_no text not null unique,
  order_date date not null default current_date,
  customer_id uuid not null references customers(id),
  csr_id uuid not null references csrs(id),
  style text,
  add_ons text,

  -- Production
  production_cost_pkr numeric(12,2) default 0,
  producer_name text,

  -- Shipping
  shipping_cost_pkr numeric(12,2) default 0,
  shipping_weight numeric(10,2),
  shipped_via text,

  -- Quantities / customer amount
  order_quantity integer default 0,
  order_amount_usd numeric(12,2) not null default 0,

  -- China
  china_costing_usd numeric(12,2) default 0,

  -- Payment method used by customer for THIS order (drives Stripe fee logic)
  paid_via_stripe boolean default false,

  -- Snapshot of the conversion rate at time of order, so profit history is stable
  conversion_rate_used numeric(10,4),

  created_at timestamptz default now(),
  created_by uuid references profiles(id)
);

create index idx_orders_customer on orders(customer_id);
create index idx_orders_csr on orders(csr_id);
create index idx_orders_date on orders(order_date);

-- ---------- CUSTOMER PAYMENTS (many per order — this is what "Partial Amount" sums) ----------
create table customer_payments (
  id uuid primary key default uuid_generate_v4(),
  order_id uuid not null references orders(id) on delete cascade,
  amount_usd numeric(12,2) not null,
  payment_date date not null default current_date,
  payment_method text check (payment_method in
    ('Online Transfer','Wise','Askari HM','HM Faysal Bank','CPP Faysal Bank','Personal Bank')),
  notes text,
  created_at timestamptz default now()
);
create index idx_cust_payments_order on customer_payments(order_id);

-- ---------- PRODUCTION PAYMENT RECORDS ----------
create table production_payments (
  id uuid primary key default uuid_generate_v4(),
  order_id uuid not null references orders(id) on delete cascade,
  status text not null default 'Unpaid' check (status in ('Paid','Unpaid')),
  payment_date date,
  payment_method text check (payment_method in
    ('Online Transfer','Wise','Askari HM','HM Faysal Bank','CPP Faysal Bank','Personal Bank')),
  created_at timestamptz default now()
);

-- ---------- SHIPPING PAYMENT RECORDS ----------
create table shipping_payments (
  id uuid primary key default uuid_generate_v4(),
  order_id uuid not null references orders(id) on delete cascade,
  status text not null default 'Unpaid' check (status in ('Paid','Unpaid')),
  payment_date date,
  payment_method text check (payment_method in
    ('Online Transfer','Wise','Askari HM','HM Faysal Bank','CPP Faysal Bank','Personal Bank')),
  created_at timestamptz default now()
);

-- ---------- CHINA PAYMENTS (payments made against an order's china_costing_usd) ----------
create table china_payments (
  id uuid primary key default uuid_generate_v4(),
  order_id uuid not null references orders(id) on delete cascade,
  amount_usd numeric(12,2) not null,
  payment_date date not null default current_date,
  notes text,
  created_at timestamptz default now()
);
create index idx_china_payments_order on china_payments(order_id);

-- ---------- EXPENSES ----------
create table expenses (
  id uuid primary key default uuid_generate_v4(),
  expense_date date not null default current_date,
  category text not null, -- Marketing, Keyword Tools, PPC Cost, SEO Services, PPC Mgmt, Other (free text, expandable)
  description text,
  amount_usd numeric(12,2) not null,
  payment_method text,
  notes text,
  created_at timestamptz default now()
);

-- ---------- EMPLOYEES ----------
create table employees (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  date_joined date,
  active boolean default true,
  created_at timestamptz default now()
);

-- ---------- SALARY RECORDS (one per employee per month — supports history) ----------
create table salary_records (
  id uuid primary key default uuid_generate_v4(),
  employee_id uuid not null references employees(id) on delete cascade,
  period_month date not null, -- store as first-of-month, e.g. 2026-08-01
  basic_salary_pkr numeric(12,2) not null default 0,
  leaves_taken numeric(5,2) default 0,
  working_days_in_month integer default 26,
  leave_deduction_pkr numeric(12,2) generated always as
    (round((basic_salary_pkr / nullif(working_days_in_month,0)) * leaves_taken, 2)) stored,
  commission_pkr numeric(12,2) default 0,
  final_salary_pkr numeric(12,2) generated always as
    (basic_salary_pkr
      - round((basic_salary_pkr / nullif(working_days_in_month,0)) * leaves_taken, 2)
      + commission_pkr) stored,
  created_at timestamptz default now(),
  unique(employee_id, period_month)
);

-- ---------- MANUAL MONTHLY SALES OVERRIDE (optional comparison figure) ----------
create table monthly_manual_entries (
  id uuid primary key default uuid_generate_v4(),
  period_month date not null unique,
  manual_sales_usd numeric(12,2),
  notes text
);

-- ---------- THEME / SETTINGS (editable heading colors etc.) ----------
create table app_settings (
  key text primary key,
  value jsonb not null
);
insert into app_settings (key, value) values
  ('theme', '{"headingColor": "#3F7D4C", "headingColorLight": "#E8F5E9"}'),
  ('current_conversion_rate', '{"usd_to_pkr": 280}');

-- ============================================================
-- VIEWS — this is where the calculation rules live (Step 5),
-- in ONE place, so no page ever hardcodes a formula.
-- ============================================================

create or replace view order_financials as
select
  o.id as order_id,
  o.job_no,
  o.customer_id,
  o.csr_id,
  o.order_amount_usd as gross_sale_usd,
  coalesce(sum(cp.amount_usd), 0) as total_customer_payments_usd,
  (o.order_amount_usd - coalesce(sum(cp.amount_usd), 0)) as due_balance_usd,
  case when o.paid_via_stripe
    then round(o.order_amount_usd * 0.03, 2)
    else 0
  end as stripe_fee_usd,
  o.order_amount_usd - (case when o.paid_via_stripe
    then round(o.order_amount_usd * 0.03, 2) else 0 end) as net_sale_usd,
  o.production_cost_pkr,
  o.shipping_cost_pkr,
  o.china_costing_usd,
  coalesce(o.conversion_rate_used, (select (value->>'usd_to_pkr')::numeric from app_settings where key='current_conversion_rate')) as conversion_rate,
  -- Net profit per order (before shared expenses/salaries, which are business-wide, not per-order)
  (
    (o.order_amount_usd - (case when o.paid_via_stripe then round(o.order_amount_usd*0.03,2) else 0 end))
    - (o.production_cost_pkr / nullif(coalesce(o.conversion_rate_used, (select (value->>'usd_to_pkr')::numeric from app_settings where key='current_conversion_rate')),0))
    - (o.shipping_cost_pkr / nullif(coalesce(o.conversion_rate_used, (select (value->>'usd_to_pkr')::numeric from app_settings where key='current_conversion_rate')),0))
    - o.china_costing_usd
  ) as order_contribution_margin_usd
from orders o
left join customer_payments cp on cp.order_id = o.id
group by o.id;

create or replace view china_pending_payments as
select
  o.id as order_id,
  c.name as client_name,
  o.job_no,
  o.china_costing_usd,
  coalesce(sum(chp.amount_usd), 0) as paid_so_far_usd,
  (o.china_costing_usd - coalesce(sum(chp.amount_usd), 0)) as pending_usd
from orders o
join customers c on c.id = o.customer_id
left join china_payments chp on chp.order_id = o.id
where o.china_costing_usd > 0
group by o.id, c.name;

create or replace view csr_performance as
select
  csr.id as csr_id,
  csr.name as csr_name,
  count(o.id) as number_of_orders,
  coalesce(sum(o.order_quantity), 0) as total_order_quantity,
  coalesce(sum(o.order_amount_usd), 0) as gross_sales_usd,
  coalesce(sum(of.net_sale_usd), 0) as net_sales_usd
from csrs csr
left join orders o on o.csr_id = csr.id
left join order_financials of on of.order_id = o.id
group by csr.id, csr.name;

-- Business-wide monthly rollup
create or replace view monthly_performance as
select
  date_trunc('month', o.order_date) as period_month,
  sum(o.order_amount_usd) as gross_sale_usd,
  sum(of.net_sale_usd) as net_sale_usd,
  sum(o.production_cost_pkr) as production_cost_pkr,
  sum(o.shipping_cost_pkr) as shipping_cost_pkr,
  sum(o.china_costing_usd) as china_costing_usd
from orders o
join order_financials of on of.order_id = o.id
group by date_trunc('month', o.order_date);

-- ============================================================
-- ROW LEVEL SECURITY (role-based access)
-- ============================================================
alter table orders enable row level security;
alter table salary_records enable row level security;
alter table employees enable row level security;
alter table expenses enable row level security;

-- Admin & Accounts & Management can see everything
create policy "orders_read_all_roles" on orders for select
  using (true); -- refine per-CSR restriction below

create policy "csr_sees_own_orders" on orders for select
  using (
    exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('admin','accounts','management','production'))
    or exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'csr' and p.csr_id = orders.csr_id)
  );

-- Salaries: only admin and accounts can read
create policy "salaries_admin_accounts_only" on salary_records for select
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('admin','accounts')));

create policy "employees_admin_accounts_only" on employees for select
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('admin','accounts')));

create policy "expenses_admin_accounts_only" on expenses for select
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('admin','accounts','management')));

-- NOTE: write policies (insert/update/delete) follow the same pattern —
-- add them per role once you confirm exact edit permissions per role.
