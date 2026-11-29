create function public.get_month_budget(p_group uuid, p_month date)
returns jsonb language plpgsql stable security definer set search_path = public, private as $$
declare result jsonb;
begin
  if not private.can_view(p_group) then raise exception 'এই খাতা দেখার অনুমতি নেই।'; end if;
  select jsonb_build_object('amount', amount, 'month', month) into result
    from public.monthly_budgets where group_id = p_group and month = private.month_start(p_month);
  return result;
end $$;
revoke all on function public.get_month_budget(uuid, date) from public, anon, authenticated;
grant execute on function public.get_month_budget(uuid, date) to authenticated;
