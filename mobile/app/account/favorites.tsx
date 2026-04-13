import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Image, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useRouter } from 'expo-router';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { ThemedText } from '@/components/themed-text';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8080';

const normalizeImageUrl = (url: string | null) => {
    if (!url) return undefined;
    return url
        .replace('http://localhost:8080', API_BASE_URL)
        .replace('http://127.0.0.1:8080', API_BASE_URL);
};

export default function FavoritesScreen() {
    const router = useRouter();

    const [favorites, setFavorites] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchFavorites = async () => {
            try {
                const res = await fetch(`${API_BASE_URL}/api/v1/favorites`, {
                    credentials: 'include'
                });
                if (res.ok) {
                    const data = await res.json();
                    if (data?.content) {
                        setFavorites(data.content);
                    }
                }
            } catch (error) {
                console.error('Error fetching favorites:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchFavorites();
    }, []);

    return (
        <SafeAreaView style={styles.safeArea}>
            <Stack.Screen options={{ headerShown: false }} />

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <IconSymbol name="chevron.left" size={28} color="#000" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Favorites</Text>
                <View style={{ width: 28 }} />
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {loading ? (
                    <ActivityIndicator size="large" color="#F4B400" style={{ marginTop: 60 }} />
                ) : favorites.length === 0 ? (
                    <View style={styles.emptyContainer}>
                        <IconSymbol name="heart.slash.fill" size={48} color="#CCC" />
                        <Text style={styles.emptyText}>You haven&apos;t favorited any items yet.</Text>
                    </View>
                ) : (
                    <View style={styles.listContainer}>
                        {favorites.map((item) => (
                            <TouchableOpacity
                                key={item.id.toString()}
                                style={styles.itemContainer}
                                onPress={() => router.push(`/listing/${item.listing.id}`)}
                                activeOpacity={0.9}
                            >
                                {item.listing.thumbnailUrl ? (
                                    <Image style={styles.imagePlaceholder} source={{ uri: normalizeImageUrl(item.listing.thumbnailUrl) }} />
                                ) : (
                                    <View style={styles.imagePlaceholder} />
                                )}
                                <View style={styles.details}>
                                    <ThemedText style={styles.title} numberOfLines={1}>
                                        {item.listing.title}
                                    </ThemedText>
                                    <ThemedText style={styles.price}>${item.listing.price}</ThemedText>
                                </View>
                            </TouchableOpacity>
                        ))}
                    </View>
                )}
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
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 24,
        paddingVertical: 12,
    },
    backButton: {
        padding: 8,
        marginLeft: -16,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#000',
    },
    scrollContent: {
        padding: 24,
        paddingBottom: 40,
    },
    listContainer: {
        gap: 20,
    },
    itemContainer: {
        marginBottom: 0,
    },
    imagePlaceholder: {
        width: '100%',
        height: 200,
        backgroundColor: '#D9D9D9',
        borderRadius: 12,
        marginBottom: 12,
    },
    details: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    title: {
        fontSize: 16,
        fontWeight: '400',
        color: '#000',
        flex: 1,
        marginRight: 10,
    },
    price: {
        fontSize: 16,
        fontWeight: '700',
        color: '#000',
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 60,
    },
    emptyText: {
        marginTop: 16,
        fontSize: 16,
        color: '#888',
        textAlign: 'center',
    },
});
