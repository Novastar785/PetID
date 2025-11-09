import { Text, View } from '@/components/Themed';
import { supabase } from '@/lib/supabase';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Image, LogBox, Pressable, ScrollView, StyleSheet, TextInput } from 'react-native';

// 1. ¡Importamos el "traductor" que instalamos!
import { decode } from 'base64-arraybuffer';

// (Silenciamos la advertencia de Expo Go que ya conocemos)
LogBox.ignoreLogs([
  '[expo-image-picker] `ImagePicker.MediaTypeOptions` have been deprecated',
]);

type Profile = {
  // (El tipo no cambia)
  name: string | null;
  last_name: string | null;
  phone_number: string | null;
  contact_email: string | null;
  street_address: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  foto_url: string | null;
};

export default function EditProfileScreen() {
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [zip, setZip] = useState('');
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  
  // 'localImage' guarda la URI local (ej. 'file://...')
  const [localImage, setLocalImage] = useState<ImagePicker.ImagePickerAsset | null>(null);

  // (El 'useEffect' para cargar datos no cambia)
  useEffect(() => {
    async function fetchProfileAndPermissions() {
      setLoading(true);
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'We need access to your photos to update your avatar.');
      }
      
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        Alert.alert('Error', 'No user session found.');
        return;
      }
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        Alert.alert('Error', 'Failed to load profile.');
      } else if (data) {
        setName(data.name || '');
        setLastName(data.last_name || '');
        setPhone(data.phone_number || '');
        setContactEmail(data.contact_email || '');
        setAddress(data.street_address || '');
        setCity(data.city || '');
        setState(data.state || '');
        setZip(data.zip_code || '');
        setEmergencyName(data.emergency_contact_name || '');
        setEmergencyPhone(data.emergency_contact_phone || '');
        setAvatarUrl(data.foto_url);
      }
      setLoading(false);
    }
    fetchProfileAndPermissions();
  }, []);
  
  // (La función 'pickImage' no cambia, pero ahora guarda el 'asset' completo)
  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images, // (El funcional)
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
      base64: true, // ¡NUEVO! Le pedimos a Expo que nos dé el 'base64'
    });

    if (!result.canceled) {
      setLocalImage(result.assets[0]); // Guardamos el 'asset' completo
    }
  };

  // --- ¡CAMBIO CLAVE AQUÍ! ---
  // 2. ¡La función de Guardar ahora también Sube!
  async function handleUpdateProfile() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    let newAvatarUrl = avatarUrl; // Empezamos con la foto que ya teníamos

    // --- LÓGICA DE SUBIDA DE IMAGEN ---
    // 3. Si el usuario seleccionó una NUEVA imagen...
    if (localImage) {
      try {
        // Obtenemos la extensión (ej. "png" o "jpg")
        const fileExt = localImage.uri.split('.').pop();
        // Creamos un nombre de archivo único (¡tu ID de usuario!)
        const fileName = `${user.id}.${fileExt}`;
        // Obtenemos el 'base64' de la imagen (el texto)
        const base64 = localImage.base64;
        
        if (!base64) {
          throw new Error('Could not get base64 data from image');
        }

        // "Traducimos" el texto base64 a un ArrayBuffer
        const decodedData = decode(base64);

        // 4. ¡Subimos al Bucket 'avatars'!
        const { data, error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(fileName, decodedData, {
            contentType: localImage.mimeType ?? 'image/jpeg',
            upsert: true, // (Esto REEMPLAZA la foto anterior)
          });

        if (uploadError) {
          throw uploadError;
        }

        // 5. Obtenemos la URL pública de la foto que acabamos de subir
        //    (Supabase tarda un segundo, por eso el '?t=')
        const { data: { publicUrl } } = supabase.storage
          .from('avatars')
          .getPublicUrl(fileName);
          
        newAvatarUrl = `${publicUrl}?t=${new Date().getTime()}`; // Añadimos un 'timestamp' para evitar problemas de caché

      } catch (error: any) {
        Alert.alert('Upload Failed', error.message);
        return; // No continuamos si la subida falló
      }
    }
    // --- FIN DE LA LÓGICA DE SUBIDA ---

    // 6. ¡Guardamos todo en la DB (con la NUEVA foto_url)!
    const { error } = await supabase
      .from('profiles')
      .upsert({
        id: user.id,
        name: name || null,
        last_name: lastName || null,
        phone_number: phone || null,
        contact_email: contactEmail || null,
        street_address: address || null,
        city: city || null,
        state: state || null,
        zip_code: zip || null,
        emergency_contact_name: emergencyName || null,
        emergency_contact_phone: emergencyPhone || null,
        updated_at: new Date(),
        foto_url: newAvatarUrl, // ¡Guardamos el enlace de la foto!
      });

    if (error) {
      Alert.alert('Error updating profile', error.message);
    } else {
      Alert.alert('Success!', 'Profile updated successfully.');
      router.back(); // Volvemos a la pantalla "Ver Perfil"
    }
  }

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Loading Profile...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      
      <View style={styles.avatarContainer}>
        <Pressable style={styles.avatar} onPress={pickImage}>
          {localImage ? (
            // (La URI local de la imagen seleccionada)
            <Image source={{ uri: localImage.uri }} style={styles.avatarImage} /> 
          ) : 
          avatarUrl ? (
            // (La URL de la imagen guardada en Supabase)
            <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
          ) : (
            <Text style={styles.avatarLetter}>
              {(name || 'L').charAt(0).toUpperCase()}
            </Text>
          )}
          
          <View style={styles.cameraButton}>
            <Text style={styles.cameraIcon}>📷</Text>
          </View>
        </Pressable>
      </View>

      {/* ... (El resto del formulario es idéntico) ... */}
      <Text style={styles.label}>Name</Text>
      <TextInput style={styles.input} value={name} onChangeText={setName} />
      <Text style={styles.label}>Last Name</Text>
      <TextInput style={styles.input} value={lastName} onChangeText={setLastName} />
      <Text style={styles.label}>Phone Number</Text>
      <TextInput style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <Text style={styles.label}>Contact Email</Text>
      <TextInput style={styles.input} value={contactEmail} onChangeText={setContactEmail} keyboardType="email-address" />
      <Text style={styles.label}>Street Address</Text>
      <TextInput style={styles.input} value={address} onChangeText={setAddress} />
      <Text style={styles.label}>City</Text>
      <TextInput style={styles.input} value={city} onChangeText={setCity} />
      <Text style={styles.label}>State</Text>
      <TextInput style={styles.input} value={state} onChangeText={setState} />
      <Text style={styles.label}>Zip Code</Text>
      <TextInput style={styles.input} value={zip} onChangeText={setZip} keyboardType="numeric" />
      <Text style={styles.label}>Emergency Contact Name</Text>
      <TextInput style={styles.input} value={emergencyName} onChangeText={setEmergencyName} />
      <Text style={styles.label}>Emergency Contact Phone</Text>
      <TextInput style={styles.input} value={emergencyPhone} onChangeText={setEmergencyPhone} keyboardType="phone-pad" />

      <Pressable style={styles.button} onPress={handleUpdateProfile}>
        <Text style={styles.buttonText}>Save Changes</Text>
      </Pressable>
    </ScrollView>
  );
}

