import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Button, C, s } from './ui';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const day0 = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

function Chip({ label, on, off, onPress }: { label: string; on?: boolean; off?: boolean; onPress: () => void }) {
  return (
    <Pressable disabled={off} onPress={onPress}
      style={{ width: 60, marginRight: 6, paddingVertical: 8, borderRadius: 10, alignItems: 'center', backgroundColor: on ? C.main : '#FBE7D3' }}>
      <Text style={{ fontWeight: '700', color: on ? '#fff' : off ? C.line : C.ink }}>{label}</Text>
    </Pressable>
  );
}

/** Popup calendar: choose year, month and day by tapping */
export default function DatePopup({ value, min, max, title = 'Choose date', onPick, onClose }: {
  value: Date; min: Date; max: Date; title?: string; onPick: (d: Date) => void; onClose: () => void;
}) {
  const [yr, setYr] = useState(value.getFullYear());
  const [mo, setMo] = useState(value.getMonth());
  const lo = day0(min);
  const hi = day0(max);
  const years = Array.from({ length: hi.getFullYear() - lo.getFullYear() + 1 }, (_, i) => lo.getFullYear() + i);
  const yearScroll = useRef<ScrollView>(null);
  const monthScroll = useRef<ScrollView>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      yearScroll.current?.scrollTo({ x: Math.max(0, (yr - lo.getFullYear()) * 66 - 100), animated: false });
      monthScroll.current?.scrollTo({ x: Math.max(0, mo * 66 - 100), animated: false });
    }, 50);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const pickYear = (y: number) => {
    setYr(y);
    // keep the month inside the allowed range
    const first = y === lo.getFullYear() ? lo.getMonth() : 0;
    const last = y === hi.getFullYear() ? hi.getMonth() : 11;
    setMo((m) => Math.min(Math.max(m, first), last));
  };

  const cells: (number | null)[] = [
    ...Array(new Date(yr, mo, 1).getDay()).fill(null),
    ...Array.from({ length: new Date(yr, mo + 1, 0).getDate() }, (_, i) => i + 1),
  ];

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 20 }}>
        <Pressable style={{ backgroundColor: C.card, borderRadius: 16, padding: 16, width: '100%', maxWidth: 400, alignSelf: 'center' }}>
          <Text style={[s.name, { marginBottom: 8 }]}>📅 {title}</Text>
          <ScrollView ref={yearScroll} horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
            {years.map((y) => <Chip key={y} label={String(y)} on={y === yr} onPress={() => pickYear(y)} />)}
          </ScrollView>
          <ScrollView ref={monthScroll} horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
            {MONTHS.map((n, i) => {
              const off = (yr === lo.getFullYear() && i < lo.getMonth()) || (yr === hi.getFullYear() && i > hi.getMonth());
              return <Chip key={n} label={n} on={i === mo} off={off} onPress={() => setMo(i)} />;
            })}
          </ScrollView>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {DAYS.map((d) => <Text key={d} style={[s.soft, { width: '14.28%', textAlign: 'center' }]}>{d}</Text>)}
            {cells.map((d, i) => {
              const date = d === null ? null : new Date(yr, mo, d);
              const off = !!date && (date < lo || date > hi);
              const on = !!date && date.getTime() === day0(value).getTime();
              return (
                <View key={i} style={{ width: '14.28%', padding: 2 }}>
                  {date && (
                    <Pressable disabled={off} onPress={() => onPick(date)}
                      style={{ minHeight: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.main : 'transparent' }}>
                      <Text style={{ fontSize: 16, fontWeight: '700', color: on ? '#fff' : off ? C.line : C.ink }}>{d}</Text>
                    </Pressable>
                  )}
                </View>
              );
            })}
          </View>
          <View style={{ marginTop: 10 }}><Button outline title="Close" onPress={onClose} /></View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
