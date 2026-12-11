import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { saveChild } from '../api';
import { parseDob, showDate, validPhone } from '../logic';
import { Child } from '../supabase';
import { Avatar, Button, Field, notify, s } from '../ui';

export default function ChildForm({ child, onDone, onCancel }: {
  child: Child | null; onDone: () => void; onCancel: () => void;
}) {
  const [name, setName] = useState(child?.name ?? '');
  const [dob, setDob] = useState(child ? showDate(child.dob) : '');
  const [phone, setPhone] = useState(child?.phone ?? '');
  const [address, setAddress] = useState(child?.address ?? '');
  const [photo, setPhoto] = useState<{ uri: string; base64: string } | null>(null);
  const [busy, setBusy] = useState(false);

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
      <Field label="Birthday (DD/MM/YYYY)" value={dob} onChangeText={setDob} keyboardType="numbers-and-punctuation" placeholder="25/08/2015" />
      <Field label="Contact number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <Field label="Address" value={address} onChangeText={setAddress} multiline />
      <View style={s.row}>
        <Button title="Save" onPress={save} busy={busy} />
        <Button outline title="Cancel" onPress={onCancel} />
      </View>
    </ScrollView>
  );
}
