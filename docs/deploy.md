# TREMOR Deployment Guide

## Prerequisites

- Supabase account (Pro tier, $25/mo for SLA + pg_cron)
- ACLED account with API key (acleddata.com)
- Africa's Talking account for SMS/USSD (africastalking.com)
- Resend account for email (resend.com)
- GitHub repo admin access

## 1. Supabase Project Setup

### Create project and run migrations

```bash
# Install Supabase CLI
npm install -g supabase

# Login
supabase login

# Link to your project
supabase link --project-ref YOUR_PROJECT_REF

# Run migrations
supabase db push

# Deploy Edge Functions
supabase functions deploy alert-processor
supabase functions deploy push-sender
supabase functions deploy dead-man-switch
supabase functions deploy ussd-handler
```

### Edge Function Environment Variables

Set in Supabase Dashboard > Edge Functions > Environment Variables:

| Variable | Description |
|----------|-------------|
| WEBHOOK_SECRET | 32+ char random string (must match GitHub secret) |
| RESEND_API_KEY | From resend.com dashboard |
| EMAIL_FROM | e.g. alerts@tremor.praxis.tools |
| VAPID_PUBLIC_KEY | Generate: npx web-push generate-vapid-keys |
| VAPID_PRIVATE_KEY | From same generation |
| VAPID_EMAIL | e.g. mailto:nene@example.com |
| AT_API_KEY | Africa's Talking API key |
| AT_USERNAME | Africa's Talking username |
| AT_SENDER_ID | TREMOR |
| AT_ADMIN_PHONE | Admin phone for dead man's switch |

### Cron Jobs

After deploying, enable in Supabase Dashboard > Database > Extensions:
1. Enable `pg_cron`
2. The alert expiry cron is created by migration 00003

For the dead man's switch, set up a Supabase cron to call the Edge Function daily:
```sql
SELECT cron.schedule('dead-man-switch', '0 0 * * *',
  $$SELECT net.http_post(
    'https://YOUR_PROJECT.supabase.co/functions/v1/dead-man-switch',
    '{}',
    'application/json',
    ARRAY[http_header('Authorization', 'Bearer YOUR_SERVICE_ROLE_KEY')]
  )$$
);
```

## 2. GitHub Secrets

Go to repo Settings > Secrets and Variables > Actions. Add:

| Secret | Value |
|--------|-------|
| ACLED_API_KEY | Your ACLED API key |
| ACLED_EMAIL | Your ACLED account email |
| SUPABASE_URL | https://xxxxx.supabase.co |
| SUPABASE_ANON_KEY | From Supabase Dashboard > Settings > API |
| SUPABASE_SERVICE_ROLE_KEY | From Supabase Dashboard > Settings > API |
| SUPABASE_PROJECT_REF | Project reference ID |
| SUPABASE_WEBHOOK_URL | https://xxxxx.supabase.co/functions/v1/alert-processor |
| WEBHOOK_SECRET | Same 32+ char string as Edge Function env |
| VAPID_PUBLIC_KEY | From key generation |
| DEPLOY_KEY | SSH deploy key for tremor-app repo (Phase 3) |

## 3. Test End-to-End

1. Go to repo > Actions > TREMOR Weekly Pipeline
2. Click "Run workflow" > "Run workflow"
3. Monitor the workflow run
4. Check Supabase:
   - `alerts` table should have new rows
   - `pipeline_runs` should show the run
   - `notification_log` should have entries
   - `audit_log` should have alert_created entries

## 4. Backup Strategy

### Automatic (Supabase Pro)
- Daily automatic backups with 7-day point-in-time recovery
- Managed by Supabase, no configuration required

### Manual (weekly, recommended)
```bash
supabase db dump --project-ref $REF > backup_$(date +%Y%m%d).sql
supabase storage cp backup_$(date +%Y%m%d).sql sb://backups/
```
- Retain 12 weekly backups (rolling 3-month window)
- Test restore quarterly: `supabase db restore --backup-id <id>`

### Incident recovery
- Point-in-time recovery: contact Supabase support with desired timestamp
- Manual restore: `psql $DATABASE_URL < backup_YYYYMMDD.sql`
