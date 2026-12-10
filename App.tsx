import type { Session } from "@supabase/supabase-js";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  Platform,
  Pressable,
  StatusBar,
  Text,
  View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { loadChildren } from "./src/api";
import {
  cancelBirthdayNotifications,
  scheduleBirthdayNotifications,
} from "./src/notifications";
import Admin from "./src/screens/Admin";
import Attendance from "./src/screens/Attendance";
import ChildDetail from "./src/screens/ChildDetail";
import ChildForm from "./src/screens/ChildForm";
import Dashboard from "./src/screens/Dashboard";
import Login from "./src/screens/Login";
import { Child, Role, supabase } from "./src/supabase";
import { Button, C, notify, s } from "./src/ui";

type Tab = "home" | "attendance" | "admin";
type View_ =
  | { name: "list" }
  | { name: "detail"; child: Child }
  | { name: "form"; child: Child | null };

function Main({ userId }: { userId: string }) {
  const [role, setRole] = useState<Role | null | undefined>(undefined);
  const [children, setChildren] = useState<Child[]>([]);
  const [tab, setTab] = useState<Tab>("home");
  const [view, setView] = useState<View_>({ name: "list" });
  const [refreshing, setRefreshing] = useState(false);

  const reload = useCallback(async () => {
    setRefreshing(true);
    try {
      const me = await supabase
        .from("members")
        .select("role")
        .eq("user_id", userId)
        .maybeSingle();
      if (me.error) throw me.error;
      setRole((me.data?.role as Role) ?? null);
      if (me.data) {
        const list = await loadChildren();
        setChildren(list);
        scheduleBirthdayNotifications(list).catch((e) => console.warn(e));
      }
    } catch (e: any) {
      notify("Data is not loaded: " + e.message);
    }
    setRefreshing(false);
  }, [userId]);
  useEffect(() => {
    reload();
  }, [reload]);

  // Android का back button
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (view.name === "list") return false;
      setView({ name: "list" });
      return true;
    });
    return () => sub.remove();
  }, [view.name]);

  const logout = async () => {
    await cancelBirthdayNotifications();
    await supabase.auth.signOut();
  };

  if (role === undefined) {
    return (
      <View style={{ flex: 1, justifyContent: "center", gap: 16, padding: 24 }}>
        <ActivityIndicator color={C.main} />
        <Button outline title="Try again" onPress={reload} />
        <Button outline title="Logout" onPress={logout} />
      </View>
    );
  }
  if (role === null) {
    return (
      <View style={[s.page, { flex: 1, justifyContent: "center" }]}>
        <Text style={[s.text, { marginBottom: 12 }]}>
          You don't have access। contect to Admin
        </Text>
        <Button title="Logout" onPress={logout} />
      </View>
    );
  }

  const done = () => {
    setView({ name: "list" });
    reload();
  };

  let body;
  if (view.name === "form") {
    body = (
      <ChildForm
        child={view.child}
        onDone={done}
        onCancel={() => setView({ name: "list" })}
      />
    );
  } else if (view.name === "detail") {
    body = (
      <ChildDetail
        child={view.child}
        role={role}
        onBack={() => setView({ name: "list" })}
        onEdit={() => setView({ name: "form", child: view.child })}
        onDeleted={done}
      />
    );
  } else if (tab === "attendance") {
    body = <Attendance children={children} role={role} />;
  } else if (tab === "admin" && role === "admin") {
    body = <Admin children={children} myId={userId} />;
  } else {
    body = (
      <Dashboard
        children={children}
        role={role}
        refreshing={refreshing}
        onRefresh={reload}
        onOpen={(child) => setView({ name: "detail", child })}
        onAdd={() => setView({ name: "form", child: null })}
      />
    );
  }

  const tabs: [Tab, string][] = [
    ["home", "🏠 Dashboard"],
    ["attendance", "✅ Attendance"],
  ];
  if (role === "admin") tabs.push(["admin", "⚙️ Admin"]);

  return (
    <View style={{ flex: 1 }}>
      <View
        style={[
          s.row,
          {
            justifyContent: "space-between",
            paddingHorizontal: 16,
            paddingVertical: 8,
          },
        ]}
      >
        <Text style={s.name}>
          Bal Mandal · {role === "admin" ? "Admin panel" : "General panel"}
        </Text>
        <Text style={{ color: C.main, fontWeight: "700" }} onPress={logout}>
          Logout
        </Text>
      </View>
      <View style={{ flex: 1 }}>{body}</View>
      <View
        style={{
          flexDirection: "row",
          borderTopWidth: 1,
          borderColor: C.line,
          backgroundColor: C.card,
        }}
      >
        {tabs.map(([key, label]) => (
          <Pressable
            key={key}
            style={{ flex: 1, padding: 14, alignItems: "center" }}
            onPress={() => {
              setTab(key);
              setView({ name: "list" });
            }}
          >
            <Text
              style={{
                color: tab === key ? C.main : C.soft,
                fontWeight: "700",
              }}
            >
              {label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, next) =>
      setSession(next),
    );
    return () => data.subscription.unsubscribe();
  }, []);

  // Web से "Add to Home screen" के लिए
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const link = document.createElement("link");
    link.rel = "manifest";
    link.href = "/manifest.json";
    document.head.appendChild(link);
    document.title = "Bal Mandal";
  }, []);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
        <StatusBar barStyle="dark-content" />
        {session === undefined ? (
          <ActivityIndicator style={{ flex: 1 }} color={C.main} />
        ) : session ? (
          <Main key={session.user.id} userId={session.user.id} />
        ) : (
          <Login />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
