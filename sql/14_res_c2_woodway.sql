-- 14: Resiliency logger keeps Concept 2 numbers (avg pace /500m, stroke rate) and Woodway top speed (Rich, Dec 16 2026)
create or replace function sgpt.res_save(p_member text, p_pin text, p_session int, p_entry jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare st text; ex record; o jsonb; k text; day0 timestamptz; wl record; n jsonb; src text;
begin
  st := sgpt.res_pin(p_member, p_pin);
  if st <> 'ok' then return st; end if;
  select i.exercise_id, e.name into ex
    from sgpt.program_items i join sgpt.exercises e on e.id = i.exercise_id
   where i.session_id = p_session and i.intensity ilike 'RESILIENCY%' and i.exercise_id = (p_entry ->> 'exercise_id')::int
   limit 1;
  if not found then return 'bad machine'; end if;
  o := jsonb_build_object('exercise_id', ex.exercise_id, 'exercise', ex.name, 'by', case when sgpt.is_staff() then 'station' else 'phone' end);
  foreach k in array array['time', 'unit', 'machine', 'protocol', 'pace'] loop
    if coalesce(p_entry ->> k, '') <> '' then o := o || jsonb_build_object(k, left(p_entry ->> k, 20)); end if;
  end loop;
  foreach k in array array['rounds', 'distance', 'cals', 'watts', 'max_watts', 'cadence', 'speed', 'incline', 'spm', 'top_speed'] loop
    if coalesce(p_entry ->> k, '') ~ '^\d+(\.\d+)?$' then o := o || jsonb_build_object(k, (p_entry ->> k)::numeric); end if;
  end loop;
  -- one workout per member per day (same rule as the iPad and Coach Board)
  perform pg_advisory_xact_lock(hashtext('res' || p_member));
  day0 := date_trunc('day', now() at time zone 'America/Toronto') at time zone 'America/Toronto';
  select l.id, l.notes into wl from sgpt.workout_logs l where l.member_id::text = p_member and l.created_at >= day0 order by l.created_at limit 1;
  if not found then
    insert into sgpt.workout_logs (member_id, session_id, entered_by, notes)
      select m.id, p_session, 'member', jsonb_build_object('source', 'phone', 'cardio', jsonb_build_array(o))::text
      from sgpt.members m where m.id::text = p_member;
    return 'ok';
  end if;
  begin n := coalesce(nullif(wl.notes, '')::jsonb, '{}'::jsonb); exception when others then n := jsonb_build_object('text', wl.notes); end;
  n := jsonb_set(n, '{cardio}', coalesce((select jsonb_agg(x) from jsonb_array_elements(coalesce(n -> 'cardio', '[]'::jsonb)) x
                                          where (x ->> 'exercise_id') is distinct from (o ->> 'exercise_id')), '[]'::jsonb) || jsonb_build_array(o));
  src := coalesce(n ->> 'source', '');
  if position('phone' in src) = 0 then n := n || jsonb_build_object('source', trim(both ' +' from src || ' + phone')); end if;
  update sgpt.workout_logs set notes = n::text where id = wl.id;
  return 'ok';
end $$;
select 'ok' as done;
