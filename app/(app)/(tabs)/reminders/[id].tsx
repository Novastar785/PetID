import ModernAlert from '@/components/ModernAlert';
import Colors from '@/constants/Colors';
import { database } from '@/lib/database';
import {
  cancelScheduledNotification,
  scheduleReminderNotification,
} from '@/lib/notifications';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Pet = {
  id: string;
  nombre: string;
};

// --- Tipos en Inglés ---
type RecurrenceUnit = 'hours' | 'days' | 'weeks' | 'years';

// --- Constantes en Inglés ---
const CATEGORIES_EN = [
  'Medical',
  'Vet Visits',
  'Hygiene',
  'Cleaning',
  'Activities',
  'Food',
  'Other',
];

const SUBCATEGORIES_EN = ['Other']; // Por ahora, solo 'Other'

const RECURRENCE_UNITS_EN: { label: string; value: RecurrenceUnit }[] = [
  { label: 'hours', value: 'hours' },
  { label: 'days', value: 'days' },
  { label: 'weeks', value: 'weeks' },
  { label: 'years', value: 'years' },
];

export default function ReminderDetailScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [reminder, setReminder] = useState<any>(null);
  const [pets, setPets] = useState<Pet[]>([]);

  // --- Estados del formulario ---
  const [category, setCategory] = useState(CATEGORIES_EN[0]);
  const [subcategory, setSubcategory] = useState(SUBCATEGORIES_EN[0]);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [type, setType] = useState<'one-time' | 'recurring'>('one-time');
  const [status, setStatus] = useState<'pending' | 'completed' | 'cancelled'>(
    'pending'
  );
  const [petId, setPetId] = useState('');
  const [petName, setPetName] = useState('');
  const [originalNotificationId, setOriginalNotificationId] = useState<
    string | null
  >(null);

  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  // UI States for iOS Custom Pickers
  const [showStatusPicker, setShowStatusPicker] = useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [showSubcategoryPicker, setShowSubcategoryPicker] = useState(false);
  const [showPetPicker, setShowPetPicker] = useState(false);
  const [showTypePicker, setShowTypePicker] = useState(false);
  const [showUnitPicker, setShowUnitPicker] = useState(false);

  const [notifyBefore, setNotifyBefore] = useState('15');

  const [endDate, setEndDate] = useState(new Date());
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [recurrenceInterval, setRecurrenceInterval] = useState('1');
  const [recurrenceUnit, setRecurrenceUnit] =
    useState<RecurrenceUnit>('days');
  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    type: 'success' | 'error' | 'info';
    onClose?: () => void;
  }>({
    visible: false,
    title: '',
    message: '',
    type: 'success',
  });

  const colorScheme = useColorScheme() ?? 'light';
  const styles = getStyles(colorScheme);
  const placeholderColor = Colors[colorScheme].icon;
  const pickerColor = Colors[colorScheme].text;

  // --- NUEVO: Helper para saber si la fecha seleccionada es hoy ---
  const isSelectedDateToday = () => {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  const getCategoryLabel = (cat: string) => {
    const key = 'reminders.categories.' + cat.toLowerCase().replace(' ', '_');
    return t(key, cat);
  };

  useEffect(() => {
    (async () => {
      if (!id) return;

      try {
        // 1. Cargar el recordatorio localmente
        const allReminders = await database.getReminders();
        const reminderData = allReminders.find((r) => r.id === id);

        if (!reminderData) {
          setAlertConfig({
            visible: true,
            title: t('common.error'),
            message: t('reminders.not_found'),
            type: 'error',
          });
          return;
        }

        setReminder(reminderData);
        setCategory(reminderData.category || CATEGORIES_EN[0]);
        setSubcategory(reminderData.subcategory || SUBCATEGORIES_EN[0]);
        setTitle(reminderData.title);
        setNotes(reminderData.notes || '');
        setType(reminderData.type as any);
        setStatus(reminderData.status as any);
        setPetId(reminderData.pet_id || '');
        setDate(new Date(reminderData.start_datetime));
        setTime(new Date(reminderData.start_datetime));
        setOriginalNotificationId(reminderData.notification_id || null);

        // Cargar campos específicos de tipo
        if (reminderData.type === 'one-time') {
          setNotifyBefore(String(reminderData.notify_before_minutes || '15'));
        }
        if (reminderData.type === 'recurring') {
          setEndDate(new Date(reminderData.end_datetime || Date.now()));
          setRecurrenceInterval(String(reminderData.recurrence_interval || '1'));
          setRecurrenceUnit(reminderData.recurrence_type as any || 'days');
        }

        // 2. Cargar las mascotas locales
        const petsData = await database.getPets();
        setPets(petsData);
        const pet = petsData.find((p) => p.id === reminderData.pet_id);
        if (pet) setPetName(pet.nombre);
      } catch (e) {
        setAlertConfig({
          visible: true,
          title: t('common.error'),
          message: t('common.error_load'),
          type: 'error',
        });
      }
    })();
  }, [id]);

  // --- Lógica de actualización ---
  async function handleUpdateReminder() {
    const reminderTitle = title.trim();
    if (!reminderTitle || !petId) {
      setAlertConfig({
        visible: true,
        title: t('common.missing_info'),
        message: t('reminders.validation_msg'),
        type: 'error',
      });
      return;
    }

    const combined = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      time.getHours(),
      time.getMinutes()
    );

    // --- CAMBIO: Validación de fecha pasada añadida ---
    if (combined < new Date() && status === 'pending') {
      setAlertConfig({
        visible: true,
        title: t('reminders.invalid_date'),
        message: t('reminders.past_date_msg'),
        type: 'error',
      });
      return;
    }

    // Cancelar la notificación antigua antes de crear una nueva
    if (originalNotificationId) {
      await cancelScheduledNotification(originalNotificationId);
    }

    // Construir el objeto actualizado
    const updated: any = {
      id: id, // ID necesario para la reprogramación
      category: category,
      subcategory: category !== 'Other' ? subcategory : null,
      title: reminderTitle,
      notes: notes || null,
      type: type,
      status: status, // Preservar el estado
      pet_id: petId,
      start_datetime: combined.toISOString(),
      notification_id: null, // Se resetea
      // Resetear campos para evitar datos cruzados
      notify_before_minutes: null,
      end_datetime: null,
      recurrence_interval: null,
      recurrence_type: null,
    };

    if (type === 'one-time') {
      const notifyMinutes = parseInt(notifyBefore, 10);
      if (isNaN(notifyMinutes) || notifyMinutes < 1 || notifyMinutes > 59) {
        setAlertConfig({
          visible: true,
          title: t('common.invalid_input'),
          message: t('reminders.notify_error'),
          type: 'error',
        });
        return;
      }
      updated.notify_before_minutes = notifyMinutes;

      // --- NUEVA VALIDACIÓN ---
      // Solo validar si el recordatorio está 'pending', ya que uno completado puede estar en el pasado.
      if (status === 'pending') {
        const notificationTime = new Date(
          combined.getTime() - notifyMinutes * 60000
        );
        // Pre-check removed to allow fallback logic in notifications.ts
        // if (notificationTime < new Date()) ...
      }
    }

    if (type === 'recurring') {
      if (endDate <= combined) {
        setAlertConfig({
          visible: true,
          title: t('reminders.invalid_end_date'),
          message: t('reminders.end_date_error'),
          type: 'error',
        });
        return;
      }
      const interval = parseInt(recurrenceInterval, 10);
      if (isNaN(interval) || interval < 1) {
        setAlertConfig({
          visible: true,
          title: t('common.invalid_input'),
          message: t('reminders.interval_error'),
          type: 'error',
        });
        return;
      }
      updated.end_datetime = endDate.toISOString();
      updated.recurrence_interval = interval;
      updated.recurrence_type = recurrenceUnit;
    }

    // Volver a programar solo si el recordatorio sigue 'pending'
    let newNotificationId = null;
    if (status === 'pending') {
      const petName = pets.find((p) => p.id === petId)?.nombre || 'your pet';
      newNotificationId = await scheduleReminderNotification(updated, petName);
      if (newNotificationId) {
        updated.notification_id = newNotificationId;
      }
    }

    // Actualizar Localmente
    try {
      await database.saveReminder(updated);
      setAlertConfig({
        visible: true,
        title: t('common.success'),
        message: t('reminders.update_success'),
        type: 'success',
        onClose: () => router.replace('/(app)/(tabs)/reminders'),
      });
    } catch (error: any) {
      setAlertConfig({
        visible: true,
        title: t('common.error'),
        message: error.message,
        type: 'error',
      });
    }
  }

  // --- Lógica de borrado ---
  async function handleDeleteReminder() {
    Alert.alert(
      t('reminders.confirm_delete'),
      t('reminders.delete_msg'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: async () => {
            // Cancelar notificación programada
            if (originalNotificationId) {
              await cancelScheduledNotification(originalNotificationId);
            }
            // Borrar Localmente
            try {
              await database.deleteReminder(id);
              setAlertConfig({
                visible: true,
                title: t('common.success'),
                message: t('reminders.delete_success'),
                type: 'success',
                onClose: () => router.replace('/(app)/(tabs)/reminders'),
              });
            } catch (error: any) {
              setAlertConfig({
                visible: true,
                title: t('common.error'),
                message: error.message,
                type: 'error',
              });
            }
          },
        },
      ]
    );
  }

  if (!reminder) {
    return (
      <View style={styles.loaderContainer}>
        <Text style={styles.title}>{t('common.loading')}</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'} // --- CAMBIO: Corregido a 'height' para Android
      >
        <ScrollView
          style={styles.container}
          keyboardShouldPersistTaps="handled" // --- CAMBIO: Añadido
        >
          <Pressable
            style={styles.backButtonTop}
            onPress={() => router.replace('/(app)/(tabs)/reminders')}>
            <Text style={styles.backButtonText}>← {t('common.back')}</Text>
          </Pressable>

          <Text style={styles.title}>{t('reminders.edit_title')}</Text>

          <Text style={styles.label}>{t('reminders.status_label', 'Status')} *</Text>
          {Platform.OS === 'ios' ? (
            <>
              <Pressable
                style={styles.input}
                onPress={() => setShowStatusPicker(true)}
              >
                <Text style={{ fontSize: 16, color: Colors[colorScheme].text }}>
                  {status === 'pending' ? t('reminders.status.pending') : status === 'completed' ? t('reminders.status.completed') : t('reminders.status.cancelled')}
                </Text>
              </Pressable>
              <Modal
                animationType="slide"
                transparent={true}
                visible={showStatusPicker}
                onRequestClose={() => setShowStatusPicker(false)}
              >
                <View style={styles.modalOverlay}>
                  <View style={[styles.modalContent, { backgroundColor: Colors[colorScheme].card }]}>
                    <View style={styles.modalHeader}>
                      <Pressable
                        onPress={() => setShowStatusPicker(false)}
                        style={{ padding: 10 }}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Text style={{ color: Colors[colorScheme].tint, fontSize: 16, fontWeight: 'bold' }}>{t('common.ok')}</Text>
                      </Pressable>
                    </View>
                    <Picker
                      selectedValue={status}
                      onValueChange={(val) => setStatus(val as any)}
                      style={{ width: '100%', height: 200 }}
                    >
                      <Picker.Item label={t('reminders.status.pending')} value="pending" />
                      <Picker.Item label={t('reminders.status.completed')} value="completed" />
                      <Picker.Item label={t('reminders.status.cancelled')} value="cancelled" />
                    </Picker>
                  </View>
                </View>
              </Modal>
            </>
          ) : (
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={status}
                onValueChange={(val) => setStatus(val as any)}
                style={styles.picker}
                dropdownIconColor={pickerColor}>
                <Picker.Item label={t('reminders.status.pending')} value="pending" />
                <Picker.Item label={t('reminders.status.completed')} value="completed" />
                <Picker.Item label={t('reminders.status.cancelled')} value="cancelled" />
              </Picker>
            </View>
          )}

          <Text style={styles.label}>{t('reminders.category_label')} *</Text>
          {Platform.OS === 'ios' ? (
            <>
              <Pressable
                style={styles.input}
                onPress={() => setShowCategoryPicker(true)}
              >
                <Text style={{ fontSize: 16, color: Colors[colorScheme].text }}>
                  {getCategoryLabel(category)}
                </Text>
              </Pressable>
              <Modal
                animationType="slide"
                transparent={true}
                visible={showCategoryPicker}
                onRequestClose={() => setShowCategoryPicker(false)}
              >
                <View style={styles.modalOverlay}>
                  <View style={[styles.modalContent, { backgroundColor: Colors[colorScheme].card }]}>
                    <View style={styles.modalHeader}>
                      <Pressable
                        onPress={() => setShowCategoryPicker(false)}
                        style={{ padding: 10 }}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Text style={{ color: Colors[colorScheme].tint, fontSize: 16, fontWeight: 'bold' }}>{t('common.ok')}</Text>
                      </Pressable>
                    </View>
                    <Picker
                      selectedValue={category}
                      onValueChange={(val) => setCategory(val)}
                      style={{ width: '100%', height: 200 }}
                    >
                      {CATEGORIES_EN.map((cat) => (
                        <Picker.Item key={cat} label={getCategoryLabel(cat)} value={cat} />
                      ))}
                    </Picker>
                  </View>
                </View>
              </Modal>
            </>
          ) : (
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={category}
                onValueChange={(val) => setCategory(val)}
                style={styles.picker}
                dropdownIconColor={pickerColor}>
                {CATEGORIES_EN.map((cat) => (
                  <Picker.Item key={cat} label={getCategoryLabel(cat)} value={cat} />
                ))}
              </Picker>
            </View>
          )}

          {category !== 'Other' && (
            <>
              <Text style={styles.label}>{t('reminders.subcategory_label')} *</Text>
              {Platform.OS === 'ios' ? (
                <>
                  <Pressable
                    style={styles.input}
                    onPress={() => setShowSubcategoryPicker(true)}
                  >
                    <Text style={{ fontSize: 16, color: Colors[colorScheme].text }}>
                      {subcategory}
                    </Text>
                  </Pressable>
                  <Modal
                    animationType="slide"
                    transparent={true}
                    visible={showSubcategoryPicker}
                    onRequestClose={() => setShowSubcategoryPicker(false)}
                  >
                    <View style={styles.modalOverlay}>
                      <View style={[styles.modalContent, { backgroundColor: Colors[colorScheme].card }]}>
                        <View style={styles.modalHeader}>
                          <Pressable
                            onPress={() => setShowSubcategoryPicker(false)}
                            style={{ padding: 10 }}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                          >
                            <Text style={{ color: Colors[colorScheme].tint, fontSize: 16, fontWeight: 'bold' }}>{t('common.ok')}</Text>
                          </Pressable>
                        </View>
                        <Picker
                          selectedValue={subcategory}
                          onValueChange={(val) => setSubcategory(val)}
                          style={{ width: '100%', height: 200 }}
                        >
                          {SUBCATEGORIES_EN.map((subcat) => (
                            <Picker.Item key={subcat} label={t('reminders.categories.' + subcat.toLowerCase(), subcat)} value={subcat} />
                          ))}
                        </Picker>
                      </View>
                    </View>
                  </Modal>
                </>
              ) : (
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={subcategory}
                    onValueChange={(val) => setSubcategory(val)}
                    style={styles.picker}
                    dropdownIconColor={pickerColor}>
                    {SUBCATEGORIES_EN.map((subcat) => (
                      <Picker.Item key={subcat} label={t('reminders.categories.' + subcat.toLowerCase(), subcat)} value={subcat} />
                    ))}
                  </Picker>
                </View>
              )}
            </>
          )}

          <Text style={styles.label}>{t('reminders.title_label')} *</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder={t('reminders.title_ph')}
            placeholderTextColor={placeholderColor}
          />

          <Text style={styles.label}>{t('reminders.pet_label')} *</Text>
          {Platform.OS === 'ios' ? (
            <>
              <Pressable
                style={styles.input}
                onPress={() => setShowPetPicker(true)}
              >
                <Text style={{ fontSize: 16, color: petId ? Colors[colorScheme].text : placeholderColor }}>
                  {petId && pets.find(p => p.id === petId)?.nombre || t('reminders.select_pet')}
                </Text>
              </Pressable>
              <Modal
                animationType="slide"
                transparent={true}
                visible={showPetPicker}
                onRequestClose={() => setShowPetPicker(false)}
              >
                <View style={styles.modalOverlay}>
                  <View style={[styles.modalContent, { backgroundColor: Colors[colorScheme].card }]}>
                    <View style={styles.modalHeader}>
                      <Pressable
                        onPress={() => setShowPetPicker(false)}
                        style={{ padding: 10 }}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Text style={{ color: Colors[colorScheme].tint, fontSize: 16, fontWeight: 'bold' }}>{t('common.ok')}</Text>
                      </Pressable>
                    </View>
                    <Picker
                      selectedValue={petId}
                      onValueChange={(val) => setPetId(val)}
                      style={{ width: '100%', height: 200 }}
                    >
                      <Picker.Item label={t('reminders.select_pet')} value="" />
                      {pets.map((p) => (
                        <Picker.Item key={p.id} label={p.nombre} value={p.id} />
                      ))}
                    </Picker>
                  </View>
                </View>
              </Modal>
            </>
          ) : (
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={petId}
                onValueChange={(val) => setPetId(val)}
                style={styles.picker}
                dropdownIconColor={pickerColor}
                itemStyle={{ fontSize: 16 }}>
                <Picker.Item label={t('reminders.select_pet')} value="" />
                {pets.map((p) => (
                  <Picker.Item key={p.id} label={p.nombre} value={p.id} />
                ))}
              </Picker>
            </View>
          )}


          <Text style={styles.label}>{t('reminders.type_label')} *</Text>
          {Platform.OS === 'ios' ? (
            <>
              <Pressable
                style={styles.input}
                onPress={() => setShowTypePicker(true)}
              >
                <Text style={{ fontSize: 16, color: Colors[colorScheme].text }}>
                  {type === 'one-time' ? t('reminders.types.one-time') : t('reminders.types.recurring')}
                </Text>
              </Pressable>
              <Modal
                animationType="slide"
                transparent={true}
                visible={showTypePicker}
                onRequestClose={() => setShowTypePicker(false)}
              >
                <View style={styles.modalOverlay}>
                  <View style={[styles.modalContent, { backgroundColor: Colors[colorScheme].card }]}>
                    <View style={styles.modalHeader}>
                      <Pressable
                        onPress={() => setShowTypePicker(false)}
                        style={{ padding: 10 }}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Text style={{ color: Colors[colorScheme].tint, fontSize: 16, fontWeight: 'bold' }}>{t('common.ok')}</Text>
                      </Pressable>
                    </View>
                    <Picker
                      selectedValue={type}
                      onValueChange={(val) => setType(val as 'one-time' | 'recurring')}
                      style={{ width: '100%', height: 200 }}
                    >
                      <Picker.Item label={t('reminders.types.one-time')} value="one-time" />
                      <Picker.Item label={t('reminders.types.recurring')} value="recurring" />
                    </Picker>
                  </View>
                </View>
              </Modal>
            </>
          ) : (
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={type}
                onValueChange={(val) => setType(val as 'one-time' | 'recurring')}
                style={styles.picker}
                dropdownIconColor={pickerColor}>
                <Picker.Item label={t('reminders.types.one-time')} value="one-time" />
                <Picker.Item label={t('reminders.types.recurring')} value="recurring" />
              </Picker>
            </View>
          )}

          <Text style={styles.label}>{t('reminders.date_label')} *</Text>
          <Pressable
            style={styles.input}
            onPress={() => setShowDatePicker(true)}>
            <Text style={styles.dateText}>{date.toDateString()}</Text>
          </Pressable>
          {Platform.OS === 'ios' ? (
            <Modal
              animationType="slide"
              transparent={true}
              visible={showDatePicker}
              onRequestClose={() => setShowDatePicker(false)}
            >
              <View style={styles.modalOverlay}>
                <View style={[styles.modalContent, { backgroundColor: Colors[colorScheme].card }]}>
                  <View style={styles.modalHeader}>
                    <Pressable onPress={() => {
                      setShowDatePicker(false);
                      // --- NUEVA LÓGICA ---
                      const today = new Date();
                      const isNewDateToday =
                        date.getDate() === today.getDate() &&
                        date.getMonth() === today.getMonth() &&
                        date.getFullYear() === today.getFullYear();

                      const newCombinedDateTime = new Date(
                        date.getFullYear(),
                        date.getMonth(),
                        date.getDate(),
                        time.getHours(),
                        time.getMinutes()
                      );

                      if (isNewDateToday && newCombinedDateTime < today) {
                        setTime(today); // Resetea la hora a "ahora"
                      }
                    }}>
                      <Text style={{ color: Colors[colorScheme].tint, fontSize: 16, fontWeight: 'bold' }}>{t('common.ok')}</Text>
                    </Pressable>
                  </View>
                  <DateTimePicker
                    value={date}
                    mode="date"
                    display="spinner"
                    minimumDate={new Date()}
                    onChange={(event, selectedDate) => {
                      if (selectedDate) setDate(selectedDate);
                    }}
                    style={{ height: 200 }}
                    textColor={Colors[colorScheme].text}
                  />
                </View>
              </View>
            </Modal>
          ) : (
            showDatePicker && (
              <DateTimePicker
                value={date}
                mode="date"
                display="default"
                // --- CAMBIO: minimumDate añadido ---
                minimumDate={new Date()}
                onChange={(event, selectedDate) => {
                  setShowDatePicker(false);
                  if (selectedDate) {
                    setDate(selectedDate);

                    // --- NUEVA LÓGICA ---
                    const today = new Date();
                    const isNewDateToday =
                      selectedDate.getDate() === today.getDate() &&
                      selectedDate.getMonth() === today.getMonth() &&
                      selectedDate.getFullYear() === today.getFullYear();

                    const newCombinedDateTime = new Date(
                      selectedDate.getFullYear(),
                      selectedDate.getMonth(),
                      selectedDate.getDate(),
                      time.getHours(),
                      time.getMinutes()
                    );

                    if (isNewDateToday && newCombinedDateTime < today) {
                      setTime(today); // Resetea la hora a "ahora"
                    }
                  }
                }}
              />
            )
          )}

          <Text style={styles.label}>{t('reminders.time_label')} *</Text>
          <Pressable
            style={styles.input}
            onPress={() => setShowTimePicker(true)}>
            <Text style={styles.dateText}>
              {time.toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </Text>
          </Pressable>
          {Platform.OS === 'ios' ? (
            <Modal
              animationType="slide"
              transparent={true}
              visible={showTimePicker}
              onRequestClose={() => setShowTimePicker(false)}
            >
              <View style={styles.modalOverlay}>
                <View style={[styles.modalContent, { backgroundColor: Colors[colorScheme].card }]}>
                  <View style={styles.modalHeader}>
                    <Pressable onPress={() => {
                      setShowTimePicker(false);
                      // Forzar a la hora actual si seleccionan un tiempo pasado hoy
                      const now = new Date();
                      if (isSelectedDateToday() && time < now) {
                        setTime(now);
                        setAlertConfig({
                          visible: true,
                          title: t('common.error'),
                          message: t('reminders.time_past_error'),
                          type: 'error',
                        });
                      }
                    }}>
                      <Text style={{ color: Colors[colorScheme].tint, fontSize: 16, fontWeight: 'bold' }}>{t('common.ok')}</Text>
                    </Pressable>
                  </View>
                  <DateTimePicker
                    value={time}
                    mode="time"
                    display="spinner"
                    minimumDate={isSelectedDateToday() ? new Date() : undefined}
                    onChange={(event, selectedTime) => {
                      if (selectedTime) setTime(selectedTime);
                    }}
                    style={{ height: 200 }}
                    textColor={Colors[colorScheme].text}
                  />
                </View>
              </View>
            </Modal>
          ) : (
            showTimePicker && (
              <DateTimePicker
                value={time}
                mode="time"
                display="default"
                // --- CAMBIO: Corregido de 'minimumTime' a 'minimumDate' ---
                minimumDate={isSelectedDateToday() ? new Date() : undefined}
                onChange={(event, selectedTime) => {
                  setShowTimePicker(false);
                  if (selectedTime) {
                    // Forzar a la hora actual si seleccionan un tiempo pasado hoy
                    const now = new Date();
                    if (isSelectedDateToday() && selectedTime < now) {
                      setTime(now);
                      setAlertConfig({
                        visible: true,
                        title: t('common.error'),
                        message: t('reminders.time_past_error'),
                        type: 'error',
                      });
                    } else {
                      setTime(selectedTime);
                    }
                  }
                }}
              />
            )
          )}

          {type === 'one-time' && (
            <>
              <Text style={styles.label}>{t('reminders.notify_before')}</Text>
              <TextInput
                style={styles.input}
                value={notifyBefore}
                onChangeText={setNotifyBefore}
                placeholder="15"
                placeholderTextColor={placeholderColor}
                keyboardType="numeric"
                returnKeyType="done"
                onSubmitEditing={Keyboard.dismiss}
              />
            </>
          )}

          {type === 'recurring' && (
            <>
              <Text style={styles.label}>{t('reminders.repeat')}</Text>
              <View style={styles.repeatRow}>
                <TextInput
                  style={[styles.input, styles.repeatInput]}
                  keyboardType="numeric"
                  value={recurrenceInterval}
                  onChangeText={setRecurrenceInterval}
                  placeholder="1"
                  placeholderTextColor={placeholderColor}
                  returnKeyType="done"
                  onSubmitEditing={Keyboard.dismiss}
                />
                {Platform.OS === 'ios' ? (
                  <>
                    <Pressable
                      style={[styles.input, { flex: 0.6, marginLeft: 8 }]}
                      onPress={() => setShowUnitPicker(true)}
                    >
                      <Text style={{ fontSize: 16, color: Colors[colorScheme].text }}>{t('reminders.units.' + recurrenceUnit, recurrenceUnit)}</Text>
                    </Pressable>
                    <Modal
                      animationType="slide"
                      transparent={true}
                      visible={showUnitPicker}
                      onRequestClose={() => setShowUnitPicker(false)}
                    >
                      <View style={styles.modalOverlay}>
                        <View style={[styles.modalContent, { backgroundColor: Colors[colorScheme].card }]}>
                          <View style={styles.modalHeader}>
                            <Pressable onPress={() => setShowUnitPicker(false)}>
                              <Text style={{ color: Colors[colorScheme].tint, fontSize: 16, fontWeight: 'bold' }}>{t('common.ok')}</Text>
                            </Pressable>
                          </View>
                          <Picker
                            selectedValue={recurrenceUnit}
                            onValueChange={(val) => setRecurrenceUnit(val)}
                            style={{ width: '100%', height: 200 }}
                          >
                            {RECURRENCE_UNITS_EN.map((unit) => (
                              <Picker.Item
                                key={unit.value}
                                label={t('reminders.units.' + unit.value, unit.label)}
                                value={unit.value}
                              />
                            ))}
                          </Picker>
                        </View>
                      </View>
                    </Modal>
                  </>
                ) : (
                  <View
                    style={[
                      styles.pickerContainer,
                      { flex: 1, marginLeft: 8 },
                    ]}>
                    <Picker
                      selectedValue={recurrenceUnit}
                      onValueChange={(val) => setRecurrenceUnit(val)}
                      style={styles.picker}
                      dropdownIconColor={pickerColor}>
                      {RECURRENCE_UNITS_EN.map((unit) => (
                        <Picker.Item
                          key={unit.value}
                          label={t('reminders.units.' + unit.value, unit.label)}
                          value={unit.value}
                        />
                      ))}
                    </Picker>
                  </View>
                )}
              </View>

              <Text style={styles.label}>{t('reminders.end_date')} *</Text>
              <Pressable
                style={styles.input}
                onPress={() => setShowEndDatePicker(true)}>
                <Text style={styles.dateText}>{endDate.toDateString()}</Text>
              </Pressable>
              {Platform.OS === 'ios' ? (
                <Modal
                  animationType="slide"
                  transparent={true}
                  visible={showEndDatePicker}
                  onRequestClose={() => setShowEndDatePicker(false)}
                >
                  <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: Colors[colorScheme].card }]}>
                      <View style={styles.modalHeader}>
                        <Pressable onPress={() => setShowEndDatePicker(false)}>
                          <Text style={{ color: Colors[colorScheme].tint, fontSize: 16, fontWeight: 'bold' }}>{t('common.ok')}</Text>
                        </Pressable>
                      </View>
                      <DateTimePicker
                        value={endDate}
                        mode="date"
                        display="spinner"
                        minimumDate={date}
                        onChange={(event, selectedDate) => {
                          if (selectedDate) setEndDate(selectedDate);
                        }}
                        style={{ height: 200 }}
                        textColor={Colors[colorScheme].text}
                      />
                    </View>
                  </View>
                </Modal>
              ) : (
                showEndDatePicker && (
                  <DateTimePicker
                    value={endDate}
                    mode="date"
                    display="default"
                    minimumDate={date}
                    onChange={(event, selectedDate) => {
                      setShowEndDatePicker(false);
                      if (selectedDate) setEndDate(selectedDate);
                    }}
                  />
                )
              )}
            </>
          )}

          <Text style={styles.label}>{t('reminders.notes')}</Text>
          <TextInput
            style={[styles.input, { height: 80 }]}
            value={notes}
            onChangeText={setNotes}
            multiline
            placeholder={t('reminders.notes_ph')}
            placeholderTextColor={placeholderColor}
          />

          <Pressable style={styles.button} onPress={handleUpdateReminder}>
            <Text style={styles.buttonText}>{t('profile.edit.save')}</Text>
          </Pressable>

          <Pressable style={styles.deleteButton} onPress={handleDeleteReminder}>
            <Text style={styles.buttonText}>{t('reminders.delete_reminder')}</Text>
          </Pressable>

          {/* Spacer for floating tab bar */}
          <View style={{ height: 100 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      <ModernAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={() => {
          if (alertConfig.onClose) {
            alertConfig.onClose();
          }
          setAlertConfig((prev) => ({ ...prev, visible: false }));
        }}
      />
    </SafeAreaView >
  );
}

