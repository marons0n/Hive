import React, { useCallback, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    StyleSheet,
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    Dimensions,
    Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Colors } from '@/constants/theme';
import { useUser } from '@/contexts/UserContext';

const { width } = Dimensions.get('window');

const DEFAULT_API_BASE_URL =
    typeof window !== 'undefined' && (window as any)?.location?.origin
        ? (window as any).location.origin
        : 'http://localhost:8080';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || DEFAULT_API_BASE_URL;

const normalizeImageUrl = (url: string | undefined) => {
    if (!url) return undefined;
    const baseUrl = process.env.EXPO_PUBLIC_API_URL || DEFAULT_API_BASE_URL;
    return url
        .replace('http://localhost:8080', baseUrl)
        .replace('http://127.0.0.1:8080', baseUrl);
};

type Listing = {
    id: number;
    title: string;
    price: string | number;
    status?: string;
    images?: { thumbnailUrl?: string; imageUrl?: string }[];
};

export default function SellingScreen() {
    const router = useRouter();
    const { user, refreshUser } = useUser();

    const [activeListings, setActiveListings] = useState<Listing[]>([]);
    const [inactiveListings, setInactiveListings] = useState<Listing[]>([]);
    const [loading, setLoading] = useState(true);

    const userId = useMemo(() => (user as any)?.id as number | undefined, [user]);

    const fetchMyListings = useCallback(async () => {
        try {
            setLoading(true);

            if (!userId) {
                await refreshUser();
                return;
            }

            const res = await fetch(
                `${API_BASE_URL}/api/v1/listings?userId=${encodeURIComponent(String(userId))}&size=50`,
                { credentials: 'include' }
            );

            if (!res.ok) {
                console.log('Failed to fetch my listings', await res.text());
                setActiveListings([]);
                setInactiveListings([]);
                return;
            }

            const data = await res.json();
            const content: Listing[] = data?.content || [];

            setActiveListings(content.filter((l) => l.status === 'ACTIVE' || !l.status));
            setInactiveListings(content.filter((l) => l.status === 'SOLD' || l.status === 'INACTIVE'));
        } catch (e) {
            console.log('Error fetching my listings', e);
            setActiveListings([]);
            setInactiveListings([]);
        } finally {
            setLoading(false);
        }
    }, [refreshUser, userId]);

    useFocusEffect(
        useCallback(() => {
            fetchMyListings();
        }, [fetchMyListings])
    );

    const formatPrice = (value: Listing['price']) => {
        const raw = String(value ?? '').trim();
        if (!raw) return '';
        return raw.startsWith('$') ? raw : `$${raw}`;
    };

    const renderItem = (item: Listing, isSold = false) => {
        const thumbnailUrlRaw = item.images?.[0]?.thumbnailUrl || item.images?.[0]?.imageUrl;
        const thumbnailUrl = normalizeImageUrl(thumbnailUrlRaw);

        return (
            <TouchableOpacity
                key={String(item.id)}
                style={styles.itemContainer}
                activeOpacity={0.8}
                onPress={() =>
                    router.push({
                        pathname: '/listing/[id]',
                        params: { id: String(item.id) },
                    } as any)
                }
            >
                <View style={[styles.imagePlaceholder, isSold && styles.imagePlaceholderSold]}>
                    {thumbnailUrl ? (
                        <Image source={{ uri: thumbnailUrl }} style={styles.itemImage} />
                    ) : isSold ? (
                        <Text style={styles.soldText}>Sold!</Text>
                    ) : null}
                </View>
            <Text style={styles.itemTitle}>{item.title}</Text>
            <Text style={styles.itemPrice}>{formatPrice(item.price)}</Text>
            </TouchableOpacity>
        );
    };

    const handleAddPress = () => {
        router.push('/listing/create');
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.headerRow}>
                    <Text style={styles.pageTitle}>Your Listings</Text>
                    <TouchableOpacity
                        style={styles.addButton}
                        activeOpacity={0.8}
                        onPress={handleAddPress}
                    >
                        <Text style={styles.addButtonText}>Add New</Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.sectionHeaderRow}>
                    <Text style={styles.sectionHeader}>Active</Text>
                    <TouchableOpacity onPress={() => router.push('/listing/drafts')}>
                        <Text style={styles.viewDraftsText}>View drafts</Text>
                    </TouchableOpacity>
                </View>
                {loading ? (
                    <View style={{ paddingVertical: 26, alignItems: 'center' }}>
                        <ActivityIndicator size="large" color={Colors.light.amber} />
                    </View>
                ) : (
                    <View style={styles.grid}>
                        {activeListings.map((item) => renderItem(item, false))}
                    </View>
                )}

                <View style={styles.divider} />

                <Text style={styles.sectionHeader}>Inactive</Text>
                <View style={styles.grid}>
                    {inactiveListings.map((item) => renderItem(item, item.status === 'SOLD'))}
                </View>

            </ScrollView>
        </SafeAreaView>
    );
}

const itemWidth = (width - 40 - 15) / 2; // 40 horizontal padding, 15 gap

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.light.background,
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingTop: 20,
        paddingBottom: 100, // accommodate for absolute bottom tab bar
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    pageTitle: {
        fontSize: 32,
        fontWeight: 'bold',
        color: Colors.light.text,
    },
    addButton: {
        backgroundColor: Colors.light.amber,
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
    },
    addButtonText: {
        color: Colors.light.background,
        fontSize: 15,
        fontWeight: '600',
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    sectionHeader: {
        fontSize: 20,
        fontWeight: '400',
        color: Colors.light.text,
    },
    viewDraftsText: {
        fontSize: 15,
        color: '#666',
        textDecorationLine: 'underline',
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 15,
    },
    itemContainer: {
        width: itemWidth,
        marginBottom: 10,
    },
    imagePlaceholder: {
        width: itemWidth,
        height: itemWidth,
        backgroundColor: '#D9D9D9',
        borderRadius: 16,
        marginBottom: 8,
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
    },
    itemImage: {
        width: '100%',
        height: '100%',
    },
    imagePlaceholderSold: {
        backgroundColor: '#AFAFAF',
    },
    soldText: {
        fontSize: 16,
        color: '#000',
        fontWeight: '500',
    },
    itemTitle: {
        fontSize: 15,
        color: '#000',
        marginBottom: 4,
        fontWeight: '400',
    },
    itemPrice: {
        fontSize: 15,
        fontWeight: 'bold',
        color: '#000',
    },
    divider: {
        height: 1,
        backgroundColor: '#EAEAEA',
        marginVertical: 16,
    },
});
