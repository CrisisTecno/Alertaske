alter table app.report_events add column snapshot jsonb;
create function app.capture_report_history() returns trigger language plpgsql security definer set search_path='' as $$
begin
 new.snapshot:=(select jsonb_build_object('description',r.description,'location_reference',r.location_reference) from app.reports r where r.id=new.report_id);
 return new;
end $$;
revoke all on function app.capture_report_history() from public,anon,authenticated,service_role;
create trigger report_event_snapshot before insert on app.report_events for each row execute function app.capture_report_history();
-- Preserve the actual approved public projection for audit, including later corrections.
create function app.capture_publication_audit() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform app.audit('community.projection',new.id,jsonb_build_object('reviewed_version',new.reviewed_version,'version',new.version,'content',new.public_content,'location_reference',new.public_location_reference,'state',new.state,'withdrawal_reason',new.withdrawal_reason));
 return new;
end $$;
revoke all on function app.capture_publication_audit() from public,anon,authenticated,service_role;
create trigger publication_snapshot after insert or update on app.report_publications for each row execute function app.capture_publication_audit();
