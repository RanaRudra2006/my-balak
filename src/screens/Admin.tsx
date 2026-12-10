import React, { useCallback, useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { manageMembers } from "../api";
import { showDate } from "../logic";
import { Child, Role, supabase } from "../supabase";
import { Button, C, confirm, Field, notify, s } from "../ui";

type Member = { user_id: string; email: string; role: Role };
type Log = {
  id: number;
  child_id: string;
  kind: string;
  sent_on: string;
  status: string;
};

export default function Admin({
  children,
  myId,
}: {
  children: Child[];
  myId: string;
}) {
  const [members, setMembers] = useState<Member[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("viewer");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const m = await supabase.from("members").select("*").order("email");
    const l = await supabase
      .from("message_log")
      .select("*")
      .order("id", { ascending: false })
      .limit(30);
    if (m.error || l.error) return notify((m.error ?? l.error)!.message);
    setMembers(m.data);
    setLogs(l.data);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  async function run(body: Record<string, unknown>) {
    setBusy(true);
    try {
      await manageMembers(body);
      setEmail("");
      setPassword("");
      await load();
    } catch (e: any) {
      notify(e.message);
    }
    setBusy(false);
  }

  const nameOf = (id: string) => children.find((c) => c.id === id)?.name ?? "—";

  return (
    <ScrollView
      contentContainerStyle={s.page}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={s.title}>Access Grant</Text>
      <View style={s.card}>
        <Field
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <Field
          label="Password (Minimum 8 characters)"
          value={password}
          onChangeText={setPassword}
          autoCapitalize="none"
        />
        <View style={[s.row, { marginBottom: 10 }]}>
          <Button
            outline={role !== "viewer"}
            title="View Only"
            onPress={() => setRole("viewer")}
          />
          <Button
            outline={role !== "admin"}
            title="Admin"
            onPress={() => setRole("admin")}
          />
        </View>
        <Button
          title="Access Grant"
          busy={busy}
          onPress={() =>
            run({ action: "add", email: email.trim(), password, role })
          }
        />
      </View>

      {members.map((m) => (
        <View
          key={m.user_id}
          style={[s.card, s.row, { justifyContent: "space-between" }]}
        >
          <View>
            <Text style={s.text}>{m.email}</Text>
            <Text style={s.soft}>
              {m.role === "admin" ? "Admin" : "View Only"}
            </Text>
          </View>
          {m.user_id !== myId && (
            <Button
              outline
              color={C.bad}
              title="remove"
              onPress={() =>
                confirm(`${m.email} Remove?`, () =>
                  run({ action: "remove", userId: m.user_id }),
                )
              }
            />
          )}
        </View>
      ))}

      <Text style={[s.title, { marginTop: 14 }]}>Automatic messages</Text>
      {logs.length === 0 && <Text style={s.soft}>No messages sent yet.</Text>}
      {logs.map((l) => (
        <Text
          key={l.id}
          style={[s.text, l.status === "failed" && { color: C.bad }]}
        >
          {showDate(l.sent_on)} · {nameOf(l.child_id)} ·{" "}
          {l.kind === "birthday" ? "Birthday" : "Saturday"} · {l.status}
        </Text>
      ))}
    </ScrollView>
  );
}
