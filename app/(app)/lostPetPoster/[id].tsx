import ModernAlert from '@/components/ModernAlert';
import { Text, View } from '@/components/Themed';
import Colors from '@/constants/Colors'; // Importamos Colors
import { database } from '@/lib/database';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Print from 'expo-print';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  View as DefaultView,
  Pressable,
  StyleSheet,
  useColorScheme,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Pet = {
  // ... (tipo sin cambios)
  id: string;
  nombre: string;
  especie: 'Gato' | 'Perro';
  numero_chip: string | null;
  foto_url: string | null;
};

export default function PetPosterScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [pet, setPet] = useState<any>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>('');
  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    type: 'success' | 'error' | 'info';
  }>({
    visible: false,
    title: '',
    message: '',
    type: 'info',
  });

  const colorScheme = useColorScheme() ?? 'light';
  const styles = getStyles(colorScheme);
  const tintColor = '#FF3B30'; // Red for lost pet

  useEffect(() => {
    // ... (lógica de useEffect sin cambios)
    if (!id) return;
    async function fetchData() {
      try {
        // 1. Cargar perfil localmente para el contacto
        const profile = await database.getProfile();
        if (profile) {
          // Prioritize emergency phone, then contact phone, then email
          const contact = profile.emergency_contact_phone || profile.phone_number || profile.contact_email;
          setUserEmail(contact || undefined);
        }

        // 2. Cargar mascota localmente
        const petData = await database.getPetById(id as string);
        if (petData) {
          setPet(petData as any);
        } else {
          Alert.alert(t('common.error'), t('common.error_load'));
        }
      } catch (e) {
        Alert.alert(t('common.error'), t('common.error_load'));
      }
    }
    fetchData();
  }, [id]);

  const generateAndSharePdf = async () => {
    if (!pet) return;

    let photoBase64 = '';
    if (pet.foto_url) {
      try {
        // En Expo Print, las URIs locales (como file://) a veces no se cargan directamente en el HTML.
        // La forma más robusta es pasar la imagen como base64.
        const fileContent = await fetch(pet.foto_url);
        const blob = await fileContent.blob();
        photoBase64 = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(blob);
        });
      } catch (e) {
        console.error('Error converting image to base64:', e);
      }
    }

    const photoHtml = photoBase64
      ? `<img src="${photoBase64}" style="max-width: 100%; max-height: 480px; object-fit: contain; border-radius: 10px;" />`
      : `<div class="photo-placeholder">(${t('care.pdf.photo_unavailable')})</div>`;

    const htmlContent = `
      <html>
        <head>
          <style>
            @page {
              margin: 0;
            }
            body { 
              font-family: 'Helvetica-Bold', 'Helvetica', sans-serif; 
              text-align: center; 
              padding: 0;
              margin: 0;
              width: 100%;
              height: 100%;
            }
            .poster { 
              border: 20px solid #FF3B30;
              padding: 30px; 
              height: 100vh;
              display: flex;
              flex-direction: column;
              box-sizing: border-box;
              overflow: hidden;
            }
            h1 { 
              font-size: 70px; 
              color: white; 
              background-color: #FF3B30;
              margin: 0;
              padding: 15px 0;
              width: 100%;
              text-transform: uppercase;
            }
            .photo-container {
              flex: 1;
              margin: 20px 0;
              display: flex;
              justify-content: center;
              align-items: center;
              min-height: 300px;
            }
            .photo-placeholder {
              border: 4px dashed #DDD;
              background-color: #F8F8F8;
              width: 100%;
              height: 350px;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 28px;
              color: #AAA;
            }
            h2 {
              font-size: 90px;
              color: #000;
              margin: 10px 0;
              line-height: 1;
              text-transform: uppercase;
            }
            .info-row {
                display: flex;
                justify-content: center;
                gap: 30px;
                margin-bottom: 20px;
            }
            .info { font-size: 32px; color: #333; margin: 0; }
            .contact { 
              padding: 25px;
              background-color: #F8F8F8;
              border-radius: 15px;
              border: 3px solid #FF3B30;
            }
            .label { font-size: 36px; font-weight: bold; color: #FF3B30; margin: 0 0 5px 0; }
            .email { font-size: 42px; font-weight: bold; margin: 0; color: #000; }
          </style>
        </head>
        <body>
          <div class="poster">
            <h1>${t('care.pdf.lost_pet_title')}</h1>
            
            <div class="photo-container">
              ${photoHtml}
            </div>
            
            <h2>${pet.nombre}</h2>
            
            <div class="info-row">
                <p class="info"><b>${t('pets.create.species_label')}:</b> ${pet.especie}</p>
                <p class="info"><b>${t('pets.create.chip_label')}:</b> ${pet.numero_chip || 'N/A'}</p>
            </div>
            
            <div class="contact">
              <p class="label">${t('care.pdf.contact_immediately')}</p>
              <p class="email">${userEmail || t('care.pdf.emergency_contact')}</p>
            </div>
          </div>
        </body>
      </html>
    `;

    try {
      // ... (lógica de try/catch sin cambios, ya estaba en inglés)
      const { uri } = await Print.printToFileAsync({ html: htmlContent });

      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert(t('common.error'), t('care.sharing_error'));
        return;
      }

      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: t('care.poster_title'),
      });
    } catch (error) {
      Alert.alert(t('common.error'), t('care.pdf_error'));
      console.error(error);
    }
  };

  if (!pet) {
    return (
      <View style={styles.safeArea}>
        <View style={{ paddingTop: insets.top + 20, paddingHorizontal: 20 }}>
          <Pressable onPress={() => router.back()} style={[styles.backButton, { backgroundColor: 'rgba(0,0,0,0.05)' }]}>
            <Ionicons name="chevron-back" size={28} color={tintColor} />
          </Pressable>
        </View>
        <View style={styles.container}>
          <Text style={styles.title}>{t('care.loading_poster')}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.safeArea}>
      <Stack.Screen options={{ headerShown: false }} />

      <DefaultView style={{ height: 100 + insets.top, backgroundColor: tintColor, borderBottomLeftRadius: 30, borderBottomRightRadius: 30, overflow: 'hidden' }}>
        <LinearGradient
          colors={[tintColor, '#D32F2F']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
        <DefaultView style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: insets.top }}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={28} color="white" />
          </Pressable>
          <Text style={styles.headerTitle}>{t('care.poster_title')}</Text>
          <DefaultView style={{ width: 40 }} />
        </DefaultView>
      </DefaultView>

      <View style={styles.container}>
        <View style={styles.iconContainer}>
          <Ionicons name="megaphone" size={80} color={tintColor} />
        </View>

        <Text style={styles.title}>{t('care.generate_poster_title', { name: pet.nombre })}</Text>
        <Text style={styles.subtitle}>
          {t('care.generate_poster_desc')}
        </Text>

        <Pressable style={styles.button} onPress={generateAndSharePdf}>
          <LinearGradient
            colors={[tintColor, '#D32F2F']}
            style={styles.buttonGradient}
          >
            <Ionicons name="print-outline" size={24} color="white" style={{ marginRight: 10 }} />
            <Text style={styles.buttonText}>{t('care.generate_poster_btn')}</Text>
          </LinearGradient>
        </Pressable>
      </View>

      <ModernAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={() => setAlertConfig(prev => ({ ...prev, visible: false }))}
      />
    </View>
  );
}

