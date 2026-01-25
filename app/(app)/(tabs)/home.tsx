import ModernAlert from '@/components/ModernAlert';
import Colors from '@/constants/Colors';
import { database, Reminder } from '@/lib/database';
import { presentPaywall, verifySubscription } from '@/lib/revenuecat';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dimensions, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

export default function HomeScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const colorScheme = 'light';
  const styles = getStyles(colorScheme);
  const tintColor = Colors.light.tint;

  const [userName, setUserName] = useState('');
  const [profile, setProfile] = useState<any>(null);
  const [reminders, setReminders] = useState<any[]>([]);
  const [petsCount, setPetsCount] = useState(0);
  const [isPro, setIsPro] = useState(false);
  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    type: 'success' | 'error' | 'info';
    onClose?: () => void;
    secondaryButtonText?: string;
    onSecondaryPress?: () => void;
  }>({
    visible: false,
    title: '',
    message: '',
    type: 'info',
  });

  useFocusEffect(
    useCallback(() => {
      async function loadDashboardData() {
        const profileData = await database.getProfile();
        setProfile(profileData);
        setUserName(profileData?.name || t('common.user'));

        const allPets = await database.getPets();
        setPetsCount(allPets.length);

        const allReminders = await database.getReminders();
        const pendingReminders = allReminders
          .filter((r) => r.status === 'pending')
          .sort(
            (a, b) =>
              new Date(a.start_datetime).getTime() -
              new Date(b.start_datetime).getTime()
          )
          .slice(0, 5);

        setReminders(pendingReminders as any);

        const proStatus = await verifySubscription();
        setIsPro(proStatus);
      }
      loadDashboardData();
    }, [])
  );

  return (
    <View style={styles.mainContainer}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.scrollContent, { paddingTop: 0 }]}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Modern Header with Gradient */}
        <View style={styles.header}>
          <LinearGradient
            colors={[tintColor, '#2E8B57']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.headerBackground}
          />
          <View style={[styles.headerContent, { paddingTop: insets.top + 20 }]}>
            <View style={styles.headerTopLine}>
              <View style={styles.headerTextGroup}>
                <Text style={styles.greetingText}>{t('home.greeting')},</Text>
                <Text style={styles.userNameText}>{userName}!</Text>
              </View>
              <Pressable
                onPress={() => router.push('/(app)/(tabs)/profile')}
                style={styles.avatarContainer}
              >
                {profile?.foto_url ? (
                  <Image source={{ uri: profile.foto_url }} style={styles.avatarImage} />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Text style={styles.avatarLetter}>
                      {(userName || '?').charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )}
              </Pressable>
            </View>
            <View style={styles.statsBadge}>
              <Ionicons name="paw" size={16} color="white" />
              <Text style={styles.statsText}>{petsCount} {t('home.pets_count')}</Text>
            </View>
          </View>
        </View>

        <View style={styles.contentBody}>
          {/* Quick Actions Title */}
          <Text style={styles.sectionTitle}>{t('home.quick_actions')}</Text>

          <View style={styles.quickActionsGrid}>
            <Pressable
              style={styles.actionCard}
              onPress={() => router.push('/(app)/(tabs)/pets/addPet')}
            >
              <View style={[styles.actionIconCircle, { backgroundColor: '#E8F5E9' }]}>
                <Ionicons name="add-circle" size={30} color={tintColor} />
              </View>
              <Text style={styles.actionLabel}>{t('home.add_pet')}</Text>
            </Pressable>

            <Pressable
              style={styles.actionCard}
              onPress={() => router.push('/(app)/(tabs)/reminders/create')}
            >
              <View style={[styles.actionIconCircle, { backgroundColor: '#FFF3E0' }]}>
                <Ionicons name="alarm" size={30} color="#FF9800" />
              </View>
              <Text style={styles.actionLabel}>{t('home.set_task')}</Text>
            </Pressable>

            <Pressable
              style={styles.actionCard}
              onPress={() => {
                if (!isPro) {
                  setAlertConfig({
                    visible: true,
                    title: t('paywall.title'),
                    message: t('paywall.unlock_pro'),
                    type: 'info',
                    onClose: () => {
                      setAlertConfig(prev => ({ ...prev, visible: false }));
                      setTimeout(async () => {
                        try {
                          const success = await presentPaywall();
                          if (success) {
                            setIsPro(true);
                            router.push('/(app)/lostPetPoster' as any);
                          }
                        } catch (e) {
                          console.error("Paywall error", e);
                        }
                      }, 300);
                    },
                    secondaryButtonText: t('common.maybe_later'),
                    onSecondaryPress: () => setAlertConfig(prev => ({ ...prev, visible: false })),
                  });
                } else {
                  router.push('/(app)/lostPetPoster' as any);
                }
              }}
            >
              <View style={[styles.actionIconCircle, { backgroundColor: '#FFEBEE' }]}>
                <Ionicons name="megaphone" size={30} color="#F44336" />
              </View>
              <Text style={styles.actionLabel}>{t('home.lost_pet')}</Text>
            </Pressable>
          </View>

          {/* Reminders Section */}
          <View style={styles.remindersHeader}>
            <Text style={styles.sectionTitle}>{t('home.upcoming_tasks')}</Text>
            <Pressable onPress={() => router.push('/(app)/(tabs)/reminders')}>
              <Text style={styles.seeAllText}>{t('home.see_all')}</Text>
            </Pressable>
          </View>

          {reminders.length > 0 ? (
            reminders.map((r) => (
              <ReminderRow key={r.id} reminder={r} styles={styles} />
            ))
          ) : (
            <View style={styles.emptyCard}>
              <BlurView intensity={20} tint="light" style={styles.emptyBlur}>
                <Ionicons name="calendar-clear-outline" size={48} color="#CCC" />
                <Text style={styles.emptyText}>{t('home.no_tasks')}</Text>
              </BlurView>
            </View>
          )}
        </View>

        {/* Extra spacing for the floating tab bar */}
        <View style={{ height: 120 }} />
      </ScrollView>

      <ModernAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={() => {
          if (alertConfig.onClose) {
            alertConfig.onClose();
          } else {
            setAlertConfig((prev) => ({ ...prev, visible: false }));
          }
        }}
        secondaryButtonText={alertConfig.secondaryButtonText}
        onSecondaryPress={alertConfig.onSecondaryPress}
      />
    </View>
  );
}

