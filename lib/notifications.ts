import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import { database } from './database';

// ID para las acciones de la notificación
const REMINDER_CATEGORY_ID = 'reminder-actions';

const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

// Safe way to get the Notifications module
function getNotifications() {
  try {
    return require('expo-notifications');
  } catch (e) {
    console.warn("expo-notifications module not found");
    return null;
  }
}

/**
 * Configura las categorías de notificación (botones "Completed" y "Cancel").
 */
export async function setupNotificationCategories() {
  const Notifications = await getNotifications();
  if (!Notifications) return;

  try {
    await Notifications.setNotificationCategoryAsync(REMINDER_CATEGORY_ID, [
      {
        identifier: 'completed',
        buttonTitle: 'Completed',
        options: {
          opensAppToForeground: false,
        },
      },
      {
        identifier: 'cancelled',
        buttonTitle: 'Cancel',
        options: {
          opensAppToForeground: false,
          isDestructive: true,
        },
      },
    ]);
  } catch (e) {
    console.warn("Categories not supported in this environment");
  }
}

/**
 * Pide permisos de notificación al usuario.
 */
export async function requestNotificationPermissions() {
  const Notifications = await getNotifications();
  if (!Notifications) {
    console.log("Notifications not available in Expo Go Android");
    return false;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
      },
    });
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return false;
  }
  return true;
}

/**
 * Calcula la próxima fecha de un evento recurrente.
 */
function calculateNextRecurrence(
  startDate: string,
  interval: number,
  type: 'hours' | 'days' | 'weeks' | 'years'
): Date {
  const date = new Date(startDate);
  switch (type) {
    case 'hours':
      date.setHours(date.getHours() + interval);
      break;
    case 'days':
      date.setDate(date.getDate() + interval);
      break;
    case 'weeks':
      date.setDate(date.getDate() + interval * 7);
      break;
    case 'years':
      date.setFullYear(date.getFullYear() + interval);
      break;
  }
  return date;
}

/**
 * Programa una notificación para un recordatorio.
 */
export async function scheduleReminderNotification(
  reminder: any,
  petName: string
) {
  const Notifications = getNotifications();
  if (!Notifications) return null;

  try {
    const {
      id,
      title,
      notes,
      start_datetime,
      type,
      notify_before_minutes,
    } = reminder;

    if (!start_datetime) {
      console.error('No start_datetime provided for reminder:', id);
      return null;
    }

    const triggerDate = new Date(start_datetime);

    // Validate Date
    if (isNaN(triggerDate.getTime())) {
      console.error('Invalid start_datetime provided:', start_datetime);
      return null;
    }

    if (type === 'one-time' && notify_before_minutes > 0) {
      triggerDate.setMinutes(triggerDate.getMinutes() - notify_before_minutes);
    }

    const now = new Date();
    // expo-notifications requires trigger date to be in the future
    // We add a small buffer (5 seconds) to avoid immediate races
    if (triggerDate.getTime() <= now.getTime() + 5000) {
      const eventTime = new Date(start_datetime);
      if (eventTime.getTime() > now.getTime() + 5000) {
        // Fallback: Use the actual event time if the "before" time passed
        triggerDate.setTime(eventTime.getTime());
      } else {
        console.warn('Notification time is in the past, skipping schedule');
        return null;
      }
    }

    const body = notes
      ? `Did you ${notes} for ${petName}?`
      : `Time for ${title} for ${petName}!`;

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: title || 'PetID Reminder',
        body: body || 'You have a reminder',
        sound: true,
        data: {
          reminderId: id || 'unknown',
        },
        categoryIdentifier: REMINDER_CATEGORY_ID,
      },
      // Using an object for the trigger to allow channelId on Android
      trigger: {
        date: triggerDate,
        ...(Platform.OS === 'android' ? { channelId: 'reminders' } : {}),
      } as any,
    });

    return notificationId;
  } catch (e) {
    console.error('Error scheduling notification:', e);
    return null;
  }
}

/**
 * Maneja la respuesta del usuario a una notificación.
 */
export async function handleNotificationResponse(
  reminderId: string,
  actionIdentifier: string
) {
  const allReminders = await database.getReminders();
  const reminder = allReminders.find((r) => r.id === reminderId);

  if (!reminder) return;

  if (actionIdentifier === 'cancelled') {
    await database.saveReminder({
      ...reminder,
      status: 'cancelled',
      notification_id: null,
    } as any);
    return;
  }

  if (actionIdentifier === 'completed') {
    if (reminder.type === 'one-time') {
      await database.saveReminder({
        ...reminder,
        status: 'completed',
        notification_id: null,
      } as any);
      return;
    }

    if (reminder.type === 'recurring') {
      const nextDate = calculateNextRecurrence(
        reminder.start_datetime,
        reminder.recurrence_interval as number,
        reminder.recurrence_type as any
      );
      const endDate = new Date(reminder.end_datetime as string);

      if (nextDate > endDate) {
        await database.saveReminder({
          ...reminder,
          status: 'completed',
          notification_id: null,
        } as any);
      } else {
        const pet = await database.getPetById(reminder.pet_id as string);
        const petName = pet?.nombre || 'your pet';

        const newNotificationId = await scheduleReminderNotification(
          { ...reminder, start_datetime: nextDate.toISOString() },
          petName
        );

        await database.saveReminder({
          ...reminder,
          start_datetime: nextDate.toISOString(),
          notification_id: newNotificationId,
          status: 'pending',
        } as any);
      }
    }
  }
}

/**
 * Cancela una notificación programada si existe.
 */
export function cancelScheduledNotification(notificationId: string) {
  const Notifications = getNotifications();
  if (!Notifications || !notificationId) return;
  try {
    Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (e) {
    console.error('Error cancelling notification:', e);
  }
}

// Global handler setup needs to be done carefully
// We'll export a setup function instead of top-level calling
export async function setupNotificationHandler() {
  const Notifications = getNotifications();
  if (!Notifications) return;

  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('reminders', {
        name: 'Reminders',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }
  } catch (e) {
    console.error('Error setting notification handler:', e);
  }
}
