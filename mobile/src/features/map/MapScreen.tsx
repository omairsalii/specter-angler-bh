import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Linking, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, Vibration, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Button } from "../../components/ui";
import { spotsStore } from "../../lib/local";
import { tideModelFor } from "../../core/tide";
import { cardinal, crossTrack, drivingUrl, etaMinutes, fmtDistance, fmtDM, fmtDuration, guidance, xteText } from "../../core/nav";
import { CRUISE_KN } from "../../core/route";
import { CRAFT_NAME, type Craft } from "../../core/safety";
import { LEG_ICON, crossesLand, edgeIndex, lineSamples, needsLaunch, planLegs, type End, type Leg, type Pt } from "../../core/plan";
import type { LatLng } from "../../core/geo";
import { C, F } from "../../theme";
import { usePlace } from "../place";
import SpotMap from "./SpotMap";
import type { SpotMapHandle } from "./mapConfig";
import { RouteCard } from "./RouteCard";
import { useMyLocation } from "./useMyLocation";

const SEA_CRAFTS: Craft[] = ["jetski", "boat", "yacht", "kayak"];
const CRAFT_WITH: Record<Craft, string> = { shore: "", jetski: "بالجتسكي", boat: "بالقارب", yacht: "باليخت", kayak: "بالكاياك" };

type Plan = {
  dest: Pt;
  /** null = from my location */
  start: Pt | null;
  startLand: boolean | null;
  destLand: boolean | null;
  /** The angler corrected our guess: do not overwrite it. */
  fixed: { start?: boolean; dest?: boolean; launch?: boolean };
  launch: Pt | null;
  overLand: boolean;
  checking: boolean;
};
type Trip = { legs: Leg[]; i: number; launch: Pt | null; mob?: boolean };

