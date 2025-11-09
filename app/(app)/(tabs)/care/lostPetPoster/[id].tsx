import { Text, View } from '@/components/Themed';
import { supabase } from '@/lib/supabase';
import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet } from 'react-native';

// 1. ¡Importamos las librerías que SÍ estamos usando!
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

// 2. Definimos el "tipo" de datos que necesitamos
type Pet = {
  id: string;
  nombre: string;
  especie: 'Gato' | 'Perro';
  numero_chip: string | null;
  foto_url: string | null; // (¡Lo usaremos en Fase 3!)
};

export default function PetPosterScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [pet, setPet] = useState<Pet | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>('');

  // 3. (La lógica de 'useEffect' para cargar datos no cambia)
  useEffect(() => {
    if (!id) return;
    async function fetchUser() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) setUserEmail(user.email);
    }
    async function fetchPet() {
      const { data, error } = await supabase
        .from('pets')
        .select('id, nombre, especie, numero_chip, foto_url')
        .eq('id', id)
        .single();
      if (error) {
        Alert.alert('Error', 'Could not load pet data.');
      } else {
        setPet(data);
      }
    }
    fetchUser();
    fetchPet();
  }, [id]);

  // 4. ¡LA FUNCIÓN CLAVE! (Idéntica a la de Reporte)
  const generateAndSharePdf = async () => {
    if (!pet) return;

    // 5. Creamos el contenido del PDF usando HTML
    // ¡Este HTML está estilizado como un PÓSTER!
    const htmlContent = `
      <html>
        <head>
          <style>
            body { 
              font-family: sans-serif; 
              text-align: center; 
              padding: 40px;
            }
            .poster { 
              border: 10px solid #FF3B30; /* Borde rojo de alerta */
              padding: 20px; 
              height: 90%;
            }
            h1 { 
              font-size: 72px; 
              color: #FF3B30; 
              margin: 20px 0; 
            }
            /* (Marcador de posición de la foto - Fase 3) */
            .photo {
              width: 80%;
              height: 300px;
              border: 2px dashed #AAA;
              background-color: #EEE;
              margin: 20px auto;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 24px;
              color: #AAA;
            }
            h2 {
              font-size: 96px;
              color: #000;
              margin: 40px 0;
            }
            .info { font-size: 24px; margin: 10px; }
            .contact { margin-top: 50px; }
            .label { font-size: 32px; font-weight: bold; }
            .email { font-size: 28px; }
          </style>
        </head>
        <body>
          <div class="poster">
            <h1>LOST PET</h1>
            
            <div class="photo">
              (Pet Photo Here)
            </div>
            
            <h2>${pet.nombre.toUpperCase()}</h2>
            
            <p class="info"><b>SPECIES:</b> ${pet.especie}</p>
            <p class="info"><b>CHIP:</b> ${pet.numero_chip || 'N/A'}</p>
            
            <div class="contact">
              <p class="label">IF FOUND, PLEASE CONTACT:</p>
              <p class="email">${userEmail || 'Contact info unavailable'}</p>
            </div>
          </div>
        </body>
      </html>
    `;

    try {
      // 6. Usamos 'expo-print' para convertir el HTML en un PDF
      const { uri } = await Print.printToFileAsync({ html: htmlContent });
      
      // 7. Usamos 'expo-sharing' para abrir el menú "Compartir"
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert('Error', 'Sharing is not available on this device.');
        return;
      }

      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Share Lost Pet Poster',
      });

    } catch (error) {
      Alert.alert('Error', 'Failed to generate PDF poster.');
      console.error(error);
    }
  };

  if (!pet) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Loading poster data...</Text>
      </View>
    );
  }

  // 9. La Pantalla Principal
  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: `Poster for ${pet.nombre}` }} />
      
      <Text style={styles.title}>Generate Poster for {pet.nombre}</Text>
      <Text style={styles.subtitle}>
        This will generate a print-ready PDF poster (A4/Letter) for your lost pet.
      </Text>
      
      <Pressable style={styles.button} onPress={generateAndSharePdf}>
        <Text style={styles.buttonText}>Generate & Share Poster PDF</Text>
      </Pressable>
    </View>
  );
}

// (Usamos los mismos estilos simples de la pantalla de Reporte)
const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    alignItems: 'center', 
    justifyContent: 'center', 
    padding: 20,
    backgroundColor: '#1C1C1E',
  },
  title: { 
    fontSize: 22, 
    fontWeight: 'bold', 
    color: '#FFF',
    textAlign: 'center',
    marginBottom: 15,
  },
  subtitle: { 
    fontSize: 16, 
    color: '#888', 
    textAlign: 'center',
    marginBottom: 30,
  },
  button: {
    backgroundColor: '#FF3B30', // Botón rojo para "Lost Pet"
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