// Estilos dinámicos (idénticos a generateReport/[id].tsx pero con botón rojo)
const getStyles = (theme: 'light' | 'dark') =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: Colors[theme].background,
    },
    headerBg: {
      ...StyleSheet.absoluteFillObject,
      borderBottomLeftRadius: 30,
      borderBottomRightRadius: 30,
    },
    headerTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      color: 'white',
    },
    backButton: {
      width: 40,
      height: 40,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'rgba(255,255,255,0.2)',
      borderRadius: 12,
    },
    container: {
      flex: 1,
      padding: 30,
      alignItems: 'center',
      justifyContent: 'center',
      width: '100%',
      maxWidth: 600,
      alignSelf: 'center',
    },
    iconContainer: {
      width: 150,
      height: 150,
      borderRadius: 75,
      backgroundColor: Colors[theme].card,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 30,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.1,
      shadowRadius: 20,
      elevation: 5,
    },
    title: {
      fontSize: 24,
      fontWeight: 'bold',
      color: Colors[theme].text,
      textAlign: 'center',
      marginBottom: 15,
    },
    subtitle: {
      fontSize: 16,
      color: Colors[theme].icon,
      textAlign: 'center',
      marginBottom: 40,
      lineHeight: 24,
    },
    button: {
      width: '100%',
      borderRadius: 18,
      overflow: 'hidden',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.2,
      shadowRadius: 8,
      elevation: 5,
    },
    buttonGradient: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 18,
    },
    buttonText: {
      color: 'white',
      fontSize: 18,
      fontWeight: 'bold',
    },
  });