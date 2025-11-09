import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// ✅ Configurar el comportamiento predeterminado
Notifications.setNotificationHandler({
  handleNotification: async (): Promise<Notifications.NotificationBehavior> => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true, // requerido en iOS 17+
    shouldShowList: true,   // requerido en iOS 17+
  }),
});

// ✅ Pedir permisos de notificación
export async function requestNotificationPermissions() {
  const { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') {
    const { status: newStatus } = await Notifications.requestPermissionsAsync();
    if (newStatus !== 'granted') {
      alert('Notifications permission not granted.');
      return false;
    }
  }
  return true;
}

// ✅ Programar notificación local
export async function scheduleReminderNotification(
  title: string,
  body: string,
  date: Date
) {
  const trigger: Notifications.NotificationTriggerInput =
    Platform.OS === 'ios'
      ? { type: Notifications.SchedulableTriggerInputTypes.DATE, date }
      : {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: date.getTime(),
          channelId: 'reminders',
        };

  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: true,
    },
    trigger,
  });
}
