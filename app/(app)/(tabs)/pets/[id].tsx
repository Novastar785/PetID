import { Text, View } from '@/components/Themed';
import { supabase } from '@/lib/supabase';
import { Alert, Image, Pressable, ScrollView, StyleSheet } from 'react-native';
// ¡CAMBIO! Importamos 'router' (aunque ya lo tenías)
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useState } from 'react';

export default function PetProfileScreen() {
  const { id } = useLocalSearchParams(); 
  const [loading, setLoading] = useState(true);
  const [pet, setPet] = useState<any>(null); 

  // (Esta lógica de 'useFocusEffect' es 100% correcta)
  useFocusEffect(
    useCallback(() => {
      async function fetchPetProfile() {
        setLoading(true);
        if (!id) {
          Alert.alert('Error', 'Pet ID not found.');
          setLoading(false);
          return;
        }
        // (Convertimos 'id' a string por si acaso)
        const { data, error } = await supabase
          .from('pets')
          .select('*')
          .eq('id', id as string)
          .single();

        if (error) {
          Alert.alert('Error', 'Failed to load pet profile: ' + error.message);
        } else if (data) {
          setPet(data);
        }
        setLoading(false);
      }
      fetchPetProfile();
    }, [id])
  );

  const handleDeletePet = async () => {
    // (Esta lógica de 'handleDeletePet' es 100% correcta)
    Alert.alert(
      "Delete Pet",
      "Are you sure you want to delete this pet? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            if (!id) return;
            const { error } = await supabase
              .from('pets')
              .delete()
              .eq('id', id as string);

            if (error) {
              Alert.alert('Error', 'Failed to delete pet: ' + error.message);
            } else {
              Alert.alert('Success!', 'Pet deleted successfully.');
              router.replace('/(app)/(tabs)/pets'); 
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Loading Pet Profile...</Text>
      </View>
    );
  }

  if (!pet) {
    // (Esta pantalla de 'Pet not found' es 100% correcta)
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Pet not found.</Text>
        <Pressable style={styles.button} onPress={() => router.back()}>
          <Text style={styles.buttonText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* (El avatar y el título son correctos) */}
      <View style={styles.avatarContainer}>
        <View style={styles.avatar}>
          {pet.foto_url ? (
            <Image source={{ uri: pet.foto_url }} style={styles.avatarImage} />
          ) : (
            <Ionicons name="paw" size={80} color="#007AFF" />
          )}
        </View>
      </View>
      <Text style={styles.title}>{pet.nombre}</Text>

      {/* (Los detalles son correctos) */}
      <View style={styles.detailsContainer}>
        {pet.especie && <Text style={styles.detailText}>Species: {pet.especie}</Text>}
        {pet.genero && <Text style={styles.detailText}>Gender: {pet.genero}</Text>}
        {pet.fecha_nacimiento && <Text style={styles.detailText}>Born: {pet.fecha_nacimiento}</Text>}
        {pet.numero_chip && <Text style={styles.detailText}>Chip: {pet.numero_chip}</Text>}
        {pet.notas && <Text style={styles.detailText}>Notes: {pet.notas}</Text>}
      </View>

      {/* --- ¡CAMBIO CLAVE AQUÍ! --- */}
      {/* Arreglamos la ruta (quitamos 'Pet' de 'editPet') */}
      <Pressable 
        style={styles.button} 
        onPress={() => router.push(`/(app)/(tabs)/pets/edit/${pet.id}`)}
      >
        <Text style={styles.buttonText}>Edit Pet</Text>
      </Pressable>
      {/* --- FIN DEL CAMBIO --- */}

      <Pressable style={styles.deleteButton} onPress={handleDeletePet}>
        <Text style={styles.buttonText}>Delete Pet</Text>
      </Pressable>
    </ScrollView>
  );
}

// (Los estilos no cambian)
const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#1C1C1E', },
  avatarContainer: { alignItems: 'center', marginVertical: 20, },
  avatar: { width: 150, height: 150, borderRadius: 75, backgroundColor: '#333', justifyContent: 'center', alignItems: 'center', overflow: 'hidden', borderWidth: 3, borderColor: '#007AFF', },
  avatarImage: { width: '100%', height: '100%', },
  title: { fontSize: 28, fontWeight: 'bold', marginBottom: 20, textAlign: 'center', color: '#FFF', },
  detailsContainer: { backgroundColor: '#2C2C2E', borderRadius: 10, padding: 15, marginBottom: 30, },
  detailText: { fontSize: 18, color: '#E0E0E0', marginBottom: 8, },
  button: { backgroundColor: '#007AFF', padding: 15, borderRadius: 8, width: '100%', alignItems: 'center', marginBottom: 15, },
  buttonText: { color: 'white', fontSize: 18, fontWeight: 'bold', },
  deleteButton: { backgroundColor: '#FF3B30', padding: 15, borderRadius: 8, width: '100%', alignItems: 'center', marginBottom: 50, },
});