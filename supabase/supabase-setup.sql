-- MithaiMart database setup. Run once in a new Supabase project: SQL Editor > New query > paste > Run.
-- It all succeeds or nothing is saved.
begin;

-- 1. TABLES ---------------------------------------------------------------

-- One row per account. Connects to the Supabase login.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

create table public.products (
  id bigint generated always as identity primary key,
  slug text not null unique,
  name text not null,
  type text not null check (type in ('sweet', 'namkeen')),
  region text not null check (region in ('North', 'West', 'East', 'South')),
  place text not null default '',
  shelf_life_days int not null check (shelf_life_days > 0),
  price_per_kg numeric(10,2) not null check (price_per_kg > 0),
  stock_grams int not null default 0 check (stock_grams >= 0),
  image text not null,
  created_at timestamptz not null default now()
);

create table public.boxes (
  id bigint generated always as identity primary key,
  slug text not null unique,
  name text not null,
  festival text not null,
  price numeric(10,2) not null check (price > 0),
  image text not null
);

-- The fixed mix: which products, and how many grams, are in a box.
create table public.box_items (
  box_id bigint not null references public.boxes (id) on delete cascade,
  product_id bigint not null references public.products (id) on delete restrict,
  grams int not null check (grams > 0),
  primary key (box_id, product_id)
);

-- A cart row is either a product with a weight, or a festival box.
create table public.cart_items (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  product_id bigint references public.products (id) on delete cascade,
  box_id bigint references public.boxes (id) on delete cascade,
  grams int check (grams in (250, 500, 1000)),
  quantity int not null default 1 check (quantity between 1 and 50),
  check ((product_id is not null and grams is not null and box_id is null)
      or (box_id is not null and product_id is null and grams is null)),
  unique nulls not distinct (user_id, product_id, box_id, grams)
);

create table public.orders (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  full_name text not null,
  phone text not null,
  address text not null,
  city text not null,
  pincode text not null check (pincode ~ '^[1-9][0-9]{5}$'),
  total_grams int not null,
  subtotal numeric(10,2) not null,
  discount numeric(10,2) not null default 0,
  gift_wrap boolean not null default false,
  gift_wrap_fee numeric(10,2) not null default 0,
  gift_message text check (char_length(gift_message) <= 150),
  total numeric(10,2) not null,
  status text not null default 'placed' check (status in ('placed', 'packed', 'delivered')),
  order_date date not null,
  created_at timestamptz not null default now()
);

-- Name and price are copied here, so old orders stay correct when a product changes.
create table public.order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders (id) on delete cascade,
  product_id bigint references public.products (id) on delete set null,
  box_id bigint references public.boxes (id) on delete set null,
  name text not null,
  grams int not null,
  quantity int not null,
  unit_price numeric(10,2) not null,
  line_total numeric(10,2) not null,
  best_before date not null
);

create table public.reviews (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.products (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text not null check (char_length(comment) between 1 and 1000),
  created_at timestamptz not null default now(),
  unique (product_id, user_id)
);

create table public.review_summaries (
  product_id bigint primary key references public.products (id) on delete cascade,
  summary text not null,
  tags text[] not null default '{}',
  review_count int not null,
  updated_at timestamptz not null default now()
);

create index on public.orders (user_id);
create index on public.order_items (order_id);

-- 2. FUNCTIONS ------------------------------------------------------------

-- Gives every new account a profile. The role is always 'user'.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'name', ''), 100));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- True when the logged-in person is an admin.
create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Turns the logged-in user's cart into an order. If any step fails, nothing is saved.
create function public.place_order(
  p_full_name text, p_phone text, p_address text, p_city text, p_pincode text,
  p_gift_wrap boolean default false, p_gift_message text default null
) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_order bigint;
  v_grams int;
  v_subtotal numeric(10,2);
  v_discount numeric(10,2);
  v_fee numeric(10,2) := case when p_gift_wrap then 49 else 0 end;
  v_short text;
