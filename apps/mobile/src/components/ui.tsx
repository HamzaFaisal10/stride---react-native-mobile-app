import { type ReactNode } from "react";
import {
  ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputProps, type TextStyle, type ViewStyle,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";
import { C, F, R } from "@/lib/theme";
import { Icon } from "./Icon";

type TProps = { children: ReactNode; style?: StyleProp<TextStyle>; numberOfLines?: number };
export const Display = ({ children, style, numberOfLines }: TProps) => <Text numberOfLines={numberOfLines} style={[s.display, style]}>{children}</Text>;
export const Txt = ({ children, style, numberOfLines }: TProps) => <Text numberOfLines={numberOfLines} style={[s.txt, style]}>{children}</Text>;
export const Label = ({ children, style }: TProps) => <Text style={[s.label, style]}>{children}</Text>;
export const Eyebrow = ({ children, style }: TProps) => <Text style={[s.eyebrow, style]}>{children}</Text>;

export function Screen({ children, bg = C.cloud, scroll = true, padBottom = 24, style }: { children: ReactNode; bg?: string; scroll?: boolean; padBottom?: number; style?: StyleProp<ViewStyle> }) {
  const insets = useSafeAreaInsets();
  const inner = <View style={[{ paddingTop: insets.top + 8, paddingBottom: padBottom + insets.bottom, paddingHorizontal: 20, gap: 14 }, style]}>{children}</View>;
  return (
    <View style={{ flex: 1, backgroundColor: bg }}>
      {scroll ? <ScrollView contentContainerStyle={{ flexGrow: 1, maxWidth: 560, width: "100%", alignSelf: "center" }} keyboardShouldPersistTaps="handled">{inner}</ScrollView>
        : <View style={{ flex: 1, maxWidth: 560, width: "100%", alignSelf: "center" }}>{inner}</View>}
    </View>
  );
}

export function TopBar({ title, onBack, right, dark }: { title?: string; onBack?: () => void; right?: ReactNode; dark?: boolean }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace("/")))}
        style={[s.iconBtn, dark ? { backgroundColor: C.ink3, borderColor: C.ink4 } : null]}>
        <Icon name="back" color={dark ? C.white : C.ink} />
      </Pressable>
      <Text style={[s.topTitle, dark && { color: C.white }]} numberOfLines={1}>{title}</Text>
      {right}
    </View>
  );
}

type BtnKind = "primary" | "dark" | "outline" | "ghostDark" | "danger";
export function Button({ title, onPress, kind = "primary", icon, loading, disabled, style }: { title: string; onPress?: () => void; kind?: BtnKind; icon?: string; loading?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const k = {
    primary: { bg: C.ember, fg: C.ink, border: C.ember },
    dark: { bg: C.ink, fg: C.white, border: C.ink },
    outline: { bg: C.white, fg: C.ink, border: C.line },
    ghostDark: { bg: "transparent", fg: C.white, border: C.ink5 },
    danger: { bg: C.white, fg: C.redDark, border: C.line },
  }[kind];
  return (
    <Pressable accessibilityRole="button" disabled={disabled || loading} onPress={onPress}
      style={({ pressed }) => [s.btn, disabled ? { backgroundColor: kind === "ghostDark" ? C.ink3 : "#E3E6EB", borderColor: kind === "ghostDark" ? C.ink3 : "#E3E6EB" } : { backgroundColor: k.bg, borderColor: k.border, opacity: pressed ? 0.85 : 1 }, style]}>
      {loading ? <ActivityIndicator color={k.fg} /> : <>
        {icon ? <Icon name={icon} size={20} color={disabled ? C.placeholder : k.fg} /> : null}
        <Text style={[s.btnText, { color: disabled ? (kind === "ghostDark" ? C.placeholder : C.muted) : k.fg }]}>{title}</Text>
      </>}
    </Pressable>
  );
}

export function Card({ children, style, onPress, dark }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; dark?: boolean }) {
  const base = [s.card, dark && { backgroundColor: C.ink }, style];
  if (onPress) return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [...base, pressed && { opacity: 0.9 }]}>{children}</Pressable>;
  return <View style={base}>{children}</View>;
}

