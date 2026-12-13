import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { showDate, toISO } from '../logic';
import { Child, Role, supabase } from '../supabase';
import DatePopup from '../DatePopup';
import { Avatar, Button, C, notify, s } from '../ui';

export default function Attendance({ children, role }: { children: Child[]; role: Role }) {
  const [date, setDate] = useState(new Date());
  const [marks, setMarks] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [popup, setPopup] = useState(false);
  const day = toISO(date);
  const admin = role === 'admin';

  useEffect(() => {
    let current = true;
    setLoading(true);
    setMarks({});
    supabase.from('attendance').select('child_id,present').eq('day', day).limit(5000).then(({ data, error }) => {
      if (!current) return;
      if (error) return notify(error.message); // keep Save disabled if loading failed
      setMarks(Object.fromEntries((data ?? []).map((r) => [r.child_id, r.present])));
      setLoading(false);
    });
    return () => { current = false; };
  }, [day]);

  async function save() {
    setBusy(true);
    const rows = children.map((c) => ({ child_id: c.id, day, present: !!marks[c.id] }));
    const { error } = await supabase.from('attendance').upsert(rows);
    setBusy(false);
    notify(error ? 'Could not save: ' + error.message : 'Attendance saved ✅');
  }

  const count = children.filter((c) => marks[c.id]).length;

  return (
    <FlatList
      data={children}
      extraData={marks}
      keyExtractor={(c) => c.id}
      contentContainerStyle={s.page}
      ListHeaderComponent={
        <View style={{ marginBottom: 12 }}>
          <Pressable onPress={() => setPopup(true)} style={[s.card, s.row, { justifyContent: 'space-between' }]}>
            <Text style={[s.title, { marginBottom: 0 }]}>📅 {showDate(day)}</Text>
            <Text style={{ color: C.main, fontWeight: '700' }}>Change ▾</Text>
          </Pressable>
          {popup && (
            <DatePopup value={date} min={new Date(2020, 0, 1)} max={new Date()} title="Attendance date"
              onClose={() => setPopup(false)} onPick={(d) => { setDate(d); setPopup(false); }} />
          )}
          <Text style={s.text}>{loading ? 'Loading…' : `Present: ${count} / ${children.length}`}</Text>
          {admin && !loading && children.length > 0 && (
            <View style={[s.row, { marginTop: 8 }]}>
              <Button title="Save attendance" onPress={save} busy={busy} />
              <Button outline title="All present" onPress={() => setMarks(Object.fromEntries(children.map((c) => [c.id, true])))} />
            </View>
          )}
        </View>
      }
      renderItem={({ item }) => {
        const here = !!marks[item.id];
        return (
          <Pressable
            disabled={!admin || loading}
            onPress={() => setMarks((m) => ({ ...m, [item.id]: !here }))}
            style={[s.card, s.row, { flexWrap: 'nowrap', borderColor: here ? C.good : C.line }]}
          >
            <Avatar url={item.photoUrl} name={item.name} size={44} />
            <Text style={[s.name, { flex: 1 }]}>{item.name}</Text>
            <Text style={{ fontSize: 24 }}>{here ? '✅' : '⬜'}</Text>
          </Pressable>
        );
      }}
    />
  );
}
