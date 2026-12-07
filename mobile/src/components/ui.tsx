import { memo, type ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { C, R } from "../theme";

/** `underHeader`: the page sits below a navigation header, which already clears the status bar. */
export function Screen({ children, underHeader }: { children: ReactNode; underHeader?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={s.screen} contentContainerStyle={[s.content, { paddingTop: underHeader ? 12 : insets.top + 12 }]}>
      {children}
    </ScrollView>
  );
}

export const Card = memo(function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
});

export const H1 = ({ children }: { children: ReactNode }) => <Text style={s.h1}>{children}</Text>;
export const H2 = ({ children }: { children: ReactNode }) => <Text style={s.h2}>{children}</Text>;
export const P = ({ children, mute }: { children: ReactNode; mute?: boolean }) => (
  <Text style={[s.p, mute && { color: C.mute }]}>{children}</Text>
);

export function Button({ title, onPress, kind = "primary" }: { title: string; onPress: () => void; kind?: "primary" | "ghost" | "danger" }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [s.btn, kind === "ghost" && s.btnGhost, kind === "danger" && s.btnDanger, pressed && { opacity: 0.7 }]}
    >
      <Text style={[s.btnText, kind === "ghost" && { color: C.accent }]}>{title}</Text>
    </Pressable>
  );
}

export function Loading({ label = "جار التحميل..." }: { label?: string }) {
  return (
    <View style={s.center}>
      <ActivityIndicator color={C.accent} />
      <P mute>{label}</P>
    </View>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Card>
      <P>{message}</P>
      <Button title="أعد المحاولة" onPress={onRetry} kind="ghost" />
    </Card>
  );
}

export const fmtTime = (d: Date | number) =>
  new Date(d).toLocaleTimeString("ar-BH-u-nu-latn", { hour: "numeric", minute: "2-digit" });

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  content: { padding: 16, paddingBottom: 40, gap: 12 },
  card: { backgroundColor: C.card, borderRadius: R.card, padding: 16, gap: 8, borderWidth: 1, borderColor: C.line },
  h1: { color: C.text, fontSize: 24, fontWeight: "700", textAlign: "left" },
  h2: { color: C.text, fontSize: 17, fontWeight: "700", textAlign: "left" },
  p: { color: C.text, fontSize: 15, lineHeight: 24, textAlign: "left" },
  btn: { backgroundColor: C.accent, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 16, alignItems: "center", marginTop: 4 },
  btnGhost: { backgroundColor: "transparent", borderWidth: 1, borderColor: C.accent },
  btnDanger: { backgroundColor: C.bad },
  btnText: { color: "#04121c", fontWeight: "700", fontSize: 15 },
  center: { alignItems: "center", padding: 32, gap: 8 },
});
