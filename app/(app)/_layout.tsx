import Colors from '@/constants/Colors';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { Link, Stack, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, TouchableWithoutFeedback, useColorScheme, View } from 'react-native';

export default function AppLayout() {
  const [isMenuVisible, setMenuVisible] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Leemos el tema
  const colorScheme = useColorScheme() ?? 'light'; 

  // (La lógica de 'useFocusEffect' no cambia)
  useFocusEffect(
    useCallback(() => {
      async function fetchProfile() {
        setLoading(true);
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data, error } = await supabase
            .from('profiles')
            .select('name, foto_url')
            .eq('id', user.id)
            .single();
          
          if (data) {
            setProfile(data);
          }
        }
        setLoading(false);
      }
      fetchProfile();
    }, [])
  );

  const handleLogout = async () => {
    setMenuVisible(false);
    await supabase.auth.signOut();
  };

  return (
    <>
      {/* --- El Menú Modal (No cambia) --- */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={isMenuVisible}
        onRequestClose={() => setMenuVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setMenuVisible(false)}>
          <View style={styles.modalOverlay}>
            <View style={[
              styles.menuContainer, 
              { backgroundColor: Colors[colorScheme].background }
            ]}>
              <Link href="/(app)/profile" asChild>
                <Pressable 
                  style={styles.menuButton} 
                  onPress={() => setMenuVisible(false)}
                >
                  <Ionicons name="person-outline" size={20} color={Colors[colorScheme].text} />
                  <Text style={[styles.menuButtonText, { color: Colors[colorScheme].text }]}>Profile</Text>
                </Pressable>
              </Link>
              <Pressable style={styles.menuButton} onPress={handleLogout}>
                <Ionicons name="log-out-outline" size={20} color="#FF3B30" />
                <Text style={[styles.menuButtonText, { color: '#FF3B30' }]}>
                  Sign Out
                </Text>
              </Pressable>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* --- El "Stack Maestro" (¡Actualizado!) --- */}
      {/* ¡CAMBIO CLAVE! Ponemos los estilos en 'screenOptions'
          para que TODAS las pantallas de este Stack los hereden. */}
      <Stack
        screenOptions={{
          headerStyle: { 
            backgroundColor: Colors[colorScheme].background 
          },
          headerTintColor: Colors[colorScheme].text, // Color del botón "Atrás" y título
        }}
      >
        <Stack.Screen 
          name="(tabs)" 
          options={{
            headerShown: true,
            headerTitle: '',
            
            // (Ya no necesitamos 'headerStyle' o 'headerTintColor' aquí)
            
            headerRight: () => (
              <Pressable onPress={() => setMenuVisible(true)} style={{ marginRight: 15 }}>
                <View style={styles.avatar}>
                  {loading ? (
                    <Ionicons name="person-circle-outline" size={30} color={Colors[colorScheme].tint} />
                  ) : profile?.foto_url ? (
                    <Image source={{ uri: profile.foto_url }} style={styles.avatarImage} />
                  ) : (
                    <Text style={styles.avatarLetter}>
                      {(profile?.name || '?').charAt(0).toUpperCase()}
                    </Text>
                  )}
                </View>
              </Pressable>
            ),
          }} 
        />
        
        <Stack.Screen 
          name="profile" 
          options={{ 
            title: 'My Profile',
            // (Esta pantalla ahora heredará el fondo oscuro)
          }} 
        />
        <Stack.Screen 
          name="editProfile" 
          options={{ 
            title: 'Edit Profile',
            // (Esta pantalla ahora heredará el fondo oscuro)
          }} 
        />
      </Stack>
    </>
  );
}

// (Los estilos no cambian)
const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
  },
  menuContainer: {
    borderRadius: 12,
    padding: 10,
    marginRight: 10,
    marginTop: 60,
    width: 200,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 10,
  },
  menuButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
  },
  menuButtonText: {
    fontSize: 16,
    marginLeft: 10,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#007AFF',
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
    fontSize: 16,
    fontWeight: 'bold',
  },
});