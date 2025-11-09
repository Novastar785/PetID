import { Text, View } from '@/components/Themed';
import { supabase } from '@/lib/supabase';
import { Link, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet } from 'react-native';

type Pet = {
  id: string;
  nombre: string;
  especie: 'Gato' | 'Perro';
};

export default function MascotasScreen() {
  const [pets, setPets] = useState<Pet[]>([]);

  useFocusEffect(
    useCallback(() => {
      async function fetchPets() {
        const { data, error } = await supabase
          .from('pets')
          .select('id, nombre, especie');

        if (error) {
          Alert.alert('Error', 'No se pudieron cargar las mascotas.');
        } else {
          setPets(data);
        }
      }
      fetchPets();
    }, [])
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={pets}
        keyExtractor={(item) => item.id}

        renderItem={({ item }) => (
          <Link href={`/pets/${item.id}`} asChild>
            <Pressable>
              <View style={styles.petItem}>
                <Text style={styles.petName}>{item.nombre}</Text>
                <Text style={styles.petSpecies}>{item.especie}</Text>
              </View>
            </Pressable>
          </Link>
        )}

        ListEmptyComponent={() => (
          <Text style={styles.emptyText}>You don't have any pets added yet.</Text>
        )}

        ListHeaderComponent={() => (
          // ¡CAMBIO! La ruta 'href' ahora apunta al nuevo archivo
          <Link href="/pets/addPet" style={styles.link} asChild>
            <Pressable>
              <Text style={styles.linkText}>Add Pet</Text>
            </Pressable>
          </Link>
        )}
      />
    </View>
  );
}

// (Los estilos no cambian)
const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, },
  link: { marginBottom: 20, },
  linkText: { color: 'white', fontSize: 16, textAlign: 'center', paddingVertical: 10, backgroundColor: '#007AFF', borderRadius: 5, },
  petItem: { padding: 15, borderWidth: 1, borderColor: '#444', borderRadius: 8, marginBottom: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', },
  petName: { fontSize: 18, fontWeight: 'bold', color: '#fff', },
  petSpecies: { fontSize: 16, color: '#ccc', },
  emptyText: { textAlign: 'center', marginTop: 50, fontSize: 16, color: '#888', },
});