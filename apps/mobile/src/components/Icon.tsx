import Svg, { Circle, Path } from "react-native-svg";

const P: Record<string, string[]> = {
  home: ["M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"],
  dumbbell: ["M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"],
  chart: ["M4 20V11M10 20V5M16 20v-8M22 20H2"],
  apple: ["M12 7c-3-3-8-1-8 4 0 5 4 9 8 9s8-4 8-9c0-5-5-7-8-4z", "M12 7c0-2 1-4 3-4"],
  chat: ["M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"],
  back: ["M15 5l-7 7 7 7"],
  close: ["M6 6l12 12M18 6L6 18"],
  play: ["M8 5l11 7-11 7z"],
  check: ["M5 12l5 5 9-10"],
  plus: ["M12 5v14M5 12h14"],
  minus: ["M5 12h14"],
  flame: ["M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-5 1-8z"],
  video: ["M3 7h12v10H3z", "M15 10l6-3v10l-6-3"],
  right: ["M9 5l7 7-7 7"],
  swap: ["M4 8h14l-3-3", "M20 16H6l3 3"],
  camera: ["M4 8h3l2-3h6l2 3h3v11H4z"],
  send: ["M4 12l16-8-6 16-2-7z"],
  calendar: ["M4 6h16v14H4zM4 10h16M9 3v4M15 3v4"],
  bell: ["M6 16V11a6 6 0 0 1 12 0v5l2 2H4z", "M10 20a2 2 0 0 0 4 0"],
  trophy: ["M7 4h10v5a5 5 0 0 1-10 0z", "M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 20h8"],
  card: ["M3 6h18v12H3zM3 10h18"],
  logout: ["M15 4h4v16h-4M10 8l-4 4 4 4M6 12h16"],
  info: ["M12 11v6M12 7h.01"],
  timer: ["M12 8v5l3 2", "M9 2h6"],
};
const CIRCLES: Record<string, [number, number, number][]> = {
  search: [[11, 11, 7]], camera: [[12, 13, 3.5]], info: [[12, 12, 9]], timer: [[12, 13, 8]],
};
const EXTRA: Record<string, string[]> = { search: ["M20 20l-4-4"] };

export function Icon({ name, size = 22, color = "#15171C", width = 2 }: { name: string; size?: number; color?: string; width?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" accessible={false}>
      {[...(P[name] ?? []), ...(EXTRA[name] ?? [])].map((d, i) => <Path key={i} d={d} />)}
      {(CIRCLES[name] ?? []).map(([cx, cy, r], i) => <Circle key={`c${i}`} cx={cx} cy={cy} r={r} />)}
    </Svg>
  );
}
