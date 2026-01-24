import { Text, View } from '@/components/Themed';
import Colors from '@/constants/Colors'; // Importamos Colors
import { database } from '@/lib/database';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';
import { NavigationProp } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  Image,
  KeyboardAvoidingView, // --- CAMBIO: Importado
  LogBox,
  Platform, // --- CAMBIO: Importado
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  useColorScheme, // Importamos useColorScheme
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

LogBox.ignoreLogs([
  '[expo-image-picker] `ImagePicker.MediaTypeOptions` have been deprecated',
]);

type Especie = 'Cat' | 'Dog'; // Traducido
type Genero = 'Male' | 'Female'; // Traducido

export type MascotasStackParamList = {
  // ... (tipo sin cambios)
  index: undefined;
  '[id]': { id: string };
  addPet: undefined;
  'edit/[id]': { id: string };
};

export default function EditPetScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const navigation = useNavigation<NavigationProp<MascotasStackParamList>>();

  const [loading, setLoading] = useState(true);
  // ... (otros estados sin cambios)
  const [nombre, setNombre] = useState('');
  const [especie, setEspecie] = useState<Especie>('Cat'); // Traducido
  const [genero, setGenero] = useState<Genero | undefined>(undefined);
  const [fecha, setFecha] = useState(new Date());
  const [fechaTexto, setFechaTexto] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [numeroChip, setNumeroChip] = useState('');
  const [notas, setNotas] = useState('');
  const [petPhotoUrl, setPetPhotoUrl] = useState<string | null>(null);
  const [localImage, setLocalImage] =
    useState<ImagePicker.ImagePickerAsset | null>(null);

  const colorScheme = useColorScheme() ?? 'light';
  const styles = getStyles(colorScheme);
  const placeholderColor = Colors[colorScheme].icon;
  const pickerColor = Colors[colorScheme].text;
  const tintColor = Colors[colorScheme].tint;

  useEffect(() => {
    // ... (lógica de useEffect sin cambios, alertas ya en inglés)
    ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!id) return;
    async function fetchPet() {
      setLoading(true);
      try {
        const data = await database.getPetById(id as string);
        if (data) {
          setNombre(data.nombre);
          setEspecie(data.especie as any);
          setGenero(data.genero as any || undefined);
          setNumeroChip(data.numero_chip || '');
          setNotas(data.notas || '');
          if (data.fecha_nacimiento) {
            setFechaTexto(data.fecha_nacimiento);
            setFecha(new Date(data.fecha_nacimiento));
          }
          setPetPhotoUrl(data.foto_url);
        } else {
          Alert.alert(t('common.error'), t('pets.profile.edit.not_found'));
        }
      } catch (e) {
        Alert.alert(t('common.error'), t('pets.profile.edit.error_load'));
      } finally {
        setLoading(false);
      }
    }
    fetchPet();
  }, [id]);

  const pickImage = async () => {
    // ... (lógica sin cambios)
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
    // ... (lógica sin cambios)
    setShowDatePicker(false);
    if (selectedDate) {
      setFecha(selectedDate);
      const formattedDate = selectedDate.toISOString().split('T')[0];
      setFechaTexto(formattedDate);
    }
  };

  async function handleUpdatePet() {
    let updatedPhotoUrl = petPhotoUrl;

    if (localImage) {
      updatedPhotoUrl = localImage.uri;
    }

    try {
      await database.savePet({
        id: id as string,
        nombre: nombre,
        especie: especie as any,
        notas: notas || null,
        numero_chip: numeroChip || null,
        genero: genero as any || null,
        fecha_nacimiento: fechaTexto || null,
        foto_url: updatedPhotoUrl,
      });

      Alert.alert(t('common.success'), t('pets.profile.edit.update_success'));
      router.back();
    } catch (error: any) {
      Alert.alert(t('common.update_error'), error.message);
    }
  }

  async function handleDeletePet() {
    Alert.alert(
      t('pets.profile.edit.delete_title'),
      t('pets.profile.edit.delete_msg'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('pets.profile.edit.delete_confirm'),
          style: 'destructive',
          onPress: async () => {
            try {
              await database.deletePet(id as string);
              Alert.alert(t('common.success'), t('pets.profile.edit.delete_success'));
              (navigation as any).popToTop();
            } catch (e) {
              Alert.alert(t('common.delete_error'), t('common.unknown'));
            }
          },
        },
      ]
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <Text style={styles.title}>{t('common.loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* --- CAMBIO: Envolvemos el ScrollView --- */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView style={styles.container}>
          <Text style={styles.title}>{t('pets.profile.edit.title', { name: nombre })}</Text>
          <View style={styles.avatarContainer}>
            <Pressable style={styles.avatar} onPress={pickImage}>
              {localImage ? (
                <Image
                  source={{ uri: localImage.uri }}
                  style={styles.avatarImage}
                />
              ) : petPhotoUrl ? (
                <Image
                  source={{ uri: petPhotoUrl }}
                  style={styles.avatarImage}
                />
              ) : (
                <Ionicons name="paw" size={60} color={tintColor} />
              )}
              <View style={styles.cameraButton}>
                <Text style={styles.cameraIcon}>📷</Text>
              </View>
            </Pressable>
          </View>
          <Text style={styles.label}>{t('pets.create.name_label')} *</Text>
          <TextInput
            style={styles.input}
            value={nombre}
            onChangeText={setNombre}
            placeholderTextColor={placeholderColor}
          />
          <Text style={styles.label}>{t('pets.create.species_label')} *</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={especie}
              onValueChange={(itemValue) => setEspecie(itemValue as Especie)}
              style={styles.picker}
              dropdownIconColor={pickerColor}>
              <Picker.Item label={t('pets.create.cat')} value="Cat" />
              <Picker.Item label={t('pets.create.dog')} value="Dog" />
            </Picker>
          </View>
          <Text style={styles.label}>{t('pets.create.notes_label')}</Text>
          <TextInput
            style={styles.input}
            value={notas}
            onChangeText={setNotas}
            multiline
            placeholderTextColor={placeholderColor}
          />
          <Text style={styles.label}>{t('pets.create.chip_label')}</Text>
          <TextInput
            style={styles.input}
            value={numeroChip}
            onChangeText={setNumeroChip}
            placeholderTextColor={placeholderColor}
          />
          <Text style={styles.label}>{t('pets.create.gender_label')}</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={genero}
              onValueChange={(itemValue) => setGenero(itemValue as Genero)}
              style={styles.picker}
              dropdownIconColor={pickerColor}>
              <Picker.Item label={t('pets.create.select_gender')} value={undefined} />
              <Picker.Item label={t('pets.create.male')} value="Male" />
              <Picker.Item label={t('pets.create.female')} value="Female" />
            </Picker>
          </View>
          <Text style={styles.label}>{t('pets.create.birth_label')}</Text>
          <Pressable
            style={styles.input}
            onPress={() => setShowDatePicker(true)}>
            <Text style={styles.dateText}>
              {fechaTexto || t('pets.create.select_date')}
            </Text>
          </Pressable>
          {showDatePicker && (
            <DateTimePicker
              value={fecha}
              mode="date"
              display="default"
              onChange={onDateChange}
            />
          )}
          <Pressable style={styles.button} onPress={handleUpdatePet}>
            <Text style={styles.buttonText}>{t('pets.profile.edit.save')}</Text>
          </Pressable>
          <Pressable style={styles.deleteButton} onPress={handleDeletePet}>
            <Text style={styles.buttonText}>{t('pets.profile.edit.delete')}</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// Estilos dinámicos (idénticos a addPet.tsx)
const getStyles = (theme: 'light' | 'dark') =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: Colors[theme].background,
    },
    container: {
      flex: 1,
      padding: 20,
      backgroundColor: Colors[theme].background,
    },
    title: {
      fontSize: 24,
      fontWeight: 'bold',
      marginBottom: 20,
      textAlign: 'center',
      color: Colors[theme].text,
    },
    avatarContainer: {
      alignItems: 'center',
      marginVertical: 20,
    },
    avatar: {
      width: 120,
      height: 120,
      borderRadius: 60,
      backgroundColor: Colors[theme].card,
      justifyContent: 'center',
      alignItems: 'center',
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: Colors[theme].border,
    },
    avatarImage: {
      width: '100%',
      height: '100%',
      borderRadius: 60,
    },
    cameraButton: {
      position: 'absolute',
      bottom: 0,
      right: 0,
      backgroundColor: 'rgba(0,0,0,0.5)',
      padding: 8,
      borderRadius: 15,
    },
    cameraIcon: {
      fontSize: 16,
      color: 'white',
    },
    label: {
      fontSize: 16,
      marginBottom: 5,
      marginTop: 10,
      color: Colors[theme].text,
    },
    input: {
      width: '100%',
      minHeight: 50,
      borderWidth: 1,
      borderColor: Colors[theme].border,
      backgroundColor: Colors[theme].card,
      borderRadius: 8,
      paddingHorizontal: 15,
      paddingVertical: 10,
      marginBottom: 15,
      fontSize: 16,
      color: Colors[theme].text,
      justifyContent: 'center',
    },
    pickerContainer: {
      borderWidth: 1,
      borderColor: Colors[theme].border,
      backgroundColor: Colors[theme].card,
      borderRadius: 8,
      marginBottom: 15,
    },
    picker: {
      color: Colors[theme].text,
      height: 50,
    },
    dateText: {
      color: Colors[theme].text,
      fontSize: 16,
    },
    button: {
      width: '100%',
      height: 50,
      backgroundColor: Colors[theme].tint,
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: 8,
      marginTop: 20,
    },
    buttonText: {
      color: 'white',
      fontSize: 18,
      fontWeight: 'bold',
    },
    deleteButton: {
      width: '100%',
      height: 50,
      backgroundColor: '#FF3B30', // Semántico
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: 8,
      marginTop: 15,
      marginBottom: 50,
    },
  });