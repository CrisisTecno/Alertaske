-- Adds the owner's publication summary to private report history. Corroborations are received contributions, not verified public votes.
create or replace function app.execute(op text,b jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare a uuid:=app.actor(); t uuid; rid uuid; r app.reports; pub app.report_publications; al app.alerts; result jsonb; action text; desired integer; lim integer:=least(100,greatest(1,coalesce((b->>'limit')::integer,50)));
begin
 if op='config' then return jsonb_build_object('name','Alertas Guanay','demonstration',true,'push','simulated','timezone','America/La_Paz'); end if;
 if op='territories' then return (select coalesce(jsonb_agg(to_jsonb(x)-'point'),'[]') from app.territories x); end if;
 if op='incident-types' then return (select coalesce(jsonb_agg(to_jsonb(x)),'[]') from app.incident_types x where enabled); end if;
 if op='community-reports' then return (select coalesce(jsonb_agg(x),'[]') from (select id,territory_id,reviewed_version,public_content,public_location_reference,reviewed_at,version,'Reporte comunitario revisado' as label from app.report_publications where state='visible' and (b->>'id' is null or id=(b->>'id')::uuid) and (b->>'cursor' is null or id>(b->>'cursor')::uuid) order by id limit lim)x); end if;
 if op='alerts' then return (select coalesce(jsonb_agg(x),'[]') from (select id,territory_id,publication_id,title,instructions,severity,valid_until,state,version,issuer,created_at,(select coalesce(jsonb_agg(jsonb_build_object('version',v.version,'snapshot',v.snapshot,'reason',v.reason,'created_at',v.created_at) order by v.version),'[]') from app.alert_versions v where v.alert_id=al2.id) as history from app.alerts al2 where state<>'draft' and (b->>'id' is null or id=(b->>'id')::uuid) and (b->>'cursor' is null or id>(b->>'cursor')::uuid) order by id limit lim)x); end if;
 if op='weather' then return coalesce((select to_jsonb(x) from app.weather_snapshots x order by fetched_at desc limit 1),'{"status":"Sin información actualizada"}'::jsonb); end if;
 if a is null then raise exception 'unauthorized' using errcode='P0401'; end if;
 if op='me' then return jsonb_build_object('id',a,'capabilities',(select coalesce(jsonb_agg(distinct rp.permission_id),'[]') from app.user_role_assignments ur join app.role_permissions rp on rp.role_id=ur.role_id where ur.user_id=a),'assignments',(select coalesce(jsonb_agg(to_jsonb(ur)),'[]') from app.user_role_assignments ur where ur.user_id=a),'subscriptions',(select coalesce(jsonb_agg(to_jsonb(s)-'user_id'),'[]') from app.subscriptions s where s.user_id=a)); end if;
 if op='reports.create' then
  t:=(b->>'territory_id')::uuid; perform app.require('report.create',t);
  perform pg_advisory_xact_lock(hashtextextended(a::text||(b->>'client_report_id'),0));
  select * into r from app.reports where author_id=a and client_report_id=(b->>'client_report_id')::uuid;
  if found then if r.request_payload<>b then raise exception 'idempotency_conflict' using errcode='P0409'; end if; return to_jsonb(r)-'request_payload'-'location'; end if;
  insert into app.reports(author_id,client_report_id,territory_id,incident_type_id,description,location_reference,location,request_payload) values(a,(b->>'client_report_id')::uuid,t,(b->>'incident_type_id')::uuid,b->>'description',b->>'location_reference',case when b ? 'longitude' then extensions.st_setsrid(extensions.st_makepoint((b->>'longitude')::float,(b->>'latitude')::float),4326) else null end,b) returning * into r;
  insert into app.report_events(report_id,actor_id,version,status) values(r.id,a,1,'received'); perform app.audit(op,r.id); return to_jsonb(r)-'request_payload'-'location';
 end if;
 if op in ('me.reports','admin.reports') then
  return (select coalesce(jsonb_agg(x),'[]') from (select id,author_id,territory_id,incident_type_id,description,location_reference,extensions.st_asgeojson(location)::jsonb as location,version,status,created_at,(select coalesce(jsonb_agg(to_jsonb(e)-'actor_id' order by created_at),'[]') from app.report_events e where e.report_id=q.id) as history,(select jsonb_build_object('id',p.id,'state',p.state,'reviewed_version',p.reviewed_version,'reviewed_at',p.reviewed_at,'corroborations_received',(select count(*) from app.report_corroborations c where c.publication_id=p.id)) from app.report_publications p where p.report_id=q.id) as publication from app.reports q where (case when op='me.reports' then author_id=a else app.can('report.read_assigned',territory_id) end) and (b->>'id' is null or id=(b->>'id')::uuid) and (b->>'cursor' is null or id>(b->>'cursor')::uuid) order by id limit lim)x);
 end if;
 if op='reports.edit' then
  select * into r from app.reports where id=(b->>'id')::uuid and author_id=a for update;
  if not found then raise exception 'not_found' using errcode='P0404'; end if;
  perform app.require('report.create',r.territory_id);
  if r.version<>(b->>'expected_version')::integer then raise exception 'version_conflict' using errcode='P0409'; end if;
  update app.reports set description=b->>'description',version=version+1,status='received' where id=r.id returning * into r;
  insert into app.report_events(report_id,actor_id,version,status,reason) values(r.id,a,r.version,r.status,'Edición pendiente de revisión'); perform app.audit(op,r.id); return to_jsonb(r)-'request_payload'-'location';
 end if;
 if op='reports.review' then
  select * into r from app.reports where id=(b->>'id')::uuid for update;
  if not found then raise exception 'not_found' using errcode='P0404'; end if;
  action:=b->>'decision'; perform app.require(case action when 'approve' then 'report.approve' when 'reject' then 'report.reject' else 'report.request_info' end,r.territory_id);
  if a=r.author_id then raise exception 'self_review' using errcode='P0403'; end if;
  if r.version<>(b->>'expected_version')::integer or r.status not in ('received','under_review','needs_info') then raise exception 'version_conflict' using errcode='P0409'; end if;
  update app.reports set status=case action when 'approve' then 'approved' when 'reject' then 'rejected' else 'needs_info' end, version=version+1 where id=r.id;
  insert into app.report_events(report_id,actor_id,version,status,reason) select id,a,version,status,b->>'reason' from app.reports where id=r.id;
  if action='approve' then
   if length(coalesce(b->>'public_content',''))<10 or length(coalesce(b->>'public_location_reference',''))<3 then raise exception 'public_projection_required' using errcode='P0422'; end if;
   insert into app.report_publications(report_id,territory_id,reviewed_version,public_content,public_location_reference,reviewer_id) values(r.id,r.territory_id,r.version,b->>'public_content',b->>'public_location_reference',a) on conflict(report_id) do update set reviewed_version=r.version,public_content=excluded.public_content,public_location_reference=excluded.public_location_reference,reviewer_id=a,reviewed_at=now(),version=app.report_publications.version+1,state='visible',withdrawal_reason=null returning * into pub;
   perform app.emit(r.territory_id,'community.published',pub.id,pub.version);
  end if;
  perform app.audit(op,r.id,b-'public_content'); return jsonb_build_object('id',r.id,'version',r.version+1,'publication_id',pub.id);
 end if;
 if op='community.withdraw' then
  select * into pub from app.report_publications where id=(b->>'id')::uuid for update;
  if not found then raise exception 'not_found' using errcode='P0404'; end if;
  perform app.require('community.withdraw',pub.territory_id);
  if pub.version<>(b->>'expected_version')::integer or pub.state='withdrawn' then raise exception 'version_conflict' using errcode='P0409'; end if;
  update app.report_publications set state='withdrawn',withdrawal_reason=b->>'reason',version=version+1 where id=pub.id;
  perform app.audit(op,pub.id,b); perform app.emit(pub.territory_id,'community.withdrawn',pub.id,pub.version+1); return jsonb_build_object('id',pub.id,'version',pub.version+1);
 end if;
 if op='corroborations.create' then
  select * into pub from app.report_publications where id=(b->>'id')::uuid and state='visible';
  if not found then raise exception 'not_found' using errcode='P0404'; end if;
  perform app.require('report.corroborate',pub.territory_id);
  if exists(select 1 from app.reports where id=pub.report_id and author_id=a) then raise exception 'self_corroboration' using errcode='P0403'; end if;
  insert into app.report_corroborations(publication_id,author_id,description,observed_at) values(pub.id,a,b->>'description',(b->>'observed_at')::timestamptz) returning id into rid;
  perform app.audit(op,rid); return jsonb_build_object('id',rid,'status','received');
 end if;
 if op='alerts.create' then
  t:=(b->>'territory_id')::uuid; perform app.require('alert.create',t);
  if (b->>'valid_until')::timestamptz<=now() then raise exception 'invalid_validity' using errcode='P0422'; end if;
  if b ? 'publication_id' and not exists(select 1 from app.report_publications where id=(b->>'publication_id')::uuid and territory_id=t and state='visible') then raise exception 'invalid_publication' using errcode='P0422'; end if;
  insert into app.alerts(territory_id,publication_id,author_id,title,instructions,severity,valid_until) values(t,(b->>'publication_id')::uuid,a,b->>'title',b->>'instructions',b->>'severity',(b->>'valid_until')::timestamptz) returning * into al;
  perform app.audit(op,al.id); return to_jsonb(al);
 end if;
 if op in ('alerts.publish','alerts.update','alerts.cancel') then
  select * into al from app.alerts where id=(b->>'id')::uuid for update;
  if not found then raise exception 'not_found' using errcode='P0404'; end if;
  perform app.require(replace(op,'alerts.','alert.'),al.territory_id);
  if al.version<>(b->>'expected_version')::integer or (op='alerts.publish' and al.state<>'draft') or (op<>'alerts.publish' and al.state<>'published') then raise exception 'version_conflict' using errcode='P0409'; end if;
  if op<>'alerts.cancel' and coalesce((b->>'valid_until')::timestamptz,al.valid_until)<=now() then raise exception 'invalid_validity' using errcode='P0422'; end if;
  update app.alerts set state=case when op='alerts.cancel' then 'cancelled' else 'published' end,version=version+1,title=coalesce(b->>'title',title),instructions=coalesce(b->>'instructions',instructions),valid_until=coalesce((b->>'valid_until')::timestamptz,valid_until) where id=al.id returning * into al;
  insert into app.alert_versions(alert_id,version,snapshot,actor_id,reason) values(al.id,al.version,to_jsonb(al)-'author_id',a,b->>'reason'); perform app.audit(op,al.id,b); perform app.emit(al.territory_id,op,al.id,al.version); return to_jsonb(al);
 end if;
 if op='me.inbox' then return (select coalesce(jsonb_agg(x order by sequence),'[]') from (select id,sequence,kind,entity_id,version,created_at from app.inbox where user_id=a and sequence>coalesce((b->>'after')::bigint,0) order by sequence limit lim)x); end if;
 if op='subscriptions.set' then
  for result in select value from jsonb_array_elements(b->'subscriptions') loop perform app.require('subscription.manage_own',(result->>'territory_id')::uuid); end loop;
  delete from app.subscriptions where user_id=a;
  insert into app.subscriptions(user_id,territory_id,community,alerts) select a,(x->>'territory_id')::uuid,(x->>'community')::boolean,(x->>'alerts')::boolean from jsonb_array_elements(b->'subscriptions')x;
  return jsonb_build_object('saved',true);
 end if;
 if op='push.create' then insert into app.push_subscriptions(user_id,subscription) values(a,b->'subscription') on conflict(user_id,subscription) do update set subscription=excluded.subscription returning id into rid; return jsonb_build_object('id',rid,'delivery_mode','simulated'); end if;
 if op='push.delete' then delete from app.push_subscriptions where id=(b->>'id')::uuid and user_id=a; return jsonb_build_object('deleted',true); end if;
 if op='admin.users' then
  if not exists(select 1 from app.user_role_assignments where user_id=a and app.can('user.manage',territory_id)) then raise exception 'forbidden' using errcode='P0403'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'display_name',p.display_name,'assignments',(select coalesce(jsonb_agg(to_jsonb(u)),'[]') from app.user_role_assignments u where u.user_id=p.id and app.can('role.assign',u.territory_id)))),'[]') from app.profiles p);
 end if;
 if op='roles.set' then
  rid:=(b->>'id')::uuid; t:=(b->>'territory_id')::uuid; perform app.require('role.assign',t);
  if a=rid then raise exception 'self_privilege_change' using errcode='P0403'; end if;
  perform pg_advisory_xact_lock(hashtextextended(rid::text||t::text,0));
  delete from app.user_role_assignments where user_id=rid and territory_id=t;
  insert into app.user_role_assignments(user_id,role_id,territory_id,assigned_by) select rid,x,t,a from jsonb_array_elements_text(b->'roles')x;
  perform app.audit(op,rid,b); return jsonb_build_object('saved',true);
 end if;
 raise exception 'not_implemented' using errcode='P0501';
end $$;