begin
  if v_user is null then raise exception 'Please log in to place an order.'; end if;

  if coalesce(trim(p_full_name), '') = '' or coalesce(trim(p_phone), '') = ''
     or coalesce(trim(p_address), '') = '' or coalesce(trim(p_city), '') = '' then
    raise exception 'Please fill in your name, phone, address and city.';
  end if;
  if p_pincode is null or p_pincode !~ '^[1-9][0-9]{5}$' then
    raise exception 'Please enter a 6-digit pincode.';
  end if;

  -- Lock this cart, so a double click cannot order it twice.
  perform 1 from public.cart_items where user_id = v_user order by id for update;
  if not found then raise exception 'Your cart is empty.'; end if;

  -- Lock the products in the cart, so two people cannot buy the same last sweets.
  perform 1 from public.products where id in (
    select product_id from public.cart_items where user_id = v_user and product_id is not null
    union
    select bi.product_id from public.cart_items c join public.box_items bi on bi.box_id = c.box_id where c.user_id = v_user
  ) order by id for update;

  -- Is there enough of everything? Sweets inside boxes count too.
  select string_agg(p.name, ', ' order by p.name) into v_short
  from (
    select product_id, sum(grams) as grams from (
      select product_id, grams * quantity as grams from public.cart_items where user_id = v_user and product_id is not null
      union all
      select bi.product_id, bi.grams * c.quantity from public.cart_items c join public.box_items bi on bi.box_id = c.box_id where c.user_id = v_user
    ) x group by product_id
  ) need join public.products p on p.id = need.product_id
  where p.stock_grams < need.grams;
  if v_short is not null then raise exception 'Not enough stock for: %', v_short; end if;

  insert into public.orders (user_id, full_name, phone, address, city, pincode, total_grams, subtotal, gift_wrap, gift_wrap_fee, gift_message, total, order_date)
  values (v_user, trim(p_full_name), trim(p_phone), trim(p_address), trim(p_city), p_pincode, 0, 0, coalesce(p_gift_wrap, false), v_fee,
          case when p_gift_wrap then nullif(trim(p_gift_message), '') end, 0, v_today)
  returning id into v_order;

  -- Products: price per kg x grams / 1000.
  insert into public.order_items (order_id, product_id, name, grams, quantity, unit_price, line_total, best_before)
  select v_order, p.id, p.name, c.grams, c.quantity,
         round(p.price_per_kg * c.grams / 1000, 2), round(p.price_per_kg * c.grams / 1000, 2) * c.quantity,
         v_today + p.shelf_life_days
  from public.cart_items c join public.products p on p.id = c.product_id where c.user_id = v_user;

  -- Boxes: fixed price, and the best-before date of the sweet that keeps the shortest.
  insert into public.order_items (order_id, box_id, name, grams, quantity, unit_price, line_total, best_before)
  select v_order, b.id, b.name, sum(bi.grams), c.quantity, b.price, b.price * c.quantity, v_today + min(p.shelf_life_days)
  from public.cart_items c
  join public.boxes b on b.id = c.box_id
  join public.box_items bi on bi.box_id = b.id
  join public.products p on p.id = bi.product_id
  where c.user_id = v_user
  group by b.id, c.id;

  select sum(grams * quantity), sum(line_total) into v_grams, v_subtotal from public.order_items where order_id = v_order;
  if v_grams is null then raise exception 'Your cart is empty.'; end if;

  -- Above 5 kg gets 10% off. Exactly 5 kg does not.
  v_discount := case when v_grams > 5000 then round(v_subtotal * 0.10, 2) else 0 end;

  update public.orders set total_grams = v_grams, subtotal = v_subtotal, discount = v_discount,
         total = v_subtotal - v_discount + v_fee where id = v_order;

  update public.products p set stock_grams = p.stock_grams - need.grams
  from (
    select product_id, sum(grams) as grams from (
      select product_id, grams * quantity as grams from public.cart_items where user_id = v_user and product_id is not null
      union all
      select bi.product_id, bi.grams * c.quantity from public.cart_items c join public.box_items bi on bi.box_id = c.box_id where c.user_id = v_user
    ) x group by product_id
  ) need where p.id = need.product_id;

  delete from public.cart_items where user_id = v_user;
  return v_order;