// (Los estilos no cambian)
const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#1C1C1E', },
  avatarContainer: { alignItems: 'center', marginVertical: 20, },
  avatar: { width: 120, height: 120, borderRadius: 60, backgroundColor: '#007AFF', justifyContent: 'center', alignItems: 'center', },
  avatarImage: { width: '100%', height: '100%', borderRadius: 60, },
  avatarLetter: { color: 'white', fontSize: 60, fontWeight: 'bold', },
  cameraButton: { position: 'absolute', bottom: 0, right: 0, backgroundColor: '#555', padding: 8, borderRadius: 15, },
  cameraIcon: { fontSize: 16, },
  label: { fontSize: 16, color: '#E5E5E7', marginBottom: 5, marginTop: 10, },
  input: { width: '100%', minHeight: 50, borderWidth: 1, borderColor: '#555', borderRadius: 8, paddingHorizontal: 15, paddingVertical: 10, marginBottom: 15, fontSize: 16, color: '#FFF', },
  button: { backgroundColor: '#007AFF', padding: 15, borderRadius: 8, width: '100%', alignItems: 'center', marginTop: 20, marginBottom: 50, },
  buttonText: { color: 'white', fontSize: 18, fontWeight: 'bold', },
  title: { fontSize: 20, fontWeight: 'bold', color: '#DDD', textAlign: 'center', },
});