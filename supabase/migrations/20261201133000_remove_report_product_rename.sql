-- Remove the temporary report-wide rename RPC: product names are edited in the purchase list.
drop function if exists public.rename_month_product(uuid, date, text, text);
