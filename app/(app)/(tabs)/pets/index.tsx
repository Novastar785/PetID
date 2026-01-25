import Colors from '@/constants/Colors';
import { database, Pet } from '@/lib/database';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  Dimensions,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

export default function MascotasScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [pets, setPets] = useState<Pet[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const colorScheme = 'light';
  const styles = getStyles(colorScheme);
  const tintColor = Colors.light.tint;

  const fetchPets = async (sync = false) => {
    if (sync) setRefreshing(true);
    try {
      const data = await database.getPets(sync);
      setPets(data);
    } catch (error) {
      Alert.alert(t('common.error'), t('common.error_load'));
    } finally {
      setRefreshing(false);
    }
  };

  const getSpeciesLabel = (especie: string) => {
    if (especie === 'Cat') return t('pets.create.cat');
    if (especie === 'Dog') return t('pets.create.dog');
    return especie;
  };

  useFocusEffect(
    useCallback(() => {
      fetchPets();
    }, [])
  );

  const renderPetCard = ({ item }: { item: Pet }) => (
    <Link href={`/(app)/(tabs)/pets/${item.id}`} asChild>
      <Pressable style={styles.petCard}>
        <View style={styles.petAvatarWrapper}>
          <LinearGradient
            colors={['#F0FDF4', '#DCFCE7']}
            style={styles.avatarBg}
          />
          {item.foto_url ? (
            <Image source={{ uri: item.foto_url }} style={styles.petImage} />
          ) : (
            <Ionicons
              name="paw"
              size={32}
              color={tintColor}
            />
          )}
        </View>
        <View style={styles.petInfo}>
          <Text style={styles.petName}>{item.nombre}</Text>
          <View style={styles.speciesTag}>
            <Text style={styles.petSpecies}>{getSpeciesLabel(item.especie)}</Text>
          </View>
        </View>
        <Ionicons
          name="chevron-forward"
          size={20}
          color="#CCC"
        />
      </Pressable>
    </Link>
  );

  return (
    <View style={styles.mainContainer}>
      {/* Premium Header */}
      <View style={[styles.header, { height: 120 + insets.top }]}>
        <LinearGradient
          colors={[tintColor, '#2E8B57']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.headerBg}
        />
        <View style={[styles.headerContent, { paddingTop: insets.top + 20 }]}>
          <Text style={styles.headerTitle}>{t('pets.title')}</Text>
          <Link href="/(app)/(tabs)/pets/addPet" asChild>
            <Pressable style={styles.headerAddButton}>
              <BlurView intensity={30} tint="light" style={styles.addIconBlur}>
                <Ionicons name="add" size={28} color="white" />
              </BlurView>
            </Pressable>
          </Link>
        </View>
      </View>

      <FlatList
        data={pets}
        keyExtractor={(item) => item.id}
        renderItem={renderPetCard}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchPets(true)}
            tintColor={tintColor}
          />
        }
        ListEmptyComponent={() => (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="paw-outline" size={80} color="#E0E0E0" />
            </View>
            <Text style={styles.emptyTitle}>{t('pets.empty_title')}</Text>
            <Text style={styles.emptyText}>
              {t('pets.empty_desc')}
            </Text>
          </View>
        )}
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
    listContent: {
      padding: 20,
      paddingBottom: 120,
      alignItems: 'center',
      width: '100%',
    },
    petCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: 'white',
      padding: 15,
      borderRadius: 20,
      marginBottom: 15,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.05,
      shadowRadius: 10,
      elevation: 2,
      width: '100%',
      maxWidth: 600,
    },
    petAvatarWrapper: {
      width: 70,
      height: 70,
      borderRadius: 20,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 18,
      overflow: 'hidden',
    },
    avatarBg: {
      ...StyleSheet.absoluteFillObject,
    },
    petImage: {
      width: '100%',
      height: '100%',
    },
    petInfo: {
      flex: 1,
    },
    petName: {
      fontSize: 20,
      fontWeight: '700',
      color: '#1A1A1A',
    },
    speciesTag: {
      backgroundColor: '#F0F0F0',
      alignSelf: 'flex-start',
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 8,
      marginTop: 6,
    },
    petSpecies: {
      fontSize: 13,
      fontWeight: '600',
      color: '#666',
    },
    emptyContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingTop: 80,
    },
    emptyIconCircle: {
      width: 140,
      height: 140,
      borderRadius: 70,
      backgroundColor: 'white',
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.03,
      shadowRadius: 10,
      elevation: 1,
      marginBottom: 30,
    },
    emptyTitle: {
      fontSize: 22,
      fontWeight: 'bold',
      color: '#333',
      marginBottom: 12,
    },
    emptyText: {
      fontSize: 16,
      color: '#999',
      textAlign: 'center',
      lineHeight: 24,
      paddingHorizontal: 40,
    },
  });