import { View, StyleSheet, TouchableOpacity, Image, ScrollView, useColorScheme, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';

import { useUser } from '../../contexts/UserContext';

const DEFAULT_API_ORIGIN =
    typeof window !== 'undefined' && (window as any)?.location?.origin
        ? (window as any).location.origin
        : 'http://localhost:8080';

const API_ORIGIN = process.env.EXPO_PUBLIC_API_URL || DEFAULT_API_ORIGIN;
const API_BASE_URL = `${API_ORIGIN}/api/v1`;

const normalizeImageUrl = (url: string | null) => {
    if (!url) return null;
    const baseUrl = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8080';
    return url
        .replace('http://localhost:8080', baseUrl)
        .replace('http://127.0.0.1:8080', baseUrl);
};

export default function ListingDetailScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { user } = useUser();

    const [listing, setListing] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [startingChat, setStartingChat] = useState(false);
    const [isFavorited, setIsFavorited] = useState(false);

    useEffect(() => {
        if (listing && typeof listing.isFavorited === 'boolean') {
            setIsFavorited(listing.isFavorited);
        }
    }, [listing]);

    useEffect(() => {
        const fetchListing = async () => {
            try {
                setLoading(true);
                const res = await fetch(`${API_BASE_URL}/listings/${id}`, { credentials: 'include' });
                const data = await res.json();
                if (data) setListing(data);
            } catch (err) {
                console.error('Error fetching listing details:', err);
            } finally {
                setLoading(false);
            }
        };

        if (id) {
            fetchListing();
        }
    }, [id]);

    const handleToggleFavorite = async () => {
        if (!listing?.id) return;

        const newStatus = !isFavorited;
        setIsFavorited(newStatus); // Optimistic UI update

        try {
            if (newStatus) {
                // Add to favorites
                await fetch(`${API_BASE_URL}/favorites`, {
                    method: 'POST',
                    credentials: 'include',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ listingId: Number(listing.id) }),
                });
            } else {
                // Remove from favorites
                await fetch(`${API_BASE_URL}/favorites/${listing.id}`, {
                    method: 'DELETE',
                    credentials: 'include',
                });
            }
        } catch (error) {
            console.error('Error toggling favorite:', error);
            setIsFavorited(!newStatus); // Revert on failure
        }
    };

    const handleMessageUser = async () => {
        if (!listing?.userId) return;

        try {
            setStartingChat(true);
            const res = await fetch(`${API_BASE_URL}/conversations`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ otherUserId: Number(listing.userId) }),
            });
            if (res.ok) {
                const data = await res.json();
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
            setStartingChat(false);
        }
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.loadingContainer}>
                <Stack.Screen options={{ headerShown: false }} />
                <ActivityIndicator size="large" color="#F4B400" />
            </SafeAreaView>
        );
    }

    if (!listing) {
        return (
            <SafeAreaView style={styles.loadingContainer}>
                <Stack.Screen options={{ headerShown: false }} />
                <ThemedText>Listing not found!</ThemedText>
                <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 20 }}>
                    <ThemedText style={{ color: '#F4B400' }}>Go Back</ThemedText>
                </TouchableOpacity>
            </SafeAreaView>
        );
    }

    const imageUrlRaw = listing.images && listing.images.length > 0 ? listing.images[0].imageUrl : null;
    const imageUrl = normalizeImageUrl(imageUrlRaw);

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <Stack.Screen options={{ headerShown: false }} />
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <IconSymbol name="chevron.left" size={28} color="#000" />
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* Image */}
                {imageUrl ? (
                    <Image source={{ uri: imageUrl }} style={styles.imagePlaceholder} />
                ) : (
                    <View style={styles.imagePlaceholder} />
                )}

                {/* Title and Price */}
                <View style={styles.titleRow}>
                    <ThemedText style={styles.title}>{listing.title}</ThemedText>
                    <TouchableOpacity onPress={handleToggleFavorite} style={styles.heartIcon}>
                        <IconSymbol name="heart.fill" size={28} color={isFavorited ? "#FF3B30" : "#D1D1D6"} />
                    </TouchableOpacity>
                </View>
                <ThemedText style={styles.price}>${listing.price}</ThemedText>

                {/* User Info */}
                <View style={styles.userInfoContainer}>
                    <TouchableOpacity
                        style={styles.userLeft}
                        onPress={() => router.push({ pathname: '/account/profile', params: { userId: listing.userId } })}
                    >
                        <View style={styles.userAvatarPlaceholder}>
                            {listing.userProfilePicture ? (
                                <Image source={{ uri: listing.userProfilePicture }} style={styles.userAvatarImage} />
                            ) : (
                                <Image source={require('@/assets/images/user.png')} style={styles.userAvatarImage} />
                            )}
                        </View>
                        <ThemedText style={styles.userName}>{listing.userName}</ThemedText>
                    </TouchableOpacity>
                    {listing.userId !== user?.id && (
                        <TouchableOpacity style={styles.messageButton} onPress={handleMessageUser} disabled={startingChat}>
                            {startingChat ? (
                                <ActivityIndicator size="small" color="#FFF" />
                            ) : (
                                <ThemedText style={styles.messageButtonText}>Message</ThemedText>
                            )}
                        </TouchableOpacity>
                    )}
                </View>

                {/* Description */}
                <ThemedText style={styles.description}>
                    {listing.description}
                </ThemedText>

                {/* Action Buttons */}
                <View style={styles.actionButtonsContainer}>
                    <TouchableOpacity style={styles.primaryAction}>
                        <ThemedText style={styles.primaryActionText}>Buy</ThemedText>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.primaryAction}>
                        <ThemedText style={styles.primaryActionText}>Trade</ThemedText>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.light.background,
    },
    loadingContainer: {
        flex: 1,
        backgroundColor: Colors.light.background,
        alignItems: 'center',
        justifyContent: 'center',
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
        paddingHorizontal: 24,
        paddingBottom: 100,
    },
    imagePlaceholder: {
        width: '100%',
        height: 320,
        backgroundColor: '#D9D9D9',
        borderRadius: 16,
        marginBottom: 20,
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 8,
        paddingTop: 5,
    },
    title: {
        flex: 1,
        fontSize: 28,
        fontWeight: '700',
        color: '#000',
        marginRight: 12,
        paddingTop: 10,
    },
    heartIcon: {
        padding: 4,
    },
    price: {
        fontSize: 18,
        fontWeight: '700',
        color: '#000',
        marginBottom: 28,
    },
    userInfoContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 24,
    },
    userLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        marginRight: 16,
    },
    userAvatarPlaceholder: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
        overflow: 'hidden',
    },
    userAvatarImage: {
        width: '100%',
        height: '100%',
    },
    userName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#000',
    },
    messageButton: {
        backgroundColor: '#F4B400',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
    },
    messageButtonText: {
        color: '#FFF',
        fontSize: 14,
        fontWeight: '600',
    },
    description: {
        fontSize: 16,
        lineHeight: 24,
        color: '#000',
        fontWeight: '400',
        marginBottom: 40,
    },
    actionButtonsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 16,
    },
    primaryAction: {
        flex: 1,
        backgroundColor: '#F4B400',
        height: 60,
        borderRadius: 30,
        alignItems: 'center',
        justifyContent: 'center',
    },
    primaryActionText: {
        color: '#FFF',
        fontSize: 18,
        fontWeight: '600',
    },
});
