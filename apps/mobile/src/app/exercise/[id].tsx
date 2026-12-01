import { Pressable, ScrollView, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";
import { Card, Chip, Display, ErrorState, Loading, Txt } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { Demo } from "@/components/Demo";
import { useApi } from "@/lib/useApi";
import { C, F } from "@/lib/theme";

type Ex = { videoUrl: string | null; name: string; muscleGroup: string; equipment: string; level: string; works: string; steps: string[]; alternatives: { id: string; slug: string; name: string; tag: string }[] };

export default function ExerciseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { data, error, loading, reload } = useApi<Ex>(`/api/exercises/${id}`);
  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.cloud }} contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}>
      <View style={{ height: 240 + insets.top, backgroundColor: C.ink, alignItems: "center", justifyContent: "center", paddingTop: insets.top }}>
        {data.videoUrl ? <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 240 }}><Demo url={data.videoUrl} height={240} radius={0} /></View> : null}
        <Svg width="100%" height={240} viewBox="0 0 390 240" style={{ position: "absolute", bottom: 0, opacity: data.videoUrl ? 0 : 1 }}>
          <Path d="M140 200h110M160 200V130h70v70M195 130V78" stroke={C.ink5} strokeWidth={7} strokeLinecap="round" fill="none" />
          <Path d="M120 78h150" stroke="#4A505B" strokeWidth={9} strokeLinecap="round" />
          <Circle cx={195} cy={58} r={14} fill={C.ink5} />
        </Svg>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/library"))}
          style={{ position: "absolute", left: 20, top: insets.top + 12, width: 44, height: 44, borderRadius: 14, backgroundColor: C.ink3, alignItems: "center", justifyContent: "center" }}>
          <Icon name="back" size={20} color={C.white} />
        </Pressable>
      </View>
      <View style={{ padding: 20, gap: 14, maxWidth: 560, width: "100%", alignSelf: "center" }}>
        <View>
          <Display style={{ fontSize: 28, lineHeight: 31 }}>{data.name}</Display>
          <View style={{ flexDirection: "row", gap: 6, marginTop: 10, flexWrap: "wrap" }}><Chip text={data.muscleGroup} kind="orange" /><Chip text={data.equipment} /><Chip text={data.level} /></View>
        </View>
        <Txt style={{ color: C.muted, lineHeight: 21 }}><Txt style={{ fontFamily: F.extrabold }}>Works: </Txt>{data.works}</Txt>
        <Card style={{ gap: 12 }}>
          <Txt style={{ fontFamily: F.extrabold }}>How to do it</Txt>
          {data.steps.map((st, i) => (
            <View key={i} style={{ flexDirection: "row", gap: 12 }}>
              <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" }}><Txt style={{ color: C.white, fontFamily: F.extrabold, fontSize: 12 }}>{i + 1}</Txt></View>
              <Txt style={{ flex: 1, lineHeight: 21, fontSize: 14 }}>{st}</Txt>
            </View>
          ))}
        </Card>
        {data.alternatives.length ? (
          <>
            <Txt style={{ fontFamily: F.extrabold }}>Alternatives</Txt>
            <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap" }}>
              {data.alternatives.map((a) => (
                <Pressable key={a.id} accessibilityRole="button" onPress={() => router.push(`/exercise/${a.slug}`)} style={{ flexGrow: 1, flexBasis: 150, backgroundColor: C.white, borderRadius: 18, padding: 14, gap: 8 }}>
                  <Icon name="swap" color={C.emberDark} />
                  <Txt style={{ fontFamily: F.extrabold, fontSize: 14 }}>{a.name}</Txt>
                  <Chip text={a.tag} kind="teal" />
                </Pressable>
              ))}
            </View>
          </>
        ) : null}
      </View>
    </ScrollView>
  );
}
