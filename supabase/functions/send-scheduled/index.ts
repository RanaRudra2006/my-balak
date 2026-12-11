// Runs every 5 minutes: sends due scheduled messages through the WhatsApp Cloud API
import { createClient } from 'npm:@supabase/supabase-js@2';

const waNumber = (phone: string) => {
  const d = phone.replace(/\D/g, '').replace(/^0+/, '');
  return d.length === 10 ? '91' + d : d;
};

const env = (k: string, fallback?: string) => {
  const v = Deno.env.get(k) ?? fallback;
  if (!v) throw new Error('Secret missing: ' + k);
  return v;
};
const WEEK = 7 * 86_400_000;

async function send(phone: string, name: string, message: string) {
  const url = `https://graph.facebook.com/${env('WHATSAPP_API_VERSION', 'v23.0')}/${env('WHATSAPP_PHONE_ID')}/messages`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env('WHATSAPP_TOKEN')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: waNumber(phone),
      type: 'template',
      template: {
        name: 'balak_custom',
        language: { code: env('WHATSAPP_CUSTOM_LANG', 'en') },
        components: [{ type: 'body', parameters: [{ type: 'text', text: name }, { type: 'text', text: message }] }],
      },
    }),
  });
  if (!res.ok) throw new Error(await res.text());
}

Deno.serve(async (req) => {
  if (req.headers.get('x-cron-secret') !== env('CRON_SECRET')) return new Response('Forbidden', { status: 403 });
  env('WHATSAPP_TOKEN');
  env('WHATSAPP_PHONE_ID');
  const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'));

  const due = await db.from('scheduled_messages').select('*').eq('status', 'pending').lte('send_at', new Date().toISOString());
  if (due.error) return new Response(due.error.message, { status: 500 });

  let budget = 100; // per run; the rest go in the next run
  for (const m of due.data) {
    // move a weekly message to its next date, or close a one-time message
    const finish = (status: 'done' | 'missed') => {
      let next = new Date(m.send_at).getTime();
      while (next <= Date.now()) next += WEEK;
      return db.from('scheduled_messages')
        .update(m.repeat === 'weekly' ? { send_at: new Date(next).toISOString() } : { status })
        .match({ id: m.id, send_at: m.send_at });
    };

    const done = await db.from('scheduled_deliveries').select('child_id')
      .match({ message_id: m.id, send_at: m.send_at }).limit(5000);
    if (done.error) return new Response(done.error.message, { status: 500 });
    const skip = new Set(done.data.map((x) => x.child_id));

    // more than a day late and never started: do not send old messages
    if (!skip.size && Date.now() - new Date(m.send_at).getTime() > 86_400_000) {
      await finish('missed');
      continue;
    }

    const all = await db.from('children').select('id,name,phone').order('id').limit(5000);
    if (all.error) return new Response(all.error.message, { status: 500 });
    const left = all.data.filter((c) => !skip.has(c.id));

    let sent = 0;
    let failed = 0;
    for (const c of left.slice(0, budget)) {
      const key = { message_id: m.id, send_at: m.send_at, child_id: c.id };
      if ((await db.from('scheduled_deliveries').insert(key)).error) continue; // already taken
      let ok = true;
      try {
        await send(c.phone, c.name, m.message);
        sent++;
      } catch (e) {
        console.error(c.id, String(e));
        ok = false;
        failed++;
      }
      await db.from('scheduled_deliveries').update({ ok }).match(key);
    }
    await db.from('scheduled_messages').update({ sent: m.sent + sent, failed: m.failed + failed }).eq('id', m.id);

    const complete = left.length <= budget;
    budget -= Math.min(left.length, budget);
    if (complete) await finish('done');
    if (budget <= 0) break;
  }
  return Response.json({ ok: true });
});
