import ModernAlert from '@/components/ModernAlert';
import { Text, View } from '@/components/Themed';
import Colors from '@/constants/Colors';
import { database } from '@/lib/database';
import { presentPaywall, verifySubscription } from '@/lib/revenuecat';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  View as RNView,
  ScrollView,
  StyleSheet,
  TextInput, // Alias native View
  useColorScheme
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function AddPetChoiceScreen() {
  const { t } = useTranslation();
  const [shareCode, setShareCode] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [isScannerVisible, setIsScannerVisible] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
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
    type: 'success',
  });
  const [petCount, setPetCount] = useState(0);
  const [isPro, setIsPro] = useState(false);

  useEffect(() => {
    async function checkStatus() {
      const pets = await database.getPets();
      setPetCount(pets.length);
      const pro = await verifySubscription();
      setIsPro(pro);
    }
    checkStatus();
  }, []);

  const checkLimitAndNavigate = async (action: () => void) => {
    if (petCount >= 1 && !isPro) {
      setAlertConfig({
        visible: true,
        title: t('paywall.title'),
        message: t('paywall.unlock_pro'),
        type: 'info',
        onClose: async () => {
          setAlertConfig(prev => ({ ...prev, visible: false }));
          const success = await presentPaywall();
          if (success) setIsPro(true);
        },
        secondaryButtonText: t('common.maybe_later'),
        onSecondaryPress: () => setAlertConfig(prev => ({ ...prev, visible: false })),
      });
      return;
    }
    action();
  };
  const colorScheme = useColorScheme() ?? 'light';
  const styles = getStyles(colorScheme);
  const tintColor = Colors[colorScheme].tint;
  const cardColor = Colors[colorScheme].card;
  const textColor = Colors[colorScheme].text;
  const placeholderColor = Colors[colorScheme].icon;

  async function handleImportPet(codeToUse?: string) {
    const finalCode = (codeToUse || shareCode).trim();
    if (!finalCode || finalCode.length < 6) {
      setAlertConfig({
        visible: true,
        title: t('pets.invalid_code'),
        message: t('pets.invalid_code_msg'),
        type: 'error',
      });
      return;
    }

    if (petCount >= 1 && !isPro) {
      setAlertConfig({
        visible: true,
        title: t('paywall.title'),
        message: t('paywall.unlock_pro'),
        type: 'info',
        onClose: async () => {
          setAlertConfig(prev => ({ ...prev, visible: false }));
          const success = await presentPaywall();
          if (success) setIsPro(true);
        },
        secondaryButtonText: t('common.maybe_later'),
        onSecondaryPress: () => setAlertConfig(prev => ({ ...prev, visible: false })),
      });
      return;
    }

    setIsImporting(true);
    try {
      const pet = await database.joinPetByCode(finalCode);
      if (pet) {
        setAlertConfig({
          visible: true,
          title: t('common.success'),
          message: t('pets.join_msg', { name: pet.nombre }),
          type: 'success',
          onClose: () => router.replace('/(app)/(tabs)/pets'),
        });
      } else {
        setAlertConfig({
          visible: true,
          title: t('pets.not_found'),
          message: t('pets.not_found_msg'),
          type: 'error',
        });
      }
    } catch (e: any) {
      setAlertConfig({
        visible: true,
        title: t('common.error'),
        message: e.message,
        type: 'error',
      });
    } finally {
      setIsImporting(false);
      setIsScannerVisible(false);
    }
  }

  const handleBarCodeScanned = ({ data }: { data: string }) => {
    if (isScannerVisible && !isImporting) {
      handleImportPet(data);
    }
  };

  const startScanning = async () => {
    if (petCount >= 1 && !isPro) {
      setAlertConfig({
        visible: true,
        title: t('paywall.title'),
        message: t('paywall.unlock_pro'),
        type: 'info',
        onClose: async () => {
          setAlertConfig(prev => ({ ...prev, visible: false }));
          const success = await presentPaywall();
          if (success) setIsPro(true);
        },
        secondaryButtonText: t('common.maybe_later'),
        onSecondaryPress: () => setAlertConfig(prev => ({ ...prev, visible: false })),
      });
      return;
    }
    try {
      let currentPermission = permission;

      // If permission is not yet granted, request it
      if (!currentPermission || currentPermission.status === 'undetermined' || !currentPermission.granted) {
        currentPermission = await requestPermission();
      }

      if (currentPermission?.granted) {
        setIsScannerVisible(true);
      } else {
        setAlertConfig({
          visible: true,
          title: t('common.error'),
          message: t('pets.camera_permission_denied'),
          type: 'error',
        });
      }
    } catch (error) {
      console.error('Error starting scanner:', error);
      setAlertConfig({
        visible: true,
        title: t('common.error'),
        message: t('common.error_load'),
        type: 'error',
      });
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.header}>
            <Pressable onPress={() => router.back()} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color={Colors[colorScheme].text} />
            </Pressable>
            <Text style={styles.title}>{t('pets.add_title')}</Text>
            <View style={{ width: 24 }} />
          </View>

          <Text style={styles.subtitle}>{t('pets.add_subtitle')}</Text>

          {/* Option 1: Create New */}
          <Pressable
            style={styles.choiceCard}
            onPress={() => checkLimitAndNavigate(() => router.push('/(app)/(tabs)/pets/create' as any))}
          >
            <View style={[styles.iconCircle, { backgroundColor: tintColor }]}>
              <Ionicons name="add" size={32} color="white" />
            </View>
            <View style={styles.choiceDetails}>
              <Text style={styles.choiceTitle}>{t('pets.create_new')}</Text>
              <Text style={styles.choiceSubtitle}>{t('pets.create_desc')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color={Colors[colorScheme].icon} />
          </Pressable>

          {/* Option 2: Scan QR Code */}
          <Pressable
            style={[styles.choiceCard, { marginTop: 16 }]}
            onPress={startScanning}
          >
            <View style={[styles.iconCircle, { backgroundColor: '#5856D6' }]}>
              <Ionicons name="qr-code-outline" size={28} color="white" />
            </View>
            <View style={styles.choiceDetails}>
              <Text style={styles.choiceTitle}>{t('pets.scan_qr')}</Text>
              <Text style={styles.choiceSubtitle}>{t('pets.scan_qr_desc')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color={Colors[colorScheme].icon} />
          </Pressable>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>{t('common.or')}</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Option 2: Import from Code */}
          <View style={styles.importCard}>
            <View style={styles.importHeader}>
              <View style={[styles.iconCircle, { backgroundColor: '#FF9500' }]}>
                <Ionicons name="download-outline" size={28} color="white" />
              </View>
              <View style={styles.choiceDetails}>
                <Text style={styles.choiceTitle}>{t('pets.import_code')}</Text>
                <Text style={styles.choiceSubtitle}>{t('pets.import_desc')}</Text>
              </View>
            </View>

            <View style={styles.inputWrapper}>
              <TextInput
                style={styles.input}
                placeholder={t('pets.enter_code')}
                placeholderTextColor={placeholderColor}
                value={shareCode}
                onChangeText={(text) => setShareCode(text.toUpperCase())}
                autoCapitalize="characters"
                maxLength={6}
              />
              <Pressable
                style={[styles.importButton, { backgroundColor: tintColor }]}
                onPress={() => handleImportPet()}
                disabled={isImporting}
              >
                {isImporting ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <Text style={styles.importButtonText}>{t('pets.join')}</Text>
                )}
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={isScannerVisible}
        animationType="slide"
        onRequestClose={() => setIsScannerVisible(false)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: 'black' }}>
          <View style={styles.scannerHeader}>
            <Pressable onPress={() => setIsScannerVisible(false)} style={styles.closeButton}>
              <Ionicons name="close" size={30} color="white" />
            </Pressable>
            <Text style={styles.scannerTitle}>{t('pets.scan_qr')}</Text>
            <View style={{ width: 30 }} />
          </View>

          <CameraView
            style={StyleSheet.absoluteFillObject}
            onBarcodeScanned={handleBarCodeScanned}
            barcodeScannerSettings={{
              barcodeTypes: ['qr'],
            }}
          />

          <RNView style={styles.scannerOverlay}>
            <RNView style={styles.unfocusedContainer}></RNView>
            <RNView style={styles.middleContainer}>
              <RNView style={styles.unfocusedContainer}></RNView>
              <RNView style={styles.focusedContainer}></RNView>
              <RNView style={styles.unfocusedContainer}></RNView>
            </RNView>
            <RNView style={styles.unfocusedContainer}>
              <Text style={styles.scanInstructions}>
                {t('pets.scan_instructions')}
              </Text>
            </RNView>
          </RNView>

          {isImporting && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="large" color="white" />
            </View>
          )}
        </SafeAreaView>
      </Modal>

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
      padding: 24,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 10,
    },
    backButton: {
      padding: 4,
    },
    title: {
      fontSize: 28,
      fontWeight: 'bold',
      color: Colors[theme].text,
    },
    subtitle: {
      fontSize: 16,
      color: Colors[theme].icon,
      textAlign: 'center',
      marginBottom: 40,
      marginTop: 5,
    },
    choiceCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: Colors[theme].card,
      padding: 20,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: Colors[theme].border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      // elevation: 2, // Removed to fix rendering artifact
    },
    importCard: {
      backgroundColor: Colors[theme].card,
      padding: 20,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: Colors[theme].border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      // elevation: 2, // Removed to fix rendering artifact
    },
    importHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 20,
      backgroundColor: 'transparent', // Fix white rectangle artifact
    },
    iconCircle: {
      width: 56,
      height: 56,
      borderRadius: 28,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 15,
    },
    choiceDetails: {
      flex: 1,
      backgroundColor: 'transparent', // Fix white rectangle artifact
    },
    choiceTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: Colors[theme].text,
      marginBottom: 4,
    },
    choiceSubtitle: {
      fontSize: 14,
      color: Colors[theme].icon,
    },
    divider: {
      flexDirection: 'row',
      alignItems: 'center',
      marginVertical: 40,
    },
    dividerLine: {
      flex: 1,
      height: 1,
      backgroundColor: Colors[theme].border,
    },
    dividerText: {
      marginHorizontal: 15,
      fontSize: 14,
      fontWeight: 'bold',
      color: Colors[theme].icon,
    },
    inputWrapper: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    input: {
      flex: 1,
      backgroundColor: theme === 'light' ? '#F2F2F7' : '#1C1C1E',
      height: 50,
      borderRadius: 10,
      paddingHorizontal: 15,
      fontSize: 16,
      color: Colors[theme].text,
      marginRight: 10,
      borderWidth: 1,
      borderColor: Colors[theme].border,
    },
    importButton: {
      height: 50,
      paddingHorizontal: 25,
      borderRadius: 10,
      justifyContent: 'center',
      alignItems: 'center',
    },
    importButtonText: {
      color: 'white',
      fontSize: 16,
      fontWeight: 'bold',
    },
    scannerHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingVertical: 15,
      zIndex: 10,
      backgroundColor: 'rgba(0,0,0,0.5)',
    },
    scannerTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: 'white',
    },
    closeButton: {
      padding: 5,
    },
    scannerOverlay: {
      flex: 1,
      backgroundColor: 'transparent',
    },
    unfocusedContainer: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.6)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    middleContainer: {
      flexDirection: 'row',
      height: 280,
    },
    focusedContainer: {
      width: 280,
      borderWidth: 2,
      borderColor: 'white',
      borderRadius: 20,
      backgroundColor: 'transparent',
    },
    scanInstructions: {
      color: 'white',
      fontSize: 16,
      textAlign: 'center',
      paddingHorizontal: 40,
    },
    loadingOverlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0,0,0,0.7)',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 20,
    },
  });