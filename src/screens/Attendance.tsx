import React, { useEffect, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { showDate, toISO } from "../logic";
import { Child, Role, supabase } from "../supabase";
import { Avatar, Button, C, notify, s } from "../ui";

export default function Attendance({
  children,
  role,
}: {
  children: Child[];
  role: Role;
}) {
  const [date, setDate] = useState(new Date());
  const [marks, setMarks] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const day = toISO(date);
  const admin = role === "admin";

  useEffect(() => {
    let current = true;
    setLoading(true);
    setMarks({});
    supabase
      .from("attendance")
      .select("child_id,present")
      .eq("day", day)
      .limit(5000)
      .then(({ data, error }) => {
        if (!current) return;
        if (error) return notify(error.message); // load न हो तो save बंद रहे
        setMarks(
          Object.fromEntries((data ?? []).map((r) => [r.child_id, r.present])),
        );
        setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [day]);

  const move = (n: number) =>
    setDate(new Date(date.getFullYear(), date.getMonth(), date.getDate() + n));

  async function save() {
    setBusy(true);
    const rows = children.map((c) => ({
      child_id: c.id,
      day,
      present: !!marks[c.id],
    }));
    const { error } = await supabase.from("attendance").upsert(rows);
    setBusy(false);
    notify(
      error ? "Not saved.  " + error.message : "Attendance is saved  ✅",
    );
  }

  const count = children.filter((c) => marks[c.id]).length;

  return (
    <FlatList
      data={children}
      extraData={marks}
      keyExtractor={(c) => c.id}
      contentContainerStyle={s.page}
      ListHeaderComponent={
        <View style={{ marginBottom: 12 }}>
          <View
            style={[
              s.row,
              { justifyContent: "space-between", marginBottom: 8 },
            ]}
          >
            <Button outline title="←" onPress={() => move(-1)} />
            <Text style={s.title}>{showDate(day)}</Text>
            <Button
              outline
              title="→"
              onPress={() => day < toISO(new Date()) && move(1)}
            />
          </View>
          <Text style={s.text}>
            {loading
              ? "Load हो रहा है…"
              : `उपस्थित: ${count} / ${children.length}`}
          </Text>
          {admin && !loading && children.length > 0 && (
            <View style={[s.row, { marginTop: 8 }]}>
              <Button title="Save attendance" onPress={save} busy={busy} />
              <Button
                outline
                title="सब उपस्थित"
                onPress={() =>
                  setMarks(
                    Object.fromEntries(children.map((c) => [c.id, true])),
                  )
                }
              />
            </View>
          )}
        </View>
      }
      renderItem={({ item }) => {
        const here = !!marks[item.id];
        return (
          <Pressable
            disabled={!admin || loading}
            onPress={() => setMarks((m) => ({ ...m, [item.id]: !here }))}
            style={[
              s.card,
              s.row,
              { flexWrap: "nowrap", borderColor: here ? C.good : C.line },
            ]}
          >
            <Avatar url={item.photoUrl} name={item.name} size={44} />
            <Text style={[s.name, { flex: 1 }]}>{item.name}</Text>
            <Text style={{ fontSize: 24 }}>{here ? "✅" : "⬜"}</Text>
          </Pressable>
        );
      }}
    />
  );
}