const ReminderRow = ({
  reminder,
  styles
}: {
  reminder: Reminder & { pets: { nombre: string } | null },
  styles: any
}) => {
  const { t } = useTranslation();
  const date = new Date(reminder.start_datetime);
  const formattedTime = date.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
  const formattedDate = date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });

  return (
    <View style={styles.reminderRow}>
      <View style={styles.timeContainer}>
        <Text style={styles.timeText}>{formattedTime}</Text>
        <Text style={styles.dateText}>{formattedDate}</Text>
      </View>
      <View style={styles.reminderCardContent}>
        <View style={styles.reminderIndicator} />
        <View>
          <Text style={styles.reminderTitleText}>{reminder.title}</Text>
          <View style={styles.petTag}>
            <Ionicons name="paw" size={12} color="#666" />
            <Text style={styles.petTagText}>{reminder.pets?.nombre || t('reminders.general')}</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const getStyles = (theme: 'light' | 'dark') =>
  StyleSheet.create({
    mainContainer: {
      flex: 1,
      backgroundColor: '#F8F9FA',
    },
    container: {
      flex: 1,
    },
    scrollContent: {
      flexGrow: 1,
    },
    header: {
      height: 160,
      position: 'relative',
      overflow: 'hidden',
    },
    headerBackground: {
      ...StyleSheet.absoluteFillObject,
      borderBottomLeftRadius: 35,
      borderBottomRightRadius: 35,
    },
    headerContent: {
      paddingHorizontal: 25,
    },
    headerTopLine: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 15,
    },
    headerTextGroup: {
      flex: 1,
    },
    avatarContainer: {
      width: 50,
      height: 50,
      borderRadius: 25,
      borderWidth: 2,
      borderColor: 'rgba(255,255,255,0.3)',
      overflow: 'hidden',
    },
    avatarImage: {
      width: '100%',
      height: '100%',
    },
    avatarPlaceholder: {
      width: '100%',
      height: '100%',
      backgroundColor: 'rgba(255,255,255,0.2)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    avatarLetter: {
      color: 'white',
      fontSize: 20,
      fontWeight: 'bold',
    },
    greetingText: {
      fontSize: 18,
      color: 'rgba(255,255,255,0.85)',
      fontWeight: '500',
    },
    userNameText: {
      fontSize: 30,
      color: 'white',
      fontWeight: '800',
    },
    statsBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: 'rgba(255,255,255,0.2)',
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 25,
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.3)',
    },
    statsText: {
      color: 'white',
      fontWeight: 'bold',
      marginLeft: 6,
      fontSize: 14,
    },
    contentBody: {
      paddingHorizontal: 20,
      marginTop: 25,
    },
    sectionTitle: {
      fontSize: 20,
      fontWeight: '700',
      color: '#1A1A1A',
      marginBottom: 15,
    },
    quickActionsGrid: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 30,
    },
    actionCard: {
      backgroundColor: 'white',
      width: (width - 60) / 3,
      paddingVertical: 20,
      borderRadius: 24,
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.08,
      shadowRadius: 12,
      elevation: 4,
    },
    actionIconCircle: {
      width: 56,
      height: 56,
      borderRadius: 28,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 10,
    },
    actionLabel: {
      fontSize: 14,
      fontWeight: '600',
      color: '#444',
    },
    remindersHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 10,
    },
    seeAllText: {
      color: Colors.light.tint,
      fontWeight: '600',
      fontSize: 14,
    },
    reminderRow: {
      flexDirection: 'row',
      marginBottom: 18,
      alignItems: 'center',
    },
    timeContainer: {
      width: 75,
      alignItems: 'flex-start',
    },
    timeText: {
      fontSize: 15,
      fontWeight: '700',
      color: '#1A1A1A',
    },
    dateText: {
      fontSize: 12,
      color: '#8E8E93',
      marginTop: 2,
    },
    reminderCardContent: {
      flex: 1,
      backgroundColor: 'white',
      borderRadius: 20,
      padding: 16,
      flexDirection: 'row',
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 10,
      elevation: 2,
    },
    reminderIndicator: {
      width: 4,
      height: 40,
      backgroundColor: Colors.light.tint,
      borderRadius: 2,
      marginRight: 15,
    },
    reminderTitleText: {
      fontSize: 16,
      fontWeight: '600',
      color: '#1A1A1A',
    },
    petTag: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 4,
    },
    petTagText: {
      fontSize: 13,
      color: '#666',
      marginLeft: 4,
    },
    emptyCard: {
      borderRadius: 22,
      overflow: 'hidden',
      marginTop: 10,
      borderWidth: 1,
      borderColor: '#EEE',
    },
    emptyBlur: {
      padding: 40,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyText: {
      color: '#999',
      textAlign: 'center',
      marginTop: 15,
      fontSize: 15,
      lineHeight: 22,
    },
  });