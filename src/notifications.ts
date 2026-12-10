// Birthday के दिन सुबह 8 बजे phone पर notification (Android/iPhone app में)
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { ageOn, nextBirthday } from "./logic";
import { Child } from "./supabase";

if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function cancelBirthdayNotifications() {
  if (Platform.OS !== "web")
    await Notifications.cancelAllScheduledNotificationsAsync();
}

export async function scheduleBirthdayNotifications(children: Child[]) {
  if (Platform.OS === "web") return;
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("birthday", {
      name: "Birthday",
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const { granted } = await Notifications.requestPermissionsAsync();
  if (!granted) return;
  await Notifications.cancelAllScheduledNotificationsAsync();

  const upcoming = children
    .map((c) => {
      const at = nextBirthday(c.dob);
      at.setHours(8, 0, 0, 0);
      return { c, at };
    })
    .filter((x) => x.at.getTime() > Date.now())
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, 60); // iPhone की सीमा 64 है

  for (const { c, at } of upcoming) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "🎂 Happy Birthday!",
        body: `${c.name} आज ${ageOn(c.dob, at)} `,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: at,
        channelId: "birthday",
      },
    });
  }
}
