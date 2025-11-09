import { Text, View } from '@/components/Themed';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Image, LogBox, Pressable, ScrollView, StyleSheet, TextInput } from 'react-native';

import { supabase } from '@/lib/supabase';

import DateTimePicker from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';

import { decode } from 'base64-arraybuffer';
import * as ImagePicker from 'expo-image-picker';

// ¡NUEVO! Esta es la línea que faltaba
import { Ionicons } from '@expo/vector-icons';

LogBox.ignoreLogs([
  '[expo-image-picker] `ImagePicker.MediaTypeOptions` have been deprecated',
]);

type Especie = 'Gato' | 'Perro';
type Genero = 'Macho' | 'Hembra';

export default function AddPetScreen() {
  const [nombre, setNombre] = useState('');
  const [especie, setEspecie] = useState<Especie>('Gato');
  const [genero, setGenero] = useState<Genero | undefined>(undefined);
  const [fecha, setFecha] = useState(new Date());
  const [fechaTexto, setFechaTexto] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [numeroChip, setNumeroChip] = useState('');
  const [notas, setNotas] = useState('');
  
  const [localImage, setLocalImage] = useState<ImagePicker.ImagePickerAsset | null>(null);

  const onDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setFecha(selectedDate);
      const formattedDate = selectedDate.toISOString().split('T')[0];
      setFechaTexto(formattedDate);
    }
  };
  
  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'We need access to your photos to add a pet photo.');
      return;
    }
    
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled) {
      setLocalImage(result.assets[0]);
    }
  };

  async function handleAddPet() {
    // (Esta lógica de 'handleAddPet' está correcta y no cambia)
    if (!nombre || !especie) {
      Alert.alert('Incomplete Fields', 'Please fill in Name and Species.');
      return;
    }

    let newPetPhotoUrl: string | null = null;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return; 

    if (localImage) {
      try {
        const fileExt = localImage.uri.split('.').pop();
        const fileName = `${user.id}_${Date.now()}.${fileExt}`;
        const base64 = localImage.base64;
        
        if (!base64) {
          throw new Error('Could not get base64 data from image');
        }

        const decodedData = decode(base64);

        const { data, error: uploadError } = await supabase.storage
          .from('pet-photos')
          .upload(fileName, decodedData, {
            contentType: localImage.mimeType ?? 'image/jpeg',
            upsert: false,
          });

        if (uploadError) {
          throw uploadError;
        }

        const { data: { publicUrl } } = supabase.storage
          .from('pet-photos')
          .getPublicUrl(fileName);
          
        newPetPhotoUrl = publicUrl;

      } catch (error: any) {
        Alert.alert('Upload Failed', error.message);
        return; 
      }
    }
    
    const { error } = await supabase.from('pets').insert({
      nombre: nombre,
      especie: especie,
      notas: notas || null,
      numero_chip: numeroChip || null, 
      genero: genero || null,
      fecha_nacimiento: fechaTexto || null,
      foto_url: newPetPhotoUrl,
    });

    if (error) {
      Alert.alert('Error Saving', error.message);
    } else {
      Alert.alert('Success!', 'Pet added successfully.');
      router.back();
    }
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Add New Pet</Text>
      
      {/* (Este JSX ahora funcionará porque 'Ionicons' está importado) */}
      <View style={styles.avatarContainer}>
        <Pressable style={styles.avatar} onPress={pickImage}>
          {localImage ? (
            <Image source={{ uri: localImage.uri }} style={styles.avatarImage} />
          ) : (
            <Ionicons name="paw" size={60} color="#007AFF" />
          )}
          <View style={styles.cameraButton}>
            <Text style={styles.cameraIcon}>📷</Text>
          </View>
        </Pressable>
      </View>

      {/* --- El resto del formulario (no cambia) --- */}
      <Text style={styles.label}>Name *</Text>
      <TextInput style={styles.input} placeholder="E.g., Fido" value={nombre} onChangeText={setNombre} />

      <Text style={styles.label}>Species *</Text>
      <View style={styles.pickerContainer}>
        <Picker selectedValue={especie} onValueChange={(itemValue) => setEspecie(itemValue as Especie)} style={styles.picker}>
          <Picker.Item label="Cat" value="Gato" />
          <Picker.Item label="Dog" value="Perro" />
        </Picker>
      </View>
      <Text style={styles.label}>Notes</Text>
      <TextInput style={styles.input} placeholder="Optional..." value={notas} onChangeText={setNotas} multiline />
      <Text style={styles.label}>Chip Number</Text>
      <TextInput style={styles.input} placeholder="Optional..." value={numeroChip} onChangeText={setNumeroChip} />
      <Text style={styles.label}>Gender</Text>
      <View style={styles.pickerContainer}>
        <Picker selectedValue={genero} onValueChange={(itemValue) => setGenero(itemValue as Genero)} style={styles.picker}>
          <Picker.Item label="Select gender (optional)" value={undefined} />
          <Picker.Item label="Male" value="Macho" />
          <Picker.Item label="Female" value="Hembra" />
        </Picker>
      </View>
      <Text style={styles.label}>Date of Birth</Text>
      <Pressable style={styles.input} onPress={() => setShowDatePicker(true)}>
        <Text style={styles.dateText}>{fechaTexto || 'Select date...'}</Text>
      </Pressable>
      {showDatePicker && (
        <DateTimePicker value={fecha} mode="date" display="default" onChange={onDateChange} />
      )}
      <Pressable style={styles.button} onPress={handleAddPet}>
        <Text style={styles.buttonText}>Save Pet</Text>
      </Pressable>
    </ScrollView>
  );
}

// (Los estilos no cambian)
const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#1C1C1E' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20, textAlign: 'center', color: '#DDD' },
  avatarContainer: { alignItems: 'center', marginVertical: 20, },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 60,
  },
  cameraButton: { position: 'absolute', bottom: 0, right: 0, backgroundColor: '#555', padding: 8, borderRadius: 15, },
  cameraIcon: { fontSize: 16, },
  label: { fontSize: 16, marginBottom: 5, marginTop: 10, color: '#DDD' },
  input: {
    width: '100%',
    minHeight: 50,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginBottom: 15,
    fontSize: 16,
    color: '#fff',
    justifyContent: 'center',
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    marginBottom: 15,
  },
  picker: { color: '#fff', height: 50 },
  dateText: { color: '#fff', fontSize: 16 },
  button: {
    width: '100%',
    height: 50,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    marginTop: 20,
    marginBottom: 50,
  },
  buttonText: { color: 'white', fontSize: 18, fontWeight: 'bold' },
});