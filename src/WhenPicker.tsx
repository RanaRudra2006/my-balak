import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import DatePopup from './DatePopup';
import { showDate, toISO } from './logic';
import { C, s } from './ui';

function Tap({ label, onPress, on }: { label: string; onPress: () => void; on?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={{ minWidth: 44, minHeight: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.main : 'transparent' }}>
      <Text style={{ fontSize: 16, fontWeight: '700', color: on ? '#fff' : C.ink }}>{label}</Text>
    </Pressable>
  );
}

/** Date from a popup calendar, time by tapping + / - */
export default function WhenPicker({ value, onChange }: { value: Date; onChange: (d: Date) => void }) {
  const [open, setOpen] = useState(false);
  const hour = value.getHours();
  const minute = value.getMinutes();
  const setTime = (h: number, min: number) =>
    onChange(new Date(value.getFullYear(), value.getMonth(), value.getDate(), h, min));
  const stepHour = (n: number) => setTime((hour >= 12 ? 12 : 0) + ((hour % 12) + n + 12) % 12, minute);
  const stepMinute = (n: number) => setTime(hour, (minute + n + 60) % 60);

  const now = new Date();
  const max = new Date(now.getFullYear() + 3, 11, 31);

  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={s.label}>Date</Text>
      <Pressable onPress={() => setOpen(true)} style={[s.input, s.row, { justifyContent: 'space-between' }]}>
        <Text style={s.text}>📅 {showDate(toISO(value))}</Text>
        <Text style={{ color: C.main, fontWeight: '700' }}>Change ▾</Text>
      </Pressable>
      {open && (
        <DatePopup value={value} min={now} max={max} title="Choose date" onClose={() => setOpen(false)}
          onPick={(d) => { onChange(new Date(d.getFullYear(), d.getMonth(), d.getDate(), hour, minute)); setOpen(false); }} />
      )}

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
