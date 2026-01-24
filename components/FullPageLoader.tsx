
import { BlurView } from 'expo-blur';
import LottieView from 'lottie-react-native';
import React from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';

interface FullPageLoaderProps {
    visible: boolean;
    text?: string;
}

export default function FullPageLoader({ visible, text = 'Loading...' }: FullPageLoaderProps) {
    if (!visible) return null;

    return (
        <Modal transparent animationType="fade" visible={visible}>
            <BlurView intensity={20} tint="light" style={styles.overlay}>
                <View style={styles.container}>
                    <LottieView
                        source={require('../assets/lottie/Pet Loading.json')}
                        autoPlay
                        loop
                        style={styles.lottie}
                    />
                    {text && <Text style={styles.text}>{text}</Text>}
                </View>
            </BlurView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
    },
    container: {
        backgroundColor: 'white',
        borderRadius: 20,
        padding: 30,
        alignItems: 'center',
        shadowColor: 'black',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 10,
    },
    lottie: {
        width: 150,
        height: 150,
    },
    text: {
        marginTop: 10,
        fontSize: 16,
        color: '#666',
        fontWeight: '500',
    },
});
