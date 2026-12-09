// The mark: a Gulf dhow's sail whose mast turns into a fish hook, a dawn sun behind, the sea below.
import Svg, { Circle, G, Path, Rect } from "react-native-svg";
import { tt } from "../i18n";

export function LogoMark({ size = 88, night = false, plain = false }: { size?: number; night?: boolean; plain?: boolean }) {
  const bg = night ? "#0b2a3a" : "#0f4c5c";
  const fg = night ? "#f3dca8" : "#fdf6ea";
  const sun = night ? "#d9b36c" : "#f3c98a";
  const wave = night ? "#2f6f76" : "#7fc6c9";
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel={tt("الشعار")}>
      {!plain && <Rect width="100" height="100" rx="22.5" fill={bg} />}
      <G transform="translate(10 6) scale(0.8)">
      <Circle cx="62" cy="40" r="19" fill={sun} />
      <Path d="M50 16 Q73 36 77 68 L50 68 Z" fill={fg} />
      <Path d="M47 14 L34 64 L47 64 Z" fill={fg} opacity={0.55} />
      <Path d="M50 10 V76 Q50 88 39 88 Q29 88 29 79 L35 83" stroke={fg} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M8 84 Q16 78 24 84" stroke={wave} strokeWidth={3.5} fill="none" strokeLinecap="round" />
      <Path d="M60 82 Q70 76 80 82 T96 82" stroke={wave} strokeWidth={3.5} fill="none" strokeLinecap="round" />
      </G>
    </Svg>
  );
}
