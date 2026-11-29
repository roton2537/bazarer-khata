drop policy monthly_budgets_read on public.monthly_budgets;
create policy monthly_budgets_read on public.monthly_budgets
  for select to authenticated using (private.can_view(group_id));
