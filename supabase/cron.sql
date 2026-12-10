-- Automatic messages का time-table. नीचे YOUR_PROJECT_REF और YOUR_CRON_SECRET बदलें, फिर SQL Editor में Run करें.
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- रोज़ सुबह 9:00 बजे (भारत) = 03:30 UTC
select cron.schedule('balak-daily-messages', '30 3 * * *', $$
  select net.http_post(
    url     := 'https://YOUR_PROJECT_REF.supabase.co/functions/v1/send-messages',
    headers := jsonb_build_object('x-cron-secret', 'YOUR_CRON_SECRET'),
    timeout_milliseconds := 60000
  );
$$);
