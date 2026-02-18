import React, { useState } from 'react';
import {
    StyleSheet,
    Text,
    View,
    TextInput,
    TouchableOpacity,
    SafeAreaView,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    Image,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
    FadeIn,
    FadeOut,
    SlideInRight,
    SlideOutLeft,
    SlideInDown,
    SlideOutDown
} from 'react-native-reanimated';

type AuthMode = 'landing' | 'signup' | 'signin';
type SignupStep = 1 | 2 | 3 | 4;

export default function SplashScreen() {
    const router = useRouter();
    const [mode, setMode] = useState<AuthMode>('landing');
    const [signupStep, setSignupStep] = useState<SignupStep>(1);

    // Form State
    const [isStudent, setIsStudent] = useState<boolean | null>(null);
    const [university, setUniversity] = useState<string>('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const handleSignUpStart = () => {
        setMode('signup');
        setSignupStep(1);
    };

    const handleSignInStart = () => {
        setMode('signin');
    };

    const renderLanding = () => (
        <Animated.View
            entering={FadeIn}
            style={styles.landingContainer}
        >
            <TouchableOpacity style={styles.primaryButton} onPress={handleSignUpStart}>
                <Text style={styles.primaryButtonText}>Sign Up</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.secondaryButton} onPress={handleSignInStart}>
                <Text style={styles.secondaryButtonText}>I have an account</Text>
            </TouchableOpacity>
        </Animated.View>
    );

    const renderSignUpStep1 = () => (
        <Animated.View
            entering={SlideInRight}
            exiting={SlideOutLeft}
            style={styles.formContainer}
        >
            <Text style={styles.stepTitle}>Create an Account</Text>
            <View style={styles.divider} />

            <Text style={styles.stepIndicator}>Step 1.</Text>
            <Text style={styles.questionText}>Are you a student?</Text>

            <View style={styles.yesNoContainer}>
                <TouchableOpacity
                    style={[styles.optionButton, isStudent === true && styles.optionButtonSelected]}
                    onPress={() => setIsStudent(true)}
                >
                    <Text style={[styles.optionText, isStudent === true && styles.optionTextSelected]}>Yes</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.optionButton, isStudent === false && styles.optionButtonSelected]}
                    onPress={() => setIsStudent(false)}
                >
                    <Text style={[styles.optionText, isStudent === false && styles.optionTextSelected]}>No</Text>
                </TouchableOpacity>
            </View>

            {isStudent !== null && (
                <TouchableOpacity style={styles.continueButton} onPress={() => setSignupStep(2)}>
                    <Text style={styles.continueButtonText}>Continue</Text>
                </TouchableOpacity>
            )}
        </Animated.View>
    );

    const renderSignUpStep2 = () => (
        <Animated.View
            entering={SlideInRight}
            exiting={SlideOutLeft}
            style={styles.formContainer}
        >
            <Text style={styles.stepTitle}>Create an Account</Text>
            <View style={styles.divider} />

            <Text style={styles.stepIndicator}>Step 2.</Text>
            <Text style={styles.questionText}>Choose your organization</Text>

            <TouchableOpacity style={styles.dropdownButton}>
                <Text style={styles.dropdownText}>{university || 'Lehigh University'}</Text>
                <Ionicons name="chevron-down" size={20} color="#007AFF" />
            </TouchableOpacity>

            <Text style={[styles.questionText, { marginTop: 20 }]}>Enter your Lehigh email</Text>
            <Text style={styles.subLabel}>must end in @lehigh.edu</Text>

            <TextInput
                style={styles.input}
                placeholder="abc123@lehigh.edu"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
            />

            <TouchableOpacity
                style={styles.continueButton}
                onPress={() => setSignupStep(3)}
            >
                <Text style={styles.continueButtonText}>Continue</Text>
            </TouchableOpacity>
        </Animated.View>
    );

    const renderSignUpStep3 = () => (
        <Animated.View
            entering={SlideInRight}
            exiting={SlideOutLeft}
            style={styles.formContainer}
        >
            <Text style={styles.stepTitle}>Create an Account</Text>
            <View style={styles.divider} />

            <Text style={styles.stepIndicator}>Step 3.</Text>

            <Text style={styles.questionText}>Choose a password</Text>
            <TextInput
                style={styles.input}
                placeholder="Choose a password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
            />
            <Text style={styles.errorText}>must be 7 character minimum</Text>

            <Text style={styles.questionText}>Confirm your password</Text>
            <TextInput
                style={styles.input}
                placeholder="Confirm your password"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
            />
            <Text style={styles.errorText}>passwords must match</Text>

            <TouchableOpacity
                style={styles.continueButton}
                onPress={() => setSignupStep(4)}
            >
                <Text style={styles.continueButtonText}>Set password</Text>
            </TouchableOpacity>
        </Animated.View>
    );

    const renderSignUpSuccess = () => (
        <Animated.View
            entering={SlideInRight}
            style={[styles.formContainer, { justifyContent: 'center', alignItems: 'center' }]}
        >
            <Text style={styles.stepTitle}>Create an Account</Text>
            <View style={[styles.divider, { width: '100%' }]} />

            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <Ionicons name="checkmark-sharp" size={80} color="black" />
                <Text style={styles.welcomeText}>Welcome to Hive!</Text>
            </View>

            <TouchableOpacity
                style={[styles.continueButton, { width: '100%' }]}
                onPress={() => router.replace('/(tabs)/home')}
            >
                <Text style={styles.continueButtonText}>Get started</Text>
            </TouchableOpacity>
        </Animated.View>
    );

    const renderSignIn = () => (
        <Animated.View
            entering={SlideInRight}
            exiting={SlideOutLeft}
            style={styles.formContainer}
        >
            <Text style={styles.stepTitle}>Sign in existing account</Text>
            <View style={styles.divider} />

            <Text style={styles.questionText}>Enter your email</Text>
            <TextInput
                style={styles.input}
                placeholder="Enter your email"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
            />

            <Text style={styles.questionText}>Enter your password</Text>
            <TextInput
                style={styles.input}
                placeholder="Enter your password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
            />

            <TouchableOpacity
                style={[styles.continueButton, { marginTop: 40 }]}
                onPress={() => router.replace('/(tabs)/home')}
            >
                <Text style={styles.continueButtonText}>Sign in</Text>
            </TouchableOpacity>
        </Animated.View>
    );

    return (
        <View style={styles.container}>
            <Stack.Screen options={{ headerShown: false }} />
            <StatusBar style="light" />

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.keyboardView}
            >
                <ScrollView contentContainerStyle={styles.scrollContent} scrollEnabled={false}>

                    {/* Header Section */}
                    {/* We need some top padding if we removed SafeAreaView */}
                    <SafeAreaView style={styles.safeAreaTop}>
                        <View style={[styles.header, mode !== 'landing' && styles.headerCollapsed]}>
                            <Image
                                source={require('@/assets/images/primary-black.png')}
                                style={styles.logoImage}
                                resizeMode="contain"
                            />
                            <Text style={styles.tagline}>Student Marketplace</Text>
                        </View>
                    </SafeAreaView>

                    {/* Content Section */}
                    <View style={styles.contentWrapper}>
                        {mode === 'landing' ? renderLanding() : (
                            <View style={styles.whiteSheet}>
                                {mode === 'signup' && signupStep === 1 && renderSignUpStep1()}
                                {mode === 'signup' && signupStep === 2 && renderSignUpStep2()}
                                {mode === 'signup' && signupStep === 3 && renderSignUpStep3()}
                                {mode === 'signup' && signupStep === 4 && renderSignUpSuccess()}
                                {mode === 'signin' && renderSignIn()}
                            </View>
                        )}
                    </View>

                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FDB913',
    },
    keyboardView: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
    },
    safeAreaTop: {
        backgroundColor: 'transparent',
        width: '100%',
        alignItems: 'center',
    },
    header: {
        alignItems: 'center',
        paddingTop: 80,
        paddingBottom: 40,
        height: '45%',
        justifyContent: 'center',
    },
    headerCollapsed: {
        height: 'auto',
        marginTop: -250,
        paddingTop: 20,
        paddingBottom: 90,
        flex: 0,
    },
    logoImage: {
        marginTop: 300,
        width: 300,
        height: 120,
        marginBottom: 0,
    },
    tagline: {
        fontSize: 18,
        marginTop: 10,
        color: '#1a1a1a',
        fontWeight: '500',
    },
    contentWrapper: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    whiteSheet: {
        backgroundColor: 'white',
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        paddingHorizontal: 24,
        paddingTop: 32,
        paddingBottom: 80,
        flex: 1,
    },
    landingContainer: {
        paddingHorizontal: 40,
        paddingBottom: 60,
        alignItems: 'center',
        width: '100%',
    },
    primaryButton: {
        backgroundColor: '#826518',
        paddingVertical: 16,
        borderRadius: 30,
        width: '100%',
        alignItems: 'center',
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    primaryButtonText: {
        color: 'white',
        fontSize: 18,
        fontWeight: '600',
    },
    secondaryButton: {
        paddingVertical: 12,
    },
    secondaryButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '500',
    },
    formContainer: {
        flex: 1,
    },
    stepTitle: {
        fontSize: 20,
        fontWeight: '600',
        marginBottom: 12,
        color: '#000',
    },
    divider: {
        height: 1,
        backgroundColor: '#E0E0E0',
        marginBottom: 20,
        width: '100%',
    },
    stepIndicator: {
        fontSize: 22,
        fontWeight: 'bold',
        marginBottom: 8,
        color: '#000',
    },
    questionText: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 12,
        color: '#000',
    },
    yesNoContainer: {
        flexDirection: 'row',
        gap: 16,
        marginTop: 10,
    },
    optionButton: {
        backgroundColor: '#EAAA00',
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 25,
        minWidth: 80,
        alignItems: 'center',
    },
    optionButtonSelected: {
        backgroundColor: '#CD9600',
        borderWidth: 2,
        borderColor: '#8B6B28',
    },
    optionText: {
        color: 'white',
        fontWeight: 'bold',
        fontSize: 16,
    },
    optionTextSelected: {
        color: 'white',
    },
    continueButton: {
        backgroundColor: '#FDB913',
        paddingVertical: 16,
        borderRadius: 30,
        alignItems: 'center',
        marginTop: 'auto',
        marginBottom: 20,
    },
    continueButtonText: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
    },
    dropdownButton: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#EAAA00',
        borderRadius: 25,
        paddingHorizontal: 20,
        paddingVertical: 14,
        backgroundColor: 'white',
    },
    dropdownText: {
        fontSize: 16,
        color: '#007AFF', // Blue text as in mockup
    },
    subLabel: {
        fontSize: 12,
        color: '#666',
        marginTop: -8,
        marginBottom: 8,
        fontStyle: 'italic',
    },
    input: {
        backgroundColor: '#F5F5F5',
        borderRadius: 25,
        paddingHorizontal: 20,
        paddingVertical: 14,
        fontSize: 16,
        borderWidth: 1,
        borderColor: '#E0E0E0',
        marginBottom: 8,
    },
    errorText: {
        color: 'red',
        fontSize: 10,
        marginBottom: 16,
        marginLeft: 10,
    },
    welcomeText: {
        fontSize: 24,
        fontWeight: 'bold',
        marginTop: 20,
        marginBottom: 40,
    },
});
