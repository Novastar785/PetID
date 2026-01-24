import ModernAlert from '@/components/ModernAlert';
import { Text, View } from '@/components/Themed';
import Colors from '@/constants/Colors';
import { database } from '@/lib/database';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import * as StoreReview from 'expo-store-review';

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Image,
    KeyboardAvoidingView,
    LogBox,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    TextInput,
    useColorScheme
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

LogBox.ignoreLogs([
    '[expo-image-picker] `ImagePicker.MediaTypeOptions` have been deprecated',
]);

type Especie = 'Cat' | 'Dog';
type Genero = 'Male' | 'Female';

export default function CreatePetScreen() {
    const { t } = useTranslation();
    const [nombre, setNombre] = useState('');
    const [especie, setEspecie] = useState<Especie>('Cat');
    const [genero, setGenero] = useState<Genero | undefined>(undefined);
    const [fecha, setFecha] = useState(new Date());
    const [fechaTexto, setFechaTexto] = useState('');
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [numeroChip, setNumeroChip] = useState('');
    const [notas, setNotas] = useState('');
    const [localImage, setLocalImage] =
        useState<ImagePicker.ImagePickerAsset | null>(null);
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
        type: 'success',
    });

    const colorScheme = useColorScheme() ?? 'light';
    const styles = getStyles(colorScheme);
    const placeholderColor = Colors[colorScheme].icon;
    const pickerColor = Colors[colorScheme].text;
    const tintColor = Colors[colorScheme].tint;

    const onDateChange = (event: any, selectedDate?: Date) => {
        setShowDatePicker(false);
        if (selectedDate) {
            setFecha(selectedDate);
            const formattedDate = selectedDate.toISOString().split('T')[0];
            setFechaTexto(formattedDate);
        }
    };

    const pickImage = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            setAlertConfig({
                visible: true,
                title: t('common.error'),
                message: t('pets.create.photo_permission_msg'),
                type: 'error',
            });
            return;
        }

        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
            base64: true,
        });

        if (!result.canceled) {
            setLocalImage(result.assets[0]);
        }
    };

    async function handleAddPet() {
        if (!nombre.trim()) {
            setAlertConfig({
                visible: true,
                title: t('common.error'),
                message: t('pets.create.error_name'),
                type: 'error',
            });
            return;
        }

        const trimmedName = nombre.trim();
        let newPetPhotoUrl: string | null = null;

        if (localImage) {
            newPetPhotoUrl = localImage.uri;
        }

        try {
            await database.savePet({
                nombre: trimmedName,
                especie: especie as any,
                notas: notas || null,
                numero_chip: numeroChip || null,
                genero: genero as any || null,
                fecha_nacimiento: fechaTexto || null,
                foto_url: newPetPhotoUrl,
            });

            setAlertConfig({
                visible: true,
                title: t('common.success'),
                message: t('pets.create.success_add'),
                type: 'success',
                onClose: async () => {
                    const available = await StoreReview.isAvailableAsync();
                    if (available) {
                        StoreReview.requestReview();
                    }
                    router.replace('/(app)/(tabs)/pets')
                },
            });
        } catch (error: any) {
            setAlertConfig({
                visible: true,
                title: t('common.error'),
                message: error.message,
                type: 'error',
            });
        }
    }

    return (
        <SafeAreaView style={styles.safeArea}>
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
                <ScrollView style={styles.container}>
                    <View style={styles.header}>
                        <Pressable onPress={() => router.back()} style={styles.backButton}>
                            <Ionicons name="chevron-back" size={28} color={Colors[colorScheme].text} />
                        </Pressable>
                        <Text style={styles.title}>{t('pets.create.title')}</Text>
                        <View style={{ width: 24 }} />
                    </View>

                    <View style={styles.avatarContainer}>
                        <Pressable style={styles.avatar} onPress={pickImage}>
                            {localImage ? (
                                <Image
                                    source={{ uri: localImage.uri }}
                                    style={styles.avatarImage}
                                />
                            ) : (
                                <Ionicons name="paw" size={60} color={tintColor} />
                            )}
                            <View style={styles.cameraButton}>
                                <Text style={styles.cameraIcon}>📷</Text>
                            </View>
                        </Pressable>
                    </View>

                    <Text style={styles.label}>{t('pets.create.name_label')} *</Text>
                    <TextInput
                        style={styles.input}
                        placeholder={t('pets.create.name_ph')}
                        placeholderTextColor={placeholderColor}
                        value={nombre}
                        onChangeText={setNombre}
                    />

                    <Text style={styles.label}>{t('pets.create.species_label')} *</Text>
                    <View style={styles.pickerContainer}>
                        <Picker
                            selectedValue={especie}
                            onValueChange={(itemValue) => setEspecie(itemValue as Especie)}
                            style={styles.picker}
                            dropdownIconColor={pickerColor}>
                            <Picker.Item label={t('pets.create.cat')} value="Cat" />
                            <Picker.Item label={t('pets.create.dog')} value="Dog" />
                        </Picker>
                    </View>

                    <Text style={styles.label}>{t('pets.create.notes_label')}</Text>
                    <TextInput
                        style={styles.input}
                        placeholder={t('common.optional', 'Optional...')}
                        placeholderTextColor={placeholderColor}
                        value={notas}
                        onChangeText={setNotas}
                        multiline
                    />

                    <Text style={styles.label}>{t('pets.create.chip_label')}</Text>
                    <TextInput
                        style={styles.input}
                        placeholder={t('common.optional', 'Optional...')}
                        placeholderTextColor={placeholderColor}
                        value={numeroChip}
                        onChangeText={setNumeroChip}
                    />

                    <Text style={styles.label}>{t('pets.create.gender_label')}</Text>
                    <View style={styles.pickerContainer}>
                        <Picker
                            selectedValue={genero}
                            onValueChange={(itemValue) => setGenero(itemValue as Genero)}
                            style={styles.picker}
                            dropdownIconColor={pickerColor}>
                            <Picker.Item label={t('pets.create.select_gender')} value={undefined} />
                            <Picker.Item label={t('pets.create.male')} value="Male" />
                            <Picker.Item label={t('pets.create.female')} value="Female" />
                        </Picker>
                    </View>

                    <Text style={styles.label}>{t('pets.create.birth_label')}</Text>
                    <Pressable
                        style={styles.input}
                        onPress={() => setShowDatePicker(true)}>
                        <Text style={styles.dateText}>
                            {fechaTexto || t('pets.create.select_date')}
                        </Text>
                    </Pressable>
                    {showDatePicker && (
                        <DateTimePicker
                            value={fecha}
                            mode="date"
                            display="default"
                            onChange={onDateChange}
                        />
                    )}

                    <Pressable style={styles.button} onPress={handleAddPet}>
                        <Text style={styles.buttonText}>{t('pets.create.save_btn')}</Text>
                    </Pressable>

                    {/* Spacer for floating tab bar */}
                    <View style={{ height: 120 }} />
                </ScrollView>
            </KeyboardAvoidingView>

            <ModernAlert
                visible={alertConfig.visible}
                title={alertConfig.title}
                message={alertConfig.message}
                type={alertConfig.type}
                onClose={() => {
                    if (alertConfig.onClose) {
                        alertConfig.onClose();
                    }
                    setAlertConfig((prev) => ({ ...prev, visible: false }));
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
        container: {
            flex: 1,
            padding: 20,
            backgroundColor: Colors[theme].background,
        },
        header: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 20,
        },
        backButton: {
            padding: 5,
        },
        title: {
            fontSize: 24,
            fontWeight: 'bold',
            color: Colors[theme].text,
        },
        avatarContainer: {
            alignItems: 'center',
            marginVertical: 10,
        },
        avatar: {
            width: 120,
            height: 120,
            borderRadius: 60,
            backgroundColor: Colors[theme].card,
            justifyContent: 'center',
            alignItems: 'center',
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: Colors[theme].border,
        },
        avatarImage: {
            width: '100%',
            height: '100%',
            borderRadius: 60,
        },
        cameraButton: {
            position: 'absolute',
            bottom: 0,
            right: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            padding: 8,
            borderRadius: 15,
        },
        cameraIcon: {
            fontSize: 16,
            color: 'white',
        },
        label: {
            fontSize: 16,
            marginBottom: 5,
            marginTop: 10,
            color: Colors[theme].text,
        },
        input: {
            width: '100%',
            minHeight: 50,
            borderWidth: 1,
            borderColor: Colors[theme].border,
            backgroundColor: Colors[theme].card,
            borderRadius: 8,
            paddingHorizontal: 15,
            paddingVertical: 10,
            marginBottom: 15,
            fontSize: 16,
            color: Colors[theme].text,
            justifyContent: 'center',
        },
        pickerContainer: {
            borderWidth: 1,
            borderColor: Colors[theme].border,
            backgroundColor: Colors[theme].card,
            borderRadius: 8,
            marginBottom: 15,
        },
        picker: {
            color: Colors[theme].text,
            height: 50,
        },
        dateText: {
            color: Colors[theme].text,
            fontSize: 16,
        },
        button: {
            width: '100%',
            height: 50,
            backgroundColor: Colors[theme].tint,
            justifyContent: 'center',
            alignItems: 'center',
            borderRadius: 8,
            marginTop: 20,
            marginBottom: 50,
        },
        buttonText: {
            color: 'white',
            fontSize: 18,
            fontWeight: 'bold',
        },
    });