// --- Estilos (sin cambios en los nombres) ---
const getStyles = (theme: 'light' | 'dark') =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: Colors[theme].background,
    },
    container: {
      flex: 1,
      backgroundColor: Colors[theme].background,
      padding: 20,
    },
    loaderContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: Colors[theme].background,
    },
    backButtonTop: {
      marginBottom: 10,
      alignSelf: 'flex-start',
    },
    backButtonText: {
      color: Colors[theme].tint,
      fontSize: 16,
      fontWeight: 'bold',
    },
    title: {
      fontSize: 22,
      fontWeight: 'bold',
      color: Colors[theme].text,
      marginBottom: 20,
      textAlign: 'center',
    },
    label: {
      fontSize: 16,
      marginBottom: 5,
      marginTop: 10,
      color: Colors[theme].text,
    },
    input: {
      borderWidth: 1,
      borderColor: Colors[theme].border,
      backgroundColor: Colors[theme].card,
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 16,
      color: Colors[theme].text,
      marginBottom: 12,
      minHeight: 50,
      justifyContent: 'center',
    },
    readOnlyInput: {
      color: Colors[theme].icon,
      backgroundColor: Colors[theme].border,
    },
    dateText: {
      color: Colors[theme].text,
      fontSize: 16,
    },
    pickerContainer: {
      borderWidth: 1,
      borderColor: Colors[theme].border,
      backgroundColor: Colors[theme].card,
      borderRadius: 8,
      marginBottom: 12,
    },
    picker: {
      color: Colors[theme].text,
      height: 50,
    },
    repeatRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
    },
    repeatInput: {
      flex: 0.4,
      textAlign: 'center',
    },
    button: {
      backgroundColor: Colors[theme].tint,
      borderRadius: 8,
      paddingVertical: 12,
      alignItems: 'center',
      marginTop: 15,
    },
    deleteButton: {
      backgroundColor: '#FF3B30',
      borderRadius: 8,
      paddingVertical: 12,
      alignItems: 'center',
      marginTop: 15,
      marginBottom: 40,
    },
    buttonText: {
      color: 'white',
      fontWeight: 'bold',
      fontSize: 16,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.2)', // Much subtler dim
      justifyContent: 'flex-end',
    },
    modalContent: {
      paddingBottom: 40,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      shadowColor: "#000",
      shadowOffset: {
        width: 0,
        height: -4,
      },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 5,
    },
    modalHeader: {
      alignItems: 'flex-end',
      padding: 15,
      borderBottomWidth: 1,
      borderBottomColor: '#eee',
    }
  });