import { Text, View } from '@/components/Themed'; // ¡Usamos Themed!
import Colors from '@/constants/Colors'; // Importamos Colors
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons'; // Importamos Ionicons
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  SectionList,
  StyleSheet,
  useColorScheme, // Importamos useColorScheme
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Reminder = {
  id: string;
  title: string;
  status: 'pending' | 'completed' | 'cancelled';
  type: 'event' | 'recurring';
  start_datetime: string;
  pets: { id: string; nombre: string } | null;
};

export default function RemindersIndexScreen() {
  const [sections, setSections] = useState<
    { title: string; data: Reminder[] }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [expandedSections, setExpandedSections] = useState<
    Record<string, boolean>
  >({});

  const colorScheme = useColorScheme() ?? 'light';
  const styles = getStyles(colorScheme);
  const tintColor = Colors[colorScheme].tint;
  const iconColor = Colors[colorScheme].icon;

  async function fetchReminders() {
    setLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      Alert.alert('Error', 'No user session found.');
      setLoading(false);
      return;
    }

    // --- CAMBIO: Ya no filtramos por status: 'pending' ---
    const { data, error } = (await supabase
      .from('reminders')
      .select('id, title, status, type, start_datetime, pets (id, nombre)')
      .eq('user_id', user.id)
      .order('start_datetime', { ascending: true })) as {
      data: Reminder[] | null;
      error: any;
    };

    if (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to fetch reminders.');
      setLoading(false);
      return;
    }

    // Agrupar reminders por mascota
    const grouped: Record<string, Reminder[]> = {};
    (data || []).forEach((r) => {
      const petName = r.pets?.nombre || 'General Reminder'; // --- CAMBIO: fallback
      if (!grouped[petName]) grouped[petName] = [];
      grouped[petName].push(r);
    });

    const sectionData = Object.keys(grouped).map((petName) => ({
      title: petName,
      data: grouped[petName],
    }));

    // --- CAMBIO: Expandir todas las secciones por defecto ---
    const initialExpanded: Record<string, boolean> = {};
    sectionData.forEach((s) => (initialExpanded[s.title] = true));
    setExpandedSections(initialExpanded);

    setSections(sectionData);
    setLoading(false);
  }

  useFocusEffect(
    useCallback(() => {
      fetchReminders();
    }, [])
  );

  const toggleSection = (title: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [title]: !prev[title],
    }));
  };

  const renderReminder = ({ item }: { item: Reminder }) => {
    const date = new Date(item.start_datetime);
    const formattedDate = date.toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    // --- CAMBIO: Colores de estado semánticos correctos ---
    const statusColor =
      item.status === 'completed'
        ? '#34C759' // Verde
        : item.status === 'cancelled'
        ? '#FF3B30' // Rojo
        : '#FFD60A'; // Amarillo/Naranja para Pending

    // --- CAMBIO: Eliminada la lógica de 'statusTextColor' ---
    // const statusTextColor =
    //   item.status === 'pending' ? 'white' : 'black';

    return (
      <Pressable
        style={styles.card}
        onPress={() => router.push(`/(app)/(tabs)/reminders/${item.id}`)}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>{item.title}</Text>
          <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
            {/* --- CAMBIO: 'style' simplificado para usar el color de 'statusText' --- */}
            <Text style={styles.statusText}>
              {item.status.toUpperCase()}
            </Text>
          </View>
        </View>
        <Text style={styles.cardSub}>
          {item.type === 'recurring' ? '🔁 Recurring' : '📅 One-Time'} •{' '}
          {formattedDate}
        </Text>
      </Pressable>
    );
  };

  if (loading) {
    return (
      // Usamos Themed View para el loader
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={tintColor} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.mainTitle}>Reminders</Text>

        {sections.length === 0 ? (
          <Text style={styles.noReminders}>No reminders yet.</Text>
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={(item) => item.id}
            renderItem={({ item, section }) =>
              expandedSections[section.title] ? renderReminder({ item }) : null
            }
            renderSectionHeader={({ section: { title, data } }) => {
              const isExpanded = expandedSections[title];
              return (
                <Pressable
                  onPress={() => toggleSection(title)}
                  style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionHeader}>
                    {isExpanded ? '▼' : '▶'}{' '}
                    {title === 'General Reminder' ? '🗓️' : '🐾'} {title}
                  </Text>
                  <Text style={styles.sectionCount}>{data.length}</Text>
                </Pressable>
              );
            }}
            contentContainerStyle={{ paddingBottom: 120 }}
          />
        )}

        {/* FAB usa el tintColor */}
        <Pressable
          style={styles.fab}
          onPress={() => router.push('/(app)/(tabs)/reminders/create')}>
          {/* Usamos Ionicons para el FAB */}
          <Ionicons name="add" size={30} color="white" />
        </Pressable>
      </View>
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
    loaderContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: Colors[theme].background,
    },
    mainTitle: {
      fontSize: 32,
      fontWeight: 'bold',
      color: Colors[theme].text,
      marginBottom: 15,
      textAlign: 'center',
    },
    sectionHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 20,
      marginBottom: 10,
    },
    sectionHeader: {
      fontSize: 20,
      fontWeight: '600',
      color: Colors[theme].tint,
    },
    sectionCount: {
      fontSize: 14,
      color: Colors[theme].icon,
      backgroundColor: Colors[theme].card,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 6,
    },
    noReminders: {
      color: Colors[theme].icon,
      textAlign: 'center',
      marginTop: 40,
      fontSize: 16,
    },
    card: {
      backgroundColor: Colors[theme].card,
      padding: 16,
      borderRadius: 10,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: Colors[theme].border,
      // --- CAMBIO: Sombra añadida ---
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 3,
    },
    cardHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    cardTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: Colors[theme].text,
    },
    cardSub: {
      color: Colors[theme].icon,
      fontSize: 14,
      marginTop: 4,
    },
    statusBadge: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 6,
    },
    statusText: {
      color: '#000', // --- CAMBIO: Color de texto fijado a negro para legibilidad
      fontWeight: 'bold',
      fontSize: 12,
    },
    fab: {
      position: 'absolute',
      right: 20,
      bottom: 30,
      backgroundColor: Colors[theme].tint,
      width: 60,
      height: 60,
      borderRadius: 30,
      justifyContent: 'center',
      alignItems: 'center',
      elevation: 6,
      shadowColor: '#000',
      shadowOpacity: 0.3,
      shadowRadius: 5,
      shadowOffset: { width: 0, height: 3 },
    },
    fabText: {
      color: '#FFF',
      fontSize: 34,
      lineHeight: 36,
      fontWeight: 'bold',
    },
  });