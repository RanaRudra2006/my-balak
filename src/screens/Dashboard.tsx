import * as SMS from 'expo-sms';
import React, { useState } from 'react';
import { FlatList, Pressable, RefreshControl, Text, TextInput, View } from 'react-native';
import { daysToBirthday, showDate } from '../logic';
import { Child, Role } from '../supabase';
import { Avatar, Button, C, ContactButtons, notify, s } from '../ui';

export default function Dashboard({ children, role, refreshing, onRefresh, onOpen, onAdd }: {
  children: Child[]; role: Role; refreshing: boolean;
  onRefresh: () => void; onOpen: (c: Child) => void; onAdd: () => void;
}) {
  const [q, setQ] = useState('');
  const list = children.filter((c) => (c.name + ' ' + c.phone).toLowerCase().includes(q.trim().toLowerCase()));
  const soon = children
    .map((c) => ({ c, n: daysToBirthday(c.dob) }))
    .filter((x) => x.n <= 7)
    .sort((a, b) => a.n - b.n);

  async function smsAll() {
    if (!(await SMS.isAvailableAsync())) return notify('This device cannot send SMS');
    await SMS.sendSMSAsync(list.map((c) => c.phone), '');
  }

  const header = (
    <View>
      <Text style={s.title}>Total balak: {children.length}</Text>
      {soon.length > 0 && (
        <View style={[s.card, { borderColor: C.main }]}>
          <Text style={s.name}>🎂 Upcoming birthdays</Text>
          {soon.map(({ c, n }) => (
            <Text key={c.id} style={s.text} onPress={() => onOpen(c)}>
              {c.name} — {n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `in ${n} days`}
            </Text>
          ))}
        </View>
      )}
      <TextInput style={[s.input, { marginBottom: 10 }]} placeholder="Search by name or number" value={q} onChangeText={setQ} />
      <View style={[s.row, { marginBottom: 12 }]}>
        {role === 'admin' && <Button title="+ Add balak" onPress={onAdd} />}
        {list.length > 0 && <Button outline title={`SMS all (${list.length})`} onPress={smsAll} />}
      </View>
    </View>
  );

  return (
    <FlatList
      data={list}
      keyExtractor={(c) => c.id}
      contentContainerStyle={s.page}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      ListHeaderComponent={header}
      ListEmptyComponent={<Text style={s.soft}>No balak found.</Text>}
      renderItem={({ item }) => (
        <View style={s.card}>
          <Pressable style={[s.row, { marginBottom: 10, flexWrap: 'nowrap' }]} onPress={() => onOpen(item)}>
            <Avatar url={item.photoUrl} name={item.name} />
            <View style={{ flex: 1 }}>
              <Text style={s.name}>{item.name}</Text>
              <Text style={s.soft}>🎂 {showDate(item.dob)} · {item.phone}</Text>
            </View>
          </Pressable>
          <ContactButtons phone={item.phone} />
        </View>
      )}
    />
  );
}
