-- Categorías adicionales del flujo de reporte. Descripciones educativas viven en la UI.
insert into app.incident_types(id,code,name) values
  ('20000000-0000-4000-8000-000000000006','storm','Tormenta eléctrica'),
  ('20000000-0000-4000-8000-000000000007','hail','Granizo'),
  ('20000000-0000-4000-8000-000000000008','surge','Ondas pulsantes'),
  ('20000000-0000-4000-8000-000000000009','rockfall','Caída de rocas'),
  ('20000000-0000-4000-8000-00000000000a','debris','Flujo de detritos')
on conflict (code) do nothing;
