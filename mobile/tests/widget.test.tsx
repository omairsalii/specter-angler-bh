import { describe, expect, it, vi } from "vitest";
vi.mock("react-native-android-widget", async () => ({
  FlexWidget: (await import("react-native-android-widget/src/widgets/FlexWidget")).FlexWidget,
  TextWidget: (await import("react-native-android-widget/src/widgets/TextWidget")).TextWidget,
}));
import { buildWidgetTree } from "react-native-android-widget/src/api/build-widget-tree";
import { FishingWidget } from "../src/widget/FishingWidget";

const t0 = new Date(new Date().setHours(6, 0, 0, 0)).getTime();
const NOW = t0 + 10 * 60e3;
const snap = {
  place: "البحرين",
  at: t0,
  hours: [0, 1, 2, 3, 4, 5, 6].map((h) => ({ t: t0 + h * 36e5, s: 50 + h * 10, go: (h === 1 ? 1 : 0) as 0 | 1 })),
  tides: [{ t: t0 + 2 * 36e5, high: true }, { t: t0 + 8 * 36e5, high: false }],
};
const texts = (n: { type: string; props: unknown; children?: unknown[] }): string[] =>
  n.type === "TextWidget" ? [String((n.props as { text: string }).text)] : (n.children ?? []).flatMap((c) => texts(c as never));

describe("home-screen widget", () => {
  it("draws the score, best time and tides", () => {
    const tree = buildWidgetTree(<FishingWidget snap={snap} now={NOW} /> as never) as never;
    const all = texts(tree).join(" | ");
    expect(all).toContain("البحرين");
    expect(all).toContain("الصيد الآن متوسط");
    expect(all).toContain("أفضل وقت اليوم");
    expect(all).toContain("مد عال");
    expect(all).toContain("الآن |");
  });
  it("asks to open the app when there is nothing saved", () => {
    expect(texts(buildWidgetTree(<FishingWidget snap={null} /> as never) as never).join()).toContain("افتح التطبيق");
  });
});
