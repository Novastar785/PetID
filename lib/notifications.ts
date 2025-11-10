import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { supabase } from './supabase';

// ID para las acciones de la notificación
const REMINDER_CATEGORY_ID = 'reminder-actions';

/**
 * Configura las categorías de notificación (botones "Completed" y "Cancel").
 * Debe llamarse una vez al inicio de la app.
 */
export async function setupNotificationCategories() {
  await Notifications.setNotificationCategoryAsync(REMINDER_CATEGORY_ID, [
    {
      identifier: 'completed',
      buttonTitle: 'Completed', // Botón de completar
      options: {
        opensAppToForeground: false, // No abre la app, se maneja en segundo plano
      },
    },
    {
      identifier: 'cancelled',
      buttonTitle: 'Cancel', // Botón de cancelar
      options: {
        opensAppToForeground: false,
        destructive: true, // Tono rojo en iOS
      },
    },
  ]);
}

// Configura cómo la app maneja las notificaciones cuando está abierta
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/**
 * Pide permisos de notificación al usuario.
 */
export async function requestNotificationPermissions() {
  const { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') {
    const { status: newStatus } = await Notifications.requestPermissionsAsync();
    if (newStatus !== 'granted') {
      alert('Notifications permission not granted.'); // Alerta en inglés
      return false;
    }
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
 * Acepta la lógica de 'notify_before_minutes'.
 */
export async function scheduleReminderNotification(
  reminder: any,
  petName: string
) {
  const {
    id,
    title,
    notes,
    start_datetime,
    type,
    notify_before_minutes,
  } = reminder;

  // 1. Calcular la fecha de disparo (trigger)
  const triggerDate = new Date(start_datetime);
  
  // *** NUEVA LÓGICA ***
  // Si es 'one-time' y tiene 'notify_before_minutes', resta esos minutos.
  if (type === 'one-time' && notify_before_minutes > 0) {
    triggerDate.setMinutes(triggerDate.getMinutes() - notify_before_minutes);
  }

  // 2. Verificar que la fecha no sea en el pasado
  if (triggerDate < new Date()) {
    console.log('Cannot schedule notification for a past date.');
    return null;
  }

  // 3. Crear el cuerpo del mensaje (en inglés)
  const body = notes
    ? `Did you ${notes} for ${petName}?`
    : `Time for ${title} for ${petName}!`;

  const trigger: Notifications.NotificationTriggerInput =
    Platform.OS === 'ios'
      ? { type: 'date', date: triggerDate }
      : {
          type: 'date',
          date: triggerDate.getTime(),
          channelId: 'reminders', // Canal de Android
        };

  try {
    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: title,
        body: body,
        sound: true,
        data: {
          reminderId: id, // Adjuntamos el ID del recordatorio
        },
        categoryIdentifier: REMINDER_CATEGORY_ID, // Usamos las acciones
      },
      trigger,
    });
    return notificationId;
  } catch (e) {
    console.error('Error scheduling notification:', e);
    return null;
  }
}

/**
 * Maneja la respuesta del usuario a una notificación (botón "Completed" o "Cancel").
 */
export async function handleNotificationResponse(
  reminderId: string,
  actionIdentifier: string
) {
  const { data: reminder, error: fetchError } = await supabase
    .from('reminders')
    .select('*')
    .eq('id', reminderId)
    .single();

  if (fetchError || !reminder) {
    console.error('Could not find reminder to update:', fetchError?.message);
    return;
  }

  // 1. Si el usuario presiona "Cancel"
  if (actionIdentifier === 'cancelled') {
    await supabase
      .from('reminders')
      .update({ status: 'cancelled', notification_id: null })
      .eq('id', reminderId);
    return;
  }

  // 2. Si el usuario presiona "Completed"
  if (actionIdentifier === 'completed') {
    // Si es 'one-time', solo se marca como completado y termina.
    if (reminder.type === 'one-time') {
      await supabase
        .from('reminders')
        .update({ status: 'completed', notification_id: null })
        .eq('id', reminderId);
      return;
    }

    // Si es 'recurring', se calcula la próxima fecha.
    if (reminder.type === 'recurring') {
      const nextDate = calculateNextRecurrence(
        reminder.start_datetime,
        reminder.recurrence_interval,
        reminder.recurrence_type
      );
      const endDate = new Date(reminder.end_datetime);

      // Verificar si la próxima fecha supera la fecha de fin
      if (nextDate > endDate) {
        // Esta era la última recurrencia. Marcar como completado.
        await supabase
          .from('reminders')
          .update({ status: 'completed', notification_id: null })
          .eq('id', reminderId);
      } else {
        // Aún no termina. Reprogramar.
        const { data: pet } = await supabase
          .from('pets')
          .select('nombre')
          .eq('id', reminder.pet_id)
          .single();
        const petName = pet?.nombre || 'your pet';

        // Crear la *nueva* notificación para la *próxima* fecha
        const newNotificationId = await scheduleReminderNotification(
          { ...reminder, start_datetime: nextDate.toISOString() },
          petName
        );

        // Actualizar el recordatorio en la BD con la nueva fecha y el nuevo ID de notificación
        await supabase
          .from('reminders')
          .update({
            start_datetime: nextDate.toISOString(),
            notification_id: newNotificationId,
            status: 'pending', // Asegurarse de que siga 'pending'
          })
          .eq('id', reminderId);
      }
    }
  }
}

/**
 * Cancela una notificación programada si existe.
 */
export async function cancelScheduledNotification(notificationId: string) {
  if (!notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (e) {
    console.error('Error cancelling notification:', e);
  }
}