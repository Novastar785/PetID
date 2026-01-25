import { Text } from '@/components/Themed';
import Colors from '@/constants/Colors';
import { database } from '@/lib/database';
import { manageSubscription, presentPaywall } from '@/lib/revenuecat';
import { Ionicons } from '@expo/vector-icons';
import { Link, router, useFocusEffect } from 'expo-router';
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
  TextInput,
  View,
  useColorScheme
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ProfileScreen() {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deleteInput, setDeleteInput] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const colorScheme = useColorScheme() ?? 'light';
  const styles = getStyles(colorScheme);
  const tintColor = Colors[colorScheme].tint;

  useFocusEffect(
    useCallback(() => {
      async function fetchProfile() {
        setLoading(true);
        try {
          const data = await database.getProfile();
          if (data) {
            setProfile(data);
          }
        } catch (e) {
          Alert.alert(t('common.error'), t('common.error_load'));
        } finally {
          setLoading(false);
        }
      }

      fetchProfile();
    }, [])
  );



  const attemptDelete = () => {
    setDeleteModalVisible(true);
    setDeleteInput('');
  };

  const confirmDelete = async () => {
    if (deleteInput !== t('profile.delete_keyword')) return;
    setIsDeleting(true);
    try {
      await database.deleteAllData();
      setDeleteModalVisible(false);
      router.replace('/welcome');
    } catch (e) {
      Alert.alert(t('common.error'), t('profile.delete_error'));
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView
        style={{ flex: 1, backgroundColor: tintColor }}
        edges={['bottom']}
      >
        <View style={styles.container}>
          <Text style={styles.title}>{t('common.loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: Colors[colorScheme].background }}
      edges={['bottom']}
    >

      <ScrollView
        style={styles.container}
        contentContainerStyle={{ paddingBottom: 100 }} // Extra space for tab bar
      >
        <View style={styles.avatarContainer}>
          <View style={styles.avatar}>
            {profile?.foto_url ? (
              <Image
                source={{ uri: profile.foto_url }}
                style={styles.avatarImage}
              />
            ) : (
              <Text style={styles.avatarLetter}>
                {(profile?.name || '?').charAt(0).toUpperCase()}
              </Text>
            )}
          </View>
        </View>

        <Text style={styles.title}>
          {profile?.name ? `${profile.name} ${profile.last_name || ''}` : profile?.contact_email || t('profile.new_user')}
        </Text>

        <Text style={styles.sectionHeader}>{t('profile.personal_info_title')}</Text>
        <View style={styles.sectionCard}>
          <Link href="/editProfile" asChild>
            <Pressable style={[styles.cardRow, { borderBottomWidth: 0 }]}>
              <View style={styles.iconCircle}>
                <Ionicons name="person-circle-outline" size={24} color="#007AFF" />
              </View>
              <View style={styles.rowTextContainer}>
                <Text style={styles.rowTitle}>{t('profile.edit_profile')}</Text>
                <Text style={styles.rowSubtitle}>{t('profile.edit_profile_desc')}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#666" />
            </Pressable>
          </Link>
        </View>

        <Text style={styles.sectionHeader}>{t('profile.manage_subscription_title')}</Text>
        <View style={styles.sectionCard}>
          {/* Manage Subscription */}
          <Pressable style={styles.cardRow} onPress={manageSubscription}>
            <View style={styles.iconCircle}>
              <Ionicons name="card-outline" size={24} color={tintColor} />
            </View>
            <View style={styles.rowTextContainer}>
              <Text style={styles.rowTitle}>{t('paywall.manage_subscription')}</Text>
              <Text style={styles.rowSubtitle}>{t('profile.manage_subscription_desc')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </Pressable>

          {/* Upgrade Plan */}
          <Pressable style={styles.cardRow} onPress={() => presentPaywall()}>
            <View style={styles.iconCircle}>
              <Ionicons name="rocket-outline" size={24} color="#A020F0" />
            </View>
            <View style={styles.rowTextContainer}>
              <Text style={styles.rowTitle}>{t('paywall.upgrade_plan')}</Text>
              <Text style={styles.rowSubtitle}>{t('paywall.unlock_pro')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </Pressable>

          {/* Restore Purchases */}
          <Pressable style={[styles.cardRow, { borderBottomWidth: 0 }]} onPress={async () => {
            try {
              const { restorePurchases } = require('@/lib/revenuecat');
              const success = await restorePurchases();
              if (success) {
                Alert.alert(t('common.success'), t('paywall.restore_success'));
              } else {
                Alert.alert(t('common.error'), t('paywall.restore_error'));
              }
            } catch (e) {
              Alert.alert(t('common.error'), t('paywall.restore_error'));
            }
          }}>
            <View style={styles.iconCircle}>
              <Ionicons name="sync-outline" size={24} color="#34C759" />
            </View>
            <View style={styles.rowTextContainer}>
              <Text style={styles.rowTitle}>{t('paywall.restore')}</Text>
              <Text style={styles.rowSubtitle}>{t('paywall.restore_desc')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </Pressable>
        </View>

        <Text style={styles.sectionHeader}>{t('profile.legal_help_title')}</Text>
        <View style={styles.sectionCard}>
          {/* Privacy Policy */}
          <Link href="/(app)/privacy" asChild>
            <Pressable style={styles.cardRow}>
              <View style={styles.iconCircle}>
                <Ionicons name="lock-closed-outline" size={24} color="#00C7BE" />
              </View>
              <View style={styles.rowTextContainer}>
                <Text style={styles.rowTitle}>{t('legal.privacy_title')}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#666" />
            </Pressable>
          </Link>

          {/* Terms of Service */}
          <Link href="/(app)/terms" asChild>
            <Pressable style={styles.cardRow}>
              <View style={styles.iconCircle}>
                <Ionicons name="document-text-outline" size={24} color="#FF9500" />
              </View>
              <View style={styles.rowTextContainer}>
                <Text style={styles.rowTitle}>{t('legal.terms_title')}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#666" />
            </Pressable>
          </Link>

          {/* Help & Support */}
          <Pressable style={styles.cardRow} onPress={() => {
            const Linking = require('react-native').Linking;
            Linking.openURL('mailto:info@rizzflows.com');
          }}>
            <View style={styles.iconCircle}>
              <Ionicons name="help-circle-outline" size={24} color="#FF2D55" />
            </View>
            <View style={styles.rowTextContainer}>
              <Text style={styles.rowTitle}>{t('profile.help_support')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </Pressable>

          {/* Delete Account */}
          <Pressable style={[styles.cardRow, { borderBottomWidth: 0 }]} onPress={attemptDelete}>
            <View style={styles.iconCircle}>
              <Ionicons name="trash-outline" size={24} color="#FF3B30" />
            </View>
            <View style={styles.rowTextContainer}>
              <Text style={styles.rowTitle}>{t('profile.delete_account')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </Pressable>
        </View>

      </ScrollView>

      {/* --- Delete Confirmation Modal --- */}
      <Modal
        visible={deleteModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t('profile.delete_title')}</Text>
            <Text style={styles.modalDesc}>
              {t('profile.delete_desc')}
            </Text>

            <Text style={styles.modalLabel}>{t('profile.type_confirm')}</Text>
            <TextInput
              style={styles.deleteInput}
              placeholder={t('profile.delete_keyword')}
              placeholderTextColor="#CCC"
              value={deleteInput}
              onChangeText={setDeleteInput}
              autoCapitalize="characters"
            />

            <View style={styles.modalButtons}>
              <Pressable
                style={[styles.modalBtn, styles.modalBtnCancel]}
                onPress={() => setDeleteModalVisible(false)}
              >
                <Text style={styles.modalBtnTextCancel}>{t('common.cancel')}</Text>
              </Pressable>

              <Pressable
                style={[
                  styles.modalBtn,
                  styles.modalBtnConfirm,
                  deleteInput !== t('profile.delete_keyword') && styles.modalBtnDisabled
                ]}
                onPress={confirmDelete}
                disabled={deleteInput !== t('profile.delete_keyword') || isDeleting}
              >
                {isDeleting ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={styles.modalBtnTextConfirm}>{t('profile.delete_forever')}</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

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
    },
    avatarLetter: {
      color: 'white',
      fontSize: 60,
      fontWeight: 'bold',
    },
    title: {
      fontSize: 22,
      fontWeight: 'bold',
      color: Colors[theme].text,
      textAlign: 'center',
      marginBottom: 30,
    },
    sectionHeader: {
      fontSize: 14,
      fontWeight: '600',
      color: '#888',
      marginBottom: 10,
      marginTop: 20,
      marginLeft: 5,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    sectionCard: {
      backgroundColor: Colors[theme].card,
      borderRadius: 16,
      overflow: 'hidden',
      marginBottom: 10,
    },
    cardRow: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: Colors[theme].border, // Separator color
    },
    iconCircle: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: theme === 'light' ? '#F2F2F7' : '#2C2C2E',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 16,
    },
    rowTextContainer: {
      flex: 1,
    },
    rowTitle: {
      fontSize: 17,
      fontWeight: '600',
      color: Colors[theme].text,
      marginBottom: 2,
    },
    rowSubtitle: {
      fontSize: 13,
      color: '#888',
    },
    buttonLogout: {
      backgroundColor: '#FF3B30', // Semántico
      padding: 15,
      borderRadius: 12,
      width: '100%',
      alignItems: 'center',
      marginBottom: 20,
    },
    buttonText: {
      color: 'white',
      fontSize: 18,
      fontWeight: 'bold',
    },



    // Modal Styles
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.3)', // Lighter
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
    },
    modalContent: {
      backgroundColor: Colors[theme].card,
      borderRadius: 20,
      padding: 25,
      width: '100%',
      maxWidth: 400,
      alignItems: 'center',
    },
    modalTitle: {
      fontSize: 22,
      fontWeight: 'bold',
      color: Colors[theme].text,
      marginBottom: 10,
    },
    modalDesc: {
      fontSize: 16,
      color: Colors[theme].icon,
      textAlign: 'center',
      marginBottom: 20,
      lineHeight: 22,
    },
    modalLabel: {
      fontSize: 14,
      fontWeight: '600',
      color: Colors[theme].text,
      alignSelf: 'flex-start',
      marginBottom: 8,
      marginLeft: 5,
    },
    deleteInput: {
      width: '100%',
      height: 50,
      borderWidth: 1,
      borderColor: '#FF3B30',
      borderRadius: 10,
      paddingHorizontal: 15,
      fontSize: 16,
      color: Colors[theme].text,
      marginBottom: 25,
      backgroundColor: theme === 'light' ? '#FFF' : '#2C2C2E',
    },
    modalButtons: {
      flexDirection: 'row',
      width: '100%',
      gap: 15,
    },
    modalBtn: {
      flex: 1,
      height: 50,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalBtnCancel: {
      backgroundColor: '#E5E5EA',
    },
    modalBtnConfirm: {
      backgroundColor: '#FF3B30',
    },
    modalBtnDisabled: {
      backgroundColor: '#FFB4B0',
    },
    modalBtnTextCancel: {
      color: '#333',
      fontWeight: '600',
      fontSize: 16,
    },
    modalBtnTextConfirm: {
      color: 'white',
      fontWeight: 'bold',
      fontSize: 16,
    },
  });