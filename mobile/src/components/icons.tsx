// Line icons drawn for the app (no icon font, no emoji).
import Svg, { Circle, Path } from "react-native-svg";
import type { ColorValue } from "react-native";

type P = { color: ColorValue; size?: number };
const S = ({ size = 24, color, children }: P & { children: React.ReactNode }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color as string} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
    {children}
  </Svg>
);

/** Sun over the sea: "now". */
export const IconNow = (p: P) => (
  <S {...p}>
    <Circle cx="12" cy="10" r="4" />
    <Path d="M12 2.5v1.5M4.5 10H3M21 10h-1.5M6.6 4.6l1 1M17.4 4.6l-1 1M3 17c2.2-1.6 4.3-1.6 6.5 0s4.3 1.6 6.5 0 3.5-1.2 5-.6" />
  </S>
);
export const IconMap = (p: P) => (
  <S {...p}>
    <Path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z" />
    <Path d="M9 4v13.5M15 6.5V20" />
  </S>
);
export const IconTide = (p: P) => (
  <S {...p}>
    <Path d="M2 9c2.5-2.5 5-2.5 7.5 0s5 2.5 7.5 0 3.5-1.6 5-1M2 15c2.5-2.5 5-2.5 7.5 0s5 2.5 7.5 0 3.5-1.6 5-1" />
  </S>
);
/** A fish: the catch log. */
export const IconLog = (p: P) => (
  <S {...p}>
    <Path d="M3 12c3-4.5 8-6 12.5-3.5L20 5.5v13l-4.5-3C11 18 6 16.5 3 12z" />
    <Circle cx="8" cy="11" r="0.9" fill={p.color as string} />
  </S>
);
export const IconMore = (p: P) => (
  <S {...p}>
    <Circle cx="5" cy="12" r="1.3" />
    <Circle cx="12" cy="12" r="1.3" />
    <Circle cx="19" cy="12" r="1.3" />
  </S>
);
