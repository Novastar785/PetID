import { presentPaywall } from '@/lib/revenuecat';
import { router } from 'expo-router';
import React, { useEffect } from 'react';
import { View } from 'react-native';

export default function PaywallTriggerScreen() {
    useEffect(() => {
        async function trigger() {
            try {
                await presentPaywall();
            } catch (e) {
                console.error(e);
            } finally {
                // Return to previous screen after paywall is closed
                if (router.canGoBack()) {
                    router.back();
                }
            }
        }
        trigger();
    }, []);

    return <View style={{ flex: 1, backgroundColor: 'transparent' }} />;
}
