import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { C, s } from './ui';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function Tap({ label, onPress, on, off }: { label: string; onPress: () => void; on?: boolean; off?: boolean }) {
  return (
    <Pressable accessibilityRole="button" disabled={off} onPress={onPress}
      style={{ minWidth: 44, minHeight: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.main : 'transparent' }}>
      <Text style={{ fontSize: 16, fontWeight: '700', color: on ? '#fff' : off ? C.line : C.ink }}>{label}</Text>
    </Pressable>
  );
}

/** Pick date and time by tapping only */
export default function WhenPicker({ value, onChange }: { value: Date; onChange: (d: Date) => void }) {
  const [month, setMonth] = useState(new Date(value.getFullYear(), value.getMonth(), 1));
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const year = month.getFullYear();
  const m = month.getMonth();
  const cells: (number | null)[] = [
    ...Array(month.getDay()).fill(null),
    ...Array.from({ length: new Date(year, m + 1, 0).getDate() }, (_, i) => i + 1),
  ];

  const hour = value.getHours();
  const minute = value.getMinutes();
  const setTime = (h: number, min: number) =>
    onChange(new Date(value.getFullYear(), value.getMonth(), value.getDate(), h, min));
  // hour moves inside the same AM/PM half
  const stepHour = (n: number) => setTime((hour >= 12 ? 12 : 0) + ((hour % 12) + n + 12) % 12, minute);
  const stepMinute = (n: number) => setTime(hour, (minute + n + 60) % 60);

  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={s.label}>Date</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Tap label="‹" onPress={() => setMonth(new Date(year, m - 1, 1))} off={month <= today} />
        <Text style={s.name}>{MONTHS[m]} {year}</Text>
        <Tap label="›" onPress={() => setMonth(new Date(year, m + 1, 1))} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {DAYS.map((d) => (
          <Text key={d} style={[s.soft, { width: '14.28%', textAlign: 'center' }]}>{d}</Text>
        ))}
        {cells.map((d, i) => (
          <View key={i} style={{ width: '14.28%', alignItems: 'stretch' }}>
            {d !== null && (
              <Tap label={String(d)}
                off={new Date(year, m, d) < today}
                on={value.getFullYear() === year && value.getMonth() === m && value.getDate() === d}
                onPress={() => onChange(new Date(year, m, d, hour, minute))} />
            )}
          </View>
        ))}
      </View>

      <Text style={[s.label, { marginTop: 10 }]}>Time</Text>
      <View style={[s.row, { justifyContent: 'center' }]}>
        <Tap label="−" onPress={() => stepHour(-1)} />
        <Text style={s.title}>{String(hour % 12 || 12).padStart(2, '0')}</Text>
        <Tap label="+" onPress={() => stepHour(1)} />
        <Text style={s.title}>:</Text>
        <Tap label="−" onPress={() => stepMinute(-5)} />
        <Text style={s.title}>{String(minute).padStart(2, '0')}</Text>
        <Tap label="+" onPress={() => stepMinute(5)} />
      </View>
      <View style={[s.row, { justifyContent: 'center' }]}>
        <Tap label="AM" on={hour < 12} onPress={() => setTime(hour % 12, minute)} />
        <Tap label="PM" on={hour >= 12} onPress={() => setTime((hour % 12) + 12, minute)} />
      </View>
    </View>
  );
}
