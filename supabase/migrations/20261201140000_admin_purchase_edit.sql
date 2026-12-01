-- Keep purchase ownership, but let a group admin edit any member's open purchase.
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

  -- Editing must never transfer ownership to the editor or another member.
  if p_buyer is distinct from pr.buyer_id then
    raise exception 'বাজারের মূল ক্রেতা পরিবর্তন করা যাবে না।';
  end if;

  if p_date is null or private.month_start(p_date) <> pr.month then
    raise exception 'তারিখ একই হিসাবের মাসে হতে হবে।';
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
        private.mname(actor) || ' অ্যাডমিন হিসেবে ' || private.mname(pr.buyer_id) || ' এর বাজার সংশোধন করেছেন: '
    end || pr.description || ', ' || private.money(pr.group_id, pr.amount) || '।'
  );

  return pid;
end
$function$;

revoke all on function public.update_purchase(uuid, date, uuid, text, bigint, jsonb) from public, anon;
grant execute on function public.update_purchase(uuid, date, uuid, text, bigint, jsonb) to authenticated;
