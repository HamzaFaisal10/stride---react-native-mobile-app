import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";
import { Avatar, Bar, Button, Display, ErrorState, Eyebrow, Loading, Txt, initials } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { useApi } from "@/lib/useApi";
import { useAuth } from "@/lib/auth";
import { num, timeAgo } from "@/lib/format";
import { C, F } from "@/lib/theme";

type Today = {
  firstName: string; dateLabel: string; streak: number; bestStreak: number; doneToday: boolean;
  week: { date: string; label: string; dayOfMonth: number; status: "done" | "missed" | "planned" | "rest" | "today"; hasSession: boolean; sessionId: string | null }[];
  programme: { name: string; weeks: number; weekNo: number } | null;
  session: { id: string; title: string; label: string; weekNo: number; dayNo: number; exerciseCount: number; setCount: number; minutes: number; equipment: string } | null;
  coachNote: { text: string; at: string; coachName: string } | null;
  nutrition: { calories: number; eaten: number; proteinTarget: number; protein: number };
};

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Morning" : h < 18 ? "Afternoon" : "Evening";
}

export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const { me } = useAuth();
  const { data, error, loading, reload } = useApi<Today>("/api/today");
  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;
  const left = Math.max(0, data.nutrition.calories - data.nutrition.eaten);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.cloud }} contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 28, gap: 14, maxWidth: 560, width: "100%", alignSelf: "center" }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={reload} />}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View>
          <Txt style={{ fontSize: 12, fontFamily: F.extrabold, letterSpacing: 1.4, color: C.muted }}>{data.dateLabel}</Txt>
          <Txt style={{ fontSize: 26, fontFamily: F.extrabold, marginTop: 2 }}>{greeting()}, {data.firstName}</Txt>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Profile" onPress={() => router.push("/profile")}>
          <Avatar initials={initials(me?.user.name ?? data.firstName)} size={46} bg={C.ink} color={C.white} />
        </Pressable>
      </View>

      <View style={{ flexDirection: "row", gap: 6 }}>
        {data.week.map((d) => {
          const today = d.status === "today";
          return (
            <Pressable key={d.date} disabled={!d.sessionId} accessibilityRole="button" accessibilityLabel={`${d.date} ${d.status}`}
              onPress={() => d.sessionId && router.push(`/session/${d.sessionId}`)}
              style={{ flex: 1, height: 76, borderRadius: 16, backgroundColor: today ? C.ink : C.white, alignItems: "center", justifyContent: "center", gap: 4 }}>
              <Txt style={{ fontSize: 12, fontFamily: F.bold, color: today ? C.white : C.muted }}>{d.label}</Txt>
              <Txt style={{ fontSize: 16, fontFamily: F.extrabold, color: today ? C.white : C.ink }}>{d.dayOfMonth}</Txt>
              {d.status === "done" ? <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: C.ember, alignItems: "center", justifyContent: "center" }}><Icon name="check" size={10} color={C.ink} width={3.5} /></View>
                : d.status === "missed" ? <View style={{ width: 8, height: 8, borderRadius: 4, borderWidth: 2, borderColor: C.red }} />
                : d.status === "rest" ? <Txt style={{ fontSize: 10, fontFamily: F.bold, color: C.muted }}>Rest</Txt>
                : <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: today ? C.ember : "#C3C8D0" }} />}
            </Pressable>
          );
        })}
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: C.white, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 16 }}>
        <Icon name="flame" color={C.ember} />
        <Txt style={{ flex: 1, fontFamily: F.extrabold }}>{data.streak}-day streak</Txt>
        <Txt style={{ fontSize: 13, color: C.muted, fontFamily: F.semibold }}>Best: {data.bestStreak} days</Txt>
      </View>

      {data.session ? (
        <View style={{ backgroundColor: C.ink, borderRadius: 24, padding: 20, gap: 10, overflow: "hidden" }}>
          <Svg width={180} height={180} viewBox="0 0 180 180" style={{ position: "absolute", right: -50, top: -50 }}>
            <Circle cx={90} cy={90} r={70} fill="none" stroke="#252931" strokeWidth={26} />
            <Circle cx={90} cy={90} r={70} fill="none" stroke={C.ember} strokeWidth={26} strokeDasharray="439.8 439.8" strokeDashoffset={300} transform="rotate(-90 90 90)" />
          </Svg>
          <Eyebrow style={{ color: C.ember }}>{data.session.label} · WEEK {data.session.weekNo} · DAY {data.session.dayNo}</Eyebrow>
          <Pressable onPress={() => router.push(`/session/${data.session!.id}`)} accessibilityRole="link">
            <Display style={{ color: C.white, fontSize: 30, lineHeight: 31, maxWidth: 250 }}>{data.session.title}</Display>
          </Pressable>
          <Txt style={{ color: C.mutedLight, fontSize: 14, fontFamily: F.semibold }}>{data.session.exerciseCount} exercises · {data.session.minutes} min · {data.session.equipment}</Txt>
          <View style={{ flexDirection: "row", gap: 10, marginTop: 6 }}>
            <Button title="Start workout" icon="play" onPress={() => router.push(`/workout/${data.session!.id}`)} style={{ flex: 1 }} />
            <Button title="Details" kind="ghostDark" onPress={() => router.push(`/session/${data.session!.id}`)} />
          </View>
        </View>
      ) : (
        <View style={{ backgroundColor: C.ink, borderRadius: 24, padding: 20, gap: 8 }}>
          <Eyebrow style={{ color: C.ember }}>{data.doneToday ? "DONE FOR TODAY" : "REST DAY"}</Eyebrow>
          <Display style={{ color: C.white, fontSize: 26 }}>{data.doneToday ? "Great work" : "Recover well"}</Display>
          <Txt style={{ color: C.mutedLight }}>{data.programme ? "Your programme is complete. Message your coach about what's next." : "No programme yet."}</Txt>
        </View>
      )}

      {data.coachNote ? (
        <Pressable accessibilityRole="button" onPress={() => router.push("/coach")} style={{ flexDirection: "row", gap: 12, backgroundColor: C.white, borderRadius: 20, padding: 14, paddingHorizontal: 16, alignItems: "flex-start" }}>
          <Avatar initials={initials(data.coachNote.coachName)} size={38} />
          <View style={{ flex: 1, gap: 3 }}>
            <Txt style={{ fontSize: 13, fontFamily: F.extrabold }}>Coach {data.coachNote.coachName.split(" ")[0]} <Txt style={{ color: C.muted, fontFamily: F.semibold, fontSize: 13 }}>· {timeAgo(data.coachNote.at)}</Txt></Txt>
            <Txt style={{ fontSize: 14, lineHeight: 20, color: "#2B3038" }} numberOfLines={3}>{data.coachNote.text}</Txt>
          </View>
        </Pressable>
      ) : null}

      <View style={{ flexDirection: "row", gap: 10 }}>
        <Pressable accessibilityRole="button" onPress={() => router.push("/nutrition")} style={{ flex: 1, backgroundColor: C.white, borderRadius: 18, padding: 14, gap: 4 }}>
          <Txt style={{ fontSize: 12, color: C.muted, fontFamily: F.bold }}>Calories left</Txt>
          <Display style={{ fontSize: 22 }}>{num(left)}</Display>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push("/nutrition")} style={{ flex: 1, backgroundColor: C.white, borderRadius: 18, padding: 14, gap: 6 }}>
          <Txt style={{ fontSize: 12, color: C.muted, fontFamily: F.bold }}>Protein</Txt>
          <Txt style={{ fontFamily: F.extrabold }}>{data.nutrition.protein} / {data.nutrition.proteinTarget} g</Txt>
          <Bar value={data.nutrition.protein / data.nutrition.proteinTarget} color={C.teal} height={6} />
        </Pressable>
      </View>
    </ScrollView>
  );
}
