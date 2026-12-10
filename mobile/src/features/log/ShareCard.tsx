// A picture of the catch to post: the photo (or the country's sea scene), the fish, the place,
import { BRAND } from "../../lib/config";
// the day's conditions and the app mark. Rendered off the normal flow, then captured as an image.
import React, { useRef, useState } from "react";
import { Image, Modal, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { captureRef } from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import { Button } from "../../components/ui";
import { LogoMark } from "../../components/Logo";
import { fishName, label } from "../../core/catalog";
import type { Trip } from "../../lib/local";
import { F } from "../../theme";
import { usePlace } from "../place";
import { HeroScene } from "../scene/HeroScene";
import { LOCALE, tt } from "../../i18n";

const W = 320, H = 400;
const day = (t: number) => new Date(t).toLocaleDateString(LOCALE, { day: "numeric", month: "long", year: "numeric" });

export function ShareCard({ trip, onClose }: { trip: Trip; onClose: () => void }) {
  const ref = useRef<React.ComponentRef<typeof View>>(null);
  const { country } = usePlace();
  const [busy, setBusy] = useState(false);
  const c = trip.conditions;
  const photo = trip.photos[0];

  const share = async () => {
    if (Platform.OS === "web") return;
    setBusy(true);
    try {
      const uri = await captureRef(ref as never, { format: "jpg", quality: 0.92, width: 1080, height: 1350 });
      await Sharing.shareAsync(uri, { mimeType: "image/jpeg", dialogTitle: tt("شارك صيدتك") });
    } catch {
      /* closed or not available */
    }
    setBusy(false);
  };

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={st.back}>
        <View ref={ref} collapsable={false} style={st.card}>
          {photo ? (
            <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          ) : (
            <View style={StyleSheet.absoluteFill}>
              <HeroScene country={country.id} phase="dusk" height={H} />
            </View>
          )}
          <View style={st.shade} />
          <View style={st.top}>
            <LogoMark size={34} />
            <Text style={st.brand}>{BRAND}</Text>
          </View>
          <View style={st.bottom}>
            <Text style={st.fish}>{trip.fish ? `${fishName(trip.fish)}${trip.count > 1 ? ` × ${trip.count}` : ""}` : tt("يوم على البحر")}</Text>
            <Text style={st.place}>{label(trip.spotName)} · {day(trip.at)}</Text>
            <Text style={st.meta}>
              {label(trip.lure)} · {label(trip.color)}
              {c ? tt(" · {0} · ريح {1} كم/س", label(c.tideState), c.wind != null ? Math.round(c.wind) : "—") : ""}
            </Text>
          </View>
        </View>
        <View style={st.actions}>
          {Platform.OS !== "web" ? <Button title={busy ? tt("أجهز الصورة...") : tt("شارك الصورة")} onPress={share} /> : <Text style={st.meta}>{tt("المشاركة تعمل في تطبيق الجوال.")}</Text>}
          <Pressable onPress={onClose} accessibilityRole="button" style={{ alignSelf: "center", padding: 10 }}>
            <Text style={st.close}>{tt("إغلاق")}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  back: { flex: 1, backgroundColor: "rgba(0,0,0,0.75)", alignItems: "center", justifyContent: "center", gap: 16, padding: 20 },
  card: { width: W, height: H, borderRadius: 24, overflow: "hidden", backgroundColor: "#06121a" },
  shade: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.18)" },
  top: { position: "absolute", top: 16, left: 16, right: 16, flexDirection: "row", alignItems: "center", gap: 8 },
  brand: { color: "#fdf6ea", fontFamily: F.display, fontSize: 16, textShadowColor: "rgba(0,0,0,0.5)", textShadowRadius: 6 },
  bottom: { position: "absolute", left: 0, right: 0, bottom: 0, padding: 18, backgroundColor: "rgba(6,18,26,0.62)", gap: 4 },
  fish: { color: "#f3dca8", fontFamily: F.display, fontSize: 28, lineHeight: 40, textAlign: "left" },
  place: { color: "#fdf6ea", fontFamily: F.semi, fontSize: 14, textAlign: "left" },
  meta: { color: "rgba(253,246,234,0.85)", fontFamily: F.reg, fontSize: 12, textAlign: "left" },
  actions: { width: W, gap: 4 },
  close: { color: "#fdf6ea", fontFamily: F.semi, fontSize: 15 },
});
