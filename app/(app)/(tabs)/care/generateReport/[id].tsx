import ModernAlert from '@/components/ModernAlert';
import { Text, View } from '@/components/Themed';
import Colors from '@/constants/Colors';
import { Activity, database, Vaccination, Weight } from '@/lib/database';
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
  genero: 'Macho' | 'Hembra' | null;
  fecha_nacimiento: string | null;
  numero_chip: string | null;
  notas: string | null;
};

export default function PDFReportScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [pet, setPet] = useState<any>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>('');
  const [weights, setWeights] = useState<Weight[]>([]);
  const [vaccines, setVaccines] = useState<Vaccination[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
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
  const tintColor = Colors[colorScheme].tint;

  useEffect(() => {
    // ... (lógica de useEffect sin cambios)
    if (!id) return;

    async function fetchData() {
      try {
        const [petData, weightsData, vaccinesData, activitiesData, profile] = await Promise.all([
          database.getPetById(id as string),
          database.getWeights(id as string),
          database.getVaccinations(id as string),
          database.getActivities(id as string),
          database.getProfile(),
        ]);

        if (petData) {
          setPet(petData);
          setWeights(weightsData || []);
          setVaccines(vaccinesData || []);
          setActivities(activitiesData || []);
        }

        if (profile) {
          setUserEmail((profile as any).contact_email || profile.id);
        }
      } catch (e) {
        setAlertConfig({
          visible: true,
          title: t('common.error'),
          message: t('common.error_load', 'An error occurred while fetching data.'),
          type: 'error',
        });
      }
    }
    fetchData();
  }, [id]);

  const generateAndSharePdf = async () => {
    // ... (lógica de generateAndSharePdf sin cambios, ya estaba en inglés)
    if (!pet) return;

    const htmlContent = `
      <html>
        <head>
          <style>
            body { font-family: sans-serif; padding: 20px; color: #333; }
            h1 { color: ${Colors.light.tint}; text-align: center; margin-bottom: 30px; }
            h2 { border-bottom: 2px solid #eee; padding-bottom: 5px; color: ${Colors.light.tint}; margin-top: 30px; }
            .section { margin-bottom: 20px; }
            .label { font-weight: bold; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            th, td { text-align: left; padding: 8px; border-bottom: 1px solid #eee; }
            th { background-color: #f9f9f9; color: #666; font-size: 12px; text-transform: uppercase; }
          </style>
        </head>
        <body>
          <h1>${t('care.pdf.report_title')}: ${pet.nombre}</h1>
          
          <div class="section">
            <h2>${t('care.pdf.pet_info')}</h2>
            <p><span class="label">${t('pets.create.name_label', 'Name')}:</span> ${pet.nombre}</p>
            <p><span class="label">${t('pets.create.species_label', 'Species')}:</span> ${pet.especie}</p>
            <p><span class="label">${t('pets.create.gender_label', 'Gender')}:</span> ${pet.genero || 'N/A'}</p>
            <p><span class="label">${t('pets.create.birth_label', 'Date of Birth')}:</span> ${pet.fecha_nacimiento || 'N/A'}</p>
            <p><span class="label">${t('pets.create.chip_label', 'Chip Number')}:</span> ${pet.numero_chip || 'N/A'}</p>
          </div>

          <div class="section">
            <h2>${t('care.pdf.weight_history')}</h2>
            ${weights.length > 0 ? `
              <table>
                <thead>
                  <tr><th>${t('common.date', 'Date')}</th><th>${t('pets.profile.weight_tab', 'Weight')}</th></tr>
                </thead>
                <tbody>
                  ${weights.map(w => `<tr><td>${new Date(w.date).toLocaleDateString()}</td><td>${w.weight} ${w.unit}</td></tr>`).join('')}
                </tbody>
              </table>
            ` : `<p>${t('care.pdf.no_weight')}</p>`}
          </div>

          <div class="section">
            <h2>${t('care.pdf.vaccination_records')}</h2>
            ${vaccines.length > 0 ? `
              <table>
                <thead>
                  <tr><th>${t('pets.profile.vaccine_name', 'Vaccine')}</th><th>${t('pets.profile.vaccine_date', 'Date Applied')}</th><th>${t('pets.profile.vaccine_next', 'Next Due')}</th></tr>
                </thead>
                <tbody>
                  ${vaccines.map(v => `<tr><td>${v.name}</td><td>${new Date(v.date).toLocaleDateString()}</td><td>${v.next_due_date ? new Date(v.next_due_date).toLocaleDateString() : 'N/A'}</td></tr>`).join('')}
                </tbody>
              </table>
            ` : `<p>${t('care.pdf.no_vaccines')}</p>`}
          </div>

          <div class="section">
            <h2>${t('care.pdf.activity_log')}</h2>
            ${activities.length > 0 ? `
              <table>
                <thead>
                  <tr><th>${t('common.date')}</th><th>${t('pets.profile.activity_type', 'Activity')}</th><th>${t('reminders.notes')}</th><th>${t('common.by', 'By')}</th></tr>
                </thead>
                <tbody>
                  ${activities.slice(0, 20).map(a => `<tr><td>${new Date(a.date).toLocaleDateString()}</td><td>${a.type}</td><td>${a.notes || ''}</td><td>${a.user_name || 'Owner'}</td></tr>`).join('')}
                </tbody>
              </table>
            ` : `<p>${t('care.pdf.no_activities')}</p>`}
          </div>

          <div class="section">
            <h2>${t('care.pdf.important_notes')}</h2>
            <p>${pet.notas || t('care.pdf.no_notes')}</p>
          </div>
          
          <div class="section" style="margin-top: 50px; padding-top: 20px; border-top: 2px solid ${Colors.light.tint};">
            <h2>${t('care.pdf.contact_info')}</h2>
            <p><span class="label">${t('care.pdf.owner')}:</span> ${userEmail || 'N/A'}</p>
            <p>${t('care.pdf.generated_by')}</p>
          </div>
        </body>
      </html>
    `;

    try {
      const { uri } = await Print.printToFileAsync({ html: htmlContent });

      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert(t('common.error'), t('care.sharing_error'));
        return;
      }

      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: t('care.report_title'),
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
          <Text style={styles.title}>{t('care.loading_report')}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.safeArea}>
      <Stack.Screen options={{ headerShown: false }} />

      <DefaultView style={{ height: 100 + insets.top, backgroundColor: tintColor, borderBottomLeftRadius: 30, borderBottomRightRadius: 30, overflow: 'hidden' }}>
        <LinearGradient
          colors={[tintColor, '#2E8B57']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
        <DefaultView style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: insets.top }}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={28} color="white" />
          </Pressable>
          <Text style={styles.headerTitle}>{t('care.report_title')}</Text>
          <DefaultView style={{ width: 40 }} />
        </DefaultView>
      </DefaultView>

      <View style={styles.container}>
        <View style={styles.iconContainer}>
          <Ionicons name="document-text" size={80} color={tintColor} />
        </View>

        <Text style={styles.title}>{t('care.generate_report_title', { name: pet.nombre })}</Text>
        <Text style={styles.subtitle}>
          {t('care.generate_report_desc')}
        </Text>

        <Pressable style={styles.button} onPress={generateAndSharePdf}>
          <LinearGradient
            colors={[tintColor, tintColor + 'EE']}
            style={styles.buttonGradient}
          >
            <Ionicons name="share-outline" size={24} color="white" style={{ marginRight: 10 }} />
            <Text style={styles.buttonText}>{t('care.generate_pdf_btn')}</Text>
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

const getStyles = (theme: 'light' | 'dark') =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: Colors[theme].background,
    },
    header: {
      overflow: 'hidden',
    },
    headerBg: {
      ...StyleSheet.absoluteFillObject,
      borderBottomLeftRadius: 30,
      borderBottomRightRadius: 30,
    },
    headerContent: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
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