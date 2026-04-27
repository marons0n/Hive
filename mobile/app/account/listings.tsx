import { useState, useEffect } from 'react';
import {
    StyleSheet,
    FlatList,
    TouchableOpacity,
    View,
    Image,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useRouter, useLocalSearchParams } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import api from '@/lib/api';

export default function UserListingsScreen() {
    const { userId, userName } = useLocalSearchParams();
    const [listings, setListings] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const router = useRouter();
    const backgroundColor = Colors.light.background;

    useEffect(() => {
        const fetchListings = async () => {
            if (!userId) return;
            try {
                setLoading(true);
                const res = await api.get(`/listings?userId=${userId}`);
                const data = await res.json();
                setListings(Array.isArray(data?.content) ? data.content : []);
            } catch (error) {
                console.error('Error fetching user listings:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchListings();
    }, [userId]);

    const renderListingItem = ({ item }: { item: any }) => (
        <TouchableOpacity 
            style={styles.listingItem}
            onPress={() => router.push(`/listing/${item.id}`)}
            activeOpacity={0.9}
        >
            {item.images && item.images.length > 0 && (item.images[0].thumbnailUrl || item.images[0].imageUrl) ? (
                <Image style={styles.listingImagePlaceholder} source={{ uri: item.images[0].thumbnailUrl || item.images[0].imageUrl }} />
            ) : (
                <View style={styles.listingImagePlaceholder} />
            )}
            <View style={styles.listingRow}>
                <ThemedText style={styles.listingTitle} numberOfLines={2}>
                    {item.title}
                </ThemedText>
                <ThemedText style={styles.listingPrice}>${item.price}</ThemedText>
            </View>
        </TouchableOpacity>
    );

    const headerTitle = userName ? `${userName} Listings` : 'Listings';

    return (
        <SafeAreaView style={[styles.container, { backgroundColor }]} edges={['top', 'bottom']}>
            <Stack.Screen options={{ headerShown: false }} />
            
            <View style={styles.headerRow}>
                <TouchableOpacity
                    onPress={() => router.back()}
                    style={styles.backButton}
                >
                    <IconSymbol name="chevron.left" size={28} color="#000" />
                </TouchableOpacity>

                <ThemedText style={styles.headerTitle}>{headerTitle}</ThemedText>
                <View style={{ width: 28 }} />
            </View>

            {loading ? (
                <View style={styles.emptyState}>
                    <ActivityIndicator size="large" color={'#F4B400'} />
                </View>
            ) : (
                <FlatList
                    data={listings}
                    renderItem={renderListingItem}
                    keyExtractor={(item) => item.id.toString()}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <ThemedText style={{ opacity: 0.6 }}>No listings found.</ThemedText>
                        </View>
                    }
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(0,0,0,0.05)',
    },
    backButton: {
        padding: 8,
        marginLeft: -16,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
    },
    listContent: {
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 40,
    },
    listingItem: {
        marginBottom: 20,
    },
    listingImagePlaceholder: {
        width: '100%',
        height: 200,
        backgroundColor: '#D9D9D9',
        borderRadius: 12,
        marginBottom: 12,
    },
    listingRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    listingTitle: {
        flex: 1,
        marginRight: 16,
        fontSize: 16,
        fontWeight: '400',
        color: Colors.light.text,
    },
    listingPrice: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.light.text,
    },
    emptyState: {
        paddingTop: 40,
        alignItems: 'center',
    },
});
