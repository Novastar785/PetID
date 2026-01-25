import Colors from '@/constants/Colors';
import { database } from '@/lib/database';
import { getAppUserID, restorePurchases } from '@/lib/revenuecat';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next'; // Import added
import {
    ActivityIndicator,
    Alert,
    Dimensions,
    FlatList,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View
} from 'react-native';
import Animated, { FadeInDown, FadeInUp, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

import LottieView from 'lottie-react-native';

// We will move this inside the component or make it a function to support i18n
const getSteps = (t: any) => [
    {
        id: '1',
        title: t('welcome.steps.1.title'),
        description: t('welcome.steps.1.desc'),
        icon: 'pulse' as const,
        color: '#4A90E2',
        lottie: require('../../assets/lottie/Man with task list.json')
    },
    {
        id: '2',
        title: t('welcome.steps.2.title'),
        description: t('welcome.steps.2.desc'),
        icon: 'alarm' as const,
        color: '#FF9500',
        lottie: require('../../assets/lottie/Empty Notifications.json')
    },
    {
        id: '3',
        title: t('welcome.steps.3.title'),
        description: t('welcome.steps.3.desc'),
        icon: 'people' as const,
        color: '#FF2D55',
        lottie: require('../../assets/lottie/notification.json')
    },
];

export default function WelcomeScreen() {
    const { t } = useTranslation();
    const ONBOARDING_STEPS = getSteps(t);
    // 0 = Slides, 1 = Paywall, 2 = Registration
    const [flowState, setFlowState] = useState<'slides' | 'paywall' | 'registration'>('slides');
    const [currentSlideIndex, setCurrentSlideIndex] = useState(0);

    // Registration State
    const [name, setName] = useState('');
    const [loading, setLoading] = useState(false);
    const colorScheme = 'light';
    const tintColor = Colors[colorScheme].tint;

    const flatListRef = useRef<FlatList>(null);

    const handleNextSlide = async () => {
        await Haptics.selectionAsync();
        if (currentSlideIndex < ONBOARDING_STEPS.length - 1) {
            flatListRef.current?.scrollToIndex({ index: currentSlideIndex + 1 });
            setCurrentSlideIndex(currentSlideIndex + 1);
        } else {
            setFlowState('registration');
        }
    };

    const handleClosePaywall = async () => {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        router.replace('/(app)/(tabs)/home' as any);
    };

    const handleRestore = async () => {
        try {
            const success = await restorePurchases();
            if (success) {
                Alert.alert(t('common.success'), t('paywall.restore_success'));
                handleClosePaywall();
            } else {
                Alert.alert(t('common.error'), t('paywall.restore_error'));
            }
        } catch (e: any) {
            Alert.alert(t('common.error'), e.message);
        }
    };

    const handleGetStarted = async () => {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        if (!name.trim()) {
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            Alert.alert(t('welcome.registration.name_required_title'), t('welcome.registration.name_required_msg'));
            return;
        }

        setLoading(true);
        try {
            let rcID = 'local_user';
            try {
                rcID = await getAppUserID();
            } catch (rcError) {
                console.warn('RevenueCat not ready, using local ID:', rcError);
            }

            await database.saveProfile({
                id: rcID,
                name: name.trim(),
                foto_url: null,
                revenuecat_id: rcID,
            });

            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

            router.replace('/(app)/(tabs)/home' as any);
        } catch (e: any) {
            console.error(e);
            Alert.alert(t('common.error'), `${t('common.error_load')}: ${e.message}`);
        } finally {
            setLoading(false);
        }
    };

    const renderSlide = ({ item }: { item: typeof ONBOARDING_STEPS[0] }) => {
        return (
            <View style={{ width, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: '100%', maxWidth: 500, padding: 40, alignItems: 'center' }}>
                    <Animated.View
                        entering={ZoomIn.springify()}
                        style={[
                            styles.onboardingIconCircle,
                            item.lottie
                                ? { backgroundColor: 'transparent', shadowOpacity: 0, elevation: 0 }
                                : { backgroundColor: item.color }

                        ]}>
                        {item.lottie ? (
                            <LottieView
                                source={typeof item.lottie === 'string' ? { uri: item.lottie } : item.lottie}
                                autoPlay
                                loop
                                style={{ width: 280, height: 280 }}
                            />
                        ) : (
                            <Ionicons name={item.icon} size={80} color="white" />
                        )}
                    </Animated.View>
                    <Animated.View
                        entering={FadeInDown.delay(200).springify()}
                        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 15 }}>
                        <Text style={[styles.onboardingTitle, { marginBottom: 0 }]}>
                            {item.title}
                        </Text>
                        {item.id === '3' && (
                            <Ionicons name="people" size={32} color={item.color} style={{ marginLeft: 10 }} />
                        )}
                    </Animated.View>
                    <Animated.Text
                        entering={FadeInDown.delay(300).springify()}
                        style={styles.onboardingDesc}>
                        {item.description}
                    </Animated.Text>
                </View>
            </View>
        );
    };

    if (flowState === 'slides') {
        return (
            <SafeAreaView style={styles.safeArea}>
                <View style={styles.flex}>
                    <FlatList
                        ref={flatListRef}
                        data={ONBOARDING_STEPS}
                        renderItem={renderSlide}
                        horizontal
                        pagingEnabled
                        showsHorizontalScrollIndicator={false}
                        onMomentumScrollEnd={(ev) => {
                            const newIndex = Math.round(ev.nativeEvent.contentOffset.x / width);
                            if (newIndex !== currentSlideIndex) {
                                setCurrentSlideIndex(newIndex);
                                Haptics.selectionAsync();
                            }
                        }}
                    />

                    <View style={styles.paginationContainer}>
                        {ONBOARDING_STEPS.map((_, i) => (
                            <Animated.View
                                key={i}
                                style={[
                                    styles.paginationDot,
                                    i === currentSlideIndex ? styles.paginationDotActive : null
                                ]}
                            />
                        ))}
                    </View>

                    <View style={styles.bottomContainer}>
                        <Pressable
                            style={[styles.button, { width: '80%' }]}
                            onPress={handleNextSlide}>
                            <Text style={styles.buttonText}>
                                {currentSlideIndex === ONBOARDING_STEPS.length - 1 ? t('welcome.get_started') : t('common.next')}
                            </Text>
                            <Ionicons
                                name={currentSlideIndex === ONBOARDING_STEPS.length - 1 ? 'rocket' : 'arrow-forward'}
                                size={20}
                                color="white"
                            />
                        </Pressable>

                    </View>
                </View>
            </SafeAreaView>
        );
    }

    // Paywall flow removed in favor of native RC UI called in handleGetStarted
    if (flowState === 'paywall') {
        return (
            <View style={{ flex: 1, backgroundColor: 'white', justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color={tintColor} />
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.safeArea}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.flex}
            >
                <ScrollView
                    contentContainerStyle={{ flexGrow: 1, alignItems: 'center' }} // Centered for tablets
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <View style={[styles.container, { width: '100%', maxWidth: 500 }]}>
                        <View style={styles.header}>
                            <Animated.View
                                entering={ZoomIn.duration(800).springify()}
                                style={styles.iconCircle}>
                                <Ionicons name="paw" size={80} color="white" />
                            </Animated.View>
                            <Animated.View entering={FadeInDown.delay(300).duration(800).springify()}>
                                <Text style={styles.title}>PetID</Text>
                                <Text style={styles.subtitle}>{t('welcome.subtitle')}</Text>
                            </Animated.View>
                        </View>

                        <Animated.View
                            entering={FadeInDown.delay(600).duration(800).springify()}
                            style={styles.form}>
                            <Text style={styles.label}>{t('welcome.name_question')}</Text>
                            <TextInput
                                style={styles.input}
                                placeholder={t('welcome.name_placeholder')}
                                value={name}
                                onChangeText={setName}
                                placeholderTextColor="#999"
                            />

                            <Pressable
                                style={[styles.button, loading && styles.buttonDisabled]}
                                onPress={handleGetStarted}
                                disabled={loading}
                            >
                                {loading ? (
                                    <ActivityIndicator color="white" />
                                ) : (
                                    <>
                                        <Text style={styles.buttonText}>{t('welcome.lets_be_friends')}</Text>
                                        <Ionicons name="heart" size={20} color="white" />
                                    </>
                                )}
                            </Pressable>
                        </Animated.View>

                        <Animated.View
                            entering={FadeInUp.delay(1000).duration(1000)}
                            style={styles.footer}>
                            <Text style={styles.footerText}>
                                {t('welcome.privacy_note')}
                            </Text>

                        </Animated.View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: 'white',
    },
    flex: {
        flex: 1,
    },
    container: {
        flex: 1,
        padding: 30,
        justifyContent: 'space-between',
    },
    header: {
        alignItems: 'center',
        marginTop: 60,
    },
    iconCircle: {
        width: 140,
        height: 140,
        borderRadius: 70,
        backgroundColor: '#34A853', // Using a premium green
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#34A853',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 15,
        elevation: 8,
    },
    title: {
        fontSize: 48,
        fontWeight: '900',
        color: '#333',
        marginTop: 20,
        letterSpacing: -1,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 18,
        color: '#666',
        marginTop: 10,
        textAlign: 'center',
    },
    form: {
        marginTop: 40,
    },
    label: {
        fontSize: 18,
        fontWeight: '600',
        color: '#444',
        marginBottom: 12,
    },
    input: {
        backgroundColor: '#F5F5F5',
        height: 60,
        borderRadius: 15,
        paddingHorizontal: 20,
        fontSize: 18,
        color: '#333',
        borderWidth: 1,
        borderColor: '#EEE',
    },
    button: {
        backgroundColor: '#34A853',
        height: 60,
        borderRadius: 15,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 25,
        shadowColor: '#34A853',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    buttonDisabled: {
        backgroundColor: '#A5D6A7',
        shadowOpacity: 0,
        elevation: 0,
    },
    buttonText: {
        color: 'white',
        fontSize: 20,
        fontWeight: 'bold',
        marginRight: 10,
    },
    footer: {
        marginBottom: 20,
        alignItems: 'center',
    },
    footerText: {
        fontSize: 14,
        color: '#999',
        textAlign: 'center',
    },
    footerTextSub: {
        fontSize: 12,
        color: '#BBB',
        marginTop: 4,
        textAlign: 'center',
    },

    // Onboarding Styles
    onboardingIconCircle: {
        width: 180,
        height: 180,
        borderRadius: 90,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 40,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.2,
        shadowRadius: 20,
        elevation: 10,
    },
    onboardingTitle: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#333',
        textAlign: 'center',
        marginBottom: 15,
    },
    onboardingDesc: {
        fontSize: 18,
        color: '#666',
        textAlign: 'center',
        lineHeight: 24,
        paddingHorizontal: 20,
    },
    paginationContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 30,
    },
    paginationDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#DDD',
        marginHorizontal: 5,
    },
    paginationDotActive: {
        backgroundColor: '#34A853',
        width: 20, // Animatable if we used Reanimated style
    },
    bottomContainer: {
        padding: 30,
        alignItems: 'center',
    },
    skipButton: {
        marginTop: 20,
        padding: 10,
    },
    skipText: {
        color: '#999',
        fontSize: 16,
        fontWeight: '600',
    },

    // Paywall Styles
    paywallContainer: {
        flex: 1,
        backgroundColor: '#34A853', // Brand color
    },
    paywallImageContainer: {
        flex: 0.4,
        justifyContent: 'center',
        alignItems: 'center',
        position: 'relative',
    },
    paywallIconContainer: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.4)',
    },
    paywallContent: {
        flex: 0.6,
        backgroundColor: 'white',
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        padding: 30,
        alignItems: 'center',
        overflow: 'hidden',
    },
    paywallTitle: {
        fontSize: 28,
        fontWeight: '900',
        color: '#333',
        marginBottom: 10,
        textAlign: 'center',
    },
    paywallSubtitle: {
        fontSize: 16,
        color: '#666',
        textAlign: 'center',
        marginBottom: 30,
        paddingHorizontal: 20,
    },
    featureList: {
        width: '100%',
        marginBottom: 30,
    },
    featureRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 15,
        backgroundColor: '#F9F9F9',
        padding: 15,
        borderRadius: 12,
    },
    featureText: {
        fontSize: 16,
        color: '#444',
        marginLeft: 15,
        fontWeight: '500',
    },
    subscribeButton: {
        backgroundColor: '#34A853',
        width: '100%',
        paddingVertical: 18,
        borderRadius: 20,
        alignItems: 'center',
        shadowColor: '#34A853',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 15,
        elevation: 8,
        marginBottom: 15,
    },
    subscribeButtonText: {
        color: 'white',
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 2,
    },
    subscribeSubText: {
        color: 'rgba(255,255,255,0.9)',
        fontSize: 12,
        fontWeight: '500',
    },
    closePaywallButton: {
        padding: 15,
    },
    closePaywallText: {
        color: '#999',
        fontSize: 14,
        fontWeight: '600',
    },
});
