import ModernAlert from '@/components/ModernAlert';
import { useThemeColor } from '@/components/Themed';
import Colors from '@/constants/Colors';
import { Activity, database, Vaccination, Weight } from '@/lib/database';
import { verifySubscription } from '@/lib/revenuecat';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSequence, withSpring, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function PetProfileScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams();
  const [loading, setLoading] = useState(true);
  const [pet, setPet] = useState<any>(null);
  const [isQrModalVisible, setIsQrModalVisible] = useState(false);
  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    type: 'success' | 'error' | 'info';
    onClose?: () => void;
    // New props for paywall flow
    secondaryButtonText?: string;
    onSecondaryPress?: () => void;
  }>({
    visible: false,
    title: '',
    message: '',
    type: 'info',
  });
  const [activeTab, setActiveTab] = useState<'info' | 'weights' | 'vaccines' | 'activities' | 'caregivers'>('info');
  const [weights, setWeights] = useState<Weight[]>([]);
  const [vaccines, setVaccines] = useState<Vaccination[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [caregivers, setCaregivers] = useState<any[]>([]);
  const [isPro, setIsPro] = useState(false);

  // Animation values
  const avatarScale = useSharedValue(1);

  const animatedAvatarStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: avatarScale.value }],
    };
  });

  const handleAvatarPress = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    avatarScale.value = withSequence(
      withSpring(1.2, { damping: 10, stiffness: 200 }),
      withSpring(1)
    );
    // Here we could trigger a heart animation logic if we had a particle system
  };

  const handleTabChange = async (tab: typeof activeTab) => {
    await Haptics.selectionAsync();
    setActiveTab(tab);
  };

  const colorScheme = useColorScheme() ?? 'light';
  const styles = getStyles(colorScheme);
  const tintColor = Colors[colorScheme].tint;
  const avatarBg = useThemeColor({ light: '#eee', dark: '#333' }, 'background');
  const cardColor = Colors[colorScheme].card;
  const textColor = Colors[colorScheme].text;

  useFocusEffect(
    useCallback(() => {
      async function fetchPetProfile() {
        setLoading(true);
        if (!id) {
          Alert.alert(t('common.error'), t('pets.profile.id_error'));
          setLoading(false);
          return;
        }

        try {
          const [petData, weightsData, vaccinesData, activitiesData, caregiversData, isProStatus] = await Promise.all([
            database.getPetById(id as string),
            database.getWeights(id as string),
            database.getVaccinations(id as string),
            database.getActivities(id as string),
            database.getCaregivers(id as string),
            verifySubscription(),
          ]);

          setIsPro(isProStatus);

          if (petData) {
            setPet(petData);
            setWeights(weightsData || []);
            setVaccines(vaccinesData || []);
            setActivities(activitiesData || []);
            setCaregivers(caregiversData || []);
          } else {
            Alert.alert(t('common.error'), t('pets.not_found'));
          }
        } catch (e) {
          console.error(e);
          Alert.alert(t('common.error'), t('common.error_load'));
        } finally {
          setLoading(false);
        }
      }
      fetchPetProfile();
    }, [id])
  );

  const handleDeletePet = async () => {
    Alert.alert(
      t('pets.profile.delete_pet'),
      t('pets.profile.delete_confirm_msg'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: async () => {
            if (!id) return;
            try {
              await database.deletePet(id as string);
              setAlertConfig({
                visible: true,
                title: t('common.success'),
                message: t('pets.profile.delete_success'),
                type: 'success',
                onClose: () => router.replace('/(app)/(tabs)/pets'),
              });
            } catch (e) {
              setAlertConfig({
                visible: true,
                title: t('common.error'),
                message: t('common.delete_error'),
                type: 'error',
              });
            }
          },
        },
      ]
    );
  };

  const getActivityIcon = (type: string): any => {
    switch (type) {
      case 'Appointment': return 'calendar';
      case 'Flea Bath': return 'bug';
      case 'Food': return 'restaurant';
      case 'Grooming': return 'cut';
      case 'Medication': return 'medical';
      case 'Surgery': return 'medkit';
      case 'Tick removal': return 'bug-outline';
      case 'Treatment': return 'flask';
      case 'Vomiting': return 'warning';
      case 'Walk': return 'walk';
      case 'Deworming': return 'color-filter';
      default: return 'list';
    }
  };

  const checkProAndExecute = (action: () => void) => {
    action();
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={tintColor} />
      </View>
    );
  }

  if (!pet) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>{t('pets.not_found')}</Text>
        <Pressable
          style={[styles.button, { backgroundColor: tintColor }]}
          onPress={() => router.back()}>
          <Text style={styles.buttonText}>{t('common.back')}</Text>
        </Pressable>
      </View>
    );
  }

  const getSpeciesLabel = (especie: string) => {
    if (especie === 'Cat') return t('pets.create.cat');
    if (especie === 'Dog') return t('pets.create.dog');
    return especie;
  };

  const getGenderLabel = (gender: string | null) => {
    if (gender === 'Male') return t('pets.create.male');
    if (gender === 'Female') return t('pets.create.female');
    return gender || 'N/A';
  };

  const displayEspecie = getSpeciesLabel(pet.especie);
  const displayGenero = getGenderLabel(pet.genero);
  const publicPetUrl = `https://petid.app/pet/${pet.id}`;

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* --- MODAL DEL CÓDIGO QR --- */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={isQrModalVisible}
        onRequestClose={() => setIsQrModalVisible(false)}>
        <Pressable
          style={styles.modalContainer}
          onPress={() => setIsQrModalVisible(false)}>
          <View
            style={[styles.modalContent, { backgroundColor: cardColor }]}
            onStartShouldSetResponder={() => true}>
            <Text style={styles.modalTitle}>{t('pets.profile.share_pet_title')}</Text>

            {pet.share_code ? (
              <>
                <Text style={styles.modalSubtitle}>
                  {t('pets.profile.share_qr_desc')}
                </Text>

                <View style={styles.qrContainer}>
                  <QRCode
                    value={pet.share_code}
                    size={200}
                    backgroundColor="white"
                    color="black"
                  />
                </View>

                <View style={styles.shareCodeContainer}>
                  <Text style={styles.shareCodeLabel}>{t('pets.profile.share_code_label')}</Text>
                  <Text style={styles.shareCodeValue}>{pet.share_code}</Text>
                  <Text style={styles.shareCodeInfo}>
                    {t('pets.profile.share_info_desc')}
                  </Text>
                </View>
              </>
            ) : (
              <View style={styles.shareCodeContainer}>
                <Ionicons name="cloud-offline-outline" size={48} color="#FF3B30" style={{ alignSelf: 'center', marginBottom: 10 }} />
                <Text style={styles.shareCodeLabel}>{t('pets.profile.code_not_ready')}</Text>
                <Text style={[styles.shareCodeInfo, { color: '#FF3B30' }]}>
                  {t('pets.profile.sync_msg')}
                </Text>
              </View>
            )}
            <Pressable
              style={[styles.button, { backgroundColor: tintColor }]}
              onPress={() => setIsQrModalVisible(false)}>
              <Text style={styles.buttonText}>{t('common.close')}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      {/* --- Contenido de la Pantalla --- */}
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ alignItems: 'center' }}
      >
        <View style={{ width: '100%', maxWidth: 600 }}>
          <Animated.View
            entering={FadeInDown.delay(100).springify()}
            style={styles.avatarContainer}>
            <Pressable onPress={handleAvatarPress}>
              <Animated.View
                style={[
                  styles.avatar,
                  { backgroundColor: avatarBg, borderColor: tintColor },
                  animatedAvatarStyle
                ]}>
                {pet.foto_url ? (
                  <Image source={{ uri: pet.foto_url }} style={styles.avatarImage} />
                ) : (
                  <Ionicons name="paw" size={80} color={tintColor} />
                )}
              </Animated.View>
            </Pressable>
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(200).springify()}>
            <Text style={styles.title}>{pet.nombre}</Text>
          </Animated.View>

          <View style={styles.tabsContainer}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ alignItems: 'center', paddingRight: 20 }}
            >
              {[
                { id: 'info', icon: 'information-circle', label: t('pets.profile.info') },
                { id: 'weights', icon: 'speedometer', label: t('pets.profile.weights') },
                { id: 'vaccines', icon: 'shield-checkmark', label: t('pets.profile.vaccines') },
                { id: 'activities', icon: 'list', label: t('pets.profile.activities') },
                { id: 'caregivers', icon: 'people', label: t('pets.profile.caregivers') },
              ].map((t_item) => (
                <Pressable
                  key={t_item.id}
                  style={[
                    styles.tab,
                    activeTab === t_item.id && styles.activeTab,
                  ]}
                  onPress={() => handleTabChange(t_item.id as any)}>
                  <Ionicons
                    name={t_item.icon as any}
                    size={20}
                    color={activeTab === t_item.id ? 'white' : Colors[colorScheme].icon}
                  />
                  {/* Optional: Add label if space permits, currently icon only */}
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {activeTab === 'info' && (
            <Animated.View
              entering={FadeInDown.springify()}
              style={styles.detailsContainer}>
              {pet.especie && (
                <View style={styles.detailRow}>
                  <Ionicons name="paw-outline" size={18} color={tintColor} style={styles.detailIcon} />
                  <Text style={styles.detailLabel}>{t('pets.create.species_label')}:</Text>
                  <Text style={styles.detailValue}>{displayEspecie}</Text>
                </View>
              )}
              {displayGenero && (
                <View style={styles.detailRow}>
                  <Ionicons name={displayGenero === 'Male' ? 'male' : 'female'} size={18} color={tintColor} style={styles.detailIcon} />
                  <Text style={styles.detailLabel}>{t('pets.profile.gender')}:</Text>
                  <Text style={styles.detailValue}>{displayGenero}</Text>
                </View>
              )}
              {pet.fecha_nacimiento && (
                <View style={styles.detailRow}>
                  <Ionicons name="calendar-outline" size={18} color={tintColor} style={styles.detailIcon} />
                  <Text style={styles.detailLabel}>{t('pets.create.birth_label')}:</Text>
                  <Text style={styles.detailValue}>{pet.fecha_nacimiento}</Text>
                </View>
              )}
              {pet.numero_chip && (
                <View style={styles.detailRow}>
                  <Ionicons name="barcode-outline" size={18} color={tintColor} style={styles.detailIcon} />
                  <Text style={styles.detailLabel}>{t('pets.profile.chip')}:</Text>
                  <Text style={styles.detailValue}>{pet.numero_chip}</Text>
                </View>
              )}
              {pet.notas && (
                <View style={styles.notesContainer}>
                  <Text style={styles.notesLabel}>{t('pets.create.notes_label')}:</Text>
                  <Text style={styles.notesText}>{pet.notas}</Text>
                </View>
              )}

              <Pressable
                style={[styles.button, { backgroundColor: tintColor, marginTop: 20 }]}
                onPress={() => {
                  checkProAndExecute(() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setIsQrModalVisible(true);
                  });
                }}>
                <View style={styles.buttonContent}>
                  <Ionicons name="qr-code-outline" size={20} color="white" />
                  <Text style={styles.buttonText}>{t('pets.profile.show_qr')}</Text>
                </View>
              </Pressable>

              <Pressable
                style={[styles.button, { backgroundColor: tintColor }]}
                onPress={() => router.push(`/(app)/(tabs)/pets/edit/${pet.id}`)}>
                <View style={styles.buttonContent}>
                  <Ionicons name="pencil-outline" size={20} color="white" />
                  <Text style={styles.buttonText}>{t('common.edit')}</Text>
                </View>
              </Pressable>

              <Pressable style={styles.deleteButton} onPress={handleDeletePet}>
                <View style={styles.buttonContent}>
                  <Ionicons name="trash-outline" size={20} color="white" />
                  <Text style={styles.buttonText}>{t('pets.profile.delete_pet')}</Text>
                </View>
              </Pressable>
            </Animated.View>
          )}

          {activeTab === 'weights' && (
            <Animated.View entering={FadeInDown.springify()}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{t('pets.profile.weights')}</Text>
                <Pressable
                  style={styles.addButton}
                  onPress={() => checkProAndExecute(() => router.push({ pathname: '/(app)/(tabs)/pets/records/add-weight', params: { petId: pet.id } }))}>
                  <Ionicons name="add" size={20} color={tintColor} />
                  <Text style={styles.addButtonText}>{t('common.add')}</Text>
                </Pressable>
              </View>
              {weights.length === 0 ? (
                <Animated.View entering={ZoomIn.duration(300)} style={styles.emptyContainer}>
                  <Ionicons name="scale-outline" size={48} color={Colors[colorScheme].icon} style={{ opacity: 0.5 }} />
                  <Text style={styles.emptyText}>{t('pets.profile.no_weights')}</Text>
                </Animated.View>
              ) : (
                weights.map((w) => (
                  <View key={w.id} style={styles.recordCard}>
                    <View style={[styles.recordIconContainer, { backgroundColor: '#FF950020' }]}>
                      <Ionicons name="speedometer" size={24} color="#FF9500" />
                    </View>
                    <View style={styles.recordInfo}>
                      <Text style={styles.recordTitle}>{w.weight} {w.unit}</Text>
                      <Text style={styles.recordDate}>{new Date(w.date).toLocaleDateString()}</Text>
                    </View>
                  </View>
                ))
              )}
            </Animated.View>
          )}

          {activeTab === 'vaccines' && (
            <Animated.View entering={FadeInDown.springify()}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{t('pets.profile.vaccines')}</Text>
                <Pressable
                  style={styles.addButton}
                  onPress={() => checkProAndExecute(() => router.push({ pathname: '/(app)/(tabs)/pets/records/add-vaccination', params: { petId: pet.id } }))}>
                  <Ionicons name="add" size={20} color={tintColor} />
                  <Text style={styles.addButtonText}>{t('common.add')}</Text>
                </Pressable>
              </View>
              {vaccines.length === 0 ? (
                <Animated.View entering={ZoomIn.duration(300)} style={styles.emptyContainer}>
                  <Ionicons name="shield-outline" size={48} color={Colors[colorScheme].icon} style={{ opacity: 0.5 }} />
                  <Text style={styles.emptyText}>{t('pets.profile.no_vaccines')}</Text>
                </Animated.View>
              ) : (
                vaccines.map((v) => (
                  <View key={v.id} style={styles.recordCard}>
                    <View style={[styles.recordIconContainer, { backgroundColor: '#34C75920' }]}>
                      <Ionicons name="shield-checkmark" size={24} color="#34C759" />
                    </View>
                    <View style={styles.recordInfo}>
                      <Text style={styles.recordTitle}>{v.name}</Text>
                      <Text style={styles.recordDate}>{new Date(v.date).toLocaleDateString()}</Text>
                      {v.next_due_date && (
                        <Text style={[styles.recordSubtitle, { color: '#FF3B30' }]}>
                          {t('pets.profile.next_due')}: {new Date(v.next_due_date).toLocaleDateString()}
                        </Text>
                      )}
                    </View>
                  </View>
                ))
              )}
            </Animated.View>
          )}

          {activeTab === 'activities' && (
            <Animated.View entering={FadeInDown.springify()}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{t('pets.profile.activities')}</Text>
                <Pressable
                  style={styles.addButton}
                  onPress={() => checkProAndExecute(() => router.push({ pathname: '/(app)/(tabs)/pets/records/add-activity', params: { petId: pet.id } }))}>
                  <Ionicons name="add" size={20} color={tintColor} />
                  <Text style={styles.addButtonText}>{t('common.add')}</Text>
                </Pressable>
              </View>
              {activities.length === 0 ? (
                <Animated.View entering={ZoomIn.duration(300)} style={styles.emptyContainer}>
                  <Ionicons name="paw-outline" size={48} color={Colors[colorScheme].icon} style={{ opacity: 0.5 }} />
                  <Text style={styles.emptyText}>{t('pets.profile.no_activities')}</Text>
                </Animated.View>
              ) : (
                activities.map((a) => (
                  <View key={a.id} style={styles.recordCard}>
                    <View style={[styles.recordIconContainer, { backgroundColor: tintColor + '20' }]}>
                      <Ionicons name={getActivityIcon(a.type)} size={24} color={tintColor} />
                    </View>
                    <View style={styles.recordInfo}>
                      <Text style={styles.recordTitle}>{a.type}</Text>
                      {a.notes && <Text style={styles.recordSubtitle}>{a.notes}</Text>}
                      <Text style={styles.recordDate}>
                        {new Date(a.date).toLocaleDateString()} {t('pets.profile.by')} {a.user_name || t('pets.profile.owner', 'Owner')}
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </Animated.View>
          )}

          {activeTab === 'caregivers' && (
            <Animated.View entering={FadeInDown.springify()}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{t('pets.profile.caregivers')}</Text>
              </View>
              {caregivers.length === 0 ? (
                <Text style={styles.emptyText}>{t('pets.profile.only_you')}</Text>
              ) : (
                caregivers.map((c, index) => (
                  <View key={index} style={styles.caregiverItem}>
                    {c.profiles?.foto_url ? (
                      <Image source={{ uri: c.profiles.foto_url }} style={styles.caregiverAvatar} />
                    ) : (
                      <View style={[styles.caregiverAvatar, { backgroundColor: avatarBg, justifyContent: 'center', alignItems: 'center' }]}>
                        <Ionicons name="person" size={20} color={tintColor} />
                      </View>
                    )}
                    <View>
                      <Text style={styles.caregiverName}>
                        {c.profiles?.name} {c.profiles?.last_name}
                      </Text>
                      <Text style={styles.caregiverRole}>{c.role}</Text>
                    </View>
                  </View>
                ))
              )}
            </Animated.View>
          )}

          {/* Spacer for floating tab bar */}
          <View style={{ height: 140 }} />
        </View>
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
    </SafeAreaView>
  );
}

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
      // --- CAMBIO: Sombra añadida ---
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 5,
      elevation: 5,
    },
    avatarImage: {
      width: '100%',
      height: '100%',
    },
    title: {
      fontSize: 32, // --- CAMBIO: Tamaño aumentado
      fontWeight: 'bold',
      marginBottom: 20,
      textAlign: 'center',
      color: Colors[theme].text,
    },
    detailsContainer: {
      backgroundColor: Colors[theme].card,
      borderRadius: 20,
      padding: 20,
      marginBottom: 30,
      borderWidth: 1,
      borderColor: Colors[theme].border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 10,
      elevation: 3,
    },
    tabsContainer: {
      flexDirection: 'row',
      marginBottom: 20,
      backgroundColor: Colors[theme].card,
      borderRadius: 15,
      padding: 5,
      borderWidth: 1,
      borderColor: Colors[theme].border,
    },
    tab: {
      paddingVertical: 10,
      paddingHorizontal: 25,
      alignItems: 'center',
      borderRadius: 12,
      marginRight: 5,
    },
    activeTab: {
      backgroundColor: Colors[theme].tint,
    },
    tabText: {
      fontSize: 12,
      fontWeight: 'bold',
      color: Colors[theme].icon,
    },
    activeTabText: {
      color: 'white',
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 15,
    },
    sectionTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      color: Colors[theme].text,
    },
    addButton: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: Colors[theme].tint + '20',
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 20,
    },
    addButtonText: {
      color: Colors[theme].tint,
      fontWeight: 'bold',
      fontSize: 14,
      marginLeft: 4,
    },
    recordCard: {
      backgroundColor: Colors[theme].card,
      borderRadius: 15,
      padding: 15,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: Colors[theme].border,
      flexDirection: 'row',
      alignItems: 'center',
    },
    recordIconContainer: {
      width: 45,
      height: 45,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 15,
    },
    recordInfo: {
      flex: 1,
    },
    recordTitle: {
      fontSize: 16,
      fontWeight: 'bold',
      color: Colors[theme].text,
    },
    recordSubtitle: {
      fontSize: 14,
      color: Colors[theme].icon,
      marginTop: 2,
    },
    recordDate: {
      fontSize: 12,
      color: Colors[theme].icon,
      marginTop: 2,
    },
    emptyContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      padding: 40,
      opacity: 0.8,
    },
    emptyText: {
      textAlign: 'center',
      color: Colors[theme].text,
      marginTop: 15,
      fontSize: 18,
      fontWeight: '600',
    },
    emptySubText: {
      textAlign: 'center',
      color: Colors[theme].icon,
      marginTop: 5,
      fontSize: 14,
    },
    caregiverItem: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 15,
      backgroundColor: Colors[theme].card,
      padding: 10,
      borderRadius: 12,
    },
    caregiverAvatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
      marginRight: 12,
    },
    caregiverName: {
      fontSize: 16,
      fontWeight: 'bold',
      color: Colors[theme].text,
    },
    caregiverRole: {
      fontSize: 14,
      color: Colors[theme].icon,
    },
    detailRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
      paddingBottom: 12,
      borderBottomWidth: 0.5,
      borderBottomColor: Colors[theme].border,
    },
    detailIcon: {
      marginRight: 10,
    },
    detailLabel: {
      fontSize: 16,
      color: Colors[theme].icon,
      width: 80,
    },
    detailValue: {
      fontSize: 16,
      color: Colors[theme].text,
      fontWeight: '500',
      flex: 1,
    },
    notesContainer: {
      marginTop: 5,
      backgroundColor: Colors[theme].background,
      padding: 10,
      borderRadius: 10,
    },
    notesLabel: {
      fontSize: 14,
      color: Colors[theme].icon,
      marginBottom: 4,
      fontWeight: 'bold',
    },
    notesText: {
      fontSize: 15,
      color: Colors[theme].text,
      fontStyle: 'italic',
    },
    button: {
      padding: 15,
      borderRadius: 12,
      width: '100%',
      alignItems: 'center',
      marginBottom: 15,
      // --- CAMBIO: Sombra añadida ---
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.2,
      shadowRadius: 4,
      elevation: 4,
    },
    buttonContent: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: 'transparent',
    },
    buttonText: {
      color: 'white',
      fontSize: 18,
      fontWeight: 'bold',
      marginLeft: 10,
    },
    deleteButton: {
      backgroundColor: '#FF3B30',
      padding: 15,
      borderRadius: 12,
      width: '100%',
      alignItems: 'center',
      marginBottom: 50,
      // --- CAMBIO: Sombra añadida ---
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.2,
      shadowRadius: 4,
      elevation: 4,
    },
    modalContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'rgba(0, 0, 0, 0.6)',
    },
    modalContent: {
      padding: 20,
      borderRadius: 12,
      width: '85%',
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.25,
      shadowRadius: 4,
      elevation: 5,
    },
    modalTitle: {
      fontSize: 22,
      fontWeight: 'bold',
      color: Colors[theme].text,
      marginBottom: 20,
    },
    qrContainer: {
      padding: 20,
      backgroundColor: 'white',
      borderRadius: 8,
      marginBottom: 20,
    },
    modalSubtitle: {
      fontSize: 12,
      color: Colors[theme].icon,
      fontWeight: 'bold',
      textAlign: 'center',
      marginBottom: 10,
    },
    shareCodeContainer: {
      backgroundColor: Colors[theme].background,
      padding: 15,
      borderRadius: 8,
      width: '100%',
      alignItems: 'center',
      marginBottom: 20,
      borderWidth: 1,
      borderColor: Colors[theme].border,
    },
    shareCodeLabel: {
      fontSize: 12,
      color: Colors[theme].icon,
      fontWeight: 'bold',
      marginBottom: 5,
    },
    shareCodeValue: {
      fontSize: 24,
      fontWeight: 'bold',
      color: Colors[theme].tint,
      letterSpacing: 2,
    },
    shareCodeInfo: {
      fontSize: 11,
      color: Colors[theme].icon,
      textAlign: 'center',
      marginTop: 5,
    },
  });