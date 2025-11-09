import Colors from '@/constants/Colors'; // Importamos Colors
import { supabase } from '@/lib/supabase';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme, // Importamos useColorScheme
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Pet = {
// ... (tipo sin cambios)
  id: string;
  nombre: string;
};

export default function ReminderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [reminder, setReminder] = useState<any>(null);
// ... (estados sin cambios)
  const [pets, setPets] = useState<Pet[]>([]);

  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [type, setType] = useState<'event' | 'recurring'>('event');
  const [status, setStatus] = useState<'pending' | 'completed' | 'cancelled'>(
    'pending'
  );
  const [petId, setPetId] = useState('');
  const [petName, setPetName] = useState('');

  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const [recurrenceType, setRecurrenceType] = useState<
    'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly'
  >('daily');
  const [recurrenceInterval, setRecurrenceInterval] = useState<string>('1');

  const colorScheme = useColorScheme() ?? 'light';
  const styles = getStyles(colorScheme);
  const placeholderColor = Colors[colorScheme].icon;
  const pickerColor = Colors[colorScheme].text;

  useEffect(() => {
// ... (lógica de useEffect sin cambios)
    (async () => {
      if (!id) return;

      // Get reminder data
      const { data: reminderData, error } = await supabase
        .from('reminders')
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        Alert.alert('Error', 'Could not load reminder.');
        return;
      }

      setReminder(reminderData);
      setTitle(reminderData.title);
      setNotes(reminderData.notes || '');
      setType(reminderData.type);
      setStatus(reminderData.status);
      setPetId(reminderData.pet_id);
      setDate(new Date(reminderData.start_datetime));
      setTime(new Date(reminderData.start_datetime));

      if (reminderData.recurrence_type)
        setRecurrenceType(reminderData.recurrence_type);
      if (reminderData.recurrence_interval)
        setRecurrenceInterval(reminderData.recurrence_interval.toString());

      // Load pets
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data: petsData } = await supabase
        .from('pets')
        .select('id, nombre')
        .eq('user_id', user.id);

      if (petsData) {
        setPets(petsData);
        const pet = petsData.find((p) => p.id === reminderData.pet_id);
        if (pet) setPetName(pet.nombre);
      }
    })();
  }, [id]);

  async function handleUpdateReminder() {
// ... (lógica de handleUpdateReminder sin cambios)
    if (!title.trim() || !petId) {
      Alert.alert('Missing Information', 'Please fill in all required fields.');
      return;
    }

    const combined = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      time.getHours(),
      time.getMinutes()
    );

    if (combined < new Date() && status === 'pending') {
      Alert.alert(
        'Invalid Date',
        'Please select a future date and time for pending reminders.'
      );
      return;
    }

    const updated: any = {
      title,
      notes: notes || null,
      type,
      status,
      pet_id: petId,
      start_datetime: combined.toISOString(),
    };

    if (type === 'recurring') {
      updated.recurrence_type = recurrenceType;
      updated.recurrence_interval = parseInt(recurrenceInterval);
    } else {
      updated.recurrence_type = null;
      updated.recurrence_interval = null;
    }

    const { error } = await supabase
      .from('reminders')
      .update(updated)
      .eq('id', id);

    if (error) {
      Alert.alert('Error', error.message);
    } else {
      Alert.alert('Success', 'Reminder updated successfully.');
      router.replace('/(app)/(tabs)/reminders');
    }
  }

  async function handleDeleteReminder() {
// ... (lógica de handleDeleteReminder sin cambios)
    Alert.alert(
      'Confirm Deletion',
      'Are you sure you want to delete this reminder?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const { error } = await supabase
              .from('reminders')
              .delete()
              .eq('id', id);
            if (error) {
              Alert.alert('Error', error.message);
            } else {
              Alert.alert('Deleted', 'Reminder deleted.');
              router.replace('/(app)/(tabs)/reminders');
            }
          },
        },
      ]
    );
  }

  if (!reminder) {
    return (
      <View style={styles.loaderContainer}>
        <Text style={styles.title}>Loading...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container}>
        {/* 🔙 Back button */}
        <Pressable
          style={styles.backButtonTop}
          onPress={() => router.replace('/(app)/(tabs)/reminders')}>
          <Text style={styles.backButtonText}>← Back</Text>
        </Pressable>

        {/* Show pet name dynamically */}
        <Text style={styles.title}>Reminder for {petName || 'Pet'}</Text>

        <Text style={styles.label}>Title *</Text>
        <TextInput
          style={styles.input}
          value={title}
          onChangeText={setTitle}
          placeholderTextColor={placeholderColor}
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
            onValueChange={(val) => setType(val)}
            style={styles.picker}
            dropdownIconColor={pickerColor}>
            <Picker.Item label="Event (one-time)" value="event" />
            <Picker.Item label="Recurring" value="recurring" />
          </Picker>
        </View>

        <Text style={styles.label}>Status *</Text>
        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={status}
            onValueChange={(val) => setStatus(val)}
            style={styles.picker}
            dropdownIconColor={pickerColor}>
            <Picker.Item label="Pending" value="pending" />
            <Picker.Item label="Completed" value="completed" />
            <Picker.Item label="Cancelled" value="cancelled" />
          </Picker>
        </View>

        <Text style={styles.label}>Start Date *</Text>
        <Pressable style={styles.input} onPress={() => setShowDatePicker(true)}>
          <Text style={styles.dateText}>{date.toDateString()}</Text>
        </Pressable>
        {showDatePicker && (
          <DateTimePicker
            value={date}
            mode="date"
            display="default"
            onChange={(event, selectedDate) => {
              setShowDatePicker(false);
              if (selectedDate) setDate(selectedDate);
            }}
          />
        )}

        <Text style={styles.label}>Start Time *</Text>
        <Pressable style={styles.input} onPress={() => setShowTimePicker(true)}>
          <Text style={styles.dateText}>
            {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </Pressable>
        {showTimePicker && (
          <DateTimePicker
            value={time}
            mode="time"
            display="default"
            onChange={(event, selectedTime) => {
              setShowTimePicker(false);
              if (selectedTime) setTime(selectedTime);
            }}
          />
        )}

        {type === 'recurring' && (
          <>
            <Text style={styles.label}>Repeat Every *</Text>
            <View style={styles.repeatRow}>
              <TextInput
                style={[styles.input, styles.repeatInput]}
                keyboardType="numeric"
                value={recurrenceInterval}
                onChangeText={setRecurrenceInterval}
                placeholderTextColor={placeholderColor}
              />
              <View
                style={[styles.pickerContainer, { flex: 1, marginLeft: 8 }]}>
                <Picker
                  selectedValue={recurrenceType}
                  onValueChange={(val) => setRecurrenceType(val)}
                  style={styles.picker}
                  dropdownIconColor={pickerColor}>
                  <Picker.Item label="Hours" value="hourly" />
                  <Picker.Item label="Days" value="daily" />
                  <Picker.Item label="Weeks" value="weekly" />
                  <Picker.Item label="Months" value="monthly" />
                  <Picker.Item label="Years" value="yearly" />
                </Picker>
              </View>
            </View>
          </>
        )}

        <Text style={styles.label}>Notes</Text>
        <TextInput
          style={[styles.input, { height: 80 }]}
          value={notes}
          onChangeText={setNotes}
          multiline
          placeholder="Optional notes..."
          placeholderTextColor={placeholderColor}
        />

        <Pressable style={styles.button} onPress={handleUpdateReminder}>
          <Text style={styles.buttonText}>Save Changes</Text>
        </Pressable>

        <Pressable style={styles.deleteButton} onPress={handleDeleteReminder}>
          <Text style={styles.buttonText}>Delete Reminder</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

// Estilos dinámicos (idénticos a create.tsx, excepto por el botón de borrar)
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
      backgroundColor: '#FF3B30', // El color rojo es semántico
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