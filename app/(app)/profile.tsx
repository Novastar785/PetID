import { Text, View } from '@/components/Themed';
import { supabase } from '@/lib/supabase';
import { Link, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet } from 'react-native'; // 1. Importamos 'Image'

export default function ProfileScreen() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null); // Estado para guardar el perfil

  // (Esta lógica de 'useFocusEffect' es 100% correcta y no cambia)
  useFocusEffect(
    useCallback(() => {
      async function fetchProfile() {
        setLoading(true);
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          Alert.alert('Error', 'No user session found.');
          return;
        }

        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (error && error.code !== 'PGRST116') {
          Alert.alert('Error', 'Failed to load profile.');
        } else if (data) {
          setProfile(data);
        }
        setLoading(false);
      }
      fetchProfile();
    }, [])
  );

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Loading Profile...</Text>
      </View>
    );
  }

  // --- ¡CAMBIO CLAVE AQUÍ! ---
  // 2. El Avatar (Placeholder) ahora es dinámico
  return (
    <ScrollView style={styles.container}>
      <View style={styles.avatarContainer}>
        <View style={styles.avatar}>
          {/* 3. ¡Añadimos la misma lógica que en 'editProfile'! */}
          {profile?.foto_url ? (
            // Si hay 'foto_url' en la DB, muéstrala
            <Image source={{ uri: profile.foto_url }} style={styles.avatarImage} />
          ) : (
            // Si no, muestra la letra
            <Text style={styles.avatarLetter}>
              {(profile?.name || '?').charAt(0).toUpperCase()}
            </Text>
          )}
        </View>
      </View>

      {/* El resto de la pantalla (título y botones) no cambia */}
      <Text style={styles.title}>
        {profile?.name ? `${profile.name} ${profile.last_name || ''}` : profile?.contact_email || 'New User'}
      </Text>

      <Link href="/(app)/editProfile" style={styles.button} asChild>
        <Pressable>
          <Text style={styles.buttonText}>Edit Profile</Text>
        </Pressable>
      </Link>

      <Pressable style={styles.buttonLogout} onPress={handleLogout}>
        <Text style={styles.buttonText}>Sign Out</Text>
      </Pressable>
    </ScrollView>
  );
}

// 4. ¡Añadimos el estilo 'avatarImage'!
const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    padding: 20,
    backgroundColor: '#1C1C1E',
  },
  avatarContainer: {
    alignItems: 'center',
    marginVertical: 20,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    // (Añadimos 'overflow' para que la imagen no se salga)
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
    color: '#FFF',
    textAlign: 'center',
    marginBottom: 30,
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    width: '100%',
    alignItems: 'center',
    marginBottom: 15,
  },
  buttonLogout: {
    backgroundColor: '#FF3B30',
    padding: 15,
    borderRadius: 8,
    width: '100%',
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
});