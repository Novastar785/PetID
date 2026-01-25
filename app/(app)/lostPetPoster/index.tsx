import Colors from '@/constants/Colors';
import { database } from '@/lib/database';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Pet = {
  id: string;
  nombre: string;
};

export default function SelectPetScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [pets, setPets] = useState<Pet[]>([]);
  const colorScheme = 'light';
  const styles = getStyles(colorScheme);
  const tintColor = Colors.light.tint;

  useFocusEffect(
    useCallback(() => {
      async function fetchPets() {
        try {
          const data = await database.getPets();
          setPets(data);
        } catch (error) {
          Alert.alert(t('common.error'), t('common.error_load'));
        }
      }
      fetchPets();
    }, [])
  );

  return (
    <View style={styles.mainContainer}>
      <View style={[styles.header, { height: 100 + insets.top }]}>
        <LinearGradient
          colors={[tintColor, '#2E8B57']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.headerBg}
        />
        <View style={[styles.headerContent, { paddingTop: insets.top + 10 }]}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={28} color="white" />
          </Pressable>
          <Text style={styles.headerTitle}>{t('care.select_pet_title')}</Text>
          <View style={{ width: 28 }} />
        </View>
      </View>

      <View style={styles.container}>
        <View style={{ width: '100%', maxWidth: 600 }}>
          <Text style={styles.infoText}>
            {t('care.poster_select_pet')}
          </Text>
          <FlatList
            data={pets}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <Pressable
                style={styles.petItem}
                onPress={() => router.push(`/(app)/lostPetPoster/${item.id}` as any)}
              >
                <View style={styles.petIconCircle}>
                  <Ionicons name="paw" size={24} color={tintColor} />
                </View>
                <Text style={styles.petName}>{item.nombre}</Text>
                <Ionicons name="chevron-forward" size={20} color="#CCC" />
              </Pressable>
            )}
            ListEmptyComponent={() => (
              <View style={styles.emptyContainer}>
                <Ionicons name="paw-outline" size={60} color="#E0E0E0" />
                <Text style={styles.emptyText}>{t('care.no_pets_found')}</Text>
              </View>
            )}
            contentContainerStyle={{ paddingBottom: 100 }}
          />
        </View>
      </View>
    </View>
  );
}

// Estilos idénticos a generateReport/index.tsx
const getStyles = (theme: 'light' | 'dark') =>
  StyleSheet.create({
    mainContainer: {
      flex: 1,
      backgroundColor: '#F8F9FA',
    },
    header: {
      justifyContent: 'center',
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
      paddingHorizontal: 20,
    },
    headerTitle: {
      fontSize: 22,
      fontWeight: 'bold',
      color: 'white',
    },
    backButton: {
      padding: 5,
    },
    container: {
      flex: 1,
      padding: 25,
      alignItems: 'center',
    },
    infoText: {
      fontSize: 16,
      color: '#666',
      textAlign: 'center',
      marginBottom: 30,
      lineHeight: 24,
    },
    petItem: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: 'white',
      padding: 16,
      borderRadius: 20,
      marginBottom: 15,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.05,
      shadowRadius: 10,
      elevation: 2,
    },
    petIconCircle: {
      width: 50,
      height: 50,
      borderRadius: 15,
      backgroundColor: '#F0FDF4',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 15,
    },
    petName: {
      flex: 1,
      fontSize: 18,
      fontWeight: '700',
      color: '#1A1A1A',
    },
    emptyContainer: {
      alignItems: 'center',
      marginTop: 100,
    },
    emptyText: {
      marginTop: 15,
      fontSize: 16,
      color: '#CCC',
      fontWeight: '600',
    },
  });