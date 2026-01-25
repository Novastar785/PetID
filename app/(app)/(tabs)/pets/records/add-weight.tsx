import ModernAlert from '@/components/ModernAlert';
import Colors from '@/constants/Colors';
import { database } from '@/lib/database';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Button,
    InputAccessoryView,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    useColorScheme,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function AddWeightScreen() {
    const { petId } = useLocalSearchParams();
    const { t } = useTranslation();
    const colorScheme = useColorScheme() ?? 'light';
    const styles = getStyles(colorScheme);
    const tintColor = Colors[colorScheme].tint;

    const [weight, setWeight] = useState('');
    const [unit, setUnit] = useState<'kg' | 'lb'>('kg');
    const [loading, setLoading] = useState(false);
    const [alertConfig, setAlertConfig] = useState<{
        visible: boolean;
        title: string;
        message: string;
        type: 'success' | 'error' | 'info';
        onClose?: () => void;
    }>({
        visible: false,
        title: '',
        message: '',
        type: 'info',
    });

    const handleSave = async () => {
        if (!petId) return;
        if (!weight || isNaN(parseFloat(weight))) {
            setAlertConfig({
                visible: true,
                title: t('common.invalid_input'),
                message: t('records.invalid_weight'),
                type: 'error'
            });
            return;
        }

        setLoading(true);

        try {
            await database.saveWeight({
                pet_id: petId as string,
                weight: parseFloat(weight),
                unit,
                date: new Date().toISOString(),
            });

            setAlertConfig({
                visible: true,
                title: t('common.success'),
                message: t('records.weight_success'),
                type: 'success',
                onClose: () => router.back(),
            });
        } catch (e) {
            setAlertConfig({
                visible: true,
                title: t('common.error'),
                message: t('records.weight_error'),
                type: 'error',
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            <KeyboardAvoidingView
                behavior="padding"
                style={{ flex: 1 }}>
                <View style={styles.header}>
                    <Pressable onPress={() => router.back()} style={styles.backButton}>
                        <Ionicons name="chevron-back" size={28} color={tintColor} />
                    </Pressable>
                    <Text style={styles.headerTitle}>{t('records.add_weight_title')}</Text>
                    <View style={{ width: 40 }} />
                </View>

                <ScrollView style={styles.container}>
                    {/* Accessory View for iOS Numeric Keyboards */}
                    {Platform.OS === 'ios' && (
                        <InputAccessoryView nativeID="doneAccessory">
                            <View style={styles.accessory}>
                                <Button onPress={() => Keyboard.dismiss()} title={t('common.done', 'Done')} />
                            </View>
                        </InputAccessoryView>
                    )}
                    <Text style={styles.label}>{t('records.weight_label')}</Text>
                    <View style={styles.weightInputContainer}>
                        <TextInput
                            style={styles.weightInput}
                            placeholder={t('records.weight_ph')}
                            placeholderTextColor={Colors[colorScheme].icon}
                            keyboardType="decimal-pad"
                            inputAccessoryViewID="doneAccessory"
                            value={weight}
                            onChangeText={setWeight}
                        />
                        <View style={styles.unitToggle}>
                            <Pressable
                                style={[styles.unitButton, unit === 'kg' && styles.activeUnit]}
                                onPress={() => setUnit('kg')}>
                                <Text style={[styles.unitText, unit === 'kg' && styles.activeUnitText]}>kg</Text>
                            </Pressable>
                            <Pressable
                                style={[styles.unitButton, unit === 'lb' && styles.activeUnit]}
                                onPress={() => setUnit('lb')}>
                                <Text style={[styles.unitText, unit === 'lb' && styles.activeUnitText]}>lb</Text>
                            </Pressable>
                        </View>
                    </View>

                    <Pressable
                        style={[styles.saveButton, { backgroundColor: tintColor }, loading && { opacity: 0.7 }]}
                        onPress={handleSave}
                        disabled={loading}>
                        <Text style={styles.saveButtonText}>{loading ? t('common.loading') : t('common.save')}</Text>
                    </Pressable>
                    <View style={{ height: 150 }} />
                </ScrollView>
            </KeyboardAvoidingView>
            {/* Same ModernAlert code... */}
            <ModernAlert
                visible={alertConfig.visible}
                title={alertConfig.title}
                message={alertConfig.message}
                type={alertConfig.type}
                onClose={() => {
                    setAlertConfig((prev) => ({ ...prev, visible: false }));
                    if (alertConfig.onClose) alertConfig.onClose();
                }}
            />
        </SafeAreaView>
    );
}

const getStyles = (theme: 'light' | 'dark') =>
    StyleSheet.create({
        safeArea: {
            flex: 1,
            backgroundColor: Colors[theme].background,
        },
        header: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 20,
            paddingVertical: 15,
            borderBottomWidth: 1,
            borderBottomColor: Colors[theme].border,
        },
        backButton: {
            width: 40,
            height: 40,
            justifyContent: 'center',
            alignItems: 'center',
            borderRadius: 20,
            backgroundColor: Colors[theme].card,
        },
        headerTitle: {
            fontSize: 20,
            fontWeight: 'bold',
            color: Colors[theme].text,
        },
        container: {
            flex: 1,
            padding: 20,
        },
        label: {
            fontSize: 16,
            fontWeight: '600',
            color: Colors[theme].text,
            marginBottom: 15,
            marginTop: 20,
        },
        weightInputContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: Colors[theme].card,
            borderRadius: 15,
            paddingHorizontal: 15,
            paddingVertical: 10,
            borderWidth: 1,
            borderColor: Colors[theme].border,
        },
        weightInput: {
            flex: 1,
            fontSize: 32,
            fontWeight: 'bold',
            color: Colors[theme].text,
        },
        unitToggle: {
            flexDirection: 'row',
            backgroundColor: Colors[theme].background,
            borderRadius: 10,
            padding: 4,
        },
        unitButton: {
            paddingHorizontal: 15,
            paddingVertical: 8,
            borderRadius: 8,
        },
        activeUnit: {
            backgroundColor: Colors[theme].tint,
        },
        unitText: {
            fontSize: 14,
            fontWeight: 'bold',
            color: Colors[theme].icon,
        },
        activeUnitText: {
            color: 'white',
        },
        saveButton: {
            marginTop: 40,
            padding: 18,
            borderRadius: 15,
            alignItems: 'center',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.2,
            shadowRadius: 8,
            elevation: 5,
        },
        saveButtonText: {
            color: 'white',
            fontSize: 18,
            fontWeight: 'bold',
        },
        accessory: {
            width: '100%',
            height: 44,
            flexDirection: 'row',
            justifyContent: 'flex-end',
            alignItems: 'center',
            backgroundColor: '#f1f1f1',
            paddingHorizontal: 10,
            borderTopWidth: 1,
            borderTopColor: '#dedede'
        }
    });
