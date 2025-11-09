import { createClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

// ¡NUEVO! Importamos el "cajón" (AsyncStorage)
import AsyncStorage from '@react-native-async-storage/async-storage';

// Tus llaves (estas no cambian)
const supabaseUrl = "https://belrzhuqzzbhlrbbqtjo.supabase.co";
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJlbHJ6aHVxenpiaGxyYmJxdGpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI0Mzk0NjgsImV4cCI6MjA3ODAxNTQ2OH0.ZL88ddlm-eVczDMR1QG_mNW2cMlT9f_S9c1wHD-xLzI";

// ¡ACTUALIZADO!
// Ahora le pasamos una opción a createClient
// para decirle que use AsyncStorage como "storage".
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage, // Le decimos a Supabase que use este "cajón"
    autoRefreshToken: true,
    persistSession: true, // Nos aseguramos de que la sesión persista
    detectSessionInUrl: false,
  },
});