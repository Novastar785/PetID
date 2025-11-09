import { Text, View } from '@/components/Themed';
import { Alert, Image, LogBox, Pressable, ScrollView, StyleSheet, TextInput } from 'react-native';
// --- ¡CAMBIO 1! ---
// Quitamos 'NavigationProp' de 'expo-router'
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
// ¡CAMBIO 2!
// Importamos 'NavigationProp' desde la librería correcta
import { NavigationProp } from '@react-navigation/native';
// --- FIN DEL CAMBIO ---

import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';
import { decode } from 'base64-arraybuffer';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useState } from 'react';

LogBox.ignoreLogs([
  '[expo-image-picker] `ImagePicker.MediaTypeOptions` have been deprecated',
]);

type Especie = 'Gato' | 'Perro';
type Genero = 'Macho' | 'Hembra';

// (Este tipo ahora usará el 'NavigationProp' correcto)
export type MascotasStackParamList = {
  index: undefined; 
  '[id]': { id: string };
  'addPet': undefined;
  'edit/[id]': { id: string };
};

export default function EditPetScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // (Esta línea ahora es 100% correcta para TypeScript)
  const navigation = useNavigation<NavigationProp<MascotasStackParamList>>();

  // (Todo el resto del código es idéntico y funcional)
  const [loading, setLoading] = useState(true);
  const [nombre, setNombre] = useState('');
  const [especie, setEspecie] = useState<Especie>('Gato');
  const [genero, setGenero] = useState<Genero | undefined>(undefined);
  const [fecha, setFecha] = useState(new Date());
  const [fechaTexto, setFechaTexto] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [numeroChip, setNumeroChip] = useState('');
  const [notas, setNotas] = useState('');
  const [petPhotoUrl, setPetPhotoUrl] = useState<string | null>(null);
  const [localImage, setLocalImage] = useState<ImagePicker.ImagePickerAsset | null>(null);

  useEffect(() => {
    ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (!id) return;
    async function fetchPet() {
      setLoading(true);
      const { data, error } = await supabase
        .from('pets')
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        Alert.alert('Error', 'Could not load pet data.');
      } else if (data) {
        setNombre(data.nombre);
        setEspecie(data.especie);
        setGenero(data.genero || undefined);
        setNumeroChip(data.numero_chip || '');
        setNotas(data.notas || '');
        if (data.fecha_nacimiento) {
          setFechaTexto(data.fecha_nacimiento);
          setFecha(new Date(data.fecha_nacimiento));
        }
        setPetPhotoUrl(data.foto_url); 
      }
      setLoading(false);
    }
    fetchPet();
  }, [id]);
  
  const pickImage = async () => {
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

  const onDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setFecha(selectedDate);
      const formattedDate = selectedDate.toISOString().split('T')[0];
      setFechaTexto(formattedDate);
    }
  };

  async function handleUpdatePet() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    let updatedPhotoUrl = petPhotoUrl; 

    if (localImage) {
      try {
        const fileExt = localImage.uri.split('.').pop();
        const fileName = `${user.id}_${Date.now()}.${fileExt}`;
        const base64 = localImage.base64;
        
        if (!base64) throw new Error('Could not get base64 data from image');
        const decodedData = decode(base64);

        const { data, error: uploadError } = await supabase.storage
          .from('pet-photos')
          .upload(fileName, decodedData, {
            contentType: localImage.mimeType ?? 'image/jpeg',
            upsert: true, 
          });

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('pet-photos')
          .getPublicUrl(fileName);
          
        updatedPhotoUrl = publicUrl;

      } catch (error: any) {
        Alert.alert('Upload Failed', error.message);
        return; 
      }
    }
    
    const { error } = await supabase
      .from('pets')
      .update({
        nombre: nombre,
        especie: especie,
        notas: notas || null,
        numero_chip: numeroChip || null,
        genero: genero || null,
        fecha_nacimiento: fechaTexto || null,
        foto_url: updatedPhotoUrl,
      })
      .eq('id', id);

    if (error) {
      Alert.alert('Error Updating', error.message);
    } else {
      Alert.alert('Success!', 'Pet updated successfully.');
      router.back();
    }
  }

  async function handleDeletePet() {
    Alert.alert(
      "Confirm Deletion",
      "Are you sure you want to delete this pet? This action is irreversible.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Yes, Delete",
          style: "destructive",
          onPress: async () => {
            const { error } = await supabase.from('pets').delete().eq('id', id as string);
            if (error) {
              Alert.alert('Error Deleting', error.message);
            } else {
              Alert.alert('Success!', 'Pet deleted.');
              (navigation as any).popToTop(); // (Usamos el truco de TS para silenciar)
            }
          }
        }
      ]
    );
  }

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Loading data...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* ... (El resto del JSX y Estilos no cambia) ... */}
      <Text style={styles.title}>Edit {nombre}</Text>
      <View style={styles.avatarContainer}>
        <Pressable style={styles.avatar} onPress={pickImage}>
          {localImage ? (
            <Image source={{ uri: localImage.uri }} style={styles.avatarImage} />
          ) : 
          petPhotoUrl ? (
            <Image source={{ uri: petPhotoUrl }} style={styles.avatarImage} />
          ) : (
            <Ionicons name="paw" size={60} color="#007AFF" />
          )}
          <View style={styles.cameraButton}>
            <Text style={styles.cameraIcon}>📷</Text>
          </View>
        </Pressable>
      </View>
      <Text style={styles.label}>Name *</Text>
      <TextInput style={styles.input} value={nombre} onChangeText={setNombre} />
      <Text style={styles.label}>Species *</Text>
      <View style={styles.pickerContainer}>
        <Picker selectedValue={especie} onValueChange={(itemValue) => setEspecie(itemValue as Especie)} style={styles.picker}>
          <Picker.Item label="Cat" value="Gato" />
          <Picker.Item label="Dog" value="Perro" />
        </Picker>
      </View>
      <Text style={styles.label}>Notes</Text>
      <TextInput style={styles.input} value={notas} onChangeText={setNotas} multiline />
      <Text style={styles.label}>Chip Number</Text>
      <TextInput style={styles.input} value={numeroChip} onChangeText={setNumeroChip} />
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
      <Pressable style={styles.button} onPress={handleUpdatePet}>
        <Text style={styles.buttonText}>Update Pet</Text>
      </Pressable>
      <Pressable style={styles.deleteButton} onPress={handleDeletePet}>
        <Text style={styles.buttonText}>Delete Pet</Text>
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
  },
  buttonText: { color: 'white', fontSize: 18, fontWeight: 'bold' },
  deleteButton: {
    width: '100%',
    height: 50,
    backgroundColor: '#FF3B30',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    marginTop: 15,
    marginBottom: 50,
  },
});