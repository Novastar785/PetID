import Colors from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeOut, ZoomIn } from 'react-native-reanimated';

interface ModernAlertProps {
    visible: boolean;
    onClose: () => void;
    title: string;
    message: string;
    type?: 'success' | 'error' | 'info';
    buttonText?: string;
    secondaryButtonText?: string;
    onSecondaryPress?: () => void;
}

export default function ModernAlert({
    visible,
    onClose,
    title,
    message,
    type = 'success',
    buttonText,
    secondaryButtonText,
    onSecondaryPress
}: ModernAlertProps) {
    const { t } = useTranslation();
    const iconName = type === 'success' ? 'checkmark-circle' : type === 'error' ? 'alert-circle' : 'information-circle';
    const iconColor = type === 'success' ? '#34C759' : type === 'error' ? '#FF3B30' : Colors.light.tint;

    useEffect(() => {
        if (visible) {
            const hapticType = type === 'success'
                ? Haptics.NotificationFeedbackType.Success
                : type === 'error'
                    ? Haptics.NotificationFeedbackType.Error
                    : Haptics.NotificationFeedbackType.Warning;
            Haptics.notificationAsync(hapticType);
        }
    }, [visible, type]);

    return (
        <Modal
            transparent
            visible={visible}
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />

                <Animated.View
                    entering={ZoomIn.springify().damping(20).mass(0.8)}
                    exiting={FadeOut.duration(200)}
                    style={styles.alertContainer}>
                    <BlurView intensity={80} tint="light" style={styles.alertCard}>
                        <View style={[styles.iconContainer, { backgroundColor: `${iconColor}20` }]}>
                            <Ionicons name={iconName} size={40} color={iconColor} />
                        </View>

                        <Text style={styles.titleText}>{title}</Text>
                        <Text style={styles.messageText}>{message}</Text>

                        <Pressable
                            style={({ pressed }) => [
                                styles.button,
                                { backgroundColor: iconColor, opacity: pressed ? 0.8 : 1 }
                            ]}
                            onPress={() => {
                                Haptics.selectionAsync();
                                onClose();
                            }}
                        >
                            <Text style={styles.buttonText}>{buttonText || t('common.ok')}</Text>
                        </Pressable>

                        {secondaryButtonText && (
                            <Pressable
                                style={({ pressed }) => [
                                    styles.secondaryButton,
                                    { opacity: pressed ? 0.6 : 1, marginTop: 10 }
                                ]}
                                onPress={() => {
                                    Haptics.selectionAsync();
                                    if (onSecondaryPress) onSecondaryPress();
                                }}
                            >
                                <Text style={styles.secondaryButtonText}>{secondaryButtonText}</Text>
                            </Pressable>
                        )}
                    </BlurView>
                </Animated.View>
            </View>
        </Modal>
    );
}


const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.3)',
    },
    alertContainer: {
        width: '80%',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        elevation: 10,
    },
    alertCard: {
        borderRadius: 30,
        padding: 30,
        alignItems: 'center',
        overflow: 'hidden',
        backgroundColor: 'rgba(255,255,255,0.7)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.5)',
    },
    iconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },
    titleText: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#1A1A1A',
        marginBottom: 10,
        textAlign: 'center',
    },
    messageText: {
        fontSize: 16,
        color: '#666',
        textAlign: 'center',
        marginBottom: 25,
        lineHeight: 22,
    },
    button: {
        width: '100%',
        paddingVertical: 15,
        borderRadius: 18,
        alignItems: 'center',
    },
    buttonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
    secondaryButton: {
        paddingVertical: 10,
    },
    secondaryButtonText: {
        color: '#666',
        fontSize: 16,
        fontWeight: '500',
    },
});
