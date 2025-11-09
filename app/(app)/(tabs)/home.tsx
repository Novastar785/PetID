import { Text, View } from '@/components/Themed'; // Usamos los componentes 'Themed'
import { StyleSheet } from 'react-native';

export default function NombreDeMiPantalla() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Soy la Pantalla de Home</Text>
    </View>
  );
}

// Estos son los estilos MÍNIMOS que necesitamos (los que ya aprendimos)
const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
});