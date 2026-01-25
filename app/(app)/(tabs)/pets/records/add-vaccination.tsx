import ModernAlert from '@/components/ModernAlert';
import Colors from '@/constants/Colors';
import { database } from '@/lib/database';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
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

export default function AddVaccinationScreen() {
    const { petId } = useLocalSearchParams();
    const { t } = useTranslation();
    const colorScheme = useColorScheme() ?? 'light';
    const styles = getStyles(colorScheme);
    const tintColor = Colors[colorScheme].tint;

    const [name, setName] = useState('');
    const [date, setDate] = useState(new Date());
    const [nextDueDate, setNextDueDate] = useState<Date | null>(null);
    const [notes, setNotes] = useState('');
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [showNextDatePicker, setShowNextDatePicker] = useState(false);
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
        if (!name.trim()) {
            setAlertConfig({
                visible: true,
                title: t('common.missing_info'),
                message: t('records.missing_vaccine_name'),
                type: 'error'
            });
            return;
        }

        setLoading(true);

        try {
            await database.saveVaccination({
                pet_id: petId as string,
                name: name.trim(),
                date: date.toISOString(),
                next_due_date: nextDueDate?.toISOString() || null,
                notes: notes.trim() || null,
            });

            setAlertConfig({
                visible: true,
                title: t('common.success'),
                message: t('records.vaccination_success'),
                type: 'success',
                onClose: () => router.back(),
            });
        } catch (e) {
            setAlertConfig({
                visible: true,
                title: t('common.error'),
                message: t('records.vaccination_error'),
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
                    <Text style={styles.headerTitle}>{t('records.add_vaccination_title')}</Text>
                    <View style={{ width: 40 }} />
                </View>

                <ScrollView style={styles.container} contentContainerStyle={{ flexGrow: 1 }}>
                    <Text style={styles.label}>{t('records.vaccination_name')}</Text>
                    <TextInput
                        style={styles.input}
                        placeholder={t('records.vaccination_ph')}
                        placeholderTextColor={Colors[colorScheme].icon}
                        value={name}
                        onChangeText={setName}
                    />

                    <Text style={styles.label}>{t('records.application_date')}</Text>
                    <Pressable style={styles.dateSelector} onPress={() => setShowDatePicker(true)}>
                        <Ionicons name="calendar-outline" size={20} color={tintColor} />
                        <Text style={styles.dateText}>{date.toLocaleDateString()}</Text>
                    </Pressable>
                    {showDatePicker && (
                        <DateTimePicker
                            value={date}
                            mode="date"
                            display="default"
                            onChange={(event, selectedDate) => {
                                setShowDatePicker(false);
                                if (selectedDate) setDate(selectedDate);
                            }}
                        />
                    )}

                    <Text style={styles.label}>{t('records.next_due_date')}</Text>
                    <Pressable style={styles.dateSelector} onPress={() => setShowNextDatePicker(true)}>
                        <Ionicons name="time-outline" size={20} color={tintColor} />
                        <Text style={styles.dateText}>
                            {nextDueDate ? nextDueDate.toLocaleDateString() : t('records.next_due_ph')}
                        </Text>
                        {nextDueDate && (
                            <Pressable onPress={() => setNextDueDate(null)} style={{ marginLeft: 'auto' }}>
                                <Ionicons name="close-circle" size={20} color="#FF3B30" />
                            </Pressable>
                        )}
                    </Pressable>
                    {showNextDatePicker && (
                        <DateTimePicker
                            value={nextDueDate || new Date()}
                            mode="date"
                            display="default"
                            onChange={(event, selectedDate) => {
                                setShowNextDatePicker(false);
                                if (selectedDate) setNextDueDate(selectedDate);
                            }}
                        />
                    )}

                    <Text style={styles.label}>{t('records.notes_label')}</Text>
                    <TextInput
                        style={[styles.input, styles.textArea]}
                        placeholder={t('records.vaccine_notes_ph')}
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
                    <View style={{ height: 150 }} />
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
        input: {
            backgroundColor: Colors[theme].card,
            borderRadius: 12,
            padding: 15,
            fontSize: 16,
            color: Colors[theme].text,
            borderWidth: 1,
            borderColor: Colors[theme].border,
        },
        dateSelector: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: Colors[theme].card,
            borderRadius: 12,
            padding: 15,
            borderWidth: 1,
            borderColor: Colors[theme].border,
        },
        dateText: {
            marginLeft: 10,
            fontSize: 16,
            color: Colors[theme].text,
        },
        textArea: {
            height: 100,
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
