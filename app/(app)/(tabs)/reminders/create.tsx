import Colors from '@/constants/Colors';
import { scheduleReminderNotification } from '@/lib/notifications';
import { supabase } from '@/lib/supabase';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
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
  { label: 'Hours', value: 'hours' },
  { label: 'Days', value: 'days' },
  { label: 'Weeks', value: 'weeks' },
  { label: 'Years', value: 'years' },
];

export default function CreateReminderScreen() {
  // --- Estados del formulario ---
  const [category, setCategory] = useState(CATEGORIES_EN[0]);
  const [subcategory, setSubcategory] = useState(SUBCATEGORIES_EN[0]);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [type, setType] = useState<'one-time' | 'recurring'>('one-time');
  const [petId, setPetId] = useState('');
  const [pets, setPets] = useState<Pet[]>([]);

  // --- Estados de tiempo ---
  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  // --- Estados de 'one-time' ---
  const [notifyBefore, setNotifyBefore] = useState('15');

  // --- Estados de 'recurring' ---
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 3600 * 1000 * 24 * 30) // Default a 30 días
  );
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [recurrenceInterval, setRecurrenceInterval] = useState('1');
  const [recurrenceUnit, setRecurrenceUnit] =
    useState<RecurrenceUnit>('days');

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

  // Cargar mascotas al iniciar
  useEffect(() => {
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('pets')
        .select('id, nombre')
        .eq('user_id', user.id);

      if (error) {
        Alert.alert('Error', 'Failed to load pets.'); // en inglés
      } else if (data) {
        setPets(data);
        if (data.length > 0) {
          setPetId(data[0].id); // Seleccionar el primero por defecto
        }
      }
    })();
  }, []);

  // --- Lógica de guardado actualizada ---
  const handleSave = async () => {
    const reminderTitle = title.trim();
    if (!reminderTitle || !petId) {
      Alert.alert(
        'Missing Information',
        'Please fill in Category, Title, and Pet.'
      );
      return;
    }

    const combined = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      time.getHours(),
      time.getMinutes()
    );

    // --- CAMBIO: Validación de fecha pasada mejorada ---
    if (combined < new Date()) {
      Alert.alert(
        'Invalid Date',
        'Start date and time must be in the future.' // Mensaje en inglés
      );
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    // Construir el objeto del recordatorio
    const newReminder: any = {
      user_id: user.id,
      category: category,
      subcategory: category !== 'Other' ? subcategory : null,
      title: reminderTitle,
      notes: notes || null,
      type: type,
      pet_id: petId,
      start_datetime: combined.toISOString(),
      status: 'pending', // Siempre 'pending' al crear
    };

    if (type === 'one-time') {
      const notifyMinutes = parseInt(notifyBefore, 10);
      if (isNaN(notifyMinutes) || notifyMinutes < 1 || notifyMinutes > 59) {
        Alert.alert(
          'Invalid Input',
          'Notify before must be a number between 1 and 59.'
        );
        return;
      }
      newReminder.notify_before_minutes = notifyMinutes;

      // --- NUEVA VALIDACIÓN ---
      // Verificar que la HORA DE NOTIFICACIÓN (no la hora del evento) sea en el futuro.
      const notificationTime = new Date(
        combined.getTime() - notifyMinutes * 60000
      );
      if (notificationTime < new Date()) {
        Alert.alert(
          'Invalid Notification Time',
          'The notification time (event time minus "notify before") is in the past. Please choose a later event time or fewer minutes before.'
        );
        return;
      }
    }

    if (type === 'recurring') {
      if (endDate <= combined) {
        Alert.alert(
          'Invalid End Date',
          'End date must be after the start date.'
        );
        return;
      }
      const interval = parseInt(recurrenceInterval, 10);
      if (isNaN(interval) || interval < 1) {
        Alert.alert(
          'Invalid Input',
          'Recurrence interval must be at least 1.'
        );
        return;
      }
      newReminder.end_datetime = endDate.toISOString();
      newReminder.recurrence_interval = interval;
      newReminder.recurrence_type = recurrenceUnit;
    }

    // Insertar en Supabase
    const { data, error } = await supabase
      .from('reminders')
      .insert([newReminder])
      .select()
      .single();

    if (error) {
      Alert.alert('Error', error.message);
    } else if (data) {
      // Programar la notificación
      const petName = pets.find((p) => p.id === petId)?.nombre || 'your pet';
      const notificationId = await scheduleReminderNotification(data, petName);

      // Actualizar el recordatorio con el ID de la notificación
      if (notificationId) {
        await supabase
          .from('reminders')
          .update({ notification_id: notificationId })
          .eq('id', data.id);
      }

      Alert.alert('Success', 'Reminder created successfully.');
      router.replace('/(app)/(tabs)/reminders');
    }
  };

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
            <Text style={styles.backButtonText}>← Back</Text>
          </Pressable>

          <Text style={styles.title}>Create New Reminder</Text>

          <Text style={styles.label}>Category *</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={category}
              onValueChange={(val) => setCategory(val)}
              style={styles.picker}
              dropdownIconColor={pickerColor}>
              {CATEGORIES_EN.map((cat) => (
                <Picker.Item key={cat} label={cat} value={cat} />
              ))}
            </Picker>
          </View>

          {/* --- Subcategoría Condicional --- */}
          {category !== 'Other' && (
            <>
              <Text style={styles.label}>Subcategory *</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={subcategory}
                  onValueChange={(val) => setSubcategory(val)}
                  style={styles.picker}
                  dropdownIconColor={pickerColor}>
                  {SUBCATEGORIES_EN.map((subcat) => (
                    <Picker.Item key={subcat} label={subcat} value={subcat} />
                  ))}
                  {/* Aquí se añadirán más subcategorías dinámicamente */}
                </Picker>
              </View>
            </>
          )}

          <Text style={styles.label}>Title *</Text>
          <TextInput
            style={styles.input}
            placeholder="E.g., Give heart medicine"
            placeholderTextColor={placeholderColor}
            value={title}
            onChangeText={setTitle}
          />

          <Text style={styles.label}>Pet *</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={petId}
              onValueChange={(val) => setPetId(val)}
              style={styles.picker}
              dropdownIconColor={pickerColor}>
              <Picker.Item label="Select a pet" value="" />
              {pets.map((p) => (
                <Picker.Item key={p.id} label={p.nombre} value={p.id} />
              ))}
            </Picker>
          </View>

          <Text style={styles.label}>Type *</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={type}
              onValueChange={(val) => setType(val as 'one-time' | 'recurring')}
              style={styles.picker}
              dropdownIconColor={pickerColor}>
              <Picker.Item label="One-Time Event" value="one-time" />
              <Picker.Item label="Recurring" value="recurring" />
            </Picker>
          </View>

          <Text style={styles.label}>Start Date *</Text>
          <Pressable
            style={styles.input}
            onPress={() => setShowDatePicker(true)}>
            <Text style={styles.dateText}>{date.toDateString()}</Text>
          </Pressable>
          {showDatePicker && (
            <DateTimePicker
            value={date}
            mode="date"
            display="default"
            minimumDate={new Date()} // Esto ya estaba y es correcto
            onChange={(event, selectedDate) => {
              setShowDatePicker(false);
              if (selectedDate) {
                setDate(selectedDate);

                // --- NUEVA LÓGICA ---
                // Si el usuario elige hoy y la hora guardada ya pasó,
                // reseteamos la hora a la hora actual.
                const today = new Date();
                const isNewDateToday =
                  selectedDate.getDate() === today.getDate() &&
                  selectedDate.getMonth() === today.getMonth() &&
                  selectedDate.getFullYear() === today.getFullYear();

                const newCombinedDateTime = new Date(
                  selectedDate.getFullYear(),
                  selectedDate.getMonth(),
                  selectedDate.getDate(),
                  time.getHours(), // Usamos la hora actual en el estado 'time'
                  time.getMinutes()
                );

                if (isNewDateToday && newCombinedDateTime < today) {
                  setTime(today); // Resetea la hora a "ahora"
                }
              }
            }}
          />
        )}

          <Text style={styles.label}>Start Time *</Text>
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
          {showTimePicker && (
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
                  Alert.alert(
                    'Invalid Time',
                    'Cannot select a time in the past for today. Setting to current time.'
                  );
                } else {
                  setTime(selectedTime);
                }
              }
            }}
          />
        )}

          {/* --- Lógica de UI para 'one-time' --- */}
          {type === 'one-time' && (
            <>
              <Text style={styles.label}>Notify Before (1-59 minutes)</Text>
              <TextInput
                style={styles.input}
                value={notifyBefore}
                onChangeText={setNotifyBefore}
                placeholder="15"
                placeholderTextColor={placeholderColor}
                keyboardType="numeric"
              />
            </>
          )}

          {/* --- Lógica de UI para 'recurring' --- */}
          {type === 'recurring' && (
            <>
              <Text style={styles.label}>Repeat Every *</Text>
              <View style={styles.repeatRow}>
                <TextInput
                  style={[styles.input, styles.repeatInput]}
                  keyboardType="numeric"
                  value={recurrenceInterval}
                  onChangeText={setRecurrenceInterval}
                  placeholder="1"
                  placeholderTextColor={placeholderColor}
                />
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
                        label={unit.label}
                        value={unit.value}
                      />
                    ))}
                  </Picker>
                </View>
              </View>

              <Text style={styles.label}>End Date *</Text>
              <Pressable
                style={styles.input}
                onPress={() => setShowEndDatePicker(true)}>
                <Text style={styles.dateText}>{endDate.toDateString()}</Text>
              </Pressable>
              {showEndDatePicker && (
                <DateTimePicker
                  value={endDate}
                  mode="date"
                  display="default"
                  minimumDate={date} // No puede terminar antes de empezar
                  onChange={(event, selectedDate) => {
                    setShowEndDatePicker(false);
                    if (selectedDate) setEndDate(selectedDate);
                  }}
                />
              )}
            </>
          )}

          <Text style={styles.label}>Notes (for notification)</Text>
          <TextInput
            style={[styles.input, { height: 80 }]}
            placeholder="E.g., 'give 1 pill with food'"
            placeholderTextColor={placeholderColor}
            value={notes}
            onChangeText={setNotes}
            multiline
          />

          <Pressable style={styles.button} onPress={handleSave}>
            <Text style={styles.buttonText}>Save Reminder</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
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
      fontSize: 24,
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
      justifyContent: 'center',
      minHeight: 50,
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
      marginBottom: 40,
    },
    buttonText: {
      color: 'white',
      fontWeight: 'bold',
      fontSize: 16,
    },
  });