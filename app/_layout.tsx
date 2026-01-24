import ModernAlert from '@/components/ModernAlert';
import {
  handleNotificationResponse,
  requestNotificationPermissions,
  setupNotificationCategories,
  setupNotificationHandler
} from '@/lib/notifications';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { router, Slot } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import LottieView from 'lottie-react-native';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, View } from 'react-native';
import "../src/i18n/index";

import Colors from '@/constants/Colors';
import { database } from '@/lib/database';
import { initRevenueCat } from '@/lib/revenuecat';
import { supabase } from '@/lib/supabase';

const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

import { LogBox } from 'react-native';
// Ignore Expo Go notification warnings as they are expected when testing local notifications in Go
if (isExpoGo) {
  LogBox.ignoreLogs([
    'expo-notifications',
    'functionality is not fully supported in Expo Go',
    'Android Push notifications'
  ]);
}

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { t } = useTranslation();
  const [isReady, setIsReady] = useState(false);
  const [showPermissionModal, setShowPermissionModal] = useState(false);

  useEffect(() => {
    async function initApp() {
      // --- ¡NUEVO CAMBIO! ---
      // 1. Hacemos que la app sea "edge-to-edge"
      if (Platform.OS === 'android') {
        SystemUI.setBackgroundColorAsync(Colors.light.background);
      }

      const minLoadTime = new Promise(resolve => setTimeout(resolve, 2500));

      const initTasks = async () => {
        // 1. Safe Notification setup
        try {
          await setupNotificationHandler();
          const Notifications = require('expo-notifications');
          const { status } = await Notifications.getPermissionsAsync();
          if (status !== 'granted') {
            setShowPermissionModal(true);
          }
          await setupNotificationCategories();
          if (Platform.OS === 'android') {
            const Notifications = require('expo-notifications');
            await Notifications.setNotificationChannelAsync('reminders', {
              name: 'Reminders',
              importance: Notifications.AndroidImportance.HIGH,
              sound: 'default',
              vibrationPattern: [0, 250, 250, 250],
              lightColor: '#FF231F7C',
            });
          }
        } catch (e) {
          console.warn("Notification setup failed:", e);
        }

        // Initialize RevenueCat
        try {
          await initRevenueCat();
        } catch (e) {
          console.error("RevenueCat Init error:", e);
        }

        // --- CHECK PROFILE ---
        // Safety timeout for database check
        const profilePromise = database.getProfile();
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Profile check timeout')), 5000)
        );

        try {
          return await Promise.race([profilePromise, timeoutPromise]);
        } catch (e) {
          console.warn("Profile check timed out or failed", e);
          return null; // Default to no profile (welcome screen)
        }
      };

      try {
        const [_, profile] = await Promise.all([minLoadTime, initTasks()]);

        if (profile) {
          router.replace('/(app)/(tabs)/home' as any);
        } else {
          router.replace('/welcome' as any);
        }
      } catch (error) {
        console.error("Initialization error:", error);
        // Fallback
        router.replace('/welcome' as any);
      } finally {
        setIsReady(true);
      }
    }
    initApp();

    // ... listener setup (omitted for brevity in replacement, but needs to be kept if I replace the whole body) ...
    // Note: The below replacement replaces the whole function body, so I must include the listener setup.

    // --- CAMBIO: Añadir listener para respuestas de notificaciones ---
    let responseListener: { remove: () => void } | undefined;

    const setupListener = async () => {
      if (isExpoGo && Platform.OS === 'android') return;
      try {
        const Notifications = require('expo-notifications');
        responseListener =
          Notifications.addNotificationResponseReceivedListener((response: any) => {
            const { notification, actionIdentifier } = response;
            const { reminderId } = notification.request.content.data;

            if (typeof reminderId === 'string') {
              handleNotificationResponse(reminderId, actionIdentifier);
            }
          });
      } catch (e) {
        console.warn("Could not setup notification listener:", e);
      }
    };

    setupListener();

    const channel = supabase
      .channel('db_sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'petid', table: 'reminders' },
        async (payload) => {
          // ... sync logic ...
          console.log('Realtime change received:', payload);
          const reminder = payload.new as any;
          if (reminder && reminder.local_id) {
            const localReminders = await database.getReminders();
            const exists = localReminders.find(r => r.supabase_id === reminder.id);
            if (exists) {
              await database.saveReminder({
                ...exists,
                status: reminder.status,
                start_datetime: reminder.start_datetime,
              } as any, true);
            }
          }
        }
      )
      .subscribe();

    return () => {
      responseListener?.remove();
      supabase.removeChannel(channel);
    };
  }, []);

  const onLayoutRootView = React.useCallback(async () => {
    if (!isReady) {
      // While not ready, ensure splash is hidden so we see the loader
      // Actually, we want to hide splash as soon as THIS view mounts
      await SplashScreen.hideAsync();
    }
  }, [isReady]);

  return (
    <>
      <Slot />

      {!isReady && (
        <View style={styles.loaderContainer} onLayout={onLayoutRootView}>
          <LottieView
            source={require('../assets/lottie/Pet Loading.json')}
            autoPlay
            loop
            style={styles.lottie}
          />
        </View>
      )}

      <ModernAlert
        visible={showPermissionModal}
        title={t('notifications.permission_title')}
        message={t('notifications.permission_msg')}
        type="info"
        onClose={async () => {
          setShowPermissionModal(false);
          await requestNotificationPermissions();
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  loaderContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
  },
  lottie: {
    width: 250,
    height: 250,
  },
});