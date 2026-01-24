import { Text, View } from '@/components/Themed';
import Colors from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import {
    Pressable,
    ScrollView,
    StyleSheet,
    useColorScheme
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function TermsScreen() {
    const { t } = useTranslation();
    const colorScheme = useColorScheme() ?? 'light';
    const styles = getStyles(colorScheme);

    const sections = Array.from({ length: 18 }, (_, i) => i + 1);

    return (
        <SafeAreaView style={styles.safeArea} edges={['bottom']}>
            <View style={styles.header}>
                <Pressable onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={Colors[colorScheme].text} />
                </Pressable>
                <Text style={styles.headerTitle}>{t('legal.terms_title')}</Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
                <Text style={styles.lastUpdated}>{t('legal.last_updated')}</Text>
                <Text style={styles.intro}>{t('legal.terms.intro')}</Text>

                {sections.map((num) => (
                    <View key={num} style={styles.section}>
                        <Text style={styles.sectionTitle}>
                            {t(`legal.terms.section_${num}.title`)}
                        </Text>

                        {num === 1 ? (
                            <>
                                <Text style={styles.textContent}>{t('legal.terms.section_1.content')}</Text>
                                <Text style={styles.subTitle}>{t('legal.terms.section_1.sub_reps')}</Text>
                                <Text style={styles.textContent}>{t('legal.terms.section_1.content_reps')}</Text>
                            </>
                        ) : num === 2 ? (
                            <>
                                <Text style={styles.textContent}>{t('legal.terms.section_2.content')}</Text>
                                <Text style={styles.subTitle}>{t('legal.terms.section_2.sub_ai')}</Text>
                                <Text style={styles.textContent}>{t('legal.terms.section_2.content_ai')}</Text>
                            </>
                        ) : (
                            <Text style={styles.textContent}>{t(`legal.terms.section_${num}.content`)}</Text>
                        )}
                    </View>
                ))}
            </ScrollView>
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
            padding: 5,
        },
        headerTitle: {
            fontSize: 18,
            fontWeight: 'bold',
            color: Colors[theme].text,
        },
        container: {
            flex: 1,
        },
        scrollContent: {
            padding: 20,
            paddingBottom: 40,
        },
        lastUpdated: {
            fontSize: 14,
            color: Colors[theme].icon,
            marginBottom: 10,
        },
        intro: {
            fontSize: 16,
            color: Colors[theme].text,
            lineHeight: 22,
            marginBottom: 30,
        },
        section: {
            marginBottom: 25,
        },
        sectionTitle: {
            fontSize: 18,
            fontWeight: 'bold',
            color: Colors[theme].text,
            marginBottom: 10,
        },
        subTitle: {
            fontSize: 16,
            fontWeight: '600',
            color: '#FF3B30', // Highlights for disclaimers
            marginTop: 10,
            marginBottom: 5,
        },
        textContent: {
            fontSize: 15,
            color: Colors[theme].text,
            lineHeight: 22,
        },
    });
