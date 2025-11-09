import Colors from '@/constants/Colors'; // Importamos Colors
import { supabase } from '@/lib/supabase'; // ✅ corregido
import DateTimePicker from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';
import { router } from 'expo-router';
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

export default function CreateReminderScreen() {
  const [title, setTitle] = useState('');
// ... (estados sin cambios)
  const [notes, setNotes] = useState('');
  const [type, setType] = useState<'event' | 'recurring'>('event');
  const [status, setStatus] = useState<'pending' | 'completed' | 'cancelled'>(
    'pending'
  );
  const [petId, setPetId] = useState('');
  const [pets, setPets] = useState<Pet[]>([]);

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
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('pets')
        .select('id, nombre')
        .eq('user_id', user.id);

      if (error) {
        Alert.alert('Error', 'Failed to load pets.');
      } else if (data) {
        setPets(data);
      }
    })();
  }, []);

  const handleSave = async () => {
// ... (lógica de handleSave sin cambios)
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

    if (combined < new Date()) {
      Alert.alert('Invalid Date', 'Please select a future date and time.');
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const newReminder: any = {
      user_id: user.id,
      title,
      notes: notes || null,
      type,
      status,
      pet_id: petId,
      start_datetime: combined.toISOString(),
    };

    if (type === 'recurring') {
      newReminder.recurrence_type = recurrenceType;
      newReminder.recurrence_interval = parseInt(recurrenceInterval);
    }

    const { error } = await supabase.from('reminders').insert([newReminder]);

    if (error) {
      Alert.alert('Error', error.message);
    } else {
      Alert.alert('Success', 'Reminder created successfully.');
      router.replace('/(app)/(tabs)/reminders'); // Actualizado para claridad
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container}>
        {/* 🔙 Botón Back arriba */}
        <Pressable
          style={styles.backButtonTop}
          onPress={() => router.replace('/(app)/(tabs)/reminders')}>
          <Text style={styles.backButtonText}>← Back</Text>
        </Pressable>

        <Text style={styles.title}>Create New Reminder</Text>

        <Text style={styles.label}>Title *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter title"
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
            minimumDate={new Date()}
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
                placeholder="1"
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
          placeholder="Optional notes..."
          placeholderTextColor={placeholderColor}
          value={notes}
          onChangeText={setNotes}
          multiline
        />

        <Pressable style={styles.button} onPress={handleSave}>
          <Text style={styles.buttonText}>Save Reminder</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

// Estilos dinámicos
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