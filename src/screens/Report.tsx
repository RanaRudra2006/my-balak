import React, { useEffect, useState } from 'react';
import { FlatList, Modal, Platform, Pressable, ScrollView, Share, Text, View } from 'react-native';
import { Child, supabase } from '../supabase';
import { Avatar, Button, C, notify, s } from '../ui';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const pad = (n: number) => String(n).padStart(2, '0');
const first = (y: number, m: number) => `${y}-${pad(m + 1)}-01`;

function MonthPopup({ year, month, onPick, onClose }: {
  year: number; month: number; onPick: (y: number, m: number) => void; onClose: () => void;
}) {
  const now = new Date();
  const [yr, setYr] = useState(year);
  const years = Array.from({ length: 6 }, (_, i) => now.getFullYear() - i);
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 24 }}>
        <Pressable style={{ backgroundColor: C.card, borderRadius: 16, padding: 16, width: '100%', maxWidth: 400, alignSelf: 'center' }}>
          <Text style={[s.name, { marginBottom: 8 }]}>📅 Choose month</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
            {years.map((v) => (
              <Pressable key={v} onPress={() => setYr(v)}
                style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, marginRight: 6, backgroundColor: v === yr ? C.main : '#FBE7D3' }}>
                <Text style={{ fontWeight: '700', color: v === yr ? '#fff' : C.ink }}>{v}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {MONTHS.map((name, i) => {
              const future = yr === now.getFullYear() && i > now.getMonth();
              const on = yr === year && i === month;
              return (
                <View key={name} style={{ width: '33.33%', padding: 4 }}>
                  <Pressable disabled={future} onPress={() => onPick(yr, i)}
                    style={{ paddingVertical: 12, borderRadius: 10, alignItems: 'center', backgroundColor: on ? C.main : 'transparent', borderWidth: 1, borderColor: C.line }}>
                    <Text style={{ fontWeight: '700', color: on ? '#fff' : future ? C.line : C.ink }}>{name.slice(0, 3)}</Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
          <View style={{ marginTop: 12 }}><Button outline title="Close" onPress={onClose} /></View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

type Row = { child: Child; present: number; total: number };

export default function Report({ children }: { children: Child[] }) {
  const now = new Date();
  const [y, setY] = useState(now.getFullYear());
  const [m, setM] = useState(now.getMonth());
  const [rows, setRows] = useState<Row[]>([]);
  const [classDays, setClassDays] = useState(0);
  const [loading, setLoading] = useState(true);
  const [popup, setPopup] = useState(false);

  useEffect(() => {
    let current = true;
    setLoading(true);
    (async () => {
      const next = m === 11 ? first(y + 1, 0) : first(y, m + 1);
      const all: { child_id: string; day: string; present: boolean }[] = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await supabase.from('attendance').select('child_id,day,present')
          .gte('day', first(y, m)).lt('day', next).order('day').order('child_id').range(from, from + 999);
        if (error) throw error;
        all.push(...data);
        if (data.length < 1000) break;
      }
      if (!current) return;
      const stat = new Map<string, { present: number; total: number }>();
      for (const a of all) {
        const x = stat.get(a.child_id) ?? { present: 0, total: 0 };
        x.total++;
        if (a.present) x.present++;
        stat.set(a.child_id, x);
      }
      setClassDays(new Set(all.map((a) => a.day)).size);
      setRows(children.map((child) => ({ child, ...(stat.get(child.id) ?? { present: 0, total: 0 }) })));
      setLoading(false);
    })().catch((e) => { if (current) { notify(e.message); setLoading(false); } });
    return () => { current = false; };
  }, [y, m, children]);

  const pct = (r: Row) => (r.total ? Math.round((r.present / r.total) * 100) : null);
  const title = `${MONTHS[m]} ${y}`;

  const share = () => {
    const lines = rows.map((r) => `${r.child.name}: ${r.present}/${r.total}${pct(r) === null ? '' : ` (${pct(r)}%)`}`);
    Share.share({ message: `Attendance report - ${title}\nClass days: ${classDays}\n\n${lines.join('\n')}` }).catch(() => {});
  };

  return (
    <FlatList
      data={rows}
      keyExtractor={(r) => r.child.id}
      contentContainerStyle={s.page}
      ListHeaderComponent={
        <View style={{ marginBottom: 12 }}>
          <Pressable onPress={() => setPopup(true)} style={[s.card, s.row, { justifyContent: 'space-between' }]}>
            <Text style={[s.title, { marginBottom: 0 }]}>📅 {title}</Text>
            <Text style={{ color: C.main, fontWeight: '700' }}>Change ▾</Text>
          </Pressable>
          {popup && <MonthPopup year={y} month={m} onClose={() => setPopup(false)}
            onPick={(ny, nm) => { setY(ny); setM(nm); setPopup(false); }} />}
          <Text style={s.text}>{loading ? 'Loading…' : `Class days: ${classDays}`}</Text>
          {!loading && classDays === 0 && <Text style={s.soft}>No attendance saved in this month.</Text>}
          {Platform.OS !== 'web' && !loading && classDays > 0 && (
            <View style={{ marginTop: 8 }}><Button outline title="Share report" onPress={share} /></View>
          )}
        </View>
      }
      renderItem={({ item }) => {
        const p = pct(item);
        return (
          <View style={[s.card, s.row, { flexWrap: 'nowrap' }]}>
            <Avatar url={item.child.photoUrl} name={item.child.name} size={40} />
            <View style={{ flex: 1 }}>
              <Text style={s.name}>{item.child.name}</Text>
              <Text style={s.soft}>Present {item.present} · Absent {item.total - item.present}</Text>
            </View>
            <Text style={{ fontSize: 18, fontWeight: '800', color: p === null ? C.soft : p >= 75 ? C.good : p >= 50 ? C.main : C.bad }}>
              {p === null ? '—' : `${p}%`}
            </Text>
          </View>
        );
      }}
    />
  );
}
