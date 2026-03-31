import { useState, useEffect } from 'react';
import {
    StyleSheet,
    TextInput,
    FlatList,
    TouchableOpacity,
    Keyboard,
    useColorScheme,
    View,
    Image,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Colors } from '@/constants/theme';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ? `${process.env.EXPO_PUBLIC_API_URL}/api/v1` : 'http://localhost:8080/api/v1';

export default function SearchScreen() {
    const [searchQuery, setSearchQuery] = useState('');
    const [listings, setListings] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    
    const colorScheme = useColorScheme();
    const router = useRouter();

    const backgroundColor = useThemeColor({}, 'background');
    const iconColor = '#999';
    const placeholderColor = '#999';

    const fetchListings = async (query = '') => {
        try {
            setLoading(true);
            const res = await fetch(`${API_BASE_URL}/listings?search=${encodeURIComponent(query)}`);
            const data = await res.json();
            if (data?.content) {
                setListings(data.content);
            } else {
                setListings([]);
            }
        } catch (error) {
            console.error('Error fetching listings:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchListings('');
    }, []);

    const handleSearch = () => {
        Keyboard.dismiss();
        fetchListings(searchQuery);
    };

    const handleClear = () => {
        setSearchQuery('');
        fetchListings('');
    };

    const renderListingItem = ({ item }: { item: any }) => (
        <TouchableOpacity 
            style={styles.listingItem}
            onPress={() => router.push(`/listing/${item.id}`)}
            activeOpacity={0.9}
        >
            {item.images && item.images.length > 0 && item.images[0].thumbnailUrl ? (
                <Image style={styles.listingImagePlaceholder} source={{ uri: item.images[0].thumbnailUrl }} />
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

    return (
        <SafeAreaView style={[styles.container, { backgroundColor }]} edges={['top']}>
            <View style={styles.header}>
                <View style={styles.searchBarContainer}>
                    <IconSymbol name="magnifyingglass" size={20} color={iconColor} style={styles.searchIcon} />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Search for anything..."
                        placeholderTextColor={placeholderColor}
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        onSubmitEditing={handleSearch}
                        returnKeyType="search"
                        autoCapitalize="none"
                        autoCorrect={false}
                    />

                    {searchQuery.length > 0 ? (
                        <TouchableOpacity onPress={handleClear} style={styles.trailingButton} hitSlop={8}>
                            <IconSymbol name="xmark.circle.fill" size={18} color={iconColor} style={{ opacity: 0.6 }} />
                        </TouchableOpacity>
                    ) : (
                        <TouchableOpacity onPress={handleSearch} style={styles.trailingButton} hitSlop={8}>
                            <IconSymbol name="mic.fill" size={20} color={iconColor} />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {loading ? (
                <View style={styles.emptyState}>
                    <ActivityIndicator size="large" color={Colors.light.amber} />
                </View>
            ) : (
                <FlatList
                    data={listings}
                    renderItem={renderListingItem}
                    keyExtractor={(item) => item.id.toString()}
                    contentContainerStyle={styles.listContent}
                    keyboardShouldPersistTaps="handled"
                    keyboardDismissMode="on-drag"
                    showsVerticalScrollIndicator={false}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <ThemedText style={{ opacity: 0.6 }}>No results found.</ThemedText>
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
    header: {
        paddingTop: 10,
        paddingBottom: 4,
    },
    searchBarContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F7F7F7',
        marginHorizontal: 20,
        paddingHorizontal: 16,
        height: 50,
        borderRadius: 25,
    },
    searchIcon: {
        marginRight: 8,
    },
    searchInput: {
        flex: 1,
        color: Colors.light.text,
        fontSize: 16,
        height: '100%',
    },
    trailingButton: {
        paddingLeft: 10,
        paddingVertical: 6,
    },
    listContent: {
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 110,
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
        paddingTop: 24,
        alignItems: 'center',
    },
});
