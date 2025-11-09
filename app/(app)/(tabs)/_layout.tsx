import Colors from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

// ¡Importamos 'useSafeAreaInsets' para el padding!
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function TabsLayout() {
  // Obtenemos el "padding" inferior
  const insets = useSafeAreaInsets();

  return (
    <Tabs 
      screenOptions={{
        headerShown: false, // (Esto es correcto)
        
        // --- ¡ESTA ES LA LÓGICA CORRECTA! ---
        tabBarStyle: { 
          backgroundColor: Colors.light.tint, // ¡Tu color #5AB198!
          
          // Añadimos el "padding" extra en la parte inferior
          paddingBottom: insets.bottom, 
          
          // (La altura aumentará para llenar el espacio)
          height: 60 + insets.bottom, 
          borderTopWidth: 0, // Quitamos la línea fea de arriba
        },
        tabBarActiveTintColor: '#FFFFFF', // Íconos activos en blanco
        tabBarInactiveTintColor: '#C0E1DC', // Íconos inactivos en un verde claro
        // --- FIN DE LA LÓGICA ---
      }}
    >
      
      {/* (Tus pestañas con los íconos) */}
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => <Ionicons name="home-outline" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="pets"
        options={{
          title: 'Pets',
          tabBarIcon: ({ color }) => <Ionicons name="paw-outline" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="reminders"
        options={{
          title: 'Reminders',
          tabBarIcon: ({ color }) => <Ionicons name="calendar-outline" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="care"
        options={{
          title: 'Care',
          tabBarIcon: ({ color }) => <Ionicons name="medkit-outline" size={24} color={color} />,
        }}
      />
    </Tabs>
  );
}