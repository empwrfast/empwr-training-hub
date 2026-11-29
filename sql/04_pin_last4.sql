-- iPad code = last 4 digits of the member's cell (sgpt.members.phone).
-- No phone on file: they pick a 4-digit PIN as before. Lockout after 5 misses stays.
create or replace function sgpt.last4(p_member text) returns text
language sql stable security definer set search_path = '' as $$
  select nullif(right(regexp_replace(coalesce(m.phone, ''), '\D', '', 'g'), 4), '')
  from sgpt.members m where m.id::text = p_member;
$$;
revoke all on function sgpt.last4(text) from public, anon, authenticated;

create or replace function sgpt.pin_status(p_member text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare r sgpt.member_pins;
begin
  if not sgpt.is_staff() then raise exception 'not allowed'; end if;
  select * into r from sgpt.member_pins where member_id::text = p_member;
  if found and r.locked_until > now() then return 'locked'; end if;
  if found then return 'set'; end if;
  if length(coalesce(sgpt.last4(p_member), '')) = 4 then return 'set'; end if;
  return 'none';
end $$;

create or replace function sgpt.check_member_pin(p_member text, p_pin text) returns text
language plpgsql security definer set search_path = '' as $$
declare r sgpt.member_pins; l4 text := sgpt.last4(p_member);
begin
  if not sgpt.is_staff() then raise exception 'not allowed'; end if;
  select * into r from sgpt.member_pins where member_id::text = p_member for update;
  if not found then
    if length(coalesce(l4, '')) <> 4 then return 'none'; end if;
    insert into sgpt.member_pins (member_id, pin_hash)
      select m.id, extensions.crypt(l4, extensions.gen_salt('bf')) from sgpt.members m where m.id::text = p_member;
    select * into r from sgpt.member_pins where member_id::text = p_member for update;
  end if;
  if r.locked_until > now() then return 'locked'; end if;
  if r.pin_hash = extensions.crypt(p_pin, r.pin_hash) then
    update sgpt.member_pins set fails = 0, locked_until = null where member_id = r.member_id;
    return 'ok';
  end if;
  update sgpt.member_pins
     set fails = fails + 1,
         locked_until = case when fails + 1 >= 5 then now() + interval '10 minutes' end
   where member_id = r.member_id;
  return 'wrong';
end $$;

select count(*) filter (where active) as active_members,
       count(*) filter (where active and length(right(regexp_replace(coalesce(phone,''), '\D','','g'),4)) = 4) as with_cell
from sgpt.members;
