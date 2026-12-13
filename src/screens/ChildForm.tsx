import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { saveChild } from '../api';
import { parseDob, showDate, toISO, validPhone } from '../logic';
import { Child } from '../supabase';
import DatePopup from '../DatePopup';
import { Avatar, Button, C, Field, notify, s } from '../ui';

export default function ChildForm({ child, onDone, onCancel }: {
  child: Child | null; onDone: () => void; onCancel: () => void;
}) {
  const [name, setName] = useState(child?.name ?? '');
  const [dob, setDob] = useState(child ? showDate(child.dob) : '');
  const [phone, setPhone] = useState(child?.phone ?? '');
  const [address, setAddress] = useState(child?.address ?? '');
  const [photo, setPhoto] = useState<{ uri: string; base64: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [popup, setPopup] = useState(false);

  const parsed = parseDob(dob);
  const dobDate = parsed ? new Date(+parsed.slice(0, 4), +parsed.slice(5, 7) - 1, +parsed.slice(8, 10)) : null;

  async function pickPhoto() {
    const r = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.4, base64: true,
    });
    const a = r.canceled ? null : r.assets[0];
    if (a?.base64) setPhoto({ uri: a.uri, base64: a.base64 });
  }

  async function save() {
    const iso = parseDob(dob);
    if (!name.trim()) return notify('Enter the name');
    if (!iso) return notify('Write the birthday like this: 25/08/2015');
    if (!validPhone(phone)) return notify('Enter a valid contact number (10 digits)');
    setBusy(true);
    try {
      await saveChild(
        { name: name.trim(), dob: iso, phone: phone.trim(), address: address.trim() },
        child,
        photo?.base64 ?? null,
      );
      onDone();
    } catch (e: any) {
      notify('Could not save: ' + e.message);
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
      <Text style={s.title}>{child ? 'Edit balak' : 'New balak'}</Text>
      <View style={[s.row, { marginBottom: 14 }]}>
        <Avatar url={photo?.uri ?? child?.photoUrl} name={name || '?'} size={88} />
        <Button outline title="Choose photo" onPress={pickPhoto} />
      </View>
      <Field label="Name" value={name} onChangeText={setName} />
      <Text style={s.label}>Birthday</Text>
      <Pressable onPress={() => setPopup(true)} style={[s.input, s.row, { justifyContent: 'space-between', marginBottom: 12 }]}>
        <Text style={[s.text, !dob && { color: '#B0A090' }]}>📅 {dob || 'Choose birthday'}</Text>
        <Text style={{ color: C.main, fontWeight: '700' }}>Change ▾</Text>
      </Pressable>
      {popup && (
        <DatePopup value={dobDate ?? new Date(2015, 0, 1)} min={new Date(1990, 0, 1)} max={new Date()} title="Birthday"
          onClose={() => setPopup(false)} onPick={(d) => { setDob(showDate(toISO(d))); setPopup(false); }} />
      )}
      <Field label="Contact number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <Field label="Address" value={address} onChangeText={setAddress} multiline />
      <View style={s.row}>
        <Button title="Save" onPress={save} busy={busy} />
        <Button outline title="Cancel" onPress={onCancel} />
      </View>
    </ScrollView>
  );
}
