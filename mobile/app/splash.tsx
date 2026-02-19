import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    StyleSheet,
    TouchableOpacity,
    Text,
    Animated,
    Dimensions,
    TextInput,
    Image,
    Keyboard,
    KeyboardEvent,
    Platform,
} from 'react-native';
import { Colors } from '@/constants/theme';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');
const SHEET_HEIGHT = height * 0.65;
const CONTENT_WIDTH = width - 48;

function BottomSheet({
    isOpen,
    children,
    onClose,
}: {
    isOpen: boolean;
    children: React.ReactNode;
    onClose?: () => void;
}) {
    const slideAnim = useRef(new Animated.Value(SHEET_HEIGHT)).current;
    const keyboardShift = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.timing(slideAnim, {
            toValue: isOpen ? 0 : SHEET_HEIGHT,
            duration: 300,
            useNativeDriver: true,
        }).start();
    }, [isOpen]);

    useEffect(() => {
        const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
        const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

        const onShow = (e: KeyboardEvent) => {
            Animated.timing(keyboardShift, {
                toValue: e.endCoordinates.height,
                duration: Platform.OS === 'ios' ? e.duration : 200,
                useNativeDriver: true,
            }).start();
        };

        const onHide = (e: KeyboardEvent) => {
            Animated.timing(keyboardShift, {
                toValue: 0,
                duration: Platform.OS === 'ios' ? e.duration : 200,
                useNativeDriver: true,
            }).start();
        };

        const showSub = Keyboard.addListener(showEvent, onShow);
        const hideSub = Keyboard.addListener(hideEvent, onHide);

        return () => {
            showSub.remove();
            hideSub.remove();
        };
    }, []);

    return (
        <Animated.View
            style={[
                styles.bottomSheet,
                {
                    transform: [
                        { translateY: slideAnim },
                        { translateY: Animated.multiply(keyboardShift, -1) },
                    ],
                },
            ]}
        >
            {children}
        </Animated.View>
    );
}

