import Colors from '@/constants/Colors';
import { purchasePackage, restorePurchases } from '@/lib/revenuecat';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    ActivityIndicator,
    Dimensions,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

export default function PaywallScreen() {
    const { t } = useTranslation();
    const insets = useSafeAreaInsets();
    const [loading, setLoading] = useState(false);
    const tintColor = Colors.light.tint;

    const handlePurchase = async () => {
        setLoading(true);
        try {
            const success = await purchasePackage();
            if (success) {
                router.back();
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleRestore = async () => {
        setLoading(true);
        try {
            const success = await restorePurchases();
            if (success) {
                router.back();
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const features = [
        { icon: 'megaphone', title: t('paywall.features.lost_pet_title', 'Lost Pet Posters'), desc: t('paywall.features.lost_pet_desc', 'Generate high-quality posters to find your pet.') },
        { icon: 'document-text', title: t('paywall.features.reports_title', 'Health Reports'), desc: t('paywall.features.reports_desc', 'Export detailed PDF health reports for your vet.') },
        { icon: 'notifications', title: t('paywall.features.reminders_title', 'Smart Reminders'), desc: t('paywall.features.reminders_desc', 'Unlimited recurring medical and care alerts.') },
        { icon: 'infinite', title: t('paywall.features.unlimited_pets', 'Unlimited Pets'), desc: t('paywall.features.unlimited_desc', 'Add and manage as many pets as you need.') },
    ];

    return (
        <View style={styles.mainContainer}>
            <LinearGradient
                colors={[tintColor, '#2E8B57']}
                style={StyleSheet.absoluteFill}
            />

            <View style={[styles.header, { paddingTop: insets.top + 20 }]}>
                <Pressable onPress={() => router.back()} style={styles.closeButton}>
                    <Ionicons name="close" size={28} color="white" />
                </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <View style={styles.topInfo}>
                    <View style={styles.iconContainer}>
                        <Ionicons name="sparkles" size={60} color="white" />
                    </View>
                    <Text style={styles.title}>PetID Pro</Text>
                    <Text style={styles.subtitle}>{t('paywall.subtitle', 'Unlock all premium features and give your pet the best care.')}</Text>
                </View>

                <View style={styles.featuresContainer}>
                    {features.map((f, i) => (
                        <View key={i} style={styles.featureCard}>
                            <View style={[styles.featureIcon, { backgroundColor: tintColor + '15' }]}>
                                <Ionicons name={f.icon as any} size={24} color={tintColor} />
                            </View>
                            <View style={styles.featureText}>
                                <Text style={styles.featureTitle}>{f.title}</Text>
                                <Text style={styles.featureDesc}>{f.desc}</Text>
                            </View>
                        </View>
                    ))}
                </View>

                <View style={styles.bottomArea}>
                    <Pressable
                        style={[styles.buyButton, loading && styles.disabledButton]}
                        onPress={handlePurchase}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="white" />
                        ) : (
                            <Text style={styles.buyButtonText}>{t('paywall.continue', 'Get PetID Pro')}</Text>
                        )}
                    </Pressable>

                    <Pressable style={styles.restoreButton} onPress={handleRestore} disabled={loading}>
                        <Text style={styles.restoreButtonText}>{t('paywall.restore', 'Restore Purchases')}</Text>
                    </Pressable>

                    <Text style={styles.legalText}>
                        {t('paywall.legal', 'Subscription details and terms apply.')}
                    </Text>
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    mainContainer: {
        flex: 1,
    },
    header: {
        paddingHorizontal: 20,
        zIndex: 10,
    },
    closeButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(0,0,0,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    scrollContent: {
        paddingBottom: 40,
        alignItems: 'center',
    },
    topInfo: {
        alignItems: 'center',
        paddingHorizontal: 30,
        marginVertical: 20,
    },
    iconContainer: {
        marginBottom: 20,
    },
    title: {
        fontSize: 36,
        fontWeight: '900',
        color: 'white',
        letterSpacing: 1,
    },
    subtitle: {
        fontSize: 18,
        color: 'rgba(255,255,255,0.9)',
        textAlign: 'center',
        marginTop: 10,
        lineHeight: 24,
    },
    featuresContainer: {
        width: width * 0.9,
        backgroundColor: 'white',
        borderRadius: 30,
        padding: 20,
        marginTop: 10,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        elevation: 10,
    },
    featureCard: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
    },
    featureIcon: {
        width: 50,
        height: 50,
        borderRadius: 15,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    featureText: {
        flex: 1,
    },
    featureTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1A1A1A',
    },
    featureDesc: {
        fontSize: 13,
        color: '#666',
        marginTop: 2,
    },
    bottomArea: {
        width: '100%',
        alignItems: 'center',
        paddingHorizontal: 30,
        marginTop: 30,
    },
    buyButton: {
        backgroundColor: 'white',
        width: '100%',
        paddingVertical: 18,
        borderRadius: 20,
        alignItems: 'center',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
        elevation: 5,
    },
    buyButtonText: {
        color: Colors.light.tint,
        fontSize: 18,
        fontWeight: '800',
    },
    disabledButton: {
        opacity: 0.7,
    },
    restoreButton: {
        marginTop: 20,
    },
    restoreButtonText: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 14,
        fontWeight: '600',
        textDecorationLine: 'underline',
    },
    legalText: {
        marginTop: 20,
        color: 'rgba(255,255,255,0.6)',
        fontSize: 12,
        textAlign: 'center',
    },
});
