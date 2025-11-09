import { Text, View } from '@/components/Themed';
import { Link } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

export default function CareMenuScreen() {
  return (
    <View style={styles.container}>

      <Link href="/care/generateReport" style={styles.button} asChild>
        <Pressable>
          <Text style={styles.buttonText}>Generate PDF Care Report</Text>
        </Pressable>
      </Link>

      <Link href="/care/lostPetPoster" style={styles.button} asChild>
        <Pressable>
          <Text style={styles.buttonText}>Create Lost Pet Poster</Text>
        </Pressable>
      </Link>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    width: '100%',
    alignItems: 'center',
    marginBottom: 20,
  },
  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
});