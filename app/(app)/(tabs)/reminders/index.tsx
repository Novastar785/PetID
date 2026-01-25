import ModernAlert from '@/components/ModernAlert';
import Colors from '@/constants/Colors';
import { database, Reminder } from '@/lib/database';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Dimensions,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

export default function RemindersIndexScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [sections, setSections] = useState<
    { title: string; data: Reminder[] }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [expandedSections, setExpandedSections] = useState<
    Record<string, boolean>
  >({});
  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    type: 'success' | 'error' | 'info';
    onClose?: () => void;
  }>({
    visible: false,
    title: '',
    message: '',
    type: 'success',
  });

  const colorScheme = 'light';
  const styles = getStyles(colorScheme);
  const tintColor = Colors.light.tint;

  async function fetchReminders() {
    setLoading(true);
    try {
      const data = await database.getReminders();
      const grouped: Record<string, any[]> = {};
      (data || []).forEach((r) => {
        const petName = r.pets?.nombre || t('reminders.general');
        if (!grouped[petName]) grouped[petName] = [];
        grouped[petName].push(r);
      });

      const sectionData = Object.keys(grouped).map((petName) => ({
        title: petName,
        data: grouped[petName],
      }));

      const initialExpanded: Record<string, boolean> = {};
      sectionData.forEach((s) => (initialExpanded[s.title] = true));
      setExpandedSections(initialExpanded);
      setSections(sectionData);
    } catch (error) {
      setAlertConfig({
        visible: true,
        title: t('common.error'),
        message: t('reminders.fetch_error'),
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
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
    const formattedDate = date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    });
    const formattedTime = date.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    });

    const statusConfig = {
      completed: { color: '#34C759', icon: 'checkmark-circle' },
      cancelled: { color: '#FF3B30', icon: 'close-circle' },
      pending: { color: Colors.light.tint, icon: 'time-outline' },
    };

    const config = statusConfig[item.status as keyof typeof statusConfig] || statusConfig.pending;

    return (
      <Pressable
        style={styles.card}
        onPress={() => router.push(`/(app)/(tabs)/reminders/${item.id}`)}>
        <View style={[styles.statusIndicator, { backgroundColor: config.color }]} />
        <View style={styles.cardInfo}>
          <Text style={styles.cardTitle}>{item.title}</Text>
          <View style={styles.cardFooter}>
            <View style={styles.footerItem}>
              <Ionicons name="calendar-outline" size={12} color="#8E8E93" />
              <Text style={styles.footerText}>{formattedDate}</Text>
            </View>
            <View style={styles.footerItem}>
              <Ionicons name="time-outline" size={12} color="#8E8E93" />
              <Text style={styles.footerText}>{formattedTime}</Text>
            </View>
          </View>
        </View>
        <Ionicons name={config.icon as any} size={24} color={config.color} style={styles.statusIcon} />
      </Pressable>
    );
  };

  return (
    <View style={styles.mainContainer}>
      <View style={[styles.header, { height: 120 + insets.top }]}>
        <LinearGradient
          colors={[tintColor, '#2E8B57']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.headerBg}
        />
        <View style={[styles.headerContent, { paddingTop: insets.top + 20, paddingRight: 25 }]}>
          <Text style={styles.headerTitle}>{t('reminders.title')}</Text>
          <Link href="/(app)/(tabs)/reminders/create" asChild>
            <Pressable style={styles.headerAddButton}>
              <BlurView intensity={30} tint="light" style={styles.addIconBlur}>
                <Ionicons name="add" size={28} color="white" />
              </BlurView>
            </Pressable>
          </Link>
        </View>
      </View>

      {loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={tintColor} />
        </View>
      ) : sections.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="calendar-outline" size={80} color="#E0E0E0" />
          <Text style={styles.emptyTitle}>{t('reminders.empty_title')}</Text>
          <Text style={styles.emptyText}>{t('reminders.empty_desc')}</Text>
        </View>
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
                <View style={styles.sectionTitleGroup}>
                  <Ionicons name={title === t('reminders.general') ? 'calendar' : 'paw'} size={18} color={tintColor} />
                  <Text style={styles.sectionHeader}>{title}</Text>
                </View>
                <View style={styles.sectionBadge}>
                  <Text style={styles.sectionCount}>{data.length}</Text>
                  <Ionicons name={isExpanded ? 'chevron-down' : 'chevron-forward'} size={16} color="#999" />
                </View>
              </Pressable>
            );
          }}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      <ModernAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={() => {
          if (alertConfig.onClose) {
            alertConfig.onClose();
          }
          setAlertConfig((prev) => ({ ...prev, visible: false }));
        }}
      />
    </View>
  );
}

const getStyles = (theme: 'light' | 'dark') =>
  StyleSheet.create({
    mainContainer: {
      flex: 1,
      backgroundColor: '#F8F9FA',
    },
    header: {
      height: 140,
      justifyContent: 'flex-end',
      paddingBottom: 20,
    },
    headerBg: {
      ...StyleSheet.absoluteFillObject,
      borderBottomLeftRadius: 30,
      borderBottomRightRadius: 30,
    },
    headerContent: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 25,
    },
    headerTitle: {
      fontSize: 28,
      fontWeight: 'bold',
      color: 'white',
    },
    headerAddButton: {
      overflow: 'hidden',
      borderRadius: 15,
    },
    addIconBlur: {
      padding: 6,
      backgroundColor: 'rgba(255,255,255,0.2)',
    },
    loaderContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    listContent: {
      padding: 20,
      paddingBottom: 120,
      alignItems: 'center',
      width: '100%',
    },
    sectionHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 25,
      marginBottom: 15,
      width: '100%',
      maxWidth: 600,
      paddingHorizontal: 0, // Ensure no double padding if parent has it
    },
    sectionTitleGroup: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    sectionHeader: {
      fontSize: 18,
      fontWeight: '700',
      color: '#333',
      marginLeft: 10,
    },
    sectionBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: 'white',
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 12,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 5,
      elevation: 1,
    },
    sectionCount: {
      fontSize: 13,
      fontWeight: 'bold',
      color: '#666',
      marginRight: 6,
    },
    card: {
      backgroundColor: 'white',
      borderRadius: 18,
      padding: 16,
      marginBottom: 12,
      flexDirection: 'row',
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 8,
      elevation: 2,
      width: '100%',
      maxWidth: 600,
    },
    statusIndicator: {
      width: 4,
      height: 35,
      borderRadius: 2,
      marginRight: 15,
    },
    cardInfo: {
      flex: 1,
    },
    cardTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: '#1A1A1A',
      marginBottom: 6,
    },
    cardFooter: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    footerItem: {
      flexDirection: 'row',
      alignItems: 'center',
      marginRight: 15,
    },
    footerText: {
      fontSize: 12,
      color: '#8E8E93',
      marginLeft: 4,
    },
    statusIcon: {
      marginLeft: 10,
    },
    emptyContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingTop: 80,
    },
    emptyTitle: {
      fontSize: 22,
      fontWeight: 'bold',
      color: '#333',
      marginTop: 20,
      marginBottom: 10,
    },
    emptyText: {
      fontSize: 16,
      color: '#999',
      textAlign: 'center',
      paddingHorizontal: 50,
      lineHeight: 24,
    },
  });