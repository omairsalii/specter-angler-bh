"use no memo";
import { BRAND } from "../lib/config";
// The home-screen widget (Android): the score now, the best time left today, the next tides.
import { FlexWidget, TextWidget } from "react-native-android-widget";
import { readSnap, type Snap } from "../core/widgetSnap";

const T = new Intl.DateTimeFormat("ar-BH-u-nu-latn", { hour: "numeric", minute: "2-digit" });
const word = (s: number) => (s >= 70 ? "ممتاز" : s >= 50 ? "متوسط" : "ضعيف");
const hex = (s: number) => (s >= 70 ? "#5fd39a" : s >= 50 ? "#f0b44c" : "#e5675a");
const SEA = ["", "البحر: انتبه", "البحر غير مناسب"];
const H = new Intl.DateTimeFormat("ar-BH-u-nu-latn", { hour: "numeric" });
const hourLabel = (t: number) => H.format(t).replace(/\s*([صم])$/, "$1");

/** One column per coming hour; the bar grows with the score, red when the sea is not fit. */
function Bars({ hours }: { hours: Snap["hours"] }) {
  return (
    <FlexWidget style={{ width: "match_parent", flex: 1, flexDirection: "row", alignItems: "flex-end", paddingVertical: 6 }}>
      {hours.map((h, i) => (
        <FlexWidget key={h.t} style={{ flex: 1, height: "match_parent", flexDirection: "column", justifyContent: "flex-end", alignItems: "center" }}>
          <FlexWidget
            style={{
              width: 10,
              height: 6 + Math.round((Math.max(0, Math.min(100, h.s)) / 100) * 34),
              borderRadius: 5,
              backgroundColor: (h.go === 2 ? "#e5675a" : hex(h.s)) as `#${string}`,
            }}
          />
          <TextWidget text={i === 0 ? "الآن" : i % 3 === 0 ? hourLabel(h.t) : " "} style={{ fontSize: 10, color: "#8fa3b0", marginTop: 3 }} maxLines={1} />
        </FlexWidget>
      ))}
    </FlexWidget>
  );
}

const Line = ({ text, size = 13, color = "#c9d4dc", bold }: { text: string; size?: number; color?: `#${string}`; bold?: boolean }) => (
  <TextWidget text={text} style={{ width: "match_parent", textAlign: "right", fontSize: size, color, fontWeight: bold ? "700" : "400" }} maxLines={1} truncate="END" />
);

export function FishingWidget({ snap, now = Date.now() }: { snap: Snap | null; now?: number }) {
  const r = snap ? readSnap(snap, now) : null;
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        width: "match_parent",
        height: "match_parent",
        padding: 14,
        borderRadius: 22,
        backgroundGradient: { from: "#0b2a3a", to: "#06121a", orientation: "TOP_BOTTOM" },
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      {!snap || !r?.cur ? (
        <FlexWidget style={{ width: "match_parent", flexDirection: "column" }}>
          <Line text={BRAND} color="#e7c27d" bold />
          <Line text="افتح التطبيق مرة ليظهر هنا تقييم الصيد" size={14} color="#fdf6ea" />
        </FlexWidget>
      ) : (
        [
          <FlexWidget key="top" style={{ width: "match_parent", flexDirection: "column" }}>
            <Line text={snap.place} color="#e7c27d" bold />
            <TextWidget
              text={`${r.cur.s}  الصيد الآن ${word(r.cur.s)}`}
              style={{ width: "match_parent", textAlign: "right", fontSize: 22, color: hex(r.cur.s) as `#${string}`, fontWeight: "700" }}
              maxLines={1}
            />
            {r.cur.go > 0 && <Line text={SEA[r.cur.go]} color={r.cur.go === 2 ? "#e5675a" : "#f0b44c"} />}
          </FlexWidget>,
          r.ahead.length > 3 ? <Bars key="bars" hours={r.ahead} /> : null,
          <FlexWidget key="bottom" style={{ width: "match_parent", flexDirection: "column" }}>
            {r.best && r.best.s > r.cur.s && <Line text={`أفضل وقت اليوم ${T.format(r.best.t)} (${r.best.s})`} color="#fdf6ea" />}
            <Line
              text={[r.high && `مد عال ${T.format(r.high.t)}`, r.low && `جزر ${T.format(r.low.t)}`].filter(Boolean).join("  ·  ") || " "}
            />
          </FlexWidget>,
        ]
      )}
    </FlexWidget>
  );
}
