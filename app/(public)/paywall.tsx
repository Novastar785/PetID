import { presentPaywall } from '@/lib/revenuecat';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    ActivityIndicator,
    StyleSheet,
    View
} from 'react-native';

export default function PaywallScreen() {
    const { t } = useTranslation();
    const [loading, setLoading] = useState(true);

    useFocusEffect(
        useCallback(() => {
            const show = async () => {
                setLoading(true);
                const success = await presentPaywall();
                if (success) {
                    router.back();
                } else {
                    // If dismissed or failed, we just go back if not pro? 
                    // Actually if they dismiss the native paywall, we should just go back.
                    // The verifySubscription inside presentPaywall returns true if they are now pro.
                    router.back();
                }
                setLoading(false);
            };
            show();
        }, [])
    );

    return (
        <View style={styles.container}>
            <ActivityIndicator size="large" color="#34A853" />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'white',
        justifyContent: 'center',
        alignItems: 'center',
    },
});
