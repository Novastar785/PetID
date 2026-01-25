import Colors from '@/constants/Colors';
import { Stack } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  useColorScheme
} from 'react-native';

export default function AppLayout() {
  const { t } = useTranslation();
  // app.json fuerza "light", así que colorScheme será "light"
  const colorScheme = useColorScheme() ?? 'light';
  const tintColor = Colors[colorScheme].tint;





  return (
    <>
      {/* --- El Menú Modal --- */}


      {/* --- El "Stack Maestro" --- */}
      <Stack
        screenOptions={{
          // Fondo de cabecera verde
          headerStyle: {
            backgroundColor: tintColor,
          },
          // Título y botón "atrás" en blanco
          headerTintColor: '#FFFFFF',
        }}>
        <Stack.Screen
          name="(tabs)"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="editProfile"
          options={{
            title: t('profile.edit.title'),
            headerBackTitle: '',
          }}
        />
        <Stack.Screen
          name="privacy"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="terms"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="paywall"
          options={{
            presentation: 'transparentModal',
            headerShown: false,
          }}
        />
      </Stack>
    </>
  );
}

