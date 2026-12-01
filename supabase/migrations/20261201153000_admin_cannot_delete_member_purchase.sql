-- Admins may not delete another member's purchase, even though they can rename its products.
create or replace function public.delete_purchase(p_id uuid) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  pr public.purchases%rowtype;
  me uuid;
begin
  select * into pr
  from public.purchases
  where id = p_id and deleted_at is null
  for update;

  if not found then return; end if;

  me := private.my_member(pr.group_id);
  if me is null then
    raise exception 'আপনি এই গ্রুপের সক্রিয় সদস্য নন।';
  end if;

  if pr.buyer_id is distinct from me then
    raise exception 'শুধু নিজের বাজার মুছতে পারবেন।';
  end if;

  if pr.month <> private.month_start(private.today()) then
    raise exception 'আগের মাসের বাজার সরাসরি মোছা যাবে না। রিপোর্ট থেকে অনুরোধ করুন।';
  end if;

  update public.purchases set deleted_at = now() where id = p_id;
  delete from public.purchase_shares where purchase_id = p_id;

  perform private.log(
    pr.group_id,
    me,
    'purchase_deleted',
    private.mname(me) || ' ' || private.money_gen(pr.group_id, pr.amount) || ' ' || pr.description || ' বাজারটি মুছে ফেলেছেন।'
  );
end
$$;

revoke all on function public.delete_purchase(uuid) from public, anon;
grant execute on function public.delete_purchase(uuid) to authenticated;
