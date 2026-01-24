import Colors from '@/constants/Colors';
import { database } from '@/lib/database';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/**
 * ESTA ES LA PÁGINA PÚBLICA
 * Cualquiera con el enlace puede ver esto, sin iniciar sesión.
 */
export default function PublicPetProfile() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const colorScheme = 'light'; // Always light for public profile
  const styles = getStyles(); // Instantiate styles
  const tintColor = Colors.light.tint; // Define tintColor
  const [pet, setPet] = useState<any>(null);
  const [owner, setOwner] = useState<any>(null);
  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }

    async function fetchPublicData() {
      try {
        // 1. Obtener la información de la mascota localmente
        const petData = await database.getPetById(id as string);

        if (!petData) {
          setPet(null);
          setLoading(false);
          return;
        }
        setPet(petData);

        // 2. Obtener el perfil local para la info de emergencia
        const profile = await database.getProfile();
        if (profile) {
          setOwner({
            emergency_contact_name: (profile as any).emergency_contact_name,
            emergency_contact_phone: (profile as any).emergency_contact_phone,
          });
        }
      } catch (e) {
        console.error('Error fetching local public data:', e);
      } finally {
        setLoading(false);
      }
    }

    fetchPublicData();
  }, [id]);

  const handleCall = () => {
    if (owner?.emergency_contact_phone) {
      Linking.openURL(`tel:${owner.emergency_contact_phone}`);
    } else {
      Alert.alert(t('common.error'), t('public_profile.no_phone'));
    }
  };

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={tintColor} />
        <Text style={styles.loaderText}>{t('public_profile.loading')}</Text>
      </View>
    );
  }

  if (!pet) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <Stack.Screen options={{ title: t('common.error') }} />
        <View style={styles.container}>
          <Ionicons name="alert-circle-outline" size={60} color="#FF3B30" />
          <Text style={styles.title}>{t('public_profile.not_found_title')}</Text>
          <Text style={styles.subtitle}>
            {t('public_profile.not_found_desc')}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const displayEspecie = pet.especie === 'Cat' ? t('pets.create.cat') : t('pets.create.dog');

  return (
    <SafeAreaView style={styles.safeArea}>
      <Stack.Screen options={{ title: `${t('profile.title')}: ${pet.nombre}` }} />
      <ScrollView style={styles.container}>
        <View style={styles.avatarContainer}>
          <View
            style={[
              styles.avatar,
              { backgroundColor: Colors.light.border, borderColor: tintColor },
            ]}>
            {pet.foto_url ? (
              <Image source={{ uri: pet.foto_url }} style={styles.avatarImage} />
            ) : (
              <Ionicons name="paw" size={80} color={tintColor} />
            )}
          </View>
        </View>
        <Text style={styles.title}>{t('public_profile.intro', { name: pet.nombre })}</Text>
        <Text style={styles.subtitle}>
          {t('public_profile.lost_desc', { species: displayEspecie })}
        </Text>

        {/* --- Información de Contacto --- */}
        {owner?.emergency_contact_name || owner?.emergency_contact_phone ? (
          <View style={styles.contactCard}>
            <Text style={styles.contactTitle}>{t('public_profile.contact_info')}</Text>
            {owner.emergency_contact_name && (
              <Text style={styles.contactInfo}>
                {t('public_profile.contact_name')}: {owner.emergency_contact_name}
              </Text>
            )}
            {owner.emergency_contact_phone && (
              <Text style={styles.contactInfo}>
                {t('public_profile.contact_phone')}: {owner.emergency_contact_phone}
              </Text>
            )}
            <Pressable
              style={[styles.callButton, { backgroundColor: tintColor }]}
              onPress={handleCall}>
              <Ionicons name="call" size={20} color="white" />
              <Text style={styles.callButtonText}>{t('public_profile.call_owner')}</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.contactCard}>
            <Text style={styles.contactTitle}>{t('public_profile.contact_info')}</Text>
            <Text style={styles.contactInfo}>
              {t('public_profile.no_info')}
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// Estilos (Modo Claro Fijo)
const getStyles = () =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: Colors.light.background,
    },
    container: {
      flex: 1,
      padding: 20,
      backgroundColor: Colors.light.background,
    },
    loaderContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: Colors.light.background,
    },
    loaderText: {
      marginTop: 10,
      fontSize: 16,
      color: Colors.light.icon,
    },
    avatarContainer: {
      alignItems: 'center',
      marginVertical: 20,
    },
    avatar: {
      width: 150,
      height: 150,
      borderRadius: 75,
      justifyContent: 'center',
      alignItems: 'center',
      overflow: 'hidden',
      borderWidth: 3,
    },
    avatarImage: {
      width: '100%',
      height: '100%',
    },
    title: {
      fontSize: 28,
      fontWeight: 'bold',
      marginBottom: 10,
      textAlign: 'center',
      color: Colors.light.text,
    },
    subtitle: {
      fontSize: 18,
      color: Colors.light.icon,
      textAlign: 'center',
      marginBottom: 30,
    },
    contactCard: {
      backgroundColor: Colors.light.card,
      borderRadius: 12,
      padding: 20,
      marginBottom: 30,
      borderWidth: 1,
      borderColor: Colors.light.border,
    },
    contactTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      color: Colors.light.text,
      marginBottom: 15,
    },
    contactInfo: {
      fontSize: 18,
      color: Colors.light.text,
      marginBottom: 10,
    },
    callButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 15,
      borderRadius: 12,
      width: '100%',
      marginTop: 10,
    },
    callButtonText: {
      color: 'white',
      fontSize: 18,
      fontWeight: 'bold',
      marginLeft: 10,
    },
  });