function SignUpSheet({
    isOpen,
    onClose,
}: {
    isOpen: boolean;
    onClose: () => void;
}) {
    const [step, setStep] = useState(1);
    const router = useRouter();
    const slideAnim = useRef(new Animated.Value(0)).current;

    const [isStudent, setIsStudent] = useState<boolean | null>(null);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [errors, setErrors] = useState<{ [key: string]: string }>({});

    useEffect(() => {
        if (!isOpen) {
            setStep(1);
            slideAnim.setValue(0);
            setIsStudent(null);
            setEmail('');
            setPassword('');
            setConfirmPassword('');
            setErrors({});
        }
    }, [isOpen]);

    useEffect(() => {
        Animated.timing(slideAnim, {
            toValue: -1 * (step - 1) * CONTENT_WIDTH,
            duration: 300,
            useNativeDriver: true,
        }).start();
    }, [step]);

    const validateStep = (currentStep: number) => {
        const newErrors: { [key: string]: string } = {};
        let isValid = true;

        if (currentStep === 2) {
            if (!email.trim().endsWith('@lehigh.edu')) {
                newErrors.email = 'must end in @lehigh.edu';
                isValid = false;
            }
        } else if (currentStep === 3) {
            if (password.length < 7) {
                newErrors.password = 'must be 7 character minimum';
                isValid = false;
            }
            if (password !== confirmPassword) {
                newErrors.confirmPassword = 'passwords must match';
                isValid = false;
            }
        }

        setErrors(newErrors);
        return isValid;
    };

    const handleContinue = () => {
        Keyboard.dismiss();
        if (validateStep(step)) {
            if (step < 4) {
                setStep(step + 1);
            } else {
                router.replace('/(tabs)/home');
            }
        }
    };

    const handleBack = () => {
        Keyboard.dismiss();
        if (step > 1) {
            setStep(step - 1);
        } else {
            onClose();
        }
    };

    const getButtonText = () => {
        if (step === 3) return 'Set password';
        if (step === 4) return 'Get started';
        return 'Continue';
    };

    return (
        <BottomSheet isOpen={isOpen} onClose={onClose}>
            <View style={styles.sheetContent}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={handleBack} style={styles.backButton}>
                        <Ionicons name="chevron-back" size={24} color="black" />
                    </TouchableOpacity>
                    <Text style={styles.createAccountTitle}>Create an Account</Text>
                </View>
                <View style={styles.separator} />

                {/* Steps */}
                <View style={{ width: CONTENT_WIDTH, overflow: 'hidden', flex: 1 }}>
                    <Animated.View
                        style={{
                            flexDirection: 'row',
                            width: CONTENT_WIDTH * 4,
                            transform: [{ translateX: slideAnim }],
                            flex: 1,
                        }}
                    >
                        {/* Step 1 */}
                        <View style={{ width: CONTENT_WIDTH, paddingHorizontal: 4 }}>
                            <Text style={styles.stepTitle}>Step 1.</Text>
                            <Text style={styles.stepSubtitle}>Are you a student?</Text>
                            <View style={styles.yesNoContainer}>
                                <TouchableOpacity
                                    style={[styles.yesNoButton, isStudent === true && styles.yesNoButtonSelected]}
                                    onPress={() => setIsStudent(true)}
                                >
                                    <Text style={[styles.yesNoText, isStudent === true && styles.yesNoTextSelected]}>
                                        Yes
                                    </Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.yesNoButton, isStudent === false && styles.yesNoButtonSelected]}
                                    onPress={() => setIsStudent(false)}
                                >
                                    <Text style={[styles.yesNoText, isStudent === false && styles.yesNoTextSelected]}>
                                        No
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Step 2 */}
                        <View style={{ width: CONTENT_WIDTH, paddingHorizontal: 4 }}>
                            <Text style={styles.stepTitle}>Step 2.</Text>
                            <Text style={styles.stepSubtitle}>Choose your organization</Text>
                            <TouchableOpacity style={styles.orgButton}>
                                <Text style={styles.orgButtonText}>Lehigh University</Text>
                            </TouchableOpacity>
                            <Text style={[styles.stepSubtitle, { marginTop: 24 }]}>Enter your Lehigh email</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="abc123@lehigh.edu"
                                placeholderTextColor="#ccc"
                                value={email}
                                onChangeText={setEmail}
                                autoCapitalize="none"
                                keyboardType="email-address"
                            />
                            {errors.email && (
                                <Text style={styles.errorText}>{errors.email}</Text>
                            )}
                        </View>

                        {/* Step 3 */}
                        <View style={{ width: CONTENT_WIDTH, paddingHorizontal: 4 }}>
                            <Text style={styles.stepTitle}>Step 3.</Text>
                            <Text style={styles.stepSubtitle}>Choose a password</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Choose a password"
                                placeholderTextColor="#ccc"
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry
                            />
                            {errors.password && (
                                <Text style={styles.errorText}>{errors.password}</Text>
                            )}
                            <Text style={[styles.stepSubtitle, { marginTop: 24 }]}>Confirm your password</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Confirm your password"
                                placeholderTextColor="#ccc"
                                value={confirmPassword}
                                onChangeText={setConfirmPassword}
                                secureTextEntry
                            />
                            {errors.confirmPassword && (
                                <Text style={styles.errorText}>{errors.confirmPassword}</Text>
                            )}
                        </View>

                        {/* Step 4 */}
                        <View
                            style={{
                                width: CONTENT_WIDTH,
                                paddingHorizontal: 4,
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                        >
                            <View style={{ alignItems: 'center', marginTop: 40 }}>
                                <Text style={{ fontSize: 80 }}>✔️</Text>
                                <Text style={styles.welcomeText}>Welcome to Hive!</Text>
                            </View>
                        </View>
                    </Animated.View>
                </View>

                {/* Continue Button — outside the flex steps area, always at bottom */}
                <TouchableOpacity
                    style={styles.continueButton}
                    onPress={handleContinue}
                    activeOpacity={0.8}
                >
                    <Text style={styles.continueButtonText}>{getButtonText()}</Text>
                </TouchableOpacity>
            </View>
        </BottomSheet>
    );
}

