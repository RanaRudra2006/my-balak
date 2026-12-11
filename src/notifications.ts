// Phone notifications: birthdays at 8 am, and reminders for scheduled messages
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { ageOn, nextBirthday } from './logic';
import { nextSend } from './schedule';
import { Child, supabase } from './supabase';

if (Platform.OS !== 'web') {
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
  if (Platform.OS !== 'web') await Notifications.cancelAllScheduledNotificationsAsync();
}

export async function scheduleBirthdayNotifications(children: Child[]) {
  if (Platform.OS === 'web') return;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('birthday', {
      name: 'Birthday',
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
    .slice(0, 50); // iPhone allows 64 in total

  for (const { c, at } of upcoming) {
    await Notifications.scheduleNotificationAsync({
      content: { title: '🎂 Birthday today', body: `${c.name} turns ${ageOn(c.dob, at)} today. Send your wishes!` },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: 'birthday' },
    });
  }

  // Reminders for scheduled messages (only admins can read them)
  const { data } = await supabase.from('scheduled_messages').select('message,send_at,repeat').eq('status', 'pending');
  const reminders = (data ?? [])
    .map((m) => ({ m, at: nextSend(m.send_at, m.repeat) }))
    .filter((x) => x.at.getTime() > Date.now())
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, 10);

  for (const { m, at } of reminders) {
    await Notifications.scheduleNotificationAsync({
      content: { title: '✉️ Scheduled message', body: m.message },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: 'birthday' },
    });
  }
}
