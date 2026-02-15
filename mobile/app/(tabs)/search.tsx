import { useState } from 'react';
import {
    StyleSheet,
    TextInput,
    FlatList,
    TouchableOpacity,
    Keyboard,
    useColorScheme,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';

// Mock Data
const RECENT_SEARCHES = [
    'Vintage Lamp',
    'Calculus Tutor',
    'IKEA Sofa',
    'Moving Service',
    'MacBook Pro',
];

const MOCK_LISTINGS = [
    { id: '1', title: 'Black Double size Bedframe', price: '$60' },
    { id: '2', title: 'Calculus I & II Tutoring', price: '$40/hr' },
    { id: '3', title: 'Leather Sectional Couch', price: '$350' },
    { id: '4', title: 'Sony WH-1000XM4 Headphones', price: '$180' },
    { id: '5', title: 'Apartment Deep Cleaning', price: '$120' },
];

export default function SearchScreen() {
    const [searchQuery, setSearchQuery] = useState('');
    const [hasSearched, setHasSearched] = useState(false);
    const colorScheme = useColorScheme();

    const iconColor = useThemeColor({}, 'icon');
    const textColor = useThemeColor({}, 'text');
    const backgroundColor = useThemeColor({}, 'background');

    // Custom colors for search bar background to look distinct
    const searchBarBg = colorScheme === 'dark' ? '#2A2A2A' : '#F0F0F0';
    const itemBorderColor = colorScheme === 'dark' ? '#333' : '#E0E0E0';

    const handleSearch = () => {
        if (searchQuery.trim().length > 0) {
            setHasSearched(true);
            Keyboard.dismiss();
        }
    };

    const handleClear = () => {
        setSearchQuery('');
        setHasSearched(false);
    };

    const handleRecentSearchPress = (query: string) => {
        setSearchQuery(query);
        setHasSearched(true);
        Keyboard.dismiss();
    };

    const renderRecentSearchItem = ({ item }: { item: string }) => (
        <TouchableOpacity
            style={[styles.recentSearchItem, { borderBottomColor: itemBorderColor }]}
            onPress={() => handleRecentSearchPress(item)}
        >
            <IconSymbol name="magnifyingglass" size={20} color={iconColor} style={{ opacity: 0.6, marginRight: 12 }} />
            <ThemedText style={styles.recentSearchText}>{item}</ThemedText>
            <IconSymbol name="chevron.right" size={20} color={iconColor} style={{ opacity: 0.4, marginLeft: 'auto' }} />
        </TouchableOpacity>
    );

    const renderListingItem = ({ item }: { item: typeof MOCK_LISTINGS[0] }) => (
        <View style={styles.listingItem}>
            {/* Gray Box Cover Image */}
            <View style={[styles.listingImagePlaceholder, { backgroundColor: '#D9D9D9' }]} />

            {/* Title and Price Row */}
            <View style={styles.listingRow}>
                <ThemedText style={styles.listingTitle} numberOfLines={2}>{item.title}</ThemedText>
                <ThemedText style={styles.listingPrice}>{item.price}</ThemedText>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={[styles.container, { backgroundColor }]} edges={['top']}>
            <ThemedView style={styles.header}>
                <View style={[styles.searchBarContainer, { backgroundColor: searchBarBg }]}>
                    <IconSymbol name="magnifyingglass" size={20} color={iconColor} style={styles.searchIcon} />
                    <TextInput
                        style={[styles.searchInput, { color: textColor }]}
                        placeholder="Search for products, services..."
                        placeholderTextColor={colorScheme === 'dark' ? '#888' : '#999'}
                        value={searchQuery}
                        onChangeText={(text) => {
                            setSearchQuery(text);
                            if (text.length === 0) setHasSearched(false);
                        }}
                        onSubmitEditing={handleSearch}
                        returnKeyType="search"
                        autoCapitalize="none"
                        autoCorrect={false}
                    />
                    {searchQuery.length > 0 && (
                        <TouchableOpacity onPress={handleClear} style={styles.clearButton}>
                            <IconSymbol name="xmark.circle.fill" size={18} color={iconColor} style={{ opacity: 0.5 }} />
                        </TouchableOpacity>
                    )}
                </View>
            </ThemedView>

            <View style={styles.content}>
                {!hasSearched ? (
                    <>
                        <View style={styles.sectionHeader}>
                            <ThemedText type="defaultSemiBold" style={{ opacity: 0.7 }}>Recent Searches</ThemedText>
                        </View>
                        <FlatList
                            data={RECENT_SEARCHES}
                            renderItem={renderRecentSearchItem}
                            keyExtractor={(item) => item}
                            contentContainerStyle={styles.listContent}
                            keyboardShouldPersistTaps="handled"
                            keyboardDismissMode="on-drag"
                        />
                    </>
                ) : (
                    <>
                        <View style={styles.sectionHeader}>
                            <ThemedText type="defaultSemiBold" style={{ opacity: 0.7 }}>
                                {MOCK_LISTINGS.length} results for "{searchQuery}"
                            </ThemedText>
                        </View>
                        <FlatList
                            data={MOCK_LISTINGS}
                            renderItem={renderListingItem}
                            keyExtractor={(item) => item.id}
                            contentContainerStyle={styles.listContent}
                            keyboardShouldPersistTaps="handled"
                            keyboardDismissMode="on-drag"
                        />
                    </>
                )}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        paddingHorizontal: 20,
        paddingBottom: 16,
        paddingTop: 8,
    },
    searchBarContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 30, // Fully rounded search bar
        paddingHorizontal: 12,
        height: 48,
    },
    searchIcon: {
        marginRight: 8,
        opacity: 0.6,
    },
    searchInput: {
        flex: 1,
        fontSize: 16,
        height: '100%',
    },
    clearButton: {
        padding: 4,
    },
    content: {
        flex: 1,
    },
    sectionHeader: {
        paddingHorizontal: 20,
        paddingVertical: 12,
    },
    listContent: {
        paddingHorizontal: 20,
        paddingBottom: 100, // Add extra padding for tab bar
    },
    recentSearchItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 16,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    recentSearchText: {
        fontSize: 16,
    },
    listingItem: {
        marginBottom: 24, // Spacing between items
    },
    listingImagePlaceholder: {
        width: '100%',
        height: 150, // Roughly matching the aspect ratio in the screenshot
        borderRadius: 12,
        marginBottom: 12,
    },
    listingRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    listingTitle: {
        fontSize: 16,
        flex: 1,
        marginRight: 16, // Space between title and price
        fontWeight: '400', // Regular weight as per screenshot
    },
    listingPrice: {
        fontSize: 16,
        fontWeight: '600', // Slightly bolder for price
    },
});
