import { Platform } from "react-native";
import * as Notifications from "expo-notifications";

/** Local reminders only: a daily workout reminder and a weekly check-in reminder. No push server needed. */
export async function syncReminders(opts: { workouts: boolean; checkins: boolean; time: string; checkinDay: number }) {
  if (Platform.OS === "web") return false;
  const perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return false;
  await Notifications.cancelAllScheduledNotificationsAsync();
  const [hour, minute] = opts.time.split(":").map(Number);
  if (opts.workouts) {
    await Notifications.scheduleNotificationAsync({
      content: { title: "Time to train", body: "Your session is waiting on the Today screen." },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute },
    });
  }
  if (opts.checkins) {
    await Notifications.scheduleNotificationAsync({
      content: { title: "Weekly check-in", body: "Two minutes to update your coach on your week." },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: ((opts.checkinDay + 1) % 7) + 1, hour: 18, minute: 0 },
    });
  }
  return true;
}
