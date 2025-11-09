import { Text, View } from '@/components/Themed';
import { supabase } from '@/lib/supabase';
import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet } from 'react-native';

// 1. ¡Importamos las nuevas librerías que instalamos!
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

// 2. Definimos el "tipo" de datos que necesitamos
type Pet = {
  id: string;
  nombre: string;
  especie: 'Gato' | 'Perro';
  genero: 'Macho' | 'Hembra' | null;
  fecha_nacimiento: string | null;
  numero_chip: string | null;
  notas: string | null;
};

export default function PDFReportScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [pet, setPet] = useState<Pet | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>('');

  // 3. Usamos useEffect para cargar los datos de la mascota Y del usuario
  useEffect(() => {
    if (!id) return;

    async function fetchData() {
      // Busca la mascota
      const { data: petData, error: petError } = await supabase
        .from('pets')
        .select('*')
        .eq('id', id)
        .single();
      
      if (petError) {
        Alert.alert('Error', 'Could not load pet data.');
      } else {
        setPet(petData);
      }

      // Busca el email del usuario
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserEmail(user.email);
      }
    }
    fetchData();
  }, [id]);

  // 4. ¡LA FUNCIÓN CLAVE! Aquí se genera el PDF
  const generateAndSharePdf = async () => {
    if (!pet) return;

    // 5. Creamos el contenido del PDF usando HTML
    // (Esta es la forma más fácil de darle estilo a un PDF)
    const htmlContent = `
      <html>
        <head>
          <style>
            body { font-family: sans-serif; padding: 20px; }
            h1 { color: #007AFF; text-align: center; }
            h2 { border-bottom: 2px solid #eee; padding-bottom: 5px; }
            .section { margin-bottom: 20px; }
            .label { font-weight: bold; }
          </style>
        </head>
        <body>
          <h1>Pet Care Report</h1>
          
          <div class="section">
            <h2>Pet Information</h2>
            <p><span class="label">Name:</span> ${pet.nombre}</p>
            <p><span class="label">Species:</span> ${pet.especie}</p>
            <p><span class="label">Gender:</span> ${pet.genero || 'N/A'}</p>
            <p><span class="label">Date of Birth:</span> ${pet.fecha_nacimiento || 'N/A'}</p>
            <p><span class="label">Chip Number:</span> ${pet.numero_chip || 'N/A'}</p>
          </div>

          <div class="section">
            <h2>Important Notes</h2>
            <p>${pet.notas || 'No notes provided.'}</p>
          </div>
          
          <div class="section">
            <h2>Owner Contact</h2>
            <p><span class="label">Email:</span> ${userEmail || 'N/A'}</p>
            <p>In case of emergency, please contact the owner at the email above.</p>
          </div>
        </body>
      </html>
    `;

    try {
      // 6. Usamos 'expo-print' para convertir el HTML en un PDF
      const { uri } = await Print.printToFileAsync({ html: htmlContent });
      
      // 7. Usamos 'expo-sharing' para abrir el menú "Compartir"
      // (¡Esto solo funciona en un teléfono real, no en el simulador!)
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert('Error', 'Sharing is not available on this device.');
        return;
      }

      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Share Pet Report',
      });

    } catch (error) {
      Alert.alert('Error', 'Failed to generate PDF.');
      console.error(error);
    }
  };

  // 8. Pantalla de Carga
  if (!pet) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Loading Report Data...</Text>
      </View>
    );
  }

  // 9. La Pantalla Principal
  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: `Report for ${pet.nombre}` }} />
      
      <Text style={styles.title}>Generate Report for {pet.nombre}</Text>
      <Text style={styles.subtitle}>
        This tool will generate a PDF document with your pet's key information, ready to be shared with a vet or caregiver.
      </Text>
      
      <Pressable style={styles.button} onPress={generateAndSharePdf}>
        <Text style={styles.buttonText}>Generate & Share PDF</Text>
      </Pressable>
    </View>
  );
}

// 10. Estilos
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
    backgroundColor: '#007AFF',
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