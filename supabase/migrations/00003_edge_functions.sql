-- ============================================================
-- TREMOR: Edge Function Database Triggers + Cron Jobs
-- M6: Alert expiry via pg_cron
-- ============================================================

-- Enable pg_cron extension (requires Supabase Pro)
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- M6: Expire alerts that have no response after 14 days
-- Run daily at midnight UTC
SELECT cron.schedule('expire-alerts', '0 0 * * *', $$
  UPDATE public.alerts
  SET status = 'expired',
      updated_at = NOW()
  WHERE status = 'active'
  AND expires_at < NOW()
  AND NOT EXISTS (
    SELECT 1 FROM public.alert_responses WHERE alert_id = alerts.id
  );

  INSERT INTO public.audit_log (action, resource_type, metadata)
  SELECT 'alert_expired', 'alert', jsonb_build_object('alert_id', id, 'geo_key', geo_key)
  FROM public.alerts
  WHERE status = 'expired' AND updated_at > NOW() - INTERVAL '1 minute';
$$);
