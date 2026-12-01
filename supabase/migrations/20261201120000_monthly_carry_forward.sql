-- Carry finalized monthly balances into the next month's opening balance.
-- Historical finalized reports remain immutable; older snapshots are read as legacy closing balances.
create or replace function private.compute_report(g uuid, m date)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'private'
as $function$
declare
  ms date := private.month_start(m);
  me date := (private.month_start(m) + interval '1 month')::date;
  prev date := (private.month_start(m) - interval '1 month')::date;
  rows jsonb;
  pur jsonb;
  pay jsonb;
  total bigint;
  previous_has_activity boolean;
  previous_finalized boolean;
  unfinalized_month date;
  carry_source_month date;
  d_ids uuid[] := '{}'; d_amt bigint[] := '{}';
  c_ids uuid[] := '{}'; c_amt bigint[] := '{}';
  r record; i int := 1; j int := 1; x bigint;
  sett jsonb := '[]'::jsonb;
begin
  select max(a.month) into unfinalized_month
  from (
    select p.month from public.purchases p where p.group_id = g and p.month < ms and p.deleted_at is null
    union select y.month from public.payments y where y.group_id = g and y.month < ms
    union select c.month from public.corrections c where c.group_id = g and c.month < ms
  ) a
  where not exists (
    select 1 from public.months z where z.group_id = g and z.month = a.month
  );
  previous_has_activity := unfinalized_month is not null;

  select max(z.month) into carry_source_month
  from public.months z where z.group_id = g and z.month < ms;
  previous_finalized := not previous_has_activity and carry_source_month is not null;

  select coalesce(jsonb_agg(to_jsonb(t) order by t.seq), '[]'::jsonb)
    into rows
  from (
    select
      mm.id, mm.display_name as name, mm.role, mm.seq,
      (mm.left_on is not null and mm.left_on <= me) as "left",
      a.purchased, a.share, a.sent, a.received, a.opening_balance,
      (a.purchased - a.share + a.sent - a.received) as month_balance,
      (a.opening_balance + a.purchased - a.share + a.sent - a.received) as balance
    from public.members mm
    cross join lateral (
      select
        coalesce((select sum(p.amount) from public.purchases p
          where p.group_id = g and p.month = ms and p.deleted_at is null and p.buyer_id = mm.id), 0)::bigint as purchased,
        coalesce((select sum(s.share) from public.purchase_shares s
          join public.purchases p on p.id = s.purchase_id
          where p.group_id = g and p.month = ms and p.deleted_at is null and s.member_id = mm.id), 0)::bigint as share,
        coalesce((select sum(y.amount) from public.payments y
          where y.group_id = g and y.month = ms and y.status = 'confirmed' and y.from_id = mm.id), 0)::bigint as sent,
        coalesce((select sum(y.amount) from public.payments y
          where y.group_id = g and y.month = ms and y.status = 'confirmed' and y.to_id = mm.id), 0)::bigint as received,
        coalesce((
          select coalesce(
            (select (b->>'balance')::bigint
             from jsonb_array_elements(coalesce(z.report->'closing_balances', '[]'::jsonb)) b
             where b->>'id' = mm.id::text
             limit 1),
            (select (b->>'balance')::bigint
             from jsonb_array_elements(coalesce(z.report->'members', '[]'::jsonb)) b
             where b->>'id' = mm.id::text
             limit 1),
            0
          )
          from public.months z where z.group_id = g and z.month < ms and not previous_has_activity
          order by z.month desc limit 1
        ), 0)::bigint as opening_balance
    ) a
    where mm.group_id = g and (
      (mm.joined_on < me and (mm.left_on is null or mm.left_on > ms))
      or a.purchased > 0 or a.share > 0 or a.sent > 0 or a.received > 0
      or a.opening_balance <> 0
    )
  ) t;

  select coalesce(sum((e->>'purchased')::bigint), 0)
    into total from jsonb_array_elements(rows) e;

  -- Settlement is calculated from the combined opening + current-month balance.
  for r in
    select (e->>'id')::uuid as id, (e->>'balance')::bigint as bal
    from jsonb_array_elements(rows) e
    where (e->>'balance')::bigint < 0
    order by (e->>'balance')::bigint asc, (e->>'seq')::bigint asc
  loop
    d_ids := d_ids || r.id; d_amt := d_amt || (-r.bal);
  end loop;

  for r in
    select (e->>'id')::uuid as id, (e->>'balance')::bigint as bal
    from jsonb_array_elements(rows) e
    where (e->>'balance')::bigint > 0
    order by (e->>'balance')::bigint desc, (e->>'seq')::bigint asc
  loop
    c_ids := c_ids || r.id; c_amt := c_amt || r.bal;
  end loop;

  while i <= coalesce(array_length(d_ids, 1), 0)
    and j <= coalesce(array_length(c_ids, 1), 0)
  loop
    x := least(d_amt[i], c_amt[j]);
    sett := sett || jsonb_build_object(
      'from', d_ids[i], 'from_name', private.mname(d_ids[i]),
      'to', c_ids[j], 'to_name', private.mname(c_ids[j]), 'amount', x
    );
    d_amt[i] := d_amt[i] - x; c_amt[j] := c_amt[j] - x;
    if d_amt[i] = 0 then i := i + 1; end if;
    if c_amt[j] = 0 then j := j + 1; end if;
  end loop;

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', p.id, 'date', p.bazar_date, 'buyer', p.buyer_id,
      'buyer_name', private.mname(p.buyer_id), 'description', p.description, 'amount', p.amount
    ) order by p.bazar_date, p.created_at), '[]'::jsonb)
    into pur
  from public.purchases p
  where p.group_id = g and p.month = ms and p.deleted_at is null;

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', y.id, 'from', y.from_id, 'from_name', private.mname(y.from_id),
      'to', y.to_id, 'to_name', private.mname(y.to_id),
      'amount', y.amount, 'status', y.status, 'created_at', y.created_at
    ) order by y.created_at), '[]'::jsonb)
    into pay
  from public.payments y where y.group_id = g and y.month = ms;

  return jsonb_build_object(
    'month', ms, 'total', total, 'members', rows, 'settlements', sett,
    'purchases', pur, 'payments', pay,
    'pending_payments', (select count(*) from public.payments y where y.group_id = g and y.month = ms and y.status = 'pending'),
    'pending_corrections', (select count(*) from public.corrections c where c.group_id = g and c.month = ms and c.status = 'pending'),
    'previous_month', prev,
    'previous_month_has_activity', previous_has_activity,
    'previous_month_finalized', previous_finalized,
    'unfinalized_month', unfinalized_month,
    'carry_source_month', carry_source_month,
    'carry_forward_ready', not previous_has_activity
  );
