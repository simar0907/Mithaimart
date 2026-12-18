-- Third database step: nobody can put more in their cart than we have in stock.
-- Run after 02-reviews-and-boxes.sql.
begin;

-- Runs every time a cart row is added or its quantity goes up.
-- It adds up everything in that person's cart, in all pack sizes and inside boxes, and compares it with the stock.
create function public.check_cart_stock() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_name text;
  v_stock int;
begin
  if tg_op = 'UPDATE' and new.quantity <= old.quantity then return new; end if;

  select p.name, p.stock_grams into v_name, v_stock
  from (
    select x.product_id, sum(x.grams) as grams from (
      select product_id, grams * quantity as grams from public.cart_items where user_id = new.user_id and product_id is not null
      union all
      select bi.product_id, bi.grams * c.quantity from public.cart_items c join public.box_items bi on bi.box_id = c.box_id where c.user_id = new.user_id
    ) x group by x.product_id
  ) need join public.products p on p.id = need.product_id
  where need.grams > p.stock_grams
    and (p.id = new.product_id or p.id in (select product_id from public.box_items where box_id = new.box_id))
  order by p.name limit 1;

  if v_name is not null then
    if v_stock = 0 then raise exception '% is sold out.', v_name; end if;
    raise exception 'We have only % of % left, counting what is already in your cart.',
      case when v_stock >= 1000 then trim_scale(v_stock / 1000.0) || ' kg' else v_stock || ' g' end, v_name;
  end if;
  return new;
end $$;

create trigger check_cart_stock after insert or update on public.cart_items
for each row execute function public.check_cart_stock();

revoke all on function public.check_cart_stock() from public, anon, authenticated;

-- Adds one or more things to the cart. If one of them is not in stock, none are added.
create function public.add_to_cart(p_items jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
declare v_item jsonb;
begin
  if auth.uid() is null then raise exception 'Please log in to use your cart.'; end if;
  for v_item in select * from jsonb_array_elements(p_items) loop
    insert into public.cart_items as c (user_id, product_id, box_id, grams, quantity)
    values (auth.uid(), (v_item ->> 'product_id')::bigint, (v_item ->> 'box_id')::bigint, (v_item ->> 'grams')::int, (v_item ->> 'quantity')::int)
    on conflict (user_id, product_id, box_id, grams) do update set quantity = c.quantity + excluded.quantity;
  end loop;
end $$;

revoke all on function public.add_to_cart(jsonb) from public, anon;
grant execute on function public.add_to_cart(jsonb) to authenticated;

commit;