type ChipKind = "grey" | "teal" | "orange" | "red" | "sky" | "ink" | "dark";
export function Chip({ text, kind = "grey" }: { text: string; kind?: ChipKind }) {
  const k = { grey: [C.cloud, C.muted], teal: [C.tealSoft, C.tealText], orange: [C.emberSoft, C.emberText], red: [C.redSoft, C.redText], sky: [C.skySoft, C.skyText], ink: [C.ink, C.white], dark: [C.ink3, "#E5E7EB"] }[kind];
  return <View style={[s.chip, { backgroundColor: k[0] }]}><Text style={[s.chipText, { color: k[1] }]}>{text}</Text></View>;
}

export function Avatar({ initials, size = 40, bg = C.ember, color = C.ink }: { initials: string; size?: number; bg?: string; color?: string }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: "center", justifyContent: "center" }}>
    <Text style={{ fontFamily: F.extrabold, fontSize: size * 0.36, color }}>{initials}</Text>
  </View>;
}
export const initials = (name: string) => name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

export function Field({ label, error, ...props }: TextInputProps & { label: string; error?: string | null }) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={s.fieldLabel}>{label}</Text>
      <TextInput placeholderTextColor={C.placeholder} {...props}
        style={[s.input, error ? { borderColor: C.red } : null, Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null, props.style]} />
      {error ? <Text style={{ color: C.redDark, fontFamily: F.semibold, fontSize: 13 }}>{error}</Text> : null}
    </View>
  );
}

export function Ring({ size, stroke, progress, color, track }: { size: number; stroke: number; progress: number; color: string; track: string }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, progress));
  return (
    <Svg width={size} height={size}>
      <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
      <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
        strokeDasharray={`${c} ${c}`} strokeDashoffset={c * (1 - p)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
    </Svg>
  );
}

export function Bar({ value, color, track = C.cloud, height = 8 }: { value: number; color: string; track?: string; height?: number }) {
  return <View style={{ height, borderRadius: height / 2, backgroundColor: track, overflow: "hidden" }}>
    <View style={{ width: `${Math.max(0, Math.min(100, value * 100))}%`, height, backgroundColor: color }} />
  </View>;
}

export function Loading({ dark }: { dark?: boolean }) {
  return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: dark ? C.ink : C.cloud }}><ActivityIndicator size="large" color={C.ember} /></View>;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 32, gap: 16, backgroundColor: C.cloud }}>
    <Txt style={{ textAlign: "center", color: C.muted, fontSize: 15 }}>{message}</Txt>
    <Button title="Try again" kind="dark" onPress={onRetry} style={{ alignSelf: "stretch" }} />
  </View>;
}

export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return <View style={s.seg}>
    {options.map((o) => {
      const on = o.value === value;
      return <Pressable key={o.value} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(o.value)} style={[s.segItem, on && { backgroundColor: C.white }]}>
        <Text style={{ fontFamily: F.extrabold, fontSize: 14, color: on ? C.ink : C.muted }}>{o.label}</Text>
      </Pressable>;
    })}
  </View>;
}

export const s = StyleSheet.create({
  display: { fontFamily: F.display, color: C.ink, letterSpacing: -0.2, textTransform: "uppercase" },
  txt: { fontFamily: F.medium, color: C.ink, fontSize: 15 },
  label: { fontFamily: F.bold, color: C.muted, fontSize: 13 },
  eyebrow: { fontFamily: F.extrabold, fontSize: 12, letterSpacing: 1.4, color: C.emberDark },
  topTitle: { flex: 1, fontFamily: F.extrabold, fontSize: 18, color: C.ink },
  iconBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  btn: { height: 56, borderRadius: R.button, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderWidth: 1.5, paddingHorizontal: 16 },
  btnText: { fontFamily: F.extrabold, fontSize: 16 },
  card: { backgroundColor: C.white, borderRadius: R.card, padding: 18 },
  chip: { height: 26, paddingHorizontal: 10, borderRadius: 13, alignSelf: "flex-start", justifyContent: "center" },
  chipText: { fontFamily: F.bold, fontSize: 12 },
  fieldLabel: { fontFamily: F.bold, fontSize: 13, color: C.muted },
  input: { height: 54, borderRadius: R.input, borderWidth: 1.5, borderColor: C.line, paddingHorizontal: 16, fontFamily: F.semibold, fontSize: 16, color: C.ink, backgroundColor: C.white },
  seg: { flexDirection: "row", backgroundColor: C.line, borderRadius: 14, padding: 4 },
  segItem: { flex: 1, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
});
