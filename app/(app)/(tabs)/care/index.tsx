import ModernAlert from '@/components/ModernAlert';
import Colors from '@/constants/Colors';
import { presentPaywall, verifySubscription } from '@/lib/revenuecat';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dimensions, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

export default function CareMenuScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const colorScheme = 'light';
  const styles = getStyles(colorScheme);
  const tintColor = Colors.light.tint;
  const router = useRouter();
  const [isPro, setIsPro] = useState(false);
  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    type: 'success' | 'error' | 'info';
    onClose?: () => void;
    // New props for paywall logic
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
      verifySubscription().then(setIsPro);
    }, [])
  );

  const handleToolPress = (path: string) => {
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
                router.push(path as any);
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
      router.push(path as any);
    }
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
        <View style={[styles.headerContent, { paddingTop: insets.top + 20 }]}>
          <Text style={styles.headerTitle}>{t('care.title')}</Text>
        </View>
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={{ paddingBottom: 140 }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionTitle}>{t('care.tools')}</Text>

        <Pressable style={styles.menuItem} onPress={() => handleToolPress('/(app)/(tabs)/care/generateReport')}>
          <View style={[styles.iconBox, { backgroundColor: '#E1F5FE' }]}>
            <Ionicons name="document-text" size={28} color="#03A9F4" />
          </View>
          <View style={styles.menuInfo}>
            <Text style={styles.menuTitle}>{t('care.report_title')}</Text>
            <Text style={styles.menuDesc}>{t('care.report_desc')}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#CCC" />
        </Pressable>

        <Pressable style={styles.menuItem} onPress={() => handleToolPress('/(app)/lostPetPoster')}>
          <View style={[styles.iconBox, { backgroundColor: '#FFEBEE' }]}>
            <Ionicons name="search" size={28} color="#F44336" />
          </View>
          <View style={styles.menuInfo}>
            <Text style={styles.menuTitle}>{t('care.poster_title')}</Text>
            <Text style={styles.menuDesc}>{t('care.poster_desc')}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#CCC" />
        </Pressable>

        {/* Info Card */}
        <View style={styles.infoCard}>
          <LinearGradient
            colors={['rgba(52, 168, 83, 0.05)', 'rgba(52, 168, 83, 0.1)']}
            style={StyleSheet.absoluteFill}
          />
          <Ionicons name="shield-checkmark" size={32} color={tintColor} style={styles.infoIcon} />
          <Text style={styles.infoText}>
            {t('care.info_text')}
          </Text>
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
      paddingHorizontal: 25,
    },
    headerTitle: {
      fontSize: 28,
      fontWeight: 'bold',
      color: 'white',
    },
    container: {
      padding: 25,
      flex: 1,
    },
    sectionTitle: {
      fontSize: 20,
      fontWeight: '700',
      color: '#1A1A1A',
      marginBottom: 20,
    },
    menuItem: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: 'white',
      padding: 18,
      borderRadius: 22,
      marginBottom: 15,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.05,
      shadowRadius: 10,
      elevation: 2,
    },
    iconBox: {
      width: 56,
      height: 56,
      borderRadius: 18,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 18,
    },
    menuInfo: {
      flex: 1,
    },
    menuTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: '#1A1A1A',
      marginBottom: 4,
    },
    menuDesc: {
      fontSize: 14,
      color: '#8E8E93',
      lineHeight: 18,
    },
    infoCard: {
      marginTop: 30,
      padding: 25,
      borderRadius: 20,
      overflow: 'hidden',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: 'rgba(52, 168, 83, 0.1)',
    },
    infoIcon: {
      marginBottom: 12,
    },
    infoText: {
      fontSize: 14,
      color: '#666',
      textAlign: 'center',
      lineHeight: 20,
    },
  });