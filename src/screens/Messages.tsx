import * as SMS from 'expo-sms';
import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { showDate, toISO } from '../logic';
import { scheduleBirthdayNotifications } from '../notifications';
import { nextSend, Repeat } from '../schedule';
import { Child, supabase } from '../supabase';
import { Button, C, confirm, Field, notify, s } from '../ui';
import WhenPicker from '../WhenPicker';

type Item = {
  id: string; message: string; send_at: string; repeat: Repeat;
  status: 'pending' | 'done' | 'missed'; sent: number; failed: number;
};

const showTime = (d: Date) =>
  `${showDate(toISO(d))} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export default function Messages({ children }: { children: Child[] }) {
  const [items, setItems] = useState<Item[]>([]);
  const [message, setMessage] = useState('');
  const [when, setWhen] = useState(() => {
    const d = new Date();
    d.setHours(18, 0, 0, 0);
    if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
    return d;
  });
  const [repeat, setRepeat] = useState<Repeat>('once');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('scheduled_messages').select('*').order('send_at', { ascending: false }).limit(50);
    if (error) return notify(error.message);
    setItems(data);
  }, []);
  useEffect(() => { load(); }, [load]);

  const refresh = async () => {
    await load();
    scheduleBirthdayNotifications(children).catch((e) => console.warn(e));
  };

  async function save() {
    const text = message.replace(/\s+/g, ' ').trim(); // WhatsApp does not allow new lines here
    if (!text) return notify('Write a message');
    if (when.getTime() <= Date.now()) return notify('Choose a time in the future');
    setBusy(true);
    const { error } = await supabase.from('scheduled_messages').insert({ message: text, send_at: when.toISOString(), repeat });
    setBusy(false);
    if (error) return notify('Could not save: ' + error.message);
    setMessage('');
    await refresh();
  }

  const remove = (id: string) => confirm('Delete this message?', async () => {
    const { error } = await supabase.from('scheduled_messages').delete().eq('id', id);
    if (error) return notify(error.message);
    await refresh();
  });

  async function sendNow(text: string) {
    if (!children.length) return notify('Add a balak first');
    if (!(await SMS.isAvailableAsync())) return notify('This device cannot send SMS');
    await SMS.sendSMSAsync(children.map((c) => c.phone), text);
  }

  return (
    <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
      <Text style={s.title}>Schedule a message</Text>
      <View style={s.card}>
        <Field label="Message to all balak" value={message} onChangeText={setMessage} multiline maxLength={600} />
        <WhenPicker value={when} onChange={setWhen} />
        <Text style={[s.text, { marginBottom: 10 }]}>Selected: {showTime(when)}</Text>
        <View style={[s.row, { marginBottom: 10 }]}>
          <Button outline={repeat !== 'once'} title="Once" onPress={() => setRepeat('once')} />
          <Button outline={repeat !== 'weekly'} title="Every week" onPress={() => setRepeat('weekly')} />
        </View>
        <Text style={[s.soft, { marginBottom: 10 }]}>"Every week" repeats on the same weekday as the date above.</Text>
        <Button title="Schedule" onPress={save} busy={busy} />
      </View>

      {items.map((m) => {
        const at = nextSend(m.send_at, m.repeat);
        return (
          <View key={m.id} style={s.card}>
            <Text style={s.text}>{m.message}</Text>
            <Text style={[s.soft, { marginVertical: 6 }]}>
              {showTime(at)} · {m.repeat === 'weekly' ? 'Every week' : 'Once'} · {m.status}
              {m.sent + m.failed > 0 ? ` · sent ${m.sent}, failed ${m.failed}` : ''}
            </Text>
            <View style={s.row}>
              <Button outline title="Send now by SMS" onPress={() => sendNow(m.message)} />
              <Button outline color={C.bad} title="Delete" onPress={() => remove(m.id)} />
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}
