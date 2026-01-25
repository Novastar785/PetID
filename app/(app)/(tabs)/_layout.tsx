import Colors from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { Tabs } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, Platform, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function TabsLayout() {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const colorScheme = 'light'; // App forced to light
  const [isKeyboardVisible, setKeyboardVisible] = React.useState(false);

  React.useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSubscription = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hideSubscription = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  return (
    <Tabs
      tabBar={({ state, descriptors, navigation }) => {
        if (isKeyboardVisible) return null;
        const barWidth = Math.min(width * 0.9, 400);

        return (
          <View style={[styles.tabBarContainer, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <View style={[styles.floatingBarWrapper, { width: barWidth }]}>
              <BlurView
                intensity={Platform.OS === 'ios' ? 90 : 100}
                tint="light"
                style={[
                  styles.floatingBar,
                  { overflow: 'hidden', borderRadius: 30 }
                ]}
              >
                {/* Subtle overlay for better depth */}
                <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,255,255,0.7)' }]} />

                <View style={styles.tabItemsRawContainer}>
                  {state.routes.map((route, index) => {
                    const { options } = descriptors[route.key];
                    const label = options.tabBarLabel !== undefined
                      ? options.tabBarLabel
                      : options.title !== undefined
                        ? options.title
                        : route.name;

                    const isFocused = state.index === index;

                    const onPress = () => {
                      Haptics.selectionAsync();
                      const event = navigation.emit({
                        type: 'tabPress',
                        target: route.key,
                        canPreventDefault: true,
                      });

                      if (!isFocused && !event.defaultPrevented) {
                        navigation.navigate(route.name);
                      }
                    };

                    let iconName: any = 'home-outline';
                    if (route.name === 'home') iconName = isFocused ? 'home' : 'home-outline';
                    else if (route.name === 'pets') iconName = isFocused ? 'paw' : 'paw-outline';
                    else if (route.name === 'reminders') iconName = isFocused ? 'calendar' : 'calendar-outline';
                    else if (route.name === 'care') iconName = isFocused ? 'medkit' : 'medkit-outline';
                    else if (route.name === 'profile') iconName = isFocused ? 'person' : 'person-outline';

                    const activeColor = Colors.light.tint;
                    const inactiveColor = '#8E8E93';

                    return (
                      <TouchableOpacity
                        key={index}
                        activeOpacity={0.7}
                        onPress={onPress}
                        style={styles.tabItem}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: isFocused }}
                      >
                        <View style={[styles.iconContainer, isFocused && styles.iconContainerActive]}>
                          <Ionicons
                            name={iconName}
                            size={24}
                            color={isFocused ? activeColor : inactiveColor}
                          />
                        </View>
                        <Text style={[styles.label, isFocused ? styles.labelActive : styles.labelInactive]}>
                          {label as string}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </BlurView>
            </View>
          </View>
        );
      }}
      screenOptions={{
        headerShown: false,
      }}>
      <Tabs.Screen name="home" options={{ title: t('tabs.home') }} />
      <Tabs.Screen name="pets" options={{ title: t('tabs.pets') }} />
      <Tabs.Screen name="reminders" options={{ title: t('tabs.reminders') }} />
      <Tabs.Screen name="care" options={{ title: t('tabs.care') }} />
      <Tabs.Screen name="profile" options={{ title: t('profile.title') }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 50,
  },
  floatingBarWrapper: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 15,
    elevation: 8,
  },
  floatingBar: {
    backgroundColor: 'rgba(240, 253, 244, 0.85)', // Tinte verde muy suave
    borderWidth: 1,
    borderColor: 'rgba(52, 168, 83, 0.2)',
  },
  tabItemsRawContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  iconContainer: {
    marginBottom: 4,
    padding: 8,
    borderRadius: 20,
  },
  iconContainerActive: {
    backgroundColor: 'rgba(52, 168, 83, 0.15)', // Un poco más de tinte
  },
  label: {
    fontSize: 10,
    fontWeight: '500',
  },
  labelActive: {
    color: '#34A853',
    fontWeight: '700',
  },
  labelInactive: {
    color: '#8E8E93',
  },
});