-- ============================================================
-- TREMOR: Seed Data
-- Demo alerts + USSD district menus (M8)
-- ============================================================

-- M8: USSD district menus per country code
-- Loaded by ussd-handler Edge Function from system_config
INSERT INTO public.system_config (key, value) VALUES
  ('ussd_district_menu_226', '["Bam", "Sanmatenga", "Namentenga", "Djibo", "Soum", "Loroum", "Yatenga"]'),
  ('ussd_district_menu_223', '["Mopti", "Timbuktu", "Gao", "Kidal", "Menaka", "Segou"]'),
  ('ussd_district_menu_227', '["Tillaberi", "Tahoua", "Diffa", "Agadez", "Maradi"]'),
  ('ussd_district_menu_234', '["Borno", "Yobe", "Adamawa", "Zamfara", "Katsina", "Kaduna"]'),
  ('ussd_district_menu_237', '["Far North", "North", "Adamawa", "North-West", "South-West"]'),
  ('ussd_district_menu_235', '["Lac", "Hadjer-Lamis", "Batha", "Kanem", "Borno"]')
ON CONFLICT (key) DO NOTHING;

-- Demo mode synthetic alerts (isolated by pipeline_run_id)
-- Activated when system_config.demo_mode = true
INSERT INTO public.alerts (
  geo_key, admin2, admin1, country, region,
  composite_types, composite_types_list, baseline_multiplier,
  surprise_score, is_novel, severity, empirical_probability,
  detected_week, status, function_tag,
  pipeline_run_id, expires_at
) VALUES
  ('Burkina Faso_Bam', 'Bam', 'Centre-Nord', 'Burkina Faso', 'Central Sahel',
   3, ARRAY['Armed clash', 'Abduction/forced disappearance', 'Remote explosive/landmine/IED'],
   8.2, 3.5, false, 'high', 0.12,
   '2026-W14', 'active', 'CONCURRENT',
   '00000000-0000-0000-0000-000000000000',
   NOW() + INTERVAL '14 days'),

  ('Mali_Mopti', 'Mopti', 'Mopti', 'Mali', 'Central Sahel',
   4, ARRAY['Armed clash', 'Attack', 'Abduction/forced disappearance', 'Looting/property destruction'],
   9.1, 5.2, false, 'critical', 0.18,
   '2026-W14', 'active', 'CONCURRENT',
   '00000000-0000-0000-0000-000000000000',
   NOW() + INTERVAL '14 days'),

  ('Niger_Tillaberi', 'Tillaberi', 'Tillaberi', 'Niger', 'Central Sahel',
   2, ARRAY['Armed clash', 'Remote explosive/landmine/IED'],
   4.5, 7.8, true, 'high', 0.08,
   '2026-W14', 'active', 'CONCURRENT',
   '00000000-0000-0000-0000-000000000000',
   NOW() + INTERVAL '14 days'),

  ('Nigeria_Borno', 'Borno', 'Borno', 'Nigeria', 'Lake Chad Basin',
   3, ARRAY['Attack', 'Suicide bomb', 'Abduction/forced disappearance'],
   7.3, 2.1, false, 'critical', 0.22,
   '2026-W14', 'active', 'STRATEGIC',
   '00000000-0000-0000-0000-000000000000',
   NOW() + INTERVAL '14 days'),

  ('Togo_Savanes', 'Savanes', 'Savanes', 'Togo', 'Coastal',
   2, ARRAY['Remote explosive/landmine/IED', 'Attack'],
   3.8, 9.5, true, 'elevated', 0.04,
   '2026-W14', 'active', 'PROSPECTIVE',
   '00000000-0000-0000-0000-000000000000',
   NOW() + INTERVAL '14 days');
