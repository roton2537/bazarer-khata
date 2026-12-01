-- Admins may rename products in another member's purchase, but must not alter its price or date.
-- Keep the restriction in the database RPC, not only in the browser form.
create or replace function public.update_purchase(
  p_id uuid,
  p_date date,
  p_buyer uuid,
  p_desc text,
  p_amount bigint,
  p_items jsonb default '[]'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  pr public.purchases%rowtype;
  actor uuid;
  pid uuid;
begin
  select * into pr
  from public.purchases
  where id = p_id and deleted_at is null
  for update;

  if not found then
    raise exception 'বাজারটি পাওয়া যায়নি।';
  end if;

  actor := private.my_member(pr.group_id);
  if actor is null then
    raise exception 'আপনি এই গ্রুপের সক্রিয় সদস্য নন।';
  end if;

  if pr.buyer_id is distinct from actor and not private.is_admin(pr.group_id) then
    raise exception 'শুধু নিজের বাজার অথবা অ্যাডমিন হিসেবে অন্যের বাজার সংশোধন করা যাবে।';
  end if;

  if p_buyer is distinct from pr.buyer_id then
    raise exception 'বাজারের মূল ক্রেতা পরিবর্তন করা যাবে না।';
  end if;

  if p_date is null or private.month_start(p_date) <> pr.month then
    raise exception 'তারিখ একই হিসাবের মাসে হতে হবে।';
  end if;

  -- When an admin edits another member's purchase, only product names may change.
  if actor is distinct from pr.buyer_id then
    if p_date is distinct from pr.bazar_date then
      raise exception 'অন্য সদস্যের বাজারের তারিখ অ্যাডমিন পরিবর্তন করতে পারবেন না।';
    end if;
    if p_amount is distinct from pr.amount then
      raise exception 'অন্য সদস্যের বাজারের দাম অ্যাডমিন পরিবর্তন করতে পারবেন না।';
    end if;

    -- Preserve every existing item price and item count, even if the client
    -- attempts to alter item amounts while keeping the overall total equal.
    if exists (select 1 from public.purchase_items i where i.purchase_id = pr.id) then
      if jsonb_typeof(coalesce(p_items, '[]'::jsonb)) <> 'array'
         or jsonb_array_length(coalesce(p_items, '[]'::jsonb)) <>
           (select count(*) from public.purchase_items i where i.purchase_id = pr.id)
         or exists (
           select 1
           from (
             select i.amount, row_number() over (order by i.id) as rn
             from public.purchase_items i where i.purchase_id = pr.id
           ) old_items
           full join (
             select (x.value->>'amount')::bigint as amount, x.ordinality as rn
             from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) with ordinality x(value, ordinality)
           ) new_items using (rn)
           where old_items.amount is distinct from new_items.amount
         ) then
        raise exception 'অন্য সদস্যের পণ্যের দাম অ্যাডমিন পরিবর্তন করতে পারবেন না।';
      end if;
    elsif coalesce(p_items, '[]'::jsonb) <> '[]'::jsonb then
      raise exception 'অন্য সদস্যের বাজারে নতুন পণ্য বা দাম যোগ করা যাবে না।';
    end if;
  end if;

  pid := private.upsert_purchase(
    pr.group_id, p_id, null, p_date, pr.buyer_id, p_desc, p_amount, p_items, actor
  );

  select * into pr from public.purchases where id = pid;

  perform private.log(
    pr.group_id,
    actor,
    'purchase_edited',
    case
      when actor = pr.buyer_id then
        private.mname(actor) || ' নিজের বাজার সংশোধন করেছেন: '
      else
        private.mname(actor) || ' অ্যাডমিন হিসেবে ' || private.mname(pr.buyer_id) || ' এর বাজারের পণ্যের নাম সংশোধন করেছেন: '
    end || pr.description || ', ' || private.money(pr.group_id, pr.amount) || '।'
  );

  return pid;
end
$function$;

revoke all on function public.update_purchase(uuid, date, uuid, text, bigint, jsonb) from public, anon;
grant execute on function public.update_purchase(uuid, date, uuid, text, bigint, jsonb) to authenticated;
