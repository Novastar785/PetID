import { supabase } from '@/lib/supabase';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  View,
} from 'react-native';

type Reminder = {
  id: string;
  title: string;
  status: 'pending' | 'completed' | 'cancelled';
  type: 'event' | 'recurring';
  start_datetime: string;
  pets: { id: string; nombre: string } | null;
};

export default function RemindersIndexScreen() {
  const [sections, setSections] = useState<{ title: string; data: Reminder[] }[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});

  async function fetchReminders() {
    setLoading(true);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      Alert.alert('Error', 'No user session found.');
      setLoading(false);
      return;
    }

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
      const petName = r.pets?.nombre || 'Unknown Pet';
      if (!grouped[petName]) grouped[petName] = [];
      grouped[petName].push(r);
    });

    const sectionData = Object.keys(grouped).map((petName) => ({
      title: petName,
      data: grouped[petName],
    }));

    setSections(sectionData);
    setLoading(false);
  }

  useFocusEffect(
    useCallback(() => {
      fetchReminders();
    }, [])
  );

  // ✅ Cambiar expand/collapse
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

    const statusColor =
      item.status === 'completed'
        ? '#34C759'
        : item.status === 'cancelled'
        ? '#FF3B30'
        : '#FFD60A';

    return (
      <Pressable
        style={styles.card}
        onPress={() => router.push(`/reminders/${item.id}`)}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>{item.title}</Text>
          <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
            <Text style={styles.statusText}>{item.status.toUpperCase()}</Text>
          </View>
        </View>
        <Text style={styles.cardSub}>
          {item.type === 'recurring' ? '🔁 Recurring' : '📅 Event'} • {formattedDate}
        </Text>
      </Pressable>
    );
  };

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#0a84ff" />
      </View>
    );
  }

  return (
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
                style={styles.sectionHeaderRow}
              >
                <Text style={styles.sectionHeader}>
                  {isExpanded ? '▼' : '▶'}  🐾 {title}
                </Text>
                <Text style={styles.sectionCount}>{data.length}</Text>
              </Pressable>
            );
          }}
          contentContainerStyle={{ paddingBottom: 120 }}
        />
      )}

      {/* 🟦 Floating Action Button */}
      <Pressable
        style={styles.fab}
        onPress={() => router.push('/reminders/create')}
      >
        <Text style={styles.fabText}>＋</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1C1C1E', padding: 20 },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  mainTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 15,
    textAlign: 'center',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 8,
  },
  sectionHeader: { fontSize: 18, fontWeight: '600', color: '#0A84FF' },
  sectionCount: {
    fontSize: 14,
    color: '#999',
    backgroundColor: '#2C2C2E',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  noReminders: { color: '#999', textAlign: 'center', marginTop: 40, fontSize: 16 },
  card: {
    backgroundColor: '#2C2C2E',
    padding: 16,
    borderRadius: 10,
    marginBottom: 10,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 17, fontWeight: 'bold', color: '#FFF' },
  cardSub: { color: '#CCC', fontSize: 14, marginTop: 4 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  statusText: { color: '#000', fontWeight: 'bold', fontSize: 12 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 30,
    backgroundColor: '#007AFF',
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
  fabText: { color: '#FFF', fontSize: 34, lineHeight: 36, fontWeight: 'bold' },
});