export function MapScreen() {
  const insets = useSafeAreaInsets();
  const { spots, place, choose, reloadSpots, craft, setCraft, country } = usePlace();
  const loc = useMyLocation();
  const mapRef = useRef<SpotMapHandle>(null);
  const [pending, setPending] = useState<LatLng | null>(null);
  const [selected, setSelected] = useState<string | undefined>(place.spotId);
  const [name, setName] = useState("");
  const [seamarks, setSeamarks] = useState(true);
  const [depth, setDepth] = useState(false);
  const [focus, setFocus] = useState<{ lat: number; lng: number; key: string; zoom?: number } | null>(null);
  const [fit, setFit] = useState<{ a: LatLng; b: LatLng; key: string } | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [picking, setPicking] = useState<null | "start" | "launch">(null);
  const [trip, setTrip] = useState<Trip | null>(null);
  const sel = useMemo(() => spots.find((s) => s.id === selected), [spots, selected]);

  // Changing the country moves the map there.
  const firstCountry = useRef(true);
  useEffect(() => {
    if (firstCountry.current) {
      firstCountry.current = false;
      return;
    }
    setFocus({ lat: country.lat, lng: country.lng, zoom: country.zoom, key: "c" + country.id + Date.now() });
  }, [country]);

  const [wantCentre, setWantCentre] = useState(false);
  useEffect(() => {
    if (wantCentre && loc.me) {
      setFocus({ lat: loc.me.lat, lng: loc.me.lng, key: "me" + Date.now() });
      setWantCentre(false);
    }
  }, [wantCentre, loc.me]);
  const myLocation = async () => {
    if (loc.me) return setFocus({ lat: loc.me.lat, lng: loc.me.lng, key: "me" + Date.now() });
    if (await loc.start()) setWantCentre(true);
  };

  // ---------- planning ----------
  const startPt: Pt | null = plan ? plan.start ?? (loc.me ? { lat: loc.me.lat, lng: loc.me.lng, name: "موقعي" } : null) : null;

  const openPlan = async (dest: Pt) => {
    setPending(null);
    setSelected(undefined);
    setPlan({ dest, start: null, startLand: null, destLand: null, fixed: {}, launch: null, overLand: false, checking: true });
    await loc.start();
  };

  // Guess land or sea at both ends and where the line meets the water, from what the base map draws.
  const planKey = plan && startPt ? `${startPt.lat.toFixed(4)},${startPt.lng.toFixed(4)}|${plan.dest.lat},${plan.dest.lng}` : "";
  useEffect(() => {
    if (!plan || !startPt) return;
    let alive = true;
    setFit({ a: startPt, b: plan.dest, key: "plan" + planKey });
    const t = setTimeout(async () => {
      const samples = lineSamples(startPt, plan.dest, 40);
      const water = (await mapRef.current?.waterAt(samples)) ?? samples.map(() => null);
      if (!alive) return;
      setPlan((p) => {
        if (!p) return p;
        const w0 = water[0], w1 = water[water.length - 1];
        const startLand = p.fixed.start ? p.startLand : w0 == null ? p.startLand ?? true : !w0;
        const destLand = p.fixed.dest ? p.destLand : w1 == null ? p.destLand ?? false : !w1;
        let launch = p.launch;
        if (!p.fixed.launch) {
          const e = edgeIndex(water);
          launch = e != null ? { ...samples[e], name: startLand ? "نقطة الإنزال" : "نقطة الوصول للبر" } : null;
        }
        const overLand = startLand === false && destLand === false && crossesLand(water);
        return { ...p, startLand, destLand, launch, overLand, checking: false };
      });
    }, 1200);
    return () => {
      alive = false;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planKey]);

  const ends =
    plan && startPt && plan.startLand != null && plan.destLand != null
      ? { s: { ...startPt, land: plan.startLand } as End, d: { ...plan.dest, land: plan.destLand } as End }
      : null;
  const legs = ends && plan ? planLegs(ends.s, ends.d, plan.launch) : null;
  const seaLeg = legs?.find((l) => l.mode === "sea");
  const seaCraft: Craft = craft === "shore" ? "boat" : craft;

  const startTrip = () => {
    if (!legs || !plan) return;
    if (seaLeg && craft === "shore") setCraft("boat");
    setTrip({ legs, i: 0, launch: plan.launch });
    setPlan(null);
    setPicking(null);
  };

  // ---------- navigating ----------
  const leg = trip ? trip.legs[trip.i] : null;
  const g = leg && loc.me ? guidance(loc.me, leg.to) : null;
  const xte = leg && leg.mode === "sea" && loc.me && !trip?.mob && leg.km > 0.2 ? crossTrack(leg.from, leg.to, loc.me) : null;
  const speed = loc.me?.speedKn != null && loc.me.speedKn > 1 ? loc.me.speedKn : null;
  const eta = g && leg?.mode === "sea" ? etaMinutes(g.km, speed ?? CRUISE_KN[seaCraft]) : null;

  const nextLeg = () => setTrip((t) => (t && t.i < t.legs.length - 1 ? { ...t, i: t.i + 1 } : null));
  const backToLaunch = () => {
    if (!trip?.launch || !loc.me) return;
    const from = { lat: loc.me.lat, lng: loc.me.lng, name: "موقعي" };
    const gg = guidance(from, trip.launch);
    setTrip({ legs: [{ mode: "sea", from, to: trip.launch, km: gg.km, nm: gg.nm, deg: gg.deg }], i: 0, launch: trip.launch });
  };
  // Man overboard: mark this exact spot and steer straight back to it.
  const mob = useCallback(() => {
    if (!loc.me) return;
    Vibration.vibrate([0, 400, 200, 400]);
    const at = { lat: loc.me.lat, lng: loc.me.lng, name: "نقطة السقوط" };
    setTrip((t) => ({ legs: [{ mode: "sea", from: at, to: at, km: 0, nm: 0, deg: 0 }], i: 0, launch: t?.launch ?? null, mob: true }));
  }, [loc.me]);

  const sharePosition = async () => {
    if (!loc.me) return;
    const text = `موقعي الآن:\n${fmtDM(loc.me)}\nhttps://maps.google.com/?q=${loc.me.lat.toFixed(5)},${loc.me.lng.toFixed(5)}`;
    try {
      await Share.share({ message: text });
    } catch {
      /* no share sheet (web preview) */
    }
  };

  const save = async () => {
    if (!pending) return;
    const s = await spotsStore.add({ name: name.trim() || `نقطة ${spots.length + 1}`, ...pending });
    await reloadSpots();
    setPending(null);
    setName("");
    setSelected(s.id);
    choose(s);
  };

  // ---------- what the map draws ----------
  const drawLegs = trip ? (trip.mob ? [] : trip.legs.slice(trip.i)) : legs ?? undefined;
  const launchMark = trip ? (trip.mob ? null : trip.launch) : ends && needsLaunch(ends.s, ends.d) ? plan?.launch ?? null : null;
  const marks = [
    ...(plan?.start ? [{ ...plan.start, kind: "start" as const }] : []),
    ...(launchMark ? [{ ...launchMark, kind: "launch" as const }] : []),
    ...(trip?.mob ? [{ ...trip.legs[0].to, kind: "mob" as const }] : []),
  ];
  const dest = trip && !trip.mob ? trip.legs[trip.legs.length - 1].to : plan?.dest;

  const onPressMap = (p: LatLng) => {
    if (trip) return;
    if (plan && picking === "start") {
      setPlan({ ...plan, start: { ...p, name: "نقطة البدء" }, fixed: {}, checking: true });
      return setPicking(null);
    }
    if (plan && picking === "launch") {
      setPlan({ ...plan, launch: { ...p, name: "نقطة الإنزال" }, fixed: { ...plan.fixed, launch: true } });
      return setPicking(null);
    }
    if (plan) return;
    setSelected(undefined);
    setPending(p);
  };

  return (
    <View style={st.wrap}>
      <SpotMap
        ref={mapRef}
        home={country}
        spots={spots}
        selectedId={dest?.spotId ?? selected}
        pending={pending ?? (dest && !dest.spotId ? dest : null)}
        seamarks={seamarks}
        depth={depth}
        focus={focus}
        me={loc.me}
        route={leg && loc.me && leg.mode === "sea" ? { from: loc.me, to: leg.to } : null}
        follow={!!trip}
        fit={fit}
        legs={drawLegs}
        marks={marks}
        onPressMap={onPressMap}
        onPressSpot={(id) => {
          if (trip) return;
          const s = spots.find((x) => x.id === id);
          if (plan && picking && s) return onPressMap({ lat: s.lat, lng: s.lng });
          if (plan) return;
          setPending(null);
          setSelected(id);
        }}
      />

      <View style={[st.top, { top: insets.top + 10 }]} pointerEvents="box-none">
        <Pill on={seamarks} label="العلامات البحرية" onPress={() => setSeamarks((v) => !v)} />
        <Pill on={depth} label="الأعماق" onPress={() => setDepth((v) => !v)} />
        <Pill on={loc.status === "on"} label={loc.status === "asking" ? "..." : "📍 موقعي"} onPress={myLocation} />
      </View>

      {trip && loc.me && leg?.mode === "sea" && (
        <Pressable style={[st.mob, { top: insets.top + 60 }]} onPress={mob} accessibilityRole="button" accessibilityLabel="رجل في البحر">
          <Text style={st.mobT}>MOB</Text>
          <Text style={st.mobS}>رجل في البحر</Text>
        </Pressable>
      )}

      {loc.status === "denied" && !trip && (
        <View style={[st.toast, { top: insets.top + 60 }]}>
          <Text style={st.toastT}>اسمح للتطبيق بمعرفة موقعك من إعدادات الجوال لاستعمال موقعي والتوجيه.</Text>
        </View>
      )}

      {/* ---------- navigating ---------- */}
      {trip && leg && (
        <View style={[st.sheet, { maxHeight: "62%" }]}>
          <ScrollView contentContainerStyle={{ gap: 8 }}>
            {trip.legs.length > 1 && <Text style={st.step}>المرحلة {trip.i + 1} من {trip.legs.length}</Text>}
            <Text style={st.title}>
              {trip.mob ? "🆘 عد إلى نقطة السقوط" : `${LEG_ICON[leg.mode]} ${leg.mode === "car" ? "بالسيارة" : CRAFT_WITH[seaCraft]} إلى ${leg.to.name}`}
            </Text>
            {!g && <Text style={st.hint}>أحدد موقعك...</Text>}
            {g && !g.arrived && (
              <>
                <Text style={st.big}>{g.text}</Text>
                {leg.mode === "sea" && (
                  <Text style={st.note}>
                    {g.nm >= 0.1 ? `${g.nm.toFixed(1)} ميل بحري` : ""}
                    {eta != null ? ` · الوصول خلال ${fmtDuration(eta)}${speed ? "" : " تقريبا"}` : ""}
                    {speed ? ` · سرعتك ${speed.toFixed(1)} عقدة` : ""}
                    {loc.me?.heading != null && speed ? ` · تتجه ${cardinal(loc.me.heading)} (${Math.round(loc.me.heading)}°)` : ""}
                  </Text>
                )}
                {xte != null && <Text style={[st.note, Math.abs(xte) > 0.2 && { color: C.mid }]}>{xteText(xte)}</Text>}
              </>
            )}
            {g?.arrived && <Text style={[st.big, { color: C.good }]}>وصلت ✓</Text>}

            {leg.mode === "car" && (
              <Button title="افتح طريق السيارة" onPress={() => Linking.openURL(drivingUrl(leg.to, leg.from.name !== "موقعي" ? leg.from : undefined))} />
            )}
            {trip.i < trip.legs.length - 1 && (
              <Button
                title={trip.legs[trip.i + 1].mode === "sea" ? `وصلت البحر: ابدأ الإبحار ${CRAFT_WITH[seaCraft]}` : "وصلت البر: أكمل بالسيارة"}
                kind={leg.mode === "car" ? "ghost" : "primary"}
                onPress={nextLeg}
              />
            )}
            {leg.mode === "sea" && !trip.mob && <RouteCard from={loc.me} to={leg.to} />}
            <View style={st.row}>
              {trip.launch && leg.mode === "sea" && (
                <View style={{ flex: 1 }}><Button title="↩ عودة للإنزال" kind="ghost" onPress={backToLaunch} /></View>
              )}
              <View style={{ flex: 1 }}><Button title="إنهاء" kind="ghost" onPress={() => setTrip(null)} /></View>
            </View>
            {loc.me && (
              <Pressable onPress={sharePosition} accessibilityRole="button">
                <Text style={st.coords}>{fmtDM(loc.me)}</Text>
                <Text style={st.link}>📤 أرسل موقعي (للتواصل أو الطوارئ)</Text>
              </Pressable>
            )}
            <Text style={st.note}>للإرشاد فقط، وليس بديلا عن أدوات الملاحة البحرية المعتمدة.</Text>
          </ScrollView>
        </View>
      )}

      {/* ---------- planning ---------- */}
      {!trip && plan && (
        <View style={[st.sheet, { maxHeight: "66%" }]}>
          <ScrollView contentContainerStyle={{ gap: 8 }} keyboardShouldPersistTaps="handled">
            <Text style={st.title}>رحلة إلى {plan.dest.name}</Text>

            <Text style={st.k}>من أين تنطلق؟</Text>
            <View style={st.chips}>
              <Chip
                on={!plan.start && picking !== "start"}
                label="📍 موقعي"
                onPress={() => { setPicking(null); setPlan({ ...plan, start: null, fixed: {}, checking: true }); }}
              />
              <Chip on={picking === "start" || (!!plan.start && !plan.start.spotId)} label="نقطة على الخريطة" onPress={() => setPicking("start")} />
              {spots
                .filter((s) => s.id !== plan.dest.spotId)
                .slice(0, 4)
                .map((s) => (
                  <Chip
                    key={s.id}
                    on={plan.start?.spotId === s.id}
                    label={s.name}
                    onPress={() => { setPicking(null); setPlan({ ...plan, start: { lat: s.lat, lng: s.lng, name: s.name, spotId: s.id }, fixed: {}, checking: true }); }}
                  />
                ))}
            </View>
            {picking === "start" && <Text style={st.ask}>اضغط على الخريطة حيث تبدأ رحلتك.</Text>}
            {!startPt && picking !== "start" && <Text style={st.hint}>أحدد موقعك...</Text>}

            {startPt && (
              <>
                <Ground label="البداية" value={plan.startLand} onChange={(v) => setPlan({ ...plan, startLand: v, fixed: { ...plan.fixed, start: true } })} />
                <Ground label="الوجهة" value={plan.destLand} onChange={(v) => setPlan({ ...plan, destLand: v, fixed: { ...plan.fixed, dest: true } })} />
                <Text style={st.note}>{plan.checking ? "أقرأ الخريطة لأعرف أين اليابسة وأين البحر..." : "قدرنا اليابسة والبحر من الخريطة، فصحح إن لزم."}</Text>
              </>
            )}

            {ends && needsLaunch(ends.s, ends.d) && (
              <View style={st.box}>
                <Text style={st.v}>🟠 {ends.s.land ? "نقطة الإنزال إلى البحر" : "نقطة الوصول إلى البر"}</Text>
                <Text style={st.note}>
                  {plan.launch
                    ? plan.fixed.launch
                      ? "اخترتها أنت."
                      : "أقرب حد للبحر على الخط، وقد لا يكون مرفأ. الأفضل أن تختار المرفأ أو منزلة القوارب التي تستعملها."
                    : "لم نجد حد البحر على الخط. اختر المرفأ أو منزلة القوارب."}
                </Text>
                <Pressable onPress={() => setPicking("launch")} accessibilityRole="button">
                  <Text style={st.link}>{picking === "launch" ? "اضغط على الخريطة عند المرفأ..." : "اختر المرفأ على الخريطة"}</Text>
                </Pressable>
              </View>
            )}

            {seaLeg && (
              <>
                <Text style={st.k}>تخرج للبحر بـ</Text>
                <View style={st.chips}>
                  {SEA_CRAFTS.map((c) => (
                    <Chip key={c} on={seaCraft === c} label={CRAFT_NAME[c]} onPress={() => setCraft(c)} />
                  ))}
                </View>
              </>
            )}

            {legs && (
              <View style={{ gap: 4 }}>
                {legs.map((l, i) => (
                  <Text key={i} style={st.v}>
                    {i + 1}. {LEG_ICON[l.mode]}{" "}
                    {l.mode === "car"
                      ? `بالسيارة إلى ${l.to.name}: ${fmtDistance(l.km)} خطا مستقيما`
                      : `${CRAFT_WITH[seaCraft]} إلى ${l.to.name}: ${l.nm.toFixed(1)} ميل بحري باتجاه ${cardinal(l.deg)} (${Math.round(l.deg)}°)، نحو ${fmtDuration(etaMinutes(l.km, CRUISE_KN[seaCraft]) ?? 0)}`}
                  </Text>
                ))}
                {legs.some((l) => l.mode === "car") && <Text style={st.note}>طريق السيارة الفعلي يفتح في خرائط الجوال.</Text>}
              </View>
            )}
            {plan.overLand && <Text style={[st.note, { color: C.mid }]}>⚠ الخط المستقيم يمر على يابسة (جزيرة أو جسر). خطط مسارك حولها.</Text>}
            {seaLeg && <RouteCard from={seaLeg.from} to={seaLeg.to} />}

            <View style={st.row}>
              <View style={{ flex: 1 }}><Button title="ابدأ الرحلة" onPress={startTrip} /></View>
              <View style={{ flex: 1 }}><Button title="إلغاء" kind="ghost" onPress={() => { setPlan(null); setPicking(null); }} /></View>
            </View>
            <Pressable
              onPress={() => router.navigate({ pathname: "/trip", params: { lat: String(plan.dest.lat), lng: String(plan.dest.lng), name: plan.dest.name } })}
              accessibilityRole="link"
            >
              <Text style={st.link}>📝 أرسل خطة الرحلة لأهلك</Text>
            </Pressable>
          </ScrollView>
        </View>
      )}

      {/* ---------- browsing ---------- */}
      {!trip && !plan && !pending && !sel && (
        <View style={st.sheet}>
          <Text style={st.hint}>اضغط على أي مكان في الخريطة لتحفظه نقطة أو تخطط رحلة إليه.</Text>
          {depth && <Text style={st.note}>الأعماق من GEBCO: الأزرق الأغمق أعمق. للإرشاد فقط، وليست خريطة ملاحية.</Text>}
          {loc.me && (
            <View style={st.row}>
              <Pressable style={{ flex: 1 }} onPress={() => setPending({ lat: loc.me!.lat, lng: loc.me!.lng })} accessibilityRole="button">
                <Text style={st.link}>📍 احفظ موقعي نقطة</Text>
              </Pressable>
              <Pressable style={{ flex: 1 }} onPress={sharePosition} accessibilityRole="button">
                <Text style={st.link}>📤 أرسل موقعي</Text>
              </Pressable>
            </View>
          )}
          <Pressable onPress={() => router.navigate("/spots")} accessibilityRole="link">
            <Text style={st.link}>إدارة نقاطي ({spots.length})</Text>
          </Pressable>
          {spots.length > 0 && (
            <View style={st.chips}>
              {spots.slice(0, 6).map((s) => (
                <Pressable key={s.id} style={st.chip} onPress={() => { setSelected(s.id); setFocus({ lat: s.lat, lng: s.lng, key: s.id + Date.now() }); }}>
                  <Text style={st.chipT}>{s.name}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      )}

      {!trip && !plan && pending && (
        <View style={st.sheet}>
          <Text style={st.title}>نقطة جديدة</Text>
          <Text style={st.coords}>{fmtDM(pending)}</Text>
          {!tideModelFor(pending) && <Text style={st.note}>لا تتوفر أوقات المد لهذه النقطة، وقد تكون على اليابسة. التقييم يعمل في كل مكان.</Text>}
          <TextInput style={st.in} placeholder="اسم النقطة (للحفظ)" placeholderTextColor={C.mute} value={name} onChangeText={setName} />
          {loc.me && <Text style={st.note}>{guidance(loc.me, pending).text} من موقعك</Text>}
          <View style={st.row}>
            <View style={{ flex: 1 }}><Button title="احفظ نقطتي" onPress={save} /></View>
            <View style={{ flex: 1 }}>
              <Button title="🧭 خطط وانطلق" kind="ghost" onPress={() => openPlan({ ...pending, name: name.trim() || "النقطة المحددة" })} />
            </View>
          </View>
          <Pressable onPress={() => setPending(null)} accessibilityRole="button"><Text style={st.link}>إلغاء</Text></Pressable>
          <Text style={st.note}>الحفظ على جهازك فقط، ولا يراها أحد. ويمكنك الانطلاق إليها دون حفظها.</Text>
        </View>
      )}

      {!trip && !plan && sel && !pending && (
        <View style={st.sheet}>
          <Text style={st.title}>{sel.name}</Text>
          <Text style={st.coords}>{fmtDM(sel)}</Text>
          {loc.me && <Text style={st.note}>{guidance(loc.me, sel).text} من موقعك</Text>}
          <Button title="🧭 خطط وانطلق" onPress={() => openPlan({ lat: sel.lat, lng: sel.lng, name: sel.name, spotId: sel.id })} />
          <View style={st.row}>
            <View style={{ flex: 1 }}>
              <Button title="تقييم الصيد هنا" kind="ghost" onPress={() => { choose(sel); router.navigate("/"); }} />
            </View>
            <View style={{ flex: 1 }}>
              <Button title="المد هنا" kind="ghost" onPress={() => { choose(sel); router.navigate("/tide"); }} />
            </View>
          </View>
          <Pressable onPress={() => setSelected(undefined)} accessibilityRole="button"><Text style={st.link}>إغلاق</Text></Pressable>
        </View>
      )}
    </View>
  );
}

function Pill({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[st.pill, on && st.pillOn]} accessibilityRole="switch" accessibilityState={{ checked: on }}>
      <Text style={[st.pillT, on && { color: "#1a1206" }]}>{label}</Text>
    </Pressable>
  );
}

function Chip({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[st.chip, on && st.chipOn]} accessibilityState={{ selected: on }}>
      <Text style={[st.chipT, on && { color: "#1a1206" }]}>{label}</Text>
    </Pressable>
  );
}

function Ground({ label, value, onChange }: { label: string; value: boolean | null; onChange: (land: boolean) => void }) {
  return (
    <View style={st.ground}>
      <Text style={st.gk}>{label}</Text>
      <Chip on={value === true} label="🚗 يابسة" onPress={() => onChange(true)} />
      <Chip on={value === false} label="🌊 بحر" onPress={() => onChange(false)} />
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.bg },
  top: { position: "absolute", end: 12, flexDirection: "row", gap: 8 },
  pill: { backgroundColor: C.card, borderColor: C.line, borderWidth: 1, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 12 },
  pillOn: { backgroundColor: C.accent, borderColor: C.accent },
  pillT: { color: C.text, fontFamily: F.semi, fontSize: 13 },
  mob: { position: "absolute", end: 12, backgroundColor: C.bad, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 12, alignItems: "center" },
  mobT: { color: "#fff", fontFamily: F.bold, fontSize: 16 },
  mobS: { color: "#fff", fontFamily: F.reg, fontSize: 10 },
  toast: { position: "absolute", start: 12, end: 12, backgroundColor: C.card, borderRadius: 12, padding: 10, borderWidth: 1, borderColor: C.line },
  toastT: { color: C.text, fontFamily: F.reg, fontSize: 13, textAlign: "left" },
  sheet: {
    position: "absolute", start: 12, end: 12, bottom: 12, backgroundColor: C.card, borderRadius: 18,
    borderWidth: 1, borderColor: C.line, padding: 16, gap: 8,
  },
  hint: { color: C.text, fontFamily: F.reg, fontSize: 15, textAlign: "left" },
  ask: { color: C.mid, fontFamily: F.bold, fontSize: 14, textAlign: "left" },
  link: { color: C.accent, fontFamily: F.semi, fontSize: 14, textAlign: "left" },
  title: { color: C.text, fontFamily: F.bold, fontSize: 18, textAlign: "left" },
  step: { color: C.accent, fontFamily: F.bold, fontSize: 12, textAlign: "left" },
  big: { color: C.text, fontFamily: F.bold, fontSize: 22, textAlign: "left" },
  coords: { color: C.mute, fontFamily: F.reg, fontSize: 13, textAlign: "left", writingDirection: "ltr" },
  note: { color: C.mute, fontFamily: F.reg, fontSize: 13, textAlign: "left", lineHeight: 19 },
  k: { color: C.mute, fontFamily: F.reg, fontSize: 13, textAlign: "left" },
  v: { color: C.text, fontFamily: F.reg, fontSize: 14, textAlign: "left", lineHeight: 21 },
  box: { backgroundColor: C.bg, borderRadius: 12, padding: 10, gap: 4 },
  in: { backgroundColor: C.bg, color: C.text, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, fontFamily: F.reg, fontSize: 15, textAlign: "right" },
  row: { flexDirection: "row", gap: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { backgroundColor: C.cardHi, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12, borderWidth: 1, borderColor: C.line },
  chipOn: { backgroundColor: C.accent, borderColor: C.accent },
  chipT: { color: C.text, fontFamily: F.semi, fontSize: 13 },
  ground: { flexDirection: "row", alignItems: "center", gap: 6 },
  gk: { color: C.text, fontFamily: F.reg, fontSize: 14, width: 56, textAlign: "left" },
});
