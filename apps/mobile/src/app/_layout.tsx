import { useEffect } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Archivo_800ExtraBold } from "@expo-google-fonts/archivo/800ExtraBold";
import { Manrope_400Regular } from "@expo-google-fonts/manrope/400Regular";
import { Manrope_500Medium } from "@expo-google-fonts/manrope/500Medium";
import { Manrope_600SemiBold } from "@expo-google-fonts/manrope/600SemiBold";
import { Manrope_700Bold } from "@expo-google-fonts/manrope/700Bold";
import { Manrope_800ExtraBold } from "@expo-google-fonts/manrope/800ExtraBold";
import { AuthProvider, useAuth } from "@/lib/auth";
import { Loading } from "@/components/ui";

SplashScreen.preventAutoHideAsync().catch(() => {});

function Nav() {
  const { ready, me } = useAuth();
  const signedIn = !!me;
  const onboarded = !!me?.onboarded;
  if (!ready) return <Loading dark />;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "#F2F4F7" }, animation: "slide_from_right" }}>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="welcome" />
        <Stack.Screen name="sign-up" />
        <Stack.Screen name="log-in" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && !onboarded}>
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="recommendation" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && onboarded}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="session/[id]" />
        <Stack.Screen name="workout/[id]" options={{ gestureEnabled: false, animation: "slide_from_bottom" }} />
        <Stack.Screen name="summary" options={{ gestureEnabled: false, animation: "fade" }} />
        <Stack.Screen name="library" />
        <Stack.Screen name="exercise/[id]" />
        <Stack.Screen name="profile" />
        <Stack.Screen name="add-food" options={{ animation: "slide_from_bottom" }} />
        <Stack.Screen name="check-in" />
        <Stack.Screen name="form-checks" />
        <Stack.Screen name="plans" />
      </Stack.Protected>
      <Stack.Screen name="index" />
    </Stack>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({ Archivo_800ExtraBold, Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold });
  useEffect(() => { if (loaded) SplashScreen.hideAsync().catch(() => {}); }, [loaded]);
  if (!loaded) return null;
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="auto" />
        <Nav />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