function LoginSheet({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
    return (
        <BottomSheet isOpen={isOpen} onClose={onClose}>
            <View style={styles.sheetContent}>
                <Text style={styles.sheetTitle}>Welcome Back</Text>
                <Text style={styles.sheetText}>Please log in to continue.</Text>
            </View>
        </BottomSheet>
    );
}

export default function SplashScreen() {
    const [activeSheet, setActiveSheet] = useState<'signup' | 'login' | null>(null);
    const logoAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.timing(logoAnim, {
            toValue: activeSheet ? 1 : 0,
            duration: 300,
            useNativeDriver: true,
        }).start();
    }, [activeSheet]);

    const logoTranslateY = logoAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, -height * 0.2],
    });

    const openSignUp = () => setActiveSheet('signup');
    const openLogin = () => setActiveSheet('login');
    const closeSheet = () => setActiveSheet(null);

    return (
        <View style={styles.container}>
            <Animated.View
                style={[styles.logoContainer, { transform: [{ translateY: logoTranslateY }] }]}
            >
                <Image
                    source={require('@/assets/images/primary-black.png')}
                    style={styles.logo}
                    resizeMode="contain"
                />
            </Animated.View>

            <View style={styles.buttonContainer}>
                <TouchableOpacity style={styles.button} onPress={openSignUp} activeOpacity={0.8}>
                    <Text style={styles.buttonText}>Sign Up</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.textButton} onPress={openLogin} activeOpacity={0.8}>
                    <Text style={styles.textButtonText}>I have an account</Text>
                </TouchableOpacity>
            </View>

            <SignUpSheet isOpen={activeSheet === 'signup'} onClose={closeSheet} />
            <LoginSheet isOpen={activeSheet === 'login'} onClose={closeSheet} />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.light.amber,
        justifyContent: 'flex-end',
        alignItems: 'center',
        paddingBottom: 80,
    },
    logoContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 200,
        justifyContent: 'center',
        alignItems: 'center',
    },
    logo: {
        width: 250,
        height: 100,
    },
    buttonContainer: {
        width: '100%',
        paddingHorizontal: 40,
        gap: 16,
        zIndex: 1,
        marginBottom: 20,
    },
    button: {
        backgroundColor: Colors.light.darkButton,
        paddingVertical: 18,
        borderRadius: 30,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    buttonText: {
        color: 'white',
        fontSize: 18,
        fontWeight: '600',
        letterSpacing: 0.5,
    },
    textButton: {
        alignItems: 'center',
        paddingVertical: 10,
    },
    textButtonText: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 16,
    },
    bottomSheet: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: '65%',
        backgroundColor: 'white',
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        padding: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
        elevation: 5,
        zIndex: 10,
    },
    sheetContent: {
        flex: 1,
        alignItems: 'center',
        width: '100%',
    },
    sheetTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 8,
        color: '#1a1a1a',
    },
    sheetText: {
        fontSize: 16,
        color: '#666',
        textAlign: 'center',
        marginBottom: 32,
    },
    continueButton: {
        backgroundColor: Colors.light.amber,
        paddingVertical: 16,
        paddingHorizontal: 32,
        borderRadius: 30,
        width: '100%',
        alignItems: 'center',
        marginTop: 12,
        marginBottom: 8,
    },
    continueButtonText: {
        color: 'white',
        fontSize: 18,
        fontWeight: '600',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
        marginBottom: 8,
    },
    backButton: {
        padding: 4,
        marginRight: 8,
    },
    separator: {
        height: 1,
        backgroundColor: '#E5E5E5',
        width: '100%',
        marginBottom: 20,
    },
    createAccountTitle: {
        fontSize: 20,
        fontWeight: '600',
    },
    stepTitle: {
        fontSize: 32,
        fontWeight: 'bold',
        marginBottom: 8,
    },
    stepSubtitle: {
        fontSize: 20,
        fontWeight: '600',
        marginBottom: 16,
    },
    inputHelper: {
        fontSize: 12,
        color: '#666',
        marginBottom: 4,
        fontStyle: 'italic',
    },
    inputHelperRed: {
        fontSize: 12,
        color: '#d32f2f',
        marginTop: -8,
        marginBottom: 10,
    },
    errorText: {
        fontSize: 12,
        color: '#d32f2f',
        marginTop: -4,
        marginBottom: 8,
    },
    input: {
        width: '100%',
        backgroundColor: '#f5f5f5',
        padding: 16,
        borderRadius: 12,
        fontSize: 16,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
    },
    yesNoContainer: {
        flexDirection: 'row',
        gap: 16,
        marginTop: 10,
    },
    yesNoButton: {
        backgroundColor: '#e0e0e0',
        paddingVertical: 12,
        paddingHorizontal: 30,
        borderRadius: 25,
    },
    yesNoButtonSelected: {
        backgroundColor: Colors.light.darkButton,
    },
    yesNoText: {
        fontSize: 16,
        fontWeight: '600',
        color: 'black',
    },
    yesNoTextSelected: {
        color: 'white',
    },
    orgButton: {
        borderWidth: 1,
        borderColor: Colors.light.amber,
        padding: 12,
        borderRadius: 25,
        alignSelf: 'flex-start',
        marginBottom: 20,
    },
    orgButtonText: {
        color: '#007AFF',
        fontWeight: '600',
    },
    welcomeText: {
        fontSize: 24,
        fontWeight: 'bold',
        marginTop: 20,
    },
});