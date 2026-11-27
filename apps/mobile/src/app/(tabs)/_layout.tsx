import { Tabs } from "expo-router";
import type { ComponentProps } from "react";

type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/components/Icon";
import { C, F } from "@/lib/theme";

const ICON: Record<string, string> = { today: "home", train: "dumbbell", progress: "chart", nutrition: "apple", coach: "chat" };
const LABEL: Record<string, string> = { today: "Today", train: "Train", progress: "Progress", nutrition: "Nutrition", coach: "Coach" };

function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flexDirection: "row", backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.line, paddingHorizontal: 6, paddingBottom: Math.max(insets.bottom, 10) }}>
      <View style={{ flex: 1, flexDirection: "row", maxWidth: 560, alignSelf: "center", marginHorizontal: "auto" }}>
        {state.routes.map((r, i) => {
          const on = state.index === i;
          return (
            <Pressable key={r.key} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={LABEL[r.name]}
              onPress={() => { if (!on) navigateToTab(r.key); }}
              style={{ flex: 1, alignItems: "center", gap: 5, minHeight: 56 }}>
              <View style={{ width: 28, height: 3, borderRadius: 3, backgroundColor: on ? C.ember : "transparent" }} />
              <Icon name={ICON[r.name] ?? "home"} size={24} color={on ? C.ember : C.muted} />
              <Text style={{ fontSize: 11, fontFamily: on ? F.extrabold : F.semibold, color: on ? C.ink : C.muted }}>{LABEL[r.name]}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(p) => <TabBar {...p} />}>
      <Tabs.Screen name="today" />
      <Tabs.Screen name="train" />
      <Tabs.Screen name="progress" />
    </Tabs>
  );
}
