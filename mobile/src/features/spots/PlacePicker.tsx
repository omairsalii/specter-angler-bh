import { Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { C, F } from "../../theme";
import { usePlace } from "../place";
import { tap } from "../../components/ui";

/** Horizontal chips: the default area plus every saved spot. */
export function PlacePicker() {
  const { place, spots, choose, country } = usePlace();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.row}>
      <Chip label={country.name} on={!place.spotId} onPress={() => choose(null)} />
      {spots.map((s) => (
        <Chip key={s.id} label={s.name} on={place.spotId === s.id} onPress={() => choose(s)} />
      ))}
    </ScrollView>
  );
}

const Chip = ({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { tap(); onPress(); }} style={[st.chip, on && st.on]}>
    <Text style={[st.t, on && { color: C.onAccent }]}>{label}</Text>
  </Pressable>
);

const st = StyleSheet.create({
  row: { gap: 8, paddingVertical: 2 },
  chip: { borderWidth: 1, borderColor: C.line, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14, backgroundColor: C.card },
  on: { backgroundColor: C.accent, borderColor: C.accent },
  t: { color: C.text, fontFamily: F.semi },
});
