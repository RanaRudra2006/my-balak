// रोज़ एक बार चलता है: birthday वालों को wish, और शनिवार को सबको message (WhatsApp Cloud API)
import { createClient } from 'npm:@supabase/supabase-js@2';
import { indiaToday, isBirthday, isSaturday, waNumber } from './rules.ts';

const env = (k: string, fallback?: string) => {
  const v = Deno.env.get(k) ?? fallback;
  if (!v) throw new Error('Secret missing: ' + k);
  return v;
};

async function sendTemplate(phone: string, template: string, name: string) {
  const url = `https://graph.facebook.com/${env('WHATSAPP_API_VERSION', 'v23.0')}/${env('WHATSAPP_PHONE_ID')}/messages`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env('WHATSAPP_TOKEN')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: waNumber(phone),
      type: 'template',
      template: {
        name: template,
        language: { code: env('WHATSAPP_LANG', 'hi') },
        components: [{ type: 'body', parameters: [{ type: 'text', text: name }] }],
      },
    }),
  });
  if (!res.ok) throw new Error(await res.text());
}

Deno.serve(async (req) => {
  if (req.headers.get('x-cron-secret') !== env('CRON_SECRET')) return new Response('Forbidden', { status: 403 });

  // secrets न हों तो कुछ भी log करने से पहले रुकें
  env('WHATSAPP_TOKEN');
  env('WHATSAPP_PHONE_ID');

  const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'));
  const today = indiaToday();
  const children: { id: string; name: string; dob: string; phone: string }[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from('children').select('id,name,dob,phone').order('id').range(from, from + 999);
    if (error) return new Response(error.message, { status: 500 });
    children.push(...data);
    if (data.length < 1000) break;
  }

  let sent = 0;
  let failed = 0;
  for (const c of children) {
    const kinds: ('birthday' | 'saturday')[] = [];
    if (isBirthday(c.dob, today)) kinds.push('birthday');
    if (isSaturday(today)) kinds.push('saturday');

    for (const kind of kinds) {
      const key = { child_id: c.id, kind, sent_on: today };
      // पहले जगह पक्की करें ताकि दो बार न जाए
      let { error } = await db.from('message_log').insert(key);
      if (error) {
        // पिछली बार fail हुआ था तो दोबारा कोशिश
        const retry = await db.from('message_log').update({ status: 'sending', error: null })
          .match({ ...key, status: 'failed' }).select('id');
        if (!retry.data?.length) continue;
      }
      try {
        await sendTemplate(c.phone, kind === 'birthday' ? 'balak_birthday' : 'balak_saturday', c.name);
        await db.from('message_log').update({ status: 'sent' }).match(key);
        sent++;
      } catch (e) {
        await db.from('message_log').update({ status: 'failed', error: String(e).slice(0, 500) }).match(key);
        failed++;
      }
    }
  }
  return Response.json({ today, sent, failed });
});
