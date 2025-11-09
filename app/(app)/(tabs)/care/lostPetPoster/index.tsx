import { Text, View } from '@/components/Themed';
import { supabase } from '@/lib/supabase';
import { Link, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet } from 'react-native';

type Pet = {
  id: string;
  nombre: string;
};

export default function SelectPetScreen() {
  const [pets, setPets] = useState<Pet[]>([]);

  useFocusEffect(
    useCallback(() => {
      async function fetchPets() {
        const { data, error } = await supabase.from('pets').select('id, nombre');
        if (error) {
          Alert.alert('Error', 'Could not load pets.');
        } else {
          setPets(data);
        }
      }
      fetchPets();
    }, [])
  );

  return (
    <View style={styles.container}>
      <Text style={styles.infoText}>Select the pet you want to generate a poster for:</Text>
      <FlatList
        data={pets}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          // ¡Aquí está tu enrutado dinámico!
          // Apunta a la nueva pantalla [id].tsx
          <Link href={`/care/lostPetPoster/${item.id}`} asChild>
            <Pressable>
              <View style={styles.petItem}>
                <Text style={styles.petName}>{item.nombre}</Text>
                <Text style={styles.arrow}>→</Text>
              </View>
            </Pressable>
          </Link>
        )}
        ListEmptyComponent={() => (
          <Text style={styles.emptyText}>No pets found.</Text>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#1C1C1E' },
  infoText: { fontSize: 16, color: '#ccc', textAlign: 'center', marginBottom: 20 },
  petItem: {
    padding: 20,
    backgroundColor: '#2C2C2E',
    borderRadius: 8,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  petName: { fontSize: 18, fontWeight: 'bold', color: '#fff' },
  arrow: { fontSize: 18, color: '#007AFF' },
  emptyText: { textAlign: 'center', marginTop: 50, fontSize: 16, color: '#888' },
});