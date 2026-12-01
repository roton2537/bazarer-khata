-- Allow group admins to rename a product across every member's purchases in one open month.
-- Amounts, shares, buyers and purchase dates remain unchanged; finalized months stay immutable.
create or replace function public.rename_month_product(
  p_group uuid,
  p_month date,
  p_old_name text,
  p_new_name text
)
returns integer
language plpgsql
security definer
set search_path to ''
as $function$
declare
  m date := private.month_start(p_month);
  actor uuid;
  item_count integer := 0;
  legacy_count integer := 0;
  changed_count integer := 0;
begin
  if not private.is_admin(p_group) then
    raise exception 'শুধু অ্যাডমিন যেকোনো সদস্যের পণ্যের নাম পরিবর্তন করতে পারবেন।';
  end if;

  actor := private.my_member(p_group);
  if actor is null then
    raise exception 'সক্রিয় অ্যাডমিন সদস্য প্রয়োজন।';
  end if;

  if p_old_name is null or length(btrim(p_old_name)) = 0
     or p_new_name is null or length(btrim(p_new_name)) = 0 then
    raise exception 'পুরোনো ও নতুন পণ্যের নাম দিতে হবে।';
  end if;
  if length(btrim(p_new_name)) > 100 or length(btrim(p_old_name)) > 100 then
    raise exception 'পণ্যের নাম সর্বোচ্চ ১০০ অক্ষরের হতে পারবে।';
  end if;
  if btrim(p_old_name) = btrim(p_new_name) then
    raise exception 'নতুন নামটি আগের নামের থেকে আলাদা হতে হবে।';
  end if;
  if private.is_final(p_group, m) then
    raise exception 'চূড়ান্ত মাসের পণ্যের নাম পরিবর্তন করা যাবে না।';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_group::text, 0));

  -- Keep the purchase-list heading in sync for older itemized purchases.
  update public.purchases p
     set description = (
       select pg_catalog.string_agg(
         case when pg_catalog.lower(pg_catalog.btrim(part)) = pg_catalog.lower(pg_catalog.btrim(p_old_name))
              then btrim(p_new_name) else part end,
         ', ' order by ord
       )
       from pg_catalog.unnest(pg_catalog.string_to_array(p.description, ', ')) with ordinality as parts(part, ord)
     ),
     updated_at = pg_catalog.now()
   where p.group_id = p_group and p.month = m and p.deleted_at is null
     and exists (
       select 1 from public.purchase_items i
       where i.purchase_id = p.id and i.group_id = p_group
         and pg_catalog.lower(pg_catalog.btrim(i.name)) = pg_catalog.lower(pg_catalog.btrim(p_old_name))
     );

  update public.purchase_items i
     set name = btrim(p_new_name)
   where i.group_id = p_group
     and pg_catalog.lower(pg_catalog.btrim(i.name)) = pg_catalog.lower(pg_catalog.btrim(p_old_name))
     and exists (
       select 1 from public.purchases p
       where p.id = i.purchase_id and p.group_id = p_group
         and p.month = m and p.deleted_at is null
     );
  get diagnostics item_count = row_count;

  -- Current product-entry flow stores one product in purchases.description.
  update public.purchases p
     set description = btrim(p_new_name), updated_at = pg_catalog.now()
   where p.group_id = p_group and p.month = m and p.deleted_at is null
     and pg_catalog.lower(pg_catalog.btrim(p.description)) = pg_catalog.lower(pg_catalog.btrim(p_old_name))
     and not exists (select 1 from public.purchase_items i where i.purchase_id = p.id);
  get diagnostics legacy_count = row_count;

  changed_count := item_count + legacy_count;
  if changed_count = 0 then
    raise exception 'এই মাসে “%” নামে কোনো পণ্য পাওয়া যায়নি।', btrim(p_old_name);
  end if;

  perform private.log(
    p_group,
    actor,
    'product_renamed',
    'অ্যাডমিন “' || btrim(p_old_name) || '” পণ্যের নাম “' || btrim(p_new_name) ||
      '” করেছেন (' || changed_count::text || 'টি আইটেম)।'
  );

  return changed_count;
end
$function$;

revoke all on function public.rename_month_product(uuid, date, text, text) from public, anon;
grant execute on function public.rename_month_product(uuid, date, text, text) to authenticated;
