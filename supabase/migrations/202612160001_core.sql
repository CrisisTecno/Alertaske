create extension if not exists postgis with schema extensions;
create schema app;
do $$ begin
 if not exists(select 1 from pg_roles where rolname='guanay_api') then create role guanay_api; end if;
 if not exists(select 1 from pg_roles where rolname='guanay_worker') then create role guanay_worker; end if;
end $$;
do $$ begin
 if exists(select 1 from pg_roles where rolname in ('guanay_api','guanay_worker') and (rolsuper or rolcreaterole or rolcreatedb or rolreplication or rolbypassrls)) then raise exception 'Dedicated application roles must have no administrative attributes'; end if;
end $$;
alter role guanay_api login noinherit password 'local-demo-api-change-me';
alter role guanay_worker login noinherit password 'local-demo-worker-change-me';
grant usage on schema app to guanay_api, guanay_worker;
alter default privileges in schema app revoke execute on functions from public;

create table app.profiles(id uuid primary key references auth.users(id) on delete cascade, display_name text not null);
create table app.territories(id uuid primary key default gen_random_uuid(), name text not null, demonstration boolean not null default true, point extensions.geometry(Point,4326));
create index on app.territories using gist(point);
create table app.incident_types(id uuid primary key default gen_random_uuid(), code text unique not null, name text not null, enabled boolean not null default true);
create table app.roles(id text primary key);
create table app.permissions(id text primary key);
create table app.role_permissions(role_id text references app.roles, permission_id text references app.permissions, primary key(role_id,permission_id));
create table app.user_role_assignments(user_id uuid references app.profiles, role_id text references app.roles, territory_id uuid references app.territories, assigned_by uuid references app.profiles, assigned_at timestamptz not null default now(), primary key(user_id,role_id,territory_id));
create table app.reports(id uuid primary key default gen_random_uuid(), author_id uuid not null references app.profiles, client_report_id uuid not null, territory_id uuid not null references app.territories, incident_type_id uuid not null references app.incident_types, description text not null check(length(description) between 10 and 3000), location_reference text not null, location extensions.geometry(Point,4326), version integer not null default 1 check(version>0), status text not null default 'received' check(status in ('received','under_review','needs_info','approved','rejected','closed')), request_payload jsonb not null, created_at timestamptz not null default now(), unique(author_id,client_report_id));
create index on app.reports using gist(location);
create index on app.reports(territory_id,status);
create table app.report_events(id uuid primary key default gen_random_uuid(), report_id uuid not null references app.reports, actor_id uuid references app.profiles, version integer not null, status text not null, reason text, created_at timestamptz not null default now());
create table app.attachments(id uuid primary key default gen_random_uuid(), owner_id uuid not null references app.profiles, report_id uuid references app.reports, object_path text not null unique, mime text not null, bytes integer not null check(bytes between 1 and 5242880), state text not null check(state in ('pending','complete','rejected')), created_at timestamptz not null default now());
create table app.report_publications(id uuid primary key default gen_random_uuid(), report_id uuid not null unique references app.reports, territory_id uuid not null references app.territories, reviewed_version integer not null, public_content text not null check(length(public_content) between 10 and 2000), public_location_reference text not null, public_location extensions.geometry(Point,4326), reviewer_id uuid not null references app.profiles, reviewed_at timestamptz not null default now(), version integer not null default 1, state text not null default 'visible' check(state in ('visible','withdrawn')), withdrawal_reason text);
create index on app.report_publications using gist(public_location);
create table app.report_corroborations(id uuid primary key default gen_random_uuid(), publication_id uuid not null references app.report_publications, author_id uuid not null references app.profiles, description text not null, observed_at timestamptz not null, status text not null default 'received' check(status in ('received','approved','rejected')), unique(publication_id,author_id));
create table app.incidents(id uuid primary key default gen_random_uuid(), territory_id uuid not null references app.territories, title text not null);
create table app.incident_reports(incident_id uuid references app.incidents, report_id uuid references app.reports, primary key(incident_id,report_id));
create table app.alerts(id uuid primary key default gen_random_uuid(), territory_id uuid not null references app.territories, publication_id uuid references app.report_publications, author_id uuid not null references app.profiles, title text not null, instructions text not null, severity text not null check(severity in ('information','warning','danger')), valid_until timestamptz not null, state text not null default 'draft' check(state in ('draft','published','cancelled')), version integer not null default 1, issuer text not null default 'Emisor de demostración', created_at timestamptz not null default now());
create table app.alert_versions(id uuid primary key default gen_random_uuid(), alert_id uuid not null references app.alerts, version integer not null, snapshot jsonb not null, actor_id uuid not null references app.profiles, reason text not null, created_at timestamptz not null default now(), unique(alert_id,version));
create table app.subscriptions(user_id uuid references app.profiles, territory_id uuid references app.territories, community boolean not null default true, alerts boolean not null default true, primary key(user_id,territory_id));
create table app.outbox(id uuid primary key default gen_random_uuid(), territory_id uuid not null references app.territories, kind text not null, entity_id uuid not null, version integer not null, state text not null default 'pending' check(state in ('pending','leased','done','failed')), attempts integer not null default 0, available_at timestamptz not null default now(), lease_until timestamptz, lease_token uuid, last_error text, created_at timestamptz not null default now(), unique(kind,entity_id,version));
create index on app.outbox(state,available_at);
create table app.inbox(id uuid primary key default gen_random_uuid(), sequence bigint generated always as identity unique, user_id uuid not null references app.profiles, event_id uuid not null references app.outbox, kind text not null, entity_id uuid not null, version integer not null, created_at timestamptz not null default now(), unique(user_id,event_id));
create index on app.inbox(user_id,sequence);
create table app.push_subscriptions(id uuid primary key default gen_random_uuid(), user_id uuid not null references app.profiles, subscription jsonb not null, created_at timestamptz not null default now(), unique(user_id,subscription));
create table app.notification_deliveries(id uuid primary key default gen_random_uuid(), event_id uuid not null references app.outbox, user_id uuid not null references app.profiles, channel text not null, state text not null, unique(event_id,user_id,channel));
create table app.weather_snapshots(id uuid primary key default gen_random_uuid(), provider text not null, demonstration boolean not null, fetched_at timestamptz not null default now(), valid_at timestamptz not null, payload jsonb not null);
create table app.provider_runs(id uuid primary key default gen_random_uuid(), provider text not null, created_at timestamptz not null default now(), error text);
create table app.audit_log(id uuid primary key default gen_random_uuid(), actor_id uuid references app.profiles, action text not null, entity_id uuid, details jsonb not null default '{}', created_at timestamptz not null default now());

