import { Redirect } from "expo-router";
import { useAuth } from "@/lib/auth";

export default function Index() {
  const { me } = useAuth();
  if (!me) return <Redirect href="/welcome" />;
  if (!me.onboarded) return <Redirect href="/onboarding" />;
  return <Redirect href="/today" />;
}
