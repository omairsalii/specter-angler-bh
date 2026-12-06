import { Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { C } from "../../theme";
import { usePlace } from "../place";

/** Horizontal chips: the default area plus every saved spot. */
export function PlacePicker() {
  const { place, spots, choose } = usePlace();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.row}>
      <Chip label="البحرين" on={!place.spotId} onPress={() => choose(null)} />
      {spots.map((s) => (
        <Chip key={s.id} label={s.name} on={place.spotId === s.id} onPress={() => choose(s)} />
      ))}
    </ScrollView>
  );
}

const Chip = ({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress} style={[st.chip, on && st.on]}>
    <Text style={[st.t, on && { color: "#04121c" }]}>{label}</Text>
  </Pressable>
);

const st = StyleSheet.create({
  row: { gap: 8, paddingVertical: 2 },
  chip: { borderWidth: 1, borderColor: C.line, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14, backgroundColor: C.card },
  on: { backgroundColor: C.accent, borderColor: C.accent },
  t: { color: C.text, fontWeight: "600" },
});
