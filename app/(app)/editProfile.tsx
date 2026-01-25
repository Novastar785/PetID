import { Text, View } from '@/components/Themed';
import Colors from '@/constants/Colors';
import { database } from '@/lib/database';
import * as ImagePicker from 'expo-image-picker';
import { router, Stack } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  Button,
  Image,
  InputAccessoryView,
  Keyboard,
  KeyboardAvoidingView,
  LogBox,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

LogBox.ignoreLogs([
  '[expo-image-picker] `ImagePicker.MediaTypeOptions` have been deprecated',
]);

type Profile = {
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
  const { t } = useTranslation();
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
  const [localImage, setLocalImage] =
    useState<ImagePicker.ImagePickerAsset | null>(null);

  const colorScheme = useColorScheme() ?? 'light';
  const styles = getStyles(colorScheme);
  const placeholderColor = Colors[colorScheme].icon;
  const tintColor = Colors[colorScheme].tint;

  useEffect(() => {
    async function fetchProfileAndPermissions() {
      setLoading(true);

      const data = await database.getProfile();
      if (data) {
        setName(data.name || '');
        const profileData = data as any;
        setLastName(profileData.last_name || '');
        setPhone(profileData.phone_number || '');
        setContactEmail(profileData.contact_email || '');
        setAddress(profileData.street_address || '');
        setCity(profileData.city || '');
        setState(profileData.state || '');
        setZip(profileData.zip_code || '');
        setEmergencyName(profileData.emergency_contact_name || '');
        setEmergencyPhone(profileData.emergency_contact_phone || '');
        setAvatarUrl(data.foto_url);
      }
      setLoading(false);
    }
    fetchProfileAndPermissions();
  }, []);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        t('common.error'),
        t('profile.avatar_permission')
      );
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

  async function handleUpdateProfile() {
    const currentProfile = await database.getProfile();
    if (!currentProfile) return;

    let newAvatarUrl = avatarUrl;

    if (localImage) {
      newAvatarUrl = localImage.uri;
    }

    try {
      await database.saveProfile({
        ...currentProfile,
        name: name || '',
        last_name: lastName || null,
        phone_number: phone || null,
        contact_email: contactEmail || null,
        street_address: address || null,
        city: city || null,
        state: state || null,
        zip_code: zip || null,
        emergency_contact_name: emergencyName || null,
        emergency_contact_phone: emergencyPhone || null,
        foto_url: newAvatarUrl,
      } as any);

      Alert.alert(t('common.success'), t('profile.update_success'));
      router.back();
    } catch (error: any) {
      Alert.alert(t('common.error'), error.message);
    }
  }

  if (loading) {
    return (
      <SafeAreaView
        style={{ flex: 1, backgroundColor: tintColor }}
        edges={['bottom']}>
        <View style={styles.container}>
          <Text style={styles.title}>{t('common.loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: Colors[colorScheme].background }}
      edges={['bottom']}>
      <Stack.Screen options={{ headerBackTitle: t('common.back') }} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding">
        <ScrollView style={styles.container}>
          {/* Accessory View for iOS Numeric Keyboards */}
          {Platform.OS === 'ios' && (
            <InputAccessoryView nativeID="doneAccessory">
              <View style={styles.accessory}>
                <Button onPress={() => Keyboard.dismiss()} title={t('common.done', 'Done')} />
              </View>
            </InputAccessoryView>
          )}
          <View style={styles.avatarContainer}>
            <Pressable style={styles.avatar} onPress={pickImage}>
              {localImage ? (
                <Image
                  source={{ uri: localImage.uri }}
                  style={styles.avatarImage}
                />
              ) : avatarUrl ? (
                <Image
                  source={{ uri: avatarUrl }}
                  style={styles.avatarImage}
                />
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

          {/* --- Formulario --- */}
          <Text style={styles.label}>{t('profile.edit.first_name')}</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholderTextColor={placeholderColor}
          />
          <Text style={styles.label}>{t('profile.edit.last_name')}</Text>
          <TextInput
            style={styles.input}
            value={lastName}
            onChangeText={setLastName}
            placeholderTextColor={placeholderColor}
          />
          <Text style={styles.label}>{t('profile.edit.phone')}</Text>
          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholderTextColor={placeholderColor}
            inputAccessoryViewID="doneAccessory"
            returnKeyType="done"
          />
          <Text style={styles.label}>{t('profile.edit.email')}</Text>
          <TextInput
            style={styles.input}
            value={contactEmail}
            onChangeText={setContactEmail}
            keyboardType="email-address"
            placeholderTextColor={placeholderColor}
          />
          <Text style={styles.label}>{t('profile.edit.address')}</Text>
          <TextInput
            style={styles.input}
            value={address}
            onChangeText={setAddress}
            placeholderTextColor={placeholderColor}
          />
          <Text style={styles.label}>{t('profile.edit.city')}</Text>
          <TextInput
            style={styles.input}
            value={city}
            onChangeText={setCity}
            placeholderTextColor={placeholderColor}
          />
          <Text style={styles.label}>{t('profile.edit.state')}</Text>
          <TextInput
            style={styles.input}
            value={state}
            onChangeText={setState}
            placeholderTextColor={placeholderColor}
          />
          <Text style={styles.label}>{t('profile.edit.zip')}</Text>
          <TextInput
            style={styles.input}
            value={zip}
            onChangeText={setZip}
            keyboardType="numeric"
            placeholderTextColor={placeholderColor}
            inputAccessoryViewID="doneAccessory"
            returnKeyType="done"
          />
          <Text style={styles.label}>{t('profile.edit.emergency_contact')}</Text>
          <TextInput
            style={styles.input}
            value={emergencyName}
            onChangeText={setEmergencyName}
            placeholderTextColor={placeholderColor}
          />
          <Text style={styles.label}>{t('profile.edit.emergency_phone')}</Text>
          <TextInput
            style={styles.input}
            value={emergencyPhone}
            onChangeText={setEmergencyPhone}
            keyboardType="phone-pad"
            placeholderTextColor={placeholderColor}
            inputAccessoryViewID="doneAccessory"
            returnKeyType="done"
          />

          <Pressable style={styles.button} onPress={handleUpdateProfile}>
            <Text style={styles.buttonText}>{t('profile.edit.save')}</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// Estilos dinámicos
const getStyles = (theme: 'light' | 'dark') =>
  StyleSheet.create({
    container: {
      flex: 1,
      padding: 20,
      backgroundColor: Colors[theme].background,
    },
    avatarContainer: {
      alignItems: 'center',
      marginVertical: 20,
    },
    avatar: {
      width: 120,
      height: 120,
      borderRadius: 60,
      backgroundColor: Colors[theme].tint,
      justifyContent: 'center',
      alignItems: 'center',
      overflow: 'hidden',
    },
    avatarImage: {
      width: '100%',
      height: '100%',
      borderRadius: 60,
    },
    avatarLetter: {
      color: 'white',
      fontSize: 60,
      fontWeight: 'bold',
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
      color: Colors[theme].text,
      marginBottom: 5,
      marginTop: 10,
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
    },
    button: {
      backgroundColor: Colors[theme].tint,
      padding: 15,
      borderRadius: 12,
      width: '100%',
      alignItems: 'center',
      marginTop: 20,
      marginBottom: 50,
    },
    buttonText: {
      color: 'white',
      fontSize: 18,
      fontWeight: 'bold',
    },
    title: {
      fontSize: 20,
      fontWeight: 'bold',
      color: Colors[theme].text,
      textAlign: 'center',
    },
    accessory: {
      width: '100%',
      height: 44,
      flexDirection: 'row',
      justifyContent: 'flex-end',
      alignItems: 'center',
      backgroundColor: '#f1f1f1',
      paddingHorizontal: 10,
      borderTopWidth: 1,
      borderTopColor: '#dedede'
    }
  });