end $$;

revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.is_admin() from public, anon;
revoke all on function public.place_order(text, text, text, text, text, boolean, text) from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;
grant execute on function public.place_order(text, text, text, text, text, boolean, text) to authenticated;

-- 3. WHO CAN DO WHAT ------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.boxes enable row level security;
alter table public.box_items enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.reviews enable row level security;
alter table public.review_summaries enable row level security;

revoke all on public.profiles, public.products, public.boxes, public.box_items, public.cart_items,
  public.orders, public.order_items, public.reviews, public.review_summaries from anon, authenticated;
grant all on public.profiles, public.products, public.boxes, public.box_items, public.cart_items,
  public.orders, public.order_items, public.reviews, public.review_summaries to service_role;

-- Everyone, logged in or not, can look at the store.
grant select on public.products, public.boxes, public.box_items, public.reviews, public.review_summaries to anon, authenticated;
create policy "anyone can read" on public.products for select using (true);
create policy "anyone can read" on public.boxes for select using (true);
create policy "anyone can read" on public.box_items for select using (true);
create policy "anyone can read" on public.reviews for select using (true);
create policy "anyone can read" on public.review_summaries for select using (true);

-- Only admins can change products and boxes.
grant insert, update, delete on public.products, public.boxes, public.box_items to authenticated;
create policy "admins manage" on public.products for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins manage" on public.boxes for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins manage" on public.box_items for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- People see their own profile and can change only their name, never their role.
grant select on public.profiles to authenticated;
grant update (name) on public.profiles to authenticated;
create policy "read own profile" on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "update own name" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Each person has their own cart.
grant select, insert, update, delete on public.cart_items to authenticated;
create policy "own cart" on public.cart_items for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- People read their own orders. Orders are created only by place_order.
grant select on public.orders, public.order_items to authenticated;
grant update (status) on public.orders to authenticated;
create policy "read own orders" on public.orders for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "admins update status" on public.orders for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "read own order items" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())));

-- Logged-in people write, change and delete their own review.
grant insert, update, delete on public.reviews to authenticated;
create policy "write own review" on public.reviews for insert to authenticated with check (user_id = auth.uid());
create policy "change own review" on public.reviews for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete own review" on public.reviews for delete to authenticated using (user_id = auth.uid());

-- 4. STARTING DATA: 30 products and 4 boxes -------------------------------
-- Sample prices, shelf lives and stock. Change them to what you want.

