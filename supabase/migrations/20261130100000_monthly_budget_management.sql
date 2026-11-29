create table public.monthly_budgets (
  group_id uuid not null references public.groups(id) on delete cascade,
  month date not null check (month = date_trunc('month', month)::date),
  amount bigint not null check (amount > 0),
  updated_by uuid not null references public.members(id),
  updated_at timestamptz not null default now(),
  primary key (group_id, month)
);
alter table public.monthly_budgets enable row level security;
create policy monthly_budgets_read on public.monthly_budgets for select using (private.can_view(group_id));
revoke all on public.monthly_budgets from anon, authenticated;
grant select on public.monthly_budgets to authenticated;
create function public.set_month_budget(p_group uuid, p_month date, p_amount bigint)
returns void language plpgsql security definer set search_path = public, private as $$
declare me uuid := private.my_member(p_group); m date;
begin
  if me is null then raise exception 'আপনি এই গ্রুপের সক্রিয় সদস্য নন।'; end if;
  if not private.is_admin(p_group) then raise exception 'শুধু অ্যাডমিন মাসিক বাজেট পরিবর্তন করতে পারবেন।'; end if;
  if p_month is null then raise exception 'বাজেটের মাস নির্বাচন করুন।'; end if;
  m := private.month_start(p_month);
  if p_month <> m then raise exception 'মাসের প্রথম তারিখ দিতে হবে।'; end if;
  if p_amount is null then
    delete from public.monthly_budgets where group_id = p_group and month = m;
    perform private.log(p_group, me, 'budget_removed', 'অ্যাডমিন ' || private.month_label(m) || ' মাসের বাজেট সরিয়েছেন।');
    return;
  end if;
  if p_amount <= 0 then raise exception 'বাজেট শূন্যের বেশি হতে হবে।'; end if;
  insert into public.monthly_budgets(group_id, month, amount, updated_by) values (p_group, m, p_amount, me)
  on conflict (group_id, month) do update set amount = excluded.amount, updated_by = excluded.updated_by, updated_at = now();
  perform private.log(p_group, me, 'budget_updated', 'অ্যাডমিন ' || private.month_label(m) || ' মাসের বাজেট নির্ধারণ করেছেন।');
end $$;
revoke all on function public.set_month_budget(uuid, date, bigint) from public, anon, authenticated;
grant execute on function public.set_month_budget(uuid, date, bigint) to authenticated;
