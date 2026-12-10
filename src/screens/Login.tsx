import React, { useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { supabase } from '../supabase';
import { Button, Field, notify, s } from '../ui';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  async function login() {
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) notify('Login नहीं हुआ: ' + error.message);
  }

  return (
    <ScrollView contentContainerStyle={[s.page, { flexGrow: 1, justifyContent: 'center' }]} keyboardShouldPersistTaps="handled">
      <Text style={s.title}>🙏 बालक मंडल</Text>
      <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry onSubmitEditing={login} />
      <Button title="Login" onPress={login} busy={busy} />
      <Text style={[s.soft, { marginTop: 12 }]}>Access सिर्फ admin दे सकता है।</Text>
    </ScrollView>
  );
}
