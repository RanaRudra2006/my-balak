import React from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from "react-native";
import { waNumber } from "./logic";

export const C = {
  bg: "#FFF8EF",
  card: "#FFFFFF",
  ink: "#2B2118",
  soft: "#7A6A5A",
  main: "#C2540A",
  line: "#EADBC8",
  good: "#1F7A45",
  bad: "#B3261E",
};

export function notify(msg: string) {
  if (Platform.OS === "web") window.alert(msg);
  else Alert.alert(msg);
}

export function confirm(msg: string, yes: () => void) {
  if (Platform.OS === "web") {
    if (window.confirm(msg)) yes();
  } else {
    Alert.alert("पक्का?", msg, [
      { text: "No", style: "cancel" },
      { text: "Yes", style: "destructive", onPress: yes },
    ]);
  }
}

export const open = (url: string) =>
  Linking.openURL(url).catch(() => notify("Unable to open "));

export function Button({
  title,
  onPress,
  color = C.main,
  outline,
  busy,
}: {
  title: string;
  onPress: () => void;
  color?: string;
  outline?: boolean;
  busy?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={busy}
      onPress={onPress}
      style={[
        s.btn,
        {
          borderColor: color,
          backgroundColor: outline ? "transparent" : color,
        },
        busy && { opacity: 0.6 },
      ]}
    >
      {busy ? (
        <ActivityIndicator color={outline ? color : "#fff"} />
      ) : (
        <Text style={[s.btnText, { color: outline ? color : "#fff" }]}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        placeholderTextColor="#B0A090"
        {...props}
        style={[
          s.input,
          props.multiline && { minHeight: 80, textAlignVertical: "top" },
        ]}
      />
    </View>
  );
}

export function Avatar({
  url,
  name,
  size = 56,
}: {
  url?: string;
  name: string;
  size?: number;
}) {
  const shape = { width: size, height: size, borderRadius: size / 2 };
  return url ? (
    <Image source={{ uri: url }} style={shape} />
  ) : (
    <View style={[shape, s.initial]}>
      <Text style={{ fontSize: size * 0.4, color: C.main, fontWeight: "700" }}>
        {name.trim().charAt(0)}
      </Text>
    </View>
  );
}

export function ContactButtons({ phone }: { phone: string }) {
  return (
    <View style={s.row}>
      <Button outline title="📞 Call" onPress={() => open(`tel:${phone}`)} />
      <Button
        outline
        color={C.good}
        title="WhatsApp"
        onPress={() => open(`https://wa.me/${waNumber(phone)}`)}
      />
      <Button outline title="SMS" onPress={() => open(`sms:${phone}`)} />
    </View>
  );
}

export const s = StyleSheet.create({
  page: {
    padding: 16,
    paddingBottom: 40,
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
  },
  card: {
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: C.line,
  },
  row: { flexDirection: "row", gap: 8, flexWrap: "wrap", alignItems: "center" },
  title: { fontSize: 22, fontWeight: "800", color: C.ink, marginBottom: 12 },
  name: { fontSize: 17, fontWeight: "700", color: C.ink },
  text: { fontSize: 15, color: C.ink },
  soft: { fontSize: 13, color: C.soft },
  label: { fontSize: 13, color: C.soft, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    backgroundColor: "#fff",
    color: C.ink,
  },
  btn: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
  },
  btnText: { fontSize: 15, fontWeight: "700" },
  initial: {
    backgroundColor: "#FBE7D3",
    alignItems: "center",
    justifyContent: "center",
  },
});
