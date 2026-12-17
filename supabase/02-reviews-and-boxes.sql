-- Second database step: reviewer names, and saving a festival box in one go.
-- Run after supabase-setup.sql.
begin;

-- Reviews show the reviewer's first name. The database fills it in, so nobody can post as someone else.
alter table public.reviews add column author_name text not null default '';

create function public.set_review_author() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select coalesce(nullif(split_part(trim(name), ' ', 1), ''), 'Customer') into new.author_name
  from public.profiles where id = new.user_id;
  return new;
end $$;

create trigger set_review_author before insert or update on public.reviews
for each row execute function public.set_review_author();

revoke all on function public.set_review_author() from public, anon, authenticated;

-- Saves a box and its mix together. If any part fails, nothing changes.
-- It runs as the person calling it, so the admin-only rules still apply.
create function public.save_box(
  p_id bigint, p_slug text, p_name text, p_festival text, p_price numeric, p_image text, p_items jsonb
) returns bigint
language plpgsql security invoker set search_path = '' as $$
declare v_id bigint := p_id;
begin
  if not public.is_admin() then raise exception 'Only an admin can change boxes.'; end if;
  if jsonb_array_length(p_items) = 0 then raise exception 'Add at least one sweet to the box.'; end if;

  if v_id is null then
    insert into public.boxes (slug, name, festival, price, image)
    values (p_slug, p_name, p_festival, p_price, p_image) returning id into v_id;
  else
    update public.boxes set name = p_name, festival = p_festival, price = p_price, image = p_image where id = v_id;
    if not found then raise exception 'That box does not exist.'; end if;
    delete from public.box_items where box_id = v_id;
  end if;

  insert into public.box_items (box_id, product_id, grams)
  select v_id, (item ->> 'product_id')::bigint, (item ->> 'grams')::int from jsonb_array_elements(p_items) as item;
  return v_id;
end $$;

revoke all on function public.save_box(bigint, text, text, text, numeric, text, jsonb) from public, anon;
grant execute on function public.save_box(bigint, text, text, text, numeric, text, jsonb) to authenticated;

commit;
