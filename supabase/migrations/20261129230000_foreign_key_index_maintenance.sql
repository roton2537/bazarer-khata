-- Add the two remaining foreign-key indexes identified by the live database audit.
-- These support FK cleanup and lookups by the referenced member/user.
create index if not exists idx_closed_dates_closed_by
  on public.closed_dates(closed_by);

create index if not exists idx_group_chat_mutes_user
  on public.group_chat_mutes(user_id);

create index if not exists idx_legacy_device_requests_member
  on private.legacy_device_requests(member_id);

create index if not exists idx_legacy_device_requests_approved_by
  on private.legacy_device_requests(approved_by);