do $$ declare t record; begin for t in select tablename from pg_tables where schemaname='app' loop execute format('alter table app.%I enable row level security',t.tablename); end loop; end $$;
revoke all on all tables in schema app from public, anon, authenticated, service_role, guanay_api, guanay_worker;

create function app.actor() returns uuid language sql stable set search_path='' as $$ select nullif(current_setting('app.actor',true),'')::uuid $$;
create function app.can(p text,t uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from app.user_role_assignments a join app.role_permissions r on r.role_id=a.role_id where a.user_id=app.actor() and a.territory_id=t and r.permission_id=p) $$;
create function app.require(p text,t uuid) returns void language plpgsql security definer set search_path='' as $$ begin if app.actor() is null then raise exception 'unauthorized' using errcode='P0401'; end if; if not app.can(p,t) then raise exception 'forbidden' using errcode='P0403'; end if; end $$;
create function app.audit(a text,e uuid,d jsonb default '{}') returns void language sql security definer set search_path='' as $$ insert into app.audit_log(actor_id,action,entity_id,details) values(app.actor(),a,e,d) $$;
create function app.emit(t uuid,k text,e uuid,v integer) returns void language sql security definer set search_path='' as $$ insert into app.outbox(territory_id,kind,entity_id,version) values(t,k,e,v) on conflict do nothing $$;

