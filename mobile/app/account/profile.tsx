import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Image, TextInput, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useRouter, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { API_ORIGIN } from '@/constants/api';

import { useUser } from '../../contexts/UserContext';

const API_BASE_URL = API_ORIGIN;

export default function AccountDetailScreen() {
    const router = useRouter();
    const { userId } = useLocalSearchParams();

    const { user: globalUser, setUser: setGlobalUser } = useUser();

    // Determine whether we are viewing 'me' or another specific user.
    // If no userId is passed, default to 'me'
    const isMe = !userId;
    const targetUserId = isMe ? 'me' : userId;

    const [isEditMode, setIsEditMode] = useState(false);
    const [bio, setBio] = useState('');
    const [profileImage, setProfileImage] = useState<string | null>(null);
    const [user, setUser] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (isMe && globalUser) {
            setUser(globalUser);
            setBio(globalUser.bio || '');
            setProfileImage(globalUser.profilePictureUrl || globalUser.profilePicture || null);
            setLoading(false);
        } else {
            fetchProfile();
        }
    }, [targetUserId, globalUser, isMe]);

    const fetchProfile = async () => {
        try {
            setLoading(true);
            const endpoint = isMe ? `${API_BASE_URL}/api/v1/users/me` : `${API_BASE_URL}/api/v1/users/${targetUserId}`;
            const res = await fetch(endpoint, { credentials: 'include' });
            if (res.ok) {
                const data = await res.json();
                const fetchedUser = isMe ? data.user : data;

                if (fetchedUser) {
                    setUser(fetchedUser);
                    setBio(fetchedUser.bio || '');
                    // Depending on the endpoint, the API might return profilePictureUrl or profilePicture
                    setProfileImage(fetchedUser.profilePictureUrl || fetchedUser.profilePicture || null);
                }
            } else {
                console.error('Failed to fetch profile', await res.text());
            }
        } catch (error) {
            console.error('Error fetching profile:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSaveProfile = async () => {
        if (!isMe) return; // Non-me users cannot edit their profile here

        try {
            const res = await fetch(`${API_BASE_URL}/api/v1/users/me`, {
                method: 'PUT',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    bio,
                    profilePictureUrl: profileImage,
                }),
            });
            if (res.ok) {
                const data = await res.json();
                if (data.user) {
                    setUser(data.user);
                    setGlobalUser(data.user); // update the global context so it instantly reflects on the Account tab
                }
                console.log('Profile updated successfully');
            } else {
                console.error('Failed to update profile');
            }
        } catch (error) {
            console.error('Error saving profile:', error);
        }
    };

    const handleMessageUser = async () => {
        if (!targetUserId || targetUserId === 'me') return;
        
        try {
            setLoading(true);
            const res = await fetch(`${API_BASE_URL}/api/v1/conversations`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ otherUserId: Number(targetUserId) }),
            });
            if (res.ok) {
                const data = await res.json();
                // Redirect to the messages tab first, then push the chat screen
                router.push('/(tabs)/chat');
                setTimeout(() => {
                    router.push({
                        pathname: '/chat/[id]',
                        params: { id: String(data.id), name: data.otherUser?.name },
                    } as any);
                }, 100);
            } else {
                console.error('Failed to start conversation', await res.text());
            }
        } catch (error) {
            console.error('Error starting conversation:', error);
        } finally {
            setLoading(false);
        }
    };

    const toggleMode = (edit: boolean) => {
        if (!isMe) return;
        if (!edit && isEditMode) {
            handleSaveProfile();
        }
        setIsEditMode(edit);
    };

    const handleBioChange = (text: string) => {
        setBio(text);
        console.log('Bio edited: ', text);
    };

    const handleProfilePicEdit = async () => {
        if (isEditMode && isMe) {
            console.log('Profile picture clicked for edit');
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.8,
            });

            if (!result.canceled) {
                setProfileImage(result.assets[0].uri);
                console.log('Profile picture updated! New URI: ', result.assets[0].uri);
            }
        }
    };

    if (loading) {
        return (
            <SafeAreaView style={[styles.safeArea, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color="#F4B400" />
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.safeArea}>
            <Stack.Screen options={{ headerShown: false }} />

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <IconSymbol name="chevron.left" size={28} color="#000" />
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

                {/* Toggle Buttons / Action Buttons */}
                {isMe && (
                    <View style={styles.toggleContainer}>
                        <TouchableOpacity
                            style={[styles.toggleButton, !isEditMode && styles.toggleButtonActive]}
                            onPress={() => toggleMode(false)}
                            activeOpacity={0.8}
                        >
                            <Text style={[styles.toggleText, !isEditMode && styles.toggleTextActive]}>View Profile</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.toggleButton, isEditMode && styles.toggleButtonActive]}
                            onPress={() => toggleMode(true)}
                            activeOpacity={0.8}
                        >
                            <Text style={[styles.toggleText, isEditMode && styles.toggleTextActive]}>Edit Profile</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* Main Profile Card */}
                <View style={[styles.mainCard, isEditMode ? styles.editBorder : styles.viewBg]}>
                    <Text style={styles.userName}>{user ? `${user.firstName} ${user.lastName}` : 'Guest User'}</Text>
                    <TouchableOpacity
                        disabled={!isEditMode || !isMe}
                        onPress={handleProfilePicEdit}
                        activeOpacity={isEditMode && isMe ? 0.8 : 1}
                    >
                        <View style={[styles.avatarContainer, isEditMode && styles.editBorderAvatar]}>
                            <Image
                                source={profileImage ? { uri: profileImage } : require('@/assets/images/user.png')}
                                style={styles.avatarImage}
                            />
                        </View>
                    </TouchableOpacity>
                </View>

                {/* Message Button - Placed directly under the profile card */}
                {!isMe && (
                    <View style={styles.messageButtonContainer}>
                        <TouchableOpacity
                            style={styles.profileMessageButton}
                            onPress={handleMessageUser}
                            activeOpacity={0.8}
                        >
                            <Text style={styles.profileMessageButtonText}>Message</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* About Me */}
                <View style={[styles.aboutContainer, isEditMode ? styles.editBorder : styles.viewBg]}>
                    <Text style={styles.sectionTitle}>About Me</Text>
                    {isEditMode ? (
                        <TextInput
                            style={styles.bioInput}
                            multiline
                            value={bio}
                            onChangeText={handleBioChange}
                            placeholder="Tell us about yourself..."
                            textAlignVertical="top"
                        />
                    ) : (
                        <Text style={styles.bioText}>{bio || 'No bio yet.'}</Text>
                    )}
                </View>

                {/* Bottom Row: My Info & My Listings */}
                <View style={styles.bottomRow}>
                    <View style={[styles.halfCard, isEditMode ? styles.editBorder : styles.viewBg]}>
                        <Text style={styles.sectionTitle}>User Info</Text>
                        {user?.email && (
                            <>
                                <Text style={styles.infoLabel}>Email:</Text>
                                <Text style={styles.infoValue}>{user.email}</Text>
                            </>
                        )}

                        {user?.university && (
                            <>
                                <Text style={[styles.infoLabel, { marginTop: user?.email ? 12 : 0 }]}>University:</Text>
                                <Text style={styles.infoValue}>{user.university}</Text>
                            </>
                        )}

                        <Text style={[styles.infoLabel, { marginTop: 12 }]}>Graduating Class:</Text>
                        <Text style={styles.infoValue}>{user?.graduationYear ? user.graduationYear : 'N/A'}</Text>

                        {!isMe && user?.rating !== undefined && (
                            <>
                                <Text style={[styles.infoLabel, { marginTop: 12 }]}>Rating:</Text>
                                <Text style={styles.infoValue}>{user.rating} ({user.totalReviews} reviews)</Text>
                            </>
                        )}
                    </View>

                    <View style={[styles.halfCard, isEditMode ? styles.editBorder : styles.viewBg]}>
                        <Text style={styles.sectionTitle}>{isMe ? 'My Listings' : 'Listings'}</Text>
                        <View style={styles.listingsPlaceholder}>
                            {/* <View style={[styles.listingCircle, styles.circle1]} />
                            <View style={[styles.listingCircle, styles.circle2]} />
                            <View style={[styles.listingCircle, styles.circle3]} /> */}
                        </View>
                    </View>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: Colors.light.background,
    },
    header: {
        paddingHorizontal: 24,
        paddingVertical: 12,
        flexDirection: 'row',
        alignItems: 'center',
    },
    backButton: {
        padding: 8,
        marginLeft: -16,
    },
    scrollContent: {
        padding: 24,
        paddingBottom: 40,
    },
    toggleContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 24,
        gap: 16,
    },
    toggleButton: {
        flex: 1,
        paddingVertical: 10,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#F4B400',
        borderRadius: 24,
        backgroundColor: '#fff',
    },
    toggleButtonActive: {
        backgroundColor: '#F4B400',
    },
    toggleText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#F4B400',
    },
    toggleTextActive: {
        color: '#fff',
    },
    mainCard: {
        alignItems: 'center',
        paddingVertical: 32,
        borderRadius: 24,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: 'transparent',
    },
    viewBg: {
        backgroundColor: '#EAEAEA',
    },
    editBorder: {
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#519CFF',
    },
    editBorderAvatar: {
        borderWidth: 1.5,
        borderColor: '#519CFF',
    },
    messageButtonContainer: {
        marginBottom: 20,
        alignItems: 'center',
    },
    profileMessageButton: {
        backgroundColor: '#F4B400',
        paddingVertical: 12,
        paddingHorizontal: 32,
        borderRadius: 24,
    },
    profileMessageButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
    },
    userName: {
        fontSize: 24,
        fontWeight: '600',
        marginBottom: 24,
        color: '#222',
    },
    avatarContainer: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
    },
    avatarImage: {
        width: '100%',
        height: '100%',
        borderRadius: 50,
        resizeMode: 'cover',
    },
    aboutContainer: {
        paddingHorizontal: 16,
        paddingVertical: 16,
        borderRadius: 20,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: 'transparent',
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 10,
        color: '#222',
    },
    bioText: {
        fontSize: 14,
        color: '#444',
        lineHeight: 22,
    },
    bioInput: {
        fontSize: 14,
        color: '#444',
        lineHeight: 22,
        minHeight: 120,
    },
    bottomRow: {
        flexDirection: 'row',
        gap: 16,
    },
    halfCard: {
        flex: 1,
        padding: 16,
        borderRadius: 20,
        minHeight: 160,
        borderWidth: 1,
        borderColor: 'transparent',
    },
    infoLabel: {
        fontSize: 13,
        fontWeight: '700',
        color: '#222',
        marginBottom: 2,
    },
    infoValue: {
        fontSize: 13,
        color: '#555',
    },
    listingsPlaceholder: {
        flexDirection: 'row',
        marginTop: 12,
        position: 'relative',
        height: 50,
    },
    listingCircle: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#c4c4c4',
        position: 'absolute',
        opacity: 0.8,
    },
    circle1: {
        left: 0,
        zIndex: 3,
    },
    circle2: {
        left: 20,
        zIndex: 2,
    },
    circle3: {
        left: 40,
        zIndex: 1,
    }
});
