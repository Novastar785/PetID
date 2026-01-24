import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import Purchases from 'react-native-purchases';

const REVENUECAT_API_KEY = {
    ios: 'appl_nUnRqesVbvSYFXCxMGhJniPUVZx',
    android: 'appl_nUnRqesVbvSYFXCxMGhJniPUVZx', // Warning: This looks like an iOS key (appl_). You usually need a separate 'goog_' key for Android.
};

const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

export const initRevenueCat = async () => {
    if (isExpoGo) {
        console.log("Expo Go detected: Skipping native RevenueCat configuration.");
        return;
    }

    try {
        if (Platform.OS === 'ios') {
            await Purchases.configure({ apiKey: REVENUECAT_API_KEY.ios });
        } else if (Platform.OS === 'android') {
            await Purchases.configure({ apiKey: REVENUECAT_API_KEY.android });
        }
    } catch (e) {
        console.warn("Failed to configure RevenueCat:", e);
    }
};

export const getAppUserID = async (): Promise<string> => {
    if (isExpoGo) {
        return 'expo_go_user';
    }
    try {
        return await Purchases.getAppUserID();
    } catch (e) {
        return 'fallback_user';
    }
};

export const identifyUser = async (userId: string) => {
    if (isExpoGo) return;
    try {
        return await Purchases.logIn(userId);
    } catch (e) {
        console.warn("RevenueCat identify failed", e);
    }
};

export const manageSubscription = async () => {
    if (isExpoGo) {
        // Open the management URL directly in browser mode
        const url = Platform.OS === 'ios'
            ? 'https://apps.apple.com/account/subscriptions'
            : 'https://play.google.com/store/account/subscriptions';
        const Linking = require('react-native').Linking;
        Linking.openURL(url);
        return;
    }

    try {
        // RevenueCat's built-in management UI (SDK 4.0+)
        await Purchases.showManageSubscriptions();
    } catch (e) {
        const Linking = require('react-native').Linking;
        const url = Platform.OS === 'ios'
            ? 'https://apps.apple.com/account/subscriptions'
            : 'https://play.google.com/store/account/subscriptions';
        Linking.openURL(url);
    }
};

export const verifySubscription = async (): Promise<boolean> => {
    if (isExpoGo) {
        return true; // Dev mode: always Pro
    }
    try {
        const customerInfo = await Purchases.getCustomerInfo();
        return customerInfo.entitlements.active['PetID Pro'] !== undefined;
    } catch (e) {
        console.error("Error checking subscription:", e);
        return false;
    }
};

export const restorePurchases = async (): Promise<boolean> => {
    if (isExpoGo) {
        console.warn("Restore not supported in Expo Go");
        return false;
    }
    try {
        const customerInfo = await Purchases.restorePurchases();
        return customerInfo.entitlements.active['PetID Pro'] !== undefined;
    } catch (e) {
        console.error("Error restoring purchases:", e);
        return false;
    }
};

export const purchasePackage = async (): Promise<boolean> => {
    if (isExpoGo) {
        // Simular compra exitosa en desarrollo
        return true;
    }
    try {
        const offerings = await Purchases.getOfferings();
        if (offerings.current !== null && offerings.current.availablePackages.length !== 0) {
            const packageToBuy = offerings.current.availablePackages[0];
            const { customerInfo } = await Purchases.purchasePackage(packageToBuy);
            return customerInfo.entitlements.active['PetID Pro'] !== undefined;
        }
        return false;
    } catch (e: any) {
        if (!e.userCancelled) {
            throw e;
        }
        return false;
    }
};

export const presentPaywall = async (): Promise<boolean> => {
    if (isExpoGo) {
        console.log("Expo Go: Showing mocked paywall success.");
        return true;
    }

    try {
        const RevenueCatUI = require('react-native-purchases-ui').default;
        const paywallResult = await RevenueCatUI.presentPaywall();
        // The result might vary depending on RC UI version, but usually we just want to know if handled.
        // We re-check subscription status to confirm success.
        return await verifySubscription();
    } catch (e) {
        console.error("Error presenting RevenueCat Paywall:", e);
        return false;
    }
};


