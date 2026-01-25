import ModernAlert from '@/components/ModernAlert';
import Colors from '@/constants/Colors';
import { database } from '@/lib/database';
import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    KeyboardAvoidingView,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    useColorScheme,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const ACTIVITY_TYPES = [
    'Appointment',
    'Flea Bath',
    'Food',
    'Grooming',
    'Medication',
    'Surgery',
    'Tick removal',
    'Treatment',
    'Vomiting',
    'Walk',
    'Deworming',
    'Other',
];

export default function AddActivityScreen() {
    const { petId } = useLocalSearchParams();
    const { t } = useTranslation();
    const colorScheme = useColorScheme() ?? 'light';
    const styles = getStyles(colorScheme);
    const tintColor = Colors[colorScheme].tint;

    const [type, setType] = useState<any>('Walk');
    const [notes, setNotes] = useState('');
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
        setLoading(true);

        try {
            const profile = await database.getProfile();
            await database.saveActivity({
                pet_id: petId as string,
                user_id: profile?.id || 'unknown',
                type,
                date: new Date().toISOString(),
                notes: notes.trim() || null,
                user_name: profile?.name || t('records.owner_placeholder', 'Owner'),
            });

            setAlertConfig({
                visible: true,
                title: t('common.success'),
                message: t('records.activity_success'),
                type: 'success',
                onClose: () => router.back(),
            });
        } catch (e) {
            setAlertConfig({
                visible: true,
                title: t('common.error'),
                message: t('records.activity_error'),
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
                    <Text style={styles.headerTitle}>{t('records.add_activity_title')}</Text>
                    <View style={{ width: 40 }} />
                </View>

                <ScrollView style={styles.container}>
                    <Text style={styles.label}>{t('records.activity_type')}</Text>
                    <View style={styles.pickerContainer}>
                        <Picker
                            selectedValue={type}
                            onValueChange={(itemValue) => setType(itemValue)}
                            style={styles.picker}
                            dropdownIconColor={tintColor}>
                            {ACTIVITY_TYPES.map((t_key) => (
                                <Picker.Item key={t_key} label={t(`records.activities.${t_key}`)} value={t_key} />
                            ))}
                        </Picker>
                    </View>

                    <Text style={styles.label}>{t('records.notes_label')}</Text>
                    <TextInput
                        style={[styles.input, styles.textArea]}
                        placeholder={t('records.activity_notes_ph')}
                        placeholderTextColor={Colors[colorScheme].icon}
                        multiline
                        numberOfLines={4}
                        value={notes}
                        onChangeText={setNotes}
                    />

                    <Pressable
                        style={[styles.saveButton, { backgroundColor: tintColor }, loading && { opacity: 0.7 }]}
                        onPress={handleSave}
                        disabled={loading}>
                        <Text style={styles.saveButtonText}>{loading ? t('common.loading') : t('common.save')}</Text>
                    </Pressable>
                    <View style={{ height: 300 }} />
                </ScrollView>
            </KeyboardAvoidingView>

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
            marginBottom: 10,
            marginTop: 20,
        },
        pickerContainer: {
            backgroundColor: Colors[theme].card,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: Colors[theme].border,
            overflow: 'hidden',
        },
        picker: {
            color: Colors[theme].text,
        },
        input: {
            backgroundColor: Colors[theme].card,
            borderRadius: 12,
            padding: 15,
            fontSize: 16,
            color: Colors[theme].text,
            borderWidth: 1,
            borderColor: Colors[theme].border,
        },
        textArea: {
            height: 120,
            textAlignVertical: 'top',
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
    });
