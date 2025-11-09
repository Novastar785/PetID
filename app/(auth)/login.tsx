import { Text, View } from '@/components/Themed';
import Colors from '@/constants/Colors';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, TextInput } from 'react-native';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // (Ya no necesitamos 'useColorScheme' ni 'getStyles')

  async function handleLogin() {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter email and password.');
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: email,
      password: password,
    });
    if (error) {
      Alert.alert('Error Logging In', error.message);
    } else {
      router.replace('/home'); 
    }
  }

  return (
    <View style={styles.container}>
      {/* (Imágenes de fondo) */}
      <Image
        source={require('../../assets/images/login-bg-top.png')}
        style={styles.bgTopImage}
      />
      <Image
        source={require('../../assets/images/login-bg-bottom.png')}
        style={styles.bgBottomImage}
      />
      
      <Image 
        source={require('../../assets/images/login-placeholder.png')}
        style={styles.logo} 
      />
      <Text style={styles.title}>Login</Text>
      <Text style={styles.subtitle}>
        By signing in you are agreeing our 
        <Text style={styles.link}> Term and privacy policy</Text>
      </Text>

      {/* (Formulario) */}
      <View style={styles.inputContainer}>
        <Ionicons name="mail-outline" size={20} color={Colors.light.icon} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Email Address"
          placeholderTextColor={Colors.light.icon}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
      </View>
      <View style={styles.inputContainer}>
        <Ionicons name="lock-closed-outline" size={20} color={Colors.light.icon} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor={Colors.light.icon}
          value={password}
          onChangeText={setPassword}
          autoCapitalize="none"
          secureTextEntry
        />
      </View>
      <Pressable style={styles.button} onPress={handleLogin}>
        <Text style={styles.buttonText}>Login</Text>
      </Pressable>
      <Pressable style={styles.linkButton} onPress={() => router.push('/register')}>
        <Text style={styles.linkButtonText}>Don't have an account? Register</Text>
      </Pressable>
    </View>
  );
}

// ¡Estilos simplificados! Ya no es una función
const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: Colors.light.background, // Siempre blanco
    overflow: 'hidden',
  },
  bgTopImage: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 150,
    height: 150,
    resizeMode: 'contain',
  },
  bgBottomImage: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: 150,
    height: 150,
    resizeMode: 'contain',
  },
  logo: {
    width: 250,
    height: 200,
    resizeMode: 'contain',
    marginBottom: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: Colors.light.text, // Siempre oscuro
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.light.icon, // Siempre gris claro
    textAlign: 'center',
    marginBottom: 30,
  },
  link: {
    color: Colors.light.tint,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    backgroundColor: '#F7FAFC', // Fondo de input claro
    borderWidth: 1,
    borderColor: '#E2E8F0', // Borde de input claro
    borderRadius: 12,
    marginBottom: 20,
  },
  inputIcon: {
    padding: 10,
  },
  input: {
    flex: 1,
    height: 50,
    fontSize: 16,
    color: Colors.light.text,
  },
  button: {
    width: '100%',
    height: 50,
    backgroundColor: Colors.light.tint,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
    marginTop: 10,
  },
  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  linkButton: {
    marginTop: 20,
  },
  linkButtonText: {
    color: Colors.light.tint,
    fontSize: 16,
  },
});