import React, { useState, useEffect, useRef } from "react";
import {
    View,
    StyleSheet,
    TouchableOpacity,
    Text,
    Animated,
    Dimensions,
    TextInput,
    Image,
    Platform,
    Keyboard,
    KeyboardEvent,
    Alert,
} from "react-native";
import { Colors } from "@/constants/theme";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as SecureStore from 'expo-secure-store';

const { width, height } = Dimensions.get("window");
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
        const showEvent =
            Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
        const hideEvent =
            Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

        const onShow = (e: KeyboardEvent) => {
            Animated.timing(keyboardShift, {
                toValue: e.endCoordinates.height,
                duration: Platform.OS === "ios" ? e.duration : 200,
                useNativeDriver: true,
            }).start();
        };

        const onHide = (e: KeyboardEvent) => {
            Animated.timing(keyboardShift, {
                toValue: 0,
                duration: Platform.OS === "ios" ? e.duration : 200,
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
            pointerEvents={isOpen ? "auto" : "none"}
            style={[
                styles.bottomSheet,
                {
                    opacity: isOpen ? 1 : 0,
                    zIndex: isOpen ? 10 : 0,
                    transform: [
                        { translateY: slideAnim },
                        { translateY: Animated.multiply(keyboardShift, -1) },
                    ],
                },
            ]}
        >
            {children}
            {/* White filler block at bottom to cover screen when shifted up */}
            <View
                style={{
                    position: "absolute",
                    top: "105%",
                    left: 0,
                    right: 0,
                    height: height,
                    backgroundColor: "white",
                }}
            />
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
    const [email, setEmail] = useState("");
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [phoneNumber, setPhoneNumber] = useState("");
    const [gradYear, setGradYear] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [verificationCode, setVerificationCode] = useState(["", "", "", "", "", ""]);
    const inputRefs = useRef<Array<TextInput | null>>([]);
    const [errors, setErrors] = useState<{ [key: string]: string }>({});

    useEffect(() => {
        if (!isOpen) {
            setStep(1);
            slideAnim.setValue(0);
            setIsStudent(null);
            setEmail("");
            setFirstName("");
            setLastName("");
            setPhoneNumber("");
            setGradYear("");
            setPassword("");
            setConfirmPassword("");
            setVerificationCode(["", "", "", "", "", ""]);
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

        if (currentStep === 1) {
            if (isStudent !== true) {
                isValid = false;
            }
        } else if (currentStep === 2) {
            if (!email.trim().endsWith("@lehigh.edu")) {
                newErrors.email = "must end in @lehigh.edu";
                isValid = false;
            }
        } else if (currentStep === 3) {
            if (!firstName.trim()) {
                newErrors.firstName = "first name is required";
                isValid = false;
            }
            if (!lastName.trim()) {
                newErrors.lastName = "last name is required";
                isValid = false;
            }
            if (!phoneNumber.trim() || phoneNumber.replace(/\D/g, "").length < 10) {
                newErrors.phoneNumber = "valid phone number required";
                isValid = false;
            }
            if (!gradYear || gradYear.length !== 4) {
                newErrors.gradYear = "4 digits required";
                isValid = false;
            }
        } else if (currentStep === 4) {
            if (password.length < 7) {
                newErrors.password = "must be 7 character minimum";
                isValid = false;
            }
            if (password !== confirmPassword) {
                newErrors.confirmPassword = "passwords must match";
                isValid = false;
            }
        } else if (currentStep === 5) {
            if (verificationCode.some(digit => !digit)) {
                newErrors.verificationCode = "please enter the full 6-digit code";
                isValid = false;
            }
        }

        setErrors(newErrors);
        return isValid;
    };

    const handleCodeChange = (text: string, index: number) => {
        const newCode = [...verificationCode];
        newCode[index] = text;
        setVerificationCode(newCode);

        if (text && index < 5) {
            inputRefs.current[index + 1]?.focus();
        }
    };

    const handleCodeKeyPress = (e: any, index: number) => {
        if (e.nativeEvent.key === "Backspace" && !verificationCode[index] && index > 0) {
            inputRefs.current[index - 1]?.focus();
        }
    };

    const handleContinue = async () => {
        Keyboard.dismiss();
        if (validateStep(step)) {
            if (step === 2) {
                // Check if email already exists before moving to step 3
                try {
                    const API_URL =
                        process.env.EXPO_PUBLIC_API_URL || "http://localhost:8080";
                    const res = await fetch(`${API_URL}/api/v1/auth/check-email`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ email }),
                    });

                    if (!res.ok) {
                        const data = await res.json();
                        setErrors({ email: data.error || "Email already in use" });
                        return; // Stop here if email is taken
                    } else {
                        // Email is available
                        setStep(3);
                    }
                } catch (err) {
                    setErrors({ email: "Network error. Try again." });
                    return;
                }
            } else if (step < 4) {
                setStep(step + 1);
            } else if (step === 4) {
                try {
                    const API_URL =
                        process.env.EXPO_PUBLIC_API_URL || "http://localhost:8080";
                    const res = await fetch(`${API_URL}/api/v1/auth/register`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            email,
                            password,
                            firstName: firstName.trim(),
                            lastName: lastName.trim(),
                            university: "Lehigh University",
                            graduationYear: parseInt(gradYear, 10) || 2028,
                            phoneNumber: phoneNumber.replace(/\D/g, ""),
                        }),
                    });
                    if (!res.ok) {
                        const data = await res.json();
                        setErrors({ confirmPassword: data.error || "Registration failed" });
                    } else {
                        setStep(5);
                    }
                } catch (err) {
                    setErrors({ confirmPassword: "Network error. Try again." });
                }
            } else if (step === 5) {
                try {
                    const API_URL =
                        process.env.EXPO_PUBLIC_API_URL || "http://localhost:8080";
                    const res = await fetch(`${API_URL}/api/v1/auth/verify-email`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            email,
                            verificationCode: verificationCode.join(""),
                        }),
                    });

                    if (!res.ok) {
                        const data = await res.json();
                        setErrors({ verificationCode: data.error || "Verification failed" });
                        return;
                    }

                    // Autologin after verification
                    const loginRes = await fetch(`${API_URL}/api/v1/auth/login`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ email, password }),
                    });

                    if (loginRes.ok) {
                        const loginData = await loginRes.json();
                        await SecureStore.setItemAsync("userSession", JSON.stringify(loginData));
                    }

                    setStep(6);
                } catch (err) {
                    setErrors({ verificationCode: "Network error. Try again." });
                }
            } else {
                router.replace("/(tabs)/home");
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
        if (step === 4) return "Set password";
        if (step === 5) return "Verify";
        if (step === 6) return "Get started";
        return "Continue";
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
                <View style={{ width: CONTENT_WIDTH, overflow: "hidden", flex: 1 }}>
                    <Animated.View
                        style={{
                            flexDirection: "row",
                            width: CONTENT_WIDTH * 6,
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
                                    style={[
                                        styles.yesNoButton,
                                        isStudent === true && styles.yesNoButtonSelected,
                                    ]}
                                    onPress={() => setIsStudent(true)}
                                >
                                    <Text
                                        style={[
                                            styles.yesNoText,
                                            isStudent === true && styles.yesNoTextSelected,
                                        ]}
                                    >
                                        Yes
                                    </Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[
                                        styles.yesNoButton,
                                        isStudent === false && styles.yesNoButtonSelected,
                                    ]}
                                    onPress={() => setIsStudent(false)}
                                >
                                    <Text
                                        style={[
                                            styles.yesNoText,
                                            isStudent === false && styles.yesNoTextSelected,
                                        ]}
                                    >
                                        No
                                    </Text>
                                </TouchableOpacity>
                            </View>
                            {isStudent === false && (
                                <Text style={{ color: "#d32f2f", marginTop: 24, fontSize: 16, fontWeight: '500', textAlign: 'center' }}>
                                    Community accounts are not supported yet. Visit back soon!
                                </Text>
                            )}
                        </View>

                        {/* Step 2 */}
                        <View style={{ width: CONTENT_WIDTH, paddingHorizontal: 4 }}>
                            <Text style={styles.stepTitle}>Step 2.</Text>
                            <Text style={styles.stepSubtitle}>Choose your organization</Text>
                            <TouchableOpacity style={styles.orgButton}>
                                <Text style={styles.orgButtonText}>Lehigh University</Text>
                            </TouchableOpacity>
                            <Text style={[styles.stepSubtitle, { marginTop: 24 }]}>
                                Enter your Lehigh email
                            </Text>
                            <TextInput
                                style={styles.input}
                                placeholder="abc123@lehigh.edu"
                                placeholderTextColor="#b1b1b1ff"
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
                            <Text style={styles.stepSubtitle}>Personal details</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="First Name"
                                placeholderTextColor="#b1b1b1ff"
                                value={firstName}
                                onChangeText={setFirstName}
                            />
                            {errors.firstName && (
                                <Text style={styles.errorText}>{errors.firstName}</Text>
                            )}

                            <TextInput
                                style={styles.input}
                                placeholder="Last Name"
                                placeholderTextColor="#b1b1b1ff"
                                value={lastName}
                                onChangeText={setLastName}
                            />
                            {errors.lastName && (
                                <Text style={styles.errorText}>{errors.lastName}</Text>
                            )}

                            <View style={{ flexDirection: 'row', gap: 12 }}>
                                <View style={{ flex: 2 }}>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="Phone Number"
                                        placeholderTextColor="#b1b1b1ff"
                                        value={phoneNumber}
                                        onChangeText={setPhoneNumber}
                                        keyboardType="phone-pad"
                                    />
                                    {errors.phoneNumber && (
                                        <Text style={styles.errorText}>{errors.phoneNumber}</Text>
                                    )}
                                </View>
                                <View style={{ flex: 1 }}>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="Grad Year"
                                        placeholderTextColor="#b1b1b1ff"
                                        value={gradYear}
                                        onChangeText={setGradYear}
                                        keyboardType="number-pad"
                                        maxLength={4}
                                    />
                                    {errors.gradYear && (
                                        <Text style={styles.errorText}>{errors.gradYear}</Text>
                                    )}
                                </View>
                            </View>
                        </View>

                        {/* Step 4 */}
                        <View style={{ width: CONTENT_WIDTH, paddingHorizontal: 4 }}>
                            <Text style={styles.stepTitle}>Step 4.</Text>
                            <Text style={styles.stepSubtitle}>Choose a password</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Choose a password"
                                placeholderTextColor="#b1b1b1ff"
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry
                            />
                            {errors.password && (
                                <Text style={styles.errorText}>{errors.password}</Text>
                            )}
                            <Text style={[styles.stepSubtitle, { marginTop: 24 }]}>
                                Confirm your password
                            </Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Confirm your password"
                                placeholderTextColor="#b1b1b1ff"
                                value={confirmPassword}
                                onChangeText={setConfirmPassword}
                                secureTextEntry
                            />
                            {errors.confirmPassword && (
                                <Text style={styles.errorText}>{errors.confirmPassword}</Text>
                            )}
                        </View>

                        {/* Step 5 */}
                        <View style={{ width: CONTENT_WIDTH, paddingHorizontal: 4 }}>
                            <Text style={styles.stepTitle}>Step 5.</Text>
                            <Text style={styles.stepSubtitle}>Confirm your Account</Text>
                            <Text style={[styles.stepSubtitle, { marginBottom: 24, fontSize: 16, fontWeight: '400' }]}>
                                An email was sent to your school email with a verification code. Please enter here:
                            </Text>

                            <View style={{ flexDirection: 'row', gap: 8 }}>
                                {verificationCode.map((digit, index) => (
                                    <TextInput
                                        key={index}
                                        ref={(ref) => { inputRefs.current[index] = ref; }}
                                        style={styles.codeInput}
                                        value={digit}
                                        onChangeText={(text) => handleCodeChange(text, index)}
                                        onKeyPress={(e) => handleCodeKeyPress(e, index)}
                                        keyboardType="number-pad"
                                        maxLength={1}
                                        selectionColor={Colors.light.amber}
                                    />
                                ))}
                            </View>
                            {errors.verificationCode && (
                                <Text style={[styles.errorText, { marginTop: 16, textAlign: 'center' }]}>{errors.verificationCode}</Text>
                            )}
                        </View>

                        {/* Step 6 */}
                        <View
                            style={{
                                width: CONTENT_WIDTH,
                                paddingHorizontal: 4,
                                alignItems: "center",
                                justifyContent: "center",
                            }}
                        >
                            <View style={{ alignItems: "center", marginTop: 40 }}>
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

function LoginSheet({
    isOpen,
    onClose,
    onForgot,
}: {
    isOpen: boolean;
    onClose: () => void;
    onForgot: () => void;
}) {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        if (!isOpen) {
            setEmail("");
            setPassword("");
            setError("");
        }
    }, [isOpen]);

    const handleLogin = async () => {
        Keyboard.dismiss();
        setError("");

        if (!email || !password) {
            setError("Please enter both email and password");
            return;
        }

        setIsLoading(true);
        try {
            const API_URL =
                process.env.EXPO_PUBLIC_API_URL || "http://localhost:8080";
            const res = await fetch(`${API_URL}/api/v1/auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password }),
            });

            if (!res.ok) {
                const data = await res.json();
                setError(data.error || "Login failed");
            } else {
                const data = await res.json();
                await SecureStore.setItemAsync("userSession", JSON.stringify(data));
                router.replace("/(tabs)/home");
            }
        } catch (err) {
            console.error("Login error", err);
            setError("Network error. Please try again later.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <BottomSheet isOpen={isOpen} onClose={onClose}>
            <View style={styles.sheetContent}>
                <View style={[styles.header, { marginBottom: 20 }]}>
                    <TouchableOpacity onPress={onClose} style={styles.backButton}>
                        <Ionicons name="chevron-back" size={24} color="black" />
                    </TouchableOpacity>
                    <Text style={styles.createAccountTitle}>Log In</Text>
                </View>

                <View style={{ width: "100%" }}>
                    <Text style={styles.stepSubtitle}>Email</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="abc123@lehigh.edu"
                        placeholderTextColor="#b1b1b1ff"
                        value={email}
                        onChangeText={setEmail}
                        autoCapitalize="none"
                        keyboardType="email-address"
                    />

                    <Text style={[styles.stepSubtitle, { marginTop: 16 }]}>Password</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Your password"
                        placeholderTextColor="#b1b1b1ff"
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry
                    />

                    <TouchableOpacity onPress={onForgot} style={{ alignSelf: 'flex-start', marginTop: 4, marginBottom: 16 }}>
                        <Text style={{ color: Colors.light.amber, fontWeight: '600' }}>Forgot password?</Text>
                    </TouchableOpacity>

                    {error ? <Text style={styles.errorText}>{error}</Text> : null}
                </View>

                <TouchableOpacity
                    style={[styles.continueButton, { marginTop: "auto" }]}
                    onPress={handleLogin}
                    disabled={isLoading}
                    activeOpacity={0.8}
                >
                    <Text style={styles.continueButtonText}>
                        {isLoading ? "Logging in..." : "Log In"}
                    </Text>
                </TouchableOpacity>
            </View>
        </BottomSheet>
    );
}

function ForgotPasswordSheet({
    isOpen,
    onClose,
}: {
    isOpen: boolean;
    onClose: () => void;
}) {
    const [step, setStep] = useState(1);
    const slideAnim = useRef(new Animated.Value(0)).current;

    const [email, setEmail] = useState("");
    const [verificationCode, setVerificationCode] = useState(["", "", "", "", "", ""]);
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const inputRefs = useRef<Array<TextInput | null>>([]);
    const [errors, setErrors] = useState<{ [key: string]: string }>({});

    useEffect(() => {
        if (!isOpen) {
            setStep(1);
            slideAnim.setValue(0);
            setEmail("");
            setVerificationCode(["", "", "", "", "", ""]);
            setPassword("");
            setConfirmPassword("");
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

        if (currentStep === 1) {
            if (!email.trim().endsWith("@lehigh.edu")) {
                newErrors.email = "must end in @lehigh.edu";
                isValid = false;
            }
        } else if (currentStep === 2) {
            if (verificationCode.some(digit => !digit)) {
                newErrors.verificationCode = "please enter the full 6-digit code";
                isValid = false;
            }
        } else if (currentStep === 3) {
            if (password.length < 7) {
                newErrors.password = "must be 7 character minimum";
                isValid = false;
            }
            if (password !== confirmPassword) {
                newErrors.confirmPassword = "passwords must match";
                isValid = false;
            }
        }

        setErrors(newErrors);
        return isValid;
    };

    const handleCodeChange = (text: string, index: number) => {
        const newCode = [...verificationCode];
        newCode[index] = text;
        setVerificationCode(newCode);

        if (text && index < 5) {
            inputRefs.current[index + 1]?.focus();
        }
    };

    const handleCodeKeyPress = (e: any, index: number) => {
        if (e.nativeEvent.key === "Backspace" && !verificationCode[index] && index > 0) {
            inputRefs.current[index - 1]?.focus();
        }
    };

    const handleContinue = async () => {
        Keyboard.dismiss();
        if (validateStep(step)) {
            const API_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:8080";
            
            if (step === 1) {
                try {
                    const res = await fetch(`${API_URL}/api/v1/auth/forgot-password`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ email }),
                    });
                    
                    if (!res.ok) {
                        const data = await res.json();
                        setErrors({ email: data.error || "Failed to send reset code" });
                        return;
                    }
                    setStep(2);
                } catch (err) {
                    setErrors({ email: "Network error. Try again." });
                }
            } else if (step === 2) {
                setStep(3);
            } else if (step === 3) {
                try {
                    const res = await fetch(`${API_URL}/api/v1/auth/reset-password`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ 
                            email, 
                            verificationCode: verificationCode.join(""), 
                            newPassword: password 
                        }),
                    });

                    if (!res.ok) {
                        const data = await res.json();
                        setErrors({ confirmPassword: data.error || "Failed to reset password" });
                        return;
                    }

                    Alert.alert("Success", "Password reset successfully. Please log in.");
                    onClose();
                } catch (err) {
                    setErrors({ confirmPassword: "Network error. Try again." });
                }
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
        if (step === 1) return "Send Code";
        if (step === 2) return "Next";
        if (step === 3) return "Reset Password";
        return "Continue";
    };

    return (
        <BottomSheet isOpen={isOpen} onClose={onClose}>
            <View style={styles.sheetContent}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={handleBack} style={styles.backButton}>
                        <Ionicons name="chevron-back" size={24} color="black" />
                    </TouchableOpacity>
                    <Text style={styles.createAccountTitle}>Reset Password</Text>
                </View>
                <View style={styles.separator} />

                {/* Steps */}
                <View style={{ width: CONTENT_WIDTH, overflow: "hidden", flex: 1 }}>
                    <Animated.View
                        style={{
                            flexDirection: "row",
                            width: CONTENT_WIDTH * 3,
                            transform: [{ translateX: slideAnim }],
                            flex: 1,
                        }}
                    >
                        {/* Step 1: Email */}
                        <View style={{ width: CONTENT_WIDTH, paddingHorizontal: 4 }}>
                            <Text style={styles.stepTitle}>Step 1.</Text>
                            <Text style={styles.stepSubtitle}>Enter your email</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="abc123@lehigh.edu"
                                placeholderTextColor="#b1b1b1ff"
                                value={email}
                                onChangeText={setEmail}
                                autoCapitalize="none"
                                keyboardType="email-address"
                            />
                            {errors.email && (
                                <Text style={styles.errorText}>{errors.email}</Text>
                            )}
                        </View>

                        {/* Step 2: Code */}
                        <View style={{ width: CONTENT_WIDTH, paddingHorizontal: 4 }}>
                            <Text style={styles.stepTitle}>Step 2.</Text>
                            <Text style={styles.stepSubtitle}>Enter 6-digit code</Text>
                            <Text style={[styles.stepSubtitle, { marginBottom: 24, fontSize: 16, fontWeight: '400' }]}>
                                A code was sent to your email.
                            </Text>

                            <View style={{ flexDirection: 'row', gap: 8 }}>
                                {verificationCode.map((digit, index) => (
                                    <TextInput
                                        key={index}
                                        ref={(ref) => { inputRefs.current[index] = ref; }}
                                        style={styles.codeInput}
                                        value={digit}
                                        onChangeText={(text) => handleCodeChange(text, index)}
                                        onKeyPress={(e) => handleCodeKeyPress(e, index)}
                                        keyboardType="number-pad"
                                        maxLength={1}
                                        selectionColor={Colors.light.amber}
                                    />
                                ))}
                            </View>
                            {errors.verificationCode && (
                                <Text style={[styles.errorText, { marginTop: 16, textAlign: 'center' }]}>{errors.verificationCode}</Text>
                            )}
                        </View>

                        {/* Step 3: New Password */}
                        <View style={{ width: CONTENT_WIDTH, paddingHorizontal: 4 }}>
                            <Text style={styles.stepTitle}>Step 3.</Text>
                            <Text style={styles.stepSubtitle}>Set new password</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Choose a new password"
                                placeholderTextColor="#b1b1b1ff"
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry
                            />
                            {errors.password && (
                                <Text style={styles.errorText}>{errors.password}</Text>
                            )}
                            <Text style={[styles.stepSubtitle, { marginTop: 24 }]}>
                                Confirm new password
                            </Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Confirm your new password"
                                placeholderTextColor="#b1b1b1ff"
                                value={confirmPassword}
                                onChangeText={setConfirmPassword}
                                secureTextEntry
                            />
                            {errors.confirmPassword && (
                                <Text style={styles.errorText}>{errors.confirmPassword}</Text>
                            )}
                        </View>

                    </Animated.View>
                </View>

                {/* Continue Button */}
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

export default function SplashScreen() {
    const [activeSheet, setActiveSheet] = useState<"signup" | "login" | "forgot" | null>(
        null,
    );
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

    const openSignUp = () => setActiveSheet("signup");
    const openLogin = () => setActiveSheet("login");
    const openForgot = () => setActiveSheet("forgot");
    const closeSheet = () => setActiveSheet(null);

    return (
        <View style={styles.container}>
            <Animated.View
                style={[
                    styles.logoContainer,
                    { transform: [{ translateY: logoTranslateY }] },
                ]}
            >
                <Image
                    source={require("@/assets/images/primary-black.png")}
                    style={styles.logo}
                    resizeMode="contain"
                />
            </Animated.View>

            <View style={styles.buttonContainer}>
                <TouchableOpacity
                    style={styles.button}
                    onPress={openSignUp}
                    activeOpacity={0.8}
                >
                    <Text style={styles.buttonText}>Sign Up</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.textButton}
                    onPress={openLogin}
                    activeOpacity={0.8}
                >
                    <Text style={styles.textButtonText}>I have an account</Text>
                </TouchableOpacity>
            </View>

            <SignUpSheet isOpen={activeSheet === "signup"} onClose={closeSheet} />
            <LoginSheet isOpen={activeSheet === "login"} onClose={closeSheet} onForgot={openForgot} />
            <ForgotPasswordSheet isOpen={activeSheet === "forgot"} onClose={closeSheet} />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.light.amber,
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: 80,
    },
    logoContainer: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 200,
        justifyContent: "center",
        alignItems: "center",
    },
    logo: {
        width: 250,
        height: 100,
    },
    buttonContainer: {
        width: "100%",
        paddingHorizontal: 40,
        gap: 16,
        zIndex: 1,
        marginBottom: 20,
    },
    button: {
        backgroundColor: Colors.light.darkButton,
        paddingVertical: 18,
        borderRadius: 30,
        alignItems: "center",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    buttonText: {
        color: "white",
        fontSize: 18,
        fontWeight: "600",
        letterSpacing: 0.5,
    },
    textButton: {
        alignItems: "center",
        paddingVertical: 10,
    },
    textButtonText: {
        color: "rgba(255, 255, 255, 1)",
        fontSize: 16,
        fontWeight: "600",
    },
    bottomSheet: {
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        height: "65%",
        backgroundColor: "white",
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        padding: 24,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
        elevation: 5,
        zIndex: 10,
    },
    sheetContent: {
        flex: 1,
        alignItems: "center",
        width: "100%",
    },
    sheetTitle: {
        fontSize: 24,
        fontWeight: "bold",
        marginBottom: 8,
        color: "#1a1a1a",
    },
    sheetText: {
        fontSize: 16,
        color: "#666",
        textAlign: "center",
        marginBottom: 32,
    },
    continueButton: {
        backgroundColor: Colors.light.amber,
        paddingVertical: 16,
        paddingHorizontal: 32,
        borderRadius: 30,
        width: "100%",
        alignItems: "center",
        marginTop: 12,
        marginBottom: 8,
    },
    continueButtonText: {
        color: "white",
        fontSize: 18,
        fontWeight: "600",
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        width: "100%",
        marginBottom: 8,
    },
    backButton: {
        padding: 4,
        marginRight: 8,
    },
    separator: {
        height: 1,
        backgroundColor: "#E5E5E5",
        width: "100%",
        marginBottom: 20,
    },
    createAccountTitle: {
        fontSize: 20,
        fontWeight: "600",
    },
    stepTitle: {
        fontSize: 32,
        fontWeight: "bold",
        marginBottom: 8,
    },
    stepSubtitle: {
        fontSize: 20,
        fontWeight: "600",
        marginBottom: 16,
    },
    inputHelper: {
        fontSize: 12,
        color: "#666",
        marginBottom: 4,
        fontStyle: "italic",
    },
    inputHelperRed: {
        fontSize: 12,
        color: "#d32f2f",
        marginTop: -8,
        marginBottom: 10,
    },
    errorText: {
        fontSize: 12,
        color: "#d32f2f",
        marginTop: -4,
        marginBottom: 8,
    },
    codeInput: {
        flex: 1,
        backgroundColor: "#f5f5f5",
        paddingVertical: 16,
        borderRadius: 12,
        fontSize: 24,
        fontWeight: "bold",
        textAlign: "center",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
    },
    input: {
        width: "100%",
        backgroundColor: "#f5f5f5",
        padding: 16,
        borderRadius: 12,
        fontSize: 16,
        marginBottom: 16,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
    },
    yesNoContainer: {
        flexDirection: "row",
        gap: 16,
        marginTop: 10,
    },
    yesNoButton: {
        backgroundColor: "#e0e0e0",
        paddingVertical: 12,
        paddingHorizontal: 30,
        borderRadius: 25,
    },
    yesNoButtonSelected: {
        backgroundColor: Colors.light.darkButton,
    },
    yesNoText: {
        fontSize: 16,
        fontWeight: "600",
        color: "black",
    },
    yesNoTextSelected: {
        color: "white",
    },
    orgButton: {
        borderWidth: 1,
        borderColor: Colors.light.amber,
        padding: 12,
        borderRadius: 25,
        alignSelf: "flex-start",
        marginBottom: 20,
    },
    orgButtonText: {
        color: "#007AFF",
        fontWeight: "600",
    },
    welcomeText: {
        fontSize: 24,
        fontWeight: "bold",
        marginTop: 20,
    },
});