insert into public.products (slug, name, type, region, place, shelf_life_days, price_per_kg, stock_grams, image)
select slug, name, type, region, place, days, price, 20000, '/products/' || slug || '.svg'
from (values
  ('kaju-katli', 'Kaju katli', 'sweet', 'North', 'Uttar Pradesh', 15, 1080),
  ('motichoor-laddoo', 'Motichoor laddoo', 'sweet', 'North', 'Rajasthan', 10, 560),
  ('jalebi', 'Jalebi', 'sweet', 'North', 'Delhi', 2, 480),
  ('kesar-peda', 'Kesar peda', 'sweet', 'North', 'Mathura', 7, 640),
  ('gulab-jamun', 'Gulab jamun', 'sweet', 'North', 'Delhi', 5, 460),
  ('besan-laddoo', 'Besan laddoo', 'sweet', 'North', 'Uttar Pradesh', 20, 600),
  ('agra-petha', 'Agra petha', 'sweet', 'North', 'Agra', 20, 320),
  ('soan-papdi', 'Soan papdi', 'sweet', 'North', 'Punjab', 60, 440),
  ('ghevar', 'Ghevar', 'sweet', 'North', 'Rajasthan', 4, 720),
  ('mysore-pak', 'Mysore pak', 'sweet', 'South', 'Karnataka', 12, 720),
  ('dharwad-peda', 'Dharwad peda', 'sweet', 'South', 'Karnataka', 10, 680),
  ('coconut-barfi', 'Coconut barfi', 'sweet', 'South', 'Kerala', 7, 520),
  ('rosogolla', 'Rosogolla', 'sweet', 'East', 'Bengal', 5, 420),
  ('rose-sandesh', 'Rose sandesh', 'sweet', 'East', 'Bengal', 3, 760),
  ('chhena-poda', 'Chhena poda', 'sweet', 'East', 'Odisha', 4, 640),
  ('khaja', 'Khaja', 'sweet', 'East', 'Bihar', 20, 400),
  ('mohanthal', 'Mohanthal', 'sweet', 'West', 'Gujarat', 15, 680),
  ('puran-poli', 'Puran poli', 'sweet', 'West', 'Maharashtra', 3, 480),
  ('aloo-bhujia', 'Aloo bhujia', 'namkeen', 'North', 'Bikaner', 90, 440),
  ('moong-dal', 'Moong dal namkeen', 'namkeen', 'North', 'Rajasthan', 90, 420),
  ('mathri', 'Mathri', 'namkeen', 'North', 'Rajasthan', 45, 380),
  ('chakli', 'Chakli', 'namkeen', 'West', 'Maharashtra', 45, 480),
  ('methi-khakhra', 'Methi khakhra', 'namkeen', 'West', 'Gujarat', 90, 400),
  ('poha-chivda', 'Poha chivda', 'namkeen', 'West', 'Maharashtra', 60, 360),
  ('bhakarwadi', 'Bhakarwadi', 'namkeen', 'West', 'Pune', 45, 460),
  ('banana-chips', 'Banana chips', 'namkeen', 'South', 'Kerala', 60, 460),
  ('ribbon-pakoda', 'Ribbon pakoda', 'namkeen', 'South', 'Tamil Nadu', 30, 440),
  ('murukku', 'Butter murukku', 'namkeen', 'South', 'Tamil Nadu', 45, 480),
  ('jhal-muri-mix', 'Jhal muri mix', 'namkeen', 'East', 'Bengal', 30, 320),
  ('nimki', 'Nimki', 'namkeen', 'East', 'Bihar', 45, 360)
) as v (slug, name, type, region, place, days, price);

insert into public.boxes (slug, name, festival, price, image) values
  ('diwali', 'Diwali box', 'Diwali', 700, '/boxes/diwali.svg'),
  ('raksha-bandhan', 'Raksha Bandhan box', 'Raksha Bandhan', 815, '/boxes/raksha-bandhan.svg'),
  ('holi', 'Holi box', 'Holi', 470, '/boxes/holi.svg'),
  ('ganesh-chaturthi', 'Ganesh Chaturthi box', 'Ganesh Chaturthi', 555, '/boxes/ganesh-chaturthi.svg');

insert into public.box_items (box_id, product_id, grams)
select b.id, p.id, v.grams from (values
  ('diwali', 'kaju-katli', 250), ('diwali', 'motichoor-laddoo', 250), ('diwali', 'mysore-pak', 250), ('diwali', 'aloo-bhujia', 250),
  ('raksha-bandhan', 'kaju-katli', 500), ('raksha-bandhan', 'kesar-peda', 250), ('raksha-bandhan', 'gulab-jamun', 250),
  ('holi', 'motichoor-laddoo', 250), ('holi', 'methi-khakhra', 250), ('holi', 'chakli', 250), ('holi', 'aloo-bhujia', 250),
  ('ganesh-chaturthi', 'motichoor-laddoo', 500), ('ganesh-chaturthi', 'kesar-peda', 250), ('ganesh-chaturthi', 'banana-chips', 250)
) as v (box, product, grams)
join public.boxes b on b.slug = v.box join public.products p on p.slug = v.product;

commit;

-- Should show 30 products and 4 boxes.
select (select count(*) from public.products) as products, (select count(*) from public.boxes) as boxes;