end
$function$;

create or replace function public.finalize_month(p_group uuid, p_month date, p_force boolean default false)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'private'
as $function$
declare
  m date := private.month_start(p_month);
  prev date := (private.month_start(p_month) - interval '1 month')::date;
  me uuid := private.my_member(p_group);
  pc int;
  pp int;
  snap jsonb;
  closing jsonb;
begin
  if not private.is_admin(p_group) then
    raise exception 'শুধু অ্যাডমিন হিসাব চূড়ান্ত করতে পারবেন।';
  end if;
  if private.is_final(p_group, m) then
    raise exception 'এই মাস আগেই চূড়ান্ত হয়েছে।';
  end if;
  if m > private.month_start(private.today()) then
    raise exception 'ভবিষ্যতের হিসাব বন্ধ করা যাবে না।';
  end if;

  -- A later month must not be finalized before an earlier active month.
  if exists (
    select 1 from public.months z
    where z.group_id = p_group and z.month > m
  ) then
    raise exception 'পরের মাস আগে চূড়ান্ত হয়েছে। আগের মাসের বকেয়া পরিবর্তন করলে হিসাব মিলবে না।';
  end if;

  -- Never silently skip an unsettled month: finalize it first so its closing
  -- balances can become the next month's opening balances.
  if exists (
    select 1 from (
      select p.month from public.purchases p where p.group_id = p_group and p.month < m and p.deleted_at is null
      union select y.month from public.payments y where y.group_id = p_group and y.month < m
      union select c.month from public.corrections c where c.group_id = p_group and c.month < m
    ) activity
    where not exists (
      select 1 from public.months z where z.group_id = p_group and z.month = activity.month
    )
  ) then
    raise exception 'আগের সব সক্রিয় মাস আগে চূড়ান্ত করুন। তারপর বকেয়া ধারাবাহিকভাবে Carry Forward হবে।';
  end if;

  select count(*) into pc from public.corrections
    where group_id = p_group and month = m and status = 'pending';
  select count(*) into pp from public.payments
    where group_id = p_group and month = m and status = 'pending';

  if (pc > 0 or pp > 0) and not p_force then
    return jsonb_build_object('ok', false, 'pending_corrections', pc, 'pending_payments', pp);
  end if;

  snap := private.compute_report(p_group, m);

  update public.corrections
    set status = 'rejected', resolved_by = me, resolved_at = now(),
        resolve_note = 'মাস চূড়ান্ত হওয়ায় বাতিল'
    where group_id = p_group and month = m and status = 'pending';

  update public.payments
    set status = 'expired', resolved_at = now()
    where group_id = p_group and month = m and status = 'pending';

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', e->>'id', 'name', e->>'name', 'balance', (e->>'balance')::bigint
    ) order by (e->>'id'))
    filter (where (e->>'balance')::bigint <> 0), '[]'::jsonb)
    into closing
  from jsonb_array_elements(coalesce(snap->'members', '[]'::jsonb)) e;

  snap := snap || jsonb_build_object('closing_balances', closing);

  insert into public.months(group_id, month, finalized_by, report)
    values (p_group, m, me, snap);

  perform private.log(p_group, me, 'month_finalized',
    'অ্যাডমিন ' || private.month_label(m) || ' মাসের হিসাব চূড়ান্ত করেছেন।');

  return jsonb_build_object('ok', true);
end
$function$;


-- The RPC is intentionally callable by signed-in clients; the function body enforces admin membership.
revoke all on function public.finalize_month(uuid, date, boolean) from public, anon;
grant execute on function public.finalize_month(uuid, date, boolean) to authenticated;
