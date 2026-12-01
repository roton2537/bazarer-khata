-- Quantity and unit are stored with each individual purchased product.
alter table public.purchase_items
  add column quantity numeric(14,3),
  add column unit text,
  add constraint purchase_items_quantity_positive check (quantity is null or quantity > 0),
  add constraint purchase_items_unit_nonempty check (unit is null or char_length(btrim(unit)) between 1 and 24);

create or replace function public.add_products(p_group uuid,p_date date,p_rows jsonb) returns uuid[]
language plpgsql security definer set search_path='' as $$
declare row jsonb; ids uuid[] := '{}'; pid uuid; buyer uuid := private.my_member(p_group);
begin
  if buyer is null then raise exception 'সক্রিয় সদস্য প্রয়োজন।'; end if;
  if jsonb_typeof(p_rows) is distinct from 'array' then raise exception 'পণ্যের তালিকা ঠিক নয়।'; end if;
  if jsonb_array_length(p_rows) not between 1 and 100 then raise exception '১–১০০টি পণ্য লিখুন।'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_group::text,0));
  for row in select value from jsonb_array_elements(p_rows) loop
    if nullif(btrim(row->>'name'),'') is null
      or coalesce((row->>'amount')::bigint,0) <= 0
      or ((row->>'quantity') is null and (row->>'unit') is not null)
      or ((row->>'unit') is null and (row->>'quantity') is not null)
      or ((row->>'quantity') is not null and coalesce((row->>'quantity')::numeric,0) <= 0)
      or ((row->>'unit') is not null and nullif(btrim(row->>'unit'),'') is null)
    then raise exception 'পণ্যের তথ্য ঠিকমতো দিন।'; end if;

    pid := public.add_purchase(
      p_group,(row->>'token')::uuid,p_date,buyer,row->>'name',
      (row->>'amount')::bigint,
      jsonb_build_array(jsonb_build_object('name',row->>'name','amount',row->>'amount'))
    );
    update public.purchase_items
      set quantity=(row->>'quantity')::numeric, unit=btrim(row->>'unit')
      where purchase_id=pid;
    ids := array_append(ids,pid);
  end loop;
  return ids;
end $$;
revoke all on function public.add_products(uuid,date,jsonb) from public,anon;
grant execute on function public.add_products(uuid,date,jsonb) to authenticated;

-- After the existing update_purchase RPC validates and recreates item rows,
-- attach the mandatory quantity/unit values to those rows.
create or replace function public.update_purchase_item_details(p_id uuid,p_rows jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare pr public.purchases; me uuid; row jsonb;
begin
  select * into pr from public.purchases where id=p_id and deleted_at is null;
  if not found then raise exception 'বাজারটি পাওয়া যায়নি।'; end if;
  me := private.my_member(pr.group_id);
  if me is null then raise exception 'আপনি এই গ্রুপের সক্রিয় সদস্য নন।'; end if;
  if pr.created_by <> me and not private.is_admin(pr.group_id) then
    raise exception 'শুধু নিজের লেখা বাজার সংশোধন করা যাবে।';
  end if;
  if private.is_final(pr.group_id,pr.month) then raise exception 'এই মাসের হিসাব চূড়ান্ত হয়ে গেছে।'; end if;
  if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) not between 1 and 100 then
    raise exception 'পণ্যের তালিকা ঠিক নয়।';
  end if;
  for row in select value from jsonb_array_elements(p_rows) loop
    if nullif(btrim(row->>'name'),'') is null
      or coalesce((row->>'amount')::bigint,0) <= 0
      or coalesce((row->>'quantity')::numeric,0) <= 0
      or nullif(btrim(row->>'unit'),'') is null
    then raise exception 'প্রতিটি পণ্যের নাম, পরিমাণ, একক ও মোট দাম দিন।'; end if;
  end loop;
  delete from public.purchase_items where purchase_id=p_id;
  for row in select value from jsonb_array_elements(p_rows) loop
    insert into public.purchase_items(purchase_id,group_id,name,amount,quantity,unit)
    values (p_id,pr.group_id,btrim(row->>'name'),(row->>'amount')::bigint,(row->>'quantity')::numeric,btrim(row->>'unit'));
  end loop;
end $$;
revoke all on function public.update_purchase_item_details(uuid,jsonb) from public,anon;
grant execute on function public.update_purchase_item_details(uuid,jsonb) to authenticated;