-- Only the server credential can enter the domain dispatcher. Authenticated browser roles cannot execute it.
create function app.execute(op text,b jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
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
  return (select coalesce(jsonb_agg(x),'[]') from (select id,author_id,territory_id,incident_type_id,description,location_reference,extensions.st_asgeojson(location)::jsonb as location,version,status,created_at,(select coalesce(jsonb_agg(to_jsonb(e)-'actor_id' order by created_at),'[]') from app.report_events e where e.report_id=q.id) as history from app.reports q where (case when op='me.reports' then author_id=a else app.can('report.read_assigned',territory_id) end) and (b->>'id' is null or id=(b->>'id')::uuid) and (b->>'cursor' is null or id>(b->>'cursor')::uuid) order by id limit lim)x);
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
revoke all on all functions in schema app from public,anon,authenticated,service_role;
grant execute on function app.execute(text,jsonb) to guanay_api;

create function app.claim_events() returns setof app.outbox language sql security definer set search_path='' as $$
 update app.outbox set state='leased',lease_until=now()+interval '60 seconds',lease_token=gen_random_uuid(),attempts=attempts+1 where id in (select id from app.outbox where (state='pending' and available_at<=now()) or (state='leased' and lease_until<now()) order by created_at for update skip locked limit 10) returning *
$$;
create function app.deliver_event(e uuid,token uuid,err text default null) returns void language plpgsql security definer set search_path='' as $$
declare ev app.outbox;
begin
 select * into ev from app.outbox where id=e and state='leased' and lease_token=token for update;
 if not found then raise exception 'lease_lost'; end if;
 if err is not null then update app.outbox set state=case when attempts>=8 then 'failed' else 'pending' end,available_at=now()+make_interval(secs=>least(3600,power(2,attempts)::integer)),last_error=left(err,500),lease_until=null where id=e; return; end if;
 insert into app.inbox(user_id,event_id,kind,entity_id,version) select s.user_id,e,ev.kind,ev.entity_id,ev.version from app.subscriptions s where s.territory_id=ev.territory_id and (case when ev.kind like 'community.%' then s.community else s.alerts end) on conflict do nothing;
 insert into app.notification_deliveries(event_id,user_id,channel,state) select e,i.user_id,'inbox','persisted' from app.inbox i where event_id=e on conflict do nothing;
 insert into app.notification_deliveries(event_id,user_id,channel,state) select distinct e,i.user_id,'push','simulated_not_sent' from app.inbox i join app.push_subscriptions p on p.user_id=i.user_id where i.event_id=e on conflict do nothing;
 -- Private Broadcast contains identifiers only. Subscribers are authorized by territory below.
 perform realtime.send(jsonb_build_object('entity_id',ev.entity_id,'version',ev.version,'kind',ev.kind),'update','territory:'||ev.territory_id::text,true);
 update app.outbox set state='done',lease_until=null,last_error=null where id=e;
end $$;
create function app.save_weather(p text,d boolean,v timestamptz,b jsonb,err text default null) returns void language plpgsql security definer set search_path='' as $$ begin insert into app.provider_runs(provider,error) values(p,err); if err is null then insert into app.weather_snapshots(provider,demonstration,valid_at,payload) values(p,d,v,b); end if; end $$;
grant execute on function app.claim_events(),app.deliver_event(uuid,uuid,text),app.save_weather(text,boolean,timestamptz,jsonb,text) to guanay_worker;
create function app.weather_due(p text,ttl integer) returns boolean language sql stable security definer set search_path='' as $$ select not exists(select 1 from app.provider_runs where provider=p and created_at>now()-make_interval(secs=>greatest(30,ttl))) $$;
revoke all on function app.weather_due(text,integer) from public,anon,authenticated,service_role;
grant execute on function app.weather_due(text,integer) to guanay_worker;

create function app.realtime_allowed(topic text) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from app.subscriptions where user_id=auth.uid() and 'territory:'||territory_id::text=topic) $$;
grant usage on schema app to authenticated;
grant execute on function app.realtime_allowed(text) to authenticated;
create policy guanay_broadcast_read on realtime.messages for select to authenticated using (extension='broadcast' and app.realtime_allowed(realtime.topic()));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('evidence','evidence',false,5242880,array['image/jpeg','image/png']);
-- No browser object policies: uploads/evidence are deferred, not publicly accessible.
-- Explicit final ACLs also cover any platform-wide default privileges on newly created functions.
revoke all on all functions in schema app from public,anon,authenticated,service_role;
grant execute on function app.realtime_allowed(text) to authenticated;
grant execute on function app.execute(text,jsonb) to guanay_api;
grant execute on function app.claim_events(),app.deliver_event(uuid,uuid,text),app.save_weather(text,boolean,timestamptz,jsonb,text) to guanay_worker;
