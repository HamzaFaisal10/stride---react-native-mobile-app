import { View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";
import { Button, Display, Txt } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { C, F } from "@/lib/theme";

export default function Welcome() {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: C.ink, overflow: "hidden" }}>
      <Svg width={340} height={340} viewBox="0 0 340 340" style={{ position: "absolute", right: -90, top: insets.top + 60 }}>
        <Circle cx={170} cy={170} r={130} fill="none" stroke="#252931" strokeWidth={34} />
        <Circle cx={170} cy={170} r={130} fill="none" stroke={C.ember} strokeWidth={34} strokeLinecap="round" strokeDasharray="816.8 816.8" strokeDashoffset={250} transform="rotate(-90 170 170)" />
        <Circle cx={170} cy={170} r={72} fill="none" stroke="#252931" strokeWidth={18} />
      </Svg>
      <View style={{ flex: 1, maxWidth: 560, width: "100%", alignSelf: "center", paddingHorizontal: 24, paddingTop: insets.top + 20, paddingBottom: insets.bottom + 28 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <View style={{ width: 30, height: 30, borderRadius: 9, backgroundColor: C.ember, alignItems: "center", justifyContent: "center" }}><Icon name="flame" size={18} color={C.ink} width={2.4} /></View>
          <Display style={{ color: C.white, fontSize: 20 }}>Stride</Display>
        </View>
        <View style={{ flex: 1 }} />
        <View style={{ gap: 14 }}>
          <Txt style={{ color: C.mutedDark, fontSize: 12, fontFamily: F.extrabold, letterSpacing: 1.6 }}>STRIDE PERFORMANCE · ONLINE COACHING</Txt>
          <Display style={{ color: C.white, fontSize: 38, lineHeight: 40 }}>Train with a coach who knows your numbers.</Display>
          <Txt style={{ color: C.mutedLight, fontSize: 16, lineHeight: 24 }}>A programme built for you, every set logged, and weekly check-ins with Coach Ryan Hale.</Txt>
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
            {["Programmes", "Form checks", "Nutrition"].map((t) => (
              <View key={t} style={{ height: 30, paddingHorizontal: 12, borderRadius: 15, backgroundColor: C.ink3, justifyContent: "center" }}><Txt style={{ color: "#E5E7EB", fontSize: 13, fontFamily: F.bold }}>{t}</Txt></View>
            ))}
          </View>
          <Button title="Get started" onPress={() => router.push("/sign-up")} />
          <Button title="Log in" kind="ghostDark" onPress={() => router.push("/log-in")} />
        </View>
      </View>
    </View>
  );
}
