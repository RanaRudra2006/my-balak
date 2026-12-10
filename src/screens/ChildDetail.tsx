import React, { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { deleteChild } from "../api";
import { showDate } from "../logic";
import { Child, Role, supabase } from "../supabase";
import { Avatar, Button, C, confirm, ContactButtons, notify, s } from "../ui";

export default function ChildDetail({
  child,
  role,
  onBack,
  onEdit,
  onDeleted,
}: {
  child: Child;
  role: Role;
  onBack: () => void;
  onEdit: () => void;
  onDeleted: () => void;
}) {
  const [history, setHistory] = useState<{ day: string; present: boolean }[]>(
    [],
  );

  useEffect(() => {
    supabase
      .from("attendance")
      .select("day,present")
      .eq("child_id", child.id)
      .order("day", { ascending: false })
      .limit(1000)
      .then(({ data, error }) =>
        error ? notify(error.message) : setHistory(data ?? []),
      );
  }, [child.id]);

  const present = history.filter((h) => h.present).length;

  const remove = () =>
    confirm(`${child.name} delete permanently?`, async () => {
      try {
        await deleteChild(child);
        onDeleted();
      } catch (e: any) {
        notify(e.message);
      }
    });

  return (
    <ScrollView contentContainerStyle={s.page}>
      <Button outline title="← back" onPress={onBack} />
      <View style={[s.card, { alignItems: "center", marginTop: 10, gap: 6 }]}>
        <Avatar url={child.photoUrl} name={child.name} size={120} />
        <Text style={s.title}>{child.name}</Text>
        <Text style={s.text}>🎂 {showDate(child.dob)}</Text>
        <Text style={s.text}>📞 {child.phone}</Text>
        <Text style={[s.text, { textAlign: "center" }]}>
          🏠 {child.address || "—"}
        </Text>
        <ContactButtons phone={child.phone} />
      </View>
      {role === "admin" && (
        <View style={[s.row, { marginBottom: 10 }]}>
          <Button title="Edit" onPress={onEdit} />
          <Button outline color={C.bad} title="Delete" onPress={remove} />
        </View>
      )}
      <View style={s.card}>
        <Text style={s.name}>
          Attendance: {present} / {history.length}
        </Text>
        {history.slice(0, 30).map((h) => (
          <Text
            key={h.day}
            style={[s.text, { color: h.present ? C.good : C.bad }]}
          >
            {showDate(h.day)} — {h.present ? "Present" : "Absent"}
          </Text>
        ))}
      </View>
    </ScrollView>
  );
}
